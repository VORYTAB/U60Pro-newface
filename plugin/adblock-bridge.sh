#!/bin/sh
# U60Pro新面孔 · 屏幕端「广告拦截 / Mihomo」桥  (v0.6.5)
#
# 为什么需要它：官方屏幕程序里既没有广告拦截、也没有 Mihomo 控制界面（只有我
# 自己编的那版才有），而官方程序跑得起来、我那版在这台机器上起不来（DRM 权限被拒）。
# 所以换一条不必改屏幕程序的路，让官方程序也能在屏幕上操作：
#
#   1) wifi 页里摆两张静态卡片「广告拦截」「Mihomo」，点它们分别打开
#      ui/subpages/adblock.html 与 ui/subpages/mihomo.html
#      （act:sub:xxx 是官方程序本身就支持的翻页方式）
#   2) 这两页不靠新令牌，而是由本脚本把当前状态「烙」成死文本写进去，
#      所以官方程序也显示得出来
#   3) 页面上的按钮是自定义 act 链接
#      （日志格式 act=act:adbt:on …；同时支持 act:adbt:on / off、act:adp:<秒>、act:mhm:start / stop / restart）。
#      官方程序不认识这些 act（不会做任何事），但会把点击连同 act 串写进
#      /tmp/u60pro-devui.log（"tap: click x,y page=... act=..."）。
#      本脚本盯着日志，一看到就真去执行，然后重新烙页面。
#
# 用法： sh adblock-bridge.sh start|stop|status|bake
set -u
D=/data/plugins/u60pro-devui
UI="$D/ui/subpages"
PAGE="$UI/adblock.html"
PAGE2="$UI/mihomo.html"
PAGE3="$UI/cloudctl.html"
LOG=/tmp/u60pro-devui.log
AD=/data/adblock/adblock.sh
CC=/data/cloudctl/cloudctl.sh
PID=/tmp/u60pro-adbridge.pid
SELF=/tmp/u60pro-adbridge.sh
PLOG=/tmp/u60pro-adbridge.log
PEND=/tmp/u60pro-mhm-pend
# ── 屏显节点管理（v0.3.9.4）────────────────────────────────────────────
# 【自适应修复】不再写死组名。
# 旧实现固定只操作「国外节点」这一个 select 组，理由是 config.yaml 里它的
# use:[机场1] 已用 filter 筛掉了国内节点和套餐信息行。问题是这依赖「恰好是
# 这份订阅配置」：原装默认配置的组名不是这个，别人的订阅也不是，换一份就
# 整页失效（拉不到成员 ⇒ 显示读不到节点 / 空列表）。
# 现在改为运行时从内核 API 反查所有组，自动挑一个「有真节点的 Selector 组」，
# 见 mm_pick_group。用户还能在页面上切到别的组（存在 /tmp/u60-mm-pickgrp）。
# 组名/页面名集中在这里，避免散落在模板里改一处漏一处。
PAGE4="$UI/mmnode.html"
# 当前选中的组名（由 mm_pick_group 填充），空 = 尚未发现/内核未运行
MMG=""
# 滑动窗口的游标：记住用户翻到第几个节点，重绘后不跳回顶部
MMCUR=/tmp/u60pro-mmnode-cur
# 延迟缓存：一次组测的结果，供渲染时逐个取用
MMDC=/tmp/u60pro-mmnode-delay
# 当前选中的地区标签（内容为地区 key，或 ALL）
MMREG=/tmp/u60pro-mmnode-reg
# 「测速进行中」标记：存在时页面显示「测速中…」，后台测完删掉
MMTST=/tmp/u60pro-mmnode-testing

say() { echo "[$(date '+%F %T')] $*" >> "$PLOG" 2>/dev/null; }

# ── 广告拦截：开关状态 / 生效规则数 ─────────────────────────────────────
ad_state() {
    [ -f "$AD" ] || { echo no; return; }
    sh "$AD" status 2>/dev/null | grep -q 'active: yes' && echo yes || echo no
}
# 【v0.3.8.53】开机自启状态：1=开 0=关（默认关）
ad_boot() {
    [ -f "$AD" ] || { echo 0; return; }
    _b=$(sh "$AD" bootstate 2>/dev/null | tr -d ' \r\n')
    [ "$_b" = "1" ] && echo 1 || echo 0
}
ad_rules() {
    [ -f "$AD" ] || { echo 0; return; }
    n=$(sh "$AD" status 2>/dev/null | sed -n 's/^rules[^0-9]*\([0-9][0-9]*\).*/\1/p' | head -n1)
    [ -n "$n" ] || n=0
    echo "$n"
}

# ── 暂停拦截 / 统计快照（v0.3.3）─────────────────────────────────────────
# 暂停的单一事实源是服务端 /data/adblock/.pause_until（epoch）。桥只读不算，
# 保证「后台改 → 重启 → 屏幕」三处显示一致，也不会出现两套计时器打架。
PAUSE_UNTIL=/data/adblock/.pause_until
SNAP=/tmp/adblock_live.json

pause_left() {
    [ -f "$PAUSE_UNTIL" ] || { echo 0; return; }
    # BusyBox 的 tr 对 -d/-c 组合的顺序敏感，这里用 sed 取纯数字更稳
    u=$(sed -n 's/[^0-9]//gp' "$PAUSE_UNTIL" 2>/dev/null | head -n1)
    [ -n "${u:-}" ] || { echo 0; return; }
    r=$(( u - $(date +%s) ))
    [ "$r" -gt 0 ] && echo "$r" || echo 0
}
# 秒数 → 文案（「1 小时 20 分钟后恢复」）
pause_when() {
    s=${1:-0}
    [ "$s" -gt 0 ] 2>/dev/null || { echo ""; return; }
    d=$(( s / 86400 )); h=$(( (s % 86400) / 3600 )); m=$(( (s % 3600) / 60 ))
    if [ "$d" -ge 1 ]; then echo "$d 天 $h 小时后恢复"
    elif [ "$h" -ge 1 ]; then echo "$h 小时 $m 分钟后恢复"
    else echo "$m 分钟后恢复"; fi
}
# 「到明早」= 距离下一个本地 08:00 的秒数。
# 本机 libc 不读 /etc/localtime，所以本地时区固定用 TZ=CST-8 推：
# 本地当日已过秒 = (epoch + 8h) % 86400。
until_morning() {
    now=$(date +%s)
    t=$(( (now + 28800) % 86400 ))
    r=$(( 28800 - t ))
    [ "$r" -le 0 ] && r=$(( r + 86400 ))
    echo "$r"
}
# 统计快照：30 秒 TTL，过期就重跑 logstat.sh ui（只在烙页面时跑，不常驻）。
# 时间戳写旁路文件而不是用 stat —— BusyBox 的 stat 在部分 build 里没有 -c %Y。
snap_refresh() {
    now=$(date +%s); m=0
    [ -f "$SNAP.t" ] && m=$(cat "$SNAP.t" 2>/dev/null)
    case "${m:-}" in ''|*[!0-9]*) m=0 ;; esac
    # SNAP 由 statsd 每 3s 原子更新（logstat json -> .tmp -> mv），这里只读不写，
    # 避免与 statsd 并发覆盖同一文件导致读到半截 JSON。
    #
    # 【NF-SNAP-STALE 2026-11-17】原逻辑只判「文件不存在」才兜底现跑，
    # 于是 statsd 没在跑（或早期写入过 {"ok":false,"msg":"日志文件不存在"}）时，
    # 这个坏缓存会一直留在 /tmp/adblock_live.json 里，
    # 页面永远显示「等待数据」，而手动跑 logstat.sh 明明有数据。
    # 现在三条件任一成立就重跑：文件不存在 / 超过 30 秒没更新 / 内容是 ok:false。
    stale=0
    [ -s "$SNAP" ] || stale=1
    [ "$stale" = 0 ] && [ $(( now - m )) -gt 30 ] && stale=1
    if [ "$stale" = 0 ] && grep -q '"ok":false' "$SNAP" 2>/dev/null; then stale=1; fi
    if [ "$stale" = 1 ]; then
        if [ -f /data/adblock/logstat.sh ]; then
            sh /data/adblock/logstat.sh json 8000 > "$SNAP.new" 2>/dev/null
            # 只有拿到 ok:true 才覆盖，避免把坏结果再写回去
            if [ -s "$SNAP.new" ] && grep -q '"ok":true' "$SNAP.new" 2>/dev/null; then
                mv -f "$SNAP.new" "$SNAP"
                echo "$now" > "$SNAP.t" 2>/dev/null
            fi
        fi
        rm -f "$SNAP.new" 2>/dev/null
    fi
}
# 大数字缩写：1234→1.2k，23456→2.3万
hr() {
    n=${1:-0}
    case "$n" in ''|*[!0-9]*) echo "${n:-0}"; return ;; esac
    if [ "$n" -ge 10000 ]; then a=$(( n / 1000 )); echo "$(( a / 10 )).$(( a % 10 ))万"
    elif [ "$n" -ge 1000 ]; then a=$(( n / 100 )); echo "$(( a / 10 )).$(( a % 10 ))k"
    else echo "$n"; fi
}
# 以下统计相关函数直接解析 SNAP 中的 JSON（statsd 每 3s 用 logstat json 写入）。
# 原版桥期望 logstat 输出 SUM|/DOM|/CLI| 管道格式，与实际 JSON 输出不匹配，
# 导致屏幕实时统计恒为 0/等待数据。改为就地解析 JSON，不再依赖管道格式。
# jf: 从 JSON 文本抽取 "field":<value> 的裸值
jf() {
    awk 'BEGIN{l=""}{l=l $0}END{
        if(match(l,/"'"$1"'":[0-9.]+/))printf"%s",substr(l,RSTART,RLENGTH)
    }' "$2" 2>/dev/null | sed 's/.*://'
}
# jitems: 抽取 "arr":[{"k":"v","hits":N},...] 中每项的 name/ip 与 hits
# $1=数组名($2/3=两个键名) 输出 key\thits 行
jitems() {
    awk 'BEGIN{l=""}{l=l $0}END{
        if(!match(l,/"'"$1"'":\[/))exit
        s=substr(l,RSTART)
        if(match(s,/\][},]/))s=substr(s,1,RSTART)
        m=0
        while(match(s,/\{"name":"[^"]*","hits":[0-9]+\}|\{"ip":"[^"]*","hits":[0-9]+\}/)>0){
            it=substr(s,RSTART,RLENGTH)
            if(match(it,/"name":/)){k=it;sub(/^.*"name":"/,"",k);sub(/","hits".*$/,"",k)}
            else{k=it;sub(/^.*"ip":"/,"",k);sub(/","hits".*$/,"",k)}
            h=it;sub(/^.*"hits":/,"",h);sub(/\}$/,"",h)
            if(k!="")print k"\t"h
            s=substr(s,RSTART+RLENGTH); m++
            if(m>=6)break
        }
    }' "$2" 2>/dev/null
}
snap_sum() {
    case "${1:-2}" in
        2) jf blocked "$SNAP" ;;
        3) jf queries "$SNAP" ;;
        6) jf rate    "$SNAP" ;;
        7) jf blocked "$SNAP" ;;
        *) echo 0 ;;
    esac
}
# 域名榜：从 JSON "domains":[{"name":"x","hits":N}] 提取（设备实测逻辑）
dom_rows() {
    awk 'BEGIN{l=""}{l=l $0}END{
        if(!match(l,/"domains":\[/))exit
        s=substr(l,RSTART)
        if(match(s,/\][},]/))s=substr(s,1,RSTART)
        m=0
        while(match(s,/\{"name":"[^"]*","hits":[0-9]+\}/)>0){
            it=substr(s,RSTART,RLENGTH)
            k=it; sub(/^.*"name":"/,"",k); sub(/","hits".*$/,"",k)
            h=it; sub(/^.*"hits":/,"",h); sub(/\}$/,"",h)
            if(k!="")printf "<div class=\"adlr\"><span class=\"adnm\">%s</span><span class=\"adht\">%s</span></div>", k, h
            s=substr(s,RSTART+RLENGTH); m++
            if(m>=6)break
        }
    }' "$SNAP" 2>/dev/null
}
# 设备榜：从 JSON "clients":[{"ip":"x","hits":N}] 提取
cli_rows() {
    awk 'BEGIN{l=""}{l=l $0}END{
        if(!match(l,/"clients":\[/))exit
        s=substr(l,RSTART)
        if(match(s,/\]/))s=substr(s,1,RSTART)
        m=0
        while(match(s,/\{"ip":"[^"]*","hits":[0-9]+\}/)>0){
            it=substr(s,RSTART,RLENGTH)
            k=it; sub(/^.*"ip":"/,"",k); sub(/","hits".*$/,"",k)
            h=it; sub(/^.*"hits":/,"",h); sub(/\}$/,"",h)
            if(k!="")printf "<div class=\"adlr\"><span class=\"adnm\">%s</span><span class=\"adtg\">%s</span><span class=\"adht\">%s</span></div>", k, k, h
            s=substr(s,RSTART+RLENGTH); m++
            if(m>=6)break
        }
    }' "$SNAP" 2>/dev/null
}
# 规则源显示名
src_label() {
    case "$1" in
        steven) echo "StevenBlack" ;;
        antiad) echo "anti-AD" ;;
        hagezi) echo "hagezi PRO" ;;
        awa)    echo "AdBlock-CN" ;;
        *)      echo "$1" ;;
    esac
}
src_rows() {
    [ -f "$AD" ] || { echo "<div class='adsr'><span class='adsn2'>广告拦截未安装</span></div>"; return; }
    # 性能优化：src_status 实测单次 104 fork，旧写法每轮 bake 调两次
    # （src_rows 一次 + src_on_count 一次）。这里取一次并缓存到全局，
    # src_on_count 直接复用，省掉一半。
    [ -n "${_SRC_STATUS:-}" ] || _SRC_STATUS=$(sh "$AD" src_status 2>/dev/null)
    printf '%s\n' "$_SRC_STATUS" | while IFS='|' read -r nm on cnt ver up; do
        [ -n "${nm:-}" ] || continue
        lb=$(src_label "$nm")
        if [ "${on:-0}" = "1" ]; then
            bt="<a href='act:adsrc:$nm' class='adsw on'>停用</a>"
        else
            bt="<a href='act:adsrc:$nm' class='adsw off'>启用</a>"
        fi
        printf "<div class='adsr%s'><span class='adsn2'>%s</span>" \
               "$([ "${on:-0}" = "1" ] && echo '' || echo ' dim')" "$lb"
        printf "<span class='adsc'>%s 条</span>%s</div>" "${cnt:-0}" "$bt"
    done
}
# 四个源里还有几个是开着的（全关 = 拦截实际上没规则可拦）
src_on_count() {
    [ -f "$AD" ] || { echo 0; return; }
    # 复用 src_rows 已取得的 src_status 输出（未取过才自己跑一次）
    [ -n "${_SRC_STATUS:-}" ] || _SRC_STATUS=$(sh "$AD" src_status 2>/dev/null)
    n=$(printf '%s\n' "$_SRC_STATUS" | awk -F'|' '$2=="1"{c++} END{print c+0}')
    echo "${n:-0}"
}

