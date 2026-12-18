#!/bin/sh
# U60Pro新面孔 · 中兴云控解除  (v1.0)
#
# 作用：阻断中兴云端（ZTE cloud）的上报/下发通道，避免云控改参数、远程下发策略、
#       统计上报占带宽。
#
# 三重阻断（与 KANO 插件同思路，但落到本机 shell）：
#   1) hosts：把 zte 云控域名指到 127.0.0.1（DNS 层）
#   2) iptables：把域名解析到的真实 IP 在内核层 DROP（IP 直连上报也拦得住）
#   3) 进程：可选 kill 掉中兴云控相关进程
#
# 状态文件：/data/cloudctl/state     （on / off）
# 日志：    /data/cloudctl/cloudctl.log
#
# 用法： sh cloudctl.sh on|off|status|repair|killprocs|procs [on|off]
set -u

DIR=/data/cloudctl
STATE="$DIR/state"
LOG="$DIR/cloudctl.log"
HOSTS=/etc/hosts
RCLOCAL=/etc/rc.local
MARK="# u60pro cloudctl"
CHAIN=U60_CLOUD
CHAIN_P=U60_CLOUD_P

# 【2026-11-20 修复：局域网设备绕过 hosts】
# /etc/hosts 只影响本机自己的解析。挂在这个路由后面的手机/电脑走的是
# dnsmasq，云控域名照样能解析到真实 IP —— 实测 cloud.zte.com.cn 就
# 没返回 127.0.0.1。所以在 dnsmasq 层也铺一份 server=/域名/ 把它按
# NXDOMAIN 打掉（和广告拦截同一套机制）。
DDIR=/tmp/dnsmasq.d
DCLOUD=$DDIR/nf-cloud.conf

# 云控常走端口（诊断走 9000+）
# 【2026-11-25 修复 · 收窄端口范围，避免误伤正常业务】
# 原先是 "8883 1883 9000 9001 9002"，其中：
#   · 8883 = MQTT over TLS，1883 = MQTT 明文
#     这两个是**行业通用端口**，大量 IoT 设备、智能家居、自建 MQTT
#     broker（HomeAssistant / EMQX / Mosquitto）都用它。原先无条件 DROP
#     会让用户的这类客户端「莫名连不上」，且极难排查（无日志、只是超时）。
#     中兴云控即使走 MQTT，其域名也已被 hosts + dnsmasq 双层打死，
#     端口层不必再兜这一刀，所以移除。
#   · 9000/9001/9002 = 中兴诊断/云控专用，保留。
CLOUD_PORTS="9000 9001 9002"

# 云控域名（上报 / 下发 / OTA / 诊断 / MQTT 推送）
# 【2026-11-25 修复 · 按实测结果清理陈旧域名】
# 实测（外部 DNS 223.5.5.5，2026-11-25）14 个历史域名里 13 个已 NXDOMAIN：
#   applog / update / ztediag / zteiot / api / log / report / diag /
#   mqtt / fota / push / telemetry / stats  全部已下线
# 只剩 cloud.zte.com.cn → 183.238.250.74 仍有效。
#
# 后果：fw_apply 按域名解析真实 IP 去 DROP，域名没了就解析不到 →
#       设备上长期 fw=1（只有 1 条陈旧 IP 规则），内核层等于没拦。
#       这不是程序 bug，是名单过期。
#
# 处理：已下线的域名从「解析 IP」窗口里摘掉（避免每个域名都做一次
#       无用 nslookup，开机时白等 14 次 DNS 超时），但仍保留在 hosts
#       与 dnsmasq 的拦截名单里 —— 万一将来重新启用，DNS 层立刻生效，
#       又不会拖慢开机。
#
# 分两组：
#   ACTIVE_DOMAINS —— 实测仍可解析，需要抓真实 IP 上内核 DROP
#   DORMANT_DOMAINS —— 已下线，只铺 hosts / dnsmasq（零成本兜底）
ACTIVE_DOMAINS="cloud.zte.com.cn"
DORMANT_DOMAINS="applog.zte.com.cn update.zte.com.cn ztediag.zte.com.cn zteiot.zte.com.cn \
api.zte.com.cn log.zte.com.cn report.zte.com.cn diag.zte.com.cn \
mqtt.zte.com.cn fota.zte.com.cn push.zte.com.cn telemetry.zte.com.cn stats.zte.com.cn"
DOMAINS="$ACTIVE_DOMAINS $DORMANT_DOMAINS"

