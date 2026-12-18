#!/bin/sh
# 高铁模式 · HSR (High-Speed Rail mode)
# 屏幕开关(act:hsr)与后台面板共用本脚本
#
# 用法: hsr-mode.sh <on|off|toggle|status|detail|values|diag>
#
# 设计要点:
#   · 所有改动前先备份原值到 $STATE_DIR/baseline.conf，off 时逐项还原
#   · 不写 /etc/rc.local，不做开机自启（设备重启由面板控制）
#   · status 只写一行 "HSR=<0|1>" 给 htmlmain 读，详细内容走 detail
#
# 【NF-HSR-V2 · 2026-12-07 重写】上一版三个问题：
#   ① is_on() 与 on.flag 互锁：qdisc 不是 fq 时要求 on.flag 存在，而 on.flag
#      只在 is_on 为真时才写 → 内核没有 sch_fq 的设备永远开不了、点了自动
#      回弹，用户看到的就是「点开启没反应」。
#   ② 把「内核没有 bbr」判成失败（日志里满屏 FAIL: bbr 未生效），但实测
#      21 项参数全部写入成功、功能是生效的 —— 属于误报，反而让人以为没开。
#   ③ 没有可见反馈：点完只有一个 1 秒小提示，看不到到底改了什么。

DIR=/data/plugins/u60pro-devui/tools
STATE_DIR=/data/plugins/u60pro-devui/hsr
BASE=$STATE_DIR/baseline.conf
LOG=$STATE_DIR/hsr.log

umask 022
mkdir -p "$STATE_DIR" 2>/dev/null

say() {
    echo "[$(date '+%m-%d %H:%M:%S')] $*" >> "$LOG" 2>/dev/null
    if [ -f "$LOG" ] && [ "$(wc -l < "$LOG" 2>/dev/null || echo 0)" -gt 200 ]; then
        tail -n 120 "$LOG" > "$LOG.tmp" 2>/dev/null && mv -f "$LOG.tmp" "$LOG" 2>/dev/null
    fi
}

# ---- 高铁模式内核参数 ----
# 针对「移动中信号抖动、频繁切换基站」：
#   cc(bbr/cubic) 拥塞控制，抗丢包恢复快
#   fastopen      短连接免一次往返
#   mtu_probing   隧道/PPPoE 下自动探测 MTU，避免大包黑洞
#   retries2=8    丢包时更早放弃，快速重连而不是死等
#   tw_reuse      大量短连接时复用 TIME_WAIT
#   notsent_lowat 降低发送缓冲堆积，交互更跟手
sysctl_pairs() {
cat <<'EOF'
net.ipv4.tcp_fastopen 3
net.ipv4.tcp_slow_start_after_idle 0
net.ipv4.tcp_mtu_probing 1
net.ipv4.tcp_ecn 1
net.ipv4.tcp_thin_linear_timeouts 1
net.ipv4.tcp_syn_retries 4
net.ipv4.tcp_synack_retries 3
net.ipv4.tcp_retries2 8
net.ipv4.tcp_fin_timeout 15
net.ipv4.tcp_keepalive_time 120
net.ipv4.tcp_keepalive_intvl 15
net.ipv4.tcp_keepalive_probes 3
net.ipv4.tcp_tw_reuse 1
net.ipv4.tcp_notsent_lowat 16384
net.ipv4.tcp_moderate_rcvbuf 1
net.ipv4.tcp_window_scaling 1
net.ipv4.tcp_sack 1
net.core.rmem_max 4194304
net.core.wmem_max 4194304
net.core.netdev_max_backlog 2000
net.core.somaxconn 1024
EOF
}

knob_path() { echo "/proc/sys/$(echo "$1" | tr '.' '/')"; }

# ---- 拥塞控制算法选择（bbr 优先，无 bbr 退 cubic）----
hsr_cc_choice() {
    _avail=$(cat /proc/sys/net/ipv4/tcp_available_congestion_control 2>/dev/null)
    case " $_avail " in
        *" bbr "*) echo bbr; return 0 ;;
        *" cubic "*) echo cubic; return 0 ;;
        *" reno "*) echo reno; return 0 ;;
    esac
    echo ""
}

hsr_has_bbr() {
    _a=$(cat /proc/sys/net/ipv4/tcp_available_congestion_control 2>/dev/null)
    case " $_a " in (*" bbr "*) return 0 ;; esac
    return 1
}

