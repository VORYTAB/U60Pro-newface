#!/bin/sh
# U60Pro新面孔 — Wi-Fi 中继（uplink）守护
# 设备加入既有 Wi-Fi 作为上网链路，热点 / LAN / DHCP 保持不变；上游断网自动回落蜂窝。
#
# 移植自 acloudpeng/U60Pro-OpenUI agent/src/wifi_uplink.rs（MIT），按本机环境适配：
#   * 本机无 python/jq/socat，wpa_cli 控制 wpa_supplicant，openssl kdf 算 WPA2 PSK
#   * 在线检测用 curl --interface（等价 SO_BINDTODEVICE）
#   * 本机 Clash 是 mihomo 插件：UDP mark=0x162 / rule 8999 / table 2022，DNS 排除用它
#
# 用法：
#   sh uplink.sh start          # 后台启动守护（单实例）
#   sh uplink.sh stop           # 停止并清理接口/规则/链
#   sh uplink.sh status         # 打印当前状态
#   sh uplink.sh apply          # 立即套用一次（供屏幕/看门狗触发）
#
# 配置 /data/local/tmp/openui-uplink/config（0600，目录 0700）：
#   enabled=0|1
#   net=<ssid>|<security>|<password>      # 一行一个，顺序即优先级；open 密码留空
#   security = open | wpa2 | wpa3 | wpa2_wpa3
#
# 全程只写自有链/表/规则，不碰 UCI、init.d、原厂链和主路由。重启不启用则全部消失。

set -u

IFACE=ou-sta0
LAN_IF=br-lan
CONF=/data/local/tmp/openui-uplink/config
RUN=/tmp/openui-uplink
CTRL=$RUN/ctrl
PIDF=$RUN/pid
LOGF=$RUN/log
LEASEF=$RUN/lease

TABLE=10431
PRIO_SOURCE=10429
PRIO_MAIN=10430
PRIO_ALL=10431
PREFIX=OUUP
TUNNEL_MARKS=0x162          # 本机 mihomo 的 UDP mark（见 /data/plugins/mihomo/mm.sh）
CHECK_EVERY=10
PASSES_TO_JOIN=2
FAILS_TO_DROP=3
RELEASE_AFTER=15

mkdir -p "$RUN" "$CTRL" 2>/dev/null
chmod 700 "$RUN" 2>/dev/null
mkdir -p "$(dirname "$CONF")" 2>/dev/null
chmod 700 "$(dirname "$CONF")" 2>/dev/null
[ -f "$CONF" ] && chmod 600 "$CONF" 2>/dev/null

glog() { echo "$(date '+%F %T') $*" >> "$LOGF"; [ "$(wc -c < "$LOGF" 2>/dev/null || echo 0)" -gt 65536 ] && tail -c 32768 "$LOGF" > "$LOGF.n" && mv "$LOGF.n" "$LOGF"; return 0; }

# ---- 十六进制工具（busybox od 无 -tx1 格式串，用 -An -v 再去空格）----
hex() { printf '%s' "$1" | od -An -v -tx1 | tr -d ' \n'; }

# ---- WPA2 PSK = PBKDF2-HMAC-SHA1(ssid, 4096, 32B)。openssl 3.x 一条命令，规避引号/# 注入 ----
wpa_psk() {
    openssl kdf -keylen 32 -kdfopt digest:SHA1 \
        -kdfopt pass:"$1" -kdfopt hexsalt:"$(hex "$2")" \
        -kdfopt iter:4096 PBKDF2 2>/dev/null | tr -d ':\n'
}

# ---- 配置读取：返回 0 并输出 enabled；net 行逐条交给调用方处理 ----
read_conf_enabled() {
    [ -f "$CONF" ] || return 1
    v=$(sed -n 's/^enabled=//p' "$CONF" | tail -1)
    [ "$v" = "1" ]
}