# 云控相关进程名
PROCS="zte_cloud zte_daemon zte_security zte_agent zte_cloudmgr zte_diag ztecloud \
zte_diagd cloud_agent zte_mqtt zte_report"

say() { echo "[$(date '+%F %T')] $*" >> "$LOG" 2>/dev/null; }
mkdir -p "$DIR" 2>/dev/null

# ── 状态 ────────────────────────────────────────────────────────────────
st_get() {
    if [ -f "$STATE" ]; then
        v=$(sed -n '1p' "$STATE" 2>/dev/null | tr -d ' \r\n')
        case "$v" in on|off) echo "$v"; return ;; esac
    fi
    # 没有状态文件时按 hosts 是否已注入判断，避免状态与实际不一致
    if grep -q "127.0.0.1 applog.zte.com.cn" "$HOSTS" 2>/dev/null; then echo on
    else echo off; fi
}
st_set() { printf '%s\n' "$1" > "$STATE" 2>/dev/null; }

has_iptables() { command -v iptables >/dev/null 2>&1; }

# 内核层已 DROP 的 IP 条数
fw_count() {
    has_iptables || { echo 0; return; }
    n=$(iptables -L "$CHAIN" -n 2>/dev/null | grep -c DROP)
    case "${n:-}" in ''|*[!0-9]*) echo 0 ;; *) echo "$n" ;; esac
}
# hosts 里已注入的域名条数
hosts_count() {
    n=0
    for d in $DOMAINS; do
        grep -q "^127\.0\.0\.1[[:space:]]*$d\([[:space:]]\|$\)" "$HOSTS" 2>/dev/null && n=$((n + 1))
    done
    echo "$n"
}
# 云控进程是否在跑（返回 0=在跑）
proc_alive() {
    for p in $PROCS; do
        pidof "$p" >/dev/null 2>&1 && return 0
    done
    return 1
}
# 在跑的进程名列表（逗号分隔，供页面显示）
proc_list() {
    out=""
    for p in $PROCS; do
        if pidof "$p" >/dev/null 2>&1; then
            [ -n "$out" ] && out="$out,$p" || out="$p"
        fi
    done
    printf '%s' "$out"
}

# ── hosts 注入 / 清理 ───────────────────────────────────────────────────
hosts_apply() {
    [ -f "$HOSTS" ] || return 1
    # 先清掉旧标记段（幂等，重复执行不会累积）
    hosts_clean 2>/dev/null
    {
        printf '\n%s\n' "$MARK"
        for d in $DOMAINS; do printf '127.0.0.1 %s\n' "$d"; done
        printf '%s-end\n' "$MARK"
    } >> "$HOSTS" 2>/dev/null
    hosts_count
}
hosts_clean() {
    [ -f "$HOSTS" ] || return 0
    # 删掉标记段（含标记行本身）
    sed -i '/# u60pro cloudctl/,/# u60pro cloudctl-end/d' "$HOSTS" 2>/dev/null
    # 再兜底删掉裸的域名行（旧版脚本可能只写了行没写标记）
    for d in $DOMAINS; do
        sed -i "/^127\.0\.0\.1[[:space:]]*$d\([[:space:]]\|$\)/d" "$HOSTS" 2>/dev/null
    done
    return 0
}

