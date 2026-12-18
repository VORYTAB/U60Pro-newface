#!/bin/sh
# U60Pro 新面孔 · 卡槽切换面板
#
# 数据全部来自 zwrt_zte_mdm.api 的只读接口，30ms 内返回，可直接嵌进 1Hz 刷新：
#   get_sim_info            两张卡的状态 / ICCID / 运营商
#   zte_get_current_slot_info 当前卡槽
# 切换走 sim_switch_slot {"slot":N}。
#
# 关键约束（踩过的坑）：
#   1) 屏幕二进制不认识自定义 action，点击只会写日志。所以切卡按钮用 act:simsw:1
#      这种形式，由本脚本的 watch 子命令 grep 日志后执行——和 adblock-bridge 同一套路。
#   2) 插卡版设备 support_dual_sim 可能是 0，但卡槽 2 真有卡时 sim2_states 会变 ready。
#      判断"有几个卡槽"必须看 provision_state / sim2_states，不能只看 support_dual_sim。
#   3) 切卡会短暂断网，切换后要给足时间再刷新，避免读到中间态。

MDM=zwrt_zte_mdm.api
UI=/data/plugins/u60pro-devui/ui
PAGE=$UI/subpages/simslot.html
STATE=/tmp/u60pro-simslot
# 屏幕程序日志路径不固定（start.sh 启 -> u60pro-devui.log；手动启 -> bb3.log），
# 写死会导致按钮点击永远读不到。这里挑真正在写的那个。
pick_log() {
    _best=""
    _bsz=-1
    for _c in /tmp/u60pro-devui.log /tmp/bb3.log; do
        [ -f "$_c" ] || continue
        _sz=$(wc -c < "$_c" 2>/dev/null || echo 0)
        if [ "$_sz" -gt "$_bsz" ]; then _bsz=$_sz; _best=$_c; fi
    done
    [ -n "$_best" ] || _best=/tmp/u60pro-devui.log
    echo "$_best"
}
LOG=$(pick_log)

say() {
    [ -f "$LOG" ] || return 0
    echo "[simslot] $*" >> "$LOG"
}

# ---------- 读状态 ----------
# 一次 get_sim_info 取全部字段，避免多次 ubus 往返
sim_json() {
    ubus call $MDM get_sim_info 2>/dev/null
}

cur_slot() {
    # 【v0.3.8.20】改为「高级后台优先」：用户在后台看到的槽位就是 sim_slot。
    # 以前只认 provision_state，切到未激活槽位时会读不到、回落到 1，界面显示错位。
    # 【性能】render() 每秒可能调多次，gf_get_slot 要发 HTTP，加 3 秒缓存防卡顿。
    _now=$(date +%s 2>/dev/null || echo 0)
    _ctf=/tmp/u60pro-simslot.cslot
    if [ -f "$_ctf" ]; then
        _ct=$(sed -n 's/^\([0-9]*\) .*/\1/p' "$_ctf" 2>/dev/null | head -n1)
        _cv=$(sed -n 's/^[0-9]* \(.*\)$/\1/p' "$_ctf" 2>/dev/null | head -n1)
        case "$_ct" in ''|*[!0-9]*) _ct=0 ;; esac
        if [ -n "$_cv" ] && [ $((_now - _ct)) -lt 3 ] 2>/dev/null; then
            echo "$_cv"; return
        fi
    fi
    _gs=$(gf_get_slot 2>/dev/null | tr -dc '0-9')
    case "$_gs" in
        0) printf '%s %s\n' "$_now" 1 > "$_ctf" 2>/dev/null; echo 1; return ;;
        1) printf '%s %s\n' "$_now" 2 > "$_ctf" 2>/dev/null; echo 2; return ;;
    esac
    _j=$(sim_json)
    _p1=$(echo "$_j" | jget sim1_provision_state)
    _p2=$(echo "$_j" | jget sim2_provision_state)
    if [ "$_p2" = "1" ] && [ "$_p1" != "1" ]; then echo 2; return; fi
    if [ "$_p1" = "1" ]; then echo 1; return; fi
    _cs=$(echo "$_j" | jget current_sim_slot)
    case "$_cs" in
        1) echo 1 ;;
        2) echo 2 ;;
        *) echo 1 ;;
    esac
}

# 从 JSON 里抠字段。BusyBox 没有 jq，用 awk 按 "key": "value" 分割。
jget() {
    sed -n "s/.*\"$1\"[[:space:]]*:[[:space:]]*\"\([^\"]*\)\".*/\1/p" | head -n1
}

# 卡槽是否可用：ready / undetected / 空
slot_state() {
    sim_json | jget "sim$1_states"
}

