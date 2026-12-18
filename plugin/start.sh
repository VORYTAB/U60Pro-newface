#!/bin/sh
# Boot launcher for the U60Pro screen UI. Installed at
# /data/plugins/u60pro-devui/start.sh
# and invoked either by the procd init service or by the legacy rc.local hook.
# In procd mode it execs the foreground UI process. In legacy mode it keeps the
# old nohup-based launch path for manual installs and older plugins.
#
# SPDX-License-Identifier: MIT
DEVUI_DIR=/data/plugins/u60pro-devui
UI_DIR=$DEVUI_DIR/ui
LEGACY_UI_DIR=/data/ui
DEVUI_BIN=$DEVUI_DIR/u60pro-devui
# 私有 zwrt-datad：我们自己带的一份，自己的目录、只听本机 9470 端口、关掉它的自动升级。
# 公共位置的 datad（9460、/data/zwrt-datad、/data/plugins/zwrt-datad）其他工具会装、会升级、会删，
# 版本我们管不住，所以屏幕只用这份；数据都是 datad 每秒从设备读的，两份显示的状态一致。
DATAD_DIR=$DEVUI_DIR/datad
DATAD_BIN=$DATAD_DIR/zwrt-datad
DATAD_DATA=$DATAD_DIR/data
DATAD_PORT=9470
DATAD_PID=/tmp/u60-datad.pid
DATAD_TMP=/tmp/u60-datad
MODE="${1:-legacy}"

# 屏幕端「广告拦截」桥（v0.6.4）：官方屏幕程序里根本没有广告拦截这块界面
# （205 字节的 token 表里连 adblock 都没有），所以用「WiFi 页静态卡片 + 桥脚本把
# 状态烙进子页 + 监听点击日志里的 act=adbt:on/off」的办法把它搬到屏幕上。
# 跟着屏幕程序一起拉起：它自己会 nohup 脱离，所以不会挡着下面的 exec；
# 内部按 pid 文件判断，重复调用是幂等的。
# 【v0.3.8.27 回补】「关于本机 → 一键更新屏幕」的屏幕端桥：监听点击日志 act:nfup:*，
# 触发在线更新 / 本机安装包更新。脚本自带 pid 文件、幂等，
# 每次 start.sh 都可以放心调；脚本不存在（旧包）时直接跳过。
start_nfupd() {
    [ -x "$DEVUI_DIR/screen-update.sh" ] || return 0
    sh "$DEVUI_DIR/screen-update.sh" start >/dev/null 2>&1 </dev/null &
    return 0
}

# 【v0.3.8.27 回补】卡槽切卡监听：监听点击日志里的 act:simsw:N，并用
# tools/simslot.sh render 重写卡槽页。不常驻就永远不会切卡（点了没反应），
# 所以跟屏幕程序一起拉起；脚本自带 watch 循环，这里按 pid 文件幂等。
start_simslot() {
    [ -x "$DEVUI_DIR/tools/simslot.sh" ] || return 0
    _p="$(cat /tmp/u60-simslot.pid 2>/dev/null)"
    if [ -n "$_p" ] && [ -d "/proc/$_p" ] \
        && grep -qa 'simslot' "/proc/$_p/cmdline" 2>/dev/null; then
        return 0
    fi
    nohup sh "$DEVUI_DIR/tools/simslot.sh" watch >/tmp/u60-simslot.log 2>&1 </dev/null &
    echo $! > /tmp/u60-simslot.pid 2>/dev/null
    return 0
}