# 统计「实际生效 / 应生效」项数，形如 21/21 —— 判断开没开的真凭实据。
# BusyBox ash 中管道右侧是子 shell，计数变量传不出来，所以先落临时文件。
knob_score() {
    _t=/tmp/.hsr-score.$$
    sysctl_pairs | while read -r k v; do
        [ -n "$k" ] || continue
        f=$(knob_path "$k")
        [ -r "$f" ] || continue
        if [ "$(cat "$f" 2>/dev/null)" = "$v" ]; then echo 1; else echo 0; fi
    done > "$_t" 2>/dev/null
    _ok=$(grep -c '^1$' "$_t" 2>/dev/null)
    _all=$(grep -c '^[01]$' "$_t" 2>/dev/null)
    rm -f "$_t" 2>/dev/null
    echo "${_ok:-0}/${_all:-0}"
}

capture_baseline() {
    [ -s "$BASE" ] && return 0
    {
        echo "# 高铁模式开启前的原始值 · $(date '+%Y-%m-%d %H:%M:%S')"
        echo "net.ipv4.tcp_congestion_control=$(cat /proc/sys/net/ipv4/tcp_congestion_control 2>/dev/null)"
        echo "net.core.default_qdisc=$(cat /proc/sys/net/core/default_qdisc 2>/dev/null)"
        sysctl_pairs | while read -r k v; do
            [ -n "$k" ] || continue
            f=$(knob_path "$k")
            [ -r "$f" ] || continue
            echo "$k=$(cat "$f" 2>/dev/null)"
        done
    } > "$BASE.tmp" 2>/dev/null
    if [ -s "$BASE.tmp" ]; then
        mv -f "$BASE.tmp" "$BASE" 2>/dev/null
        say "baseline captured: $(wc -l < "$BASE") entries"
        return 0
    fi
    rm -f "$BASE.tmp" 2>/dev/null
    return 1
}

apply_on() {
    capture_baseline || say "baseline capture failed"

    # 顺序很重要：先拥塞控制，再 qdisc，最后其余项
    _cc=$(hsr_cc_choice)
    [ -n "$_cc" ] || _cc=$(cat /proc/sys/net/ipv4/tcp_congestion_control 2>/dev/null)
    say "cc target=$_cc (avail=$(cat /proc/sys/net/ipv4/tcp_available_congestion_control 2>/dev/null))"
    [ -n "$_cc" ] && echo "$_cc" > /proc/sys/net/ipv4/tcp_congestion_control 2>/dev/null
    echo fq > /proc/sys/net/core/default_qdisc 2>/dev/null

    sysctl_pairs | while read -r k v; do
        [ -n "$k" ] || continue
        f=$(knob_path "$k")
        [ -r "$f" ] || continue
        echo "$v" > "$f" 2>/dev/null
    done

    _cc_now=$(cat /proc/sys/net/ipv4/tcp_congestion_control 2>/dev/null)
    _qd_now=$(cat /proc/sys/net/core/default_qdisc 2>/dev/null)
    say "applied: cc=$_cc_now qdisc=$_qd_now score=$(knob_score)"

    # 【NF-HSR-V2】没有 bbr 是固件能力差异，不是失败。用 cubic 时其余参数照样生效。
    if ! hsr_has_bbr; then
        say "note: 内核无 bbr，拥塞控制用 $_cc_now（其余参数照常生效）"
    fi
    case "$_qd_now" in
        fq|fq_codel) ;;
        *) say "warn: qdisc=$_qd_now（内核无 sch_fq，队列调度未切换）" ;;
    esac

    : > "$STATE_DIR/on.flag" 2>/dev/null
}

apply_off() {
    rm -f "$STATE_DIR/on.flag" 2>/dev/null
    if [ -s "$BASE" ]; then
        while IFS= read -r line; do
            case "$line" in '#'*|'') continue ;; esac
            k=${line%%=*}; v=${line#*=}
            [ -n "$k" ] || continue
            f=$(knob_path "$k")
            [ -r "$f" ] || continue
            echo "$v" > "$f" 2>/dev/null
        done < "$BASE"
        say "restored from baseline"
    else
        echo cubic > /proc/sys/net/ipv4/tcp_congestion_control 2>/dev/null
        echo pfifo_fast > /proc/sys/net/core/default_qdisc 2>/dev/null
        echo 0 > /proc/sys/net/ipv4/tcp_fastopen 2>/dev/null
        say "no baseline, fell back to kernel defaults"
    fi
}