# 自动探测卡槽数量。
# provision_state=1 表示该槽位已就绪（插了卡）；
# states=ready 也算。两个条件任一成立即认为"这个槽位存在且有卡"。
detect_slots() {
    j=$(sim_json)
    s1=$(echo "$j" | jget sim_states)
    s2=$(echo "$j" | jget sim2_states)
    p1=$(echo "$j" | jget sim1_provision_state)
    p2=$(echo "$j" | jget sim2_provision_state)

    cnt=0
    case "$s1" in *ready*) cnt=$((cnt + 1)) ;; esac
    case "$s2" in *ready*) cnt=$((cnt + 1)) ;; esac
    # provision 兜底：某些固件 states 还没更新但 provision 已置位
    if [ "$cnt" = "0" ]; then
        [ "$p1" = "1" ] && cnt=$((cnt + 1))
        [ "$p2" = "1" ] && cnt=$((cnt + 1))
    fi
    echo "$cnt"
}

op_name() {
    case "$1" in
        *CUCC*|*cucc*|46001*|46006*) echo "联通" ;;
        *CMCC*|*cmcc*|46000*|46002*) echo "移动" ;;
        *CT*|*ct*|46003*|46005*) echo "电信" ;;
        "") echo "—" ;;
        *) echo "$1" ;;
    esac
}

# ---------- 切卡 ----------
# ---------- 与高级后台同源切卡 ----------
# 用户明确要求：屏幕切卡走「高级后台」那条通路，这样两边口径一致。
# 官方前端 main.js 用的是 goformId=SET_SIM_SLOT + sim_slot（0 基），
# 和 ubus sim_switch_slot 的 slot 字段同义（真机双向验证过）。
#
# 【v0.3.8.19】端口改为「2333 优先，1688 兜底」。
# 真机实测（2026-11-15）两个进程同时在监听，且都是同一套 goform 协议：
#   2333  ufi-tools-u60     ← 用户点名的「高级后台」，界面在 192.168.6.1:2333
#   1688  ufi-tools-u60p    ← 老后台（历史实现就是打这个）
# 以前只打 1688，于是用户在 2333 后台里看到的状态跟屏幕按钮操作「两套口径」。
# 现在按 GF_LIST 顺序逐个试：谁活着、谁登录成功、谁认 SET_SIM_SLOT 就用谁，
# 并把成功命中的那个源记在 $GF_SRC 里，供日志与界面显示是哪个后台生效。
GF_LIST="http://127.0.0.1:2333 http://127.0.0.1:1688"
GF_DEF=http://127.0.0.1:2333
GF=$GF_DEF
GFJ=/tmp/u60pro-simslot.cookie
# 探活：HTTP 有响应即认为该后台在线（goform 的 GET 永远回 JSON，不看内容）
gf_alive() {
    _u=$1
    curl -s -m 4 -o /dev/null "$_u/goform/goform_get_cmd_process?isTest=false&cmd=sim_slot" 2>/dev/null && return 0
    # 有些固件只对 HEAD / 根路径响应
    curl -s -m 4 -o /dev/null "$_u/" 2>/dev/null && return 0
    return 1
}
gf_login() {
    _a=$(printf '%s' admin | sha256sum 2>/dev/null | cut -d' ' -f1 | tr a-f A-F)
    [ -n "$_a" ] || return 1
    # 按 GF_LIST 顺序试：先 2333（用户点名的「高级后台」），再 1688（老后台）。
    # 命中条件三点全中才算可用：探活通 → 能取到 LD → LOGIN 后拿到 cookie。
    for _try in $GF_LIST; do
        gf_alive "$_try" || continue
        _ld=$(curl -s -m 8 "$_try/goform/goform_get_cmd_process?isTest=false&cmd=LD" \
              -H "Authorization: $_a" -H "X-Device-Token: $_a" -H "Referer: $_try/" 2>/dev/null \
              | sed -n 's/.*"LD":"\([^"]*\)".*/\1/p')
        [ -n "$_ld" ] || continue
        # 口令 = SHA256(大写HEX(SHA256(admin)) + LD)，与官方前端一致
        _p=$(printf '%s%s' "$_a" "$_ld" | sha256sum 2>/dev/null | cut -d' ' -f1 | tr a-f A-F)
        [ -n "$_p" ] || continue
        rm -f "$GFJ"
        curl -s -m 12 -c "$GFJ" "$_try/goform/goform_set_cmd_process" \
            -H "Referer: $_try/" -H "Authorization: $_a" -H "X-Device-Token: $_a" \
            --data "goformId=LOGIN&isTest=false&password=$_p&user=admin" >/dev/null 2>&1
        if [ -s "$GFJ" ]; then
            GF=$_try
            GF_SRC=$_try
            say "gf login ok via $GF"
            return 0
        fi
    done
    return 1
}