# ── 24 小时拦截曲线数据 ────────────────────────────────────────────────
# 数据来自 ad-hourly.sh（每小时把 dnsmasq.log 增量归档到 /data/adblock/hourly/）。
# 为什么不能直接从日志现算：日志超 8MB 会被清空、重启也会丢，
# 只有落盘的小时文件能让曲线回溯满 24 小时。
AH=${AH:-/data/adblock/ad-hourly.sh}
SU=${SU:-/data/adblock/srcupdate.sh}
AUPD_F=/tmp/u60pro-adup.pid
AUPD_L=/tmp/u60pro-adup.log
# 「一键更新」是否在跑：pid 文件存在且进程还活着
adup_busy() {
    [ -f "$AUPD_F" ] || return 1
    _p=$(cat "$AUPD_F" 2>/dev/null)
    [ -n "${_p:-}" ] || { rm -f "$AUPD_F" 2>/dev/null; return 1; }
    kill -0 "$_p" 2>/dev/null || { rm -f "$AUPD_F" 2>/dev/null; return 1; }
    return 0
}
# 后台跑 srcupdate.sh all；4 源依次下载+转换+重新应用，耗时 1-3 分钟，
# 必须 nohup 后台，否则桥循环被堵死、屏幕所有按钮失响应（云控按钮踩过同一个坑）。
adup_bg() {
    [ -f "$SU" ] || return 1
    adup_busy && return 0
    : > "$AUPD_L" 2>/dev/null
    nohup sh -c "sh '$SU' all >'$AUPD_L' 2>&1; echo \$? > /tmp/u60pro-adup.rc; rm -f '$AUPD_F'" \
        >/dev/null 2>&1 </dev/null &
    echo $! > "$AUPD_F"
    return 0
}
# NF-AD-ASYNC：开/关/源开关的后台执行器。
# 原来 act:adbt:on / act:adsrc:* 在桥主循环里**同步**调 sh adblock.sh on，
# 它要把四个源合并 sort -u（40 万行，真机 5~6 秒）+ dnsmasq 重启加载
# 23 万条（又是数秒），真机实测 on 最长 14 秒。这段时间桥循环停转，
# 所有按钮都没响应 —— 用户说的「开关按钮响应很慢」就是这个。
# 现在：后台 nohup 执行，桥立即返回、马上刷新界面；完成后自动 bake_all 把新状态铺上去。
ADM_F=/tmp/u60pro-adm.pid
adm_busy() {
    [ -f "$ADM_F" ] || return 1
    _p=$(cat "$ADM_F" 2>/dev/null)
    [ -n "${_p:-}" ] || { rm -f "$ADM_F" 2>/dev/null; return 1; }
    kill -0 "$_p" 2>/dev/null || { rm -f "$ADM_F" 2>/dev/null; return 1; }
    return 0
}
# adm_bg <adblock.sh 子命令> [参数]
adm_bg() {
    adm_busy && { say "adm busy, skip: $*"; return 0; }
    _ac="$1"; _aa="${2:-}"
    nohup sh -c "sh '$AD' $_ac $_aa >/dev/null 2>&1; rm -f '$ADM_F'; '$(readlink -f "$0" 2>/dev/null || echo /data/plugins/u60pro-devui/adblock-bridge.sh)' bake >/dev/null 2>&1"         >/dev/null 2>&1 </dev/null &
    echo $! > "$ADM_F"
    say "adm async begin: $* pid=$!"
    return 0
}
hr_max() {
    # 24 小时峰值：最近 24 个整点里单小时最大拦截数
    v=$(sh "$AH" rows 2>/dev/null | awk '$1=="max"{print $2}')
    case "${v:-}" in ''|*[!0-9]*) echo 0 ;; *) echo "$v" ;; esac
}
hr_total() {
    # 24 小时合计：最近 24 小时拦截总数
    v=$(sh "$AH" rows 2>/dev/null | awk '$1=="total"{print $2}')
    case "${v:-}" in ''|*[!0-9]*) echo 0 ;; *) echo "$v" ;; esac
}
# ── 24 小时折线（纯 CSS 斜线拼段）─────────────────────────────────────
# litehtml 限制：无 <img>（load_image 空实现）、无 CSS transform（不能旋转）。
# 折线的做法：每个相邻两点之间画一条由小方块堆成的"斜线楼梯"。
#   两点值 v1/v2，横跨 CW/23 px，纵向差 dh；用 N 个小方块逐个下移，
#   方块足够小（2px）时肉眼就是一条平滑斜线。
#   面积层不再画（用户要折线），只保留 2px 亮线 + 峰值点高亮。
hr_curve() {
    sh "$AH" rows 2>/dev/null | awk '
    BEGIN{
        # 【NF-CURVE-LN 2026-11-17】恢复「心率折线」样式（用户指定要这种）。
        # 之前线段看不见的真正原因不是算法，而是 style.css 里从来没有
        # `.adc .ln` 的定义 —— 那些 <b> 退回普通行内元素，3px×2px 的小方块
        # 既没有 position:absolute 也没有背景色，肉眼完全不可见。
        # 因此这里保持折线算法不变，配套在 style.css 里补齐 .ln 的定位与配色。
        CW=284; CH=52; N=24
        i=0
    }
    $1=="max"{ mx=$2+0 }
    $1=="total"{ next }
    /^[0-9][0-9] /{ vals[i]=$2+0; i++ }
    END{
        if(i<2){ printf "<div class=\"adc0\">暂无数据</div>"; exit }
        step=CW/(N-1)
        printf "<div class=\"adc\">"
        # 【NF-CURVE-LN3】按用户提供的旧版截图，24 小时区是「朴素心率折线」：
        # 没有网格线、没有明显基线轴，只有一条连续折线 + 峰值点。
        # 之前的 .gk 网格和 .ax 基线会让浅色卡片看起来像多了几条边框，故去掉。
        # 逐段画折线：每段内插 SUB 个小方块，连成一条斜线
        # 【NF-CURVE-LN2】0 值原来落在 bottom:0，正好压在卡片底边，
        # 整条线看起来就像一条边框 —— 用户因此认为「24 小时没有显示」。
        # 现在给 0 值留 5px 底座（BASE），并加粗到 3px，形成一条浮在卡片
        # 内部、连续可辨的折线；0 值段用暗青 .ln.z，有数据段用亮青色。
        for(i=0; i<N-1; i++){
            v1=vals[i]; v2=vals[i+1]
            if(mx>0){ h1=int(v1*1.0/mx*CH+0.5); h2=int(v2*1.0/mx*CH+0.5) }
            else { h1=0; h2=0 }
            x1=i*step; SUB=8
            for(s=0; s<SUB; s++){
                t=s*1.0/(SUB-1)
                x=x1+t*step
                h=h1+(h2-h1)*t
                # 【NF-CURVE-LN2b】设备是 BusyBox awk，不支持 awk 的三元运算符：
                # `cls=(h<=0.5) ? "ln z" : "ln"` 会被求值成 1，生成 class="1"，
                # 所有线段因此失去 .ln 类名（页面上线又"消失"）。必须用 if。
                cls="ln"
                if(h<=0.5) cls="ln z"
                h=h+5
                # 峰值点高亮
                if(mx>0 && v1==mx && s==0) cls="ln pk"
                if(mx>0 && v2==mx && s==SUB-1) cls="ln pk"
                # left 不能为负：litehtml 会把负坐标直接裁掉，第一段整段消失
                lx=int(x-1); if(lx<0) lx=0
                printf "<b class=\"%s\" style=\"left:%dpx;width:3px;height:3px;bottom:%dpx\"></b>", cls, lx, int(h)
            }
        }
        printf "</div>"
    }'
}

# ── Mihomo：安装目录探测 / 是否在跑 / 执行控制 ──────────────────────────
# 目录有两套：新版 KANO 插件（猫猫免流版）装在 /data/ufi-tools/mihomo，
# 旧的一体包（我方 start.sh 的 Mihomo 自启）在 /data/plugins/mihomo。
# 两边都探，哪套在就用哪套 —— 免得用户装的是 A 套装而按钮找不到 B 套。
mhm_dir() {
    # 【装在哪就联动哪，以高级后台的安装目录为准】
    # 高级后台（Mihomo 插件）把内核装在 /data/ufi-tools/mihomo，这是唯一正主。
    # /data/kano_plugins/mihomo、/data/plugins/mihomo、/data/mihomo 都是
    # 指向它的软链（readlink -f 都解析到 /data/ufi-tools/mihomo），
    # 内核进程的 -d 可能显示成软链路径，所以优先取真实路径。
    for d in /data/ufi-tools/mihomo; do
        [ -f "$d/mm.sh" ] && { printf '%s' "$d"; return 0; }
    done
    # 内核在跑：读进程 -d，并用 readlink -f 还原成真实目录
    for _p in $(pidof mihomo 2>/dev/null); do
        [ -r "/proc/$_p/cmdline" ] || continue
        _d=$(tr '\0' '\n' < "/proc/$_p/cmdline" 2>/dev/null \
             | awk 'f{print; exit} $0=="-d"{f=1}')
        [ -n "${_d:-}" ] || continue
        _r=$(readlink -f "$_d" 2>/dev/null); [ -n "${_r:-}" ] && _d="$_r"
        [ -f "$_d/mm.sh" ] && { printf '%s' "$_d"; return 0; }
    done
    # 最后按候选目录兜底（软链路径也认，解析后归一到真实目录）
    for d in /data/kano_plugins/mihomo /data/plugins/mihomo /data/mihomo; do
        [ -f "$d/mm.sh" ] || continue
        _r=$(readlink -f "$d" 2>/dev/null); [ -n "${_r:-}" ] && d="$_r"
        printf '%s' "$d"; return 0
    done
    return 1
}
mhm_up() {
    pidof mihomo >/dev/null 2>&1 && return 0
    d=$(mhm_dir 2>/dev/null) || return 1
    p=$(cat "$d/mihomo.pid" 2>/dev/null | tr -d ' \r\n')
    [ -n "$p" ] && [ -d "/proc/$p" ] && return 0
    return 1
}
# 控制一律走 mm.sh（内核 + iptables 重定向 + DNS 劫持 + TUN 策略路由），
# 只起内核不算透明代理生效。后台跑，别把桥的日志循环堵住。
mhm_do() {
    d=$(mhm_dir 2>/dev/null) || return 1
    nohup sh "$d/mm.sh" "$1" >>/tmp/u60pro-mhm-tap.log 2>&1 </dev/null &
    return 0
}
mhm_pend() { [ -f "$PEND" ] && head -n1 "$PEND" 2>/dev/null || echo ""; }
mhm_pend_age() {
    [ -f "$PEND" ] || { echo 999; return; }
    t=$(sed -n 2p "$PEND" 2>/dev/null); [ -n "$t" ] || t=0
    echo $(( $(date +%s) - t ))
}

# ── 把状态「烙」进子页（官方程序只认死文本，不会自己算）────────────────
bake_ad() {
    st=$(ad_state); rl=$(ad_rules)
    left=$(pause_left)
    snap_refresh
    if [ "$left" -gt 0 ]; then
        ptag="已暂停"; pcls=" off"; psub="$(pause_when "$left")"
    elif [ "$st" = yes ]; then
        ptag="拦截中"; pcls=" on";  psub="某个网站打不开时先停一下"
    else
        ptag="未拦截"; pcls=" off"; psub="全部规则已停用，所有设备直连"
    fi
    if [ "$left" -gt 0 ]; then txt="已暂停"
    elif [ "$st" = yes ]; then txt="已开启"
    else txt="已关闭"; fi
    nb=$(snap_sum 2); nq=$(snap_sum 3); nr=$(snap_sum 6); nt=$(snap_sum 7)
    [ -n "${nb:-}" ] || nb=0; [ -n "${nq:-}" ] || nq=0
    [ -n "${nr:-}" ] || nr=0; [ -n "${nt:-}" ] || nt=0
    # 还没抓到过日志时 logstat 会给 -1，按 0 显示
    [ "$nb" -lt 0 ] 2>/dev/null && nb=0
    [ "$nq" -lt 0 ] 2>/dev/null && nq=0
    if [ "$nb" -eq 0 ] 2>/dev/null && [ "$nq" -eq 0 ] 2>/dev/null; then
        stat_cells="<div class='adst'><span class='adsn'>--</span><span class='adsl'>等待数据</span></div>"
        stat_cells="$stat_cells<div class='adst'><span class='adsn'>--</span><span class='adsl'>等待数据</span></div>"
    else
        stat_cells="<div class='adst'><span class='adsn'>$(hr "$nb")</span><span class='adsl'>拦截次数</span></div>"
        stat_cells="$stat_cells<div class='adst'><span class='adsn'>$(hr "$nq")</span><span class='adsl'>查询次数</span></div>"
    fi
    stat_cells="$stat_cells<div class='adst'><span class='adsn'>${nr}%</span><span class='adsl'>拦截率</span></div>"
    stat_cells="$stat_cells<div class='adst'><span class='adsn'>$(hr "$nt")</span><span class='adsl'>今日累计</span></div>"
    drows=$(dom_rows); [ -n "${drows:-}" ] || drows="<div class='adlr'><span class='adnm'>暂无数据</span></div>"
    crows=$(cli_rows); [ -n "${crows:-}" ] || crows="<div class='adlr'><span class='adnm'>暂无数据</span></div>"
    srows=$(src_rows)
    [ -n "${srows:-}" ] || srows="<div class='adsr'><span class='adsn2'>读取中…</span></div>"
    son=$(src_on_count)
    hmax=$(hr_max); htot=$(hr_total)
    hbars=$(hr_curve)
    if [ "$st" = yes ]; then tog="关闭拦截"; rlb="点此关闭全部规则（手机电脑立即恢复直连）"
    else tog="开启拦截"; rlb="点此开启全部规则"; fi
    # 【NF-ADUP】一键更新：后台跑 srcupdate.sh all（4 源全下载 + 重新应用），
    # 目录下载要几分钟，绝不能同步等（会把桥循环卡死，屏幕点不动）。
    if adup_busy; then
        adup_txt="更新中…"
    else
        adup_txt="一键更新"
    fi
    # 【v0.3.8.53】开机自启开关（默认关闭）
    bo=$(ad_boot)
    if [ "$bo" = "1" ]; then bcls=" on"; bts="已开"
    else bcls=" off"; bts="已关"; fi
    [ -d "$UI" ] || return 1
    t="$UI/.adblock.new.html"
    cat > "$t" <<HTMLEOF
<!DOCTYPE html>
<html lang="zh-CN">
<head><meta charset="UTF-8"><link rel="stylesheet" href="style.css"></head>
<body class="{{THEME}}">
  {{STATUSBAR}}
  <div class="subtop"><a href="act:backfunc" id="bk" class="bk"></a><a href="act:backfunc" class="tl">广告拦截</a></div>
  <div class="card" style="display:block;padding:11px 10px 8px;">
    <div class="adsect" style="padding:0 4px;">最近 24 小时 <span class="adsub2">峰值 $(hr "$hmax") · 合计 $(hr "$htot") 条</span></div>
    $hbars
    <div class="adcax"><span>24 小时前</span><span>12 小时前</span><span>现在</span></div>
  </div>
  <div class="card" style="display:block;padding:11px 14px 12px;">
    <div class="adtop">
      <span class="adtt">拦截状态</span><span class="adbt$pcls">$ptag</span>
      <span class="adsub">$psub</span>
    </div>
    <div class="adpbs">
      <a href="act:adp:600" class="adpb">10分钟</a><a href="act:adp:3600" class="adpb">1小时</a><a href="act:adp:morning" class="adpb">到明早</a><a href="act:adp:86400" class="adpb">24小时</a>
    </div>
    <div class="adpbs" style="margin-top:6px;">
      <a href="act:adp:0" class="adpb" style="width:96px;">恢复拦截</a>
    </div>
    <div class="adtip">暂停后所有设备都放行，到时自动恢复；也可以点「恢复拦截」立即生效。</div>
  </div>
  <div class="card" style="display:block;padding:11px 14px 12px;">
    <div class="adsect">拦截统计 · 实时活动</div>
    <div class="adgrd" style="margin-top:7px;">$stat_cells</div>
  </div>
  <div class="card" style="display:block;padding:11px 6px 6px;">
    <div class="adsect" style="padding:0 8px;">拦截最多</div>
    <div style="display:block;margin-top:4px;">$drows</div>
  </div>
  <div class="card" style="display:block;padding:11px 6px 6px;">
    <div class="adsect" style="padding:0 8px;">查询最多的设备</div>
    <div style="display:block;margin-top:4px;">$crows</div>
  </div>
  <div class="card" style="display:block;padding:11px 6px 6px;">
    <div class="adsect" style="padding:0 8px;">规则源 <span class="adsub2">已启用 $son / 4</span></div>
    <div style="display:block;margin-top:4px;">$srows</div>
    <div class="adtip" style="padding:0 8px;">与后台「广告拦截」共用同一份名单，这里改完后台同步生效；停用只是不加载该名单，文件仍在。</div>
  </div>
  <div class="card adcen" style="display:block;padding:11px 14px 12px;text-align:center;">
    <div class="adsect">防护规则</div>
    <div class="adstate">$txt · 生效规则 $rl 条</div>
    <div class="adbar" style="margin-top:9px;">
      <a href="act:adbt:toggle" class="blc wide"><b>$tog</b></a>
      <a href="act:adbt:repair" class="blc narrow"><b>重新应用</b></a>
    </div>
    <div class="adbar" style="margin-top:6px;">
      <a href="act:adup:all" class="blc wide"><b>$adup_txt</b></a>
      <a href="act:adbt:boot" class="blc narrow"><b>开机自启·$bts</b></a>
    </div>
    <div class="adnote">$rlb，切换后 dnsmasq 重启需 2-5 秒。点完请返回再进入本页查看最新状态。「一键更新」会依次拉取 4 个规则源并重新生效，约需 1-3 分钟。「开机自启」默认关闭，开启后每次开机自动恢复拦截。</div>
  </div>
  <div class="card adcen" style="display:block;padding:9px 14px;text-align:center;">
    <div class="adtip" style="margin-top:0;">连接 U60 的手机、电脑都生效，不用单独设置。与后台「广告拦截」共用同一份规则。</div>
  </div>
  <div class="pgpad"></div>
</body>
</html>
HTMLEOF
    [ -s "$t" ] || return 1
    mv -f "$t" "$PAGE" 2>/dev/null
    return 0
}

# ── Mihomo API：节点列表 / 切换 / 延迟（v0.3.9.4 屏幕端节点管理）────────
# 为什么走 API 而不是读 config.yaml：节点名来自 proxy-providers（机场1 订阅），
# 订阅内容只在内核内存里解析出来，config.yaml 里根本没有具体节点名。
# 内核 API 监听 127.0.0.1:9999（见 config.yaml external-controller: :9999），
# secret 为空 ⇒ 不需要 Authorization 头。
MMAPI="http://127.0.0.1:9999"

# 归属的组名不写死。
# 【自适应修复】旧实现 MMGRP="国外节点" 是按某一份订阅配置的组名定死的，
# 换一份配置（原装默认配置、别人的订阅、自建组）就整个页面失效 ——
# 组名对不上 ⇒ 拉不到成员 ⇒ 显示「读不到节点」。
# 现在改成动态发现：见 mm_pick_group 的注释，结果记在 $MMG。

