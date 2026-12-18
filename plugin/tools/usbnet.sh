#!/bin/sh
# usbnet.sh — USB 网络开关（组/拆 ECM 网卡）
# on : 切源角色 + 组 ECM/GSI 复合组态，等待载波
# off: 回纯存储组态（U 盘 + ADB）
D=/data/plugins/u60pro-devui
SER=$(cat /sys/kernel/config/usb_gadget/g1/strings/0x409/serialnumber 2>/dev/null)

case "$1" in
on)
    echo "$$" > /tmp/u60-usbnet.pid
    # 源角色（对外供电 + device 数据角色）
    ubus -t 5 call zwrt_bsp.powerbank set '{"state":0}' >/dev/null 2>&1
    ubus -t 5 call zwrt_bsp.typec set '{"DR_Swap":"device","PR_Swap":"source"}' >/dev/null 2>&1
    sleep 1
    ubus -t 5 call zwrt_bsp.typec set '{"DR_Swap":"device"}' >/dev/null 2>&1
    sleep 1
    sh /sbin/usb/compositions/usb_switch 0x19d2 0x1405 ecm_gsi,mass_storage "$SER" >/dev/null 2>&1
    ;;
off)
    rm -f /tmp/u60-usbnet.pid
    sh /sbin/usb/compositions/usb_switch 0x19d2 0x1225 mass_storage "$SER" >/dev/null 2>&1
    ;;
*)
    echo "usage: $0 {on|off}" >&2
    exit 1
    ;;
esac
exit 0