# 走官方后台切卡。$1 = 0 基槽位。返回 0 表示接口认了（不代表已生效，调用方要校验）。
gf_set_slot() {
    _slot=$1
    gf_login || { say "gf login failed"; return 2; }
    _r=$(curl -s -m 40 -b "$GFJ" "$GF/goform/goform_set_cmd_process" \
         -H "Referer: $GF/" -H 'X-Requested-With: XMLHttpRequest' \
         --data "goformId=SET_SIM_SLOT&isTest=false&sim_slot=$_slot" 2>/dev/null)
    say "gf SET_SIM_SLOT slot=$_slot -> $_r"
    case "$_r" in
        *'""'*|*success*) return 0 ;;
        *) return 1 ;;
    esac
}

# 官方后台读当前槽位（0 基）；读不到返回空
# 【v0.3.8.19】同样按 GF_LIST 顺序读，避免「登录走 2333、读状态却打 1688」的错位。
gf_get_slot() {
    for _u in $GF_LIST; do
        _v=$(curl -s -m 8 -b "$GFJ" "$_u/goform/goform_get_cmd_process?isTest=false&cmd=sim_slot" \
             -H "Referer: $_u/" 2>/dev/null \
             | sed -n 's/.*"sim_slot"[[:space:]]*:[[:space:]]*\([0-9]*\).*/\1/p' | head -n1)
        [ -n "$_v" ] && { printf '%s\n' "$_v"; return 0; }
    done
    return 0
}

# ---------- 切卡 ----------
# UI 用 1 基（卡槽1/卡槽2），接口用 0 基。这里显式写死映射，
# 不再用 $((want-1)) 这类隐式运算：历史上就是因为对「几基」理解反了，
# 把卡槽2 发成非法值、把卡槽1 发成 slot:1 切到无卡槽位，直接断网。
do_switch() {
    want=$1
    case "$want" in
        1) tgt=0 ;;     # 卡槽1 -> slot:0
        2) tgt=1 ;;     # 卡槽2 -> slot:1
        *) say "bad slot $want"; return 1 ;;
    esac

    # ① 无卡护栏：目标槽位没有可用 SIM 就拒绝，从根上避免断网。
    # 【v0.3.8.20 重要】但对「固件真支持双卡冷切换」的机型（与高级后台同判据），
    # 护栏必须放行一次：内置卡/贴片卡很多是「先切过去激活、才能读到 ICCID」，
    # 切换前 simcard_1_status 可能还是 0。若这里硬拦，就永远切不过去 ——
    # 客户那台内置联通卡正是卡在这个死锁上（后台能切、屏幕说无卡）。
    # 放行不等于放任：下面第 ⑤ 步有看门狗，没成功会自动切回原卡槽。
    _ready=$(slot_ready "$want")
    _cap=$(dual_capable)
    if [ "$_ready" != "1" ]; then
        if [ "$_cap" = "1" ]; then
            say "slot $want not ready, but dual-capable firmware -> try anyway (watchdog armed)"
            msg_set "正在尝试激活卡槽 $want…"
        else
            say "refuse: slot $want not ready (firmware not dual-capable)"
            msg_set "卡槽 $want 未检测到 SIM 卡，已取消切换（避免断网）"
            return 1
        fi
    fi

    have_ui=$(cur_slot)          # 1 基
    if [ "$have_ui" = "$want" ]; then
        msg_set "当前已经在卡槽 $want"
        return 0
    fi

    say "switch slot $have_ui -> $want (api slot=$tgt)"
    msg_set "正在切换到卡槽 $want…移动网络要重新注册，约 20 秒"

    # ② 优先走高级后台那条通路（与用户在后台点切卡完全一致）
    _ok=0
    gf_set_slot "$tgt" && _ok=1
    # ③ 后台不通/不认就回退 ubus，两者 slot 字段同义（都是 0 基）
    if [ "$_ok" != "1" ]; then
        say "fallback ubus sim_switch_slot slot=$tgt"
        ubus -t 30 call $MDM sim_switch_slot "{\"slot\":$tgt}" >/tmp/u60-simsw.out 2>&1
        say "ubus rc=$?"
    fi

    # ④ 轮询校验：最多 60 秒。
    # 【v0.3.8.20】成功判据放宽为「sim_slot 已指到目标槽」即可 —— 与高级后台同口径。
    # 以前要求「槽位对 且 该槽 ready」双条件，内置卡激活慢或非实时直接判失败，
    # 于是刚切过去就被看门狗拉回来，用户看到的现象就是「一直切不过去」。
    # 现在：sim_slot 到位就算成功；只要它没到位才回滚。
    _ctf=/tmp/u60pro-simslot.cslot
    i=0; ok=0
    while [ $i -lt 12 ]; do
        sleep 5
        i=$((i + 1))
        rm -f "$_ctf" 2>/dev/null          # 清缓存，强制重新读 sim_slot
        if [ "$(cur_slot)" = "$want" ]; then ok=1; break; fi
    done

    if [ "$ok" = "1" ]; then
        say "switch ok -> $want"
        msg_set "已切换到卡槽 $want"
        return 0
    fi

    # ⑤ 看门狗：没切成功就自动切回原卡槽，绝不让设备停在无卡槽位上
    say "switch failed, rollback -> $have_ui"
    case "$have_ui" in
        1) _back=0 ;;
        2) _back=1 ;;
        *) _back=0 ;;
    esac
    gf_set_slot "$_back" >/dev/null 2>&1 || \
        ubus -t 30 call $MDM sim_switch_slot "{\"slot\":$_back}" >/dev/null 2>&1
    msg_set "卡槽 $want 没能启用，已自动切回卡槽 $have_ui"
    return 1
}
# ---------- 卡槽就绪判定 ----------
# 【v0.3.8.20 重要修正 · 卡在这别改回去】
# 旧判据只有 simN_states / simN_provision_state。这两个字段有个致命前提：
#   **只有卡槽被激活之后，modem 才会去读卡**。
# 未激活的槽位必然返回 simN_states="sim undetected"、simN_provision_state=0，
# 这代表「没激活」，不代表「没卡」。于是死锁：
#   屏幕判「卡槽2 无卡」→ 不给切换按钮 → 卡槽2 永远不激活 → 永远读不到卡。
# 客户真机就是这样：内置联通卡真实在位，高级后台能正常切，屏幕却说「未检测到」。
#
# 高级后台（192.168.6.1:2333）的 main.js 里 initSimCardType() 压根不判有没卡，
# 只读 sim_slot + 看固件是不是 BD_CNMU5250，所以它从来不会误报。
#
# 现在补两条【不需要激活就能读到】的物理在位信号（uci，0 基）：
#   simcard_0_status / simcard_1_status   1=该槽物理上有卡（贴片卡/实体卡都能报）
#   simcard_0_iccid  / simcard_1_iccid    非全 0=真能读出 ICCID，铁证
slot_hw_status() {
    _i=$(( $1 - 1 ))
    uci -q get "zwrt_zte_mdm.sim_info.simcard_${_i}_status" 2>/dev/null | tr -dc '01'
}

