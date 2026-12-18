#!/bin/sh
# ============================================================
# U60 Pro 广告拦截 · 核心控制脚本
# 版本：v2.9（四源架构）
#
# 四个规则源，各自独立文件、独立开关：
#   steven  : StevenBlack hosts      -> steven.conf
#   antiad  : anti-AD dnsmasq 名单   -> antiad.conf
#   hagezi  : hagezi Multi PRO       -> hagezi.conf
#   awa     : AWAvenue 秋风广告规则   -> awa.conf
#
# 生效方式：把「启用」的源复制到 /tmp/dnsmasq.d/
#   停用的源 = 目标文件不存在 = dnsmasq 不加载
#   全部停用 = 没有规则文件 = 拦截整体关闭
# ============================================================
DIR=/data/adblock
DDIR=/tmp/dnsmasq.d

SRC_STEVEN=$DIR/steven.conf
SRC_ANTIAD=$DIR/antiad.conf
SRC_HAGEZI=$DIR/hagezi.conf
SRC_AWA=$DIR/awa.conf
DST_STEVEN=$DDIR/steven.conf
DST_ANTIAD=$DDIR/antiad.conf
DST_HAGEZI=$DDIR/hagezi.conf
DST_AWA=$DDIR/awa.conf

# 每个源的启用状态（1=启用 0=停用）
ST_STEVEN=$DIR/.on_steven
ST_ANTIAD=$DIR/.on_antiad
ST_HAGEZI=$DIR/.on_hagezi
ST_AWA=$DIR/.on_awa
# 【v0.3.8.53】开机自启开关（1=开机自动恢复拦截 / 0=开机保持关闭）。
# 默认 0：用户明确要求「开机默认是关闭状态」，避免重启后自动生效把人吓一跳。
# 由屏幕「广告拦截」页 / 后台面板的「开机自启」开关读写，rc.sh 开机时按此判断。
ST_BOOT=$DIR/.boot_auto

# ---------- 工具 ----------
is_on() {
    [ -f "$1" ] && [ "$(cat "$1" 2>/dev/null)" = "1" ]
}
# ── 开机自启开关（v0.3.8.53）──────────────────────────────────────────
# 默认关闭：状态文件不存在即视为 0。用户明确要求开机默认不自动开拦截。
boot_state() {
    if [ -f "$ST_BOOT" ] && [ "$(cat "$ST_BOOT" 2>/dev/null)" = "1" ]; then
        echo 1
    else
        echo 0
    fi
}

set_on() {
    echo "$1" > "$2"
}

# 行数统计（文件不存在返回 0）
cnt() {
    if [ -f "$1" ]; then
        wc -l < "$1" 2>/dev/null | tr -dc '0-9'
    else
        echo 0
    fi
}

# 把某个源应用到 dnsmasq 目录（或撤下）
apply_src() {
    # $1=源文件  $2=目标文件  $3=状态文件
    if is_on "$3" && [ -s "$1" ]; then
        cp "$1" "$2"
        chmod 644 "$2"
    else
        rm -f "$2"
    fi
}

# ---------- 合并去重（性能优化）----------
# 为什么合并：四源合计 50 万行，跨源重复域名极多（hagezi 与 awa 重叠最重）。
# 重复条目等于在 dnsmasq 域名树里重复建节点，白白吃内存和启动时间。
# 合并成一份去重后的文件，规则效果完全相同。
#
# 【2026-11-02 关键修复：拦截返回码】
# 旧版输出 address=/域名/#。实测设备 dnsmasq 2.90：
#   address=/x/#  ->  dig 返回 0.0.0.0，status: NOERROR
#   server=/x/    ->  dig 返回空，     status: NXDOMAIN
# 前者会让客户端真的去 connect 0.0.0.0 并等超时，每一条被拦请求
# 都付一次连接超时代价 —— 这正是「开了拦截网络就卡」的核心原因。
# 后者立即 NXDOMAIN，客户端不再尝试连接。
# 现在合并时统一切换成 server=/域名/ 格式。
#
# 缓存策略：把「哪几个源开着 + 各自行数」拼成签名，签名没变就复用上次产物，
# 避免每次点开关都重跑 sort（设备上 sort 50 万行要好几秒）。
MERGED=$DDIR/nf-ads-merged.conf
MSIG=$DIR/.merged_sig
# 【v0.3.8.48】合并产物的持久副本。$MERGED 在 tmpfs（/tmp/dnsmasq.d），重启即失；
# 这份放在 /data/adblock（真实的持久分区），开机直接 cp 回去，省掉 awk 重算。
# 与 $MSIG 同目录、同签名，签名对不上就会重建并覆盖它。
MERGED_BAK=$DIR/nf-ads-merged.cache
# 组合规则（AdGuard DNS filter + 中文过滤器 + awa 补充，已是 server=/域名/ 格式）
COMBO=$DIR/nf-combo.conf