# ── iptables 规则 ──────────────────────────────────────────────────────
fw_apply() {
    has_iptables || { echo 0; return 0; }
    iptables -N "$CHAIN" 2>/dev/null
    # 挂到 OUTPUT 最前面（只挂一次）
    iptables -C OUTPUT -j "$CHAIN" 2>/dev/null || iptables -I OUTPUT 1 -j "$CHAIN" 2>/dev/null
    iptables -F "$CHAIN" 2>/dev/null
    # 先把域名解析成真实 IP（此刻 hosts 已改成 127.0.0.1，所以要在改 hosts 前解析；
    # 这里用 /etc/resolv.conf 的 DNS 直接问，绕过 hosts）
    : > /tmp/u60_cloud_ips.txt 2>/dev/null
    # 【2026-11-25 修复】只对 ACTIVE_DOMAINS 做真实 IP 解析。
    # 原先遍历 $DOMAINS（14 个），其中 13 个已经 NXDOMAIN，每个还要
    # 依次问 3 个外部 DNS（223.5.5.5 / 119.29.29.29 / 114.114.114.114），
    # 开机时最坏情况是 13 × 3 次 DNS 超时 ≈ 数十秒，白拖慢开机且没意义
    # （解析不到就没有 IP 可 DROP）。DORMANT_DOMAINS 已被 hosts+dnsmasq
    # 拦住，内核层无需再兜。
    for d in $ACTIVE_DOMAINS; do
        # nslookup 优先，其次 getent，最后 ping
        # 一个域名常有多个 A 记录，全都要拦（原版 head -n1 只拦到第一个，
        # 实测 14 个域名最后只 DROP 了 1 个 IP，等于没拦）。
        #
        # 【2026-11-20】必须问「外部 DNS」而不是本地 127.0.0.1：
        # 走到这里时 hosts 已经铺好，本地 dnsmasq 会直接回 127.0.0.1，
        # 于是永远解析不到真实 IP —— 这就是之前 fw 只有 1 条的原因。
        # 【2026-11-20 修复：BusyBox nslookup 输出格式】
        # BusyBox 的 nslookup 打的是 "Address:\t1.2.3.4"，第一段 Address 是
        # DNS 服务器本身（还带 ":53" 端口），原始正则只认 "Address 1: x" 这种
        # 带序号的写法 -> 一个 IP 都抽不出来，于是 14 个域名只 DROP 了历史残留
        # 的那 1 条（fw=1）。这里改成：只在 Name: 之后收集 Address 行，并校验
        # 是否合法 IPv4、剔除回环。
        got=0
        for rs in 223.5.5.5 119.29.29.29 114.114.114.114; do
            nslookup "$d" "$rs" 2>/dev/null \
                | awk '/^Name:/{seen=1;next} seen && /^Address:/{
                           sub(/^Address:[ \t]*/,""); print }' \
                | grep -E '^[0-9]{1,3}(\.[0-9]{1,3}){3}$' \
                | grep -v '^127\.' >> /tmp/u60_cloud_ips.txt 2>/dev/null && got=1
        done
        # 外部 DNS 不通时的兜底（会拿到真实 IP，因为 hosts 只影响本机 getent）
        if [ "$got" = 0 ]; then
            getent hosts "$d" 2>/dev/null | awk '{print $1}' | grep -v '^127\.' \
                >> /tmp/u60_cloud_ips.txt 2>/dev/null
        fi
    done
    sort -u /tmp/u60_cloud_ips.txt 2>/dev/null | while read -r ip; do
        [ -n "${ip:-}" ] || continue
        case "$ip" in 127.*|0.0.0.0|'') continue ;; esac
        iptables -A "$CHAIN" -d "$ip" -j DROP 2>/dev/null
    done
    rm -f /tmp/u60_cloud_ips.txt 2>/dev/null
    fw_count
}
fw_clean() {
    has_iptables || return 0
    iptables -D OUTPUT -j "$CHAIN" 2>/dev/null
    # OUTPUT 里可能挂了多条（重复执行过），循环删干净
    i=0
    while [ $i -lt 5 ]; do
        iptables -C OUTPUT -j "$CHAIN" 2>/dev/null || break
        iptables -D OUTPUT -j "$CHAIN" 2>/dev/null
        i=$((i + 1))
    done
    iptables -F "$CHAIN" 2>/dev/null
    iptables -X "$CHAIN" 2>/dev/null
    return 0
}