slot_hw_iccid() {
    _i=$(( $1 - 1 ))
    _c=$(uci -q get "zwrt_zte_mdm.sim_info.simcard_${_i}_iccid" 2>/dev/null | tr -d ' \t\r\n')
    case "$_c" in
        ""|*[!0]*) printf '%s\n' "$_c" ;;   # 空、或含非 0 字符 → 有值
        *)         printf '\n' ;;           # 全 0 → 无卡
    esac
}

# 固件是否真支持双卡冷切换 —— 与高级后台完全同一口径。
# 高级后台判据：cr_version 以 BD_CNMU5250 开头，否则下拉框直接隐藏禁用。
dual_capable() {
    _cr=$(uci -q get zwrt_zte_mdm.sim_info.cr_version 2>/dev/null)
    if [ -z "$_cr" ]; then
        _cr=$(curl -s -m 5 "$GF/goform/goform_get_cmd_process?isTest=false&cmd=cr_version" 2>/dev/null \
              | sed -n 's/.*"cr_version"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' | head -n1)
    fi
    case "$_cr" in BD_CNMU5250*) echo 1; return ;; esac
    # 兜底：固件没报版本号但硬件声明支持双卡
    [ "$(uci -q get zwrt_zte_mdm.sim_info.support_dual_sim 2>/dev/null)" = "1" ] && { echo 1; return; }
    echo 0
}

# 严格判据：确认该槽位有可用卡（用于「是否显示在用/可切」）
slot_ready() {
    _j=$(sim_json)
    _s=$(echo "$_j" | jget "sim$1_states")
    _p=$(echo "$_j" | jget "sim$1_provision_state")
    case "$_s" in *ready*) echo 1; return ;; esac
    [ "$_p" = "1" ] && { echo 1; return; }
    # ↓ 新增：未激活也能读到的物理在位信号（本次修复的核心）
    [ "$(slot_hw_status "$1")" = "1" ] && { echo 1; return; }
    [ -n "$(slot_hw_iccid "$1")" ] && { echo 1; return; }
    echo 0
}

# 从 ICCID 前 6 位推断运营商（卡槽未激活时 Operator2 为空，只能靠这个）
op_from_iccid() {
    case "$1" in
        898601*|898606*|898609*|898605*) echo "联通" ;;
        898600*|898602*|898604*|898607*|898608*) echo "移动" ;;
        898603*|898611*|898612*) echo "电信" ;;
        "") echo "" ;;
        *)  echo "" ;;
    esac
}


