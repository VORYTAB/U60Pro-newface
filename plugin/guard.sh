#!/bin/sh
# Boot hand-over + watchdog for the custom screen UI.
# start.sh stops the vendor UI (which stays *enabled* for early panel bring-up)
# and starts ours. If ours dies it is restarted; after 3 deaths the panel is
# handed back to the vendor UI so the screen is never left dark.
# Pause (e.g. while swapping the binary): touch /tmp/u60pro-devui-pause
D=/data/plugins/u60pro-devui
# single instance: rc.local may be re-run; a second watchdog could start a second UI
PIDF=/tmp/u60pro-guard.pid
if [ "$1" != charge ]; then
old=$(cat $PIDF 2>/dev/null)
if [ -n "$old" ] && [ "$old" != $$ ] && kill -0 "$old" 2>/dev/null && grep -q "u60pro-devui/guard.sh" /proc/$old/cmdline 2>/dev/null; then
    exit 0
fi
echo $$ > $PIDF
fi
# 2333 面板关了「开机自动运行」：本次开机第一次起看门狗时屏幕先交给系统桌面，之后可在面板随时切回
if [ "$1" != charge ] && [ ! -f /tmp/u60pro-booted ]; then
    touch /tmp/u60pro-booted
    [ -f $D/noboot ] && touch $D/vendor-ui
fi
L=/tmp/u60pro-guard.log
glog() {   # 日志在内存盘上，超过 64K 只留后半
    echo "$(date '+%F %T') $*" >> $L
    [ "$(wc -c < $L)" -gt 65536 ] && tail -c 32768 $L > $L.n && mv $L.n $L
    return 0
}
# 屏幕进程：comm 是 u60pro-devui 的进程（relayd/devupd 软链的 comm 是软链名，不会认错；busybox pidof 会认错）。
# 先看 pid 文件，失效再扫 /proc：老版本不写 pid 文件。read 是内建命令，扫一遍不额外起进程
ui_pids() {
    p=$(cat /tmp/u60pro-devui.pid 2>/dev/null)
    if [ -n "$p" ] && read -r c 2>/dev/null < /proc/$p/comm && [ "$c" = u60pro-devui ]; then echo "$p"; return 0; fi
    for d in /proc/[0-9]*; do read -r c 2>/dev/null < $d/comm && [ "$c" = u60pro-devui ] && echo "${d#/proc/}"; done
    return 0
}
ui_alive() { [ -n "$(ui_pids)" ]; }
# 我们自己的私有 datad 在不在（别的工具装的 datad 也叫 zwrt-datad，不能用 pidof）
datad_alive() {
    p=$(cat /tmp/u60-datad.pid 2>/dev/null)
    [ -n "$p" ] && tr '\0' ' ' 2>/dev/null < /proc/$p/cmdline | grep -q "$D/datad/zwrt-datad"
}
# 屏幕端「一键更新」桥是否在跑（pid 文件 + cmdline 双重确认，防 pid 复用误判）
nfupd_alive() {
    p=$(cat /tmp/u60pro-nfupd.pid 2>/dev/null)
    [ -n "$p" ] && kill -0 "$p" 2>/dev/null \
        && tr '\0' ' ' 2>/dev/null < /proc/$p/cmdline | grep -q "u60pro-nfupd"
}
# 【v0.3.9.5 DTAP】双击点亮屏幕程序是否在跑（pid 文件 + cmdline 双重确认）
# 注意：dtap 自带单实例保护（进程启动时读 /tmp/u60-dtap.pid），这里若误判会导致
# 反复拉起，但由于 dtap 第二次启动会自行退出，实际不会产生多实例。
dtap_alive() {
    p=$(cat /tmp/u60-dtap.pid 2>/dev/null)
    [ -n "$p" ] && kill -0 "$p" 2>/dev/null \
        && tr '\0' ' ' 2>/dev/null < /proc/$p/cmdline | grep -q "dtap"
}