# ── dnsmasq 层拦截（局域网设备也生效）────────────────────────────────
dns_apply() {
    [ -d "$DDIR" ] || mkdir -p "$DDIR" 2>/dev/null
    newf=/tmp/.nf-cloud.new
    {
        printf '# u60pro cloudctl - block ZTE cloud domains\n'
        for d in $DOMAINS; do
            printf 'server=/%s/\n' "$d"
        done
    } > "$newf" 2>/dev/null
    # 内容完全一致就不重启 dnsmasq：重启会打断 log-queries / 广告统计链路
    om=$(md5sum "$DCLOUD" 2>/dev/null | cut -d' ' -f1)
    nm=$(md5sum "$newf" 2>/dev/null | cut -d' ' -f1)
    if [ -n "$om" ] && [ "$om" = "$nm" ]; then
        rm -f "$newf" 2>/dev/null
        dns_count
        return 0
    fi
    mv -f "$newf" "$DCLOUD" 2>/dev/null
    chmod 644 "$DCLOUD" 2>/dev/null
    dns_reload
    dns_count
}
dns_clean() {
    rm -f "$DCLOUD" 2>/dev/null
    dns_reload
    return 0
}
dns_count() {
    [ -f "$DCLOUD" ] || { echo 0; return; }
    n=$(grep -c '^server=/' "$DCLOUD" 2>/dev/null)
    case "${n:-}" in ''|*[!0-9]*) echo 0 ;; *) echo "$n" ;; esac
}
# 重载 dnsmasq：优先只发 SIGHUP（不断 DNS 服务），失败再走 init.d
dns_reload() {
    if pidof dnsmasq >/dev/null 2>&1; then
        # 改了 conf-dir 里的文件，必须重启进程才会重新读目录
        /etc/init.d/dnsmasq restart >/dev/null 2>&1 \
            || /etc/init.d/dnsmasq start >/dev/null 2>&1
    fi
    return 0
}

# ── 云控专用端口阻断（兜底：域名/IP 都在变，端口相对固定）──────────
ports_apply() {
    has_iptables || { echo 0; return 0; }
    iptables -N "$CHAIN_P" 2>/dev/null
    iptables -C OUTPUT -j "$CHAIN_P" 2>/dev/null || iptables -I OUTPUT 1 -j "$CHAIN_P" 2>/dev/null
    iptables -F "$CHAIN_P" 2>/dev/null
    # 【2026-11-20 修复：-m state 模块缺失】
    # 本机是 iptables v1.8.8 (legacy)，xt_state 没编进内核：
    #   iptables: Couldn't load match `state':No such file or directory
    # 于是 5 条端口规则全失败 -> ports=0。改用 conntrack 扩展（已实测可用），
    # 若 conntrack 也不可用，则退化为无条件 DROP（云控端口不像 443/80 那样
    # 承担本机主动业务，直接挡掉是安全的）。
    n=0
    # 【2026-11-20 修复：不要把回环打死】
    # 这条链挂在 OUTPUT 最前面，--dport 9000 也会命中 127.0.0.1:9000
    # （本机代理/面板常驻端口，如 Clash 混合口）。必须先放行回环。
    iptables -A "$CHAIN_P" -d 127.0.0.0/8 -j RETURN 2>/dev/null
    for p in $CLOUD_PORTS; do
        if iptables -A "$CHAIN_P" -p tcp --dport "$p" -m conntrack --ctstate NEW -j DROP 2>/dev/null; then
            n=$((n + 1))
        elif iptables -A "$CHAIN_P" -p tcp --dport "$p" -j DROP 2>/dev/null; then
            n=$((n + 1))
        fi
    done
    echo "$n"
}
ports_clean() {
    has_iptables || return 0
    i=0
    while [ $i -lt 5 ]; do
        iptables -C OUTPUT -j "$CHAIN_P" 2>/dev/null || break
        iptables -D OUTPUT -j "$CHAIN_P" 2>/dev/null
        i=$((i + 1))
    done
    iptables -F "$CHAIN_P" 2>/dev/null
    iptables -X "$CHAIN_P" 2>/dev/null
    return 0
}

# ── 杀进程 ─────────────────────────────────────────────────────────────
kill_procs() {
    n=0
    for p in $PROCS; do
        if pidof "$p" >/dev/null 2>&1; then
            killall -9 "$p" 2>/dev/null && n=$((n + 1))
        fi
    done
    echo "$n"
}

