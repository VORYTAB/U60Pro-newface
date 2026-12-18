#!/bin/sh
# ============================================================
# U60Pro 新面孔 · 广告拦截「24 小时」逐小时归档
#
# 为什么需要独立归档：
#   /tmp/dnsmasq.log 会被 stats.sh 在超过 8MB 时清空，设备重启也会丢，
#   只把「整天的总数」写进 daily/。要想画 24 小时曲线，必须自己把
#   每小时拦截数落盘，否则曲线永远只有最近几小时有数。
#
# 数据源：/tmp/dnsmasq.log 中命中规则的行
#   config ad.example.com is 0.0.0.0
#   reply  ad.example.com is 0.0.0.0
#   两种都统计（前者来自 hosts 名单，后者是 dnsmasq 实际应答）。
#
# 落盘：/data/adblock/hourly/YYYY-MM-DD-HH  （内容=该小时拦截条数）
# 增量：/data/adblock/.hour_pos              （已处理到的字节偏移）
#
# 用法：
#   ad-hourly.sh bump    增量采集（桥每 60 秒调一次）
#   ad-hourly.sh rows    输出最近 24 小时（max / total / 每小时一行）
#   ad-hourly.sh clean   清理 3 天前的小时文件
# ============================================================

# 时区处理（2026-11-17 修正）：
# 之前这里固定 export TZ=UTC0 + OFF=28800，前提是「日志里是 UTC 时间」。
# 但真机实测 dnsmasq 写的是**本地时间**（/etc/TZ=CST-8，date 与日志同为 15:31），
# 于是归档被多加 8 小时：15 点的拦截被写进 2026-11-17-23，24 小时曲线整体右移 8 小时、
# 峰值/合计全部对不上。
# 现在改为自动探测：拿日志最后一行的「小时」与本地小时、UTC 小时比对，
# 相等的那一侧就是日志用的时区，OFF 随之确定。探测失败按本地时间（OFF=0）处理。
export TZ=CST-8
DIR=/data/adblock
HDIR=$DIR/hourly
POSF=$DIR/.hour_pos
LOG=/tmp/dnsmasq.log

nf_tz_offset() {
    _lh=$(tail -n 20 "$LOG" 2>/dev/null | awk 'END{print substr($3,1,2)+0}')
    [ -n "${_lh:-}" ] || { echo 0; return; }
    _loc=$(TZ=CST-8 date +%H); _loc=$(( _loc + 0 ))
    _utc=$(TZ=UTC0 date +%H); _utc=$(( _utc + 0 ))
    if [ "$_lh" = "$_utc" ] && [ "$_utc" != "$_loc" ]; then
        echo 28800      # 日志用 UTC → 归档时加 8 小时
    else
        echo 0          # 日志用本地时间 → 不再加偏移
    fi
}
OFF=$(nf_tz_offset)

mkdir -p "$HDIR" 2>/dev/null

num() {
    case "${1:-}" in
        ''|*[!0-9]*) echo 0 ;;
        *) echo "$1" ;;
    esac
}

# ---------- 增量采集 ----------
bump() {
    [ -f "$LOG" ] || return 0
    [ -f "$POSF" ] || echo 0 > "$POSF"
    pos=$(num "$(cat "$POSF" 2>/dev/null)")
    size=$(num "$(wc -c < "$LOG" 2>/dev/null)")
    # 日志被清空/轮转：偏移量比文件还大，从头开始
    [ "$size" -lt "$pos" ] && pos=0
    [ "$size" -eq "$pos" ] && return 0

    cy=$(date +%Y); cm=$(date +%m)
    tail -c +$((pos + 1)) "$LOG" 2>/dev/null | awk \
        -v off="$OFF" -v cy="$cy" -v cm="$cm" '
        function mon2n(m,  ms) {
            ms = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec"
            return (index(ms, m) + 3) / 4
        }
        {
            # 只认「... is 0.0.0.0」这种命中规则的行
            if ($NF != "0.0.0.0" && $NF != "NXDOMAIN") next  # NF-24H-NXDOMAIN
            if ($(NF - 1) != "is") next
            m = mon2n($1)
            if (m == 0) next
            d = $2 + 0
            hh = substr($3, 1, 2) + 0
            y = cy + 0
            # 日志不带年份：月份比当前月大 6 个月以上 → 视为去年
            if (m - (cm + 0) > 6) y = y - 1
            t = mktime(y " " m " " d " " hh " 0 0")
            if (t <= 0) next
            k = strftime("%Y-%m-%d-%H", t + off)
            c[k]++
        }
        END { for (k in c) printf "%s %d\n", k, c[k] }
    ' | while read -r k v; do
        [ -n "$k" ] || continue
        f="$HDIR/$k"
        old=$(num "$(cat "$f" 2>/dev/null)")
        echo $((old + $(num "$v"))) > "$f"
    done
    echo "$size" > "$POSF"
}

# ---------- 清理 3 天前 ----------
clean() {
    find "$HDIR" -type f -mmin +4320 2>/dev/null | while read -r f; do
        rm -f "$f"
    done
}

# ---------- 最近 24 小时 ----------
# 输出：
#   max   <峰值>
#   total <合计>
#   HH    <条数>     ← 24 行，时间从左到右递增（最左=23 小时前）
rows() {
    now=$(( $(date +%s) + OFF ))
    awk -v now="$now" -v hdir="$HDIR" '
    BEGIN {
        mx = 0; tot = 0
        for (i = 23; i >= 0; i--) {
            t = now - i * 3600
            k = strftime("%Y-%m-%d-%H", t)
            v = 0
            f = hdir "/" k
            if ((getline line < f) > 0) v = line + 0
            close(f)
            idx = 23 - i
            vals[idx] = v
            if (v > mx) mx = v
            tot += v
            hr[idx] = strftime("%H", t)
        }
        printf "max %d\n", mx
        printf "total %d\n", tot
        for (i = 0; i < 24; i++) printf "%s %d\n", hr[i], vals[i]
    }'
}

case "${1:-rows}" in
    bump)  bump ;;
    rows)  rows ;;
    clean) clean ;;
    *)     echo "usage: $0 {bump|rows|clean}" ;;
esac
