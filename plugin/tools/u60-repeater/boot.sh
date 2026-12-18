#!/bin/sh
# Reconnect the last verified upstream after the stock AP is ready.
set -eu
ROOT=/data/plugins/u60-wifi-repeater
RUN=/tmp/u60-wifi-repeater
umask 077
mkdir -p "$RUN"
mkdir -p "$ROOT/profiles"
chmod 700 "$ROOT/profiles"
# Migrate the previous single saved network without exposing its WPA key.
if [ -f "$ROOT/last-wifi.conf" ]; then
  old_ssid=$(sed -n '1p' "$ROOT/last-wifi.conf")
  old_freq=$(sed -n '4p' "$ROOT/last-wifi.conf")
  if printf '%s\n' "$old_ssid" | grep -qE '^([0-9a-f]{2}){1,32}$'; then
    case "$old_freq" in
      24[0-9][0-9]) cp -n "$ROOT/last-wifi.conf" "$ROOT/profiles/2-$old_ssid.conf";;
      5[0-9][0-9][0-9]) cp -n "$ROOT/last-wifi.conf" "$ROOT/profiles/5-$old_ssid.conf";;
    esac
  fi
fi
log_boot() { printf '%s %s\n' "$(date +%s)" "$1" >> "$RUN/boot.log"; }
# 【v0.3.8.38 事故修复 · 开机自愈 auto-connect / enabled】
# auto-connect 是"允许自动连接已保存的上游"的唯一标记，boot.sh 下面第一件事就是
# 检查它。一旦它丢了（旧版 backend.sh 连接失败会 rm 掉它、或别处误删），
# 开机就只会在 while 里空转，永远不碰 WiFi —— 屏幕上的网络自然只剩 4G。
# enabled 同理：backend.sh 里 prepare 失败时会 `rm -f $ROOT/enabled`，
# 只要还存着上游记录，就说明用户是想用 WiFi 上网的，这两个标记都无条件补回。
if [ -d "$ROOT/profiles" ]; then
  for _pf in "$ROOT"/profiles/*.conf; do
    if [ -f "$_pf" ]; then
      if [ ! -f "$ROOT/enabled" ]; then
        : > "$ROOT/enabled"; chmod 600 "$ROOT/enabled" 2>/dev/null
        log_boot enabled_repaired
      fi
      if [ ! -f "$ROOT/auto-connect" ]; then
        : > "$ROOT/auto-connect"; chmod 600 "$ROOT/auto-connect" 2>/dev/null
        log_boot auto_connect_repaired
      fi
      break
    fi
  done
fi
# 锁只归本进程；子进程必须关掉它，否则循环被杀时残留的 sleep 会一直占着锁，
# 新循环就再也起不来了（曾出现这种行为）。
# 【v0.3.8.39 新增 · 开机把被中继留在客户端模式的网卡收回 AP】
# 中继唯一会持久改动的系统状态，就是把某块 AP 网卡 `iw dev X set type managed`。
# 这个改动落在设备上而不是 /tmp 里，所以一旦上次没恢复干净（进程被杀、断电、
# restore 对错了网卡），开机会一直留在 managed：hostapd 起不来、热点消失、
# 只剩移动数据 —— 用户看到的就是「WiFi 开启不了 / 切屏幕后落定 4G」。
# 这里在开播自愈之前先做一次无条件兜底：任何 wlan 网卡如果还是 managed，
# 就把它改回 __ap 并重新拉起 hostapd 的 BSS。没有保存过上游 WiFi 时同样要修。
_wifi_reclaim_ap() {
  _fixed=0
  for _e in /sys/class/net/wlan*; do
    [ -e "$_e" ] || continue
    _w=${_e##*/}
    iw dev "$_w" info 2>/dev/null | grep -q 'type managed' || continue
    log_boot "ap_reclaim start $_w"
    ip link set "$_w" down 2>/dev/null || true
    iw dev "$_w" set type __ap 2>/dev/null || true
    ip -4 addr flush dev "$_w" 2>/dev/null || true
    ip link set "$_w" master br-lan 2>/dev/null || true
    ip link set "$_w" up 2>/dev/null || true
    hostapd_cli -p /data/vendor/wifi/hostapd -i "$_w" disable >/dev/null 2>&1 || true
    hostapd_cli -p /data/vendor/wifi/hostapd -i "$_w" enable  >/dev/null 2>&1 || true
    _n=0
    while [ "$_n" -lt 6 ]; do
      hostapd_cli -p /data/vendor/wifi/hostapd -i "$_w" status 2>/dev/null | grep -q '^state=ENABLED' && break
      hostapd_cli -p /data/vendor/wifi/hostapd -i "$_w" enable >/dev/null 2>&1 || true
      _n=$((_n + 1)); sleep 1
    done
    log_boot "ap_reclaim done $_w"
    _fixed=1
  done
  # 网卡已收回 AP，之前的运行时接管标记全部失效，清掉以免后续 restore 又按旧状态误判。
  [ "$_fixed" = 1 ] && rm -f "$RUN/changed" "$RUN/interface" 2>/dev/null
  return 0
}
_wifi_reclaim_ap
exec 4> "$RUN/boot.lock"
lock_try=0
until flock -n 4; do
  lock_try=$((lock_try+1))
  [ "$lock_try" -lt 24 ] || exit 0
  sleep 5 4>&-