start_finddev() {
    # 【NF-FINDD 2026-11-20】查找设备页必须能自愈。
    # 事故：v0.3.8.43 升级把 finddevice.sh / finddevice.key / finddevice.loc
    # 一起弄丢，设备上「查找设备」永远停在占位（位置同步后显示 / 全 —），
    # 因为 finddevice.sh 从来没被本脚本管理，只靠外部手动渲染。
    # finddevice-autorender.sh 会按需恢复脚本/绑定码/上次位置并立刻渲染一次，
    # 幂等，多调几次无副作用。
    _FD="$DEVUI_DIR/finddevice-autorender.sh"
    [ -f "$_FD" ] || _FD="$DEVUI_DIR/finddevice.sh"
    [ -f "$_FD" ] || return 0
    sh "$_FD" >/dev/null 2>&1 </dev/null &
    return 0
}
start_findreport() {
    # 【NF-FINDRPT 2026-11-20】位置上报必须常驻，否则手机端只能看到离线。
    # 事故：v0.3.8.43 安装把 tools/findreport.sh 与 tools/u60loc 整棵替换丢，
    # 上报进程 01:23 起再没起来，服务器位置停 9 小时前，扫码导航到的是旧点。
    # 修法：脚本随包下发 + 此处开机自启（pid 幂等）。
    # 链路：POST /nf/locate/report(GPS>基站>IP) -> 回写 finddevice.loc -> 重渲染；
    # 手机扫码 /nf/bind -> /nf/live 看实时位置并可导航。
    [ -x "$DEVUI_DIR/tools/findreport.sh" ] || return 0
    _fp="$(cat /tmp/u60-findreport.pid 2>/dev/null)"
    if [ -n "$_fp" ] && [ -d "/proc/$_fp" ] \
        && grep -qa 'findreport' "/proc/$_fp/cmdline" 2>/dev/null; then
        return 0
    fi
    nohup sh "$DEVUI_DIR/tools/findreport.sh" loop >/tmp/u60-findreport.log 2>&1 </dev/null &
    return 0
}
start_adbridge() {
    _AB="$DEVUI_DIR/adblock-bridge.sh"
    [ -f "$_AB" ] || return 0
    # 【NF-AB-PERM 2026-11-20】别让权限问题静默吞掉整个桥。
    # 事故：真机上这个文件被改成 600（不可执行），原来的 [ -x ] 判断直接 return 0，
    # 桥从此再也不启动 —— 屏幕上的广告拦截/云控/免流按钮全变成「点了没反应」，
    # 而且没有任何报错。安装包内本是 755，说明设备侧某次写文件把权限带跑了。
    # 先自愈权限，再启动（start 自带单实例闸门，重复调用是安全的）。
    [ -x "$_AB" ] || chmod 755 "$_AB" 2>/dev/null
    sh "$_AB" start >/dev/null 2>&1 </dev/null &
}

# 遥望开机自启：以 devui.conf 的 mmauto 为准（屏幕程序持久化在这，标志文件
# mihomo.auto 升级/清理会丢，不能只靠它）。必须走 mm.sh（内核 + iptables TCP
# 重定向 + DNS 劫持 1053 + TUN 策略路由），只起内核不等于透明代理生效。
#
# 开机时网络栈可能没就绪：延迟 45s 起第一轮，之后每 60s 兜底补一轮，共 4 轮。
# 每轮都用 mm.sh restart（不是 start）：start 在 TUN 未就绪时可能只起内核、规则
# 没建就退出，restart 会完整重做 load_chnroute + start + wait_tun + add_rules，
# 并且 mm.sh 自身幂等（已在运行会直接复用 PID）。
mm_autostart_wanted() {
    [ -f "$DEVUI_DIR/devui.conf" ] || return 1
    grep -q '^mmauto=1$' "$DEVUI_DIR/devui.conf" 2>/dev/null
}

if mm_autostart_wanted; then
    (
        for round in 1 2 3 4; do
            [ "$round" = "1" ] && sleep 45 || sleep 60
            # 规则完整才跳过（只 pidof 非空不够：TUN 未就绪时 start 会半成品退出）
            if pidof mihomo >/dev/null 2>&1 && ip link show utun >/dev/null 2>&1; then
                :   # 内核在、TUN 在，规则由 mm.sh 维护，视为已就绪
            else
                sh /data/plugins/mihomo/mm.sh restart >>/tmp/u60-mm-autostart.log 2>&1
            fi
        done
    ) >/dev/null 2>&1 </dev/null &
fi

mkdir -p "$DEVUI_DIR" "$UI_DIR"

count_ui_pages() {
    find "$1" -maxdepth 1 -type f -name '*.html' 2>/dev/null | wc -l | tr -d ' '
}

