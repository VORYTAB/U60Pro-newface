#!/bin/sh

DIR=/data/plugins/cpu-scheduler
BOOT=/data/ufi-tools/sdcard/ufi_tools_boot.sh
RC=/etc/rc.local
LINE='[ -x /data/plugins/cpu-scheduler/cpu-scheduler.sh ] && ( sleep 15; /data/plugins/cpu-scheduler/cpu-scheduler.sh start ) >/tmp/u60-cpu-scheduler-boot.log 2>&1 & # u60_cpu_scheduler'

chmod 755 "$DIR/cpu-scheduler.sh" "$DIR/uninstall.sh" 2>/dev/null

# Remove the legacy hook. This file is not executed on every UFI-TOOLS build.
if [ -f "$BOOT" ]; then
    grep -v -e 'U60 CPU scheduler delayed autostart' -e '/data/plugins/cpu-scheduler/cpu-scheduler.sh' "$BOOT" > "$BOOT.tmp" && {
        chmod 755 "$BOOT.tmp"
        mv "$BOOT.tmp" "$BOOT"
    }
fi

# rc.local is the firmware-controlled boot path and is executed reliably.
if [ -f "$RC" ] && ! grep -q 'u60_cpu_scheduler' "$RC"; then
    awk -v line="$LINE" '
        /^exit 0$/ && !done { print line; done=1 }
        { print }
        END { if (!done) print line }
    ' "$RC" > "$RC.tmp" && {
        chmod 755 "$RC.tmp"
        mv "$RC.tmp" "$RC"
    }
fi

"$DIR/cpu-scheduler.sh" start >/tmp/u60-cpu-scheduler.log 2>&1 &
echo installed