# ── 开机自启 ───────────────────────────────────────────────────────────
# 判定「开机自启」是否已挂上。
# 【v0.3.8.46 重构】原来靠改 rc.local 文本控制开关，有两个致命缺陷：
#   1) boot_off 的 sed 会把自启段里的 `sh .../cloudctl.sh boot` 也替换成空操作，
#      再跑一次 on 就永远装不回去（页面报「已关」且无法恢复）；
#   2) 反复 sed 容易把 rc.local 写坏（历史事故：整段自启失效）。
# 现在改为：rc.local 里的钩子**常驻不动**，开关只看状态文件 .boot_on。
#   boot 分支开头读它：关着就直接退出。这样改开关永不碰 rc.local，绝对安全。
BOOTFLAG=$DIR/.boot_on
boot_hook_present() {
    # 只要 rc.local 里还存在我们的启动调用，就算「钩子在」
    [ -f "$RCLOCAL" ] || return 1
    grep -q 'cloudctl[.]sh boot' "$RCLOCAL" 2>/dev/null && return 0
    return 1
}
boot_enabled() {
    # 用户开关：没关过就默认启用。
    # 老版本设备上没有 .boot_on/.boot_off，此时按「启用」处理（保持原有行为），
    # 否则升级后云控开机自启会突然消失。
    if [ -f "$DIR/.boot_off" ]; then return 1; fi
    return 0
}
boot_on() {
    [ -d "$DIR" ] || mkdir -p "$DIR" 2>/dev/null
    rm -f "$DIR/.boot_off" 2>/dev/null
    date > "$BOOTFLAG" 2>/dev/null || : > "$BOOTFLAG" 2>/dev/null
    # 钩子缺失才去补（补的时候插在 exit 0 之前，且做语法自检）
    if ! boot_hook_present; then
        _ensure_hook
    fi
    return 0
}
boot_off() {
    [ -d "$DIR" ] || mkdir -p "$DIR" 2>/dev/null
    date > "$DIR/.boot_off" 2>/dev/null || : > "$DIR/.boot_off" 2>/dev/null
    rm -f "$BOOTFLAG" 2>/dev/null
    # 【不删 rc.local 里的钩子】只把开关状态关掉，boot 分支自己会跳过。
    # 这样既不会再把 rc.local 写坏，也保证随时可以重新打开。
    return 0
}
_ensure_hook() {
    [ -f "$RCLOCAL" ] || return 1
    cp -f "$RCLOCAL" /tmp/rc.local.booton.bak 2>/dev/null
    _blk=$(mktemp)
    printf '\n%s\n' "$MARK" > "$_blk"
    printf '[ -x /data/cloudctl/cloudctl.sh ] && sh /data/cloudctl/cloudctl.sh boot\n' >> "$_blk"
    printf '%s-end\n' "$MARK" >> "$_blk"
    _n=$(awk '/^[[:space:]]*exit 0[[:space:]]*$/{print NR; exit}' "$RCLOCAL")
    _out=$(mktemp)
    if [ -n "$_n" ]; then
        head -n $((_n - 1)) "$RCLOCAL" > "$_out"
        cat "$_blk" >> "$_out"
        tail -n +"$_n" "$RCLOCAL" >> "$_out"
    else
        cat "$RCLOCAL" > "$_out"
        cat "$_blk" >> "$_out"
    fi
    rm -f "$_blk"
    if sh -n "$_out" 2>/dev/null; then
        cat "$_out" > "$RCLOCAL"
        chmod 755 "$RCLOCAL" 2>/dev/null
        rm -f "$_out"
        return 0
    fi
    rm -f "$_out"
    return 1
}