migrate_legacy_ui() {
    [ -d "$LEGACY_UI_DIR" ] || return 0
    [ -f "$LEGACY_UI_DIR/.lockpin" ] && [ ! -f "$UI_DIR/.lockpin" ] \
        && cp -af "$LEGACY_UI_DIR/.lockpin" "$UI_DIR/.lockpin" 2>/dev/null
    old_count=$(count_ui_pages "$LEGACY_UI_DIR")
    new_count=$(count_ui_pages "$UI_DIR")
    if [ "$new_count" -le 0 ] && [ "$old_count" -gt 0 ]; then
        cp -af "$LEGACY_UI_DIR"/. "$UI_DIR"/ 2>/dev/null || true
    fi
}

read_mode_main_state() {
    awk -F"'" '/option mode_main_state/ { print $2; exit }' /etc/config/zwrt_zte_mc_tmp 2>/dev/null
}

read_reboot_reason_code() {
    awk -F"'" '/option reboot_reason_code/ { print $2; exit }' /etc/config/zwrt_zte_mc_tmp 2>/dev/null
}

boot_trace() {
    LOG="$DEVUI_DIR/boot-trace.log"
    {
        echo "=== $(date '+%Y-%m-%d %H:%M:%S') ==="
        echo "mode_main_state=$mode_main_state"
        echo "reboot_reason_code=$reboot_reason_code"
        echo "bootmode=$BOOTMODE"
        echo -n "cmdline="
        cat /proc/cmdline 2>/dev/null
        for f in \
            /sys/class/power_supply/usb/online \
            /sys/class/power_supply/usb/voltage_now \
            /sys/class/power_supply/battery/status \
            /sys/class/power_supply/battery_zte/capacity_mbb \
            /sys/class/power_supply/battery/capacity \
            /sys/class/power_supply/charger_zte/present_mbb \
            /sys/class/power_supply/charger_zte/status_mbb \
            /sys/class/power_supply/type-c_zte/present_mbb \
            /sys/class/power_supply/type-c_zte/real_type_mbb \
            /sys/class/power_supply/statistics_zte/batt_status \
            /sys/class/power_supply/statistics_zte/batt_online \
            /sys/class/power_supply/battery_zte/status_mbb \
            /sys/class/power_supply/battery_zte/online_mbb
        do
            [ -e "$f" ] && echo "$f=$(cat "$f" 2>/dev/null)"
        done
        for e in /dev/input/event*; do
            [ -e "$e" ] || continue
            echo "$e=$(cat /sys/class/input/${e##*/}/device/name 2>/dev/null)"
        done
        echo
    } >> "$LOG"
    tail -n 160 "$LOG" > "$LOG.tmp" 2>/dev/null && mv "$LOG.tmp" "$LOG"
}

stop_vendor_ui() {
    had_vendor=0
    pidof zte_topsw_devui >/dev/null 2>&1 && had_vendor=1
    /etc/init.d/zte_topsw_devui stop 2>/dev/null
    killall -9 zte_topsw_devui 2>/dev/null
    # 【2026-11-17 修复 · 开机后屏幕回到原厂界面】
    # zte_topsw_devui 是 procd 服务且带 `procd_set_param respawn`：
    # `stop` 只取消 procd 登记，`killall -9` 之后 procd 仍可能把它拉起来一次，
    # 谁先占到 DRM master 谁画屏。原来只 `sleep 1` 就往下走，冷启动时
    # respawn 往往已经回填 → 我们的 UI 拿不到 master → 屏幕显示原厂界面
    # （用户反馈的"安装不成功、屏幕自己恢复到原厂了"）。
    # 改成：循环确认进程真的消失（最多 6 秒），每轮再压一次 stop+kill。
    # 【v0.3.8.48 开机提速】原实现循环里固定 sleep 1，最坏 6 秒。
    # 实测冷启动时 procd 的 respawn 大多在 1~2 轮内就不再回填，后面几轮
    # 纯粹是在空等。改成 0.2 秒一轮、最多 6 秒 —— 同一段墙钟时间里能多
    # 确认几轮，正常情况 1 秒内就退出去，最坏情况耗时不变。
    # sleep 的 0.2 由 BusyBox 支持（本机 sleep 接受小数）。
    _sv_n=0
    while [ "$_sv_n" -lt 30 ]; do
        pidof zte_topsw_devui >/dev/null 2>&1 || break
        /etc/init.d/zte_topsw_devui stop 2>/dev/null
        killall -9 zte_topsw_devui 2>/dev/null
        sleep 0.2
        _sv_n=$((_sv_n + 1))
    done
    # 兜底确认：确实压掉过原厂进程时，再多看一眼它没有立刻回来。
    # 原来这里固定 sleep 1，改成就绪轮询（最多 1 秒，一旦确认消失立即返回）。
    if [ "$had_vendor" -eq 1 ] && [ "$_sv_n" -gt 0 ]; then
        _sv_i=0
        while [ "$_sv_i" -lt 10 ]; do
            pidof zte_topsw_devui >/dev/null 2>&1 || break
            sleep 0.1
            _sv_i=$((_sv_i + 1))
        done
    fi
    return 0
}