# ---------- 双卡双待开关 ----------
# 官方接口：st_set_auto_switch_slot {"auto_switch_slot_flag":0/1}
# 该接口没有 getter，唯一可靠的回读来源是 uci 的 st_auto_switch_card_flag
# （下发后 1~2 秒内落地，已实测 rc=0 且能读回）。
dual_get() {
    v=$(uci -q get zwrt_zte_mdm.sim_info.st_auto_switch_card_flag 2>/dev/null)
    [ "$v" = "1" ] && echo 1 || echo 0
}

dual_set() {
    want=$1
    case "$want" in 0|1) ;; *) return 1 ;; esac
    say "set auto_switch_slot_flag=$want"
    ubus -t 10 call $MDM st_set_auto_switch_slot \
        "{\"auto_switch_slot_flag\":$want}" >/dev/null 2>&1
    rc=$?
    say "st_set_auto_switch_slot rc=$rc"
    # 本机 support_dual_sim=0（单卡机型），开这个开关没有实际意义，
    # 但只要接口返回成功就照实反映，不做假状态。
    sleep 2                 # 等 uci 落地，否则紧接着的 render 会读到旧值
    return $rc
}

# ---------- 网络模式 ----------
# 二进制已内置 netmode.html（{{NMLIST}} 四张卡：自动 / 5G SA / 5G NSA / 4G），
# 点击走 act:net:<mode>。这里只做入口和当前值显示，不重复实现切换逻辑。
net_mode_raw() {
    ubus call zte_nwinfo_api nwinfo_get_netinfo 2>/dev/null \
        | sed -n 's/.*"net_select"[[:space:]]*:[[:space:]]*"\([A-Za-z0-9_]*\)".*/\1/p' | head -n1
}

net_mode_label() {
    case "$1" in
        Only_5G)    echo "5G SA" ;;
        LTE_AND_5G) echo "5G NSA" ;;
        Only_LTE)   echo "4G" ;;
        WL_AND_5G)  echo "自动" ;;
        "")         echo "自动" ;;
        *)          echo "$1" ;;
    esac
}

# ---------- 屏幕提示（没有 msg 通道时的兜底实现）----------
# 页面底部有 {{TOAST}} 令牌，由二进制渲染。这里给 msg_set 一个落盘实现，
# 避免 do_switch 里出现 "msg_set: not found"（本次真机就报了）。
MSG=/tmp/u60pro-simslot.msg
msg_set() {
    printf '%s|%s\n' "$(date +%s)" "$1" > "$MSG" 2>/dev/null
}

# 读回提示。返回纯文案；超过 $1 秒（默认 8）视为过期不显示。
msg_get() {
    [ -f "$MSG" ] || return 0
    _mt=$(sed -n 's/^\([0-9]*\)|.*/\1/p' "$MSG" 2>/dev/null | head -n1)
    _mx=$(sed -n 's/^[0-9]*|\(.*\)$/\1/p' "$MSG" 2>/dev/null | head -n1)
    case "$_mt" in ''|*[!0-9]*) return 0 ;; esac
    [ -n "$_mx" ] || return 0
    _nw=$(date +%s 2>/dev/null || echo 0)
    case "$_nw" in ''|*[!0-9]*) return 0 ;; esac
    [ $((_nw - _mt)) -le "${1:-8}" ] || return 0
    printf '%s' "$_mx"
}

# 后台任务锁：同一时刻只允许一个切卡任务，避免连点把 modem 来回打。
BUSY=/tmp/u60pro-simslot.busy
busy_pid() {
    [ -f "$BUSY" ] || return 1
    _bp=$(cat "$BUSY" 2>/dev/null | tr -dc '0-9')
    [ -n "$_bp" ] || return 1
    [ -d "/proc/$_bp" ] || return 1
    echo "$_bp"
}