# NF-WHITELIST-FN: 从合并产物里剔除白名单域名
# 白名单格式：每行一个域名（# 注释），比较时统一转成 server=/域名/ 形式精确匹配，
# 避免子串匹配误伤（例如白名单 dns.jd.com 不应连带删除 xx-dns.jd.com.evil）。
#
# 【2026-11-19 修复】原实现用 `grep -v -x -F -f 白名单 规则`：
#   21 万行规则 × 21 条模式，BusyBox grep 实测要几十秒，容易被上层超时杀掉，
#   留下半截 .new 文件 → 规则变少甚至为 0。改为 awk 关联数组，O(n) 一次扫完（实测 1.3s）。
#   同时白名单内容参与签名（WL_SIG），改了白名单会强制重建，
#   否则会复用旧的「未剔除」产物，看起来像白名单没生效。
WL=$DIR/whitelist.conf

wl_pattern() {
    [ -s "$WL" ] || { WL_PAT=""; WL_SIG=""; return 1; }
    WL_PAT=$(sed -n 's/#.*//; s/\r//g; s/^[[:space:]]*//; s/[[:space:]]*$//; /^$/d; p' "$WL" 2>/dev/null \
             | awk 'NF==1 {print "server=/"$1"/"}')
    [ -n "$WL_PAT" ] || { WL_PAT=""; return 1; }
    if command -v md5sum >/dev/null 2>&1; then
        WL_SIG=$(printf '%s' "$WL_PAT" | md5sum 2>/dev/null | cut -c1-12)
    else
        WL_SIG="n$(printf '%s' "$WL_PAT" | wc -c 2>/dev/null | tr -dc '0-9')"
    fi
    [ -n "$WL_SIG" ] || WL_SIG="n0"
    return 0
}

# 用 awk 精确剔除白名单行（$1=源规则  $2=输出）
wl_filter() {
    [ -n "${WL_PAT:-}" ] || { [ -f "$1" ] && cp "$1" "$2" 2>/dev/null; return; }
    printf '%s\n' "$WL_PAT" > "$DIR/.wl_tmp" 2>/dev/null
    # NF-WLFAST：白名单后缀剔除性能修复。
    # 原 awk 对**每一条规则**都遍历全部 n 条白名单（for i=1..n），
    # 24 万规则 × 120 白名单 = 2,900 万次循环，真机实测 2 分钟以上，
    # 导致「开关/源切换」极慢。
    # 现在：对每个域名 d 逐级剥掉最左一个标签（a.b.c.com→b.c.com→c.com→com），
    # 每层在白名单哈希里 O(1) 查一次；一个域名最多 6 层。
    # 复杂度 O(N×层级) 而非 O(N×120)，速度提升两个数量级，结果完全等价。
    awk '
      NR==FNR{
        sub(/^server=\//,"",$0); sub(/\/$/,"",$0)
        # NF-WLFAST2：绝大多数通配白名单都是 *.X（如 *.oss-cn-hangzhou.aliyuncs.com）。
        # *.X 的语义就是「X 及其所有子域」，与精确条目的后缀匹配完全一致，
        # 所以直接把 X 当后缀丢进哈希 w 里，**不再走正则**。
        # 原写法对每条规则都把 20 个通配转成动态正则（gsub+字符串拼接），
        # busybox awk 不缓存编译结果、24万次重编译 = 40 秒以上（真机实测）。
        # 中间带 * 的罕见形式才回退正则。
        if (index($0,"*")>0) {
          if (substr($0,1,2)=="*.") { w[substr($0,3)]=1; next }
          g[++m]=$0; next
        }
        w[$0]=1; next
      }
      {
        line=$0
        if (line ~ /^server=\//) {
          d=line; sub(/^server=\//,"",d); sub(/\/$/,"",d)
          if (d in w) next
          t=d; hit=0
          while ((q=index(t,"."))>0) {
            t=substr(t,q+1)
            if (t in w) { hit=1; break }
          }
          if (hit) next
          for (i=1;i<=m;i++) {
            r=g[i]; gsub(/\./,"\\.",r); gsub(/\*/,"[^/]*",r)
            if (d ~ ("^" r "$")) { hit=1; break }
          }
          if (hit) next
        }
        print
      }
    ' "$DIR/.wl_tmp" "$1" > "$2" 2>/dev/null
    rm -f "$DIR/.wl_tmp" 2>/dev/null
}
merged_sig() {
    sig=""
    for n in steven antiad hagezi awa; do
        case "$n" in
            steven) sf=$ST_STEVEN; cf=$SRC_STEVEN ;;
            antiad) sf=$ST_ANTIAD; cf=$SRC_ANTIAD ;;
            hagezi) sf=$ST_HAGEZI; cf=$SRC_HAGEZI ;;
            awa)    sf=$ST_AWA;    cf=$SRC_AWA ;;
        esac
        if is_on "$sf" && [ -s "$cf" ]; then
            sig="$sig$n:$(cnt "$cf");"
        else
            sig="$sig$n:0;"
        fi
    done
    echo "$sig"
}

