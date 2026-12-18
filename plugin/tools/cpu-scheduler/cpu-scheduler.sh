#!/bin/sh

DIR=/data/plugins/cpu-scheduler
CONF=$DIR/config.conf
BASE=$DIR/baseline.conf
STATE=/tmp/u60-cpu-scheduler-status.conf
PIDFILE=/var/run/u60-cpu-scheduler.pid
LOCKDIR=/var/run/u60-cpu-scheduler.lock
ACTIONLOCK=/var/run/u60-cpu-scheduler-action.lock
LOG=/tmp/u60-cpu-scheduler.log
POLICY=/sys/devices/system/cpu/cpufreq/policy0

defaults() {
    MODE=standard
    AUTO_RULE=both
    BATT_LIMIT=45
    CPU_LIMIT=65
    HYSTERESIS=3
    INTERVAL=5
}

load_conf() {
    defaults
    [ -r "$CONF" ] && . "$CONF"
    case "$MODE" in default|powersave|standard|performance|auto) ;; *) MODE=standard ;; esac
    case "$AUTO_RULE" in battery|cpu|both) ;; *) AUTO_RULE=both ;; esac
    case "$BATT_LIMIT" in ''|*[!0-9]*) BATT_LIMIT=45 ;; esac
    case "$CPU_LIMIT" in ''|*[!0-9]*) CPU_LIMIT=65 ;; esac
    case "$HYSTERESIS" in ''|*[!0-9]*) HYSTERESIS=3 ;; esac
    case "$INTERVAL" in ''|*[!0-9]*) INTERVAL=5 ;; esac
    [ "$INTERVAL" -lt 2 ] && INTERVAL=2
}

save_conf() {
    umask 022
    {
        echo "MODE=$MODE"
        echo "AUTO_RULE=$AUTO_RULE"
        echo "BATT_LIMIT=$BATT_LIMIT"
        echo "CPU_LIMIT=$CPU_LIMIT"
        echo "HYSTERESIS=$HYSTERESIS"
        echo "INTERVAL=$INTERVAL"
    } > "$CONF.tmp" && mv "$CONF.tmp" "$CONF"
}

capture_baseline() {
    [ -s "$BASE" ] && return 0
    [ -d "$POLICY" ] || return 1
    umask 022
    {
        echo "BASE_GOV=$(cat "$POLICY/scaling_governor" 2>/dev/null)"
        echo "BASE_MIN=$(cat "$POLICY/scaling_min_freq" 2>/dev/null)"
        echo "BASE_MAX=$(cat "$POLICY/scaling_max_freq" 2>/dev/null)"
    } > "$BASE.tmp" && mv "$BASE.tmp" "$BASE"
}

write_if() {
    [ -w "$1" ] && echo "$2" > "$1" 2>/dev/null
}

apply_profile() {
    profile=$1
    hwmin=$(cat "$POLICY/cpuinfo_min_freq" 2>/dev/null)
    hwmax=$(cat "$POLICY/cpuinfo_max_freq" 2>/dev/null)
    [ -n "$hwmin" ] || hwmin=691200
    [ -n "$hwmax" ] || hwmax=2208000
    case "$profile" in
        default)
            [ -r "$BASE" ] && . "$BASE"
            [ -n "$BASE_MAX" ] && write_if "$POLICY/scaling_max_freq" "$BASE_MAX"
            [ -n "$BASE_MIN" ] && write_if "$POLICY/scaling_min_freq" "$BASE_MIN"
            [ -n "$BASE_GOV" ] && write_if "$POLICY/scaling_governor" "$BASE_GOV"
            ;;
        powersave)
            write_if "$POLICY/scaling_max_freq" "$hwmax"
            write_if "$POLICY/scaling_min_freq" "$hwmin"
            write_if "$POLICY/scaling_governor" powersave
            ;;
        standard)
            write_if "$POLICY/scaling_max_freq" "$hwmax"
            write_if "$POLICY/scaling_min_freq" "$hwmin"
            write_if "$POLICY/scaling_governor" schedutil
            ;;
        performance)
            write_if "$POLICY/scaling_max_freq" "$hwmax"
            write_if "$POLICY/scaling_min_freq" "$hwmin"
            write_if "$POLICY/scaling_governor" performance
            write_if "$POLICY/scaling_min_freq" "$hwmax"
            ;;
    esac
    ACTIVE=$profile
}

read_batt_c() {
    v=$(cat /sys/class/power_supply/battery/temp 2>/dev/null)
    case "$v" in ''|*[!0-9-]*) v=$(cat /sys/class/thermal/thermal_zone39/temp 2>/dev/null); echo $((v / 1000));; *) echo $((v / 10));; esac
}