# 电池与充电（屏幕设置存在 devui.conf：ds 直供电开关，chg_cap 充电上限 %，chg_cur 限流 mA，0 = 关）。
# 直供电开：插着电时先充到充电上限，到了就让电池停住（不充不放），设备用充电器的电；
#   电量低于上限就接着充。上限选「关」= 不充，电池停在当前电量。
# 直供电关：不插手（限流设置除外），也不和别的直供电插件抢。
# 不用原厂直供电模式：它会让电池给设备供电、放到 40%~60% 再充，来回耗电池。直供电开着时别处打开的原厂直供电会被关掉。
# 控制序列（同 UFI-TOOLS 直供电插件实测）：
#   停住：zte_adsp_chg_state_debug 写 2（1 秒内停充），restrict_cur 0 + restrict_chg 1（原厂驱动会自己发 1→4 恢复，有限流才停得住）
#   恢复：restrict_chg 0 + restrict_cur 1000000，插着电再写 1、4（芯片才真正接着充）
#   效果按电池电流看（current_now，充电为正）：停住时超过 200mA 重发；恢复后不进电重发，最多 3 次
CHGMARK=$D/chgcap.dps                # 老版本到上限开的原厂直供电（升级后关掉一次）
HOLDMARK=$D/chgcap.hold              # 现在电池停着（到了上限 / 上限关），内容是停住时的上限
DSUSER=/tmp/u60-chgcap-user          # 老版本：别处开的原厂直供电换成这里的（现已不用，清掉）
OURS=/tmp/u60-chg-ours               # 充电节点是我们改的（停住 / 限流）：关掉后只还原一次
KICK=/tmp/u60-chg-kick               # 恢复充电后的复查：次数 时刻
QB=/sys/class/qcom-battery
CHGST=$QB/zte_adsp_chg_state_debug
dps_on()  { ubus -t 3 call zwrt_bsp.charger list 2>/dev/null | grep -q '"direct_power_supply_mode": "enable"'; }
dps_set() { ubus -t 3 call zwrt_bsp.charger set "{\"direct_power_supply_mode\":\"$1\"}" >/dev/null 2>&1; }
# 插着充电器：原厂直供电放电期间 usb/online 是 0（输入暂停），charger_zte/present_mbb 还是 1；
# 在给手机等外设供电（Type-C 是 source）不算
plugged() {
    r=; read -r r 2>/dev/null < /sys/class/typec/port0/power_role
    case $r in *'[source]'*) return 1 ;; esac
    v=0; read -r v 2>/dev/null < /sys/class/power_supply/usb/online; [ "$v" = 1 ] && return 0
    v=0; read -r v 2>/dev/null < /sys/class/power_supply/charger_zte/present_mbb; [ "$v" = 1 ]
}
# 别的直供电插件（UFI-TOOLS「直供电与电池监控」）在跑：充电节点交给它，我们不碰
# 【修复】UFI-TOOLS 的「直供电与电池监控」实际把 pid 写在 /data/plugins/battery_monitor/monitor.pid，
# 旧代码只查 /var/run/battery_monitor.lock/pid（不存在），导致永远认不出它在跑，
# 两边抢 restrict_chg 节点：我们刚停充它立刻放开，屏幕上一直显示在充/像直供。
# 现在兼容两处路径，并用 pid 存活 + 进程名双重确认。
other_ctl() {
    for f in /var/run/battery_monitor.lock/pid /data/plugins/battery_monitor/monitor.pid; do
        o=; read -r o 2>/dev/null < "$f"
        case $o in ''|*[!0-9]*) continue ;; esac
        [ -d "/proc/$o" ] || continue
        grep -qa battery_monitor "/proc/$o/cmdline" 2>/dev/null && return 0
    done
    return 1
}
chg_resume() {   # 恢复充电：插着电才发 1→4
    echo 0 > $QB/restrict_chg; echo 1000000 > $QB/restrict_cur
    plugged && { echo 1 > $CHGST; echo 4 > $CHGST; } 2>/dev/null
}
charge_apply() { ( flock 7; charge_apply_locked ) 7>/tmp/u60-charge.lock; return 0; }   # 看门狗和屏幕可能同时调
charge_apply_locked() {
    cap=0; cur=0; ds=; gap=
    while IFS='=' read -r k v; do
        case $v in ''|*[!0-9]*) continue ;; esac
        case $k in chg_cap) cap=$v ;; chg_cur) cur=$v ;; ds) ds=$v ;; ds_gap) gap=$v ;; esac
    done < $D/devui.conf 2>/dev/null
    # ds_gap：直供电「充满后回落多少个百分点才恢复充电」的自定义回差（0~20，默认 1）。
    # 用户要求可自定义：充到上限后电池停住，掉到 (充满线 - gap) 才重新充电。
    [ -z "$gap" ] && gap=1
    [ "$gap" -gt 20 ] && gap=20
    [ "$cap" -gt 100 ] && cap=100
    [ "$cap" -eq 0 ] && cap=100
    [ "$cap" -gt 0 ] && [ "$cap" -lt 60 ] && cap=60   # 上限 60~100，100 = 不限制
    [ -n "$ds" ] || { { [ "$cap" -gt 0 ] && [ "$cap" -lt 100 ]; } && ds=1 || ds=0; }   # 老设置：设了上限(<100)的当作开
    # 【2026-12-05 直供电不起作用 修复】同步「屏幕直供开关的显示状态」。
    # 屏幕程序（u60pro-devui 二进制）的直供开关显示/点击判定（0x427a40→0x41ff18）
    # 读的是 /data/plugins/battery_monitor/battery_monitor.conf 里有没有 "auto_bypass":true，
    # 而真正的停充/直供控制读的是本文件 devui.conf 的 ds。两者不同源就会打架：
    #   · 残留/陈旧 battery_monitor.conf 一旦是 "auto_bypass":true，
    #     屏幕开关永远显示“开”、点它算出的 ds 恒为 0 → 真实直供永远起不来
    #     （用户报的“直供电不起作用”就是这个）。
    # 这里每轮把 auto_bypass 强制对齐到真实的 ds，让 显示/点击/实际控制 三者同源。
    BMF=/data/plugins/battery_monitor/battery_monitor.conf
    want=false; [ "$ds" = 1 ] && want=true
    if [ ! -f "$BMF" ]; then
        # 文件被删/从未生成：补一个，否则二进制读不到 auto_bypass 会恒当“关”，
        # 屏幕开关同样会失灵。bypass_power 固定 false（真正的开关看 auto_bypass）。
        mkdir -p /data/plugins/battery_monitor 2>/dev/null
        printf '{"charge_limit":true,"charge_val":100,"charge_recover":1,"bypass_power":false,"auto_bypass":%s,"charge_cur":null}\n' "$want" > "$BMF" 2>/dev/null
        chmod 644 "$BMF" 2>/dev/null
    else
        cur_ab=$(sed -n 's/.*"auto_bypass":\([a-z]*\).*/\1/p' "$BMF" 2>/dev/null)
        if [ "$cur_ab" != "$want" ]; then
            sed -i "s/\"auto_bypass\":[a-z]*/\"auto_bypass\":$want/" "$BMF" 2>/dev/null
            glog "直供电开关显示同步：auto_bypass -> ${want}（对齐 ds=${ds}）"
        fi
    fi
    # ds=0（屏幕里直供电是关的）：原厂 DPS 也必须关。固件自己的 DPS 会让电池放到
    # 40%~60% 再充、来回耗电池，开着它时上面的充电上限等于没设（电池根本不进电）。
    # 只在真的开着时发一次，避免每轮 ubus 调用。
    if [ "$ds" != 1 ] && dps_on; then
        dps_set disable
        glog "直供电已关：同步关掉原厂直供电（否则电池会被放到 40%~60% 再充）"
    fi
    [ -w $QB/restrict_chg ] || return 0                 # 没有限流节点：直供电做不了，什么都不动
    rm -f $DSUSER
    if [ -f $CHGMARK ]; then
        dps_set disable; rm -f $CHGMARK; glog "直供电改为电池停在上限：关掉以前开的原厂直供电"
    fi
    if other_ctl; then
        [ -f $OURS ] && { rm -f $OURS $HOLDMARK; glog "别的直供电插件在运行：充电交给它，屏幕不再控制"; }
        return 0
    fi
    pl=0; plugged && pl=1
    lvl=0
    read -r lvl 2>/dev/null < /sys/class/power_supply/battery_zte/capacity_mbb
    case $lvl in ''|*[!0-9]*) read -r lvl 2>/dev/null < /sys/class/power_supply/battery/capacity ;; esac
    bc=0; read -r bc 2>/dev/null < /sys/class/power_supply/battery/current_now
    case $bc in ''|*[!0-9-]*|?*-*) bc=0 ;; esac
    # 原厂温控（电池约 40°C 以上停充）动作变了、电池又没在充：补发一次恢复，不全靠原厂自己发
    ta=; read -r ta 2>/dev/null < /sys/class/power/zte_power/battery_zte/thermal_protection_mbb
    lt=; read -r lt 2>/dev/null < /tmp/u60-chg-tact; [ "$ta" = "$lt" ] || echo "$ta" > /tmp/u60-chg-tact
    if [ $pl = 1 ] && [ -n "$lt" ] && [ "$ta" != "$lt" ] && [ ! -f $HOLDMARK ] && [ "$bc" -le 50000 ] && [ "$lvl" -lt 100 ]; then
        echo 1 > $CHGST 2>/dev/null; echo 4 > $CHGST 2>/dev/null; glog "原厂温控变了（$lt → $ta）：补发恢复充电"
    fi
    # 【修复】充电上限被改过（例如 80% -> 85%）时，chgcap.hold 里还留着旧上限。
    # 后果：电量 84% 明明没到新上限 85%，却被当成「已到上限」一直停充，
    # 屏幕上看就是电池不充不放（很像直供电一直开着）。
    # 这里先按当前上限校准一次；直供电模式下 hold 里存的是 0（表示已切直供），
    # 不能拿它跟上限比，所以只在普通充电模式（ds!=1）做校准。
    if [ "$ds" != 1 ] && [ -f $HOLDMARK ]; then
        hc=; read -r hc 2>/dev/null < $HOLDMARK
        case $hc in ''|*[!0-9]*) hc=0 ;; esac
        if [ "$hc" != "$cap" ]; then
            rm -f $HOLDMARK; glog "充电上限由 ${hc}% 改为 ${cap}%：清掉旧的停充记录，按新上限重新判断"
        fi
    fi
    # ── 充电上限保护（普通充电模式；直供电模式下交给下面的直供分支）──
    # 【2026-12-05 直供电联动充电上限 修复】原先这段不区分直供电/普通充电，ds=1 且
    # cap<100 时会先命中这里，把 cap 写进 HOLDMARK。结果：
    #   · 界面上 charge_limit_hold_active() 判真 → 显示「已到充电上限」，
    #     而不是「直供电中」（用户看电池图标一直不变直供就是这个）；
    #   · 回差用的是固定 5%，不是直供电的 ds_gap。
    # 现在 ds=1 时统一走下面的直供分支（充到 cap 即切直供、用 ds_gap 回差）。
    if [ $pl = 1 ] && [ "$ds" != 1 ] && [ "$cap" -gt 0 ] && [ "$cap" -lt 100 ]; then
        resume=$((cap - 5)); [ "$resume" -lt 1 ] && resume=1
        if [ "$lvl" -ge "$cap" ]; then
            [ -f $HOLDMARK ] || { echo $cap > $HOLDMARK; glog "电量 ${lvl}% ≥ 上限 ${cap}%：停充"; }
        elif [ "$lvl" -le "$resume" ]; then
            [ -f $HOLDMARK ] && { rm -f $HOLDMARK; glog "电量 ${lvl}% ≤ ${resume}%：恢复充电"; }
        fi
    elif [ "$cap" -ge 100 ] && [ "$ds" != 1 ]; then
        [ -f $HOLDMARK ] && { rm -f $HOLDMARK; glog "上限=不限制：恢复充电"; }
    fi
    [ -f $HOLDMARK ] && touch $OURS                    # 停住是我们做的：下面去掉停住后要还原
    if [ $pl = 0 ]; then
        rm -f $HOLDMARK $KICK                           # 拔了线：下次插电重新按设置来
    elif [ "$ds" != 1 ]; then
        # 上限在普通充电时也生效：到 cap 停充（restrict_chg=1），低于 cap 恢复；100=不限制
        if [ "$cap" -gt 0 ] && [ "$cap" -lt 100 ] && [ "$pl" = 1 ] && [ "$lvl" -ge "$cap" ] && [ ! -f $HOLDMARK ]; then
            echo $cap > $HOLDMARK; glog "电量 ${lvl}% 到达充电上限 ${cap}%：停充（普通充电模式）"
        fi
        if [ -f $HOLDMARK ]; then
            hc=; read -r hc 2>/dev/null < $HOLDMARK
            case $hc in ''|*[!0-9]*) hc=$cap ;; esac
            if [ "$lvl" -lt "$hc" ] || { [ "$cap" -ge 100 ] && [ "$ds" != 1 ]; }; then
                rm -f $HOLDMARK; glog "电量 ${lvl}%：恢复充电"
            fi
        fi
    else
        if dps_on; then                                 # 直供电开着，别处又开了原厂直供电（会放到 40%~60%）：关掉
            dps_set disable; glog "关掉原厂直供电（它会让电池放到 40%~60%），用屏幕的直供电"
        fi
        # 【直供电：充到「充电上限」才切直供】用户要求：充电上限设多少，就充到多少
        # 才变直供（直供电联动充电上限）。充电过程中绝不写 HOLDMARK，保证界面如实
        # 显示「充电中 / 充到 N% 后自动直供」，不会提前谎报「直供电中」。
        # cap=100（不限制）时要求真充满（>=100 或驱动报 Full），不再用旧的 99% 容差：
        # 那个容差会让 99% 就停充，用户会觉得「还没充满就直供了」。
        DS_FULL=${cap}
        [ "$DS_FULL" -ge 100 ] && DS_FULL=100
        DS_ENTER=${DS_FULL}
        # 回差：满电后电池会在 99/100 之间浮动，没有回差就会反复停充/恢复。
        # 用户要求回差可自定义（devui.conf 的 ds_gap，默认 1，即掉 1 个点就补电）。
        DS_RESUME=$((DS_FULL - gap))
        [ "$DS_RESUME" -lt 1 ] && DS_RESUME=1
        # 回差不能大到把滞回区间吃掉：至少比进入线低 1 个点
        [ "$DS_RESUME" -ge "$DS_ENTER" ] && DS_RESUME=$((DS_ENTER - 1))
        [ "$DS_RESUME" -lt 1 ] && DS_RESUME=1
        if [ -f $HOLDMARK ]; then
            # 已在直供：只有明显掉电才恢复充电
            if [ "$lvl" -le "$DS_RESUME" ]; then
                rm -f $HOLDMARK; glog "直供电：电量 ${lvl}% ≤ ${DS_RESUME}%，恢复充电"
            fi
        elif [ "$lvl" -ge "$DS_ENTER" ]; then
            echo 0 > $HOLDMARK
            if [ "$DS_FULL" -ge 100 ]; then
                glog "直供电：电量 ${lvl}% 已充满，电池停住，改用充电器的电"
            else
                glog "直供电：电量 ${lvl}% 已到充电上限 ${cap}%，电池停住，改用充电器的电（回差 ${gap}%）"
            fi
        fi
    fi
    # 节点值决策（对照 2333 插件停充原理，适配本机没有 charging_enabled 的固件）：
    #   停充：restrict_chg=1 + restrict_cur=0   （驱动认为"限到 0"= 断开充电通路）
    #   限流：restrict_chg=1 + restrict_cur=mA*1000（µA，保留少量电流走线）
    #   恢复：restrict_chg=0 + restrict_cur=1000000（原厂不限）
    # 注意：restrict_cur 的单位是 µA；写错量级会导致"看似限流实则停充/不限"。
    if [ -f $HOLDMARK ]; then wc=1; wv=0
    elif [ "$cap" -gt 0 ] && [ "$cap" -lt 100 ] && [ "$pl" = 1 ] && [ "$lvl" -ge "$cap" ]; then
        wc=1; wv=0                                   # 到上限：真实停充
    elif [ "$cur" -gt 0 ]; then wc=1; wv=$((cur * 1000))
    elif [ -f $OURS ]; then wc=0; wv=1000000
    else return 0; fi
    rc=; rv=; read -r rc 2>/dev/null < $QB/restrict_chg; read -r rv 2>/dev/null < $QB/restrict_cur
    if [ "$wv" = 0 ]; then
        # 停住：节点不对、或电池还在进电（超过 200mA，被原厂驱动恢复了）就重发
        if [ "$rc" != 1 ] || [ "$rv" != 0 ] || [ "$bc" -gt 200000 ]; then
            echo 2 > $CHGST 2>/dev/null; echo 0 > $QB/restrict_cur; echo 1 > $QB/restrict_chg
            if [ "$rc" = 1 ] && [ "$rv" = 0 ]; then
                [ "$ds" = 1 ] && glog "直供电：电池还在进电 $((bc / 1000))mA，重发停充" || glog "已到充电上限：电池还在进电 $((bc / 1000))mA，重发停充"
            else
                [ "$ds" = 1 ] && glog "直供电：电池不充不放，用充电器的电" || glog "已到充电上限（${cap}%）：电池停住"
            fi
        fi
        touch $OURS; rm -f $KICK
        return 0
    fi
    if [ "$rc" != "$wc" ] || [ "$rv" != "$wv" ]; then
        if [ "$wc" = 0 ]; then chg_resume; rm -f $OURS
        else echo $wv > $QB/restrict_cur; echo 1 > $QB/restrict_chg; plugged && { echo 1 > $CHGST; echo 4 > $CHGST; } 2>/dev/null; touch $OURS
        fi
        IFS=. read -r now _ < /proc/uptime; echo "0 $now" > $KICK
        glog "充电：$([ "$cur" -gt 0 ] && echo "限流 ${cur}mA" || echo 不限流)"
        return 0
    fi
    # 恢复充电后的复查：插着电、没充满、电池 20 秒还没进电（超过 50mA），重发 1→4，最多 3 次
    [ $pl = 1 ] && [ -f $KICK ] || return 0
    n=0; t=0; read -r n t 2>/dev/null < $KICK
    IFS=. read -r now _ < /proc/uptime
    if [ "$bc" -gt 50000 ] || [ "$lvl" -ge 100 ] || [ "$n" -ge 3 ]; then rm -f $KICK
    elif [ $((now - t)) -ge 20 ]; then
        echo 1 > $CHGST 2>/dev/null; echo 4 > $CHGST 2>/dev/null
        echo "$((n + 1)) $now" > $KICK; glog "电池还没进电，重发恢复充电（第 $((n + 1)) 次）"
    fi
}
# 屏幕改了充电设置 / 按了直供电开关：立刻套用一次（不占看门狗的单实例）
[ "$1" = charge ] && { charge_apply; exit 0; }