# ---------- 渲染 ----------
# 生成 subpages/simslot.html 的完整内容（含 {{...}} 令牌由二进制填充的不用）。
render() {
    j=$(sim_json)
    slot=$(cur_slot)
    n=$(detect_slots)

    s1=$(echo "$j" | jget sim_states)
    s2=$(echo "$j" | jget sim2_states)
    op1=$(echo "$j" | jget Operator)
    op2=$(echo "$j" | jget Operator2)
    ic1=$(echo "$j" | jget sim_iccid)
    ic2=$(echo "$j" | jget sim2_iccid)
    # 【v0.3.8.20】卡槽未激活时 sim2_iccid / Operator2 都是空的，
    # 但 uci 的 simcard_1_iccid 可能有值（贴片卡出厂就烧好了 ICCID）。
    # 没有就用它兜底，好让界面能显示运营商，而不是一片空白。
    [ -n "$ic2" ] || ic2=$(slot_hw_iccid 2)
    [ -n "$op2" ] || op2=$(op_from_iccid "$ic2")
    # 【v0.3.8.21】卡槽1 同样兜底：从卡槽2 切回来时，实体卡那一瞬间可能
    # sim_states / Operator 还没刷新，靠 simcard_0_iccid 也能正确显示运营商，
    # 而不是闪一下「—」或「未检测到」。
    [ -n "$ic1" ] || ic1=$(slot_hw_iccid 1)
    [ -n "$op1" ] || op1=$(op_from_iccid "$ic1")

    # cur_slot 已直接给 1 基，这里不再做 +1（旧代码 $((slot+1)) 在空值时还会报错）
    cur="$slot"
    case "$cur" in 1|2) ;; *) cur=1 ;; esac

    # 当前卡的网络信息（只有正在用的那张卡才有）
    nt=$(cat /tmp/u60-netinfo.json 2>/dev/null | sed -n 's/.*"network_type"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' | head -n1)
    bd=$(cat /tmp/u60-netinfo.json 2>/dev/null | sed -n 's/.*"nr5g_action_band"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' | head -n1)
    rs=$(cat /tmp/u60-netinfo.json 2>/dev/null | sed -n 's/.*"nr5g_rsrp"[[:space:]]*:[[:space:]]*\([-0-9]*\).*/\1/p' | head -n1)
    sb=$(cat /tmp/u60-netinfo.json 2>/dev/null | sed -n 's/.*"signalbar"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' | head -n1)
    [ -n "$nt" ] || nt="5G"
    [ -n "$bd" ] || bd=""
    [ -n "$sb" ] || sb="0"

    # network_type 是接口原值（SA / NSA / LTE ...），界面上要说人话
    case "$nt" in
        SA)   ntd="5G SA" ;;
        NSA)  ntd="5G NSA" ;;
        LTE)  ntd="4G" ;;
        *)    ntd="$nt" ;;
    esac

    # 网络健康描述（图2 的「5G 100%」位置）
    if [ "${sb:-0}" -ge 4 ] 2>/dev/null; then sig="信号良好"
    elif [ "${sb:-0}" -ge 2 ] 2>/dev/null; then sig="信号一般"
    else sig="信号较弱"; fi
    netline="$ntd"
    [ -n "$bd" ] && netline="$ntd · $bd"
    [ -n "$rs" ] && netline="$netline · ${rs} dBm"

    html1=''
    html2=''

    # ── 两个卡槽共用同一条渲染路径（v0.3.8.21）──
    # 【为什么必须共用】v0.3.8.20 只给卡槽2 加了 dual-capable「待激活可切」分支，
    # 卡槽1 还是 v0.3.8.12 的老代码 act:simhint:1。结果客户实测：
    #   卡槽1 -> 卡槽2 能切过去，卡槽2 -> 卡槽1 被 UI 拦住，
    #   提示「卡槽1里没有检测到 SIM 卡，插卡后才能切换」。
    # 两个卡槽各写一份逻辑 = 迟早跑偏，所以这里合并成一个函数：
    # 卡槽1/2 只差「名字 + 副标题」，判定与点击入口永远一致。
    #
    # 四态（判据与高级后台 main.js 同源：看 dual_capable，不看「卡读没读到」）：
    #   ① slot_ready=1                       → 在用 / 可切（act:simsw:N）
    #   ② 当前就在该槽 cur=N 且固件支持冷切换 → 使用中（modem 还没报 ready 也算在用）
    #   ③ 读不到卡 + 固件支持冷切换           → 待激活 · 点击切换尝试（act:simsw:N）
    #   ④ 读不到卡 + 固件不支持               → 无卡提示（act:simhint:N），避免无效切换断网
    #
    # 参数：$1 卡槽号(1|2) $2 副标题 $3 运营商文案 $4 slot_ready $5 dual_capable $6 当前槽
    slot_card() {
        _n=$1; _kind=$2; _opv=$3; _rdy=$4; _cap=$5; _cur=$6
        # ② 当前槽位即使没 ready 也要显示「使用中」：切过去正在激活的那十几秒里，
        # 若显示「无卡」，用户以为失败了会连点，反而把 modem 来回打乱。
        if [ "$_cur" = "$_n" ] && { [ "$_rdy" = "1" ] || [ "$_cap" = "1" ]; }; then
            cat <<EOF
<div class="card simcard active">
  <div class="simhd"><b>卡槽$_n</b><span class="simtag on">在用</span></div>
  <div class="simkind">$_kind</div>
  <div class="simop">$_opv</div>
  <div class="simnet"><span class="simnt">$ntd</span></div>
  <div class="simnow">使用中</div>
</div>
EOF
            return 0
        fi
        # ① 有可用卡：当前在用就是「在用」，否则给「切换」按钮
        if [ "$_rdy" = "1" ]; then
            cat <<EOF
<div class="card simcard">
  <div class="simhd"><b>卡槽$_n</b><span class="simtag nmb">可切</span></div>
  <div class="simkind">$_kind</div>
  <div class="simop">$_opv</div>
  <a href="act:simsw:$_n" class="simbtn">切换</a>
</div>
EOF
            return 0
        fi
        # ③ 读不到卡，但固件确实支持双卡冷切换（与高级后台同判据）→ 放行一次切换。
        #    内置卡/贴片卡常常「切过去激活一次才读得到 ICCID」，一刀切禁掉会让客户永远用不上；
        #    真没卡也不会断网 —— do_switch 里有 60 秒看门狗，失败自动切回原卡槽。
        if [ "$_cap" = "1" ]; then
            cat <<EOF
<a href="act:simsw:$_n" class="card simcard simlink">
  <div class="simhd"><b>卡槽$_n</b><span class="simtag off">待激活</span></div>
  <div class="simkind">$_kind</div>
  <div class="simop dim">点击切换尝试</div>
  <div class="simnet"><span class="simnt">&nbsp;</span></div>
  <div class="simhint">点此切换 &rsaquo;</div>
</a>
EOF
            return 0
        fi
        # ④ 固件不支持双卡冷切换：不给按钮，只提示，避免无效请求把网断掉
        cat <<EOF
<a href="act:simhint:$_n" class="card simcard simlink">
  <div class="simhd"><b>卡槽$_n</b><span class="simtag off">无卡</span></div>
  <div class="simkind">$_kind</div>
  <div class="simop dim">未检测到</div>
  <div class="simnet"><span class="simnt">&nbsp;</span></div>
  <div class="simhint">点此查看 &rsaquo;</div>
</a>
EOF
    }

    # slot_ready / dual_capable 都是 ubus+uci 往返，render 每秒会被调用多次，
    # 这里各算一次传进去，免得 2 张卡重复探 4 次。
    r1=$(slot_ready 1)
    r2=$(slot_ready 2)
    cap=$(dual_capable)

    html1=$(slot_card 1 "实体卡" "$(op_name "$op1")" "$r1" "$cap" "$cur")
    html2=$(slot_card 2 "内置卡" "$(op_name "$op2")" "$r2" "$cap" "$cur")


    # 【v0.3.8.12】操作反馈：屏幕程序不读 $MSG（它只认页面里的 HTML），
    # 所以点击后的结果必须由本脚本渲染成一张卡片，用户才看得到。
    _mg=$(msg_get 8)
    if [ -n "$_mg" ]; then
        msgline="<div class=\"card simmsg\">$_mg</div>"
    elif busy_pid >/dev/null 2>&1; then
        msgline="<div class=\"card simmsg\">正在切换中，请稍候…</div>"
    else
        msgline=""
    fi

    tit="SIM卡"

    # 双卡双待开关：状态来自 uci st_auto_switch_card_flag（接口无 getter）
    dv=$(dual_get)
    [ "$dv" = "1" ] && dualcls="on" || dualcls="off"
    if [ "$dv" = "1" ]; then
        dualsub="已开启，两张卡交替待机"
    else
        dualsub="只用卡槽1，另一张卡不待机"
    fi

    # 网络模式入口：点整块进 netmode.html（二进制内置页，四选一）
    nv=$(net_mode_raw)
    nlabel=$(net_mode_label "$nv")
    if [ "$nlabel" = "自动" ]; then
        netsub="自动 · 有 5G 用 5G，没有就用 4G"
    else
        netsub="当前 $nlabel · 点这里换模式"
    fi

    cat > "$PAGE" <<HTML
