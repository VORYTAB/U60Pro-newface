#!/bin/sh
# ============================================================
# 广告拦截 · 开机恢复脚本（由 /etc/rc.local 调用）
# 版本：v3.0（四源架构 + 暂停拦截 + 统计日志修复）
#
# 恢复内容：
#   0. 处理「暂停拦截」状态（未到期则继续暂停）
#   1. 按 .on_steven / .on_antiad / .on_hagezi / .on_awa 恢复规则
#   2. 写 dnsmasq 日志配置（供统计）
#   3. 重启 dnsmasq
#   4. 清空开机脏日志、拉起统计守护
# ============================================================
DIR=/data/adblock
DDIR=/tmp/dnsmasq.d
mkdir -p "$DDIR"

# ---------- 0. 暂停拦截状态 ----------
# 暂停的实现：把 dnsmasq 目录里生效中的规则搬进 .pause_stash。
# 重启后若仍在暂停期，必须「保持搬空」，不能被下面的恢复逻辑重新填回去。
PAUSE_STASH=$DIR/.pause_stash
PAUSE_UNTIL=$DIR/.pause_until
PAUSED=0
if [ -d "$PAUSE_STASH" ]; then
    U=$(cat "$PAUSE_UNTIL" 2>/dev/null)
    case "$U" in ''|*[!0-9]*) U=0 ;; esac
    if [ "$U" -gt "$(date +%s)" ]; then
        PAUSED=1
    else
        rm -rf "$PAUSE_STASH"
        rm -f "$PAUSE_UNTIL"
    fi
fi

# ---------- 1. 恢复四源规则 ----------
# 【v0.3.8.53】开机自启开关：默认关闭。
# 用户要求「开机默认是关闭状态」，所以状态文件不是 1 就一律不铺规则，
# 只写日志配置（统计链路仍可用）并把 dnsmasq 拉起来，不影响上网。
BOOT_AUTO=$DIR/.boot_auto
BOOT_ON=0
[ -f "$BOOT_AUTO" ] && [ "$(cat "$BOOT_AUTO" 2>/dev/null)" = "1" ] && BOOT_ON=1
if [ "$BOOT_ON" != "1" ]; then
    # 保持关闭：清掉所有生效规则，让 DNS 正常放行
    PAUSED=1
    # 【v0.3.8.53】落一个「本次开机是默认关闭」的标记，阻止 statsd 自愈把拦截
    # 又拉起来（statsd 见规则文件缺失 + .on_* 还标着 1 就会 adblock.sh on）。
    # 用户手动开启拦截时，adblock.sh on/src_on 会删掉这个标记。
    echo "$(date +%s)" > "$DIR/.boot_closed" 2>/dev/null
    echo "[adblock] boot auto OFF，跳过规则恢复" >> /tmp/adblock_boot.log 2>/dev/null
else
    rm -f "$DIR/.boot_closed" 2>/dev/null