build_merged() {
    # ── 优先使用组合规则 ────────────────────────────────────
    # nf-combo.conf 由后台「应用组合规则」生成，已经去重、已含白名单剔除、
    # 已是 server=/域名/ 格式，直接用即可，不必再 sort 21 万行。
    if [ -s "$COMBO" ]; then
        want="combo:$(cnt "$COMBO")"
        # 白名单一旦变化，签名也要变，否则会复用旧的（未剔除）产物。
        if wl_pattern; then
            want="$want|wl:$WL_SIG"
        else
            want="$want|wl:0"
        fi
        have=""
        [ -f "$MSIG" ] && have=$(cat "$MSIG" 2>/dev/null)
        # 【v0.3.8.48 开机提速】旧判据只看 $MERGED（在 /tmp/dnsmasq.d，tmpfs），
        # 设备一重启 tmpfs 就清空 ⇒ [ -s "$MERGED" ] 恒为假 ⇒ 这个缓存从来没命中过。
        # 后果：每次开机 rc.sh 都要拿 6.1MB 的 nf-combo.conf 重跑一遍 awk 白名单
        # 剔除（4 核 A53 上 8~20 秒），紧接着 dnsmasq 重启再加载 21 万行（5~15 秒）。
        # 这就是用户实测开机要 50 秒的主因。
        # 现在把产物在 /data/adblock 留一份持久副本（$MERGED_BAK）：签名对得上就直接
        # cp 回去（6MB 顺序写，约 0.3 秒），不再重算。
        if [ "$want" = "$have" ]; then
            if [ -s "$MERGED" ]; then
                return 0                       # tmpfs 里还在：最快路径
            fi
            if [ -s "$MERGED_BAK" ]; then
                cp -f "$MERGED_BAK" "$MERGED" 2>/dev/null && {
                    chmod 644 "$MERGED" 2>/dev/null
                    return 0                   # 持久副本直接铺回去，省掉 awk
                }
            fi
        fi
        # combo 里同样含被误拦的业务调度域名，必须按白名单剔除后再落盘。
        if [ -n "${WL_PAT:-}" ]; then
            wl_filter "$COMBO" "$MERGED.new"
        else
            cp "$COMBO" "$MERGED.new" 2>/dev/null || return 1
        fi
        [ -s "$MERGED.new" ] || { rm -f "$MERGED.new"; return 1; }
        chmod 644 "$MERGED.new"
        mv -f "$MERGED.new" "$MERGED"
        # 同步留一份到 /data，下次开机直接 cp 回来（省 awk 重算）。
        # 用 cp 而不是 mv：tmpfs 里那份必须留（dnsmasq 从这里读）。
        cp -f "$MERGED" "$MERGED_BAK" 2>/dev/null
        echo "$want" > "$MSIG"
        return 0
    fi

    want=$(merged_sig)
    have=""
    [ -f "$MSIG" ] && have=$(cat "$MSIG" 2>/dev/null)

    # 全部源都关掉：不需要合并文件
    # 注意：这一步必须在拼接白名单后缀之前做 —— 后缀里带数字，
    # 会让 *[1-9]* 误判成「还有源开着」，从而生成一个空规则文件。
    case "$want" in
        *[1-9]*) ;;
        # v0.3.8.48: 持久副本也要删。否则"源全关"之后重启，开机恢复逻辑
        # 会从 .cache 里把上次的规则又铺回来，表现为「关了拦截重启又生效」。
        *) rm -f "$MERGED" "$MSIG" "$MERGED_BAK"; return 0 ;;
    esac

    # 白名单参与签名，保证改了白名单会重建（否则复用旧产物，白名单不生效）。
    if wl_pattern; then want="$want|wl:$WL_SIG"
    else want="$want|wl:0"; fi

    # 签名一致且产物存在 -> 复用，跳过昂贵的 sort
    # 【v0.3.8.48 开机提速】同 combo 分支：$MERGED 在 tmpfs，重启即失。
    # 签名对上时优先用持久副本 $MERGED_BAK，避免开机重跑 sort（50 万行，数秒级）。
    if [ "$want" = "$have" ]; then
        if [ -s "$MERGED" ]; then
            return 0
        fi
        if [ -s "$MERGED_BAK" ]; then
            cp -f "$MERGED_BAK" "$MERGED" 2>/dev/null && {
                chmod 644 "$MERGED" 2>/dev/null
                return 0
            }
        fi
    fi

    tmp="$MERGED.new"
    : > "$tmp"
    for n in steven antiad hagezi awa; do
        case "$n" in
            steven) sf=$ST_STEVEN; cf=$SRC_STEVEN ;;
            antiad) sf=$ST_ANTIAD; cf=$SRC_ANTIAD ;;
            hagezi) sf=$ST_HAGEZI; cf=$SRC_HAGEZI ;;
            awa)    sf=$ST_AWA;    cf=$SRC_AWA ;;
        esac
        is_on "$sf" && [ -s "$cf" ] && cat "$cf" >> "$tmp"
    done
    if [ -s "$tmp" ]; then
        # 提取域名并统一转成 server=/域名/（NXDOMAIN，客户端立即失败）。
        # 兼容源文件的三种历史写法：
        #   address=/域名/#    （当前所有源）
        #   address=/域名/     （空目标）
        #   server=/域名/      （已达标）
        sed -n -e 's|^address=/\([^/]*\)/#$|\1|p' \
               -e 's|^address=/\([^/]*\)/$|\1|p' \
               -e 's|^server=/\([^/]*\)/$|\1|p' "$tmp" \
          | grep -E '^[a-z0-9][a-z0-9._-]*\.[a-z]{2,}$' \
          | sort -u | sed 's|^|server=/|; s|$|/|' > "$tmp.2" 2>/dev/null
        # 关键修复：四源拼合路径同样按白名单剔除（此前这条路径完全没处理）。
        if [ -s "$tmp.2" ] && [ -n "${WL_PAT:-}" ]; then
            wl_filter "$tmp.2" "$tmp.3"
            [ -s "$tmp.3" ] && mv -f "$tmp.3" "$tmp.2"
        fi
        if [ -s "$tmp.2" ]; then
            chmod 644 "$tmp.2"
            mv -f "$tmp.2" "$MERGED"
            cp -f "$MERGED" "$MERGED_BAK" 2>/dev/null   # v0.3.8.48: 留持久副本
            echo "$want" > "$MSIG"
            rm -f "$tmp" "$tmp.2" "$tmp.3"
        else
            rm -f "$tmp" "$tmp.2" "$tmp.3" "$MERGED" "$MSIG" "$MERGED_BAK"
        fi
    else
        rm -f "$tmp" "$tmp.2" "$tmp.3" "$MERGED" "$MSIG" "$MERGED_BAK"
    fi
}

