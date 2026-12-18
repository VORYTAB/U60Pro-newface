#!/bin/sh

# ── 时区说明 ───────────────────────────────────────────────────────
# 【2026-11-02 修复：日期错位（统计写进明天）】
# 旧版无条件 export TZ=CST-8，本意是「让 date 输出北京时间」。
# 但 TZ 的符号约定是反的：CST-8 假设系统时钟为 UTC。本设备
# /etc/TZ=UTC0 且 date 与 date -u 输出相同 —— 系统时钟本来就是本地
# 时间，再叠 CST-8 会变成 UTC+16，日期跳到次日，今日拦截被写进
# 「明天」那个文件，面板/屏幕因此一直显示 0。
# 正确做法：先探测，只有系统时钟确实是 UTC 时才加偏移。
_SYS_T="$(date '+%Y%m%d%H')"
_UTC_T="$(date -u '+%Y%m%d%H')"
if [ "$_SYS_T" != "$_UTC_T" ]; then
    export TZ=CST-8
fi
unset _SYS_T _UTC_T

# 统计守护（v2.11：毫秒级实时同步）
#
# 【做了什么优化】
#   旧版：每 60 秒跑一次 stats.sh，面板「今日拦截」最多延迟 60 秒；
#         「实时活动」由前端每次请求现跑 logstat.sh（20000 行重解析），慢。
#   新版：
#     1. 采集间隔 60s → 2s，今日拦截数字 2 秒内更新
#     2. 后台每轮刷新实时活动缓存 /tmp/adblock_live.json，
#        前端直接读缓存，实现毫秒级响应，不再每次现算
#     3. 用锁文件防重入：logstat.sh 较重，若上一轮还没跑完就跳过本轮，
#        避免日志量大时堆积多个重进程拖垮设备
#
# 【性能说明】
#   stats.sh 是增量 tail，每 2 秒的增量很小，开销可忽略；
#   logstat.sh 在后台异步跑，且用锁保证同时只有一个实例。
#   缓存文件由 logstat.sh 原子写入（先写 .tmp 再 mv），前端任何时刻
#   读到的都是完整 JSON，不会读到写了一半的脏数据。