<!DOCTYPE html>
<html lang="zh-CN">
<head><meta charset="UTF-8"><link rel="stylesheet" href="style.css"></head>
<body class="{{THEME}}">
  {{STATUSBAR}}
  <div class="subtop"><a href="act:backfunc" id="bk" class="bk"></a><a href="act:backfunc" class="tl">$tit</a></div>
  <div class="card tgw simdual"><a href="act:simdual" class="sw $dualcls"><span class="kn"></span></a><span class="tl">双卡双待</span><span class="k">$dualsub</span></div>
  <div class="simrow">$html1$html2</div>
  $msgline
  <a href="act:sub:netmode.html" class="card tgw simnet2"><span class="tl">网络模式</span><span class="k">$netsub</span><span class="dv">›</span></a>
  <div class="k simfoot">移动网络新开约 20 秒，WiFi 不受影响</div>
  {{TOAST}}
  <div class="pgpad"></div>
</body>
</html>
HTML
}

# ---------- 日志监听（点击 -> 切卡） ----------
watch() {
    [ -f "$LOG" ] || : > "$LOG"
    # 【v0.3.8.11】watch 启动先渲染一次：install.sh 只铺占位模板、start.sh 只拉本进程，
    # 之前没有任何一处调用 render，屏幕永远停在「正在读取卡槽信息…」。
    render >/dev/null 2>&1
    say "watch up, page rendered"
    off=$(stat -c %s "$LOG" 2>/dev/null || echo 0)
    _tick=0
    while :; do
        # 每 10 秒自检一次：页面若还是占位模板（比如被安装器刷回、被别的脚本覆盖），
        # 就地补渲染，用户不用重启也能看到真实卡槽信息。
        _tick=$((_tick + 1))
        if [ $((_tick % 10)) -eq 0 ] && grep -q '正在读取卡槽信息' "$PAGE" 2>/dev/null; then
            render >/dev/null 2>&1
        fi
        # 【v0.3.8.12】提示文件变了就重绘一次：后台切卡的过程文案
        # （正在切换 -> 已切换/已切回）靠这里显示到屏幕上。
        _mv=$(cat "$MSG" 2>/dev/null)
        if [ "$_mv" != "${_msg_prev:-}" ]; then
            _msg_prev="$_mv"
            render >/dev/null 2>&1
        fi
        # 每轮重探：屏幕程序重启后日志可能换成另一个文件
        _nl=$(pick_log)
        if [ "$_nl" != "$LOG" ]; then LOG=$_nl; off=0; fi
        sz=$(stat -c %s "$LOG" 2>/dev/null || echo 0)
        if [ "$sz" -lt "$off" ]; then off=0; fi
        if [ "$sz" -gt "$off" ]; then
            hit=$(tail -c +$((off + 1)) "$LOG" 2>/dev/null \
                  | grep -o -e 'act:simsw:[0-9]*' -e 'act:simhint:[0-9]*' -e 'act:simdual' \
                  | tail -n 1)
            off=$sz
            case "${hit:-}" in
                act:simhint:1|act:simhint:2)
                    # 点了无卡槽位：给出明确原因，别再让用户以为「按钮坏了」
                    n=${hit#act:simhint:}
                    say "tap hint -> $n"
                    msg_set "卡槽 $n 里没有检测到 SIM 卡，插卡后才能切换（现在切过去会断网）"
                    render
                    ;;
                act:simsw:1|act:simsw:2)
                    n=${hit#act:simsw:}
                    say "tap switch -> $n"
                    if busy_pid >/dev/null 2>&1; then
                        msg_set "上一次切换还没完成，请稍等"
                    elif [ "$(slot_ready "$n")" != "1" ] && [ "$(dual_capable)" != "1" ]; then
                        # 既读不到卡、固件又不支持双卡冷切换 → 明确拒绝并说明原因
                        msg_set "卡槽 $n 未检测到 SIM 卡，已取消切换（避免断网）"
                    elif [ "$(slot_ready "$n")" != "1" ]; then
                        # 【v0.3.8.20】固件支持双卡但当前读不到卡：放行让用户切过去激活一次。
                        # 和高级后台行为一致，且 do_switch 内还有看门狗兜底。
                        msg_set "正在尝试激活卡槽 $n…若没卡会自动切回"
                        (
                            printf '%s\n' "$$" > "$BUSY"
                            do_switch "$n" >/dev/null 2>&1
                            rm -f "$BUSY"
                        ) &
                    elif [ "$(cur_slot)" = "$n" ]; then
                        msg_set "当前已经在卡槽 $n"
                    else
                        # 【v0.3.8.12】后台执行：do_switch 会轮询校验最多 60 秒，
                        # 同步跑会把 watch 主循环整段卡死，期间任何点击都收不到。
                        msg_set "正在切换到卡槽 $n…移动网络要重新注册，约 20 秒"
                        (
                            printf '%s\n' "$$" > "$BUSY"
                            do_switch "$n" >/dev/null 2>&1
                            rm -f "$BUSY"
                        ) &
                    fi
                    render
                    ;;
                act:simdual)
                    cur=$(dual_get)
                    if [ "$cur" = "1" ]; then nv=0; else nv=1; fi
                    say "tap dual -> $nv"
                    dual_set "$nv"
                    render
                    ;;
            esac
        fi
        sleep 1
    done
}

case "${1:-}" in
    render) render ;;
    watch) watch ;;
    slots) detect_slots ;;
    cur) cur_slot ;;
    dual) dual_get ;;
    dualon) dual_set 1; render ;;
    dualoff) dual_set 0; render ;;
    switch) do_switch "${2:-}" ;;
    *) echo "usage: $0 render|watch|slots|cur|dual|dual[on|off]|switch N" ;;
esac