# URL 编码：只把「非 unreserved」的字节转成 %XX，放行 [A-Za-z0-9-_.~]。
# 两个坑，都是实测踩出来的：
#  ① 图省事把每个字节都编码 ⇒ 字母数字也变成 %31 / %78，mihomo 按字面量比对
#    路由，%31 ≠ "1" ⇒ 一律 "Resource not found"。
#  ② 用 `od | sed | while read` 逐字节处理会丢掉最后一个字节（末行没有换行符，
#    read 在 EOF 处返回非零，那一次循环体不执行）—— 名字尾巴 "x1.2" 会变成
#    "x1."，同样 404。改用 `for b in $(od ...)`：分词不依赖换行，一个不丢。
mm_urlenc() {
    _o=""
    for _b in $(printf '%s' "$1" | od -An -tx1); do
        case "$_b" in
            2d|2e|5f|7e|3[0-9]|4[1-9a-f]|5[0-9a]|6[1-9a-f]|7[0-9a])
                _o="$_o$(printf "\\$(printf '%03o' 0x$_b)")" ;;
            *)  _o="$_o%$_b" ;;
        esac
    done
    printf '%s' "$_o"
}

# ═══════════════════════════════════════════════════════════════════════
# 【自适应核心】解析 /proxies 一次，产出组表缓存，供所有函数查询。
# 为什么必须这样：任意配置的组结构都不同——
#   · 原厂配置：漏网之鱼 → 直接挂 18 个机场节点
#   · 自制配置：漏网之鱼 → 全局出口 → 国外出口 → 节点（两层套组）
# 写死「取组的 all 就是节点」在第二种配置下必然空白。
# 所以这里把「组 → 递归展开后的真节点」一次算清，存成表。
# ═══════════════════════════════════════════════════════════════════════
MMTABLE=/tmp/u60-mm-gtable
MMTYPEMAP=/tmp/u60-mm-typemap

# 生成组表缓存。格式：
#   组名 <TAB> type <TAB> 直节点数 <TAB> 展开节点数 <TAB> 展开节点(逗号分隔)
# 缓存 30 秒：订阅刷新后最多 30 秒跟上，又不会每轮 bake 都重算。
mm_build_table() {
    _now=$(date +%s)
    if [ -s "$MMTABLE" ]; then
        _mt=$(stat -c %Y "$MMTABLE" 2>/dev/null || echo 0)
        [ $(( _now - _mt )) -lt 30 ] && return 0
    fi
    _j=$(mm_all_json)
    [ -n "$_j" ] || return 1
    # 【必须先去嵌套】真实 API 里每个对象含 "extra":{} 和 "history":[...]。
    # 直接 tr '{' '\n' 会被这些嵌套的 { 切断，导致 "all" 与 "name"/"type"
    # 落在不同的行上（实测 all 在 name 之前），按行解析就会全部丢空。
    # 先把这两个字段整段删掉，剩下每行恰好是一个代理对象的完整键值。
    printf '%s' "$_j" \
    | sed 's/"history":\[[^]]*\]//g; s/"extra":{[^}]*}//g' \
    | tr '{' '\n' | awk -v TAB="$MMTABLE" '
    {
        nm = ""; ty = ""; all = ""
        if (match($0, /"name":"[^"]*"/)) nm = substr($0, RSTART + 8, RLENGTH - 9)
        if (match($0, /"type":"[^"]*"/)) ty = substr($0, RSTART + 8, RLENGTH - 9)
        if (match($0, /"all":\[[^]]*\]/)) all = substr($0, RSTART + 7, RLENGTH - 8)
        if (nm != "" && ty != "") {
            TY[nm] = ty
            ALL[nm] = all
            if (ty == "Selector" || ty == "URLTest" || ty == "Fallback" || ty == "LoadBalance" || ty == "Relay") GT[nm] = 1
        }
    }
    END {
        for (g in GT) {
            # 直接真节点数
            d = 0
            k = split(ALL[g], A, ",")
            for (i = 1; i <= k; i++) {
                x = A[i]; gsub(/^"|"$/, "", x)
                if (x != "" && !(x in GT) && x != "DIRECT" && x != "REJECT" && x != "REJECT-DROP" && x != "PASS" && x != "COMPATIBLE" && x != "GLOBAL") d++
            }
            # BFS 展开（限深 5 层防环）
            delete SEEN; delete OUT; delete OV
            head = 1; tail = 0; nout = 0
            k = split(ALL[g], A, ",")
            for (i = 1; i <= k; i++) {
                x = A[i]; gsub(/^"|"$/, "", x)
                if (x != "") { Q[++tail] = x; QD[tail] = 1 }
            }
            while (head <= tail) {
                cur = Q[head]; dep = QD[head]; head++
                if (cur == "" || (cur in SEEN)) continue
                SEEN[cur] = 1
                builtin = (cur == "DIRECT" || cur == "REJECT" || cur == "REJECT-DROP" || cur == "PASS" || cur == "COMPATIBLE" || cur == "GLOBAL")
                # 【内置策略不能当节点】名字不在内置清单里、但 type 是 Direct/Reject/
                # Pass/Compatible 的（如自定义的"本地直连" type=Direct），
                # 也属于内置策略，不是可测速的真节点。
                bty = ""
                if (cur in TY) bty = TY[cur]
                if (bty == "Direct" || bty == "Reject" || bty == "RejectDrop" || bty == "Pass" || bty == "Compatible" || bty == "Dns" || bty == "Block" || bty == "Drop") builtin = 1
                if (!(cur in GT) && !builtin) {
                    if (!(cur in OUT)) { OUT[cur] = 1; OV[++nout] = cur }
                    continue
                }
                if ((cur in GT) && dep < 5) {
                    k2 = split(ALL[cur], B, ",")
                    for (j = 1; j <= k2; j++) {
                        y = B[j]; gsub(/^"|"$/, "", y)
                        if (y == "" || (y in SEEN)) continue
                        Q[++tail] = y; QD[tail] = dep + 1
                    }
                }
            }
            es = ""
            for (i = 1; i <= nout; i++) es = es (es == "" ? "" : ",") OV[i]
            # 【v0.3.9.5 新增 · 子组数】
            # 用途：判断该组是不是「容器组」——成员里还套着其它组。
            # 真机踩坑：国内出口/国外出口 这种组，成员全是子组（国外自动优选、
            # 国外节点…），本身没有直接节点。旧版只按「是否被规则点名」决定
            # 是否显示，结果这两个用户最需要切换的主出口组被当成分流目标整个
            # 隐藏，屏幕上只剩 6 个组，用户看到的就是「只能单独选一个节点」。
            # 正确判据：成员里含子组 = 容器 = 出口组，必须显示。
            ng = 0
            k = split(ALL[g], A2, ",")
            for (i = 1; i <= k; i++) {
                x2 = A2[i]; gsub(/^"|"$/, "", x2)
                if (x2 != "" && (x2 in GT)) ng++
            }
print g "\t" TY[g] "\t" d "\t" nout "\t" es "\t" ng > TAB
        }
    }'
    return 0
}

# 列出候选组：只有「能展开出真节点」的组才算候选。
# 排序：Selector 优先，然后按展开节点数降序。
mm_list_groups() {
    mm_build_table
    [ -s "$MMTABLE" ] || return 1
    # 组表列：$1=组名 $2=type $3=直接节点数 $4=展开节点数 $5=展开节点串
    # 排序辅助列 p 插在最前面，sort 后按 $1 p, $6 展开数排，再还原成
    #   「组名 type 直接数 展开数」四列，供页面 read -r 取值。
    # ⚠ 之前的版本 sort 后写 $4/$5，实际取到的是「排序位」和「直接数」，
    #   导致页面组标签显示的是直连节点数而不是展开数（套组配置下全是错数）。
    awk -F'\t' '$4 >= 1 {
        p = ($2 == "Selector") ? 0 : 1
        printf "%s\t%s\t%s\t%s\t%s\t%s\n", p, $1, $2, $3, $4, $5
    }' "$MMTABLE" | sort -t"$(printf '\t')" -k1,1n -k5,5nr \
    | awk -F'\t' '{printf "%s\t%s\t%s\t%s\n", $2, $3, $4, $5}'
}

# 取某组「展开后的真节点」（一行一个，按原顺序）
mm_group_members() {
    mm_build_table
    [ -s "$MMTABLE" ] || return 0
    # 【转义还原】mihomo 的 JSON 里尖括号被写成 \u003e（防 XSS），
    # 节点名「英国->格鲁吉亚」到屏幕就变成「英国-\u003e格鲁吉亚」。
    # 这里统一还原常见转义，屏幕才显示得正常。
    awk -F'\t' -v g="$1" '$1 == g {
        n = split($5, A, ",")
        for (i = 1; i <= n; i++) if (A[i] != "") print A[i]
        exit
    }' "$MMTABLE" \
    | sed 's/\\u003e/>/g; s/\\u003c/</g; s/\\u0026/\&/g; s/\\u0027/'"'"'/g; s/\\u0022/"/g'
}

# 某组「直接」真节点数（不含下钻）
mm_group_direct() {
    mm_build_table
    awk -F'\t' -v g="$1" '$1 == g { print $3; exit }' "$MMTABLE"
}

mm_group_now() {
    _g=$(mm_urlenc "$1")
    curl -s -m 6 "$MMAPI/proxies/$_g" 2>/dev/null \
        | sed 's/.*"now":"\([^"]*\)".*/\1/'
}

# 切换组内节点。成功返回 0（内核成功时返回 204 空体）
mm_switch() {
    _g=$(mm_urlenc "$1")
    _n=$2
    # 节点名里可能有双引号/反斜杠，做最小转义再塞进 JSON
    _ne=$(printf '%s' "$_n" | sed 's/\\/\\\\/g; s/"/\\"/g')
    _code=$(curl -s -m 10 -o /dev/null -w '%{http_code}' -X PUT \
        -H 'Content-Type: application/json' \
        -d "{\"name\":\"$_ne\"}" "$MMAPI/proxies/$_g" 2>/dev/null)
    [ "$_code" = "204" ] || [ "$_code" = "200" ]
}

# ── 组自动发现（自适应任意配置）──────────────────────────────────────────
# 【为什么必须动态发现】屏幕节点页要列出「可选的节点」，但节点归属哪个组
# 完全取决于用户当前的 config.yaml：
#   本项目的订阅配置：国外节点 / 国内节点 / 国外自动优选 / 国内自动优选 / 全局出口
#   原装默认配置：    可能叫 Proxy / 节点选择 / Auto / 手动切换 …
#   别人的订阅：      五花八门
# 原来写死 MMGRP="国外节点"，换配置就整页失效。所以这里从内核 API 反查真实结构。
#
# 判定「可当节点页数据源」的条件（按优先级）：
#  ① 类型是 Selector（手动选，点了能生效）—— 最符合「点节点就切换」的交互
#     URLTest/Fallback 也能列（只读展示 + 显示当前优选），排在其后
#  ② 成员里至少有一个「真节点」（不在 proxies 表里的组/内置策略名之外）
#  ③ 成员数 ≥ 2（只有一个成员的组没有选择意义）
#
# 输出每行：<组名>\t<类型>\t<真节点数>\t<总成员数>
# 按「类型优先级, 真节点数降序」排好，第一行就是最该用的组。

# 取全部 proxies 的原始 JSON（一次请求，多处复用，避免反复握手）
mm_all_json() {
    curl -s -m 8 "$MMAPI/proxies" 2>/dev/null
}

# 从全量 JSON 里判定哪些名字是「策略组/内置策略」（不是真节点）。
# 真节点只存在于 provider 中，顶层 proxies 表里出现的基本都是组和内置策略；
# 但有些配置会把节点也放顶层，所以这里只把明确的组类型挑出来当"非节点"。
# 【坑】内置策略（DIRECT / REJECT / REJECT-DROP / PASS / COMPATIBLE）在 API 里
# 也带 name+type 字段，但 type 值不是 Selector/URLTest 这类，写法可能是
# "Direct"/"Reject"/"RejectDrop"/"Pass"/"Compatible"，也可能是全大写。
# 漏掉它们的后果：广告拦截组的成员 REJECT/DIRECT 被当成"真节点"，
# 于是「广告拦截」被误判成可选的节点组，出现在节点列表里。
mm_group_names() {
    printf '%s' "$1" | tr '{' '\n' \
        | sed -n 's/.*"name":"\([^"]*\)".*"type":"\(Selector\|URLTest\|Fallback\|LoadBalance\|Relay\|Direct\|Reject\|RejectDrop\|Pass\|Compatible\|Block\|Drop\)".*/\1/p'
    # 内置策略名本身也当"非节点"处理，不依赖 type 字段的写法差异
    printf 'DIRECT\nREJECT\nREJECT-DROP\nPASS\nCOMPATIBLE\nGLOBAL\n' 
}


# 取当前配置里的「最终出口组」——从规则尾部倒推，不写死任何组名。
# 原理：mihomo 规则从上往下匹配，最后兜底的规则（MATCH / 最后一条）指向的组
# 就是「所有没被前面规则命中的流量的出口」，也就是用户心里的"主节点组"。
# 兼容写法：
#   - MATCH,漏网之鱼
#   - "MATCH,\U0001F1E8\U0001F1F3 大陆"
#   - - MATCH,Proxy
# 先看内核 API 的 /rules（已解析好、带 unicode），取最后一个 MATCH 的 proxy；
# 拿不到再退回读 config.yaml 原文。
mm_final_group() {
    _fg=$(curl -s -m 8 "$MMAPI/rules" 2>/dev/null \
        | tr '}' '\n' | sed -n 's/.*"proxy":"\([^"]*\)".*/\1/p' | tail -n1)
    if [ -n "${_fg:-}" ]; then printf '%s' "$_fg"; return 0; fi
    # 退回 config.yaml：找 MATCH 或最后一行 "- RULE...,组名"
    _cf=""
    _md=$(mhm_dir 2>/dev/null) && _cf="$_md/config.yaml"
    [ -f "${_cf:-}" ] || _cf=/data/ufi-tools/mihomo/config.yaml
    [ -f "${_cf:-}" ] || return 1
    _fg=$(sed -n 's/.*MATCH[[:space:]]*,[[:space:]]*["'"'"']\{0,1\}\([^"'"'"',]*\)["'"'"']\{0,1\}[[:space:]]*$/\1/p' "$_cf" | tail -n1)
    [ -n "${_fg:-}" ] || return 1
    printf '%s' "$_fg"
}

# ══════════════════════════════════════════════════════════════════════
# 【自适应分组】屏幕显示哪些「组」，完全由当前配置的结构推导，不写死。
#
# 为什么不能把所有组都摆上屏幕：
#   同一份配置里通常有 30+ 个组，其中绝大多数是「分流目标」
#   （Apple / Netflix / 抖音 / Telegram …），它们的意义是“某类流量走这里”，
#   不是“我要换出口”。全摆出来屏幕上就是一堆标签，根本没法点。
#
# 判定「出口组」的两条依据（都与具体配置无关）：
#   ① MATCH 兜底规则指向的组 —— 这是“其余所有流量”的出口，必是出口组
#   ② 本身就是“地区/策略容器”的组 —— 其成员里有真节点、且不是被规则
#      点名消费的分流组
# 这样：
#   · 装原厂配置 → 自动显示原厂的出口组（如「总模式」「漏网之鱼」）
#   · 换成自定义配置 → 自动显示自定义的（如「漏网之鱼」「全局出口」）
#   换配置后 30 秒内（组表缓存周期）自动跟上，不需要改任何代码。
# ══════════════════════════════════════════════════════════════════════
MMRULES_CACHE=/tmp/u60-mm-rules.cache

# 取「规则里被消费的分流组」集合（这些不作为出口组列出）
mm_rule_targets() {
    _now=$(date +%s)
    if [ -s "$MMRULES_CACHE" ]; then
        _mt=$(stat -c %Y "$MMRULES_CACHE" 2>/dev/null || echo 0)
        [ $(( _now - _mt )) -lt 60 ] && { cat "$MMRULES_CACHE"; return 0; }
    fi
    curl -s -m 8 "$MMAPI/rules" 2>/dev/null \
        | tr '{' '\n' \
        | sed -n 's/.*"proxy":"\([^"]*\)".*/\1/p' \
        | sort -u > "$MMRULES_CACHE" 2>/dev/null
    cat "$MMRULES_CACHE" 2>/dev/null
}

