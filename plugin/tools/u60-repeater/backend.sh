#!/bin/sh
# U60Pro B28 network repeater. Only plugin preferences persist; stock UCI stays intact.
set -eu
# PATH 兜底：屏幕程序 system() 与面板 shell 两条链路继承的 PATH 不同，某一路
# 缺 /usr/sbin，导致 command -v iw 失败、预检恒报 "missing iw"（真机 2026-11-05）。
# 这里把 OpenWrt 标准路径补在最前，已存在的保持原优先级不动。
PATH="/usr/sbin:/usr/bin:/sbin:/bin:$PATH"; export PATH
ROOT=/data/plugins/u60-wifi-repeater
RUN=/tmp/u60-wifi-repeater
SELF=$ROOT/backend.sh
BAND=$(cat "$ROOT/band" 2>/dev/null || printf 5)
case "$BAND" in 2|5) ;; *) BAND=5;; esac
IF=wlan2
[ "$BAND" = 5 ] || IF=wlan0
if [ -f "$RUN/interface" ]; then
  active_if=$(cat "$RUN/interface")
  case "$active_if" in wlan0|wlan2) IF=$active_if;; *) echo 'invalid saved interface'; exit 1;; esac
fi
CTRL=/data/vendor/wifi/hostapd
TABLE=39933
PREF=19933
LOCAL_PREF=19935
# ── LAN 网段：必须动态取，不能硬编码 ────────────────────────────────────────
# 历史事故（v0.6.14 及之前）：仓库脱敏脚本把功能代码里的 192.168.0.x 一起
# 替换成了 `192.168.x.x`。这不是合法 IP，后果是中继「能连上但完全不通」：
#   · check() 里 grep '192.168.x.x/24' 永远匹配不到真实 br-lan → 预检直接失败
#   · ip route add 192.168.x.x/24   → 语法错误，回程路由缺失
#   · iptables -s 192.168.x.x/24    → MASQUERADE 规则无效，客户端出不去
#   · DNAT -d 192.168.x.x           → 53 端口劫持失效，域名全解析不了
# 现在统一由 UCI 读出 LAN 地址，缺省回落到 192.168.0.1（本机型出厂值）。
LAN_IP=$(uci -q get network.lan.ipaddr 2>/dev/null || true)
case "$LAN_IP" in
  *[!0-9.]*|'') LAN_IP=192.168.0.1 ;;
esac
case "$LAN_IP" in
  *.*.*.*) ;;
  *) LAN_IP=192.168.0.1 ;;
esac
# 网络号（用于 route / MASQUERADE 的源网段）
LAN_NET=$(printf '%s\n' "$LAN_IP" | awk -F. 'NF==4{printf "%s.%s.%s.0", $1,$2,$3}')
# awk 里用 ENVIRON["LAN_IP"] 读，必须导出
export LAN_IP LAN_NET
umask 077
mkdir -p "$RUN"
chmod 700 "$RUN"

