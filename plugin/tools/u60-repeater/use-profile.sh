#!/bin/sh
# 用已保存的 profile 直接发起连接：把 5 行 profile 原样搬成 request.conf。
# profile 格式（backend.sh save_profile）：ssid_hex / psk / bssid / freq / passphrase
# 用法: use-profile.sh <band>-<ssid_hex>
set -eu
R=/data/plugins/u60-wifi-repeater
key=${1:?}
case "$key" in
    [25]-*) ;;
    *) echo bad_key; exit 1 ;;
esac
case "${key#*-}" in
    ''|*[!0-9a-f]*) echo bad_key; exit 1 ;;
esac
src=$R/profiles/$key.conf
[ -f "$src" ] || { echo missing_profile; exit 1; }
cp "$src" "$R/request.conf.next"
chmod 600 "$R/request.conf.next"
mv "$R/request.conf.next" "$R/request.conf"
echo ok
