#!/bin/sh
# U60Pro 新面孔 · 数据链路看门狗 (v0.3.9.8)
#
# ── 背景 ───────────────────────────────────────────────────────────
# 真机现象：信号满格突然没网，手动关开一次「数据网络」开关才恢复。
#
# dmesg 实测证据（ipa-wan upstreamEvent）：
#   [240991.7] UPSTREAM=  <STATE=DOWN>          ← 断网
#   [241033.7] UPSTREAM=rmnet_data0 <STATE=UP>  ← 42 秒后自愈
#   [245616.9] UPSTREAM=  <STATE=DOWN>          ← 又断
#   [245637.0] UPSTREAM=rmnet_data0 <STATE=UP>  ← 20 秒后自愈
# 也就是说 QMI 数据呼叫（PDN bearer）会偶发掉线，掉线后
#   · rmnet_data0 的 IP / 默认路由 仍在（表面看一切正常，信号满格）
#   · 但上行数据通路已 DOWN → 实际发不出包
#   · 系统没有自动恢复机制，只能人工拨一下数据开关
#
# 本脚本做的就是补上这个自动恢复：
#   探测失败 → 分级恢复 → 记录日志 → 冷却退避
#
# ── 设计要点 ───────────────────────────────────────────────────────
# 1) 三级探测，避免误判（国内 8.8.8.8 / 114.114.114.114 经常丢包，
#    不能单点判断，mwan3 就是被这俩坑到全部 down(31)）：
#     ① carrier 位：rmnet_data0 的物理载波，0 说明链路已断
#     ② 网关：默认路由的下一跳，通说明本地链路 OK
#     ③ 外网：223.5.5.5（阿里）为主，119.29.29.29（腾讯）备
#    只有「网关也不通」或「网关通但两个外网都不通」才判定断网。
# 2) 恢复分级，从轻到重：
#     ① /etc/init.d/tlpd restart   重新发起 PDN 呼叫（最轻，不断 WiFi）
#     ② 循环 rmnet_data0 的 qmi 数据开关（等价用户手拨数据开关）
#     ③ 若仍失败 → 冷却 5 分钟再试，避免把 tlpd 反复杀掉
# 3) tlpd restart 只影响数据呼叫，不动 WiFi / 屏幕 / 广告拦截。
# 4) 全程幂等，可重复执行。

LOG=/tmp/u60netdog.log

say() {
    # 日志限量：超过 128KB 就截一半，避免长期运行撑爆 /tmp
    [ -f "$LOG" ] && [ "$(stat -c%s "$LOG" 2>/dev/null || echo 0)" -gt 131072 ] && \
        tail -c 65536 "$LOG" > "$LOG.t" 2>/dev/null && mv -f "$LOG.t" "$LOG" 2>/dev/null
    echo "[$(date '+%F %T')] $*" >> "$LOG" 2>/dev/null
}

# ── 探测 ───────────────────────────────────────────────────────────
IF=rmnet_data0

_has_if() {
    [ -d "/sys/class/net/$IF" ]
}

_carrier() {
    cat "/sys/class/net/$IF/carrier" 2>/dev/null | tr -dc '0-9'
}

_gw() {
    ip route 2>/dev/null | awk '/^default/ && /'$IF'/ {for(i=1;i<=NF;i++) if($i=="via") print $(i+1); exit}'
}

_ping() {
    # $1=目标 $2=次数 $3=超时秒
    ping -c "${2:-2}" -W "${3:-2}" -q "$1" >/dev/null 2>&1
}

_online() {
    # 外网三探针，任一通过即算通。
    # 注意：只看外网！运营商 CGNAT 网关（如 10.182.6.x，属 100.64/10 段）
    # 普遍不响应 ICMP，拿它当判据会 100% 误判断网（本机实测网关 ping 全丢包，
    # 但 223.5.5.5 0% 丢包、上网一切正常）。
    _ping 223.5.5.5 2 2 && return 0
    _ping 119.29.29.29 2 2 && return 0
    # HTTP 兜底：部分运营商禁 ICMP 但放行 TCP
    _http_ok && return 0
    return 1
}

_http_ok() {
    # 35x/200/204 都算通；-m 5 秒超时，避免长阻塞
    _c=$(curl -s -o /dev/null -m 5 -w '%{http_code}' http://connect.rom.miui.com/generate_204 2>/dev/null)
    case "$_c" in
        200|204|301|302|307) return 0 ;;
    esac
    _c=$(curl -s -o /dev/null -m 5 -w '%{http_code}' http://www.baidu.com/ 2>/dev/null)
    case "$_c" in
        200|301|302) return 0 ;;
    esac
    return 1
}