phase() {
  printf '{"phase":"%s","version":"0.3.2"}\n' "$1" > "$RUN/status.new"
  mv "$RUN/status.new" "$RUN/status.json"
}
# 【2026-12-04 PORTAL】从探测到的认证页里找出可以交给用户打开的地址。
# u60-repeater-net --online-check 拿到的 HTTP 回应存在 $RUN/online-body，
# 里面可能是跳转页 HTML，也可能是被劫持的正文。这里按优先级取：
#   1) HTML 里的 http(s) 链接（认证页自身或它指向的登录入口）
#   2) 参照 http://<网关>/   （绝大多数酒店把认证页放在网关 80 端口）
# 只输出一个 URL，取不到就不输出。
portal_detect_url() {
  body=$RUN/online-body
  url=
  if [ -s "$body" ]; then
    # 先抓 href 里的 http(s) 链接（粗暴但有效：整行里取第一个 http 开头的串）
    url=$(grep -oE 'https?://[A-Za-z0-9._~:/?#@!$&*+,;=%-]+' "$body" 2>/dev/null \
            | grep -viE 'msftconnecttest|generate_204|gstatic|apple\.com|connectivitycheck' | head -1)
  fi
  if [ -z "$url" ]; then
    gw=$(sed -n '3p' "$RUN/lease" 2>/dev/null)
    case "$gw" in
      ''|*[!0-9.]*) : ;;
      *) url="http://$gw/" ;;
    esac
  fi
  printf '%s' "$url"
}
json_escape() {
  sed -e 's/\\/\\\\/g' -e 's/"/\\"/g'
}
save_profile() {
  ssid_hex=$(sed -n '1p' "$RUN/current-wifi.conf")
  freq=$(sed -n '4p' "$RUN/current-wifi.conf")
  case "$freq" in ''|*[!0-9]*) return 1;; esac
  if [ "$freq" -ge 5000 ] && [ "$freq" -le 5900 ]; then profile_band=5; else profile_band=2; fi
  printf '%s\n' "$ssid_hex" | grep -qE '^([0-9a-f]{2}){1,32}$' || return 1
  mkdir -p "$ROOT/profiles"
  chmod 700 "$ROOT/profiles"
  # Line 5 keeps the passphrase the user typed so the saved-network list can
  # show and reuse it. Open networks store no passphrase, only the name.
  # An automatic reconnect starts from a stored profile and has nothing typed,
  # so the passphrase already on file is kept.
  target=$ROOT/profiles/$profile_band-$ssid_hex.conf
  passphrase=$(sed -n '5p' "$RUN/current-wifi.conf" 2>/dev/null | tr -d '[:cntrl:]')
  [ -n "$passphrase" ] || passphrase=$(sed -n '5p' "$target" 2>/dev/null | tr -d '[:cntrl:]')
  printf '%s\n' "$passphrase" | grep -qE '^[ -~]{0,63}$' || passphrase=
  head -n 4 "$RUN/current-wifi.conf" > "$target.next" || { rm -f "$target.next"; return 1; }
  printf '%s\n' "$passphrase" >> "$target.next"
  chmod 600 "$target.next"
  mv "$target.next" "$target"
  # Keep the newest record in the same shape as the profile, so boot migration
  # and the saved list agree on the stored passphrase.
  if cp "$target" "$ROOT/last-wifi.next" 2>/dev/null; then
    chmod 600 "$ROOT/last-wifi.next" 2>/dev/null || true
    mv "$ROOT/last-wifi.next" "$ROOT/last-wifi.conf" 2>/dev/null || true
  fi
}
sync_clock() {
  # The stock firmware keeps Beijing wall time in a UTC-configured clock.
  # Bootstrap TLS with a bounded Date header, then require a verified request.
  [ -f "$RUN/lease" ] && [ -f "$RUN/rules-owned" ] || return 1
  exec 5> "$RUN/time.lock"; flock -n 5 || return 0
  old=$(date -u +%s)
  headers=$(curl -k -f -sS -I --connect-timeout 3 --max-time 8 https://www.microsoft.com 2>/dev/null) || return 1
  remote=$(printf '%s\n' "$headers" | tr -d '\r' | sed -n 's/^[Dd]ate: //p' | tail -1)
  epoch=$(date -u -D '%a, %d %b %Y %H:%M:%S GMT' -d "$remote" +%s 2>/dev/null) || return 1
  [ "$epoch" -ge 1735689600 ] && [ "$epoch" -le 2082758400 ] || return 1
  tz=$(ubus call zwrt_sntp get_ntp_info '{}' 2>/dev/null | jsonfilter -e '@.time_from_utc' 2>/dev/null || true)
  offset=$(printf '%s\n' "$tz" | awk '$0 ~ /^-?[0-9]+(\.[0-9]+)?$/ && $1 >= -12 && $1 <= 14 {printf "%.0f\n", $1*3600}')
  [ -n "$offset" ] || return 1
  wall=$((epoch + offset))
  changed_clock=0
  if [ "$old" -lt $((wall - 300)) ] || [ "$old" -gt $((wall + 300)) ]; then
    date -u -s "@$wall" >/dev/null || return 1
    changed_clock=1
  fi
  verified=$(curl -f -sS -I --connect-timeout 3 --max-time 8 https://www.microsoft.com 2>/dev/null) || { [ "$changed_clock" = 0 ] || date -u -s "@$old" >/dev/null; return 1; }
  verified_date=$(printf '%s\n' "$verified" | tr -d '\r' | sed -n 's/^[Dd]ate: //p' | tail -1)
  verified_epoch=$(date -u -D '%a, %d %b %Y %H:%M:%S GMT' -d "$verified_date" +%s 2>/dev/null) || { [ "$changed_clock" = 0 ] || date -u -s "@$old" >/dev/null; return 1; }
  now=$(date -u +%s)
  if [ "$now" -lt $((verified_epoch + offset - 120)) ] || [ "$now" -gt $((verified_epoch + offset + 120)) ]; then
    [ "$changed_clock" = 0 ] || date -u -s "@$old" >/dev/null
    return 1
  fi
  : > "$RUN/time-synced"
}
ipv4() {
  printf '%s\n' "$1" | awk -F. 'NR!=1 || NF!=4 {exit 1} {for(i=1;i<=4;i++) if($i!~/^[0-9]+$/ || length($i)>3 || $i+0>255) exit 1}'
}
owned_kill() {
  file=$1
  pattern=$2
  [ -f "$file" ] || return 0
  pid=$(cat "$file")
  case "$pid" in ''|*[!0-9]*) return 0;; esac
  [ -r "/proc/$pid/cmdline" ] || return 0
  tr '\000' ' ' < "/proc/$pid/cmdline" | grep -Fq "$pattern" || return 0
  kill -TERM "$pid" 2>/dev/null || true
  n=0
  while kill -0 "$pid" 2>/dev/null && [ "$n" -lt 5 ]; do sleep 1; n=$((n+1)); done
  # Verify ownership again before escalating the signal.
  if [ -r "/proc/$pid/cmdline" ] && tr '\000' ' ' < "/proc/$pid/cmdline" | grep -Fq "$pattern"; then
    kill -KILL "$pid" 2>/dev/null || true
  fi
}
resolver_target() {
  target=$(readlink -f /etc/resolv.conf 2>/dev/null || true)
  case "$target" in /tmp/resolv.conf|/tmp/resolv.conf.d/resolv.conf.auto) ;; *) return 1;; esac
  [ -f "$target" ] && [ ! -L "$target" ] || return 1
  printf '%s\n' "$target"
}
resolver_update() {
  (
    exec 4> "$RUN/resolver.lock"; flock -x 4
    target=$(resolver_target) || exit 1
    begin='# BEGIN U60_REPEATER_DNS'; end='# END U60_REPEATER_DNS'
    # Remove only our marked block, retaining SIM/netifd entries as they are now.
    cp "$target" "$RUN/resolver.before"
    awk -v begin="$begin" -v end="$end" '$0==begin {skip=1;next} $0==end {skip=0;next} !skip {print}' "$RUN/resolver.before" > "$RUN/resolver.keep"
    : > "$RUN/resolver.next"
    if [ "$1" = on ]; then
      dns_server=$(sed -n '4p' "$RUN/lease")
      ipv4 "$dns_server" || exit 1
      printf '%s\nnameserver %s\n%s\n' "$begin" "$dns_server" "$end" > "$RUN/resolver.next"
    fi
    cat "$RUN/resolver.keep" >> "$RUN/resolver.next"
    if cmp -s "$target" "$RUN/resolver.next"; then exit 0; fi
    # Retry later if another service updated the resolver during our read.
    cmp -s "$target" "$RUN/resolver.before" || exit 1
    chmod "$(stat -c %a "$target")" "$RUN/resolver.next"
    mv "$RUN/resolver.next" "$target"
  )
}
resolver_guard() {
  exec 3> "$RUN/resolver-guard.lock"; flock -n 3 || return 0
  while [ -f "$ROOT/enabled" ] && [ -f "$RUN/lease" ] && [ -f "$RUN/rules-owned" ]; do
    resolver_update on || true
    sleep 5
  done
  resolver_update off || true
}
resolver_start() {
  resolver_update on
  nohup sh "$SELF" dns-guard > "$RUN/resolver.log" 2>&1 </dev/null 9>&- 8>&- 6>&- 4>&- &
}
remove_rules() {
  resolver_update off || true
  [ -f "$RUN/rules-owned" ] || return 0
  ip rule del pref "$PREF" iif br-lan lookup "$TABLE" 2>/dev/null || true
  ip rule del pref "$LOCAL_PREF" iif lo lookup "$TABLE" 2>/dev/null || true
  if [ -f "$RUN/source-ip" ]; then
    src=$(cat "$RUN/source-ip")
    ipv4 "$src" && ip rule del pref 19934 from "$src/32" lookup "$TABLE" 2>/dev/null || true
  fi
  ip route flush table "$TABLE" 2>/dev/null || true
  for spec in 'filter FORWARD U60R_FWD' 'filter INPUT U60R_IN' 'nat PREROUTING U60R_DNS' 'nat POSTROUTING U60R_NAT'; do
    set -- $spec
    while iptables -w 2 -t "$1" -C "$2" -j "$3" 2>/dev/null; do iptables -w 2 -t "$1" -D "$2" -j "$3" || break; done
    iptables -w 2 -t "$1" -F "$3" 2>/dev/null || true
    iptables -w 2 -t "$1" -X "$3" 2>/dev/null || true
  done
  while ip6tables -w 2 -C FORWARD -j U60R_V6 2>/dev/null; do ip6tables -w 2 -D FORWARD -j U60R_V6 || break; done
  ip6tables -w 2 -F U60R_V6 2>/dev/null || true
  ip6tables -w 2 -X U60R_V6 2>/dev/null || true
  rm -f "$RUN/rules-owned" "$RUN/source-ip"
}
restore() {
  exec 8> "$RUN/restore.lock"
  flock -x 8
  remove_rules
  owned_kill "$RUN/dhcp.pid" "$ROOT/dhcp-hook.sh"
  owned_kill "$RUN/wpa.pid" "$RUN/wpa.conf"
  # 【v0.3.8.39 修复 · WiFi 启动不起来 / 切屏幕后落定 4G】
  # 这里原来只用 $IF 一块网卡判断「谁被中继接管了」。但 $IF 的两条来源都不牢靠：
  #   · $ROOT/band 是用户偏好，不等于本次实际接管的那块；
  #   · $RUN/interface 记着真实接口，可它在 /tmp，重启/清理/异常退出后就没了。
  # 一旦 /tmp 被清而 band 与实际不符，restore 会对错误的那块网卡做恢复：
  # 真正的 wlanX 永远停在 managed（客户端模式），hostapd 的 AP BSS 也就永远起不来
  # —— 用户在屏幕上看到的就是「WiFi 5G 开启不了 / 只剩 4G」。
  # 现在先把所有 wlan 网卡都过一遍，把仍是 managed 的都收回来（这也是中继唯一会
  # 造成的状态：AP 网卡被 set type managed）。$IF 仍作为首选，行为向后兼容。
  _rs_if_list="$IF"
  for _e in /sys/class/net/wlan*; do
    [ -e "$_e" ] || continue
    _n=${_e##*/}
    case " $_rs_if_list " in *" $_n "*) continue;; esac
    _rs_if_list="$_rs_if_list $_n"
  done
  _rs_hit=0
  for _cand in $_rs_if_list; do
    _need=0
    [ -f "$RUN/changed" ] && [ "$_cand" = "$IF" ] && _need=1
    iw dev "$_cand" info 2>/dev/null | grep -q 'type managed' && _need=1
    [ "$_need" = 1 ] || continue
    { [ ! -f "$ROOT/enabled" ] || [ "${1:-}" = force ]; } || continue
    _rs_hit=1
    phase restoring
    restored=1
    ip link set "$_cand" down || restored=0
    iw dev "$_cand" set type __ap || restored=0
    ip -4 addr flush dev "$_cand" || restored=0
    if [ -f "$RUN/old-addresses" ] && [ "$_cand" = "$IF" ]; then
      while IFS= read -r addr; do
        case "$addr" in ''|*[!0-9./]*) continue;; esac
        ip addr add "$addr" dev "$_cand" || restored=0
      done < "$RUN/old-addresses"
    fi
    ip link set "$_cand" master br-lan || restored=0
    ip link set "$_cand" up || restored=0
    # BSS 重新使能：对已使能的 BSS 直接 enable 会回 FAIL，先 disable 再 enable 才干净。
    # 然后再确认状态；实在确认不到，只要接口确实回到了 AP 模式，就不要把整次恢复判死
    # （否则会卡在“恢复失败”，自动连接也停了，比状态机多等一会儿更糟）。
    hostapd_cli -p "$CTRL" -i "$_cand" disable >/dev/null 2>&1 || true
    hostapd_cli -p "$CTRL" -i "$_cand" enable >/dev/null 2>&1 || true
    n=0
    until hostapd_cli -p "$CTRL" -i "$_cand" status 2>/dev/null | grep -q '^state=ENABLED'; do
      n=$((n+1))
      if [ "$n" -ge 6 ]; then
        iw dev "$_cand" info 2>/dev/null | grep -q 'type AP' || restored=0
        break
      fi
      hostapd_cli -p "$CTRL" -i "$_cand" enable >/dev/null 2>&1 || true
      sleep 1
    done
    if [ "$restored" != 1 ]; then phase restore_failed; fi
  done
  if [ "$_rs_hit" = 1 ]; then
    rm -f "$RUN/changed" "$RUN/interface"
  fi
  rm -f "$RUN/wpa.conf" "$RUN/lease" "$RUN/wpa.pid" "$RUN/dhcp.pid" "$RUN/confirm" "$RUN/source-ip" "$RUN/current-wifi.conf" "$RUN/saved-wifi"
}
check() {
  [ "$(id -u)" = 0 ] || { echo 'root required'; return 1; }
  for x in iw ip iptables ip6tables wpa_supplicant wpa_cli hostapd_cli udhcpc flock awk nohup ping uci sed sha256sum curl nslookup jsonfilter; do command -v "$x" >/dev/null || { echo "missing $x"; return 1; }; done
  [ "$(uci -q get wireless.main_2g.ifname)" = wlan0 ] || return 1
  [ "$(uci -q get wireless.main_5g.ifname)" = wlan2 ] || return 1
  [ "$(uci -q get wireless.zte_mbb.mesh_onoff)" = 0 ] || return 1
  [ "$(uci -q get wireless.zte_mbb.mlo)" = 0 ] || return 1
  [ "$(uci -q get wireless.guest_2g.disabled)" = 1 ] || return 1
  [ "$(uci -q get wireless.guest_5g.disabled)" = 1 ] || return 1
  ip -o -4 addr show dev br-lan | grep -q "$LAN_IP/24" || return 1
  OTHER=wlan0; [ "$IF" = wlan2 ] || OTHER=wlan2
  iw dev "$OTHER" info | grep -q 'type AP' || return 1
  [ "$(cat /proc/sys/net/ipv4/ip_forward)" = 1 ] || return 1
  if [ -f "$RUN/changed" ]; then
    [ -f "$ROOT/enabled" ] || { echo 'disabled but interface reserved'; return 1; }
    iw dev "$IF" info | grep -q 'type managed' || return 1
  else
    iw dev "$IF" info | grep -q 'type AP' || return 1
    ip link show "$IF" | grep -q 'master br-lan' || return 1
    hostapd_cli -p "$CTRL" -i "$IF" ping | grep -q '^PONG$' || return 1
  fi
  [ -z "$(ip route show table "$TABLE" 2>/dev/null)" ] || return 1
  if ip rule show | grep -qE '^(19933|19934|19935):'; then return 1; fi
  for spec in 'filter U60R_FWD' 'filter U60R_IN' 'nat U60R_DNS' 'nat U60R_NAT'; do
    set -- $spec
    if iptables -t "$1" -S "$2" >/dev/null 2>&1; then echo 'firewall name already in use'; return 1; fi
  done
  if ip6tables -S U60R_V6 >/dev/null 2>&1; then echo 'IPv6 firewall name already in use'; return 1; fi
  echo 'check_ok'
}
dhcp() {
  [ "${interface:-}" = "$IF" ] || exit 1
  case "${1:-}" in
    deconfig|nak) rm -f "$RUN/lease"; exit 0;;
    bound|renew) ;;
    *) exit 0;;
  esac
  ipv4 "${ip:-}" || exit 1
  ipv4 "${subnet:-}" || exit 1
  router=${router:-}
  dns=${dns:-}
  gw=${router%% *}
  dns1=${dns%% *}
  ipv4 "$gw" || exit 1
  ipv4 "$dns1" || exit 1
  # Reject noncontiguous masks, nonunicast addresses and overlapping LAN.
  prefix=$(awk -v a="$ip" -v m="$subnet" -v g="$gw" -v dnsip="$dns1" '
    function num(s, p,n,i){split(s,p,".");n=0;for(i=1;i<=4;i++)n=n*256+p[i];return n}
    BEGIN {mask=num(m); p=0; bit=2147483648; zero=0;
      for(i=0;i<32;i++){b=int(mask/bit)%2;if(b){if(zero)exit 1;p++}else zero=1;bit/=2}
      if(p<8 || p>30)exit 1; size=2^(32-p); n=int(num(a)/size)*size;
      lan=num(ENVIRON["LAN_NET"]); if(n<=lan+255 && n+size-1>=lan)exit 1;
      if(num(g)<=n || num(g)>=n+size-1 || num(a)<=n || num(a)>=n+size-1 || a==g)exit 1;
      split(a,oct,".");if(oct[1]<1 || oct[1]>=224 || oct[1]==127 || (oct[1]==169 && oct[2]==254))exit 1;
      split(dnsip,oct,".");if(oct[1]<1 || oct[1]>=224 || oct[1]==127 || (num(dnsip)>=lan && num(dnsip)<=lan+255))exit 1;
      print p}') || { phase subnet_conflict; exit 1; }
  ip addr replace "$ip/$prefix" dev "$IF"
  printf '%s\n%s\n%s\n%s\n' "$ip" "$prefix" "$gw" "$dns1" > "$RUN/lease.new"
  mv "$RUN/lease.new" "$RUN/lease"
}
rules() {
  remove_rules
  : > "$RUN/rules-owned"
  src=$(sed -n '1p' "$RUN/lease")
  gw=$(sed -n '3p' "$RUN/lease")
  dns1=$(sed -n '4p' "$RUN/lease")
  ipv4 "$src" && ipv4 "$gw" && ipv4 "$dns1"
  printf '%s\n' "$src" > "$RUN/source-ip"
  ip route add "$LAN_NET/24" dev br-lan table "$TABLE"
  ip route add default via "$gw" dev "$IF" onlink table "$TABLE"
  ip rule add pref "$PREF" iif br-lan lookup "$TABLE"
  ip rule add pref "$LOCAL_PREF" iif lo lookup "$TABLE"
  ip rule add pref 19934 from "$src/32" lookup "$TABLE"
  iptables -w 2 -N U60R_FWD
  iptables -w 2 -A U60R_FWD -i br-lan -o "$IF" -j ACCEPT
  iptables -w 2 -A U60R_FWD -i "$IF" -o br-lan -m conntrack --ctstate ESTABLISHED,RELATED -j ACCEPT
  iptables -w 2 -A U60R_FWD -i "$IF" -j DROP
  iptables -w 2 -I FORWARD 1 -j U60R_FWD
  iptables -w 2 -N U60R_IN
  iptables -w 2 -A U60R_IN -i "$IF" -m conntrack --ctstate ESTABLISHED,RELATED -j ACCEPT
  iptables -w 2 -A U60R_IN -i "$IF" -p udp --sport 67 --dport 68 -j ACCEPT
  iptables -w 2 -A U60R_IN -i "$IF" -j DROP
  iptables -w 2 -I INPUT 1 -j U60R_IN
  iptables -w 2 -t nat -N U60R_NAT
  iptables -w 2 -t nat -A U60R_NAT -s "$LAN_NET/24" -o "$IF" -j MASQUERADE
  iptables -w 2 -t nat -I POSTROUTING 1 -j U60R_NAT
  iptables -w 2 -t nat -N U60R_DNS
  for protocol in udp tcp; do
    iptables -w 2 -t nat -A U60R_DNS -i br-lan -d "$LAN_IP" -p "$protocol" --dport 53 -j DNAT --to-destination "$dns1"
  done
  iptables -w 2 -t nat -I PREROUTING 1 -j U60R_DNS
  # While Wi-Fi is selected, avoid clients silently using cellular IPv6.
  ip6tables -w 2 -N U60R_V6
  ip6tables -w 2 -A U60R_V6 -i br-lan ! -o br-lan -j REJECT
  ip6tables -w 2 -I FORWARD 1 -j U60R_V6
  resolver_start
}
guard() {
  worker=$1
  while [ -r "/proc/$worker/cmdline" ] && tr '\000' ' ' < "/proc/$worker/cmdline" | grep -Fq "$SELF worker"; do sleep 3; done
  # A previous connection's guard must never stop a newer worker.
  [ "$(cat "$RUN/worker-owner" 2>/dev/null || true)" = "$worker" ] || return 0
  sh "$SELF" recover "$worker" >> "$RUN/recovery.log" 2>&1 || true
}
worker() {
  exec 9> "$RUN/worker.lock"
  flock -n 9 || exit 1
  check >/dev/null || { rm -f "$ROOT/request.conf"; phase preflight_failed; exit 1; }
  [ -f "$ROOT/request.conf" ] || { phase config_missing; exit 1; }
  ssid=$(sed -n '1p' "$ROOT/request.conf")
  psk=$(sed -n '2p' "$ROOT/request.conf")
  bssid=$(sed -n '3p' "$ROOT/request.conf")
  frequency=$(sed -n '4p' "$ROOT/request.conf")
  printf '%s\n' "$ssid" | grep -qE '^([0-9a-f]{2}){1,32}$' || { rm -f "$ROOT/request.conf"; phase invalid_config; exit 1; }
  if [ "$psk" != OPEN ]; then
    printf '%s\n' "$psk" | grep -qE '^[0-9a-f]{64}$' || { rm -f "$ROOT/request.conf"; phase invalid_config; exit 1; }
  fi
  printf '%s\n' "$bssid" | grep -qE '^([0-9a-fA-F]{2}:){5}[0-9a-fA-F]{2}$' || { rm -f "$ROOT/request.conf"; phase invalid_config; exit 1; }
  case "$frequency" in ''|*[!0-9]*) rm -f "$ROOT/request.conf"; phase invalid_config; exit 1;; esac
  if [ "$IF" = wlan2 ]; then [ "$frequency" -ge 5000 ] && [ "$frequency" -le 5900 ]; else [ "$frequency" -ge 2412 ] && [ "$frequency" -le 2484 ]; fi || { rm -f "$ROOT/request.conf"; phase invalid_config; exit 1; }
  open_network=0
  printf '%s\n' "$ssid" > "$RUN/selected-ssid"
  [ "$psk" != OPEN ] || open_network=1
  rm -f "$RUN/stop" "$RUN/confirm" "$RUN/lease" "$RUN/saved-wifi"
  result=fallback
  # 清理函数会读它，而它要到"检查联网"那一步才赋值：提前初始化，避免早退时
  # 在 set -u 下报 "parameter not set" 把整个清理流程打断。
  authentication_seen=0
  # 【2026-12-04 PORTAL】网页认证等待计数与认证页地址。
  # portal_wait>0 表示当前处在「热点要求网页登录」状态：
  # 此时保持连接、不计入 failures、不换热点，直到认证通过或用户放弃。
  portal_wait=0
  portal_url=
  printf '%s\n' "$$" > "$RUN/worker-owner"
  cleanup_worker() {
    trap - EXIT HUP INT TERM
    # restore 会删掉 lease，先把"这次到底有没有连上过"记下来。
    had_lease=0; [ -f "$RUN/lease" ] && had_lease=1
    if restore; then
      phase "$result"
      # 这一次从头到尾都没上成网（关联失败、取不到地址、密码不对、连上了但没网）：
      # 记下原因，让界面说清楚。
      #
      # 【v0.3.8.38 事故修复 · 不要删 auto-connect】
      # 原来这里直接 `rm -f auto-connect`，等于"一次连接失败就把自动连接永久关掉"。
      # 后果非常严重：上游路由器只是重启了一下 / 临时不在范围内，中继就自己
      # 停在那儿再也不试；用户重启设备后同样不会自动连，屏幕上的网络就只剩 4G
      # （用户报的"重启后切到屏幕 UI 就变成 4G"就是这个）。
      # 现在改成：保留 auto-connect，只记录"这次为什么没连上"，由 boot.sh 按
      # 退避继续尝试；用户按"断开"（disconnect）才是真正要停下来的意思表示。
      # 【2026-12-04 PORTAL】处在网页认证等待状态时，不写「连上了但没网」暂停标记。
      # 那不是热点坏了，只是还没登录：一旦暂停自动连接，用户认证完也不会自动回来。
      # 认证通过后由上面的 online 分支正常清除该标记。
      portal_now=false
      [ ! -f "$RUN/portal-needed" ] || portal_now=true
      if [ "$result" != stopped ] && [ "$portal_now" = false ] && [ "$authentication_seen" = 0 ] && [ -f "$ROOT/enabled" ]; then
        {
          cat "$RUN/selected-ssid" 2>/dev/null || true
          if [ "$had_lease" = 1 ]; then printf 'no-internet\n'; else printf 'connect-failed\n'; fi
        } > "$ROOT/paused-no-internet" 2>/dev/null || true
        chmod 600 "$ROOT/paused-no-internet" 2>/dev/null || true
        # 有已保存的网络就必须保证 auto-connect 在，否则开机不会重连
        if [ ! -f "$ROOT/auto-connect" ]; then
          for profile in "$ROOT"/profiles/*.conf; do
            if [ -f "$profile" ]; then : > "$ROOT/auto-connect"; chmod 600 "$ROOT/auto-connect"; break; fi
          done
        fi
      # 其它失败（关联不上、取不到地址、密码错、曾经上过网又掉线）不是用户按的
      # 暂停：把自动连接恢复回去，继续找别的已保存网络。
      elif [ "$result" != stopped ] && [ -f "$ROOT/enabled" ] && [ ! -f "$ROOT/auto-connect" ]; then
        for profile in "$ROOT"/profiles/*.conf; do
          if [ -f "$profile" ]; then : > "$ROOT/auto-connect"; chmod 600 "$ROOT/auto-connect"; break; fi
        done
      fi
      [ "$(cat "$RUN/worker-owner" 2>/dev/null || true)" != "$$" ] || rm -f "$RUN/worker-owner"
    fi
  }
  trap cleanup_worker EXIT
  trap 'exit 1' HUP INT TERM
  prepare
  nohup sh "$SELF" guard "$$" >/dev/null 2>&1 </dev/null 9>&- 8>&- &
  mkdir -p "$RUN/wpa-ctrl"
  frequencies="5180 5200 5220 5240 5260 5280 5300 5320 5745 5765 5785 5805 5825"
  [ "$IF" = wlan2 ] || frequencies="2412 2417 2422 2427 2432 2437 2442 2447 2452 2457 2462 2467 2472"
  if [ "$open_network" = 1 ]; then
    printf 'ctrl_interface=%s\nupdate_config=0\nnetwork={\n ssid=%s\n key_mgmt=NONE\n freq_list=%s\n}\n' "$RUN/wpa-ctrl" "$ssid" "$frequencies" > "$RUN/wpa.conf"
  else
    printf 'ctrl_interface=%s\nupdate_config=0\nnetwork={\n ssid=%s\n psk=%s\n key_mgmt=WPA-PSK\n proto=RSN\n pairwise=CCMP\n freq_list=%s\n}\n' "$RUN/wpa-ctrl" "$ssid" "$psk" "$frequencies" > "$RUN/wpa.conf"
  fi
  # Pin the selected AP as vendor offload can ignore a broad freq_list.
  sed -i "/^}/i\\ bssid=$bssid\\n scan_freq=$frequency" "$RUN/wpa.conf"
  cp "$ROOT/request.conf" "$RUN/current-wifi.conf"
  chmod 600 "$RUN/current-wifi.conf"
  rm -f "$ROOT/request.conf"
  unset psk ssid
  phase associating
  : > "$RUN/wpa.log"
  wpa_supplicant -B -D nl80211 -i "$IF" -c "$RUN/wpa.conf" -P "$RUN/wpa.pid" -f "$RUN/wpa.log" 9>&- 8>&-
  n=0
  # 页面用的是扫描时记下的那个 AP 地址（BSSID）和信道；热点换了地址、或者扫描结果
  # 过期时，就永远连不上（驱动有时还会报成密码错）。连了 20 秒还不行就改成只按
  # SSID + 频段连一次，不再钉死某一个 AP。
  retried_loose=0
  while ! wpa_cli -p "$RUN/wpa-ctrl" -i "$IF" status | grep -q '^wpa_state=COMPLETED$'; do
    [ -f "$ROOT/enabled" ] && [ ! -f "$RUN/stop" ] || { result=stopped; exit 0; }
    if grep -qiE 'reason=WRONG_KEY|pre-shared key may be incorrect' "$RUN/wpa.log"; then result=wrong_password; exit 1; fi
    if [ "$n" -ge 20 ] && [ "$retried_loose" = 0 ]; then
      retried_loose=1
      sed -i '/^ bssid=/d;/^ scan_freq=/d' "$RUN/wpa.conf"
      owned_kill "$RUN/wpa.pid" "$RUN/wpa.conf"
      wpa_supplicant -B -D nl80211 -i "$IF" -c "$RUN/wpa.conf" -P "$RUN/wpa.pid" -f "$RUN/wpa.log" 9>&- 8>&- || true
    fi
    n=$((n+1)); [ "$n" -lt 60 ] || { result=association_failed; exit 1; }; sleep 1
  done
  actual_frequency=$(iw dev "$IF" link | awk '/freq:/ {print $2; exit}')
  if [ "$IF" = wlan2 ]; then [ "${actual_frequency:-0}" -ge 5000 ]; else [ "${actual_frequency:-9999}" -lt 3000 ]; fi || { result=wrong_band; exit 1; }
  phase dhcp
  : > "$RUN/rules-owned"
  iptables -w 2 -N U60R_IN
  iptables -w 2 -A U60R_IN -i "$IF" -p udp --sport 67 --dport 68 -j ACCEPT
  iptables -w 2 -A U60R_IN -i "$IF" -j DROP
  iptables -w 2 -I INPUT 1 -j U60R_IN
  # Only the plugin's DHCP hook runs; system DNS/default routes are untouched.
  nohup udhcpc -f -i "$IF" -s "$ROOT/dhcp-hook.sh" -p "$RUN/dhcp.pid" -t 5 -T 3 -n > "$RUN/dhcp.log" 2>&1 </dev/null 9>&- 8>&- &
  n=0
  while [ ! -f "$RUN/lease" ]; do
    [ ! -f "$RUN/stop" ] || { result=stopped; exit 0; }
    n=$((n+1)); [ "$n" -lt 30 ] || { result=dhcp_failed; exit 1; }; sleep 1
  done
  rules
  phase checking
  lease_hash=$(sha256sum "$RUN/lease" | cut -d' ' -f1)
  failures=0
  link_failures=0
  # 这一次会话有没有真的上过网，以及"连不上网"是从什么时候开始的：
  # 从没上过网、而且联网探测连一个 HTTP 回应都拿不到，才判定这个热点本身不可用。
  authentication_seen=0
  no_service_since=
  while :; do
    [ -f "$ROOT/enabled" ] && [ ! -f "$RUN/stop" ] || { result=stopped; exit 0; }
    now=$(awk '{print int($1)}' /proc/uptime)
    if [ ! -f "$RUN/lease" ] || ! wpa_cli -p "$RUN/wpa-ctrl" -i "$IF" status | grep -q '^wpa_state=COMPLETED$'; then
      link_failures=$((link_failures+1))
      failures=$((failures+1))
    else
      link_failures=0
      new_hash=$(sha256sum "$RUN/lease" | cut -d' ' -f1)
      if [ "$new_hash" != "$lease_hash" ] || ! iptables -C FORWARD -j U60R_FWD 2>/dev/null; then rules; lease_hash=$new_hash; fi
      if [ -x "$ROOT/u60-repeater-net" ]; then
        # 先删掉上一次的回应：这个文件非空就代表"这一次探测拿到了 HTTP 内容"
        # （门户跳转页、错误页、网页登录页都算），空或不存在就是连回应都没有。
        rm -f "$RUN/online-body"
        if "$ROOT/u60-repeater-net" --online-check 9>&- 8>&-; then
          failures=0; portal_wait=0
        else
          # 【2026-12-04 PORTAL】区分「需要网页认证」和「热点根本不可用」。
          # 旧逻辑一律 failures+1，攒够 3 次就 fallback 换热点；
          # 酒店/商场这类必须网页登录的热点会因此被反复踢掉，
          # 表现出来就是「一直连不上 / 连上没网 / 过一会儿自己断开」。
          # 判定依据：这次探测有没有拿到 HTTP 回应。
          #   有回应（认证页/跳转页）=> Portal，保持连接等用户认证，不计入 failures。
          #   没回应（连 DNS 都不通）=> 走原来的 45 秒不可用判定。
          if [ -s "$RUN/online-body" ]; then
            portal_wait=$(( ${portal_wait:-0} + 1 ))
            failures=0
            if [ -z "${portal_url:-}" ]; then
              portal_url=$(portal_detect_url 2>/dev/null)
            fi
            # 标记需要网页认证，供后台面板读取。
            # phase 仍写 checking：屏幕程序（u60pro-devui 二进制）只认它内置的
            # 那几个 phase，写新词会显示成空白；后台面板靠 portal 字段判断。
            : > "$RUN/portal-needed" 2>/dev/null
            printf '%s' "$portal_url" > "$RUN/portal-url" 2>/dev/null
            phase checking
          else
            portal_wait=0
            rm -f "$RUN/portal-needed" 2>/dev/null
            failures=$((failures+1))
          fi
        fi
      elif ping -I "$IF" -c 1 -W 2 1.1.1.1 >/dev/null 2>&1 || ping -I "$IF" -c 1 -W 2 223.5.5.5 >/dev/null 2>&1; then failures=0; else failures=$((failures+1)); fi
    fi
    [ "$link_failures" -lt 3 ] || { result=fallback; exit 0; }
    # 【2026-12-04 PORTAL】处在网页认证等待期时不能用 failures 触发换热点；
    # 认证页有回应就说明热点本身是好的，只是还没登录。
    if [ "$failures" = 0 ] && [ "${portal_wait:-0}" -eq 0 ]; then
      authentication_seen=1
      no_service_since=
      phase online
      # 【2026-12-04 PORTAL】认证通过/网络恢复：清掉网页认证标记
      rm -f "$RUN/portal-needed" "$RUN/portal-url" 2>/dev/null
      # 已经正常联网：清掉"连上了但没网"的暂停标记。
      rm -f "$ROOT/paused-no-internet"
      # 连上了就把频段锁定放开，之后掉线允许跨频段兜底。
      rm -f "$RUN/band-locked"
      # 联网成功时把记录里的 AP 地址/信道换成实际连上的那个：兜底放宽到按 SSID 连
      # 之后，记录里可能还是过期 BSSID，不更新的话下次又要等 20 秒。
      live_bssid=$(iw dev "$IF" link | awk '/Connected to/ {print $3; exit}')
      live_freq=$(iw dev "$IF" link | awk '/freq:/ {print $2; exit}')
      if [ -f "$RUN/current-wifi.conf" ] && printf '%s\n' "$live_bssid" | grep -qE '^([0-9a-fA-F]{2}:){5}[0-9a-fA-F]{2}$'; then
        sed -i "3s/.*/$live_bssid/" "$RUN/current-wifi.conf"
        case "$live_freq" in ''|*[!0-9]*) ;; *) sed -i "4s/.*/$live_freq/" "$RUN/current-wifi.conf";; esac
      fi
      if [ ! -f "$RUN/saved-wifi" ]; then
        cp "$RUN/current-wifi.conf" "$ROOT/last-wifi.next"
        chmod 600 "$ROOT/last-wifi.next"
        mv "$ROOT/last-wifi.next" "$ROOT/last-wifi.conf"
        save_profile
        : > "$ROOT/auto-connect"
        chmod 600 "$ROOT/auto-connect"
        : > "$RUN/saved-wifi"
      fi
      if [ ! -f "$RUN/time-synced" ] && [ $((now - ${last_time_attempt:-0})) -ge 60 ]; then
        last_time_attempt=$now
        nohup sh "$SELF" time-sync > "$RUN/time-sync.log" 2>&1 </dev/null 9>&- 8>&- &
      fi
    elif [ "$authentication_seen" = 0 ] && [ ! -s "$RUN/online-body" ]; then
      # 连上了、也拿到了地址，但联网探测连一个 HTTP 回应都没有（没有 DNS 解析、
      # 也没有跳转页）：先给 45 秒（这段时间界面仍可扫描和改连其它 Wi-Fi），
      # 再判定这个热点本身不可用，记下来让自动重连
      # 在 30 分钟内跳开它。有回应（例如需要网页登录）就不算，照旧走掉线重连。
      [ -n "$no_service_since" ] || no_service_since=$now
      if [ $((now - no_service_since)) -ge 45 ]; then
        unusable_band=2
        if [ "$IF" = wlan2 ]; then unusable_band=5; fi
        unusable_ssid=$(cat "$RUN/selected-ssid" 2>/dev/null || true)
        # 时间戳必须是 epoch 秒：boot.sh 用 date +%s 判断 30 分钟。
        [ -z "$unusable_ssid" ] || printf '%s\n' "$(date -u +%s)" > "$RUN/unusable-$unusable_band-$unusable_ssid"
        result=no_service
        exit 0
      fi
      phase checking
    elif [ "${portal_wait:-0}" -gt 0 ]; then
      # 【2026-12-04 PORTAL】正在等待网页认证：保持连接，不换热点。
      # 这里必须显式拦在 failures>=3 之前，否则 portal_wait 期间
      # failures 会继续累积（比如认证页偶发无响应），一旦触到 3 次
      # 就被 fallback 踢掉——正是酒店 WiFi「连上又自己断」的原因。
      # 超过 10 分钟还没认证通过，才允许走正常失败流程，避免永久占着热点。
      if [ "$portal_wait" -ge 120 ]; then
        result=fallback; exit 0
      fi
      if [ $((portal_wait % 12)) -eq 0 ]; then
        # 每约 1 分钟刷新一次认证页地址（有些网关的跳转页带一次性 token）
        portal_url=$(portal_detect_url 2>/dev/null)
        printf '%s' "$portal_url" > "$RUN/portal-url" 2>/dev/null
      fi
      phase checking
    elif [ "$failures" -ge 3 ]; then result=fallback; exit 0;
    else phase checking; fi
    sleep 5
  done
}
prepare() {
  [ -f "$RUN/changed" ] && return 0
  # v0.3.8.38 fix: prepare deadlock.
  # Old flow always ran check() first. In the "no changed marker" branch check()
  # demands the interface still be `type AP`. But if the interface was left in
  # managed (client) mode while the changed marker got lost (restore interrupted,
  # /tmp wiped, process killed), check() fails forever, so scan() and the auto
  # connect loop are stuck in preflight_failed permanently. User symptom: nearby
  # WiFi scan always fails, and after reboot only 4G is left.
  # If the interface is already managed, the repeater already owns it: just
  # restore the runtime markers instead of running the full preflight.
  if iw dev "$IF" info 2>/dev/null | grep -q 'type managed'; then
    [ "$(id -u)" = 0 ] || { echo 'root required'; return 1; }
    for x in iw ip hostapd_cli; do command -v "$x" >/dev/null || { echo "missing $x"; return 1; }; done
    [ -f "$RUN/old-addresses" ] || : > "$RUN/old-addresses"
    printf '%s\n' "$IF" > "$RUN/interface"
    : > "$RUN/changed"
    ip link set "$IF" up 2>/dev/null || return 1
    return 0
  fi
  check >/dev/null || return 1
  phase switching
  ip -o -4 addr show dev "$IF" | awk '{print $4}' > "$RUN/old-addresses"
  printf '%s\n' "$IF" > "$RUN/interface"
  : > "$RUN/changed"
  hostapd_cli -p "$CTRL" -i "$IF" disable | grep -q '^OK$' || return 1
  ip link set "$IF" down || return 1
  ip link set "$IF" nomaster || return 1
  ip -4 addr flush dev "$IF" || return 1
  iw dev "$IF" set type managed || return 1
  ip link set "$IF" up || return 1
}
lock_wait() {
  lock_fd=$1; lock_seconds=$2; lock_attempt=0
  until flock -n "$lock_fd"; do
    lock_attempt=$((lock_attempt+1))
    [ "$lock_attempt" -lt "$lock_seconds" ] || return 1
    sleep 1
  done
}
stop_wait() {
  : > "$RUN/stop"
  exec 7> "$RUN/worker.lock"
  lock_wait 7 25 || { echo 'worker is still stopping'; return 1; }
  flock -u 7
  exec 7>&-
}
status() {
  state=idle
  if [ -f "$RUN/status.json" ]; then state=$(jsonfilter -i "$RUN/status.json" -e '@.phase'); fi
  case "$state" in ''|*[!a-z_]*) state=idle;; esac
  enabled=false; [ -f "$ROOT/enabled" ] && [ -f "$RUN/changed" ] && enabled=true || true
  # 用户开关本身的真实状态：切换频段/恢复原厂期间 $RUN/changed 会短暂消失，
  # 界面要按这个字段显示，否则会闪一下“中继器已关闭”。
  toggle=false; [ -f "$ROOT/enabled" ] && toggle=true || true
  # 设备上实际安装的插件版本：和页面里加载的版本不一致时说明页面是旧缓存。
  plugin_version=$(cat "$ROOT/version" 2>/dev/null || true)
  active_band=$BAND
  [ ! -f "$RUN/interface" ] || { [ "$IF" = wlan2 ] && active_band=5 || active_band=2; }
  selected_ssid=$(cat "$RUN/selected-ssid" 2>/dev/null || true)
  if ! printf '%s\n' "$selected_ssid" | grep -qE '^([0-9a-f]{2}){1,32}$'; then selected_ssid=; fi
  needs_rearm=false; [ -f "$ROOT/enabled" ] && [ ! -f "$RUN/changed" ] && needs_rearm=true || true
  auto_connect=false; [ -f "$ROOT/auto-connect" ] && auto_connect=true || true
  # 连上了 Wi-Fi、拿到了地址，但一直没能上网：自动连接已暂停，等用户自己处理。
  paused_no_internet=false; paused_ssid=; paused_reason=; [ ! -f "$ROOT/paused-no-internet" ] || { paused_no_internet=true; paused_ssid=$(sed -n '1p' "$ROOT/paused-no-internet" 2>/dev/null | tr -d '[:cntrl:]' || true); paused_reason=$(sed -n '2p' "$ROOT/paused-no-internet" 2>/dev/null | tr -d '[:cntrl:]' || true); }
  printf '%s\n' "$paused_ssid" | grep -qE '^([0-9a-f]{2}){1,32}$' || paused_ssid=
  band_locked=false; [ -f "$RUN/band-locked" ] && band_locked=true || true
  band_has_saved=false
  for profile in "$ROOT/profiles/$active_band"-*.conf; do [ ! -f "$profile" ] || { band_has_saved=true; break; }; done
  other_band=2; [ "$active_band" = 2 ] && other_band=5 || true
  other_band_has_saved=false
  for profile in "$ROOT/profiles/$other_band"-*.conf; do [ ! -f "$profile" ] || { other_band_has_saved=true; break; }; done
  saved_wifi=false; saved_ssid=
  if [ -f "$ROOT/last-wifi.conf" ]; then
    saved_ssid=$(sed -n '1p' "$ROOT/last-wifi.conf")
    if printf '%s\n' "$saved_ssid" | grep -qE '^([0-9a-f]{2}){1,32}$'; then saved_wifi=true; else saved_ssid=; fi
  fi
  [ "$saved_wifi" = true ] || { for profile in "$ROOT"/profiles/*.conf; do [ -f "$profile" ] && saved_wifi=true && break; done; }
  # 【2026-12-04 PORTAL】网页认证状态：已连上热点但需要网页登录时，
  # $RUN/portal-needed 存在，portal=true，portal_url 给出认证页地址。
  # portal=true 时前端应把 portal_url 显示给用户（后台面板/屏幕提示），
  # 用户在浏览器里完成认证后整条链路（NAT 共用同一个源 IP）即可上网。
  portal_need=false
  if [ -f "$RUN/portal-needed" ]; then portal_need=true; fi
  # set -u 下必须先初始化，否则没有标记文件时会直接报
  # "portal_url_raw: parameter not set" 把整个 status 打断。
  portal_url_raw=
  portal_url_j=""
  if [ -f "$RUN/portal-url" ]; then
    portal_url_raw=$(cat "$RUN/portal-url" 2>/dev/null | tr -d '\r\n')
  fi
  [ -n "$portal_url_raw" ] || portal_url_raw=$(portal_detect_url 2>/dev/null | tr -d '\r\n')
  portal_url_j=$(printf '%s' "$portal_url_raw" | json_escape)
  printf '{"phase":"%s","version":"0.3.2","enabled":%s,"toggle":%s,"plugin_version":"%s","needs_rearm":%s,"auto_connect":%s,"paused_no_internet":%s,"paused_ssid_hex":"%s","paused_reason":"%s","band_locked":%s,"saved_wifi":%s,"saved_ssid_hex":"%s","band":%s,"ssid_hex":"%s","band_has_saved":%s,"other_band":%s,"other_band_has_saved":%s,"portal":%s,"portal_url":"%s"}\n' "$state" "$enabled" "$toggle" "$plugin_version" "$needs_rearm" "$auto_connect" "$paused_no_internet" "$paused_ssid" "$paused_reason" "$band_locked" "$saved_wifi" "$saved_ssid" "$active_band" "$selected_ssid" "$band_has_saved" "$other_band" "$other_band_has_saved" "$portal_need" "$portal_url_j"
}
scan() {
  # 【v0.3.8.38 修复 · 扫描失败】
  # 原来这里是 `[ -f enabled ] && [ -f changed ] || return 1`：只要 $RUN/changed
  # （"接口已交给中继"的标记）不在就当场失败。changed 是 /tmp 里的运行时标记，
  # 会被 restore、重启、guard 回收、外部清理等任何一次动作弄丢；但它丢了并不
  # 代表扫描做不了 —— 只要开关还开着，重做一次 prepare 把接口接管回来就能扫。
  # 用户看到的现象就是"WiFi 中继里搜索附近 WiFi 一直扫描失败"，而实际上
  # iw 扫描本身完全正常（真机证明：接管后能扫到十几个网络）。
  # 所以这里改成：开关没开 → 才失败；开关开着但 changed 不在 → 先重新接管再扫。
  [ -f "$ROOT/enabled" ] || return 1
  if [ ! -f "$RUN/changed" ]; then
    # 已经连上上游时不要动接口，否则等于把正在用的连接踢掉
    _sc_phase=$(sed -n 's/.*"phase":"\([a-z_]*\)".*/\1/p' "$RUN/status.json" 2>/dev/null || true)
    case "$_sc_phase" in
      online|checking) return 1 ;;
    esac
    ( set -e; prepare ) >/dev/null 2>&1 || return 1
  fi
  scan_attempt=0
  while :; do
    # This vendor driver can emit completion on another VIF. Do not wait for
    # an ifindex-specific event with `iw scan`; trigger then read the cache.
    if iw dev "$IF" scan trigger 2> "$RUN/scan.error"; then
      sleep 3
      iw dev "$IF" scan dump > "$RUN/scan.new" || return 1
      mv "$RUN/scan.new" "$RUN/scan.raw"; echo scan_ok; return 0
    fi
    scan_attempt=$((scan_attempt+1))
    if [ "$scan_attempt" -ge 8 ] || ! grep -qi 'busy' "$RUN/scan.error"; then
      cat "$RUN/scan.error" >&2; rm -f "$RUN/scan.new"; return 1
    fi
    sleep 2
  done
}
control() {
  exec 6> "$RUN/control.lock"
  lock_wait 6 30
  case "$1" in
    enable|enable-boot)
      if [ "$1" = enable-boot ]; then
        [ -f "$ROOT/auto-connect" ] || return 1
        case "${2:-}" in 2|5) BAND=$2;; *) return 1;; esac
        IF=wlan2; [ "$BAND" = 5 ] || IF=wlan0
        printf '%s\n' "$BAND" > "$ROOT/band"
      fi
      : > "$ROOT/enabled"
      if ! (set -e; prepare); then rm -f "$ROOT/enabled"; restore force; phase preflight_failed; return 1; fi
      if [ "$1" = enable ]; then
        for profile in "$ROOT"/profiles/*.conf; do
          if [ -f "$profile" ]; then : > "$ROOT/auto-connect"; chmod 600 "$ROOT/auto-connect"; break; fi
        done
      fi
      phase idle;;
    disable)
      rm -f "$ROOT/enabled" "$ROOT/auto-connect"
      rm -f "$ROOT/paused-no-internet"
      stop_wait
      restore force
      rm -f "$ROOT/enabled"
      phase stopped;;
    disconnect)
      rm -f "$RUN/band-locked"
      rm -f "$ROOT/auto-connect"
      # 用户主动断开：清掉"连上了但没网"的提示，界面改回“手动断开”。
      rm -f "$ROOT/paused-no-internet"
      stop_wait
      restore
      phase stopped;;
    resume)
      [ -f "$ROOT/enabled" ] || { echo '中继器开关是关着的'; return 1; }
      profile_count=0
      for profile in "$ROOT"/profiles/*.conf; do [ ! -f "$profile" ] || profile_count=$((profile_count+1)); done
      [ "$profile_count" -gt 0 ] || { echo '还没有保存过 Wi-Fi'; return 1; }
      stop_wait
      restore
      : > "$ROOT/auto-connect"
      chmod 600 "$ROOT/auto-connect"
      phase reconnecting;;
    retry-disconnect)
      [ -f "$ROOT/auto-connect" ] || { status; return 0; }
      stop_wait
      restore
      phase stopped;;
    recover)
      [ "$(cat "$RUN/worker-owner" 2>/dev/null || true)" = "${2:-}" ] || return 0
      stop_wait
      restore
      rm -f "$RUN/worker-owner"
      phase fallback;;
    band2|band5)
      # 换频段等于换上游：断开当前连接，然后按用户设置继续自动连接已保存的网络。
      rm -f "$ROOT/auto-connect"
      # 用户刚选过频段：在连上之前只在这个频段找，别自动跳到另一个频段。
      rm -f "$RUN/selected-ssid"
      stop_wait
      restore force
      BAND=${1#band}; IF=wlan2; [ "$BAND" = 5 ] || IF=wlan0
      printf '%s\n' "$BAND" > "$ROOT/band"
      printf '%s\n' "$BAND" > "$RUN/band-locked"; chmod 600 "$RUN/band-locked"
      if [ -f "$ROOT/enabled" ]; then
        if ! (set -e; prepare); then rm -f "$ROOT/enabled"; restore force; phase preflight_failed; return 1; fi
      fi
      phase idle
      # 用户选频段本身就是“要在这个频段上连”，所以这里无条件恢复自动连接
      # （以前只在换频段前自动连接是开着的才恢复，从“已暂停”状态切频段会什么都不做）。
      if [ -f "$ROOT/enabled" ]; then
        for profile in "$ROOT"/profiles/*.conf; do
          if [ -f "$profile" ]; then : > "$ROOT/auto-connect"; chmod 600 "$ROOT/auto-connect"; phase reconnecting; break; fi
        done
      fi;;
    band-boot)
      [ -f "$ROOT/auto-connect" ] || return 1
      case "${2:-}" in 2|5) BAND=$2;; *) return 1;; esac
      # 用户刚手动选过频段时以他选的为准，避免正在跑的扫描把频段改回去。
      if [ -f "$RUN/band-locked" ]; then
        locked_band=$(sed -n '1p' "$RUN/band-locked" 2>/dev/null || true)
        case "$locked_band" in 2|5) BAND=$locked_band;; esac
      fi
      stop_wait
      restore force
      IF=wlan2; [ "$BAND" = 5 ] || IF=wlan0
      printf '%s\n' "$BAND" > "$ROOT/band"
      : > "$ROOT/enabled"
      if ! (set -e; prepare); then rm -f "$ROOT/enabled"; restore force; phase preflight_failed; return 1; fi
      phase idle;;
  esac
  status
}
case "${1:-}" in
  check) check;;
  status) status;;
  enable|disable|disconnect|resume|retry-disconnect|band2|band5) control "$1";;
  enable-boot) control enable-boot "${2:-}";;
  band-boot) control band-boot "${2:-}";;
  recover) control recover "${2:-}";;
  scan) scan;;
  profiles)
    for profile in "$ROOT"/profiles/*.conf; do
      [ -f "$profile" ] || continue
      name=${profile##*/}
      case "$name" in [25]-*.conf) printf '%s\n' "${name%.conf}";; esac
    done;;
  profiles-json)
    # Feeds the saved-network list: name, band, whether it is open, and the
    # passphrase the user typed. Passphrases are validated printable ASCII
    # before they are stored, so JSON escaping only has to cover \ and ".
    printf '{"profiles":['
    profile_first=1
    for profile in "$ROOT"/profiles/*.conf; do
      [ -f "$profile" ] || continue
      name=${profile##*/}
      case "$name" in [25]-*.conf) ;; *) continue;; esac
      key=${name%.conf}
      psk=$(sed -n '2p' "$profile" | tr -d '[:cntrl:]')
      case "$psk" in OPEN) profile_open=true;; *) profile_open=false;; esac
      # 旧记录只有派生密钥没有密码原文；把密钥一并回传，这样不用重新输入也能连。
      printf '%s\n' "$psk" | grep -qE '^(OPEN|[0-9a-f]{64})$' || psk=
      password=$(sed -n '5p' "$profile" 2>/dev/null | tr -d '[:cntrl:]')
      printf '%s\n' "$password" | grep -qE '^[ -~]{0,63}$' || password=
      [ "$profile_first" = 1 ] || printf ','
      profile_first=0
      # key 必须是 profile 文件名（<band>-<ssid_hex>），供 use-profile.sh / forget 使用；
      # 之前误传了 $psk，界面点「连接」会拿到 OPEN 或 64 位密钥，直接被 bad_key 拒绝。
      printf '{"band":%s,"ssid_hex":"%s","open":%s,"password":"%s","key":"%s"}' "${key%%-*}" "${key#*-}" "$profile_open" "$(printf '%s' "$password" | json_escape)" "$key"
    done
    printf ']}\n';;
  forget)
    # Drop a saved network. <ssid-hex> removes every band's record, the older
    # <band>-<ssid-hex> form removes just one. A live connection is left alone:
    # the running worker keeps its own copy until the user disconnects.
    profile_key=${2:-}
    case "$profile_key" in
      [25]-*) profile_band=${profile_key%%-*}; forgotten_ssid=${profile_key#*-};;
      *) profile_band=; forgotten_ssid=$profile_key;;
    esac
    printf '%s\n' "$forgotten_ssid" | grep -qE '^([0-9a-f]{2}){1,32}$' || { echo 'usage: backend.sh forget <ssid-hex> | <band>-<ssid-hex>'; exit 1; }
    removed=0
    if [ -n "$profile_band" ]; then
      profile_file=$ROOT/profiles/$profile_band-$forgotten_ssid.conf
      if [ -f "$profile_file" ]; then rm -f "$profile_file"; removed=1; fi
    else
      profiles_dir=$ROOT/profiles
      for profile_file in "$profiles_dir"/[25]-"$forgotten_ssid".conf; do
        [ -f "$profile_file" ] || continue
        rm -f "$profile_file"; removed=1
      done
    fi
    [ "$removed" = 1 ] || { echo '没有这个已保存的 Wi-Fi'; exit 1; }
    if [ -f "$ROOT/last-wifi.conf" ] && [ "$(sed -n '1p' "$ROOT/last-wifi.conf")" = "$forgotten_ssid" ]; then rm -f "$ROOT/last-wifi.conf"; fi
    # 删的正是当前正在用的那条：立刻断开，并关掉自动连接（记录都没了，也没法再自动连它）。
    if [ "$(cat "$RUN/selected-ssid" 2>/dev/null || true)" = "$forgotten_ssid" ]; then
      rm -f "$ROOT/auto-connect" "$RUN/band-locked"
      stop_wait
      restore
      phase stopped
    fi
    remaining_profiles=0
    for profile in "$ROOT"/profiles/*.conf; do [ ! -f "$profile" ] || remaining_profiles=$((remaining_profiles+1)); done
    [ "$remaining_profiles" -gt 0 ] || rm -f "$ROOT/auto-connect"
    status;;
  start|start-boot)
    # 手动连接视为用户已选定上游，自动重连（start-boot）不动锁定，交给连上/断开去清。
    [ "$1" = start-boot ] || rm -f "$RUN/band-locked"
    [ "$1" = start-boot ] || rm -f "$RUN"/unusable-*
    # 用户重新连接：清掉上一次"连上了但没网"的提示。
    rm -f "$ROOT/paused-no-internet"
    if [ "$1" = start-boot ]; then [ -f "$ROOT/auto-connect" ] || exit 1; else rm -f "$ROOT/auto-connect"; fi
    chmod 700 "$ROOT/dhcp-hook.sh"
    [ -x "$ROOT/dhcp-hook.sh" ] || { rm -f "$ROOT/request.conf"; phase dhcp_hook_failed; exit 1; }
    [ -f "$ROOT/enabled" ] || { echo '请先打开中继器开关'; exit 1; }
    exec 6> "$RUN/control.lock"; lock_wait 6 30
    if [ "$1" = start-boot ]; then [ -f "$ROOT/auto-connect" ] || exit 1; fi
    exec 7> "$RUN/worker.lock"; flock -n 7 || { echo '正在连接中，请先断开当前连接再试'; exit 1; }; flock -u 7; exec 7>&-
    chmod 600 "$ROOT/request.conf"
    check || { rm -f "$ROOT/request.conf"; phase preflight_failed; exit 1; }
    nohup sh "$SELF" worker > "$RUN/worker.log" 2>&1 </dev/null 6>&- &
    # Let the detached shell open its files before the API/ADB parent exits.
    sleep 1
    echo started;;
  # 【2026-12-04 PORTAL】网页认证（酒店/商场/机场 WiFi）辅助命令
  #   portal-check        探测当前上行是否需要网页认证
  #                       输出 PORTAL|online / PORTAL|need_auth|<url> / PORTAL|offline
  #   portal-url          只输出认证页地址（无则空）
  #   portal-post <url> <params>
  #                       代用户提交认证表单，成功后自动等下一次探测判定
  portal-check)
    if [ ! -f "$RUN/lease" ]; then echo "PORTAL|offline"; exit 0; fi
    IF=$(cat "$RUN/interface" 2>/dev/null || echo "$IF")
    u=$ROOT/online-body
    rm -f "$RUN/online-body"
    if [ -x "$ROOT/u60-repeater-net" ] && "$ROOT/u60-repeater-net" --online-check 9>&- 8>&-; then
      echo "PORTAL|online"
    elif [ -s "$RUN/online-body" ]; then
      purl=$(portal_detect_url 2>/dev/null)
      echo "PORTAL|need_auth|$purl"
    else
      echo "PORTAL|offline"
    fi
    ;;
  portal-url)
    portal_detect_url 2>/dev/null
    ;;
  portal-post)
    paction="$2"; pparams="$3"
    [ -n "$paction" ] || paction=$(portal_detect_url 2>/dev/null)
    if [ -z "$paction" ]; then echo "PORTAL|failed|no_action"; exit 1; fi
    IF=$(cat "$RUN/interface" 2>/dev/null || echo "$IF")
    pcode=$(curl -sS --interface "$IF" --max-time 20 \
            -A 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120.0 Mobile' \
            -L --max-redirs 5 -e "$paction" --data "$pparams" \
            -o "$RUN/portal-post.out" -w '%{http_code}' 2>/dev/null)
    sleep 2
    rm -f "$RUN/online-body"
    if "$ROOT/u60-repeater-net" --online-check 9>&- 8>&-; then
      echo "PORTAL|passed|$pcode"
    else
      echo "PORTAL|failed|$pcode"
    fi
    ;;
  worker) worker;;
  time-sync) sync_clock;;

  stop) control disconnect;;
  restore) exec 9> "$RUN/worker.lock"; flock -n 9 || { echo '设备正在连接中，请先断开'; exit 1; }; restore "${2:-}" && phase stopped;;
  guard) guard "$2";;
  dns-sync) [ -f "$ROOT/enabled" ] && [ -f "$RUN/lease" ] && [ -f "$RUN/rules-owned" ] && resolver_start;;
  dns-guard) resolver_guard;;
  dhcp) dhcp "${2:-}";;
  *) echo 'usage: backend.sh enable|disable|band2|band5|scan|status|start|disconnect|resume|restore|profiles|profiles-json|forget'; exit 1;;
esac