# ---- wpa_supplicant 配置（ssid/SAE 密码写 hex，WPA2 写 64hex PSK）----
gen_wpa_conf() {
    out="ctrl_interface=$CTRL
update_config=0
ap_scan=1
"
    i=0
    total=0
    while IFS= read -r l; do
        [ "${l#net=}" != "$l" ] && total=$((total + 1))
    done < "$CONF"
    while IFS= read -r l; do
        case "$l" in net=*) ;; *) continue ;; esac
        rec=${l#net=}
        ssid=${rec%%|*}; rest=${rec#*|}
        sec=${rest%%|*}; pass=${rest#*|}
        [ "$rest" = "$sec" ] && pass=
        i=$((i + 1))
        out="$out
network={
	ssid=$(hex "$ssid")
	id_str=\"ou$i\"
	priority=$((total - i + 1))
"
        case "$sec" in
            open) out="$out	key_mgmt=NONE
" ;;
            wpa2|wpa2_wpa3)
                if [ ${#pass} -eq 64 ]; then psk=$pass; else psk=$(wpa_psk "$pass" "$ssid"); fi
                out="$out	key_mgmt=WPA-PSK
	psk=$psk
" ;;
            wpa3) out="$out	key_mgmt=SAE
	ieee80211w=2
	sae_password=$(hex "$pass")
" ;;
        esac
        out="$out}
"
    done < "$CONF"
    printf '%s' "$out"
}

# ---- udhcpc hook：地址不带前缀路由（子网只在上行表），lease 落盘 ----
write_dhcp_hook() {
    cat > "$RUN/dhcp.sh" <<'EOF'
#!/bin/sh
L=/tmp/openui-uplink/lease
case "$1" in
deconfig)
 ip -4 addr flush dev "$interface"
 rm -f "$L"
 ;;
bound|renew)
 m=${mask:-$subnet}
 cur=$(ip -4 -o addr show dev "$interface" | awk '{print $4}' | cut -d/ -f1)
 if [ "$cur" != "$ip" ]; then
  ip -4 addr flush dev "$interface"
  ip -4 addr add "$ip/$m" dev "$interface" noprefixroute
 fi
 printf 'ip=%s\nmask=%s\nrouter=%s\ndns=%s\n' "$ip" "$m" "${router%% *}" "$dns" > "$L.tmp" && mv "$L.tmp" "$L"
 ;;
esac
exit 0
EOF
    chmod 700 "$RUN/dhcp.sh"
}

iface_exists() { [ -d "/sys/class/net/$IFACE" ]; }

phy_of() {
    # iw dev 输出：phy#N 头 + Interface 行。返回承载热点的 phy（连读两轮一致才用）。
    iw dev 2>/dev/null | awk '
      /^phy#/ { phy=$1; sub("#","",phy) }
      /Interface/ { iface=$2 }
      /type AP/ { print phy; exit }
    '
}

create_iface() {
    p1=$(phy_of); p2=$(phy_of)
    [ -n "$p1" ] && [ "$p1" = "$p2" ] || { glog "uplink: Wi-Fi 无线电未就绪（phy 两轮不一致）"; return 1; }
    phy=$p1
    iw phy "$phy" interface add "$IFACE" type managed 2>/dev/null || {
        glog "uplink: 建 $IFACE 失败（phy=$phy）"; return 1; }
    # 与热点同 MAC 时改成 locally-administered 变体
    own=$(cat /sys/class/net/$IFACE/address 2>/dev/null)
    for ap in $(iw dev 2>/dev/null | awk '/Interface/{i=$2} /type AP/{print i}'); do
        a=$(cat /sys/class/net/$ap/address 2>/dev/null)
        [ "$a" = "$own" ] && {
            b=$(printf '%s' "$own" | tr ':' ' ')
            set -- $b
            o1=$((0x$1 | 0x02)); o6=$((0x$6 ^ 0x5a))
            mac=$(printf '%02x:%s:%s:%s:%s:%02x' "$o1" "$2" "$3" "$4" "$5" "$o6")
            ip link set "$IFACE" address "$mac" 2>/dev/null
        }
    done
    echo 1 > /proc/sys/net/ipv6/conf/$IFACE/disable_ipv6 2>/dev/null
    echo 2 > /proc/sys/net/ipv4/conf/$IFACE/rp_filter 2>/dev/null
    ip link set "$IFACE" up 2>/dev/null
}

delete_iface() { iface_exists && iw dev "$IFACE" del 2>/dev/null; }

wpa() { wpa_cli -p "$CTRL" -i "$IFACE" "$@" 2>/dev/null; }

supplicant_alive() { [ -n "$(pgrep -f "wpa_supplicant.*$IFACE" 2>/dev/null)" ]; }