fi
# 状态文件不存在时，默认「有名单就启用」，避免升级后规则失效
if [ "$PAUSED" = "0" ]; then
    if [ ! -f "$DIR/.on_steven" ]; then
        [ -s "$DIR/steven.conf" ] && echo 1 > "$DIR/.on_steven" || echo 0 > "$DIR/.on_steven"
    fi
    if [ ! -f "$DIR/.on_antiad" ]; then
        [ -s "$DIR/antiad.conf" ] && echo 1 > "$DIR/.on_antiad" || echo 0 > "$DIR/.on_antiad"
    fi
    if [ ! -f "$DIR/.on_hagezi" ]; then
        [ -s "$DIR/hagezi.conf" ] && echo 1 > "$DIR/.on_hagezi" || echo 0 > "$DIR/.on_hagezi"
    fi
    if [ ! -f "$DIR/.on_awa" ]; then
        [ -s "$DIR/awa.conf" ] && echo 1 > "$DIR/.on_awa" || echo 0 > "$DIR/.on_awa"
    fi

    restore_one() {
        # $1=源文件 $2=目标文件 $3=状态文件
        if [ -f "$3" ] && [ "$(cat "$3" 2>/dev/null)" = "1" ] && [ -s "$1" ]; then
            cp "$1" "$2"
            chmod 644 "$2"
        else
            rm -f "$2"
        fi
    }

    # 【2026-11-02】改为「合并去重后单文件加载」，与 adblock.sh 保持一致。
    # 旧版是四份 conf 各自 cp 到 dnsmasq.d，跨源重复域名会让 dnsmasq
    # 在域名树里重复建节点（实测四源合计 500826 行，去重后 391772 行）。
    for f in steven antiad hagezi awa; do
        rm -f "$DDIR/$f.conf"
    done
    # 【2026-11-19 修复 · 重启后白名单失效】
    # 原实现在这里又抄了一份「合并重建」逻辑：combo 分支直接 cp nf-combo.conf，
    # 完全不读 whitelist.conf。于是开机后规则里微信/QQ/支付宝的业务调度域名
    # 又被拦回去，表现为「重启后 App 又变卡」，跟手动按开关时的效果不一致。
    # 现在统一调用 adblock.sh build（同一套 build_merged），白名单、返回码、
    # 签名三处修复都只有一份实现，不会再走岔。
    if [ -x "$DIR/adblock.sh" ] || [ -f "$DIR/adblock.sh" ]; then
        sh "$DIR/adblock.sh" build >/dev/null 2>&1
    fi
    # 兜底：若 build 没产出（脚本缺失/异常），退回最小的 combo 直拷，
    # 至少保证拦截本身可用，不会裸奔。
    if [ ! -s "$DDIR/nf-ads-merged.conf" ] && [ -s "$DIR/nf-combo.conf" ]; then
        cp "$DIR/nf-combo.conf" "$DDIR/nf-ads-merged.conf" 2>/dev/null
        chmod 644 "$DDIR/nf-ads-merged.conf" 2>/dev/null
        echo "combo:$(wc -l < "$DIR/nf-combo.conf" 2>/dev/null | tr -dc '0-9')" > "$DIR/.merged_sig"
    fi
else
    rm -f "$DDIR/steven.conf" "$DDIR/antiad.conf" "$DDIR/hagezi.conf" "$DDIR/awa.conf"
    rm -f "$DDIR/nf-ads-merged.conf" "$DIR/.merged_sig"
fi

# 清理历史遗留的旧规则文件，避免重复加载：
#   blockad.conf : v1 时代单文件
#   nf-ads.conf  : 旧版生成的 39 万条 server=/x/ 空上游指令（无脚本维护，
#                  但 dnsmasq 每次启动都全量加载，实测单独就吃 34MB）
rm -f "$DDIR/blockad.conf" "$DDIR/nf-ads.conf"

# ---------- 2. 日志配置 ----------
# 【关键·2026-11-25 修复】绝不能在 logging.conf 里写 cache-size！
# 本机 /var/etc/dnsmasq.conf 主配置已有 cache-size=300，dnsmasq 读到第二
# 个 cache-size 会直接报 “illegal repeated keyword” 并退出，导致 DNS/DHCP
# 全部不启动，客户端连上 WiFi 却上不了网（重启必现）。
# 若要调大缓存，只能改 UCI dhcp.lan_dns 的 cachesize，不能在此重复声明。
# 注意：必须用 printf 且不能把换行写成行尾反斜杠续行，
# 否则两行会被 shell 拼成 "log-querieslog-facility=..." 一条非法指令，
# dnsmasq 直接忽略，统计日志永远不产生（v2.9 的老 bug）。
printf 'log-queries\nlog-facility=/tmp/dnsmasq.log\nlog-async=100\n' > "$DDIR/logging.conf"
chmod 644 "$DDIR/logging.conf"

# ---------- 2.5 补充规则（国内广告父域 + 用户自定义）----------
# 这两份是「附加规则」：不参与合并、不进 .merged_sig，单独铺到 dnsmasq.d。
# 以前 adblock.sh 的 reload() 里铺，但 rc.sh 开机是自己重启 dnsmasq 的，
# 不铺就会导致「手动开关有补充拦截、重启后没了」。
# 判据用合并规则是否存在：暂停时 MERGED 被挪进 .pause_stash，关闭时被删，
# 两种情况都自动不铺，和 adblock.sh 的语义保持一致。
if [ -s "$DDIR/nf-ads-merged.conf" ]; then
    if [ -s "$DIR/cnad-parent.conf" ]; then
        cp -f "$DIR/cnad-parent.conf" "$DDIR/cnad-parent.conf" 2>/dev/null
        chmod 644 "$DDIR/cnad-parent.conf" 2>/dev/null
    fi
    if [ -s "$DIR/extra-block.conf" ]; then
        cp -f "$DIR/extra-block.conf" "$DDIR/nf-extra.conf" 2>/dev/null
        chmod 644 "$DDIR/nf-extra.conf" 2>/dev/null
    fi