# 列出「出口组」：自适应任意配置。
# 输出 4 列：组名 <TAB> type <TAB> 直接节点数 <TAB> 展开节点数
# 排序：主出口（MATCH 目标）排第一，其余按展开节点数降序。
mm_exit_groups() {
    mm_build_table
    [ -s "$MMTABLE" ] || return 1
    # 【v0.3.9.5 · 完全自适应：配置里有什么组就显示什么组】
    # 历史教训（两次都翻车）：
    #   ① 最初：凡「被规则点名」的组一律隐藏。
    #      → 用户配置 rules 全指向 国内出口/国外出口，这两个主出口被隐藏，
    #        屏幕只剩 6 个组，用户看到的就是「没有分流，只能单挑一个节点」。
    #   ② 曾改成「含子组就算容器组、必须显示」。
    #      → 用户这份配置修好了，但原装配置有 33 个服务级分组
    #        （小红书/抖音/Apple/Telegram…每条 RULE-SET 点名一个），
    #        全被判成容器组，屏幕会冒出 21 个标签，比原来还乱。
    # 结论：任何「猜哪些组该显示」的启发式都会在别人的配置上翻车。
    # 用户明确要求：原装配置显示原装规则，自定义配置显示自定义规则 ——
    # 那就一个都不过滤，忠实呈现配置本身的 proxy-groups。
    # 唯一保留的排除项只有内核内置的 GLOBAL/DIRECT/REJECT
    # （它们不是配置里的组，切了等于改全局模式，不是选出口）。
    awk -F'\t' '
    {
        g = $1; ty = $2; direct = $3 + 0; total = $4 + 0
        if (g == "" || ty == "") next
        if (g == "GLOBAL" || g == "DIRECT" || g == "REJECT" || g == "REJECT-DROP" || g == "PASS" || g == "COMPATIBLE") next
        # 展不开任何节点的组不显示：
        #   成员全来自 proxy-providers（use: [机场1]），订阅没拉完时是空的，
        #   点了选不到节点，纯占屏。订阅到位后下一轮 bake 会显示出来。
        #   原装配置 33 组 → 其中 10 个（延迟最低/故障转移/负载均衡/各地区节点）
        #   正在拉订阅时为空，稳定后自动出现。
        if (total < 1) next
        # 排第一：展开节点数降序，让「能选到更多节点」的组靠前
        print total "\t" g "\t" ty "\t" direct "\t" total
    }' "$MMTABLE" \
    | sort -t"$(printf '\t')" -k1,1nr \
    | awk -F'\t' '{printf "%s\t%s\t%s\t%s\n", $2, $3, $4, $5}'
}

# 选一个组用。优先级（全部按配置/运行态推导，不写死组名）：
#   ① 用户/屏幕上次选的（且现在仍存在于候选列表）
#   ② 配置里最终兜底规则 MATCH 指向的组 —— 换任何配置都自动跟随
#   ③ 内核 GLOBAL 当前选中项
#   ④ 候选列表里成员最多的 Selector 组
#   ⑤ 列表第一行
# 结果写全局 $MMG（组名），并把候选组列表存 $MMGALL（供页面上的「切组」用）。
mm_pick_group() {
    # 【自适应】候选组用「出口组」而不是「全部组」：
    # 全部组里混着 Apple/Netflix/抖音 这类分流目标，选它们当出口是错的。
    # mm_exit_groups 按 MATCH 兜底 + 排除分流目标推导，换配置自动跟着变。
    _lst=$(mm_exit_groups 2>/dev/null)
    [ -n "$_lst" ] || _lst=$(mm_list_groups 2>/dev/null)
    MMGALL=""
    [ -n "$_lst" ] || { MMG=""; return 1; }
    MMGALL="$_lst"
    _inlist() { printf '%s\n' "$_lst" | awk -F'\t' -v w="$1" '$1==w{print $1; exit}'; }

    # ① 历史选择
    _want=""
    [ -f /tmp/u60-mm-pickgrp ] && _want=$(cat /tmp/u60-mm-pickgrp 2>/dev/null)
    [ -n "$MMG" ] && _want="$MMG"
    if [ -n "$_want" ]; then
        _hit=$(_inlist "$_want")
        [ -n "$_hit" ] && { MMG="$_hit"; return 0; }
    fi

    # ② 配置的最终兜底出口组
    MMG=""
    _fg=$(mm_final_group 2>/dev/null)
    if [ -n "${_fg:-}" ]; then
        _hit=$(_inlist "$_fg")
        [ -n "$_hit" ] && MMG="$_hit"
    fi

    # ③ 内核 GLOBAL 当前选中
    if [ -z "$MMG" ]; then
        _gn=$(curl -s -m 8 "$MMAPI/proxies/GLOBAL" 2>/dev/null | sed -n 's/.*"now":"\([^"]*\)".*/\1/p')
        if [ -n "${_gn:-}" ]; then
            _hit=$(_inlist "$_gn")
            [ -n "$_hit" ] && MMG="$_hit"
        fi
    fi

    # ④ 成员最多的 Selector 组（_lst 已按「Selector 优先 + 成员数降序」排好）
    [ -n "$MMG" ] || MMG=$(printf '%s\n' "$_lst" | awk -F'\t' '$2=="Selector"{print $1; exit}')
    # ⑤ 兜底第一行
    [ -n "$MMG" ] || MMG=$(printf '%s\n' "$_lst" | head -1 | cut -f1)
    [ -n "$MMG" ] || return 1
    printf '%s' "$MMG" > /tmp/u60-mm-pickgrp 2>/dev/null
    return 0
}

# 整组测延迟，输出 "节点名<TAB>延迟" 行；超时/失败的节点不输出。
# 用 /group/<组>/delay 而不是逐个 /proxies/<节点>/delay：
#  · 一次请求覆盖全组（15 个节点），省 15 次握手，桥循环不会被拖住；
#  · 逐个测要处理每个节点名的编码，踩坑面大。
# 【性能】超时一律压到 8 秒：这是同步调用，卡住整个桥循环的直接原因。
#   mihomo 本身对每个节点并发探测，实测 16 个节点 1~2 秒就回；
#   只有在网络很差时才会拖到 25 秒，而那时用户已经在等页面了。
mm_group_delay() {
    _g=$(mm_urlenc "$1")
    curl -s -m 8 "$MMAPI/group/$_g/delay?timeout=4000&url=http%3A%2F%2Fwww.gstatic.com%2Fgenerate_204" 2>/dev/null \
        | tr ',' '\n' | sed 's/^[[:space:]]*//; s/^"//; s/"$//' \
        | sed -n 's/^\(.*\)":\([0-9][0-9]*\)$/\1\t\2/p'
}

# 单节点测延迟。
# ⚠ 不能用 /proxies/<节点>/delay：本机 mihomo 的节点来自 proxy-providers，
#   顶层 /proxies 只注册了「组」和内置策略（实测 /proxies 里连组名一共 15 个），
#   具体节点只活在 provider 里 ⇒ /proxies/<节点> 恒 404 Resource not found。
#   所以这里走整组延迟并从结果里挑出目标节点那一项。
mm_node_delay() {
    _n=$1
    mm_group_delay "$2" | awk -F'\t' -v n="$_n" '$1==n{print $2; exit}'
}

# 延迟色档：<250 绿 / <500 黄 / 其余红 / 无数据灰
mm_dcol() {
    _d=$1
    [ -n "$_d" ] || { echo g; return; }
    if [ "$_d" -lt 250 ]; then echo a
    elif [ "$_d" -lt 500 ]; then echo b
    else echo c; fi
}

# 节点的地区 key（用于分组与标签）。返回固定的英文短码，空串=未识别。
# 【自适应 2026-11-29】三层识别，逐层降级：
#   1) 中文关键词（无歧义，最可靠）
#   2) 完整英文国名/城市名（无歧义）
#   3) 2 字母短码 + 词边界（用补位符 | 实现，纯 shell，无子进程）
# 旧实现只有「中文关键词 + 带分隔符的短码」，遇到「机场1JP01」「Tokyo01」
# 「HK01」这类紧凑命名就认不出，节点全挤进「其他」。现在三层兜底。
#
# 第 3 层的词边界为什么必须要有：英文短码互相误伤极严重 ——
#   Russia 含 US、Singapore 含 IN、Australia 含 TR、China 含 CH。
#   补位成 "|名字|" 后，要求短码前后都不是字母（[^A-Z]），
#   这样 RUSSIA 里的 US 前面是 R（字母）→ 不匹配；AUSTRALIA 里的 TR
#   前面是 S（字母）→ 不匹配。而 机场1JP01 里的 JP 前后是数字 → 匹配。
mm_region() {
    _nm=$1
    [ -n "$_nm" ] || { echo ""; return; }

    # ── 第 1 层：中文关键词 ──────────────────────────────────────────
    case "$_nm" in
        *香港*|*港区*)                                    echo HK; return ;;
        *台湾*|*台北*|*高雄*|*台中*|*新竹*)               echo TW; return ;;
        *澳门*|*澳門*)                                    echo MO; return ;;
        *新加坡*|*狮城*|*獅城*)                          echo SG; return ;;
        *日本*|*东京*|*東京*|*大阪*|*名古屋*|*福冈*|*福岡*|*北海道*|*埼玉*|*横滨*|*橫濱*|*筑波*|*築波*) echo JP; return ;;
        *韩国*|*韓國*|*首尔*|*首爾*|*仁川*|*釜山*)        echo KR; return ;;
        *美国*|*美國*|*洛杉矶*|*洛杉磯*|*圣何塞*|*聖何塞*|*西雅图*|*西雅圖*|*硅谷*|*矽谷*|*纽约*|*紐約*|*达拉斯*|*達拉斯*|*芝加哥*|*凤凰城*|*鳳凰城*|*波特兰*|*波特蘭*|*迈阿密*|*邁阿密*|*华盛顿*|*華盛頓*|*亚特兰大*|*亞特蘭大*|*拉斯维加斯*|*拉斯維加斯*|*圣克拉拉*|*聖克拉拉*) echo US; return ;;
        *德国*|*德國*|*法兰克福*|*法蘭克福*|*柏林*|*慕尼黑*) echo DE; return ;;
        *英国*|*英國*|*伦敦*|*倫敦*|*曼彻斯特*|*曼徹斯特*) echo UK; return ;;
        *法国*|*法國*|*巴黎*|*马赛*|*馬賽*)               echo FR; return ;;
        *荷兰*|*荷蘭*|*阿姆斯特丹*)                      echo NL; return ;;
        *俄罗斯*|*俄羅斯*|*莫斯科*|*圣彼得堡*|*聖彼得堡*) echo RU; return ;;
        *加拿大*|*多伦多*|*多倫多*|*温哥华*|*溫哥華*|*蒙特利尔*|*蒙特利爾*) echo CA; return ;;
        *澳大利亚*|*澳大利亞*|*澳洲*|*悉尼*|*墨尔本*|*墨爾本*) echo AU; return ;;
        *马来西亚*|*馬來西亞*|*吉隆坡*)                   echo MY; return ;;
        *泰国*|*泰國*|*曼谷*)                             echo TH; return ;;
        *越南*|*河内*|*河內*|*胡志明*)                    echo VN; return ;;
        *印度*|*孟买*|*孟買*|*班加罗尔*|*班加羅爾*)       echo IN; return ;;
        *土耳其*|*伊斯坦布尔*|*伊斯坦布爾*)               echo TR; return ;;
        *巴西*|*圣保罗*|*聖保羅*)                         echo BR; return ;;
        *阿根廷*)                                         echo AR; return ;;
        *意大利*|*米兰*|*米蘭*|*罗马*|*羅馬*)             echo IT; return ;;
        *西班牙*|*马德里*|*馬德里*|*巴塞罗那*|*巴塞羅那*) echo SP; return ;;
        *瑞典*|*斯德哥尔摩*|*斯德哥爾摩*)                 echo SE; return ;;
        *瑞士*|*苏黎世*|*蘇黎世*|*日内瓦*|*日內瓦*)       echo CH; return ;;
        *阿联酋*|*阿聯酋*|*迪拜*|*杜拜*)                 echo AE; return ;;
        *以色列*)                                         echo IL; return ;;
        *菲律宾*|*菲律賓*|*马尼拉*|*馬尼拉*)             echo PH; return ;;
        *印尼*|*印度尼西亚*|*印度尼西亞*|*雅加达*|*雅加達*) echo ID; return ;;
        *柬埔寨*)                                         echo KH; return ;;
        *巴基斯坦*)                                       echo PK; return ;;
        *孟加拉*)                                         echo BD; return ;;
        *斯里兰卡*|*斯里蘭卡*)                           echo LK; return ;;
        *墨西哥*)                                         echo MX; return ;;
        *智利*)                                           echo CL; return ;;
        *哥伦比亚*|*哥倫比亞*)                           echo CO; return ;;
        *秘鲁*|*秘魯*)                                   echo PE; return ;;
        *波兰*|*波蘭*)                                   echo PL; return ;;
        *捷克*)                                           echo CZ; return ;;
        *奥地利*|*奧地利*)                               echo AT; return ;;
        *比利时*|*比利時*)                               echo BE; return ;;
        *丹麦*|*丹麥*)                                   echo DK; return ;;
        *挪威*)                                           echo NO; return ;;
        *芬兰*|*芬蘭*)                                   echo FI; return ;;
        *爱尔兰*|*愛爾蘭*)                               echo IE; return ;;
        *葡萄牙*)                                         echo PT; return ;;
        *希腊*|*希臘*)                                   echo GR; return ;;
        *匈牙利*)                                         echo HU; return ;;
        *罗马尼亚*|*羅馬尼亞*)                           echo RO; return ;;
        *乌克兰*|*烏克蘭*)                               echo UA; return ;;
        *新西兰*|*新西蘭*)                               echo NZ; return ;;
        *南非*)                                           echo ZA; return ;;
        *埃及*)                                           echo EG; return ;;
        *摩洛哥*)                                         echo MA; return ;;
        *尼日利亚*|*尼日利亞*)                           echo NG; return ;;
        *肯尼亚*|*肯尼亞*)                               echo KE; return ;;
        *沙特*|*沙烏地*)                                 echo SA; return ;;
        *卡塔尔*|*卡塔爾*)                               echo QA; return ;;
        # 国内放最后：先让所有具体地区认领完，剩下的才归国内。
        *国内*|*中国*|*中國*|*北京*|*上海*|*广州*|*廣州*|*深圳*|*移动*|*移動*|*联通*|*聯通*|*电信*|*電信*|*江苏*|*江蘇*|*浙江*|*广东*|*廣東*|*四川*|*湖北*|*山东*|*山東*|*河南*|*福建*|*湖南*|*安徽*|*陕西*|*陝西*|*重庆*|*重慶*|*天津*|*辽宁*|*遼寧*|*河北*|*山西*|*江西*|*云南*|*雲南*|*贵州*|*貴州*|*广西*|*廣西*|*海南*|*甘肃*|*甘肅*|*青海*|*宁夏*|*寧夏*|*新疆*|*西藏*|*内蒙古*|*內蒙古*|*黑龙江*|*黑龍江*|*吉林*) echo CN; return ;;
    esac

    # ── 第 2 层：完整英文国名 / 城市名（统一转大写后匹配）───────────
    _u=$(printf '%s' "$_nm" | tr 'a-z' 'A-Z')
    case "$_u" in
        *HONGKONG*|*HONGKONG*)                            echo HK; return ;;
        *TAIWAN*|*TAIPEI*|*KAOHSIUNG*)                    echo TW; return ;;
        *MACAO*|*MACAU*)                                  echo MO; return ;;
        *SINGAPORE*)                                      echo SG; return ;;
        *JAPAN*|*TOKYO*|*OSAKA*|*NAGOYA*|*YOKOHAMA*|*FUKUOKA*|*HOKKAIDO*) echo JP; return ;;
        *KOREA*|*SEOUL*|*INCHEON*|*BUSAN*)                echo KR; return ;;
        *UNITEDSTATES*|*AMERICA*|*LOSANGELES*|*SANJOSE*|*SEATTLE*|*SILICONVALLEY*|*NEWYORK*|*DALLAS*|*CHICAGO*|*MIAMI*|*ATLANTA*|*LASVEGAS*|*PHOENIX*|*PORTLAND*|*WASHINGTON*) echo US; return ;;
        *GERMANY*|*FRANKFURT*|*BERLIN*|*MUNICH*)          echo DE; return ;;
        *BRITAIN*|*ENGLAND*|*LONDON*|*MANCHESTER*)        echo UK; return ;;
        *FRANCE*|*PARIS*|*MARSEILLE*)                     echo FR; return ;;
        *NETHERLANDS*|*AMSTERDAM*)                       echo NL; return ;;
        *RUSSIA*|*MOSCOW*|*SAINTPETERSBURG*)             echo RU; return ;;
        *CANADA*|*TORONTO*|*VANCOUVER*|*MONTREAL*)        echo CA; return ;;
        *AUSTRALIA*|*SYDNEY*|*MELBOURNE*)                 echo AU; return ;;
        *MALAYSIA*|*KUALALUMPUR*)                         echo MY; return ;;
        *THAILAND*|*BANGKOK*)                             echo TH; return ;;
        *VIETNAM*|*HANOI*|*HOCHIMINH*)                    echo VN; return ;;
        *INDIA*|*MUMBAI*|*BANGALORE*)                     echo IN; return ;;
        *TURKEY*|*ISTANBUL*)                              echo TR; return ;;
        *BRAZIL*|*SAOPAULO*)                              echo BR; return ;;
        *ARGENTINA*)                                      echo AR; return ;;
        *ITALY*|*MILAN*|*ROME*)                           echo IT; return ;;
        *SPAIN*|*MADRID*|*BARCELONA*)                     echo SP; return ;;
        *SWEDEN*|*STOCKHOLM*)                             echo SE; return ;;
        *SWITZERLAND*|*ZURICH*|*GENEVA*)                  echo CH; return ;;
        *EMIRATES*|*DUBAI*)                               echo AE; return ;;
        *ISRAEL*)                                         echo IL; return ;;
        *PHILIPPINES*|*MANILA*)                           echo PH; return ;;
        *INDONESIA*|*JAKARTA*)                            echo ID; return ;;
        *CAMBODIA*)                                       echo KH; return ;;
        *PAKISTAN*)                                       echo PK; return ;;
        *BANGLADESH*)                                     echo BD; return ;;
        *SRILANKA*)                                       echo LK; return ;;
        *MEXICO*)                                         echo MX; return ;;
        *CHILE*)                                          echo CL; return ;;
        *COLOMBIA*)                                       echo CO; return ;;
        *PERU*)                                           echo PE; return ;;
        *POLAND*)                                         echo PL; return ;;
        *CZECH*)                                          echo CZ; return ;;
        *AUSTRIA*)                                        echo AT; return ;;
        *BELGIUM*)                                        echo BE; return ;;
        *DENMARK*)                                        echo DK; return ;;
        *NORWAY*)                                         echo NO; return ;;
        *FINLAND*)                                        echo FI; return ;;
        *IRELAND*)                                        echo IE; return ;;
        *PORTUGAL*)                                       echo PT; return ;;
        *GREECE*)                                         echo GR; return ;;
        *HUNGARY*)                                        echo HU; return ;;
        *ROMANIA*)                                        echo RO; return ;;
        *UKRAINE*)                                        echo UA; return ;;
        *NEWZEALAND*)                                     echo NZ; return ;;
        *SOUTHAFRICA*)                                    echo ZA; return ;;
        *EGYPT*)                                          echo EG; return ;;
        *MOROCCO*)                                        echo MA; return ;;
        *NIGERIA*)                                        echo NG; return ;;
        *KENYA*)                                          echo KE; return ;;
        *SAUDI*|*RIYADH*)                                 echo SA; return ;;
        *QATAR*|*DOHA*)                                   echo QA; return ;;
        *CHINA*|*BEIJING*|*SHANGHAI*|*GUANGZHOU*|*SHENZHEN*) echo CN; return ;;
    esac

    # ── 第 3 层：2 字母短码 + 词边界 ────────────────────────────────
    # 补位成 "|名字|" 后，短码前后必须都不是字母。
    _p="|$_u|"
    case "$_p" in
        *[^A-Z]HK[^A-Z]*)  echo HK; return ;;
        *[^A-Z]TW[^A-Z]*)  echo TW; return ;;
        *[^A-Z]MO[^A-Z]*)  echo MO; return ;;
        *[^A-Z]SG[^A-Z]*)  echo SG; return ;;
        *[^A-Z]JP[^A-Z]*)  echo JP; return ;;
        *[^A-Z]KR[^A-Z]*)  echo KR; return ;;
        *[^A-Z]US[^A-Z]*)  echo US; return ;;
        *[^A-Z]DE[^A-Z]*)  echo DE; return ;;
        *[^A-Z]UK[^A-Z]*)  echo UK; return ;;
        *[^A-Z]FR[^A-Z]*)  echo FR; return ;;
        *[^A-Z]NL[^A-Z]*)  echo NL; return ;;
        *[^A-Z]RU[^A-Z]*)  echo RU; return ;;
        *[^A-Z]CA[^A-Z]*)  echo CA; return ;;
        *[^A-Z]AU[^A-Z]*)  echo AU; return ;;
        *[^A-Z]MY[^A-Z]*)  echo MY; return ;;
        *[^A-Z]TH[^A-Z]*)  echo TH; return ;;
        *[^A-Z]VN[^A-Z]*)  echo VN; return ;;
        *[^A-Z]IN[^A-Z]*)  echo IN; return ;;
        *[^A-Z]TR[^A-Z]*)  echo TR; return ;;
        *[^A-Z]BR[^A-Z]*)  echo BR; return ;;
        *[^A-Z]AR[^A-Z]*)  echo AR; return ;;
        *[^A-Z]IT[^A-Z]*)  echo IT; return ;;
        *[^A-Z]SP[^A-Z]*)  echo SP; return ;;
        *[^A-Z]SE[^A-Z]*)  echo SE; return ;;
        *[^A-Z]CH[^A-Z]*)  echo CH; return ;;
        *[^A-Z]AE[^A-Z]*)  echo AE; return ;;
        *[^A-Z]IL[^A-Z]*)  echo IL; return ;;
        *[^A-Z]PH[^A-Z]*)  echo PH; return ;;
        *[^A-Z]ID[^A-Z]*)  echo ID; return ;;
        *[^A-Z]KH[^A-Z]*)  echo KH; return ;;
        *[^A-Z]PK[^A-Z]*)  echo PK; return ;;
        *[^A-Z]BD[^A-Z]*)  echo BD; return ;;
        *[^A-Z]LK[^A-Z]*)  echo LK; return ;;
        *[^A-Z]MX[^A-Z]*)  echo MX; return ;;
        *[^A-Z]CL[^A-Z]*)  echo CL; return ;;
        *[^A-Z]CO[^A-Z]*)  echo CO; return ;;
        *[^A-Z]PE[^A-Z]*)  echo PE; return ;;
        *[^A-Z]PL[^A-Z]*)  echo PL; return ;;
        *[^A-Z]CZ[^A-Z]*)  echo CZ; return ;;
        *[^A-Z]AT[^A-Z]*)  echo AT; return ;;
        *[^A-Z]BE[^A-Z]*)  echo BE; return ;;
        *[^A-Z]DK[^A-Z]*)  echo DK; return ;;
        *[^A-Z]NO[^A-Z]*)  echo NO; return ;;
        *[^A-Z]FI[^A-Z]*)  echo FI; return ;;
        *[^A-Z]IE[^A-Z]*)  echo IE; return ;;
        *[^A-Z]PT[^A-Z]*)  echo PT; return ;;
        *[^A-Z]GR[^A-Z]*)  echo GR; return ;;
        *[^A-Z]HU[^A-Z]*)  echo HU; return ;;
        *[^A-Z]RO[^A-Z]*)  echo RO; return ;;
        *[^A-Z]UA[^A-Z]*)  echo UA; return ;;
        *[^A-Z]NZ[^A-Z]*)  echo NZ; return ;;
        *[^A-Z]ZA[^A-Z]*)  echo ZA; return ;;
        *[^A-Z]EG[^A-Z]*)  echo EG; return ;;
        *[^A-Z]MA[^A-Z]*)  echo MA; return ;;
        *[^A-Z]NG[^A-Z]*)  echo NG; return ;;
        *[^A-Z]KE[^A-Z]*)  echo KE; return ;;
        *[^A-Z]SA[^A-Z]*)  echo SA; return ;;
        *[^A-Z]QA[^A-Z]*)  echo QA; return ;;
        # 国内短码必须有数字或分隔符才认，避免 CN 乱抢
        *[^A-Z]CN[^A-Z]*)  echo CN; return ;;
        *[^A-Z]CN[0-9]*)   echo CN; return ;;
        *[0-9]CN[^A-Z]*)   echo CN; return ;;
    esac

    echo ""
}