# ── 主命令 ─────────────────────────────────────────────────────────────
case "${1:-status}" in
    on)
        st_set on
        # 【v0.3.8.46 修复：顺序】必须先把域名解析成真实 IP、铺好内核层，
        # 再去改 /etc/hosts。反过来的话 hosts 已把域名指向 127.0.0.1，
        # nslookup 拿到的全是 127.x（被 `grep -v '^127\.'` 过滤）→ fw=0。
        # 真机实测：先 hosts 后 fw 时 14 个域名一个 IP 都提取不到。
        fc=$(fw_apply)
        hc=$(hosts_apply)
        dc=$(dns_apply)
        pc=$(ports_apply)
        kc=$(kill_procs)
        boot_on
        say "ON hosts=$hc fw=$fc dns=$dc ports=$pc killed=$kc"
        echo "cloudctl ON (hosts=$hc fw=$fc dns=$dc ports=$pc killed=$kc)"
        ;;

    off)
        st_set off
        hosts_clean
        fw_clean
        dns_clean
        ports_clean
        boot_off
        # 恢复后把云控进程拉回来（中兴 rc 会在下次开机自启；这里尝试直接起）
        for s in /etc/init.d/zte_cloud /etc/init.d/zte_daemon; do
            [ -x "$s" ] && "$s" start >/dev/null 2>&1
        done
        say "OFF"
        echo "cloudctl OFF"
        ;;

    repair)
        # 重新应用当前状态（hosts 被别的程序改掉、iptables 被清空时用）
        cur=$(st_get)
        if [ "$cur" = on ]; then
            hc=$(hosts_apply); fc=$(fw_apply); dc=$(dns_apply); pc=$(ports_apply)
            say "repair hosts=$hc fw=$fc dns=$dc ports=$pc"
            echo "cloudctl REPAIR (hosts=$hc fw=$fc dns=$dc ports=$pc)"
        else
            hosts_clean; fw_clean; dns_clean; ports_clean; say "repair(off) cleaned"
            echo "cloudctl REPAIR (cleaned)"
        fi
        ;;

    boot)
        # 开机时由 rc.local 调用：只重建规则，不杀进程（避免和系统启动打架）
        # 【v0.3.8.46】用户把「开机自启」关掉时只删 .boot_on，这里读到就直接退出；
        # rc.local 里的钩子常驻不动，因此永远不会被写坏、也不会装不回去。
        if ! boot_enabled; then
            say "boot skipped (autostart disabled)"
            exit 0
        fi
        [ "$(st_get)" = on ] || exit 0
        # 【v0.3.8.46 关键修复：开机时序】
        # 旧实现一次性跑完就退出，实测重启后出现 dns:0 fw:0 ports:0：
        #   a) dns_reload 只在 `pidof dnsmasq` 成功时才重启，而开机时 dnsmasq
        #      还没起来 → 静默跳过 → nf-cloud.conf 写好了却从没被加载 → dns:0；
        #   b) fw_apply 要把域名解析成真实 IP，开机时上游 DNS/路由未就绪 →
        #      解析 0 个 IP → 内核层规则为空 → fw:0；
        #   c) ports_apply 依赖 iptables 内核模块，开机早期也可能还没就绪。
        # 因此改为「等 dnsmasq 就绪 + 多轮重试」，直到三个计数都正常或超时。
        # 整个 boot 仍在后台跑（rc.local 用 & 调用），不会阻塞开机。
        _wait_dnsmasq() {
            i=0
            while [ "$i" -lt 60 ]; do
                pidof dnsmasq >/dev/null 2>&1 && return 0
                sleep 1
                i=$((i + 1))
            done
            return 1
        }
        _wait_net() {
            # 等到能解析出一个公网名字，说明上游 DNS/路由已通（最多 60 秒）
            i=0
            while [ "$i" -lt 60 ]; do
                if nslookup www.baidu.com >/dev/null 2>&1 \
                   || nslookup cloud.zte.com.cn >/dev/null 2>&1; then
                    return 0
                fi
                sleep 1
                i=$((i + 1))
            done
            return 1
        }
        # 【v0.3.8.46 顺序】先等网络通、先解析真实 IP 铺内核层，最后才改 hosts。

        # 【2026-11-25 修复 · 消除与 rc.sh 的开机竞态】
        # rc.local 里 cloudctl 与 rc.sh 都是 `sh ... &` 并行启动，两者都会
        # restart dnsmasq：
        #   · cloudctl 走 dns_apply → /etc/init.d/dnsmasq restart
        #   · rc.sh   开机恢复广告规则/补 logging.conf 时也会 restart
        # 真机并发实测：同时起时出现过 dnsmasq 被连续 restart、53 端口
        # 短暂不可用，以及 statsd 重复拉起（多耗一个核）。
        #
        # 这里改成「等 rc.sh 把 dnsmasq 基线建好，我再动手」：
        # rc.sh 在末尾进入 while 巡检之前会拉起 statsd.sh，
        # 所以「statsd 进程存在」就是一个可靠的完成信号。
        # 最多等 40 秒，超时也照常继续（宁可轻微重叠，不能不做防护）。
        _wait_adblock_base() {
            i=0
            while [ "$i" -lt 40 ]; do
                pidof statsd.sh >/dev/null 2>&1 && return 0
                # rc.sh 可能因为「开机默认关闭广告拦截」而不拉 statsd，
                # 这时不能一直傻等：rc.sh 已退出且已过 2 秒 → 直接放行。
                # 注意不能写成 `A || B && return`：shell 里是 (A||B)&&C，
                # 会把「rc.sh 还在跑」也当成放行条件，等于没等。
                if ! pidof rc.sh >/dev/null 2>&1; then
                    [ "$i" -ge 2 ] && return 0
                fi
                sleep 1
                i=$((i + 1))
            done
            return 0
        }

        _wait_net
        _wait_adblock_base
        fw_apply >/dev/null 2>&1
        hosts_apply >/dev/null 2>&1
        _wait_dnsmasq
        dns_apply >/dev/null 2>&1
        ports_apply >/dev/null 2>&1
        # 多轮重试：每轮补齐三层，够数就提前退出（统计方式与 status 分支完全一致）
        _r=0
        _d=0; _p=0; _f=0
        while [ "$_r" -lt 10 ]; do
            _d=$(dns_count 2>/dev/null); case "${_d:-}" in ''|*[!0-9]*) _d=0 ;; esac
            _p=0
            if has_iptables; then
                _p=$(iptables -L "$CHAIN_P" -n 2>/dev/null | grep -c DROP)
            fi
            case "${_p:-}" in ''|*[!0-9]*) _p=0 ;; esac
            _f=$(fw_count 2>/dev/null); case "${_f:-}" in ''|*[!0-9]*) _f=0 ;; esac
            # dns 与 ports 都到位就收工（fw 依赖域名解析，离线时可能为 0，不强求）
            if [ "$_d" -gt 0 ] && [ "$_p" -gt 0 ]; then
                break
            fi
            if [ "$_d" -eq 0 ]; then
                _wait_dnsmasq
                dns_apply >/dev/null 2>&1
            fi
            [ "$_p" -eq 0 ] && ports_apply >/dev/null 2>&1
            [ "$_f" -eq 0 ] && fw_apply >/dev/null 2>&1
            sleep 3
            _r=$((_r + 1))
        done
        say "boot applied dns=$_d ports=$_p fw=$_f rounds=$_r"
        ;;

    booton)
        # 只挂开机自启钩子（不影响当前是否已解除），供屏幕页「开机自启」开关调用
        boot_on && say "boothook on" && echo "boothook ON"
        ;;
    bootoff)
        boot_off && say "boothook off" && echo "boothook OFF"
        ;;
    boottoggle)
        if boot_enabled; then
            boot_off; say "boothook -> off"; echo "boothook OFF"
        else
            boot_on;  say "boothook -> on";  echo "boothook ON"
        fi
        ;;
    killprocs)
        n=$(kill_procs)
        say "killprocs=$n"
        echo "killed $n"
        ;;

    status)
        st=$(st_get)
        hc=$(hosts_count)
        fc=$(fw_count)
        pl=$(proc_list)
        if proc_alive; then pa=yes; else pa=no; fi
        if boot_enabled && boot_hook_present; then bo=1; else bo=0; fi
        dc=$(dns_count)
        pc=0
        has_iptables && pc=$(iptables -L "$CHAIN_P" -n 2>/dev/null | grep -c DROP)
        case "${pc:-}" in ''|*[!0-9]*) pc=0 ;; esac
        echo "state: $st"
        echo "hosts: $hc / $(echo $DOMAINS | wc -w)"
        echo "dns: $dc"
        echo "fw: $fc"
        echo "ports: $pc"
        echo "proc: $pa"
        echo "procs: ${pl:-none}"
        echo "boot: $bo"
        ;;

    *)
        echo "usage: $0 {on|off|repair|status|killprocs|boot|booton|bootoff|boottoggle}"
        exit 1
        ;;
esac