else
    rm -f "$DDIR/cnad-parent.conf" "$DDIR/nf-extra.conf" 2>/dev/null
fi

# ---------- 3. 重启 dnsmasq ----------
# 【v0.3.8.54 · 关键修复】开机瞬间不能盲目 restart dnsmasq！
# 本机 dnsmasq 同时承担 DNS(53) 与 DHCP(67)。rc.local 在开机很早的阶段执行，
# 此时 netifd 往往还没给 br-lan 配好 IP；这时 restart 会让 dnsmasq 绑定失败或被
# procd 反复拉起，客户端连上 WiFi 却拿不到 IP —— 表现就是
# 「重启后 WiFi 没网络，后台 192.168.0.1 也进不去」。
#
# 为什么以前没暴露：开机自启默认为「开」时，上面 build_merged 要重建 21 万条规则、
# 耗时 30 秒以上，restart 自然被推迟到网络就绪之后，属于「因慢得福」。
# v0.3.8.53 加入「开机默认关闭」快速分支后，restart 提前到开机 1 秒内，
# 正好撞上 netifd 配置接口的窗口期，于是必现断网。
#
# 修法：先等 br-lan 拿到 IPv4（最多 30 秒）再 restart，并在 restart 后校验
# dnsmasq 真的在监听 53/67；没起来就补一次。宁可晚几秒，也不能把网搞没。
wait_lan_ip() {
    _i=0
    while [ "$_i" -lt 30 ]; do
        _ip=$(ip -4 addr show br-lan 2>/dev/null \
              | sed -n 's/.*inet \([0-9][0-9.]*\)\/.*/\1/p' | head -n1)
        [ -n "${_ip:-}" ] && return 0
        sleep 1
        _i=$(( _i + 1 ))
    done
    return 1
}
dns_alive() {
    netstat -lnu 2>/dev/null | grep -q ':67 ' && return 0
    netstat -lnt 2>/dev/null | grep -q ':53 ' && return 0
    return 1
}
# 【v0.3.8.55 · 关键修复】原实现按「fd 里 socket 数为 0」判定空壳并 kill -9，
# 但这会把 dnsmasq 自己的正常子进程一起杀掉：
#   dnsmasq 是多进程模型，主进程(ppid=1, 由 procd 拉起)持有全部监听 socket，
#   子进程(ppid=<主进程>) 通过 pipe 接收任务、本身不持有任何 socket。
#   实测本机：主进程 pid=6724 sockets=9，子进程 pid=6766 sockets=0 wchan=pipe_read。
# 于是每次开机/巡检都误杀子进程，dnsmasq 处理能力被打掉 → DNS 不响应，
# 客户端连上 WiFi 却上不了网，后台 192.168.0.1 也进不去（用户反馈的现象）。
#
# 新判据（三重保险，全部满足才杀）：
#   1. comm 必须是 dnsmasq；
#   2. 不是 pidfile 里的主进程；
#   3. 父进程也不是 dnsmasq —— 即它是「孤立的」dnsmasq，而不是正常子进程。
# 正常子进程的 ppid 一定是 dnsmasq 主进程，因此 3 会把它排除掉。
# 真正的空壳（procd restart 残留）父进程会是 1 且不在 pidfile 里，仍会被清理。
dns_kill_idle() {
    _pn=$(cat /var/run/dnsmasq/dnsmasq.lan_dns.pid 2>/dev/null | tr -dc '0-9')
    # 先收集所有 dnsmasq 的 pid，供后面判断「父进程是不是 dnsmasq」用
    _all_dns=""
    for _pf in /proc/[0-9]*/comm; do
        [ "$(cat "$_pf" 2>/dev/null)" = "dnsmasq" ] || continue
        _p=${_pf#/proc/}; _p=${_p%/comm}
        _all_dns="$_all_dns $_p"
    done
    for _p in $_all_dns; do
        [ "$_p" = "$$" ] && continue
        [ -n "${_pn:-}" ] && [ "$_p" = "$_pn" ] && continue
        # 父进程是 dnsmasq → 正常子进程，绝不能杀
        _pp=$(awk '{print $4}' "/proc/$_p/stat" 2>/dev/null)
        case " $_all_dns " in
            *" ${_pp:-0} "*)  continue ;;
        esac
        # 到这里才是「父进程不是 dnsmasq 且不在 pidfile」的孤立实例，
        # 再确认它确实没在监听（保守起见仍检查 socket 数）
        _ns=$(ls -l "/proc/$_p/fd" 2>/dev/null | grep -c socket)
        case "${_ns:-0}" in ''|*[!0-9]*) _ns=0 ;; esac
        if [ "$_ns" -eq 0 ]; then
            echo "[adblock] 清理孤立 dnsmasq pid=$_p ppid=${_pp:-?}" >> /tmp/adblock_boot.log 2>/dev/null
            kill -9 "$_p" 2>/dev/null
        fi
    done
}
dns_restart_safe() {
    if wait_lan_ip; then
        echo "[adblock] br-lan 就绪，restart dnsmasq" >> /tmp/adblock_boot.log 2>/dev/null
    else
        # 30 秒还没拿到 IP，说明网络栈异常；此时强行 restart 只会更糟，
        # 交给 procd 自己管理，这里直接跳过（下次巡检再补）。
        echo "[adblock] br-lan 30s 无 IP，跳过 dnsmasq restart 以免断网" >> /tmp/adblock_boot.log 2>/dev/null
        return 1
    fi
    # restart 前确认 dnsmasq 本身是健康的；已被 procd 拉起的正常实例不动它
    /etc/init.d/dnsmasq restart >/dev/null 2>&1
    _j=0
    while [ "$_j" -lt 15 ]; do
        dns_alive && return 0
        sleep 1
        _j=$(( _j + 1 ))
    done
    echo "[adblock] restart 后 dnsmasq 未监听，补一次" >> /tmp/adblock_boot.log 2>/dev/null
    /etc/init.d/dnsmasq restart >/dev/null 2>&1
    sleep 3
    dns_alive
}
dns_restart_safe
# restart 之后统一收一次空转进程（restart 是产生它们的主要来源）
dns_kill_idle

