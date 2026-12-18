#!/bin/sh

DIR=/data/plugins/cpu-scheduler
CTL=$DIR/cpu-scheduler.sh
BOOT=/data/ufi-tools/sdcard/ufi_tools_boot.sh
RC=/etc/rc.local
# Restore the exact governor and limits captured before installation.
[ -x "$CTL" ] && "$CTL" restore >/tmp/u60-cpu-scheduler-uninstall.log 2>&1

# Remove only this module's autostart lines, preserving all other plug-ins.
if [ -f "$BOOT" ]; then
    grep -v -e 'U60 CPU scheduler delayed autostart' -e '/data/plugins/cpu-scheduler/cpu-scheduler.sh' "$BOOT" > "$BOOT.tmp" && {
        chmod --reference="$BOOT" "$BOOT.tmp" 2>/dev/null || chmod 755 "$BOOT.tmp"
        mv "$BOOT.tmp" "$BOOT"
    }
fi

if [ -f "$RC" ]; then
    grep -v -e 'u60_cpu_scheduler' -e '/data/plugins/cpu-scheduler/cpu-scheduler.sh' "$RC" > "$RC.tmp" && {
        chmod 755 "$RC.tmp"
        mv "$RC.tmp" "$RC"
    }
fi

# Keep the web plug-in installed. It will show an Install button after the
# device-side backend and its autostart entry are removed.
rm -rf /data/plugins/cpu-scheduler
echo "uninstalled"