# 地区 key → 中文显示名
# 地区 key → 中文显示名
mm_rname() {
    case "$1" in
        HK) echo 香港 ;;  TW) echo 台湾 ;;  MO) echo 澳门 ;;
        SG) echo 新加坡 ;; JP) echo 日本 ;;  KR) echo 韩国 ;;
        US) echo 美国 ;;  DE) echo 德国 ;;  UK) echo 英国 ;;
        FR) echo 法国 ;;  NL) echo 荷兰 ;;  RU) echo 俄罗斯 ;;
        CA) echo 加拿大 ;; AU) echo 澳大利亚 ;; MY) echo 马来西亚 ;;
        TH) echo 泰国 ;;  VN) echo 越南 ;;  IN) echo 印度 ;;
        TR) echo 土耳其 ;; BR) echo 巴西 ;;  AR) echo 阿根廷 ;;
        IT) echo 意大利 ;; SP) echo 西班牙 ;; SE) echo 瑞典 ;;
        CH) echo 瑞士 ;;  AE) echo 阿联酋 ;; IL) echo 以色列 ;;
        PH) echo 菲律宾 ;; ID) echo 印尼 ;;  KH) echo 柬埔寨 ;;
        PK) echo 巴基斯坦 ;; BD) echo 孟加拉 ;; LK) echo 斯里兰卡 ;;
        MX) echo 墨西哥 ;; CL) echo 智利 ;;  CO) echo 哥伦比亚 ;;
        PE) echo 秘鲁 ;;  PL) echo 波兰 ;;  CZ) echo 捷克 ;;
        AT) echo 奥地利 ;; BE) echo 比利时 ;; DK) echo 丹麦 ;;
        NO) echo 挪威 ;;  FI) echo 芬兰 ;;  IE) echo 爱尔兰 ;;
        PT) echo 葡萄牙 ;; GR) echo 希腊 ;; HU) echo 匈牙利 ;;
        RO) echo 罗马尼亚 ;; UA) echo 乌克兰 ;; NZ) echo 新西兰 ;;
        ZA) echo 南非 ;;  EG) echo 埃及 ;;  MA) echo 摩洛哥 ;;
        NG) echo 尼日利亚 ;; KE) echo 肯尼亚 ;; SA) echo 沙特 ;;
        QA) echo 卡塔尔 ;; CN) echo 国内 ;;  *) echo 其他 ;;
    esac
}

# 地区标签的排序权重：常用地区靠前，其它按字母
# 地区标签的排序权重：常用地区靠前，其它按字母
mm_rorder() {
    case "$1" in
        CN) echo 1 ;; HK) echo 2 ;; TW) echo 3 ;; MO) echo 4 ;;
        JP) echo 5 ;; SG) echo 6 ;; KR) echo 7 ;; US) echo 8 ;;
        DE) echo 9 ;; UK) echo 10 ;; FR) echo 11 ;; NL) echo 12 ;;
        RU) echo 13 ;; CA) echo 14 ;; AU) echo 15 ;; MY) echo 16 ;;
        TH) echo 17 ;; VN) echo 18 ;; IN) echo 19 ;; TR) echo 20 ;;
        BR) echo 21 ;; AR) echo 22 ;; IT) echo 23 ;; SP) echo 24 ;;
        SE) echo 25 ;; CH) echo 26 ;; AE) echo 27 ;; IL) echo 28 ;;
        PH) echo 29 ;; ID) echo 30 ;; KH) echo 31 ;; PK) echo 32 ;;
        BD) echo 33 ;; LK) echo 34 ;; MX) echo 35 ;; CL) echo 36 ;;
        CO) echo 37 ;; PE) echo 38 ;; PL) echo 39 ;; CZ) echo 40 ;;
        AT) echo 41 ;; BE) echo 42 ;; DK) echo 43 ;; NO) echo 44 ;;
        FI) echo 45 ;; IE) echo 46 ;; PT) echo 47 ;; GR) echo 48 ;;
        HU) echo 49 ;; RO) echo 50 ;; UA) echo 51 ;; NZ) echo 52 ;;
        ZA) echo 53 ;; EG) echo 54 ;; MA) echo 55 ;; NG) echo 56 ;;
        KE) echo 57 ;; SA) echo 58 ;; QA) echo 59 ;;
        "") echo 99 ;; *) echo 60 ;;
    esac
}

# 从 provider 的 history 里取各节点「最近一次」延迟，输出 "节点名<TAB>延迟"。
# 为什么需要它：组测速（/group/.../delay）在网络抖动时会漏掉个别节点，
# 漏掉的节点在页面上就显示「—」，用户看到的是「有的节点测不出来」。
# 但内核其实一直保存着每个节点的历史延迟（proxy-providers 的 history 数组，
# 由 url-test 定时更新），这份数据是现成的、零网络开销，正好用来兜底。
# 实测覆盖率：16 个节点里 15 个有历史值。
mm_hist_delays() {
    _pv=$(mm_urlenc "$1")
    curl -s -m 6 "$MMAPI/providers/proxies/$_pv" 2>/dev/null \
        | tr ',' '\n' \
        | grep -o '"name":"[^"]*"\|"delay":[0-9]*' \
        | awk -F'"' '
            /"name":"/ { name = $4 }
            /"delay":[0-9]/ {
                match($0, /"delay":[0-9]+/)
                d = substr($0, RSTART + 8, RLENGTH - 8)
                if (name != "") last[name] = d
            }
            END { for (n in last) printf "%s\t%s\n", n, last[n] }'
}

# 从缓存里查某节点延迟（首行是 "@<epoch>" 时间戳，awk 按 $1==名字 匹配自然不会命中）
mm_delay_of() {
    [ -f "$MMDC" ] || { echo ""; return; }
    awk -F'\t' -v n="$1" '$1==n{print $2; found=1; exit} END{if(!found)print ""}' "$MMDC" 2>/dev/null
}

bake_mhm() {
    [ -d "$UI" ] || return 1
    d=$(mhm_dir 2>/dev/null)
    if [ -z "$d" ]; then
        st="未安装"
        tip="设备上没找到 Mihomo（mm.sh）。请先在后台面板里装一次「Mihomo」，再回本页操作。"
    else
        p=$(mhm_pend)
        case "$p" in
            start)   st="正在启动…"; tip="正在建立内核与 TUN，首次可能要数十秒，稍后自动刷新。" ;;
            stop)    st="正在停止…"; tip="正在关闭内核并清理规则。" ;;
            restart) st="正在重启…"; tip="正在重建内核与规则，稍后自动刷新。" ;;
            *)
                if mhm_up; then
                    st="运行中"
                    tip="点「停止」关闭代理，点「重启」重建内核与规则。改配置请回后台面板。"
                else
                    st="已停止"
                    tip="点「启动」开始代理（首次需建立 TUN 与 iptables 规则）。"
                fi
                ;;
        esac
    fi
    # 节点卡副标题：运行中才去问内核，否则显示占位，避免内核没起来时每次 bake
    # 都白等 curl 超时（6 秒 × 每次读页面）。
    nodsub="未运行"
    if [ "$st" = "运行中" ]; then
        _curn=$(mm_group_now "$MMG" 2>/dev/null)
        [ -n "$_curn" ] && nodsub="$_curn" || nodsub="点此选择节点"
    fi
    t="$UI/.mihomo.new.html"
    cat > "$t" <<HTMLEOF
<!DOCTYPE html>
<html lang="zh-CN">
<head><meta charset="UTF-8"><link rel="stylesheet" href="style.css"></head>
<body class="{{THEME}}">
  {{STATUSBAR}}
  <div class="subtop"><a href="act:backfunc" id="bk" class="bk"></a><a href="act:backfunc" class="tl">Mihomo</a></div>
  <div class="card adcfg">
    <div class="adt">Mihomo</div>
    <div class="ads">当前状态：$st</div>
    <div class="adbar">
      <a href="act:mhm:start" class="blc narrow">启动</a>
      <a href="act:mhm:stop" class="blc narrow warn">停止</a>
      <a href="act:mhm:restart" class="blc narrow">重启</a>
    </div>
    <div class="adnote">$tip</div>
  </div>
  <div class="card adent"><a href="act:sub:mmnode.html" class="adet"><span class="adt">节点</span><span class="ads">$nodsub</span><span class="adar">›</span></a></div>
  <div class="pgpad"></div>
</body>
</html>
HTMLEOF
    [ -s "$t" ] || return 1
    mv -f "$t" "$PAGE2" 2>/dev/null
    return 0
}

# ── 节点页（v0.3.9.4）──────────────────────────────────────────────────
# 320×480 的屏幕一屏只能放 6 行节点，15 个节点必须滚动。
# 屏幕引擎自己会滚整页，但页面每 1 秒可能被重写一次（状态刷新），重写后
# 滚动位置会回到顶部 —— 所以不能「全量列 15 行让引擎滚」，必须自己做窗口：
# 只渲染 VIS 行，靠 act:mmn:up / act:mmn:dn 移动窗口。这样重写前后内容一致，
# 画面不跳。
MMVIS=6          # 一屏渲染几个节点