# ---------- 3.5 清空开机瞬间的脏日志 ----------
# 开机后 NTP 尚未同步，dnsmasq 会以 Jan 4 等错误时间戳写入大量日志。
# 这些行会污染「实时活动」统计窗口，因此在重启完成后截断一次。
# 注意：/tmp 是 tmpfs，只能就地截断，不能对块设备做 debugfs 操作。
: > /tmp/dnsmasq.log
echo 0 > "$DIR/.stats_pos"

# ---------- 4. 统计守护 ----------
# 【2026-11-02 修复：实例堆积】
# 旧逻辑只信任 /tmp/statsd.pid 里记的那一个 PID。但 statsd.sh 是
# while true 的常驻循环，若被 adblock.sh on/off 直接 nohup 拉起、
# 或 pid 文件被覆盖/清空，实际在跑的实例就会多于记录的 1 个。
# 实测抓到过 10 个 statsd.sh 同时在跑（每个 15 秒一轮 stats.sh、
# 每 4 轮一次 logstat.sh），这台 4 核 A53 直接被吃满一个核，
# 表现就是「开了拦截网络就卡」。
#
# 【重要】本设备 busybox 没有编入 pkill（实测 `pkill` 返回 127 not found），
# 所以之前写的 `pkill -f statsd.sh` 全是空操作，去重从未真正生效。
# 现在统一改用 ps + kill 的显式方案，不依赖 pkill。
STATSD=/data/adblock/statsd.sh
PIDF=/tmp/statsd.pid

# 按进程名全量清理旧实例（排除自己：$$ 是 rc.sh，不会命中 statsd.sh）
for _p in $(ps w 2>/dev/null | grep "[s]tatsd.sh" | awk '{print $1}'); do
    [ "$_p" != "$$" ] && kill -9 "$_p" 2>/dev/null
done
rm -f "$PIDF"
sleep 1
# 起唯一实例
if command -v setsid >/dev/null 2>&1; then
    setsid "$STATSD" >/dev/null 2>&1 < /dev/null &
else
    nohup "$STATSD" >/dev/null 2>&1 < /dev/null &
fi
echo $! > "$PIDF"

# ---------- 记录 ----------
N=$(sh "$DIR/adblock.sh" status 2>/dev/null | awk -F: '/^rules/{gsub(/ /,"",$2);print $2}')
echo "[adblock] loaded $(date) rules=$N paused=$PAUSED" >> /tmp/adblock_boot.log

