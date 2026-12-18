#!/bin/sh
# 扫描附近 Wi-Fi 并输出 JSON（格式由 u60-repeater-net --scan-json 决定）。
#
# ── v0.3.8.39 回归修复 · 屏幕一切页就落定 4G / 5G 热点自己没了 ──────────────
# 现象：装完后用着好好的（2.4G/5G 都能连），屏幕一进 WiFi 页或中继页，两个热点
#       就消失，只剩 4G 上网；有时连 2.4G 也起不来。
# 根因：本脚本原来是「先把中继打开，再扫描」——
#           if [ ! -f "$R/enabled" ]; then
#               sh "$R/backend.sh" enable >/dev/null 2>&1 || true
#           fi
#       enable 内部会 hostapd disable → 把 AP 网卡（wlan0/wlan2）切成 managed
#       （客户端模式）交给 wpa_supplicant。也就是说：**用户什么都没点，只是翻到
#       WiFi 页看了一眼，屏幕程序调本脚本扫描，就把自家热点拆了。**
#       scan() 里再配合 prepare() 接管接口，整条链路都在剥夺 AP 角色；
#       一旦中间被打断（restore 没跑完、/tmp 标记丢了、重启），网卡就永久留在
#       managed，开机也回不来 → 「WiFi 启动不起来」「切屏幕后落定 4G」。
# 修法：
#   ① 扫描**永远不再**自动 enable。中继开关只能由用户显式动作打开。
#   ② 开关没开（无 $R/enabled）时走纯只读扫描：直接对现有 AP 网卡触发扫描，
#      不动它的 type、不 disable hostapd。扫不出来才临时建一个 managed 接口，
#      扫完立刻删掉。
#   ③ 开关真开着时才沿用 backend.sh scan（接口接管是用户授权的行为）。
#   ④ 任何分支都不留 changed/enabled 之类运行时标记，不留副作用。
R=/data/plugins/u60-wifi-repeater
RUN=/tmp/u60-wifi-repeater
mkdir -p "$RUN" 2>/dev/null || true
# PATH 兜底：不同调用方（屏幕程序 system()、面板 shell）继承的 PATH 不同，
# 这里把设备上 iw/ip/awk 可能所在的目录都补上，已存在的不改优先级。
PATH="/usr/sbin:/usr/bin:/sbin:/bin:/odm/bin:/system/bin:/vendor/bin:/system/xbin:$PATH"; export PATH

band=$(cat "$R/band" 2>/dev/null || echo 5)
case "$band" in 2|5) ;; *) band=5 ;; esac

# 找 iw（绝对路径候选表 + PATH 查找）
IW=""
for c in /usr/sbin/iw /sbin/iw /odm/bin/iw /system/bin/iw /vendor/bin/iw /system/xbin/iw /bin/iw /usr/bin/iw; do
    if [ -x "$c" ]; then IW="$c"; break; fi
done
if [ -z "$IW" ]; then
    c=$(command -v iw 2>/dev/null || true)
    [ -n "$c" ] && [ -x "$c" ] && IW="$c"
fi

emit() {  # emit <rawfile>：把 iw scan dump 的原始输出转成 JSON
    exec "$R/u60-repeater-net" --scan-json < "$1"
}

# ── 路线 ①：中继开关真的开着，才走 backend.sh（接管接口属用户授权行为）────
if [ -f "$R/enabled" ] && [ -x "$R/backend.sh" ] \
   && command -v uci >/dev/null 2>&1 && command -v wpa_supplicant >/dev/null 2>&1; then
    if sh "$R/backend.sh" scan >/dev/null 2>&1; then
        if [ -s "$RUN/scan.raw" ]; then emit "$RUN/scan.raw"; fi
        exit $?
    fi
    # backend 扫失败就落到只读扫描，不要因此让界面停在「扫描失败」
fi

# ── 路线 ②：只读扫描（默认路径）。绝不 enable、绝不 prepare、绝不改 AP 的 type ──
[ -n "$IW" ] || { echo '{"error":"iw_missing"}'; exit 1; }

want_if=wlan0
[ "$band" = 5 ] && want_if=wlan2
# 该频段网卡不存在时退到另一块
if ! "$IW" dev "$want_if" info >/dev/null 2>&1; then
    if [ "$band" = 5 ]; then want_if=wlan0; else want_if=wlan2; fi
fi
if ! "$IW" dev "$want_if" info >/dev/null 2>&1; then
    want_if=$(ls /sys/class/net 2>/dev/null | grep -m1 '^wlan')
fi
[ -n "$want_if" ] || { echo '{"error":"scan_failed"}'; exit 1; }

scan_on() {  # scan_on <iface>：在指定接口上触发并 dump，成功返回 0
    _if="$1"
    rm -f "$RUN/scan.new" "$RUN/scan.error"
    "$IW" dev "$_if" scan trigger >"$RUN/scan.error" 2>&1 || true
    # 触发后驱动可能报 busy，多等几轮再 dump
    _n=0
    while [ "$_n" -lt 6 ]; do
        sleep 2
        if "$IW" dev "$_if" scan dump >"$RUN/scan.new" 2>>"$RUN/scan.error"; then
            if [ -s "$RUN/scan.new" ]; then return 0; fi
        fi
        _n=$((_n + 1))
    done
    return 1
}

if scan_on "$want_if" && [ -s "$RUN/scan.new" ]; then
    mv "$RUN/scan.new" "$RUN/scan.raw"
    emit "$RUN/scan.raw"
    exit $?
fi

# AP 接口上扫不出来：临时建一个 managed 接口扫，扫完删掉，AP 网卡完全不动。
tmp_if="u60sta0"
"$IW" dev "$want_if" interface add "$tmp_if" type managed 2>/dev/null \
    && ip link set "$tmp_if" up 2>/dev/null
if "$IW" dev "$tmp_if" info >/dev/null 2>&1; then
    if scan_on "$tmp_if" && [ -s "$RUN/scan.new" ]; then
        mv "$RUN/scan.new" "$RUN/scan.raw"
        "$IW" dev "$tmp_if" del >/dev/null 2>&1 || true
        emit "$RUN/scan.raw"
        exit $?
    fi
    "$IW" dev "$tmp_if" del >/dev/null 2>&1 || true
fi

# 两种都失败才报错，让上层显示「扫描失败」，不伪造结果
rm -f "$RUN/scan.new"
echo '{"error":"scan_failed"}'
exit 1