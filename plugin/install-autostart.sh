#!/bin/sh
# Device-side installer: restores the known-good boot path: vendor
# zte_topsw_devui stays enabled for early panel/touch bring-up, and rc.local
# later runs /data/plugins/u60pro-devui/start.sh to hand over to our DevUI.
#
# Expects the binaries + start.sh already copied into the plugin dirs.
#   adb push u60pro-devui scripts/start.sh /data/plugins/u60pro-devui/
#   adb push zwrt-datad /data/plugins/u60pro-devui/datad/
#   adb push scripts/install-autostart.sh /tmp/ && adb shell sh /tmp/install-autostart.sh
#
# SPDX-License-Identifier: MIT
DEVUI_DIR=/data/plugins/u60pro-devui
DATAD_DIR=$DEVUI_DIR/datad                     # 私有 zwrt-datad（公共位置的 datad 是别的工具的，不碰）
LEGACY_DATAD_BIN=/data/plugins/zwrt-datad/zwrt-datad   # 1.4.13 及以前我们装在公共位置的那份
UI_DIR=$DEVUI_DIR/ui
LEGACY_DIR=/data/u60pro
LEGACY_UI_DIR=/data/ui
RC=/etc/rc.local
HOOK="[ -x $DEVUI_DIR/start.sh ] && sh $DEVUI_DIR/start.sh >/tmp/u60pro-boot.log 2>&1 & # u60pro_devui"

count_ui_pages() {
    find "$1" -maxdepth 1 -type f -name '*.html' 2>/dev/null | wc -l | tr -d ' '
}

migrate_legacy_ui() {
    [ -d "$LEGACY_UI_DIR" ] || return 0
    [ -f "$LEGACY_UI_DIR/.lockpin" ] && [ ! -f "$UI_DIR/.lockpin" ] \
        && cp -af "$LEGACY_UI_DIR/.lockpin" "$UI_DIR/.lockpin" 2>/dev/null
    old_count=$(count_ui_pages "$LEGACY_UI_DIR")
    new_count=$(count_ui_pages "$UI_DIR")
    if [ "$new_count" -le 0 ] && [ "$old_count" -gt 0 ]; then
        cp -af "$LEGACY_UI_DIR"/. "$UI_DIR"/ 2>/dev/null || true
    fi
}

# ── rc.local 改写：v0.3.8.32 彻底重做 ────────────────────────────────
# 【真机事故 2026-11-17】开机不自启，/etc/rc.local 第 36 行报
#   `syntax error: unexpected "fi"`，整个 rc.local 从这一行起全部不执行，
#   后面的 start.sh 自启自然也永远跑不到（用户看到的现象就是"开机不启动"）。
# 根因：旧实现 remove_legacy_rc_hook 用
#   grep -v "$DEVUI_DIR/start.sh" | grep -v "$LEGACY_DIR/start.sh" | grep -v "u60pro_devui"
# 逐行删除命中关键字的行。而安装器注入的自启段里，`if [ -x .../start.sh ]; then`
# 这一行本身就含 "u60pro_devui" 关键字 → 被删掉，可它配对的 `fi` 不含关键字 →
# 留下来成了孤立 fi。每装一次就多一个孤立 fi，rc.local 彻底失效。
# 修法：不再"按关键字逐行删"，改为"按标记整段剥离 + 整段重建 + 落地前语法自检"。
RC_BEGIN='# === U60PRO-NF-AUTOSTART-BEGIN ==='
RC_END='# === U60PRO-NF-AUTOSTART-END ==='

strip_rc_block() {
    [ -f "$RC" ] || return 0
    tmp=$(mktemp)
    # ① 整段剥离历史自启段（含段内一切内容，孤立 fi 一并带走）
    # ② 单独去掉历史遗留的单行 start.sh hook（它没有配对 if/fi）
    awk -v b="$RC_BEGIN" -v e="$RC_END" -v d="$DEVUI_DIR" -v l="$LEGACY_DIR" '
        $0 == b { skip = 1; next }
        $0 == e { skip = 0; next }
        skip == 1 { next }
        /^[[:space:]]*#/ { print; next }
        index($0, d "/start.sh") > 0 { next }
        index($0, l "/start.sh") > 0 { next }
        /u60pro_devui/ { next }
        { print }
    ' "$RC" > "$tmp"
    cat "$tmp" > "$RC"
    rm -f "$tmp"
}