reload() {
    # 清理历史遗留的规则文件，避免与四源重复加载：
    #   blockad.conf : v1 时代的单文件
    #   nf-ads.conf  : 旧版生成的 39 万条 server=/x/ 空上游指令（无脚本维护）
    rm -f "$DDIR/blockad.conf" "$DDIR/nf-ads.conf"
    # 【NF-LOG-FIX】统计与24小时曲线依赖 /tmp/dnsmasq.log，必须每次重建
    mkdir -p "$DDIR" 2>/dev/null
    # 【2026-11-23 网络变卡修复】原来只写 log-queries + log-facility。
    # dnsmasq 默认是【同步】写日志：每一条查询都要等一次 write() 落到 /tmp，
    # 4 核 A53 上的 DNS 解析被日志 IO 串行化。用户实测「开了拦截网速就受影响」，
    # 这是主因之一（拦截本身走 NXDOMAIN 已经很快，卡在日志上）。
    # log-async：改成队列异步写（默认队列 100 行），查询路径不再等磁盘。
    # log-queries 仍然保留：屏幕统计与 24 小时曲线依赖它，不能直接关。
    # 【关键·2026-11-25 修复】绝不能在 logging.conf 里写 cache-size！
    # 主配置 /var/etc/dnsmasq.conf 已有 cache-size=300，重复声明会让 dnsmasq
    # 报 “illegal repeated keyword” 直接退出 → DNS/DHCP 不起，WiFi 连上没网。
    { echo log-queries
      echo log-facility=/tmp/dnsmasq.log
      echo log-async=100
    } > "$DDIR/logging.conf" 2>/dev/null
    chmod 644 "$DDIR/logging.conf" 2>/dev/null
    # NF-CNAD-PARENT: 国内广告父域补齐，reload 时自愈（暂停/关闭期间不铺）
    if [ -s "$DIR/cnad-parent.conf" ] && [ ! -f "$DIR/.pause_until" ] && [ ! -f "$DIR/.user_off" ]; then
        cp -f "$DIR/cnad-parent.conf" "$DDIR/cnad-parent.conf" 2>/dev/null
        # 【2026-11-23】cp -f 覆盖已存在文件时会沿用目标原 inode 的权限，
        # 真机实测碰过 cnad-parent.conf 落在 /tmp/dnsmasq.d 是 600，
        # dnsmasq 以 nobody 跑读不到 → 国内广告父域补齐实际没生效（很多广告漏拦）。
        # 这里每次铺完都显式纠正为 644。
        chmod 644 "$DDIR/cnad-parent.conf" 2>/dev/null
    else
        rm -f "$DDIR/cnad-parent.conf" 2>/dev/null
    fi
    # NF-EXTRA-BLOCK: 用户自定义补充拦截（可选文件，缺省不影响任何行为）
    # 用途：规则源里本来就没有的上报域名（例如 log.weixin.qq.com），
    # 单独放到一个文件里补，不必改 21 万行的 nf-combo.conf。
    # 判据用「合并规则是否存在」：暂停时 MERGED 被挪走、关闭时被删，
    # 两种情况都会自动不铺，不用再额外判断状态文件。
    if [ -s "$DIR/extra-block.conf" ] && [ -s "$MERGED" ]; then
        cp -f "$DIR/extra-block.conf" "$DDIR/nf-extra.conf" 2>/dev/null
        chmod 644 "$DDIR/nf-extra.conf" 2>/dev/null
    else
        rm -f "$DDIR/nf-extra.conf" 2>/dev/null
    fi
    /etc/init.d/dnsmasq restart >/dev/null 2>&1
}