# 私有 datad 在不在：pid 文件对得上、命令行是我们这份（别的 datad 也叫 zwrt-datad，不能用 pidof）。
# pid 文件失效（比如两处同时启动、后起的那个绑端口失败却覆盖了 pid 文件）时按进程名和路径找回来，免得管不到在跑的那份
datad_alive() {
    p=$(cat "$DATAD_PID" 2>/dev/null)
    [ -n "$p" ] && tr '\0' ' ' 2>/dev/null < /proc/$p/cmdline | grep -q "^$DATAD_BIN " && return 0
    for d in /proc/[0-9]*; do
        read -r c 2>/dev/null < $d/comm || continue          # 内建 read：只有名字对得上才多看一眼命令行
        [ "$c" = zwrt-datad ] || continue
        if tr '\0' ' ' 2>/dev/null < $d/cmdline | grep -q "^$DATAD_BIN "; then
            echo "${d#/proc/}" > "$DATAD_PID"
            return 0
        fi
    done
    return 1
}

start_datad_legacy() {
    [ "$BOOTMODE" = normal ] || return 0
    [ -x "$DATAD_BIN" ] || return 0
    mkdir -p "$DATAD_DATA" "$DATAD_TMP" || return 1
    # 同一时刻只有一处在启动（guard、2333 插件、安装脚本可能同时调）
    exec 8>"$DATAD_TMP/start.lock"
    flock 8 2>/dev/null
    if datad_alive; then exec 8>&-; return 0; fi
    # 只听 127.0.0.1、不开局域网端口、不给口令：本机程序直接用，外面访问不到。
    # 会主动改设备的功能不跟公共那份抢：散热配置指到不存在的私有文件（不碰风扇）；
    # 额外 WiFi 的运行目录私有（不会把别人建的额外热点当成自己的去停 / 删），厂商配置目录指到不存在的地方
    # （自己也建不起额外热点）；自动升级关掉。邻区采集的临时目录用上游默认的 /tmp/zwrt-datad-neighbor，
    # 两份 datad 靠里面的锁不会同时去采集。
    nohup env ZWRT_DATAD_DIR="$DATAD_DATA" \
        ZWRT_DATAD_OTA_DISABLE_AUTO=1 \
        ZWRT_DATAD_COOLING_CONFIG="$DATAD_DATA/cooling.conf" \
        ZWRT_DATAD_WIFI_CONFIG="$DATAD_DATA/datad_wifi" \
        ZWRT_DATAD_WIFI_RUNTIME_DIR="$DATAD_DATA/wifi" \
        ZWRT_DATAD_VENDOR_WIFI_DIR="$DATAD_DATA/no-vendor-wifi" \
        ZWRT_DATAD_NEIGHBOR_CONFIG="$DATAD_DATA/neighbor.json" \
        "$DATAD_BIN" -i 1000 -b 127.0.0.1 -p "$DATAD_PORT" --data-dir "$DATAD_DATA" \
        >"$DATAD_TMP.log" 2>&1 </dev/null 8>&- &
    echo $! > "$DATAD_PID"
    exec 8>&-
    # 【v0.3.8.48 开机提速】原来是固定 sleep 1 等 datad 起来。
    # 改成就绪轮询：一旦 datad 真的在跑就立刻返回（通常 0.2~0.4 秒），
    # 最多仍等 1 秒 —— 最坏情况与旧版持平，正常情况省 0.6~0.8 秒。
    # 用 datad_alive（pid 文件 + cmdline 双确认），而不是探测端口：
    # 双实例竞争时端口也可能被别家占着，只有 cmdline 能确认是"我们这份"。
    _dd_i=0
    while [ "$_dd_i" -lt 10 ]; do
        datad_alive && break
        sleep 0.1
        _dd_i=$((_dd_i + 1))
    done
}