bake_mmnode() {
    [ -d "$UI" ] || return 1
    if ! mhm_up; then
        t="$UI/.mmnode.new.html"
        cat > "$t" <<HTMLEOF
<!DOCTYPE html>
<html lang="zh-CN">
<head><meta charset="UTF-8"><link rel="stylesheet" href="style.css"></head>
<body class="{{THEME}}">
  {{STATUSBAR}}
  <div class="subtop"><a href="act:backfunc" id="bk" class="bk"></a><a href="act:backfunc" class="tl">节点</a></div>
  <div class="card adcfg">
    <div class="adt">节点列表</div>
    <div class="ads">Mihomo 未运行</div>
    <div class="adnote">节点列表来自内核 API，需要先启动 Mihomo。返回上一页点「启动」。</div>
  </div>
  <div class="pgpad"></div>
</body>
</html>
HTMLEOF
        [ -s "$t" ] || return 1
        mv -f "$t" "$PAGE4" 2>/dev/null
        return 0
    fi

    # 【自适应】渲染前先确定用哪个组（任意配置都能找到）。
    # mm_pick_group 会反查内核 API，挑一个「有真节点的 Selector 组」；
    # 找不到（配置里没有可选组）就退化成空，下面按"读不到节点"处理。
    mm_pick_group
    if [ -z "$MMG" ]; then
        t="$UI/.mmnode.new.html"
        cat > "$t" <<HTMLEOF
<!DOCTYPE html>
<html lang="zh-CN">
<head><meta charset="UTF-8"><link rel="stylesheet" href="style.css"></head>
<body class="{{THEME}}">
  {{STATUSBAR}}
  <div class="subtop"><a href="act:backfunc" id="bk" class="bk"></a><a href="act:backfunc" class="tl">节点</a></div>
  <div class="card adcfg">
    <div class="adt">节点列表</div>
    <div class="ads">没有可选的策略组</div>
    <div class="adnote">当前配置里没找到「含节点的 Selector 组」。请确认订阅已成功加载（高级后台 → Mihomo → 代理组可查看）。</div>
  </div>
  <div class="pgpad"></div>
</body>
</html>
HTMLEOF
        [ -s "$t" ] && mv -f "$t" "$PAGE4" 2>/dev/null
        return 0
    fi

    # 【下钻前必须先有组表】mm_build_table 会把「组→类型」缓存到 $MMTABLE，
    # 下面的下钻循环靠它判断 now 指向的是组还是真节点。如果这里不先建表，
    # _t 恒为空，下钻一步都走不动，屏幕就会一直显示组名（如「总模式」）。
    mm_build_table 2>/dev/null
    NOW=$(mm_group_now "$MMG" 2>/dev/null)
    # （例：漏网之鱼 → 全局出口 → 某个节点）。一路下钻到真节点为止，
    # 最多 5 层防环，这样屏幕「当前节点」显示的永远是真实节点名。
    _hop=0
    while [ -n "${NOW:-}" ] && [ "$_hop" -lt 5 ]; do
        _t=$(awk -F'\t' -v n="$NOW" '$1 == n { print $2; exit }' "$MMTABLE" 2>/dev/null)
        case "$_t" in
            Selector|URLTest|Fallback|LoadBalance|Relay)
                _nx=$(mm_group_now "$NOW" 2>/dev/null)
                # 【别用 a && b || break】BusyBox sh 里 && 和 || 同优先级左结合，
                # 条件不成立时会先走 break 把整个循环断掉，下钻永远只有 1 层。
                if [ -n "${_nx:-}" ] && [ "$_nx" != "$NOW" ]; then
                    NOW="$_nx"
                else
                    break
                fi ;;
            *) break ;;
        esac
        _hop=$((_hop + 1))
    done
    # 同样还原转义
    [ -n "${NOW:-}" ] && NOW=$(printf '%s' "$NOW" | sed 's/\\u003e/>/g; s/\\u003c/</g')
    # 【性能】节点清单与地区统计结果缓存 30 秒。
    # 原来每轮 bake（30 秒一次）都要：1 次 curl 拿清单 + 逐节点算 mm_region
    # （16 次 function call，每次都 fork subshell）+ 每个地区一次 grep -c。
    # 实测这份开销在忙时能累计到数秒，而清单本身几乎不变（订阅刷新才有变化）。
    # 缓存文件首行写 "@<epoch>"，过期就重算；点「测速」时会一并失效。
    _ncache=/tmp/u60-mm-nodes.cache
    _nstale=1
    if [ -f "$_ncache" ]; then
        _nts=$(head -n1 "$_ncache" 2>/dev/null | sed -n 's/^@\([0-9][0-9]*\)$/\1/p')
        if [ -n "$_nts" ]; then
            [ $(( $(date +%s) - _nts )) -lt 30 ] && _nstale=0
        fi
    fi
    if [ "$_nstale" = "1" ]; then
        mm_group_members "$MMG" > /tmp/u60-mm-nodes.all 2>/dev/null
        { echo "@$(date +%s)"; cat /tmp/u60-mm-nodes.all; } > "$_ncache" 2>/dev/null
        # 地区统计一起算好，格式 "权重|key|数量"
        : > /tmp/u60-mm-regions.k
        while IFS= read -r _n; do
            [ -n "$_n" ] || continue
            _k=$(mm_region "$_n"); [ -n "$_k" ] || _k="XX"
            echo "$_k" >> /tmp/u60-mm-regions.k
        done < /tmp/u60-mm-nodes.all
        : > /tmp/u60-mm-regions.s
        for _k in $(sort -u /tmp/u60-mm-regions.k); do
            [ -n "$_k" ] || continue
            _c=$(grep -c "^$_k$" /tmp/u60-mm-regions.k 2>/dev/null); [ -n "${_c:-}" ] || _c=0
            [ "$_c" -gt 0 ] || continue
            echo "$(mm_rorder "$_k")|$_k|$_c" >> /tmp/u60-mm-regions.s
        done
        sort -t'|' -k1,1n /tmp/u60-mm-regions.s -o /tmp/u60-mm-regions.s 2>/dev/null
    else
        # 命中缓存：清单一秒都不用等，直接切掉首行时间戳。
        # 但 regions.s 在重启后可能已被 /tmp 清掉，此时缓存清单还在而统计没了
        # → 标签栏会空掉。所以统计文件缺失时，用缓存清单补算一次（不再打 API）。
        tail -n +2 "$_ncache" > /tmp/u60-mm-nodes.all 2>/dev/null
        if [ ! -s /tmp/u60-mm-regions.s ]; then
            : > /tmp/u60-mm-regions.k
            while IFS= read -r _n; do
                [ -n "$_n" ] || continue
                _k=$(mm_region "$_n"); [ -n "$_k" ] || _k="XX"
                echo "$_k" >> /tmp/u60-mm-regions.k
            done < /tmp/u60-mm-nodes.all
            : > /tmp/u60-mm-regions.s
            for _k in $(sort -u /tmp/u60-mm-regions.k); do
                [ -n "$_k" ] || continue
                _c=$(grep -c "^$_k$" /tmp/u60-mm-regions.k 2>/dev/null); [ -n "${_c:-}" ] || _c=0
                [ "$_c" -gt 0 ] || continue
                echo "$(mm_rorder "$_k")|$_k|$_c" >> /tmp/u60-mm-regions.s
            done
            sort -t'|' -k1,1n /tmp/u60-mm-regions.s -o /tmp/u60-mm-regions.s 2>/dev/null
        fi
    fi
    TOTALL=$(grep -c . /tmp/u60-mm-nodes.all 2>/dev/null); [ -n "${TOTALL:-}" ] || TOTALL=0
    NOWR=$(mm_region "$NOW")
    _rtmp=/tmp/u60-mm-regions.s

    # ── 地区标签 ──────────────────────────────────────────────────────
    # 只列出「确实有节点」的地区，避免一排空标签把屏幕撑满。
    # 每个标签形如「香港 4」，点它就把列表切成该地区。
    # 选中态由 /tmp/u60pro-mmnode-reg 记住（内容为地区 key，ALL=不筛选）。
    if [ "$TOTALL" = "0" ]; then
        t="$UI/.mmnode.new.html"
        cat > "$t" <<HTMLEOF
<!DOCTYPE html>
<html lang="zh-CN">
<head><meta charset="UTF-8"><link rel="stylesheet" href="style.css"></head>
<body class="{{THEME}}">
  {{STATUSBAR}}
  <div class="subtop"><a href="act:backfunc" id="bk" class="bk"></a><a href="act:backfunc" class="tl">节点</a></div>
  <div class="card adcfg">
    <div class="adt">节点列表</div>
    <div class="ads">读不到节点</div>
    <div class="adnote">内核在运行但没返回节点清单。可能是订阅还没拉下来，稍后重进本页试试。</div>
  </div>
  <div class="pgpad"></div>
</body>
</html>
HTMLEOF
        [ -s "$t" ] || return 1
        mv -f "$t" "$PAGE4" 2>/dev/null
        return 0
    fi

    # 当前选中的地区（ALL=全部；若该地区已无节点则自动回到全部）
    REG="ALL"
    [ -f "$MMREG" ] && REG=$(cat "$MMREG" 2>/dev/null | tr -dc 'A-Za-z')
    [ -n "${REG:-}" ] || REG="ALL"
    if [ "$REG" != "ALL" ]; then
        grep -q "^[0-9]*|$REG|" "$_rtmp" 2>/dev/null || REG="ALL"
    fi

    # 按选中地区过滤出节点清单（REG=ALL 则全量）
    if [ "$REG" = "ALL" ]; then
        cp -f /tmp/u60-mm-nodes.all /tmp/u60-mm-nodes.txt 2>/dev/null
    else
        : > /tmp/u60-mm-nodes.txt
        while IFS= read -r _n; do
            [ -n "$_n" ] || continue
            _k2=$(mm_region "$_n"); [ -n "$_k2" ] || _k2="XX"
            [ "$_k2" = "$REG" ] && echo "$_n" >> /tmp/u60-mm-nodes.txt
        done < /tmp/u60-mm-nodes.all
    fi
    TOT=$(grep -c . /tmp/u60-mm-nodes.txt 2>/dev/null); [ -n "${TOT:-}" ] || TOT=0

    # 生成地区标签栏：全部 + 各地区（带数量）。标签本身横向排列，
    # 屏幕窄放不下时由下面的 .mmtabs 容器自然换行。
    tabs=""
    if [ "$REG" = "ALL" ]; then tabs="<a href=\"act:mmn:reg:ALL\" class=\"mmrt on\">全部 $TOTALL</a>"
    else tabs="<a href=\"act:mmn:reg:ALL\" class=\"mmrt\">全部 $TOTALL</a>"; fi
    while IFS='|' read -r _o _k _c; do
        [ -n "$_k" ] || continue
        _nm=$(mm_rname "$_k")
        if [ "$REG" = "$_k" ]; then tabs="$tabs<a href=\"act:mmn:reg:$_k\" class=\"mmrt on\">$_nm $_c</a>"
        else tabs="$tabs<a href=\"act:mmn:reg:$_k\" class=\"mmrt\">$_nm $_c</a>"; fi
    done < "$_rtmp"
    # ── 出口组切换栏（自适应）─────────────────────────────────────
    # 只列出「真正的出口组」，由 mm_exit_groups 按当前配置推导：
    #   · MATCH 兜底组排第一（这是"其余流量"的出口）
    #   · 排除被规则点名的分流组（Apple/Netflix/抖音…）
    # 换配置（原厂 ↔ 自定义）后，这里显示的内容自动跟着变，无需改代码。
    gtabs=""
    MMGALL=$(mm_exit_groups 2>/dev/null)
    _gcnt=$(printf '%s\n' "$MMGALL" | grep -c . 2>/dev/null); [ -n "${_gcnt:-}" ] || _gcnt=0
    if [ "$_gcnt" -gt 1 ]; then
        while IFS="$(printf '\t')" read -r _gname _gtype _greal _gtot; do
            [ -n "$_gname" ] || continue
            if [ "$_gname" = "$MMG" ]; then
                gtabs="$gtabs<a href=\"act:mmn:grp:$_gname\" class=\"mmrt on\">$_gname $_gtot</a>"
            else
                gtabs="$gtabs<a href=\"act:mmn:grp:$_gname\" class=\"mmrt\">$_gname $_gtot</a>"
            fi
        done <<GEOF
$MMGALL
GEOF
    fi

    # 窗口起点：读游标并夹到合法范围
    # 会话处理：桥每轮 bake 都会重写本页（状态刷新），所以不能拿文件 mtime
    # 判断「用户是否还在页面上」。策略：
    #  · 游标文件【不存在】= 全新一次进入 → 窗口对齐到当前选中节点所在页，
    #    用户第一眼就看到当前节点，而不是停在上次翻到的位置；
    #  · 游标文件【存在】= 用户在本页翻过页 → 尊重游标，绝不因为「当前节点
    #    不在这一页」就把他翻回去（否则点「下一页」看远处的节点会立刻被弹回）。
    #  · 桥启动/bake_all 时不重置，所以退出再进入仍停在上次的位置；
    #    点「刷新」或重进 Mihomo 页会删掉游标（见 mihomo.html 的节点入口）。
    CUR=0
    if [ -f "$MMCUR" ]; then
        CUR=$(cat "$MMCUR" 2>/dev/null | tr -dc '0-9')
        [ -n "${CUR:-}" ] || CUR=0
    else
        _nowln=$(awk -v n="$NOW" '$0==n{print NR; exit}' /tmp/u60-mm-nodes.txt 2>/dev/null)
        if [ -n "${_nowln:-}" ]; then
            CUR=$(( (_nowln - 1) / MMVIS * MMVIS ))
        fi
        echo "$CUR" > "$MMCUR" 2>/dev/null
    fi
    [ -n "${CUR:-}" ] || CUR=0
    MAXS=$((TOT - MMVIS)); [ "$MAXS" -lt 0 ] && MAXS=0
    [ "$CUR" -gt "$MAXS" ] && CUR=$MAXS
    [ "$CUR" -lt 0 ] && CUR=0

    # 延迟缓存：
    #  · 首次进页面（无缓存）→ 自动整组测一次（实测 2~8 秒），一次拿全 16 个；
    #  · 之后每次重绘直接读缓存，不再打网络 —— 页面是 1 秒一刷的，
    #    每次都测会把桥循环彻底堵死，屏幕表现为「整页卡住」。
    #  · 缓存有效期 90 秒，过期重测，避免一直显示旧数字。
    # 时间戳写在缓存文件第一行（"@<epoch>"），不依赖 date -r / stat：
    # 虽然本机 BusyBox 两者都支持，但少一层外部命令依赖更保险，也方便调试。
    _fresh=0
    if [ -f "$MMDC" ]; then
        _ts=$(head -n1 "$MMDC" 2>/dev/null | sed -n 's/^@\([0-9][0-9]*\)$/\1/p')
        if [ -n "$_ts" ]; then
            _age=$(( $(date +%s) - _ts ))
            [ "$_age" -ge 0 ] && [ "$_age" -lt 90 ] && _fresh=1
        fi
    fi
    if [ "$_fresh" = "0" ] && [ ! -f "$MMTST" ]; then
        # 【性能】后台重测，绝不同步等网络。
        # 有旧缓存就继续显示旧数字，没有就显示「—」，用户不会看到页面停住。
        echo 1 > "$MMTST"
        if command -v flock >/dev/null 2>&1; then
            ( flock -n 8 || exit 0
              { echo "@$(date +%s)"; mm_group_delay "$MMG"; } > "$MMDC.tmp" 2>/dev/null
              mv -f "$MMDC.tmp" "$MMDC" 2>/dev/null
              rm -f "$MMTST"
              say "mmnode 自动测速完成（$(( $(grep -c . "$MMDC" 2>/dev/null) - 1 )) 条）"
            ) 8>/tmp/u60-mm-test.lock >/dev/null 2>&1 &
        else
            ( { echo "@$(date +%s)"; mm_group_delay "$MMG"; } > "$MMDC.tmp" 2>/dev/null
              mv -f "$MMDC.tmp" "$MMDC" 2>/dev/null
              rm -f "$MMTST"
              say "mmnode 自动测速完成"
            ) >/dev/null 2>&1 &
        fi
    fi
    if [ -f "$MMTST" ]; then _tstxt="测速中… 稍后自动刷新"; else _tstxt="点节点立即切换 · 点「测速」刷新全部"; fi

    # 历史延迟兜底：组测速漏掉的节点，用内核 history 里的最近值补上，
    # 避免页面上出现「—」（用户会以为节点坏了）—— 这是「有的节点测不出延迟」
    # 这个反馈的直接解法。
    # 只在「当前窗口里确实有节点缺实时值」时才去拉，且结果缓存 60 秒，
    # 平时（数据齐）完全不发请求。
    _histf=/tmp/u60-mm-hist.txt
    _need=0
    _ck=0
    while [ "$_ck" -lt "$MMVIS" ]; do
        _ix=$((CUR + _ck + 1)); _ck=$((_ck + 1))
        [ "$_ix" -le "$TOT" ] || break
        _nn=$(sed -n "${_ix}p" /tmp/u60-mm-nodes.txt 2>/dev/null)
        [ -n "$_nn" ] || continue
        [ -z "$(mm_delay_of "$_nn")" ] && { _need=1; break; }
    done
    if [ "$_need" = "1" ]; then
        _hf=0
        if [ -f "$_histf" ]; then
            _hts=$(head -n1 "$_histf" 2>/dev/null | sed -n 's/^@\([0-9][0-9]*\)$/\1/p')
            [ -n "$_hts" ] && [ $(( $(date +%s) - _hts )) -lt 60 ] && _hf=1
        fi
        if [ "$_hf" = "0" ]; then
            # provider 名不能写死：用户换机场/改订阅后名字会变。
            # 从 config 里 use: [机场1] 那个名字取，取不到就跳过兜底。
            _pvname=$(grep -o 'use:[[:space:]]*\[[^]]*\]' /data/ufi-tools/mihomo/config.yaml 2>/dev/null \
                      | head -n1 | sed 's/.*\[//; s/\].*//' | cut -d, -f1 | tr -d ' ')
            [ -n "$_pvname" ] || _pvname="机场1"
            { echo "@$(date +%s)"; mm_hist_delays "$_pvname"; } > "$_histf" 2>/dev/null
        fi
    fi
    # 从 history 兜底文件里取值（跳过首行时间戳）
    mm_hist_of() {
        [ -f /tmp/u60-mm-hist.txt ] || { echo ""; return; }
        awk -F'\t' -v n="$1" '$1==n{print $2; found=1; exit} END{if(!found)print ""}' /tmp/u60-mm-hist.txt 2>/dev/null
    }

    rows=""
    i=0
    while [ "$i" -lt "$MMVIS" ]; do
        # idx 必须是 1 基行号：BusyBox 的 `sed -n "0p"` 会把整个文件打出来，
        # 症状就是第一行节点名里塞进全部 16 个名字（真机已验证过一次）。
        idx=$((CUR + i + 1))
        i=$((i + 1))
        [ "$idx" -le "$TOT" ] || break
        nm=$(sed -n "${idx}p" /tmp/u60-mm-nodes.txt)
        [ -n "$nm" ] || continue
        dl=$(mm_delay_of "$nm")
        col=$(mm_dcol "$dl")
        rg=$(mm_region "$nm")
        dtx="—"
        if [ -n "$dl" ]; then
            dtx="${dl}ms"
        else
            # 实时值缺失 → 用 history 兜底。加「~」前缀表示这是历史值，
            # 不是本次实测，用户能区分，也不会以为节点坏了。
            _hv=$(mm_hist_of "$nm")
            if [ -n "$_hv" ]; then
                dtx="~${_hv}ms"
                col=$(mm_dcol "$_hv")
            fi
        fi
        on=""
        [ "$nm" = "$NOW" ] && on=" on"
        # 每行整行可点：act:mmn:sel:<序号>，序号是窗口内的视觉行号（1 起）
        vis=$((idx - CUR))
        rows="$rows<a href=\"act:mmn:sel:$vis\" class=\"mmrow$on\"><span class=\"mmrg\">$rg</span><span class=\"mmnm\">$nm</span><span class=\"mmdl $col\">$dtx</span></a>