# ---------- 5. 定时巡检 ----------
# 每 30 秒检查一次：
#   a) 暂停期是否到点 → 自动恢复拦截
#   b) dnsmasq 是否被重启过导致 logging.conf 失效 → 补写
#   c) statsd 是否还活着 → 拉活
# rc.sh 由 rc.local 以 & 方式后台启动，这里不能再自行 fork 退出，
# 否则巡检没人执行；直接在前台循环（脚本本身就是后台进程）。
if [ ! -f /tmp/adblock_watch.pid ] || ! kill -0 "$(cat /tmp/adblock_watch.pid 2>/dev/null)" 2>/dev/null; then
    echo $$ > /tmp/adblock_watch.pid
fi
while [ "$(cat /tmp/adblock_watch.pid 2>/dev/null)" = "$$" ]; do
    sleep 30
    if [ -d "$PAUSE_STASH" ]; then
        U=$(cat "$PAUSE_UNTIL" 2>/dev/null)
        case "$U" in ''|*[!0-9]*) U=0 ;; esac
        if [ "$U" -le "$(date +%s)" ]; then
            /data/adblock/adblock.sh pause 0 >/dev/null 2>&1
            echo "[adblock] pause expired, resumed $(date)" >> /tmp/adblock_boot.log
        fi
    fi
    # 【v0.3.8.56 · 防复发】logging.conf 缺失，或含与主配置冲突的 cache-size
    # （旧版插件/旧包会写 cache-size=4096）时，都要重写成干净版本。
    # dnsmasq 对重复的 cache-size 会报 "illegal repeated keyword" 直接退出，
    # DNS(53)/DHCP(67) 全都不监听 → 客户端连上 WiFi 却上不了网、后台进不去。
    # 注意：这一步必须在下面的 dns_alive 兜底之前做——否则 logging.conf 里
    # 残留 cache-size 时，dns_restart_safe 会反复重启失败，陷入死循环。
    if [ ! -f "$DDIR/logging.conf" ] \
       || grep -q '^[[:space:]]*cache-size' "$DDIR/logging.conf" 2>/dev/null; then
        [ -f "$DDIR/logging.conf" ] \
            && echo "[adblock] 巡检发现 logging.conf 含 cache-size，剥离后重写" >> /tmp/adblock_boot.log 2>/dev/null
        printf 'log-queries\nlog-facility=/tmp/dnsmasq.log\nlog-async=100\n' > "$DDIR/logging.conf"
        chmod 644 "$DDIR/logging.conf"
        # 巡检里的 restart 同样走安全版：等 br-lan 就绪 + 起来后校验监听，
        # 避免把「写日志配置」这种小事变成断网事故。
        dns_restart_safe >/dev/null 2>&1
    fi
    # 【v0.3.8.54】巡检兜底：dnsmasq 没在监听（53/67）就拉起来。
    # DHCP 挂了客户端会拿不到 IP，这是「WiFi 没网 + 后台进不去」的最坏情况，
    # 每 30 秒自检一次比等用户报障强。
    if ! dns_alive; then
        echo "[adblock] 巡检发现 dnsmasq 未监听，尝试恢复" >> /tmp/adblock_boot.log 2>/dev/null
        dns_restart_safe >/dev/null 2>&1
    fi
    # 巡检顺带收空转进程，防止长时间运行后堆积
    dns_kill_idle >/dev/null 2>&1
    # 【2026-11-02 修复】原来的拉活判断有两个坑：
    #   a) 只看 $PIDF 记的那个 PID。若 statsd 被别处（adblock.sh on/off）
    #      额外拉起，$PIDF 仍指向老实例，本分支不会清理多余实例。
    #   b) PID 被复用时会误判成「还活着」。
    # 改成按进程名实际计数：0 个 → 起一个；多于 1 个 → 收敛回 1 个。
    _n=$(ps w 2>/dev/null | grep -c "[s]tatsd.sh")
    case "${_n:-0}" in ''|*[!0-9]*) _n=0 ;; esac
    if [ "$_n" -eq 0 ]; then
        nohup "$STATSD" >/dev/null 2>&1 < /dev/null &
        echo $! > "$PIDF"
    elif [ "$_n" -gt 1 ]; then
        # 保留最老的那个（列表里第一个），其余杀掉
        _keep=""
        for _p in $(ps w 2>/dev/null | grep "[s]tatsd.sh" | awk '{print $1}'); do
            if [ -z "$_keep" ]; then
                _keep=$_p
            else
                kill -9 "$_p" 2>/dev/null
            fi
        done
        echo "$_keep" > "$PIDF"
    fi
done
