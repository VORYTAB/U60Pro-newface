#!/bin/sh
set -eu
ROOT=/data/plugins/u60-wifi-repeater
TARGET=/etc/init.d/u60-repeater-boot
if [ -e "$TARGET" ] && ! grep -Fq "$ROOT/boot.sh" "$TARGET"; then
  echo 'Boot service name is occupied' >&2
  exit 1
fi
sh -n "$ROOT/boot.sh"
cp "$ROOT/boot.init" "$TARGET"
chmod 755 "$TARGET"
chmod 700 "$ROOT/boot.sh" "$ROOT/install-boot.sh"
"$TARGET" enable
version=$(cat "$ROOT/version")
# 版本号之外还要看 boot.sh 的内容哈希：脚本被替换过就必须重启服务，
# 否则常驻循环还在跑旧代码（甚至是新旧混合的），行为会变得不可预测。
script_hash=$(sha256sum "$ROOT/boot.sh" | cut -d' ' -f1)
if [ "$(cat "$ROOT/boot-service-version" 2>/dev/null || true)" != "$version $script_hash" ]; then
  "$TARGET" stop
  mkdir -p /tmp/u60-wifi-repeater
  exec 9> /tmp/u60-wifi-repeater/boot.lock
  tries=0
  until flock -n 9; do
    tries=$((tries+1))
    [ "$tries" -lt 15 ] || { echo 'Boot service did not stop' >&2; exit 1; }
    sleep 1
  done
  flock -u 9
  exec 9>&-
  "$TARGET" start
  printf '%s %s\n' "$version" "$script_hash" > "$ROOT/boot-service-version"
  chmod 600 "$ROOT/boot-service-version"
fi
echo boot_service_installed