# 本机 busybox 无 pkill：用 pgrep 收集 pid 再逐个 kill
pids_of() { pgrep -f "$1" 2>/dev/null; }
kill_pat() {
    for p in $(pids_of "$1"); do [ "$p" = "$$" ] || kill "$p" 2>/dev/null; done
}

start_supplicant() {
    gen_wpa_conf > "$RUN/wpa.conf"
    chmod 600 "$RUN/wpa.conf"
    rm -f "$CTRL/$IFACE"
    if supplicant_alive; then wpa RECONFIGURE >/dev/null 2>&1; return 0; fi
    wpa_supplicant -i "$IFACE" -D nl80211 -c "$RUN/wpa.conf" >> "$LOGF" 2>&1 &
    sleep 1
}

stop_supplicant() { kill_pat "wpa_supplicant.*$IFACE"; }

dhcp_alive() { [ -n "$(pgrep -f "udhcpc.*$IFACE" 2>/dev/null)" ]; }

start_dhcp() {
    dhcp_alive && return 0
    udhcpc -f -R -i "$IFACE" -s "$RUN/dhcp.sh" -t 4 -T 3 -A 5 >> "$LOGF" 2>&1 &
}
stop_dhcp() { kill_pat "udhcpc.*$IFACE"; }

# ---- lease 解析：ip= / mask= / router= / dns= ----
read_lease() {
    [ -f "$LEASEF" ] || return 1
    ip=$(sed -n 's/^ip=//p' "$LEASEF")
    mask=$(sed -n 's/^mask=//p' "$LEASEF")
    router=$(sed -n 's/^router=//p' "$LEASEF")
    [ -n "$ip" ] && [ -n "$router" ] || return 1
    case "$mask" in ''|*[!0-9.]*) prefix=0 ;;
        *.*)
            # 点分掩码 → 前缀长度
            set -- $(printf '%s' "$mask" | tr '.' ' ')
            prefix=0
            for o in "$1" "$2" "$3" "$4"; do
                v=$o; c=0
                while [ "$v" -gt 0 ]; do c=$((c + (v & 1))); v=$((v >> 1)); done
                prefix=$((prefix + c))
            done
            ;;
        *) prefix=$mask ;;
    esac
    [ "$prefix" -ge 8 ] && [ "$prefix" -le 30 ] || return 1
}

# ---- LAN 网段重叠检测（本机 192.168.x.x/24）----
overlaps_lan() {
    # $1=ip $2=prefix；和 br-lan 的 scope link 网段比
    lan=$(ip -4 -o route show dev "$LAN_IF" scope link 2>/dev/null | head -1 | awk '{print $1}')
    [ -n "$lan" ] || return 1
    lnet=${lan%/*}; lpref=${lan#*/}
    # 取两者较短前缀做掩码比较
    p=$prefix; [ "$lpref" -lt "$p" ] && p=$lpref
    mask=$((0xffffffff << (32 - p) & 0xffffffff))
    ip2i() { set -- $(printf '%s' "$1" | tr '.' ' '); echo $(( ($1 << 24) | ($2 << 16) | ($3 << 8) | $4 )); }
    [ $(( $(ip2i "$1") & mask )) = $(( $(ip2i "$lnet") & mask )) ]
}

