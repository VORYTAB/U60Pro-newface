#!/bin/sh
# 写入中继连接请求：ssid 用 hex，密码走 base64 传参，PSK 由设备本机 openssl 计算。
# 用法: mkrequest.sh <ssid_hex> <pass_b64|-> <bssid> <freq> <open|wpa2>
set -eu
R=/data/plugins/u60-wifi-repeater
ssid_hex=${1:?}
pass_b64=${2:-}
bssid=${3:-}
freq=${4:-}
mode=${5:-wpa2}
case "$ssid_hex" in ''|*[!0-9a-f]*) echo bad_ssid; exit 1 ;; esac
[ ${#ssid_hex} -le 64 ] || { echo bad_ssid; exit 1; }
tmp=/tmp/u60-rl-pass.$$
trap 'rm -f "$tmp"' EXIT INT TERM
: > "$tmp"
if [ -n "$pass_b64" ] && [ "$pass_b64" != - ]; then
    printf '%s' "$pass_b64" | base64 -d > "$tmp" 2>/dev/null || : > "$tmp"
fi
plain=$(tr -d '\r\n' < "$tmp")
psk=OPEN
if [ "$mode" != open ]; then
    # openssl 3.x 输出大写 + 冒号分隔，wpa_supplicant 认小写 64hex
    psk=$(openssl kdf -keylen 32 -kdfopt digest:SHA1 \
        -kdfopt pass:"$plain" -kdfopt hexsalt:"$ssid_hex" \
        -kdfopt iter:4096 PBKDF2 2>/dev/null | tr -d ':\n' | tr 'A-F' 'a-f') || psk=
    [ ${#psk} -eq 64 ] || { echo psk_failed; exit 1; }
    printf '%s' "$psk" | grep -qE '^[0-9a-f]{64}$' || { echo psk_failed; exit 1; }
fi
printf '%s\n%s\n%s\n%s\n%s\n' "$ssid_hex" "$psk" "$bssid" "$freq" "$plain" > "$R/request.conf.next"
chmod 600 "$R/request.conf.next"
mv "$R/request.conf.next" "$R/request.conf"
echo ok
