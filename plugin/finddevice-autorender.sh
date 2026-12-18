#!/bin/sh
# U60Pro 新面孔 · 查找设备开机自愈（finddevice-autorender）
#
# 背景：finddevice.sh 一直没有被 start.sh 管理，历史上靠外部手动注入/渲染。
# v0.3.8.43 升级时 finddevice.sh 与 finddevice.key 一起丢失，设备上「查找设备」
# 就永远停在占位状态（位置同步后显示 / —）。这里补上开机自愈：
#   1) finddevice.sh 缺失 → 从包内备份恢复
#   2) finddevice.key 缺失 → 恢复绑定码
#   3) finddevice.loc 缺失 → 用上一次成功位置或基站兜底（不覆盖已有真实位置）
#   4) 调用 render 让页面立刻有内容

set -u

P=/data/plugins/u60pro-devui
UI="$P/ui"
SH="$P/finddevice.sh"
KEY="$P/finddevice.key"
LOC="$P/finddevice.loc"
LOG=/tmp/u60-finddevice.log

say() { echo "$(date '+%m-%d %H:%M:%S') [auto] $*" >>"$LOG" 2>/dev/null; }

[ -d "$UI" ] || exit 0

# 1) 脚本缺失：从备份恢复（bak.842 是最后一版含二维码绑定的）
if [ ! -f "$SH" ]; then
    for c in "$P/finddevice.sh.bak" \
             /data/plugins/u60pro-devui.bak.842/finddevice.sh \
             /data/plugins/u60pro-devui.bak.841/finddevice.sh; do
        [ -f "$c" ] || continue
        cp -f "$c" "$SH" 2>/dev/null && chmod 755 "$SH" 2>/dev/null \
            && say "restored finddevice.sh <- $c" && break
    done
fi
[ -f "$SH" ] || { say "finddevice.sh missing, skip"; exit 0; }

# 2) 绑定码缺失：从旧渲染页里捞回（页面里 .fdbk 就是绑定码）
if [ ! -f "$KEY" ]; then
    _k=""
    for c in "$UI/subpages/finddevice.html" \
             /data/plugins/u60pro-devui.bak.842/finddevice.html \
             /data/plugins/u60pro-devui.bak.841/finddevice.html; do
        [ -f "$c" ] || continue
        _k=$(grep -o 'U[0-9]\{10,\}' "$c" 2>/dev/null | head -n1)
        [ -n "$_k" ] && break
    done
    if [ -n "$_k" ]; then
        printf '%s' "$_k" > "$KEY" 2>/dev/null && chmod 600 "$KEY" 2>/dev/null
        say "restored finddevice.key=$_k"
    fi
fi

# 2.5) 绑定码仍然缺失（全新机器 / 清过 /data / 旧版从未生成过 → 上面捞不到）：
#      必须现生成一枚，否则 render 里 _bindk="未生成" 就不写 qrbind.url，
#      屏幕程序拿不到 payload 就整块不画 —— 这就是「查找设备页没有二维码」。
#      只在本机生成，绝不进包；已有 key 时这一段完全不执行（幂等）。
if [ ! -s "$KEY" ]; then
    _k=""
    if [ -x "$P/tools/findreport.sh" ]; then
        _k=$( (cd "$P" && sh "$P/tools/findreport.sh" key) 2>/dev/null | tr -dc 'A-Za-z0-9' )
    fi
    if [ -z "$_k" ]; then
        _imei=""
        if [ -x "$P/tools/qc-imei" ]; then
            _imei=$("$P/tools/qc-imei" read 2>/dev/null | tr -dc '0-9')
        fi
        [ -n "$_imei" ] || _imei="$(date +%s)$$"
        _tail=$(printf '%s' "$_imei" | tail -c 9)
        _rnd=$(awk -v s="$$$(date +%s)" 'BEGIN{srand(s); printf "%04d", int(rand()*10000)}')
        _k="U${_tail}${_rnd}"
    fi
    if [ -n "$_k" ]; then
        printf '%s\n' "$_k" > "$KEY" 2>/dev/null && chmod 600 "$KEY" 2>/dev/null \
            && say "generated finddevice.key=$_k"
    else
        say "generate finddevice.key failed"
    fi
fi

# 3) 位置缺失：沿用 loc.bak，或从旧页面里取回最后一次已知坐标
if [ ! -f "$LOC" ]; then
    if [ -f "$LOC.bak" ]; then
        cp -f "$LOC.bak" "$LOC" 2>/dev/null && say "restored loc <- loc.bak"
    else
        for c in /data/plugins/u60pro-devui.bak.842/finddevice.html \
                 /data/plugins/u60pro-devui.bak.841/finddevice.html; do
            [ -f "$c" ] || continue
            _coord=$(grep -o '[0-9]\{2,3\}\.[0-9]\{4,\}, *[0-9]\{2,3\}\.[0-9]\{4,\}' "$c" 2>/dev/null | head -n1)
            _place=$(grep -o 'id="fdcity">[^<]*' "$c" 2>/dev/null | sed 's/.*>//' | head -n1)
            [ -n "$_coord" ] || continue
            _lat=$(printf '%s' "$_coord" | cut -d',' -f1 | tr -d ' ')
            _lon=$(printf '%s' "$_coord" | cut -d',' -f2 | tr -d ' ')
            [ -n "$_place" ] || _place="未知地区"
            printf '%s|%s|%s|cell|%s|754\n' "$_lat" "$_lon" "$_place" "$(date +%s)" > "$LOC" 2>/dev/null
            say "restored loc from $c"
            break
        done
    fi
fi

# 4) 渲染
sh "$SH" render >/dev/null 2>&1 && say "render ok" || say "render fail"