# 关机充电开机（判断同 start.sh）
CHGBOOT=1
case "$(awk -F"'" '/option mode_main_state/ { print $2; exit }' /etc/config/zwrt_zte_mc_tmp 2>/dev/null)" in
    mode_power_off_*) ;;
    mode_power_on|mode_power_on_charger) CHGBOOT=0 ;;
    *) grep -q 'silent_boot.mode=nonsilent' /proc/cmdline 2>/dev/null && CHGBOOT=0 ;;
esac
# 原厂界面在我们的界面跑着时又起来了（会盖掉屏幕，关机充电时偶尔出现）：停掉它，重启我们的界面重新拿屏。
# 谁拉起的记进 boot-trace.log（重启不丢）
vendor_back() {
    [ -f $D/vendor-ui ] || [ -f /tmp/u60pro-devui-pause ] || [ ! -x $D/u60pro-devui ] && return 0
    vp=$(pidof zte_topsw_devui) || return 0
    ui_alive || return 0
    pp=$(awk '{print $4}' /proc/${vp%% *}/stat 2>/dev/null); pn=$(cat /proc/$pp/comm 2>/dev/null)
    glog "原厂界面又起来了 pid $vp（父进程 $pp $pn），停掉并重启屏幕"
    echo "$(date '+%F %T') 原厂界面又起来了 pid=$vp ppid=$pp($pn) chgboot=$CHGBOOT" >> $D/boot-trace.log
    /etc/init.d/zte_topsw_devui stop 2>/dev/null; killall -9 zte_topsw_devui 2>/dev/null
    for p in $(ui_pids); do kill "$p" 2>/dev/null; done
    sleep 1
    for p in $(ui_pids); do kill -9 "$p" 2>/dev/null; done
    nohup $D/u60pro-devui >>/tmp/u60pro-devui.log 2>&1 </dev/null &
}