# ---- 防火墙链（OUUP_IN/FWD/NAT/MSS/DNS/OUT/V6，hook 到 built-in 首位）----
firewall_script() {
    cat <<EOF
set -eu
iptables -w 2 -t filter -N ${PREFIX}_IN 2>/dev/null || iptables -w 2 -t filter -F ${PREFIX}_IN
iptables -w 2 -t filter -N ${PREFIX}_FWD 2>/dev/null || iptables -w 2 -t filter -F ${PREFIX}_FWD
iptables -w 2 -t nat -N ${PREFIX}_NAT 2>/dev/null || iptables -w 2 -t nat -F ${PREFIX}_NAT
iptables -w 2 -t mangle -N ${PREFIX}_MSS 2>/dev/null || iptables -w 2 -t mangle -F ${PREFIX}_MSS
iptables -w 2 -t nat -N ${PREFIX}_DNS 2>/dev/null || iptables -w 2 -t nat -F ${PREFIX}_DNS
iptables -w 2 -t nat -N ${PREFIX}_OUT 2>/dev/null || iptables -w 2 -t nat -F ${PREFIX}_OUT
ip6tables -w 2 -N ${PREFIX}_V6 2>/dev/null || ip6tables -w 2 -F ${PREFIX}_V6
iptables -w 2 -A ${PREFIX}_IN -i $IFACE -m conntrack --ctstate RELATED,ESTABLISHED -j ACCEPT
iptables -w 2 -A ${PREFIX}_IN -i $IFACE -p udp --sport 67 --dport 68 -j ACCEPT
iptables -w 2 -A ${PREFIX}_IN -i $IFACE -j DROP
iptables -w 2 -A ${PREFIX}_FWD -i $LAN_IF -o $IFACE -j ACCEPT
iptables -w 2 -A ${PREFIX}_FWD -i $IFACE -o $LAN_IF -m conntrack --ctstate RELATED,ESTABLISHED -j ACCEPT
iptables -w 2 -A ${PREFIX}_FWD -i $IFACE -j DROP
iptables -w 2 -t nat -A ${PREFIX}_NAT -o $IFACE -j MASQUERADE
iptables -w 2 -t mangle -A ${PREFIX}_MSS -o $IFACE -p tcp --tcp-flags SYN,RST SYN -j TCPMSS --clamp-mss-to-pmtu
iptables -w 2 -t filter -C INPUT -j ${PREFIX}_IN 2>/dev/null || iptables -w 2 -t filter -I INPUT 1 -j ${PREFIX}_IN
iptables -w 2 -t filter -C FORWARD -j ${PREFIX}_FWD 2>/dev/null || iptables -w 2 -t filter -I FORWARD 1 -j ${PREFIX}_FWD
iptables -w 2 -t nat -C POSTROUTING -j ${PREFIX}_NAT 2>/dev/null || iptables -w 2 -t nat -I POSTROUTING 1 -j ${PREFIX}_NAT
iptables -w 2 -t mangle -C FORWARD -j ${PREFIX}_MSS 2>/dev/null || iptables -w 2 -t mangle -I FORWARD 1 -j ${PREFIX}_MSS
iptables -w 2 -t nat -C PREROUTING -j ${PREFIX}_DNS 2>/dev/null || iptables -w 2 -t nat -I PREROUTING 1 -j ${PREFIX}_DNS
iptables -w 2 -t nat -C OUTPUT -j ${PREFIX}_OUT 2>/dev/null || iptables -w 2 -t nat -I OUTPUT 1 -j ${PREFIX}_OUT
ip6tables -w 2 -C FORWARD -j ${PREFIX}_V6 2>/dev/null || ip6tables -w 2 -I FORWARD 1 -j ${PREFIX}_V6
EOF
}

cleanup_script() {
    cat <<EOF
while iptables -w 2 -t filter -C INPUT -j ${PREFIX}_IN 2>/dev/null; do iptables -w 2 -t filter -D INPUT -j ${PREFIX}_IN || break; done
while iptables -w 2 -t filter -C FORWARD -j ${PREFIX}_FWD 2>/dev/null; do iptables -w 2 -t filter -D FORWARD -j ${PREFIX}_FWD || break; done
while iptables -w 2 -t nat -C POSTROUTING -j ${PREFIX}_NAT 2>/dev/null; do iptables -w 2 -t nat -D POSTROUTING -j ${PREFIX}_NAT || break; done
while iptables -w 2 -t mangle -C FORWARD -j ${PREFIX}_MSS 2>/dev/null; do iptables -w 2 -t mangle -D FORWARD -j ${PREFIX}_MSS || break; done
while iptables -w 2 -t nat -C PREROUTING -j ${PREFIX}_DNS 2>/dev/null; do iptables -w 2 -t nat -D PREROUTING -j ${PREFIX}_DNS || break; done
while iptables -w 2 -t nat -C OUTPUT -j ${PREFIX}_OUT 2>/dev/null; do iptables -w 2 -t nat -D OUTPUT -j ${PREFIX}_OUT || break; done
while ip6tables -w 2 -C FORWARD -j ${PREFIX}_V6 2>/dev/null; do ip6tables -w 2 -D FORWARD -j ${PREFIX}_V6 || break; done
for c in ${PREFIX}_IN ${PREFIX}_FWD ${PREFIX}_NAT ${PREFIX}_MSS ${PREFIX}_DNS ${PREFIX}_OUT; do
  iptables -w 2 -t filter -F \$c 2>/dev/null || true; iptables -w 2 -t nat -F \$c 2>/dev/null || true; iptables -w 2 -t mangle -F \$c 2>/dev/null || true
  iptables -w 2 -t filter -X \$c 2>/dev/null || true; iptables -w 2 -t nat -X \$c 2>/dev/null || true; iptables -w 2 -t mangle -X \$c 2>/dev/null || true
done
ip6tables -w 2 -F ${PREFIX}_V6 2>/dev/null || true; ip6tables -w 2 -X ${PREFIX}_V6 2>/dev/null || true
while ip -4 rule del priority $PRIO_SOURCE 2>/dev/null; do :; done
while ip -4 rule del priority $PRIO_MAIN 2>/dev/null; do :; done
while ip -4 rule del priority $PRIO_ALL 2>/dev/null; do :; done
ip -4 route flush table $TABLE 2>/dev/null || true
EOF
}