done
# 【v0.3.8.39 优化 · 开机变快】原来这里是一句固定 `sleep 12 4>&-`：
# 不管原厂 AP 是 3 秒就绪还是 20 秒才就绪，都硬等满 12 秒才开始连上游。
# 用户体感就是「开机后要愣一会儿，WiFi 才自己连上」。
# 现在改成轮询真实就绪条件：hostapd 的 AP BSS 已 ENABLED 且 br-lan 有地址就立刻
# 往下走，最快约 3 秒；最多仍等 12 秒（与原来上限一致，不会更慢）。
# 这样开机到「中继自己连上上游」这条路平均能提前 6~9 秒。
_wait_ap_ready() {
  _w=0
  while [ "$_w" -lt 12 ]; do
    _apok=0
    # br-lan 必须已有 IPv4 地址（没有地址就接管网卡会导致整段LAN不通）
    if ip -4 addr show br-lan 2>/dev/null | grep -q 'inet '; then
      # 任意一块 wlan 的 hostapd BSS 已使能，就说明 AP 起来了
      for _e in /sys/class/net/wlan*; do
        [ -e "$_e" ] || continue
        _wn=${_e##*/}
        if hostapd_cli -p /data/vendor/wifi/hostapd -i "$_wn" status 2>/dev/null | grep -q '^state=ENABLED'; then
          _apok=1; break
        fi
      done
      # 没有 hostapd_cli 或读不到状态时，只要网卡是 AP 模式且已 up 也算就绪
      if [ "$_apok" = 0 ]; then
        for _e in /sys/class/net/wlan*; do
          [ -e "$_e" ] || continue
          _wn=${_e##*/}
          if iw dev "$_wn" info 2>/dev/null | grep -q 'type AP' \
             && ip link show "$_wn" 2>/dev/null | grep -q 'state UP\|UP '; then
            _apok=1; break
          fi
        done
      fi
    fi
    [ "$_apok" = 1 ] && { log_boot "ap_ready after ${_w}s"; return 0; }
    sleep 1 4>&-
    _w=$((_w + 1))
  done
  log_boot "ap_ready timeout, proceed after 12s"
  return 0
}
_wait_ap_ready
attempt=0
busy_cycles=0
while :; do
  # Stay resident after the first connection, and while no network is saved.
  # A manual disconnect removes auto-connect, so it never reconnects itself.
  if [ ! -f "$ROOT/auto-connect" ]; then sleep 10 4>&-; continue; fi
  state=$(sh "$ROOT/backend.sh" status 2>/dev/null || true)
  phase=$(printf '%s\n' "$state" | sed -n 's/.*"phase":"\([^"]*\)".*/\1/p')
  case "$phase" in
    online) attempt=0; busy_cycles=0; sleep 10 4>&-; continue;;
    switching|associating|dhcp|checking)
      busy_cycles=$((busy_cycles+1))
      if [ "$busy_cycles" -lt 15 ]; then sleep 10 4>&-; continue; fi
      log_boot stale_connection
      [ -f "$ROOT/auto-connect" ] || continue
      sh "$ROOT/backend.sh" retry-disconnect >/dev/null 2>&1 || true;;
    '') sleep 10 4>&-; continue;;
  esac
  busy_cycles=0
  log_boot "attempt=$attempt"
  best_signal=-999; best_band=; best_ssid=; best_psk=; best_bssid=; best_freq=
  loop_now=$(date +%s)
  # 只扫用户选定的频段：换频段属于用户操作，自动重连不自己换。
  # 该频段上没有可用网络时保持未连接，界面会提示可以切换到另一个频段。
  last_band=$(cat "$ROOT/band" 2>/dev/null || true)
  # 用户刚手动换过频段时（band-locked 里存着他选的频段），以他选的为准。
  if [ -f "$RUN/band-locked" ]; then last_band=$(sed -n '1p' "$RUN/band-locked" 2>/dev/null || true); fi
  case "$last_band" in 2) scan_bands=2;; *) scan_bands=5;; esac
  for scan_band in $scan_bands; do
    [ -f "$ROOT/auto-connect" ] || break
    band_has_profile=0
    # 已保存的网络两个频段共用：只要有任意记录，就两个频段都扫。
    for profile in "$ROOT"/profiles/*.conf; do [ ! -f "$profile" ] || band_has_profile=1; done
    [ "$band_has_profile" = 1 ] || continue
    other_band=2; [ "$scan_band" = 2 ] && other_band=5
    if sh "$ROOT/backend.sh" band-boot "$scan_band" >/dev/null 2>&1 && sh "$ROOT/backend.sh" scan >/dev/null 2>&1 && "$ROOT/u60-repeater-net" --scan-json > "$RUN/boot-scan.json"; then
    log_boot scan_ok
    i=0
    while [ "$i" -lt 96 ]; do
      found=$(jsonfilter -i "$RUN/boot-scan.json" -e "@.networks[$i].hex" 2>/dev/null || true)
      [ -n "$found" ] || break
      security=$(jsonfilter -i "$RUN/boot-scan.json" -e "@.networks[$i].security" 2>/dev/null || true)
      profile="$ROOT/profiles/$scan_band-$found.conf"
      [ -f "$profile" ] || profile="$ROOT/profiles/$other_band-$found.conf"
      # 近 30 分钟内被判定"连得上但上不了网"的网络先跳过；用户手动连接会清掉这些标记。
      if [ -f "$RUN/unusable-$scan_band-$found" ]; then
        marked=$(sed -n '1p' "$RUN/unusable-$scan_band-$found" 2>/dev/null || true)
        case "$marked" in
          ''|*[!0-9]*) ;;
          *) if [ $((loop_now - marked)) -lt 1800 ]; then i=$((i+1)); continue; fi;;
        esac
      fi
      if [ -f "$profile" ]; then
        psk=$(sed -n '2p' "$profile")
        signal=$(jsonfilter -i "$RUN/boot-scan.json" -e "@.networks[$i].signal" 2>/dev/null || true)
        case "$signal" in -[0-9]*|[0-9]*) ;; *) signal=-999;; esac
        if { [ "$psk" = OPEN ] && [ "$security" = OPEN ]; } || { printf '%s\n' "$psk" | grep -qE '^[0-9a-f]{64}$' && [ "$security" = WPA2 ]; }; then
          if [ "$signal" -gt "$best_signal" ]; then
            best_signal=$signal; best_band=$scan_band; best_ssid=$found; best_psk=$psk
            best_bssid=$(jsonfilter -i "$RUN/boot-scan.json" -e "@.networks[$i].bssid" 2>/dev/null || true)
            best_freq=$(jsonfilter -i "$RUN/boot-scan.json" -e "@.networks[$i].freq" 2>/dev/null || true)
          fi
        fi
      fi
      i=$((i+1))
    done
    else log_boot scan_failed
    fi
  done
  if [ -n "$best_band" ] && [ -f "$ROOT/auto-connect" ]; then
    if sh "$ROOT/backend.sh" band-boot "$best_band" >/dev/null 2>&1; then
      log_boot network_found
      [ -f "$ROOT/auto-connect" ] || continue
      printf '%s\n%s\n%s\n%s\n' "$best_ssid" "$best_psk" "$best_bssid" "$best_freq" > "$ROOT/request.conf"
      chmod 600 "$ROOT/request.conf"
      [ -f "$ROOT/auto-connect" ] || continue
      if sh "$ROOT/backend.sh" start-boot 4>&- >/dev/null 2>&1; then
        log_boot started
        tick=0; connected=0
        while [ "$tick" -lt 45 ]; do
          [ -f "$ROOT/auto-connect" ] || break
          phase=$(sh "$ROOT/backend.sh" status 2>/dev/null | sed -n 's/.*"phase":"\([^"]*\)".*/\1/p' || true)
          case "$phase" in
            online) log_boot online; connected=1; break;;
            fallback|wrong_password|association_failed|dhcp_failed|preflight_failed|restore_failed) break;;
          esac
          tick=$((tick+1)); sleep 2 4>&-
        done
        if [ "$connected" = 1 ]; then attempt=0; sleep 10 4>&-; continue; fi
      else log_boot start_failed
      fi
    fi
  else log_boot network_missing
  fi
  [ -f "$ROOT/auto-connect" ] || { sleep 10 4>&-; continue; }
  sh "$ROOT/backend.sh" retry-disconnect >/dev/null 2>&1 || true
  attempt=$((attempt+1))
  if [ "$attempt" -lt 4 ]; then sleep 15 4>&-; else sleep 120 4>&-; fi
done
exit 0
