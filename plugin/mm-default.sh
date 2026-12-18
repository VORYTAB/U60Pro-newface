#!/bin/sh
# U60Pro新面孔 — 遥望（mihomo）默认配置恢复
# 默认配置始终保留一份（config.yaml.default），即使用户手动添加订阅、改配置也不会被覆盖。
# 此功能不在屏幕界面显示，仅供高级后台插件「恢复默认配置」调用。
#
# 用法：
#   sh mm-default.sh restore     # 备份现网 config.yaml 后恢复默认，并重启遥望
#   sh mm-default.sh status      # 打印默认配置是否存在 + 当前 config 摘要

set -u
MM=/data/plugins/mihomo
DEF="$MM/config.yaml.default"
CUR="$MM/config.yaml"
MMSH="$MM/mm.sh"

case "${1:-restore}" in
  status)
    if [ -f "$DEF" ]; then
      echo "default=present"
      echo "def_size=$(wc -c < "$DEF" 2>/dev/null)"
    else
      echo "default=missing"
    fi
    if [ -f "$CUR" ]; then
      echo "cur=present"
      echo "cur_size=$(wc -c < "$CUR" 2>/dev/null)"
    else
      echo "cur=missing"
    fi
    exit 0
    ;;
  restore)
    [ -f "$DEF" ] || { echo "默认配置不存在：$DEF"; exit 1; }
    [ -f "$CUR" ] && cp -f "$CUR" "$CUR.bak.$(date +%s)" 2>/dev/null
    cp -f "$DEF" "$CUR"
    chmod 600 "$CUR" 2>/dev/null
    if [ -x "$MMSH" ]; then
      (sh "$MMSH" restart >/dev/null 2>&1) >/dev/null 2>&1 &
    fi
    echo "restored"
    exit 0
    ;;
  *)
    echo "用法: mm-default.sh restore|status"
    exit 1
    ;;
esac