ui_alive || sh $D/start.sh legacy   # don't start a second UI if one is up
fails=0
up=0                    # seconds the current instance has been seen alive
n=0
while true; do
    if [ $CHGBOOT = 1 ]; then   # 关机充电：2 秒看一次原厂界面
        for i in 1 2 3 4 5; do sleep 2; vendor_back; done
    else
        sleep 10; vendor_back
    fi
    n=$((n + 1))
    # U60Pro新面孔：无在线更新，不做 devupd tick
    charge_apply
    # 【v0.3.9.5 DTAP】双击点亮屏幕守护：dtap 退出了就拉起来。
    # 独立于屏幕进程守护（屏幕走 vendor-ui 分支也要保活），失败只记一次日志。
    if [ -x $D/dtap ]; then
        if dtap_alive; then
            dtwarn=0
        else
            nohup $D/dtap >/dev/null 2>&1 </dev/null &
            sleep 1
            if dtap_alive; then
                glog "dtap gone, restarted pid $(cat /tmp/u60-dtap.pid 2>/dev/null)"
            elif [ "${dtwarn:-0}" = 0 ]; then
                glog "dtap gone and failed to start"; dtwarn=1
            fi
        fi
    fi
    [ -f /tmp/u60pro-devui-pause ] && continue
    # 后端数据服务挂了屏幕就一直没数据：每 30 秒看一眼，没了就拉起；拉不起只记一次日志
    # （充电开机不跑 datad，start.sh 返回 3 之后就不再试）
    if [ $((n % 3)) = 0 ] && [ -z "$dskip" ] && [ -f $D/start.sh ]; then
        if datad_alive; then
            dwarn=0
        else
            sh $D/start.sh datad; rc=$?
            if [ $rc = 3 ]; then
                dskip=1
            elif datad_alive; then
                glog "datad gone, restarted pid $(cat /tmp/u60-datad.pid)"
            elif [ "${dwarn:-0}" = 0 ]; then
                glog "datad gone and failed to start"; dwarn=1
            fi
        fi
    fi
    # 【v0.3.9.2】屏幕端「一键更新」桥自愈。桥只在 start.sh 里拉起一次，
    # 一旦被杀（安装时 kpat / OOM / 自身异常退出），点「一键更新」就永远没反应
    # （页面停在「连不上更新服务器」）。这里每 20 秒看一次 pid 文件，进程没了
    # 就重新拉起；入口与 start.sh 的 start_nfupd 相同，脚本自带 pid 文件、幂等。
    if [ $((n % 2)) = 0 ] && [ -x "$D/screen-update.sh" ]; then
        if nfupd_alive; then
            nfwarn=0
        else
            sh "$D/screen-update.sh" start >/dev/null 2>&1 </dev/null
            if nfupd_alive; then
                glog "nfupd bridge gone, restarted pid $(cat /tmp/u60pro-nfupd.pid 2>/dev/null)"
            elif [ "${nfwarn:-0}" = 0 ]; then
                glog "nfupd bridge gone and failed to start"; nfwarn=1
            fi
        fi
    fi
    # 【v0.3.9.8 网络看门狗】数据链路偶发掉线自愈。
    # 真机现象：信号满格突然没网，手动关开数据开关才恢复。
    # dmesg 实测：ipa-wan upstreamEvent 会出现 UPSTREAM= <STATE=DOWN>，
    # 即 QMI PDN bearer 掉线；此时 IP/路由仍在，表面看正常但发不出包。
    # 每 30 秒探一次（连续 2 次失败才动手，避免瞬断误触发），
    # 恢复只重启 tlpd，不动 WiFi/屏幕/广告拦截（已真机验证无影响）。
    if [ $((n % 3)) = 0 ] && [ -x "$D/tools/net-watchdog.sh" ]; then
        sh "$D/tools/net-watchdog.sh" >/dev/null 2>&1 </dev/null
    fi
    [ -f $D/vendor-ui ] && { up=0; fails=0; continue; }   # 用户选了显示系统桌面
    if ui_alive; then
        up=$((up + 10))
        [ $up -ge 600 ] && fails=0      # stable for 10 min: forget earlier crashes
        continue
    fi
    up=0
    fails=$((fails + 1))
    glog "devui gone, restart #$fails"
    if [ $fails -ge 3 ]; then
        glog "giving the panel back to zte_topsw_devui"
        /etc/init.d/zte_topsw_devui start
        exit 0
    fi
    nohup $D/u60pro-devui >>/tmp/u60pro-devui.log 2>&1 </dev/null &   # 追加模式：idle-guard 截短日志时偏移才会跟着变
done