# ============================================================
# 【性能修复 2026-11-02】统计守护从「永不停歇」改成「按需降频」
#
# 实测（设备侧 date 秒级计时，各 5 次取稳）：
#   stats.sh  单次约 1.0 秒   （增量 tail + awk 归并）
#   logstat.sh 单次约 2.0 秒  （8000 行窗口全量解析 + 域名归属匹配）
#   合计约 3.0 秒 / 轮
#
# 而旧版循环是 sleep 3 —— 即「跑 3 秒、歇 3 秒」的节奏还勉强，
# 但 v2.14 把间隔压到 3 秒时，实际是「跑 3 秒 + 歇 3 秒」≈ 50%，
# 加上 logstat 放后台 fork，主进程与子进程交替占用，负载长期在 3.3~3.8
# （这台设备是 4 核，等于持续跑满一个核），表现出来就是：
#   · 页面切换卡顿、8080 后台点一下要等半天
#   · 设备发烫
#   · 网络感觉「开了拦截就变卡」（其实是 CPU/IO 被统计任务吃掉）
#
# 改法（不牺牲功能，只削峰）：
#   1) 轮询间隔 3 秒 → 15 秒。拦截统计是「看趋势」的指标，15 秒刷新
#      对体感没有区别，但把 CPU 占用从 ~100% 降到 ~20%。
#   2) 两个任务拆开节拍：stats.sh 每轮都跑（1 秒，轻）；
#      logstat.sh 每 4 轮才跑一次（≈60 秒），因为它最贵（2 秒）。
#      这样平均每 15 秒只花 1 秒 + 每 60 秒花 2 秒 ≈ 8% CPU。
#   3) 保留防重入锁，但加「锁超时自愈」：万一 logstat 被 OOM 杀掉
#      没来得及删锁，旧版会永久停更实时活动，现在超过 120 秒的锁自动失效。
# ============================================================
# ============================================================
# 【性能修复 2026-11-02 · 第二轮 1+2+3】
#
# 上一轮把间隔压到 15 秒、窗口 8000 行后，实测「开拦截就卡」依旧。
# 这次用真实吞吐量化（3MB 阿里云镜像 + 8 站点访问）定位到：
#   statsd 运行时  → 下载 498/568/657 KB/s, 8 站 1.00s, CPU idle 63%
#   statsd 停掉后 → 下载 776/793/781 KB/s, 8 站 0.78s, CPU idle 95%
# 即统计组件吃掉了约 30~40% 吞吐、1/3 的 CPU 空闲。
#
# 真正的热点在 logstat.sh 的「逐域名归类」循环：
#   对每个域名 fork 3 次子 shell（classify / categorize / appof 各一次），
#   窗口里几百个不同域名 → 上千次 fork，在 4 核 A53 上极贵。
#
# 本轮改动（不砍功能，只削峰）：
#   1) 窗口 8000 → 2000 行。拦截统计是看趋势，2000 行（约 10~20 分钟
#      真实流量）足够反映「最近在拦什么」，解析量降到 1/4。
#   2) 轮询 15s → 60s；logstat 每 5 轮（=300s）跑一次。
#      面板数字最长延迟 1 分钟，对体感无影响。
#   3) logstat 内部归类只处理 top 80 域名（见 logstat.sh），
#      其余归入「其他应用」，fork 次数从 N*3 降到 240。
# ============================================================
# ============================================================
# 【2026-11-20 修复：屏幕统计"一直不动"】
# 上一版把节拍压到 60 秒/300 秒后，用户看到的是"数据一直没变化"：
#   · 今日拦截最长 60 秒才跳一次
#   · 实时活动（域名榜/客户端）最长 300 秒才跳一次
#   加上 dnsmasq 一旦丢了 log-queries，就完全没有新日志，
#   两者叠加就是"永远停在同一个数"。
# 本轮：
#   1) 轮询 60 秒 → 10 秒；logstat 每 3 轮（30 秒）。
#      实测 stats.sh 约 1.0 秒、logstat 约 2.0 秒，
#      即平均 CPU 约 1/10 + 2/30 ≈ 16%，仍远低于最早"开拦截就卡"的满核。
#   2) 每轮巡视日志链路：logging.conf 缺失/内容不对就补写并重启 dnsmasq；
#      日志超过 10 分钟完全没增长（且拦截是开着的）也重启一次，
#      重启限频 15 分钟，避免把网络打断。这就是"自愈"。
# ============================================================
DDIR=/tmp/dnsmasq.d
LCONF=$DDIR/logging.conf
LOG=/tmp/dnsmasq.log
ACT=/data/adblock/adb.on
lastheal=0
lastsize=0
lastgrow=0
logwire_ok() {
    [ -f "$LCONF" ] || return 1
    grep -q '^log-queries' "$LCONF" 2>/dev/null || return 1
    grep -q '^log-facility=' "$LCONF" 2>/dev/null || return 1
    # 【v0.3.8.56 · 防复发】logging.conf 里绝不能出现 cache-size：
    # 主配置 /var/etc/dnsmasq.conf 已有 cache-size=300，重复声明会让 dnsmasq
    # 报 "illegal repeated keyword" 直接退出，DNS/DHCP 全挂 → WiFi 连上没网。
    # 旧版插件/旧包会写入 cache-size=4096，这里一旦检出就判为「不正常」，
    # 触发 heal_logging 重写成干净版本并重启 dnsmasq。
    if grep -q '^[[:space:]]*cache-size' "$LCONF" 2>/dev/null; then
        return 1
    fi
    return 0
}
dns_running() { ps w 2>/dev/null | grep -q '[d]nsmasq'; }
heal_logging() {
    now=$(date +%s)
    # 15 分钟限频
    [ $(( now - lastheal )) -lt 900 ] && [ "$lastheal" -gt 0 ] && return 0

    need=0
    logwire_ok || need=1
    # 拦截开着、日志 10 分钟没长 → 链路不通（dnsmasq 换了实例/配置被覆盖）
    if [ "$need" = 0 ] && [ -f "$ACT" ]; then
        if [ "$lastsize" = "$(wc -c < "$LOG" 2>/dev/null)" ]; then
            [ $(( now - lastgrow )) -gt 600 ] && need=1
        fi
    fi
    # ── 规则丢失自愈 ──
    # /tmp/dnsmasq.d 在 tmpfs 上，任何一次 dnsmasq 重启/清理都可能把
    # nf-ads-merged.conf 抹掉，此时 dnsmasq 加载到 0 条规则：
    #   adblock.sh status 报 active: no，广告全部正常解析，于是日志里
    #   一条拦截都没有 —— 屏幕统计就永远停在旧数字上。
    # 判据：源侧还标记着启用（.on_* = 1），但 dnsmasq 侧没有规则文件。
    # 处理：直接调 adblock.sh on 重建合并文件并重载。
    if [ -d /data/adblock ]; then
        any_on=0
        for f in /data/adblock/.on_steven /data/adblock/.on_antiad /data/adblock/.on_hagezi /data/adblock/.on_awa; do
            [ -f "$f" ] && [ "$(cat "$f" 2>/dev/null)" = "1" ] && any_on=1
        done
        # 【v0.3.8.53】开机默认关闭时不能自愈拉活！
        # rc.sh 若因「开机自启=关」而清掉规则，这里原逻辑会立刻又 adblock.sh on
        # 把它开回来 —— 用户看到的「开机默认关闭」30 秒内就被推翻。
        # .boot_closed 由 rc.sh 在开机自启=关时写入，用户手动开启拦截时由
        # adblock.sh on / src_on 删除，之后自愈恢复正常。
        _bootclosed=0
        [ -f /data/adblock/.boot_closed ] && _bootclosed=1
        if [ "$any_on" = 1 ] && [ "$_bootclosed" != "1" ] && [ ! -s "$DDIR/nf-ads-merged.conf" ]; then
            sh /data/adblock/adblock.sh on >/dev/null 2>&1
            echo "$(date '+%F %T') statsd: 规则文件丢失，已重新加载拦截" >> /tmp/adblock-heal.log
            need=1
        fi
    fi

    [ "$need" = 0 ] && return 0

    mkdir -p "$DDIR" 2>/dev/null
    printf 'log-queries
log-facility=/tmp/dnsmasq.log
' > "$LCONF" 2>/dev/null
    chmod 644 "$LCONF" 2>/dev/null
    # UCI 里若也配了 logqueries 会与新文件重复（dnsmasq 直接启动失败），先清掉
    uci -q delete dhcp.lan_dns.logqueries 2>/dev/null
    uci -q delete dhcp.lan_dns.logfacility 2>/dev/null
    uci -q commit dhcp 2>/dev/null
    /etc/init.d/dnsmasq restart >/dev/null 2>&1 || /etc/init.d/dnsmasq start >/dev/null 2>&1
    lastheal=$now
    echo "$(date '+%F %T') statsd: 日志链路已自愈（补写 logging.conf 并重启 dnsmasq）" >> /tmp/adblock-heal.log
}