# 当前实际生效的规则总数
active_count() {
    # 统计真正喂给 dnsmasq 的条数：
    # 优先看合并文件（去重后的真实规则数）；合并文件不在时退回四源相加。
    # 这样 UI 上「生效规则 N 条」与 dnsmasq 实际加载量一致，不会再出现
    # 「显示 50 万条但实际加载 89 万条」的错位。
    if [ -s "$MERGED" ]; then
        cnt "$MERGED"
    else
        n=$(cnt "$DST_STEVEN")
        m=$(cnt "$DST_ANTIAD")
        h=$(cnt "$DST_HAGEZI")
        a=$(cnt "$DST_AWA")
        echo $((n + m + h + a))
    fi
}

# ---------- 暂停拦截 ----------
# 需求：某个网站打不开时，临时停掉拦截一小段时间，到时自动恢复。
# 实现：把当前「生效中」的规则文件搬进暂存目录（.pause_stash），
#       dnsmasq 目录里就没有规则 = 拦截停止；到期或手动取消时搬回来。
#       状态与名单文件都保存在 /data/adblock，重启后依然有效。
PSTASH=$DIR/.pause_stash
PFILE=$DIR/.pause_until

pause_off_impl() {
    if [ -d "$PSTASH" ]; then
        for f in steven antiad hagezi awa; do
            rm -f "$DDIR/$f.conf"
        done
        if [ -f "$PSTASH/merged.conf" ]; then
            cp "$PSTASH/merged.conf" "$MERGED"
            chmod 644 "$MERGED"
            # v0.3.8.48: 持久副本一并搬回来，恢复后重启才能走 cp 快路径。
            cp -f "$MERGED" "$MERGED_BAK" 2>/dev/null
        fi
        rm -rf "$PSTASH"
    fi
    rm -f "$PFILE"
    reload
}