install_rc_hook() {
    [ -f "$RC" ] || return 1
    # 先把 exit 0 之后的死代码截掉，避免多次安装后垃圾越堆越多
    cut=$(mktemp)
    n=$(awk '/^[[:space:]]*exit 0[[:space:]]*$/{print NR; exit}' "$RC")
    if [ -n "$n" ]; then head -n $((n - 1)) "$RC" > "$cut"; else cat "$RC" > "$cut"; fi

    blk=$(mktemp)
    cat > "$blk" <<'NF_RC_BLOCK'

# === U60PRO-NF-AUTOSTART-BEGIN ===
# ── U60Pro 新面孔自启段（v0.3.8.32）──────────────────────────────
# 原则：凡「永不返回」或「可能耗时几十秒」的动作一律后台，绝不能阻塞 rc.local
# （procd 会给 rc.local 超时，一旦被拖死，后面所有自启都执行不到）。
_RCLOG=/tmp/u60-rc-boot.log
echo "=== $(date '+%F %T') rc.local autostart begin (uptime=$(cut -d' ' -f1 /proc/uptime 2>/dev/null)) ===" >> $_RCLOG
# 0) 网络优化（v0.3.9.8）：关 IPv6 / TCP 调优 / dnsmasq 缓存 10000
#    实测：IPv6 半残导致快手等 App 反复重试；dnsmasq 300 条缓存命中率过低。
#    顺序全部是瞬时赋值，不会阻塞 rc.local；dnsmasq 重启放后台。
if [ -x /data/plugins/u60pro-devui/tools/net-optimize.sh ]; then
    sh /data/plugins/u60pro-devui/tools/net-optimize.sh >/dev/null 2>&1 &
    echo "net-optimize started(bg)" >> $_RCLOG
fi
# 1) CPU 温控守护：daemon 是死循环，必须后台
if [ -x /data/plugins/u60pro-devui/tools/cpu-scheduler/cpu-scheduler.sh ]; then
    sh /data/plugins/u60pro-devui/tools/cpu-scheduler/cpu-scheduler.sh daemon >/dev/null 2>&1 &
    echo "cpu-sched started(bg)" >> $_RCLOG
fi
# 2) 屏幕 UI：start.sh 内部用 nohup 把 u60pro-devui 脱离；这里再后台一次，双保险
if [ -x /data/plugins/u60pro-devui/start.sh ]; then
    sh /data/plugins/u60pro-devui/start.sh >/tmp/u60pro-boot.log 2>&1 &
    echo "u60pro-devui started(bg)" >> $_RCLOG
fi
# 3) 云控解除：解析 20+ 域名，上游 DNS 不通时可能几十秒，必须后台
if [ -x /data/cloudctl/cloudctl.sh ]; then
    sh /data/cloudctl/cloudctl.sh boot >/dev/null 2>&1 &
    echo "cloudctl boot started(bg)" >> $_RCLOG
fi
# 4) 广告拦截开机恢复：rc.sh 恢复四源规则 + 拉起 statsd 守护（末尾是 while 循环，必须后台）
if [ -x /data/plugins/u60pro-devui/rc.sh ]; then
    sh /data/plugins/u60pro-devui/rc.sh >/dev/null 2>&1 &
    echo "adblock rc.sh started(bg)" >> $_RCLOG
fi
# 5) 双击点亮屏幕：独立小程序，阻塞 read evdev（几乎不占 CPU），必须后台
if [ -x /data/plugins/u60pro-devui/dtap ]; then
    /data/plugins/u60pro-devui/dtap >/dev/null 2>&1 </dev/null &
    echo "dtap double-tap-wake started(bg)" >> $_RCLOG
fi
echo "=== $(date '+%F %T') rc.local autostart end ===" >> $_RCLOG
# === U60PRO-NF-AUTOSTART-END ===
exit 0
NF_RC_BLOCK

    out=$(mktemp)
    cat "$cut" "$blk" > "$out"
    # 【关键】落地前做语法自检：宁可保留旧文件，也不把 rc.local 写坏
    if sh -n "$out" 2>/dev/null; then
        cat "$out" > "$RC"
        chmod 755 "$RC" 2>/dev/null
        echo "rc.local rewritten (syntax OK)"
    else
        # ── 兜底自愈（v0.3.8.34）─────────────────────────────────────
        # 背景：旧版实现用 `grep -v "$DEVUI_DIR/start.sh"` 逐行删，把自启段里的
        # `if [ -x .../start.sh ]; then` 和 `( sh .../start.sh ...; \` 删掉，
        # 却留下 `echo "rc=$?" >> $_RCLOG ) &` 残片与配对 fi。这些残片可能在
        # 我们标记段之外（历史遗留），整段剥离带不走，于是 sh -n 依旧失败。
        # 做法：读 sh -n 报出的行号，删掉该行，重试；最多 40 轮。
        # 这样无论残片长什么样都能迭代收敛，且只动"被判定非法"的行。
        heal=$(mktemp)
        cp -f "$out" "$heal" 2>/dev/null
        _round=0
        while [ "$_round" -lt 40 ]; do
            _err=$(sh -n "$heal" 2>&1)
            [ -z "$_err" ] && break
            _ln=$(echo "$_err" | sed -n 's/.*line \([0-9][0-9]*\).*/\1/p' | head -n 1)
            [ -n "$_ln" ] || break
            _tmp2=$(mktemp)
            awk -v n="$_ln" 'NR != n' "$heal" > "$_tmp2" 2>/dev/null
            mv -f "$_tmp2" "$heal" 2>/dev/null || { rm -f "$_tmp2"; break; }
            _round=$((_round + 1))
        done
        if sh -n "$heal" 2>/dev/null; then
            # 自愈后必须仍带我们的自启段，否则等于把功能删没了
            if grep -q "U60PRO-NF-AUTOSTART-BEGIN" "$heal" 2>/dev/null; then
                cat "$heal" > "$RC"
                chmod 755 "$RC" 2>/dev/null
                echo "rc.local rewritten (healed ${_round} line(s), syntax OK)"
            else
                echo "WARN: 自愈后自启段丢失，已保留原文件未改动"
            fi
        else
            echo "WARN: 新 rc.local 语法自检失败，已保留原文件未改动"
        fi
        rm -f "$heal"
    fi
    rm -f "$cut" "$blk" "$out"
}