apply_firewall() { firewall_script | sh 2>> "$LOGF"; }
apply_cleanup() { cleanup_script | sh 2>> "$LOGF"; }

lease_routes() {
    # $1=ip $2=prefix $3=router
    ip -4 route flush table $TABLE 2>/dev/null
    ip -4 route replace "$1/$2" dev "$IFACE" src "$1" table "$TABLE" 2>/dev/null
    ip -4 route replace default via "$3" dev "$IFACE" src "$1" table "$TABLE" 2>/dev/null
    while ip -4 rule del priority $PRIO_SOURCE 2>/dev/null; do :; done
    ip -4 rule add priority $PRIO_SOURCE from "$1" table "$TABLE"
}

go_online() {
    # $1=ip $2=prefix $3=router；DNS 排除本机 Clash 打 mark 的流量，其余 redirect 到上游 resolver
    dns=$(sed -n 's/^dns=//p' "$LEASEF" | awk '{print $1}')
    [ -z "$dns" ] && dns=223.5.5.5
    while ip -4 rule del priority $PRIO_MAIN 2>/dev/null; do :; done
    while ip -4 rule del priority $PRIO_ALL 2>/dev/null; do :; done
    ip -4 rule add priority $PRIO_MAIN table main suppress_prefixlength 0
    ip -4 rule add priority $PRIO_ALL table "$TABLE"
    iptables -w 2 -t nat -F ${PREFIX}_DNS 2>/dev/null
    iptables -w 2 -t nat -F ${PREFIX}_OUT 2>/dev/null
    ip6tables -w 2 -F ${PREFIX}_V6 2>/dev/null
    for p in udp tcp; do
        iptables -w 2 -t nat -A ${PREFIX}_DNS -i "$LAN_IF" -m mark --mark 0/$TUNNEL_MARKS -p $p --dport 53 -j DNAT --to-destination "$dns" 2>/dev/null
        iptables -w 2 -t nat -A ${PREFIX}_OUT -o "$IFACE" ! -d "$dns" -p $p --dport 53 -j DNAT --to-destination "$dns" 2>/dev/null
    done
    ip6tables -w 2 -A ${PREFIX}_V6 -i "$LAN_IF" -o "$LAN_IF" -j RETURN 2>/dev/null
    ip6tables -w 2 -A ${PREFIX}_V6 -i "$LAN_IF" -j REJECT 2>/dev/null
}

go_offline() {
    while ip -4 rule del priority $PRIO_MAIN 2>/dev/null; do :; done
    while ip -4 rule del priority $PRIO_ALL 2>/dev/null; do :; done
    iptables -w 2 -t nat -F ${PREFIX}_DNS 2>/dev/null
    iptables -w 2 -t nat -F ${PREFIX}_OUT 2>/dev/null
    ip6tables -w 2 -F ${PREFIX}_V6 2>/dev/null
}

# ---- 在线检测：从上行地址绑定 curl 打公共 DNS 的 HTTP 端点（纯 IP，不需 DNS）----
probe() {
    # 返回 0=在线；1=portal（需要网页登录）；2=不可达
    a=$(curl --interface "$IFACE" --max-time 3 -s "http://223.5.5.5/resolve?name=www.taobao.com&type=1" 2>/dev/null)
    if printf '%s' "$a" | grep -q '"Status":0'; then return 0; fi
    b=$(curl --interface "$IFACE" --max-time 3 -s "http://119.29.29.29/d?dn=www.taobao.com" 2>/dev/null)
    if printf '%s' "$b" | grep -qE '^[0-9.]+([;,][0-9.]+)*[[:space:]]*$'; then return 0; fi
    if [ -n "$a$b" ]; then return 1; fi
    return 2
}