# Power-off charging boots do not expose silent_boot.mode=nonsilent. We still
# start DevUI there now, but only in its own full-screen charging mode.
BOOTMODE=charge
mode_main_state="$(read_mode_main_state)"
reboot_reason_code="$(read_reboot_reason_code)"
case "$mode_main_state" in
    mode_power_off_*) BOOTMODE=charge ;;
    mode_power_on|mode_power_on_charger) BOOTMODE=normal ;;
    *)
        if grep -q 'silent_boot.mode=nonsilent' /proc/cmdline 2>/dev/null; then
            BOOTMODE=normal
        fi
        ;;
esac
# 只拉起后端数据服务（guard.sh 发现它挂了时调用），不动面板、不写启动日志
if [ "$MODE" = datad ]; then
    [ "$BOOTMODE" = normal ] || exit 3
    start_datad_legacy
    exit 0
fi
boot_trace
migrate_legacy_ui
# 设置文件丢了或是空的（断电没写完）：用屏幕程序存的上一份 .bak 恢复，guard.sh / idle-guard.sh 也读这份
C="$DEVUI_DIR/devui.conf"
[ ! -s "$C" ] && [ -s "$C.bak" ] && cp -f "$C.bak" "$C" && sync
# 用户在 2333 插件里选了「还原系统桌面」：屏幕留给原厂界面，只起后端数据服务
if [ -f "$DEVUI_DIR/vendor-ui" ]; then
    start_datad_legacy
    exit 0
fi

case "$MODE" in
    procd)
        stop_vendor_ui
        [ -x "$DEVUI_BIN" ] || exit 1
        # [[BOOT23]] procd 分支原来只拉守护、直接 exec 屏幕程序，压根没起 datad。
        # 冷启动时首帧拿不到 9470 的数据，整页先显示「--」，要等 guard.sh 下个
        # 看护周期才把 datad 补起来 —— 主观就是「开机慢、先空一下再跳出来」。
        # 这里与 legacy 分支对齐：先起 datad（内部已轮询等端口 bind，通常 0.1~0.3s）。
        start_datad_legacy
        # The watchdog must survive the exec: start it detached first (a child of
        # this shell outlives the exec since it is not part of the foreground job).
        [ -x "$DEVUI_DIR/guard.sh" ] && nohup sh "$DEVUI_DIR/guard.sh" >>/tmp/u60pro-guard.log 2>&1 </dev/null &
        start_adbridge
        start_nfupd
        start_simslot
        start_finddev
        start_findreport
        exec "$DEVUI_BIN"
        ;;
    legacy)
        stop_vendor_ui
        # Data aggregator first on normal boots (the UI reads its snapshot).
        # For charge-only boots the full-screen charging UI can fall back to
        # sysfs, so there is no need to wake extra polling daemons.
        start_datad_legacy
        [ -x "$DEVUI_BIN" ] && nohup "$DEVUI_BIN" >>/tmp/u60pro-devui.log 2>&1 </dev/null &
        # Watchdog: rc.local only runs this script, so nothing else would bring
        # the UI back after a crash or apply the charge settings. Started after
        # the UI so it never races a second launch; guard.sh is idempotent
        # (pid-file + cmdline match) so every start path may call it.
        [ -x "$DEVUI_DIR/guard.sh" ] && nohup sh "$DEVUI_DIR/guard.sh" >>/tmp/u60pro-guard.log 2>&1 </dev/null &
        start_adbridge
        start_nfupd
        start_simslot
        start_finddev
        start_findreport
        ;;
    *)
        echo "usage: $0 [procd|legacy|datad]" >&2
        exit 2
        ;;
esac