# ---- 是否已开启 ----
# 【NF-HSR-V2】不再依赖 qdisc 是否 fq（那正是上一版的死锁点）：
#   打开时写了 on.flag；只要抽查关键项确实生效，就认定开启。
is_on() {
    [ -f "$STATE_DIR/on.flag" ] || return 1
    _hit=0
    for ko in "net.ipv4.tcp_fastopen 3" "net.ipv4.tcp_mtu_probing 1" \
              "net.ipv4.tcp_retries2 8" "net.ipv4.tcp_tw_reuse 1" \
              "net.ipv4.tcp_notsent_lowat 16384"; do
        set -- $ko
        f=$(knob_path "$1")
        [ -r "$f" ] || continue
        [ "$(cat "$f" 2>/dev/null)" = "$2" ] && _hit=$((_hit + 1))
    done
    [ "$_hit" -ge 3 ]
}

case "$1" in
    on)  apply_on ;;
    off) apply_off ;;
    toggle|"")
        if is_on; then apply_off; else apply_on; fi
        ;;
    status)
        if is_on; then echo "HSR=1"; else echo "HSR=0"; fi
        exit 0
        ;;
    detail)
        echo "ON=$(is_on && echo 1 || echo 0)"
        echo "CC=$(cat /proc/sys/net/ipv4/tcp_congestion_control 2>/dev/null)"
        echo "HASBBR=$(hsr_has_bbr && echo 1 || echo 0)"
        echo "AVAIL=$(cat /proc/sys/net/ipv4/tcp_available_congestion_control 2>/dev/null)"
        echo "QDISC=$(cat /proc/sys/net/core/default_qdisc 2>/dev/null)"
        echo "FASTOPEN=$(cat /proc/sys/net/ipv4/tcp_fastopen 2>/dev/null)"
        echo "MTUPROBE=$(cat /proc/sys/net/ipv4/tcp_mtu_probing 2>/dev/null)"
        echo "RETRIES2=$(cat /proc/sys/net/ipv4/tcp_retries2 2>/dev/null)"
        echo "TWREUSE=$(cat /proc/sys/net/ipv4/tcp_tw_reuse 2>/dev/null)"
        echo "NOTSENT=$(cat /proc/sys/net/ipv4/tcp_notsent_lowat 2>/dev/null)"
        echo "KEEPALIVE=$(cat /proc/sys/net/ipv4/tcp_keepalive_time 2>/dev/null)"
        echo "SCORE=$(knob_score)"
        echo "BASELINE=$([ -s "$BASE" ] && echo 1 || echo 0)"
        exit 0
        ;;
    diag)
        echo "== hsr diag =="
        echo "script=$0"
        echo "congestion=$(cat /proc/sys/net/ipv4/tcp_congestion_control 2>/dev/null)"
        echo "available=$(cat /proc/sys/net/ipv4/tcp_available_congestion_control 2>/dev/null)"
        echo "qdisc=$(cat /proc/sys/net/core/default_qdisc 2>/dev/null)"
        echo "score=$(knob_score)"
        echo "baseline=$([ -s "$BASE" ] && echo yes || echo no)"
        echo "is_on=$(is_on && echo 1 || echo 0)"
        echo "-- last log --"
        tail -n 12 "$LOG" 2>/dev/null
        exit 0
        ;;
    values)
        echo "CONG=$(cat /proc/sys/net/ipv4/tcp_congestion_control 2>/dev/null)"
        echo "QDISC=$(cat /proc/sys/net/core/default_qdisc 2>/dev/null)"
        echo "FASTOPEN=$(cat /proc/sys/net/ipv4/tcp_fastopen 2>/dev/null)"
        echo "MTUPROBE=$(cat /proc/sys/net/ipv4/tcp_mtu_probing 2>/dev/null)"
        echo "RETRIES2=$(cat /proc/sys/net/ipv4/tcp_retries2 2>/dev/null)"
        echo "NOTSENT=$(cat /proc/sys/net/ipv4/tcp_notsent_lowat 2>/dev/null)"
        exit 0
        ;;
    *)
        echo "usage: $0 <on|off|toggle|status|detail|values|diag>" >&2
        exit 2
        ;;
esac

if is_on; then echo "HSR=1"; else echo "HSR=0"; fi
exit 0