mkdir -p "$DEVUI_DIR" "$DATAD_DIR" "$UI_DIR"
[ -f "$LEGACY_DIR/devui.conf" ] && [ ! -f "$DEVUI_DIR/devui.conf" ] && cp -f "$LEGACY_DIR/devui.conf" "$DEVUI_DIR/devui.conf"
migrate_legacy_ui
chmod 755 "$DEVUI_DIR/start.sh" "$DEVUI_DIR/u60pro-devui" "$DATAD_DIR/zwrt-datad" 2>/dev/null
rm -f "$DEVUI_DIR"/*.new "$DATAD_DIR"/*.new \
      "$DEVUI_DIR/ui.tar.gz" "$DEVUI_DIR/u60pro_ui.tar.gz" "$DEVUI_DIR/boot-trace.log.tmp" 2>/dev/null
rm -rf "$DEVUI_DIR/ui_extract" 2>/dev/null

strip_rc_block
install_rc_hook

# 只清我们自己用过的服务名；/etc/init.d/zwrt-datad 是别的工具装的 datad 的开机服务，不碰
/etc/init.d/u60pro-devui disable 2>/dev/null
/etc/init.d/u60-datad disable 2>/dev/null
rm -f /etc/rc.d/S*u60pro-devui /etc/rc.d/K*u60pro-devui \
      /etc/rc.d/S*u60-datad /etc/rc.d/K*u60-datad

/etc/init.d/u60pro-devui stop 2>/dev/null
/etc/init.d/u60-datad stop 2>/dev/null

# 屏幕进程：comm 是 u60pro-devui 的进程（relayd/devupd 软链的 comm 是软链名，不会认错；busybox pidof 会认错）。
# 先看 pid 文件，失效再扫 /proc：老版本不写 pid 文件。read 是内建命令，扫一遍不额外起进程
ui_pids() {
    p=$(cat /tmp/u60pro-devui.pid 2>/dev/null)
    if [ -n "$p" ] && read -r c 2>/dev/null < /proc/$p/comm && [ "$c" = u60pro-devui ]; then echo "$p"; return 0; fi
    for d in /proc/[0-9]*; do read -r c 2>/dev/null < $d/comm && [ "$c" = u60pro-devui ] && echo "${d#/proc/}"; done
    return 0
}
for p in $(ui_pids); do kill -9 "$p" 2>/dev/null; done
# 只停我们自己的 datad：私有那份（按 pid 文件）和以前装在公共位置的那份；别的工具的 datad 不碰
dp=$(cat /tmp/u60-datad.pid 2>/dev/null)
[ -n "$dp" ] && tr '\0' ' ' < /proc/$dp/cmdline 2>/dev/null | grep -q "$DATAD_DIR/zwrt-datad" && kill -9 "$dp" 2>/dev/null
for d in /proc/[0-9]*; do
    read -r c 2>/dev/null < $d/comm || continue
    [ "$c" = zwrt-datad ] || continue
    tr '\0' ' ' < $d/cmdline 2>/dev/null | grep -q "^$LEGACY_DATAD_BIN " && kill -9 "${d#/proc/}" 2>/dev/null
done
killall -9 u60-datad 2>/dev/null

rm -f "$LEGACY_DIR/u60pro-devui" "$LEGACY_DIR/u60-datad" "$LEGACY_DIR/zwrt-datad" \
      "$LEGACY_DIR/start.sh" "$LEGACY_DIR/u60pro_ui.tar.gz" "$LEGACY_DIR/ui.tar.gz" \
      "$LEGACY_DIR/boot-trace.log" "$LEGACY_DIR/boot-trace.log.tmp" "$LEGACY_DIR"/*.new 2>/dev/null
rm -rf "$LEGACY_DIR/ui_extract" 2>/dev/null
rm -rf "$LEGACY_DIR" "$LEGACY_UI_DIR"

# ── 原厂界面程序交接（2026-11-17 修复：屏幕自己"恢复原厂"）─────────────
# 历史做法：`enable` + `start` 让原厂程序先跑起来做早期面板/触摸初始化，
# 再靠 rc.local(SS99) 里 start.sh 的 stop_vendor_ui 接管。真机上这套不可靠：
#   · /etc/init.d/zte_topsw_devui 是 procd 服务，带 `procd_set_param respawn`
#     → killall 之后 procd 立刻把它复活，谁先抢到 DRM master 谁画屏；
#   · 原厂 START=48 早于 rc.local，冷启动时它先天占屏；
#   · 我们 start.sh 里 killall+stop 之后只 sleep 1，respawn 往往已经回填。
# 现象就是用户说的"本地上传安装不成功、屏幕自己恢复到原厂了"。
#
# 修复后策略（保持原厂服务"启用"状态，但让它交不出画面）：
#   1) 保留 enable：不破坏他人对原厂服务的预期，也留着 STOP=99 的关机顺序；
#   2) 不再主动 start（避免它在我们之前抢 DRM）；
#   3) 显式 stop 一次，让 procd 取消当前实例；
#   4) 真正接管交给 start.sh（它会 stop_vendor_ui + 起我们的 UI）。
# 注意：这里刻意【不】disable 原厂服务 —— 设备关机/恢复出厂仍需它的 STOP 逻辑，
# 且 disable 会让"切回原厂界面"（vendor-ui 标记）失去退路。
if [ -x /etc/init.d/zte_topsw_devui ]; then
    /etc/init.d/zte_topsw_devui enable 2>/dev/null
    # 不再 `start`：让它保持没跑，把 DRM 留给我们的 UI 先拿
    /etc/init.d/zte_topsw_devui stop 2>/dev/null
    # procd respawn 会把刚 stop 的实例再拉一次，给它一点时间收敛后确认已退出
    _n=0
    while [ "$_n" -lt 5 ]; do
        pidof zte_topsw_devui >/dev/null 2>&1 || break
        killall -9 zte_topsw_devui 2>/dev/null
        sleep 1
        _n=$((_n + 1))
    done
fi

sh "$DEVUI_DIR/start.sh" >/tmp/u60pro-boot.log 2>&1 &

# 交接结果自检：我们的 UI 必须抢到屏幕；若原厂又复活了，再压一次
_n=0
while [ "$_n" -lt 10 ]; do
    sleep 1
    _n=$((_n + 1))
    pidof u60pro-devui >/dev/null 2>&1 && break
done
if pidof u60pro-devui >/dev/null 2>&1; then
    echo "handover=ours pid=$(pidof u60pro-devui)"
    # 我们的占了 DRM 之后，原厂即使被 respawn 也会启动失败自行退出；
    # 这里再确认一次，避免它占着 master 却画不出画面导致黑屏。
    if pidof zte_topsw_devui >/dev/null 2>&1; then
        killall -9 zte_topsw_devui 2>/dev/null
        echo "handover=vendor-respawn-killed"
    fi
else
    echo "handover=FAILED (our ui not running, waited ${_n}s)"
fi

echo "--- service status ---"
if [ -x /etc/init.d/zte_topsw_devui ]; then
    /etc/init.d/zte_topsw_devui enabled >/dev/null 2>&1
echo "zte_topsw_devui_enabled=$?"
fi
echo "u60pro_devui_enabled=legacy_rc_local"
ps | grep -E 'zte_topsw_devui|u60pro-devui|zwrt-datad|u60-datad' | grep -v grep || true

echo "--- rc.local tail ---"
grep -n "u60pro\|plugins\|exit 0" "$RC" 2>/dev/null || true