state_write() { printf '%s\n' "$1" > "$RUN/state"; }

# ---- 主状态机（每 3s 一步）----
step() {
    if ! read_conf_enabled; then
        if iface_exists || supplicant_alive || dhcp_alive; then stop_all; fi
        state_write off
        return 0
    fi
    if ! iface_exists; then
        if ! create_iface; then state_write unavailable; return 0; fi
        apply_firewall
        write_dhcp_hook
        glog "uplink: 客户端接口 $IFACE 已建立"
    fi
    start_supplicant
    wpa_state=$(wpa status | sed -n 's/^wpa_state=//p')
    if [ "$wpa_state" != "COMPLETED" ]; then
        go_offline
        state_write connecting
        return 0
    fi
    start_dhcp
    read_lease || { state_write obtaining_ip; return 0; }
    if overlaps_lan "$ip" "$prefix"; then
        go_offline
        state_write no_internet
        glog "uplink: 上游网段 $ip/$prefix 与 LAN 重叠，拒绝"
        return 0
    fi
    # lease 变了就重建源路由
    if [ ! -f "$RUN/curlease" ] || ! cmp -s "$RUN/curlease" "$LEASEF"; then
        go_offline
        lease_routes "$ip" "$prefix" "$router"
        cp "$LEASEF" "$RUN/curlease"
        passes=0; fails=0
    fi
    # 在线判定（2 成 3 败）
    if [ "${last_check:-0}" -le $(( $(date +%s) - CHECK_EVERY )) ]; then
        last_check=$(date +%s)
        probe; prc=$?
        if [ $prc -eq 0 ]; then passes=$((passes + 1)); fails=0; else passes=0; fails=$((fails + 1)); fi
    fi
    if [ "${online:-0}" = 1 ]; then
        [ $fails -lt $FAILS_TO_DROP ] || { online=0; go_offline; glog "uplink: 上游断网，回落蜂窝"; }
    else
        [ $passes -ge $PASSES_TO_JOIN ] && { online=1; go_online "$ip" "$prefix" "$router"; glog "uplink: 流量走 Wi-Fi（gateway $router）"; }
    fi
    if [ "$online" = 1 ]; then state_write "online"
    elif [ $fails -gt 0 ]; then state_write no_internet
    else state_write checking; fi
}

stop_all() {
    stop_dhcp
    stop_supplicant
    go_offline
    while ip -4 rule del priority $PRIO_SOURCE 2>/dev/null; do :; done
    ip -4 route flush table $TABLE 2>/dev/null
    ip -4 addr flush dev "$IFACE" 2>/dev/null
    delete_iface
    apply_cleanup
    rm -f "$RUN/curlease" "$LEASEF" "$RUN/wpa.conf"
    state_write off
}

case "${1:-}" in
    stop) stop_all; exit 0 ;;
    status)
        echo "state=$(cat "$RUN/state" 2>/dev/null || echo off)"
        echo "enabled=$(sed -n 's/^enabled=//p' "$CONF" 2>/dev/null | tail -1)"
        iface_exists && { echo "iface=$IFACE"; ip -4 -o addr show dev "$IFACE" 2>/dev/null | awk '{print "addr="$4}'; }
        [ -f "$LEASEF" ] && cat "$LEASEF"
        ip rule | grep -E "$PRIO_SOURCE|$PRIO_MAIN|$PRIO_ALL" || true
        exit 0 ;;
    apply) step; exit 0 ;;
    start)
        # 单实例
        if [ -f "$PIDF" ]; then
            old=$(cat "$PIDF" 2>/dev/null)
            [ -n "$old" ] && kill -0 "$old" 2>/dev/null && { echo "uplink already running (pid $old)"; exit 0; }
        fi
        echo $$ > "$PIDF"
        write_dhcp_hook
        # 启动时先清掉上一份代理留下的在线规则，等自己的检测通过再接管
        go_offline
        state_write off
        while true; do step; sleep 3; done
        ;;
    *) echo "usage: $0 start|stop|status|apply"; exit 2 ;;
esac