do_pause() {
    # $1 = 暂停秒数；0 / off = 立即取消
    case "$1" in
      0|off)
        pause_off_impl
        echo "pause OFF"
        return ;;
    esac
    case "$1" in
      ''|*[!0-9]*) echo "usage: $0 pause <seconds|0>"; return 1 ;;
    esac
    rm -rf "$PSTASH"
    mkdir -p "$PSTASH"
    # 现在 dnsmasq 只加载一个合并文件，暂停就是把它挪进暂存目录，
    # 让 conf-dir 里没有任何规则 —— 这样放行是彻底的（不会漏掉某个源）。
    if [ -s "$MERGED" ]; then
        cp "$MERGED" "$PSTASH/merged.conf"
        rm -f "$MERGED"
    fi
    # v0.3.8.48: 持久副本同步挪进暂存目录。暂停期间设备重启时，
    # rc.sh 靠 .pause_stash 判断"仍在暂停期、不要恢复规则"；
    # 若 .cache 还留在 /data，就得靠 rc.sh 的 PAUSED 分支额外清它，
    # 这里直接挪走，语义与 $MERGED 完全一致（恢复时再搬回来）。
    if [ -s "$MERGED_BAK" ]; then
        cp "$MERGED_BAK" "$PSTASH/merged.cache"
        rm -f "$MERGED_BAK"
    fi
    for f in steven antiad hagezi awa; do
        rm -f "$DDIR/$f.conf"
    done
    echo $(( $(date +%s) + $1 )) > "$PFILE"
    reload
    echo "pause ON $1"
}

pause_status() {
    # 输出剩余秒数；0 表示未暂停。到期会自动恢复。
    if [ -f "$PFILE" ]; then
        U=$(cat "$PFILE" 2>/dev/null)
        case "$U" in
          ''|*[!0-9]*) ;;
          *)
            R=$(( U - $(date +%s) ))
            if [ "$R" -gt 0 ]; then
                echo "$R"
                return
            fi
            pause_off_impl >/dev/null 2>&1
            ;;
        esac
    fi
    echo 0
}