# 检查结果：0=正常 1=断网
check_link() {
    _has_if || { echo "no-if"; return 1; }
    [ "$(_carrier)" = "0" ] && { echo "carrier-down"; return 1; }
    # 没有默认路由 = 拨号失败，必断
    _g=$(_gw)
    [ -z "$_g" ] && { echo "no-gateway"; return 1; }
    # 【关键】只看外网连通性，不拿网关 ICMP 当判据（CGNAT 网关不响应 ping）
    _online && { echo "ok"; return 0; }
    echo "no-internet"; return 1
}

# ── 恢复 ───────────────────────────────────────────────────────────
recover_l1() {
    # 一级：重启 tlpd，重新发起 PDN 呼叫。不动 WiFi/屏幕。
    say "L1: restarting tlpd"
    /etc/init.d/tlpd restart >/dev/null 2>&1
    sleep 8
    _online && { say "L1: recovered"; return 0; }
    say "L1: still down"
    return 1
}

recover_l2() {
    # 二级：走一遍「关 → 开」数据开关。
    # 设备上等价于 rmnet_data0 链路重置，用创建/删除 vnd 或 tc 清空实现都不稳，
    # 这里采用最贴近用户手动操作的：netifd 重载 + 重新分配 IP，最后兜底重启 tlpd。
    say "L2: bounce data link"
    # 记录原 IP，便于恢复后确认是否换 IP
    _old=$(ip -4 addr show "$IF" 2>/dev/null | awk '/inet /{print $2; exit}')
    say "L2: old ip=$_old"
    # 彻底停掉再起来（比 restart 更彻底：释放旧 PDN 会话）
    /etc/init.d/tlpd stop >/dev/null 2>&1
    sleep 3
    /etc/init.d/tlpd start >/dev/null 2>&1
    # 等最多 25 秒，每 3 秒探一次
    _i=0
    while [ "$_i" -lt 8 ]; do
        sleep 3
        _i=$((_i + 1))
        if _online; then
            _new=$(ip -4 addr show "$IF" 2>/dev/null | awk '/inet /{print $2; exit}')
            say "L2: recovered after ${_i}x3s, new ip=$_new"
            return 0
        fi
    done
    say "L2: failed"
    return 1
}

# ── 主流程 ─────────────────────────────────────────────────────────
# 状态：连续失败计数、冷却截止时间
FAILS_FILE=/tmp/.u60netdog.fails
COOL_FILE=/tmp/.u60netdog.cool
FAILS=$(cat "$FAILS_FILE" 2>/dev/null | tr -dc '0-9'); [ -z "$FAILS" ] && FAILS=0
NOW=$(date +%s)

# 冷却中直接退出（由 guard.sh 定期再调）
COOL=$(cat "$COOL_FILE" 2>/dev/null | tr -dc '0-9')
if [ -n "$COOL" ] && [ "$NOW" -lt "$COOL" ]; then
    exit 0
fi

STATE=$(check_link)
RC=$?

if [ $RC -eq 0 ]; then
    # 正常：清失败计数
    [ "$FAILS" != "0" ] && say "link ok (was fails=$FAILS)"
    echo 0 > "$FAILS_FILE" 2>/dev/null
    rm -f "$COOL_FILE" 2>/dev/null
    exit 0
fi

# 断网：累计失败。连续 2 次（约 20 秒）才动手，避免运营商瞬断误触发
FAILS=$((FAILS + 1))
echo "$FAILS" > "$FAILS_FILE" 2>/dev/null
say "link down ($STATE) fails=$FAILS"

if [ "$FAILS" -lt 2 ]; then
    exit 0
fi

# 开始恢复
if recover_l1; then
    echo 0 > "$FAILS_FILE" 2>/dev/null
    exit 0
fi

if recover_l2; then
    echo 0 > "$FAILS_FILE" 2>/dev/null
    exit 0
fi

# 两级都失败：进入 5 分钟冷却，避免把 tlpd 反复杀掉导致更糟
echo $((NOW + 300)) > "$COOL_FILE" 2>/dev/null
echo 0 > "$FAILS_FILE" 2>/dev/null
say "L1/L2 both failed, cooling down 300s"

exit 0