read_cpu_c() {
    max=0
    # 缓存已发现的 cpuss 温度区域路径，避免每次遍历全部 thermal_zone（多次 cat）。
    if [ -n "$CPUSS_ZONES" ]; then
        for z in $CPUSS_ZONES; do
            v=$(cat "$z/temp" 2>/dev/null)
            [ "$v" -gt "$max" ] 2>/dev/null && max=$v
        done
    else
        CPUSS_ZONES=
        for z in /sys/class/thermal/thermal_zone*; do
            t=$(cat "$z/type" 2>/dev/null)
            case "$t" in
                cpuss-*) CPUSS_ZONES="$CPUSS_ZONES $z"; v=$(cat "$z/temp" 2>/dev/null); [ "$v" -gt "$max" ] 2>/dev/null && max=$v ;;
            esac
        done
        CPUSS_ZONES=${CPUSS_ZONES# }
    fi
    echo $((max / 1000))
}

is_cool() {
    b=$1 c=$2 margin=$3
    bl=$((BATT_LIMIT - margin))
    cl=$((CPU_LIMIT - margin))
    case "$AUTO_RULE" in
        battery) [ "$b" -lt "$bl" ] ;;
        cpu) [ "$c" -lt "$cl" ] ;;
        both) [ "$b" -lt "$bl" ] && [ "$c" -lt "$cl" ] ;;
    esac
}

is_hot() {
    b=$1 c=$2
    case "$AUTO_RULE" in
        battery) [ "$b" -ge "$BATT_LIMIT" ] ;;
        cpu) [ "$c" -ge "$CPU_LIMIT" ] ;;
        both) [ "$b" -ge "$BATT_LIMIT" ] || [ "$c" -ge "$CPU_LIMIT" ] ;;
    esac
}

write_state() {
    batt=$1 cpu=$2
    gov=$(cat "$POLICY/scaling_governor" 2>/dev/null)
    cur=$(cat "$POLICY/scaling_cur_freq" 2>/dev/null)
    min=$(cat "$POLICY/scaling_min_freq" 2>/dev/null)
    max=$(cat "$POLICY/scaling_max_freq" 2>/dev/null)
    {
        echo "configured=$MODE"
        echo "active=$ACTIVE"
        echo "rule=$AUTO_RULE"
        echo "battery_c=$batt"
        echo "cpu_c=$cpu"
        echo "battery_limit=$BATT_LIMIT"
        echo "cpu_limit=$CPU_LIMIT"
        echo "hysteresis=$HYSTERESIS"
        echo "governor=$gov"
        echo "current_khz=$cur"
        echo "min_khz=$min"
        echo "max_khz=$max"
    } > "$STATE.tmp" && mv "$STATE.tmp" "$STATE"
}

tick() {
    load_conf
    batt=$(read_batt_c)
    cpu=$(read_cpu_c)
    [ -n "$ACTIVE" ] || ACTIVE=standard
    if [ "$MODE" != auto ]; then
        [ "$ACTIVE" = "$MODE" ] || apply_profile "$MODE"
    else
        case "$ACTIVE" in
            performance) is_hot "$batt" "$cpu" && apply_profile standard ;;
            *) is_cool "$batt" "$cpu" "$HYSTERESIS" && apply_profile performance || apply_profile standard ;;
        esac
    fi
    write_state "$batt" "$cpu"
}

is_scheduler_pid() {
    p=$1
    case "$p" in ''|*[!0-9]*) return 1 ;; esac
    [ -r "/proc/$p/cmdline" ] || return 1
    # 单点确认：读 cmdline 判断是否为本调度脚本（守护进程由 "$0 daemon" 启动）。
    # 用 cat 读取后以 case 做字符串包含判断（保持 BusyBox 兼容，单次 cat，无 grep fork）。
    cmd=$(cat "/proc/$p/cmdline" 2>/dev/null)
    case "$cmd" in
        *"$DIR/cpu-scheduler.sh"*) return 0 ;;
        *) return 1 ;;
    esac
}