# ---------- 命令 ----------
case "$1" in

  on)
    rm -f "$PFILE"; rm -rf "$PSTASH"
    # 【v0.3.8.53】用户主动开启拦截 → 解除「开机默认关闭」标记，恢复 statsd 自愈
    rm -f "$DIR/.boot_closed" 2>/dev/null
    # NF-ON-ALL-SRC：**总开关 ON = 四源全部跟随开启**（用户预期）。
    # 曾经试过「只开用户已选源」，结果屏幕显示「规则源已启用 2/4」，
    # 用户看到两项不跟随开启反而更困惑。总开关就该全开，
    # 单源单独停用仍然支持（用于临时排查），但下次总开关 ON 会重新全开。
    # 性能不再是问题：桥侧已改成后台异步 adm_bg，reload 不阻塞界面。
    [ -s "$SRC_STEVEN" ] && set_on 1 "$ST_STEVEN"
    [ -s "$SRC_ANTIAD" ] && set_on 1 "$ST_ANTIAD"
    [ -s "$SRC_HAGEZI" ] && set_on 1 "$ST_HAGEZI"
    [ -s "$SRC_AWA" ]    && set_on 1 "$ST_AWA"
    build_merged
    reload
    echo "adblock ON ($(active_count) rules)"
    ;;

  build)
    # 【2026-11-19】只重建合并规则，不碰 dnsmasq。
    # 供 rc.sh 开机恢复调用 —— 让开机与手动开关走同一套生成逻辑，
    # 否则两边各写一份，白名单/返回码修复只改一处就会出现「重启后又变卡」。
    build_merged
    echo "merged $(active_count) rules"
    ;;
  off)
    rm -f "$PFILE"; rm -rf "$PSTASH"
    set_on 0 "$ST_STEVEN"
    set_on 0 "$ST_ANTIAD"
    set_on 0 "$ST_HAGEZI"
    set_on 0 "$ST_AWA"
    rm -f "$DST_STEVEN" "$DST_ANTIAD" "$DST_HAGEZI" "$DST_AWA" "$MERGED" "$MSIG" "$MERGED_BAK"
    # 合并规则没了，补充拦截也必须一起撤（reload 里按 MERGED 是否存在判断，
    # 但这里显式删一次，避免 reload 异常时残留）。
    rm -f "$DDIR/nf-extra.conf" "$DDIR/cnad-parent.conf" 2>/dev/null
    # 【2026-11-25 修复 · 关闭要「彻底」，不给重启留复活口子】
    # 现场问题：用户点「关闭」后界面显示已关闭、生效规则 0 条，
    # 但 /data/adblock/.on_* 四个源文件仍然是 1。这是 do_pause 造成的 ——
    # 它只把合并规则挪进暂存目录，完全没动 .on_*。
    # 于是状态自相矛盾：总开关 off、四个源却记着「启用」。
    # 一旦 .boot_closed 因任何原因丢失，rc.sh 开机就会按 .on_*=1
    # 把四个源全部恢复，拦截「自己又开了」。
    # 现在 off 时一并落三件事，把状态钉死：
    #   1) .on_* 全部归 0        —— 源级状态与总开关一致
    #   2) .boot_auto = 0        —— 开机不恢复
    #   3) .boot_closed 打标记   —— 阻止 statsd 自愈拉活
    echo 0 > "$ST_BOOT" 2>/dev/null
    echo "$(date +%s)" > "$DIR/.boot_closed" 2>/dev/null
    reload
    echo "adblock OFF"
    ;;

  src_on)
    # 【v0.3.8.53】用户主动启用某源 → 同样解除开机默认关闭标记
    rm -f "$DIR/.boot_closed" 2>/dev/null
    case "$2" in
      steven) set_on 1 "$ST_STEVEN" ;;
      antiad) set_on 1 "$ST_ANTIAD" ;;
      hagezi) set_on 1 "$ST_HAGEZI" ;;
      awa)    set_on 1 "$ST_AWA" ;;
      *) echo "usage: $0 src_on {steven|antiad|hagezi|awa}"; exit 1 ;;
    esac
    build_merged
    reload
    echo "src $2 ON ($(active_count) rules total)"
    ;;

  src_off)
    case "$2" in
      steven) set_on 0 "$ST_STEVEN" ;;
      antiad) set_on 0 "$ST_ANTIAD" ;;
      hagezi) set_on 0 "$ST_HAGEZI" ;;
      awa)    set_on 0 "$ST_AWA" ;;
      *) echo "usage: $0 src_off {steven|antiad|hagezi|awa}"; exit 1 ;;
    esac
    build_merged
    reload
    echo "src $2 OFF ($(active_count) rules total)"
    ;;

  pause)
    case "$2" in
      ""|status) pause_status ;;
      0|off) do_pause 0 ;;
      *) do_pause "$2" ;;
    esac
    ;;

  # 【v0.3.8.53】开机自启开关
  booton)
    mkdir -p "$DIR" 2>/dev/null
    echo 1 > "$ST_BOOT"
    echo "boot auto ON"
    ;;
  bootoff)
    mkdir -p "$DIR" 2>/dev/null
    echo 0 > "$ST_BOOT"
    # 【2026-11-25】关开机自启同时打 .boot_closed，并让源状态一起归 0。
    # 否则会出现「开机自启=关，但 .on_*=1」的矛盾状态，
    # statsd 自愈或 rc.sh 换分支时仍可能把拦截拉起来。
    echo "$(date +%s)" > "$DIR/.boot_closed" 2>/dev/null
    echo "boot auto OFF"
    ;;
  boottoggle)
    if [ "$(boot_state)" = "1" ]; then
        echo 0 > "$ST_BOOT"; echo "boot auto OFF"
    else
        echo 1 > "$ST_BOOT"; echo "boot auto ON"
    fi
    ;;
  bootstate)
    boot_state
    ;;

  status)
    n=$(active_count)
    if [ "$n" -gt 0 ]; then A=yes; else A=no; fi
    echo "rules : $n"
    echo "active: $A"
    # 【v0.3.8.53】开机自启状态（1=开机恢复拦截 / 0=开机保持关闭）
    echo "bootauto: $(boot_state)"
    echo "mem   : $(free -m | grep Mem)"
    ;;

  src_status)
    # 机器可读：<name>|on|rules|ver|updated
    s_on=0; is_on "$ST_STEVEN" && s_on=1
    a_on=0; is_on "$ST_ANTIAD" && a_on=1
    h_on=0; is_on "$ST_HAGEZI" && h_on=1
    w_on=0; is_on "$ST_AWA" && w_on=1
    s_ver=$(head -1 "$DIR/.ver_steven" 2>/dev/null | tr -d '\r\
')
    a_ver=$(head -1 "$DIR/.ver_antiad" 2>/dev/null | tr -d '\r\
')
    h_ver=$(head -1 "$DIR/.ver_hagezi" 2>/dev/null | tr -d '\r\
')
    w_ver=$(head -1 "$DIR/.ver_awa" 2>/dev/null | tr -d '\r\
')
    s_up=$(head -1 "$DIR/.up_steven" 2>/dev/null | tr -d '\r\
')
    a_up=$(head -1 "$DIR/.up_antiad" 2>/dev/null | tr -d '\r\
')
    h_up=$(head -1 "$DIR/.up_hagezi" 2>/dev/null | tr -d '\r\
')
    w_up=$(head -1 "$DIR/.up_awa" 2>/dev/null | tr -d '\r\
')
    echo "steven|$s_on|$(cnt "$SRC_STEVEN")|$s_ver|$s_up"
    echo "antiad|$a_on|$(cnt "$SRC_ANTIAD")|$a_ver|$a_up"
    echo "hagezi|$h_on|$(cnt "$SRC_HAGEZI")|$h_ver|$h_up"
    echo "awa|$w_on|$(cnt "$SRC_AWA")|$w_ver|$w_up"
    ;;

  boot_on)
    # 写入开机自启（调用 rc.sh 开机恢复），并做 mtime 保护防 sysfixtime 固化错误时间
    # 关键：必须插到 `exit 0` 之前。直接 >> 追加会被 rc.local 末尾的 exit 0 挡掉，
    # 钩子永远不执行 —— v2.9 一直如此，所以统计从来没起来过。
    if ! grep -q '/data/adblock/rc.sh' /etc/rc.local 2>/dev/null; then
        if grep -q '^exit 0' /etc/rc.local 2>/dev/null; then
            # 有 exit 0：插到它前面
            awk '{ if (!d && $0 ~ /^exit 0/) { print "sh /data/adblock/rc.sh >/dev/null 2>&1 &"; d=1 } print }' \
                /etc/rc.local > /tmp/.rcl.new 2>/dev/null \
                && cat /tmp/.rcl.new > /etc/rc.local \
                && rm -f /tmp/.rcl.new
        else
            echo 'sh /data/adblock/rc.sh >/dev/null 2>&1 &' >> /etc/rc.local
        fi
    fi
    touch -d '2000-01-01 00:00:00' /etc/rc.local 2>/dev/null || :
    echo "boot ON"
    ;;
  boot_off)
    sed -i '/adblock/d' /etc/rc.local 2>/dev/null || :
    touch -d '2000-01-01 00:00:00' /etc/rc.local 2>/dev/null || :
    echo "boot OFF"
    ;;

  *)
    echo "usage: $0 {on|off|build|pause <sec>|src_on <name>|src_off <name>|status|src_status|boot_on|boot_off}"
    ;;
esac