TICK=0
while true; do
    # 1. 今日累计（增量采集，轻量，每轮都跑）
    /data/adblock/stats.sh >/dev/null 2>&1

    # 1.5 日志链路巡视（自愈）
    if [ -f "$LOG" ]; then
        sz=$(wc -c < "$LOG" 2>/dev/null)
        case "${sz:-}" in ''|*[!0-9]*) sz=0 ;; esac
        if [ "$sz" != "$lastsize" ]; then lastsize=$sz; lastgrow=$(date +%s); fi
    else
        lastsize=0; lastgrow=$(date +%s)
    fi
    heal_logging

    # 2. 实时活动缓存（重任务，每 3 轮 ≈ 30 秒一次）
    if [ $(( TICK % 3 )) -eq 0 ]; then
        # 锁超时自愈：锁文件超过 300 秒或无 logstat 进程持有，视为残留，强制清掉
        #
        # 【2026-11-20 修复：锁永远不释放】
        # 原写法 LOCK_T=$(sed -n 's/[^0-9]//gp' ...)：锁文件内容是纯数字（无杂字符），
        # sed 没有可替换的内容就不打印 —— LOCK_T 永远是空 -> 判成 0 -> 
        # `[ "$LOCK_T" -gt 0 ]` 恒假 -> 永远不清锁。
        # 结果 /tmp/.logstat_running 从 23:25 一直卡着（进程早已没了），
        # statsd 每轮都以为「上一轮还在跑」，30 秒一次的实时活动刷新全部被跳过，
        # 屏幕上的广告拦截数据就永远停在那一刻 —— 这正是用户反馈的「数据没变化」。
        # 现在：用 tr 取出数字；并且额外做「没有 logstat 进程 = 一定是残留」的判定。
        if [ -f /tmp/.logstat_running ]; then
            NOW=$(date +%s)
            LOCK_T=$(tr -cd '0-9' < /tmp/.logstat_running 2>/dev/null | head -c 20)
            case "${LOCK_T:-}" in
                ''|*[!0-9]*) LOCK_T=0 ;;
            esac
            _holder=no
            for _pf in /proc/[0-9]*/cmdline; do
                _c=$( { tr '\0' ' ' < "$_pf"; } 2>/dev/null ) || continue
                case "$_c" in *logstat.sh*) _holder=yes; break ;; esac
            done
            if [ "$_holder" = no ]; then
                # 没有 logstat 在跑，锁一定是上次被 OOM/重启打断留下的
                rm -f /tmp/.logstat_running
            elif [ "$LOCK_T" -gt 0 ] && [ $(( NOW - LOCK_T )) -gt 300 ]; then
                rm -f /tmp/.logstat_running
            fi
        fi

        if [ ! -f /tmp/.logstat_running ]; then
            date +%s > /tmp/.logstat_running
            (
                /data/adblock/logstat.sh json 2000 > /tmp/adblock_live.tmp 2>/dev/null
                # 只有产出有效内容才替换，避免一次失败把好数据清成空文件
                if [ -s /tmp/adblock_live.tmp ]; then
                    mv /tmp/adblock_live.tmp /tmp/adblock_live.json 2>/dev/null
                else
                    rm -f /tmp/adblock_live.tmp 2>/dev/null
                fi
                rm -f /tmp/.logstat_running
            ) &
        fi
    fi

    TICK=$(( TICK + 1 ))
    sleep 10
done