"
    done

    # 顶部/底部翻页按钮（只有需要时才出）
    pv=""
    nx=""
    [ "$CUR" -gt 0 ] && pv="<a href=\"act:mmn:up\" class=\"blc narrow\">上一页</a>"
    [ $((CUR + MMVIS)) -lt "$TOT" ] && nx="<a href=\"act:mmn:dn\" class=\"blc narrow\">下一页</a>"
    pgbar="<div class=\"adbar\">$pv$nx<a href=\"act:mmn:test\" class=\"blc narrow\">测速</a></div>"
    [ -z "$pv" ] && [ -z "$nx" ] && pgbar="<div class=\"adbar\"><a href=\"act:mmn:test\" class=\"blc narrow\">测速</a></div>"

    # 位置提示：第 x-y / 共 n
    hi=$((CUR + 1)); lo=$((CUR + MMVIS)); [ "$lo" -gt "$TOT" ] && lo=$TOT
    pos="$hi-$lo / $TOT"

    t="$UI/.mmnode.new.html"
    cat > "$t" <<HTMLEOF
<!DOCTYPE html>
<html lang="zh-CN">
<head><meta charset="UTF-8"><link rel="stylesheet" href="style.css"></head>
<body class="{{THEME}}">
  {{STATUSBAR}}
  <div class="subtop"><a href="act:backfunc" id="bk" class="bk"></a><a href="act:backfunc" class="tl">节点</a></div>
  <div class="card adcfg">
    <div class="adt">当前节点</div>
    <div class="mmnow">$NOW</div>
    <div class="adnote">$_tstxt</div>
  </div>
   <div class="card mmlist">
     <div class="mmhd"><span class="adt">节点</span><span class="mmpos">$pos</span></div>
     <div class="mmtabs">$gtabs</div>
     <div class="mmtabs">$tabs</div>
 $rows  </div>
  <div class="card adcfg">
$pgbar
  </div>
  <div class="pgpad"></div>
</body>
</html>
HTMLEOF
    [ -s "$t" ] || return 1
    mv -f "$t" "$PAGE4" 2>/dev/null
    return 0
}
# 数据来自 /data/cloudctl/cloudctl.sh status（key: value 形式）
# 【性能】结果缓存 20 秒。
# 为什么：`sh cloudctl.sh status` 单次实测约 0.75 秒。脚本本身 24KB/548 行，
# 每次调用都要整份解析，再逐个域名 grep 14 次 + 逐个进程 pidof 11 次（调两遍）。
# bake_cc 在 bake_all 里每 30 秒跑一次，这 0.75 秒全压在主循环上 ——
# 期间点屏幕没反应，用户感知就是「云控页也卡」。
# 云控状态是开关型的，20 秒内的旧值与实时值没有区别，缓存完全安全；
# 用户点开/关云控时动作分支会主动删缓存，保证立刻看到新状态。
CCCACHE=/tmp/u60pro-cc-status.cache

# 取 cloudctl 完整 status 输出（带 20 秒缓存）。
# 输出格式与 `sh cloudctl.sh status` 完全一致，供 bake_cc / cc_val 共用。
cc_status_raw() {
    _cts=0
    if [ -f "$CCCACHE" ]; then
        _cts=$(head -n1 "$CCCACHE" 2>/dev/null | sed -n 's/^@\([0-9][0-9]*\)$/\1/p')
        [ -n "$_cts" ] || _cts=0
    fi
    if [ -n "$_cts" ] && [ "$_cts" -gt 0 ] && [ $(( $(date +%s) - _cts )) -lt 20 ]; then
        tail -n +2 "$CCCACHE" 2>/dev/null
        return 0
    fi
    _craw=$(sh "$CC" status 2>/dev/null)
    { echo "@$(date +%s)"; printf '%s\n' "$_craw"; } > "$CCCACHE" 2>/dev/null
    printf '%s\n' "$_craw"
}

cc_val() {
    [ -f "$CC" ] || { echo ""; return; }
    cc_status_raw | sed -n "s/^$1:[[:space:]]*//p" | head -n1
}

# ── 云控解除页（样式与广告拦截页对齐）────────────────────────────────
# 【v0.3.8.9】云控操作一律后台跑，桥循环立刻返回。
# 用 flock 防止连点叠加出多个并发实例（叠加会让 iptables 越写越多、CPU 飙高）。
cc_bg() {
    _a="$1"
    say "cc async $_a begin"
    # 后台动作改完真实状态后必须清缓存，否则接下来的 status 还是旧值，
    # 页面会显示「没反应」（要等 20 秒缓存过期才更新）。
    if command -v flock >/dev/null 2>&1; then
        ( flock -n 9 || exit 0
          rm -f "$CCCACHE"
          sh "$CC" "$_a" >/dev/null 2>&1
          rm -f "$CCCACHE"
          say "cc async $_a done -> $(cc_val state)"
          bake_cc
        ) 9>/tmp/u60-cc.lock >/dev/null 2>&1 &
    else
        ( rm -f "$CCCACHE"
          sh "$CC" "$_a" >/dev/null 2>&1
          rm -f "$CCCACHE"
          say "cc async $_a done -> $(cc_val state)"
          bake_cc
        ) >/dev/null 2>&1 &
    fi
    return 0
}

bake_cc() {
    [ -d "$UI" ] || return 1
    # 性能优化：cc_val 每次都会 sh "$CC" status（实测单次 92 fork），下面要用
    # 6 个字段，旧写法等于跑 6 遍 → 552 fork/轮。bake_all 每 30 秒一次。
    # 改为只取一次（走 20 秒缓存），把整块输出读进变量，再用纯 shell 解析各字段。
    _ccout=$(cc_status_raw)
    _ccget() {
        # 等价于旧 cc_val：取第一行 "<key>: <value>" 的值部分
        printf '%s\n' "$_ccout" | sed -n "s/^$1:[[:space:]]*//p" | head -n1
    }
    st=$(_ccget state)
    hc=$(_ccget hosts)
    fc=$(_ccget fw)
    dn=$(_ccget dns)
    pt=$(_ccget ports)
    pa=$(_ccget proc)
    pl=$(_ccget procs)
    # 真机 litehtml 对 height:auto / 多行换行支持不可靠（实测会溢出压到下一行）。
    # 因此进程列表不换行，改为截断成短单行：最多显示 2 个进程名 + 等N个，
    # 保证本行始终单行 34px，与其它行等高，绝不重叠。
    if [ -n "${pl:-}" ] && [ "$pl" != none ]; then
        _cnt=$(printf '%s' "$pl" | tr ',' '\n' | awk 'NF' | wc -l)
        _first=$(printf '%s' "$pl" | tr ',' '\n' | awk 'NF' | head -n 1)
        if [ "${_cnt:-0}" -gt 1 ]; then
            pl="$_first 等${_cnt}个"
        else
            pl="$_first"
        fi
    fi
    bo=$(_ccget boot)
    [ -n "${st:-}" ] || st=off
    [ -n "${hc:-}" ] || hc="0 / 14"
    [ -n "${fc:-}" ] || fc=0
    [ -n "${dn:-}" ] || dn=0
    [ -n "${pt:-}" ] || pt=0
    [ -n "${pa:-}" ] || pa=no
    [ -n "${pl:-}" ] || pl=none
    [ -n "${bo:-}" ] || bo=0

    # 顶部状态徽标
    if [ "$st" = on ]; then
        ptag="已解除"; pcls=" on"; psub="云控通道已阻断"
    else
        ptag="未解除"; pcls=" off"; psub="中兴云端可正常下发与上报"
    fi

    # 三重阻断的生效情况。右侧标签只标「好 / 不好」，具体数字留给 .adsc，
    # 避免同一行里同一份数据出现两遍（之前 14/14 显示两次）。
    hcn=$(echo "$hc" | awk -F'/' '{gsub(/ /,"",$1); print $1+0}')
    if [ "${hcn:-0}" -gt 0 ] 2>/dev/null; then h1s="<span class='adsw on2'>已注入</span>"
    else h1s="<span class='adsw off'>未注入</span>"; fi
    if [ "${fc:-0}" -gt 0 ] 2>/dev/null; then f1s="<span class='adsw on2'>已生效</span>"
    else f1s="<span class='adsw off'>无规则</span>"; fi
    if [ "${dn:-0}" -gt 0 ] 2>/dev/null; then d1s="<span class='adsw on2'>已生效</span>"
    else d1s="<span class='adsw off'>未生效</span>"; fi
    if [ "${pt:-0}" -gt 0 ] 2>/dev/null; then p2s="<span class='adsw on2'>已生效</span>"
    else p2s="<span class='adsw off'>无规则</span>"; fi
    # 进程：还在跑 = 阻断不彻底，标黄
    # 纯内联文字标签（不用 .adsw 的 position:absolute，也不用 float——
    # litehtml 对浮动/绝对定位的处理在窄屏下会压住换行文本，导致文字重叠）
    if [ "$pa" = yes ]; then p1s="<span style='font-size:11px;color:#f2c14e;'>· 运行中</span>"
    else p1s="<span style='font-size:11px;color:#4cc46a;'>· 已停止</span>"; fi
    if [ "$bo" = 1 ]; then bcls=" on"; bs="已开"
    else bcls=" off"; bs="已关"; fi

    # 主按钮文案：按当前状态给出「点了会做什么」
    if [ "$st" = on ]; then
        tog="关闭解除"; rlb="点此恢复中兴云端正常通信"
    else
        tog="解除云控"; rlb="点此阻断中兴云端上报与下发"
    fi

    t="$UI/.cloudctl.new.html"
    cat > "$t" <<HTMLEOF
<!DOCTYPE html>
<html lang="zh-CN">
<head><meta charset="UTF-8"><link rel="stylesheet" href="style.css"></head>
<body class="{{THEME}}">
  {{STATUSBAR}}
  <div class="subtop"><a href="act:backfunc" id="bk" class="bk"></a><a href="act:backfunc" class="tl">云控解除</a></div>
  <div class="card" style="display:block;padding:11px 14px 12px;">
    <div class="adtop">
      <span class="adtt">云端通信</span><span class="adbt$pcls">$ptag</span>
      <span class="adsub">$psub</span>
    </div>
    <div class="adtip">阻断后中兴云端无法远程下发参数、OTA 与统计上报；不影响拨号、WiFi 与本地功能。</div>
  </div>
  <div class="card" style="display:block;padding:11px 14px 12px;">
    <div class="adsect">五重阻断</div>
    <div style="display:block;margin-top:4px;">
      <div class="adsr" style="height:34px;"><span class="adsn2">hosts 域名</span><span class="adsc">$hc</span>$h1s</div>
      <div class="adsr" style="height:34px;"><span class="adsn2">DNS 服务拦截</span><span class="adsc">$dn 条</span>$d1s</div>
      <div class="adsr" style="height:34px;"><span class="adsn2">内核 IP 阻断</span><span class="adsc">$fc 条</span>$f1s</div>
      <div class="adsr" style="height:34px;"><span class="adsn2">云控端口</span><span class="adsc">$pt 条</span>$p2s</div>
      <div class="adsr" style="height:34px;"><span class="adsn2">云控进程</span><span class="adsc">$pl</span>$p1s</div>
      <div class="adsr" style="height:34px;"><span class="adsn2">开机自启</span><span class="adsc">重启后自动重建</span><a href="act:cc:boot" class="bootsw$bcls">$bs</a></div>
    </div>
    <div class="adtip" style="padding:0 8px;">hosts 只管本机；DNS 服务拦截（dnsmasq）管局域网全部设备；内核层拦真实 IP 防直连上报；端口层挡 MQTT/诊断端口。全部生效才算彻底。</div>
  </div>
  <div class="card adcen" style="display:block;padding:11px 14px 12px;text-align:center;">
    <div class="adsect">云控状态</div>
    <!-- NF-CC-BTNT: 按钮放状态文字上方（用户要求）。本页由 adblock-bridge.sh 每次刷新重生成，
         所以顺序必须在这里改，改 cloudctl.html 会被下一次刷新覆盖。 -->
    <div class="adbar" style="margin-top:7px;">
      <a href="act:cc:toggle" class="blc wide"><b>$tog</b></a>
      <a href="act:cc:repair" class="blc narrow"><b>重新应用</b></a>
    </div>
    <div class="adstate" style="margin-top:9px;">$ptag · $( [ "$pa" = yes ] && echo "进程运行中" || echo "进程已停止" )</div>
    <div class="adnote">$rlb。切换后需 2-5 秒生效，点完请返回再进入本页查看最新状态。</div>
  </div>
  <div class="card adcen" style="display:block;padding:9px 14px;text-align:center;">
    <div class="adtip" style="margin-top:0;">恢复云控后中兴云端可正常通信；如需再次阻断，重新点「解除云控」即可。</div>
  </div>
  <div class="pgpad"></div>
</body>
</html>
HTMLEOF
    [ -s "$t" ] || return 1
    mv -f "$t" "$PAGE3" 2>/dev/null
    return 0
}

bake_all() { _SRC_STATUS=; bake_ad; bake_mhm; bake_cc; bake_mmnode; }

