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

# 从 dnsmasq 日志采集拦截数，按日期累加
LOG=/tmp/dnsmasq.log
STATE=/data/adblock/.stats_pos
DIR=/data/adblock/daily
mkdir -p "$DIR" 2>/dev/null

[ -f "$LOG" ] || exit 0
[ -f "$STATE" ] || echo 0 > "$STATE"

POS=$(cat "$STATE" 2>/dev/null || echo 0)
SIZE=$(wc -c < "$LOG" 2>/dev/null || echo 0)
[ "$SIZE" -lt "$POS" ] && POS=0

if [ "$SIZE" -gt "$POS" ]; then
    tail -c +$((POS + 1)) "$LOG" > /tmp/.stats_new 2>/dev/null
    # 【2026-11-02】拦截应答从 0.0.0.0 改为 NXDOMAIN 后，口径必须同步扩大。
    # dnsmasq 对 server=/域名/ 写的是 "config xxx is NXDOMAIN"，
    # 旧口径只认 "is 0.0.0.0" / "is ::"，改动后一条都数不到，面板会显示 0。
    # 同时兼容三种历史应答：
    #   is 0.0.0.0   （address=/域名/#，旧版）
    #   is ::        （address=/域名/# 的 AAAA 侧，旧版会双计，见下）
    #   is NXDOMAIN  （server=/域名/，当前版本）
    # 实测（设备 dnsmasq 2.90）：server=/ 模式下同一域名 A 与 AAAA 都只
    # 写一行 config，不会像旧版的 0.0.0.0 + :: 那样各写一行，
    # 所以按 config 行计数不会双计，口径比旧版反而更干净。
    # 【2026-11-02 修复：bad number】grep -c 无匹配时输出 0 且返回码 1，
    # 旧写法 `|| echo 0` 会让 N 变成 "0\n0" 两行，后续 [ "$N" -gt 0 ]
    # 报 bad number 并让整条累加分支失效 —— 表现为今日拦截一直不涨。
    N=$(grep -cE " is (0\.0\.0\.0|NXDOMAIN)$" /tmp/.stats_new 2>/dev/null)
    case "${N:-}" in ''|*[!0-9]*) N=0 ;; esac
    rm -f /tmp/.stats_new
    if [ "$N" -gt 0 ]; then
        TODAY="$DIR/$(date +%Y-%m-%d)"
        OLD=$(cat "$TODAY" 2>/dev/null)
        case "${OLD:-}" in ''|*[!0-9]*) OLD=0 ;; esac
        echo $((OLD + N)) > "$TODAY"
    fi
    echo "$SIZE" > "$STATE"
fi

# 日志超 8MB 自动截断（数据已采集）
if [ "$SIZE" -gt 8388608 ]; then
    : > "$LOG"
    echo 0 > "$STATE"
fi