scheduler_pids() {
    for proc in /proc/[0-9]*; do
        [ -r "$proc/cmdline" ] || continue
        pid=${proc##*/}
        cmd=$(tr '\000' ' ' < "$proc/cmdline" 2>/dev/null)
        if echo "$cmd" | grep -Eq "(^| )$DIR/cpu-scheduler[.]sh (start|daemon)( |$)"; then
            echo "$pid"
        fi
    done
}

process_count() {
    scheduler_pids | wc -l | tr -d ' '
}

dedupe_daemons() {
    keep=$(cat "$PIDFILE" 2>/dev/null)
    is_scheduler_pid "$keep" || keep=
    for pid in $(scheduler_pids); do
        if [ -z "$keep" ]; then
            keep=$pid
            echo "$keep" > "$PIDFILE"
        elif [ "$pid" != "$keep" ]; then
            kill "$pid" 2>/dev/null
        fi
    done
    [ -n "$keep" ] && mkdir "$LOCKDIR" 2>/dev/null
}

cleanup_daemon() {
    owner=$(cat "$PIDFILE" 2>/dev/null)
    if [ "$owner" = "$$" ]; then
        rm -f "$PIDFILE" "$STATE"
        rmdir "$LOCKDIR" 2>/dev/null
    fi
}

daemon() {
    if ! mkdir "$LOCKDIR" 2>/dev/null; then
        old=$(cat "$PIDFILE" 2>/dev/null)
        is_scheduler_pid "$old" && exit 0
        rm -rf "$LOCKDIR"
        mkdir "$LOCKDIR" 2>/dev/null || exit 1
    fi
    old=$(cat "$PIDFILE" 2>/dev/null)
    if is_scheduler_pid "$old"; then
        rmdir "$LOCKDIR" 2>/dev/null
        exit 0
    fi
    echo $$ > "$PIDFILE"
    trap 'cleanup_daemon; exit 0' INT TERM EXIT
    capture_baseline
    ACTIVE=
    while :; do tick; sleep "$INTERVAL"; done
}

stop_daemon() {
    pids=$(scheduler_pids)
    for old in $pids; do
        kill "$old" 2>/dev/null
    done
    # A terminated shell may remain visible briefly. Wait before removing the
    # lock and starting its replacement so rapid mode changes cannot overlap.
    tries=0
    while [ -n "$(scheduler_pids)" ] && [ "$tries" -lt 20 ]; do
        sleep 0.1
        tries=$((tries + 1))
    done
    for old in $(scheduler_pids); do
        kill -9 "$old" 2>/dev/null
    done
    rm -f "$PIDFILE" "$STATE"
    rm -rf "$LOCKDIR"
}

acquire_action_lock() {
    tries=0
    while ! mkdir "$ACTIONLOCK" 2>/dev/null; do
        owner=$(cat "$ACTIONLOCK/pid" 2>/dev/null)
        case "$owner" in ''|*[!0-9]*) rm -rf "$ACTIONLOCK"; continue ;; esac
        kill -0 "$owner" 2>/dev/null || { rm -rf "$ACTIONLOCK"; continue; }
        tries=$((tries + 1))
        [ "$tries" -ge 100 ] && return 1
        sleep 0.1
    done
    echo $$ > "$ACTIONLOCK/pid"
}

release_action_lock() {
    owner=$(cat "$ACTIONLOCK/pid" 2>/dev/null)
    [ "$owner" = "$$" ] && rm -rf "$ACTIONLOCK"
}

mkdir -p "$DIR"
load_conf

case "$1" in
    status)
        # 高频只读命令：跳过 capture_baseline（不写 baseline，避免无谓 sysfs 读/文件写）。
        # load_conf 已执行；status 走 PIDFILE 单点确认 + 读 STATE 快速路径。
        # 热路径优化：只做 PIDFILE 单点确认，不遍历 /proc（避免数百次 fork 卡渲染）。
        # 守护进程 PID 由 PIDFILE 记录，正常只需确认这一个 pid 存活且 cmdline 匹配。
        old=$(cat "$PIDFILE" 2>/dev/null)
        if is_scheduler_pid "$old"; then
            count=1
        else
            # PIDFILE 失联（如设备重启 PID 变化）：才做一次全量扫描找回/去重。
            count=$(process_count)
            if [ "$count" -gt 1 ] 2>/dev/null || { [ "$count" -gt 0 ] 2>/dev/null && ! is_scheduler_pid "$old"; }; then
                dedupe_daemons
                sleep 1
                count=$(process_count)
            fi
        fi
        [ -r "$STATE" ] && cat "$STATE" || { ACTIVE=unknown; tick; cat "$STATE"; }
        old=$(cat "$PIDFILE" 2>/dev/null)
        if is_scheduler_pid "$old"; then echo "daemon=running"; else echo "daemon=stopped"; fi
        echo "process_count=$count"
        ;;
    daemon|start) capture_baseline; daemon ;;
    stop) stop_daemon ;;
    restart) capture_baseline; stop_daemon; sleep 1; "$0" daemon >>"$LOG" 2>&1 & ;;
    set)
        case "$2" in default|powersave|standard|performance|auto) MODE=$2;; *) echo "bad mode"; exit 2;; esac
        acquire_action_lock || { echo "busy"; exit 3; }
        save_conf
        stop_daemon
        sleep 1
        "$0" daemon >>"$LOG" 2>&1 &
        release_action_lock
        ;;
    configure)
        MODE=auto
        AUTO_RULE=$2; BATT_LIMIT=$3; CPU_LIMIT=$4; HYSTERESIS=${5:-3}
        case "$AUTO_RULE" in battery|cpu|both) ;; *) echo "bad rule"; exit 2;; esac
        acquire_action_lock || { echo "busy"; exit 3; }
        save_conf
        stop_daemon
        sleep 1
        "$0" daemon >>"$LOG" 2>&1 &
        release_action_lock
        ;;
    once) ACTIVE=; tick ;;
    restore) capture_baseline; stop_daemon; apply_profile default; MODE=default; save_conf; write_state "$(read_batt_c)" "$(read_cpu_c)" ;;
    *) echo "usage: $0 {start|stop|restart|set MODE|configure RULE BATT CPU [HYST]|status|restore}"; exit 2 ;;
esac