run() {
    # 【NF-ADBR-ONCE】run 自身也做一次互斥：防止 start 的竞态窗口里重复拉起后
    # 两个桥长期并存（上面 start 已挡一层，这里是最后一道）。
    _me=$$
    for _pf in /proc/[0-9]*/cmdline; do
        _p=${_pf#/proc/}; _p=${_p%/cmdline}
        [ "$_p" = "$_me" ] && continue
        _c=$( { tr '\0' ' ' < "$_pf"; } 2>/dev/null ) || continue
        [ -n "$_c" ] || continue
        case "$_c" in
            *adblock-bridge.sh*run*|*u60pro-adbridge.sh*run*)
                if kill -0 "$_p" 2>/dev/null; then
                    say "run 退出：已有实例 pid=$_p"
                    exit 0
                fi ;;
        esac
    done 2>/dev/null
    echo $$ > "$PID"
    say "start pid=$$"
    bake_all || say "bake 失败（$UI 不可写？）"
    off=0
    [ -f "$LOG" ] && off=$(wc -c < "$LOG" 2>/dev/null)
    [ -n "${off:-}" ] || off=0
    i=0
    while :; do
        sleep 1
        i=$((i + 1))
        # (a) 日志里出现自定义 act（=用户点了屏幕按钮）→ 真去执行
        if [ -f "$LOG" ]; then
            sz=$(wc -c < "$LOG" 2>/dev/null); [ -n "${sz:-}" ] || sz=0
            if [ "$sz" -lt "$off" ]; then off=0; fi
            if [ "$sz" -gt "$off" ]; then
                # 两个坑，都踩过：
                # 1) BusyBox grep 不支持 BRE 的 `\|` 交替（GNU grep 支持），写成
                #    'a\|b' 会永远匹配不到任何东西 —— hit 恒空，按钮点了没反应。
                #    必须用多个 -e。
                # 2) 屏幕引擎把点击记成 "act=" + href 原值，而 href 本身带 act: 前缀，
                #    所以日志里是 act=act:adp:600 而不是 act=adp:600。匹配必须带
                #    "act:" 这一层，否则同样恒空。这正是按钮从未生效的真因。
                hit=$(tail -c +$((off + 1)) "$LOG" 2>/dev/null \
                      | grep -o -e 'act:adp:[a-zA-Z0-9]*' -e 'act:adbt:[a-z]*' -e 'act:adsrc:[a-z]*' -e 'act:adup:[a-z]*' -e 'act:mhm:[a-z]*' -e 'act:cc:[a-z]*' -e 'act:mmn:[^"]*' -e 'act:sub:mmnode\.html' \
                      | tail -n 1)
                off=$sz
                case "${hit:-}" in
                    act:adbt:on)  adm_bg on; say "tap on -> async"; bake_ad ;;
                    act:adbt:off) adm_bg off; say "tap off -> async"; bake_ad ;;
                    act:adbt:toggle)
                        if [ "$(ad_state)" = yes ]; then adm_bg off; say "tap toggle -> off async"
                        else adm_bg on; say "tap toggle -> on async"; fi
                        bake_ad ;;
                    act:adbt:repair) adm_bg on; say "tap repair -> async"; bake_ad ;;
                    act:adbt:boot)
                        # 【v0.3.8.53】开机自启开关：读当前值 → 设相反值（幂等，不用盲 toggle）
                        _bnow=$(ad_boot)
                        if [ "$_bnow" = "1" ]; then
                            sh "$AD" bootoff >/dev/null 2>&1
                        else
                            sh "$AD" booton >/dev/null 2>&1
                        fi
                        say "tap ad boot: $_bnow -> $(ad_boot)"
                        bake_ad ;;
                    act:adsrc:*)
                        # 单个规则源开关：开着就关、关着就开（四源各自独立）
                        name=${hit#act:adsrc:}
                        case "$name" in
                            cnad|antiad|hagezi|awa)
                                cur=$(cat "$DIR/.on_$name" 2>/dev/null)
                                if [ "${cur:-0}" = "1" ]; then
                                    echo 0 > "$DIR/.on_$name"
                                    adm_bg build
                                    say "tap src $name -> off async"
                                else
                                    [ -s "$DIR/$name.conf" ] || name="antiad"
                                    echo 1 > "$DIR/.on_$name"
                                    adm_bg build
                                    say "tap src $name -> on async"
                                fi
                                bake_ad ;;
                            *) : ;;
                        esac
                        ;;
                    act:adp:*)
                        sec=${hit#act:adp:}
                        case "$sec" in
                            morning) sec=$(until_morning) ;;
                            0) sec=0 ;;
                            ''|*[!0-9]*) sec=0 ;;
                        esac
                        adm_bg pause "$sec"
                        if [ "$sec" = 0 ]; then say "tap 恢复拦截 -> async"
                        else say "tap 暂停 $sec 秒（$(pause_when)）-> async"; fi
                        bake_ad ;;
                    act:cc:toggle)
                        # 【v0.3.8.9 同步阻塞修复】cloudctl on 要解析 22+ 个域名 + 逐条写 iptables，
                        # 真机实测最坏 122 秒。原实现在这里同步调用，整个桥循环被卡死 →
                        # 「点一下云控解除按钮，屏幕就卡住不动」。改为后台执行 + 立刻刷「处理中」。
                        # 【缓存】读的是 20 秒缓存里的值决定开还是关；读取前先删缓存，
                        # 保证拿到的是真实状态（否则连点可能用旧值反复走同一方向）。
                        rm -f "$CCCACHE"
                        cur=$(cc_val state)
                        if [ "$cur" = on ]; then
                            cc_bg off
                        else
                            cc_bg on
                        fi
                        bake_cc ;;
                    act:cc:repair)
                        rm -f "$CCCACHE"
                        cc_bg repair
                        bake_cc ;;
                    act:cc:on)
                        rm -f "$CCCACHE"
                        cc_bg on
                        bake_cc ;;
                    act:cc:off)
                        rm -f "$CCCACHE"
                        cc_bg off
                        bake_cc ;;
                    act:adup:*)
                        # 一键更新：4 个规则源依次下载 → 转换 → 重新应用。
                        # 后台执行，立刻把按钮刷成「更新中…」，避免屏幕卡住。
                        if adup_busy; then
                            say "tap adup -> 已在更新中"
                        else
                            if adup_bg; then say "tap adup -> 后台更新已启动"
                            else say "tap adup -> 找不到 srcupdate.sh"; fi
                        fi
                        bake_ad ;;
                    act:cc:boot)
                        # 【NF-BOOT-SET 2026-11-20】改成「读当前值 → 设成相反值」的显式
                        # booton/bootoff，不再用 boottoggle 盲取反。
                        # 原因：toggle 不幂等 —— 只要这条 act 被执行两次（桥重复实例、
                        # 日志被重读），就会开→关→开互相抵消，表现成「点了没反应」。
                        _bnow=$(cc_val boot)
                        if [ "$_bnow" = 1 ]; then
                            rm -f "$CCCACHE"
                            sh "$CC" bootoff >/dev/null 2>&1
                        else
                            rm -f "$CCCACHE"
                            sh "$CC" booton >/dev/null 2>&1
                        fi
                        rm -f "$CCCACHE"
                        say "tap cc boot: $_bnow -> $(cc_val boot)"
                        bake_cc ;;
                    act:mhm:start)   printf 'start\n%s\n' "$(date +%s)" > "$PEND"; say "tap mhm start";   bake_mhm; mhm_do start ;;
                    act:mhm:stop)    printf 'stop\n%s\n' "$(date +%s)" > "$PEND";  say "tap mhm stop";    bake_mhm; mhm_do stop ;;
                    act:mhm:restart) printf 'restart\n%s\n' "$(date +%s)" > "$PEND"; say "tap mhm restart"; bake_mhm; mhm_do restart ;;
# ── 节点页（v0.3.9.4）────────────────────────────────────────────────
                    # 进入节点页时重置游标：屏幕引擎在日志里记的是 act:sub:mmnode.html。
                    # 删掉游标 → bake_mmnode 走「文件不存在」分支 → 自动把窗口
                    # 对齐到当前选中节点所在页。这样每次从 Mihomo 页进来第一眼
                    # 就看见当前节点，而不是上次翻到的地方。
                    act:sub:mmnode.html)
                        rm -f "$MMCUR"
                        say "open mmnode -> 游标已重置"
                        bake_mmnode ;;
                    act:mmn:grp:*)
                        # 【自适应】切换数据源组：记住选择 + 清掉所有派生缓存。
                        # 为什么必须清：节点清单、地区统计、延迟缓存全是按「上一个组」
                        # 算出来的，不清就会出现「切到国内组却还列着国外节点」。
                        _gr=${hit#act:mmn:grp:}
                        if [ -n "$_gr" ]; then
                            printf '%s' "$_gr" > /tmp/u60-mm-pickgrp
                            MMG="$_gr"
                            rm -f /tmp/u60-mm-nodes.cache /tmp/u60-mm-nodes.all \
                                  /tmp/u60-mm-nodes.txt /tmp/u60-mm-regions.s \
                                  /tmp/u60-mm-regions.k "$MMDC" "$MMREG" "$MMCUR"
                            say "tap mmn grp -> $_gr"
                        fi
                        bake_mmnode ;;
                    act:mmn:reg:*)
                        # 切换地区：记住选择 + 游标归零（新地区从第 1 页看起）
                        _r=${hit#act:mmn:reg:}
                        case "$_r" in
                            ''|*[!A-Za-z]*) _r="ALL" ;;
                        esac
                        echo "$_r" > "$MMREG"
                        echo 0 > "$MMCUR"
                        say "tap mmn reg -> $_r"
                        bake_mmnode ;;
                    act:mmn:up)
                        _c=$(cat "$MMCUR" 2>/dev/null | tr -dc '0-9'); [ -n "${_c:-}" ] || _c=0
                        _t=$(grep -c . /tmp/u60-mm-nodes.txt 2>/dev/null); [ -n "${_t:-}" ] || _t=0
                        _c=$((_c - MMVIS)); [ "$_c" -lt 0 ] && _c=0
                        echo "$_c" > "$MMCUR"
                        say "tap mmn up -> start=$_c"
                        bake_mmnode ;;
                    act:mmn:dn)
                        _c=$(cat "$MMCUR" 2>/dev/null | tr -dc '0-9'); [ -n "${_c:-}" ] || _c=0
                        _t=$(grep -c . /tmp/u60-mm-nodes.txt 2>/dev/null); [ -n "${_t:-}" ] || _t=0
                        _max=$((_t - MMVIS)); [ "$_max" -lt 0 ] && _max=0
                        _c=$((_c + MMVIS)); [ "$_c" -gt "$_max" ] && _c=$_max
                        echo "$_c" > "$MMCUR"
                        say "tap mmn dn -> start=$_c"
                        bake_mmnode ;;
                    act:mmn:test)
                        # 【性能】改成后台异步测速，绝不阻塞桥循环。
                        # 原来这里同步跑 mm_group_delay（最坏 8 秒，之前是 25 秒），
                        # 期间整个桥不响应任何点击 → 用户感觉「点了没反应、页面卡住」。
                        # 现在：先写一个「测速中」标记 → 立刻重绘（用户马上看到反馈）
                        #       → 后台测完写缓存并删标记 → 主循环发现标记消失就再绘一次。
                        # flock 防连点：重复点「测速」不会叠加出多个 curl。
                        say "tap mmn test begin (async)"
                        echo 1 > "$MMTST"
                        bake_mmnode
                        if command -v flock >/dev/null 2>&1; then
                            ( flock -n 8 || exit 0
                              { echo "@$(date +%s)"; mm_group_delay "$MMG"; } > "$MMDC.tmp" 2>/dev/null
                              mv -f "$MMDC.tmp" "$MMDC" 2>/dev/null
                              rm -f "$MMTST"
                              say "mmn test done ($(( $(grep -c . "$MMDC" 2>/dev/null) - 1 )) 条)"
                            ) 8>/tmp/u60-mm-test.lock >/dev/null 2>&1 &
                        else
                            ( { echo "@$(date +%s)"; mm_group_delay "$MMG"; } > "$MMDC.tmp" 2>/dev/null
                              mv -f "$MMDC.tmp" "$MMDC" 2>/dev/null
                              rm -f "$MMTST"
                              say "mmn test done"
                            ) >/dev/null 2>&1 &
                        fi ;;
                    act:mmn:sel:*)
                        _vis=${hit#act:mmn:sel:}
                        case "$_vis" in ''|*[!0-9]*) _vis=0 ;; esac
                        _c=$(cat "$MMCUR" 2>/dev/null | tr -dc '0-9'); [ -n "${_c:-}" ] || _c=0
                        _abs=$((_c + _vis - 1))
                        _nm=$(sed -n "$((_abs + 1))p" /tmp/u60-mm-nodes.txt 2>/dev/null)
                        if [ -n "$_nm" ]; then
                            say "tap mmn sel $_vis -> [$_abs] $_nm (async)"
                            # NF-MMSEL-ASYNC：mm_switch 是 curl -m 10，网络差时最坏卡 10 秒。
                            # 原来同步等它返回，期间整个桥循环停转（点任何按钮都没反应）。
                            # 现在：立刻重绘（用户马上看到反馈），切换+测速全放后台。
                            echo 1 > "$MMTST"
                            bake_mmnode
                            if command -v flock >/dev/null 2>&1; then
                                ( flock -n 9 || exit 0
                                  if mm_switch "$MMG" "$_nm"; then
                                      say "switch ok -> $_nm"
                                      { echo "@$(date +%s)"; mm_group_delay "$MMG"; } > "$MMDC.tmp" 2>/dev/null
                                      mv -f "$MMDC.tmp" "$MMDC" 2>/dev/null
                                      say "post-switch delay = $(mm_delay_of "$_nm")ms"
                                  else
                                      say "switch FAILED -> $_nm"
                                  fi
                                  rm -f "$MMTST"
                                ) 9>/tmp/u60-mm-sel.lock >/dev/null 2>&1 &
                            else
                                ( if mm_switch "$MMG" "$_nm"; then
                                      say "switch ok -> $_nm"
                                      { echo "@$(date +%s)"; mm_group_delay "$MMG"; } > "$MMDC.tmp" 2>/dev/null
                                      mv -f "$MMDC.tmp" "$MMDC" 2>/dev/null
                                  else
                                      say "switch FAILED -> $_nm"
                                  fi
                                  rm -f "$MMTST"
                                ) >/dev/null 2>&1 &
                            fi
                        else
                            say "tap mmn sel $_vis -> 序号越界，忽略"
                        fi ;;
                    *) : ;;
                esac
            fi
        fi
        # (b) Mihomo 处理中：状态真的变了（或等太久）就把页面刷成真实状态
        p=$(mhm_pend)
        if [ -n "$p" ]; then
            age=$(mhm_pend_age)
            case "$p" in
                start|restart)
                    if mhm_up; then rm -f "$PEND"; say "mhm $p done"; bake_mhm; fi ;;
                stop)
                    if ! mhm_up; then rm -f "$PEND"; say "mhm stop done"; bake_mhm; fi ;;
            esac
            if [ "$age" -ge 120 ]; then rm -f "$PEND"; say "mhm $p timeout"; bake_mhm; fi
        fi
        # (b2) 节点页异步测速完成：标记从有到无的那一瞬间补绘一次。
        #   必须放在这里（每秒检查），否则要等到 30 秒兜底重烙，用户会盯着
        #   「测速中…」等半分钟。判据用「上一轮有没有标记」而不是看文件内容。
        if [ -f "$MMTST" ]; then
            mmtst_prev=1
        else
            if [ "${mmtst_prev:-0}" = "1" ]; then
                say "mmn 测速完成 -> 刷新节点页"
                bake_mmnode
            fi
            mmtst_prev=0
        fi
        # (c) 兜底：每 30 秒无条件重烙一次，防止外部直接改状态后屏幕显示陈旧。
        #     v0.3.3 起广告拦截页信息量大（统计 + 两张榜单），重烙要把整页重写一遍，
        #     所以间隔从 10 秒放慢到 30 秒 —— 屏幕 1fps 刷新，30 秒粒度对"统计"够用，
        #     而暂停倒计时是"剩余时间"文案，精确到分钟，也不需要秒级重烙。
        # (d) 每 60 秒把 dnsmasq.log 增量归档到 hourly/（24 小时曲线的数据来源）。
        #     bump 是增量 tail，开销极小；日志被清空/重启也不会丢已归档的小时数据。
        if [ $((i % 60)) -eq 0 ] && [ -f "$AH" ]; then
            sh "$AH" bump >/dev/null 2>&1
        fi
        # (e) 每天清一次 3 天前的小时文件
        [ $((i % 3600)) -eq 0 ] && [ -f "$AH" ] && sh "$AH" clean >/dev/null 2>&1
        [ $((i % 30)) -eq 0 ] && bake_all
    done
}

case "${1:-run}" in
    start)
        # 【NF-ADBR-ONCE 2026-11-20】单实例闸门。
        # 事故：原实现只看 $PID 文件，但 run 分支是「先 nohup 再在子进程里写 pid」，
        # 存在竞态窗口；且 pid 文件会被 kill/重启流程清掉而进程仍在（或反过来），
        # 结果真机上同时跑着两个桥（一个 /tmp/u60pro-adbridge.sh，一个插件目录的
        # 原文件）。两个桥盯同一份 /tmp/u60pro-devui.log，同一次点击被处理两遍 ——
        # 对 boottoggle 这种「读状态再取反」的动作，两次执行等于没执行，
        # 用户看到的就是「点了没反应」。这里不再信 pid 文件，直接扫进程表，
        # 只要已经有任意一个 adbridge 在跑就直接退出。
        _alive=""
        for _pf in /proc/[0-9]*/cmdline; do
            _c=$( { tr '\0' ' ' < "$_pf"; } 2>/dev/null ) || continue
            [ -n "$_c" ] || continue
            case "$_c" in
                *adblock-bridge.sh*run*|*u60pro-adbridge.sh*run*) _alive=${_pf#/proc/}; _alive=${_alive%/cmdline}; break ;;
            esac
        done 2>/dev/null
        if [ -n "$_alive" ] && kill -0 "$_alive" 2>/dev/null; then
            echo "$_alive" > "$PID" 2>/dev/null
            echo "adbridge 已在运行 (pid=$_alive)"
            exit 0
        fi
        rm -f "$PEND" 2>/dev/null
        cp -f "$0" "$SELF" 2>/dev/null || SELF="$0"
        # 先落 pid 再启动，缩短竞态窗口（run 里会再覆盖一次成真实 $$）
        nohup sh "$SELF" run >/dev/null 2>&1 </dev/null &
        echo $! > "$PID" 2>/dev/null
        echo "adbridge started"
        ;;
    stop)
        [ -f "$PID" ] && kill "$(cat "$PID" 2>/dev/null)" 2>/dev/null
        rm -f "$PID" "$PEND" 2>/dev/null
        echo "adbridge stopped"
        ;;
    bake)
        if bake_all; then echo "adbridge bake ok"; else echo "adbridge bake fail"; fi
        ;;
    status)
        echo "pid=$(cat "$PID" 2>/dev/null || echo -) ad=$(ad_state) rules=$(ad_rules) mhm_dir=$(mhm_dir 2>/dev/null || echo -) mhm_up=$(mhm_up && echo yes || echo no) pend=$(mhm_pend)"
        ;;
    *)
        run
        ;;
esac
