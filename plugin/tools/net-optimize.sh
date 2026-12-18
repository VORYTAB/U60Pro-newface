#!/bin/sh
# U60Pro 新面孔 · 网络优化（v0.3.9.8，2026-12-05）
#
# 背景（真机实测定位）：
#   1) IPv6 半残：运营商只下发 ::1 单主机路由，没有 /64 前缀。
#      实测 kuaishou.com 走 IPv6 直接失败(code=000)，走 IPv4 正常(301/280ms)；
#      2408:8000::1 / 240e:ff:9::1 / 2402:4e00:: / Cloudflare 全部 100% 丢包。
#      App 遇 v6 失败要反复重试才回退 v4，每次多等 2-5 秒 → 刷视频卡顿。
#      → 关闭 IPv6，强制走 IPv4（实测 31ms / 带宽充足）。
#   2) dnsmasq 缓存 300 太小：抖音/快手高频查大量 CDN 域名（每个视频分片都是新域名），
#      300 条几乎每次回源运营商 DNS（每次 20-30ms），几十个并发请求排队 → 卡。
#      → 提到 10000。
#   3) TCP 参数保守：
#      tcp_mtu_probing=0 → 1  开启 PMTU 探测，避免大包黑洞
#      tcp_fastopen     → 3    TFO，减少建连 RTT
#      tcp_rmem/wmem    → 16MB 高带宽链路大窗口
#      slow_start_after_idle=0 空闲后不重置拥塞窗口
#      tcp_notsent_lowat=65536 降低发送队列延迟
#      tcp_tw_reuse=1   复用 TIME_WAIT
#
# 实测效果：带宽波动 82KB/s~22MB/s（震荡）→ 5.4~8.9MB/s（平稳）；
#           8 路并发总带宽 1.09MB/s → 17.3MB/s。
#
# 说明：内核只编译 reno/cubic，无 BBR，不涉及。
# 幂等：可重复执行，不会累积副作用。

PLOG=/tmp/u60-netopt.log
say() { echo "[$(date '+%F %T')] $*" >> "$PLOG" 2>/dev/null; }

# ── 1) 关闭 IPv6 ────────────────────────────────────────────────
_n6=0
for i in all default; do
    if echo 1 > "/proc/sys/net/ipv6/conf/$i/disable_ipv6" 2>/dev/null; then
        _n6=$((_n6 + 1))
    fi
done
if [ -d /proc/sys/net/ipv6/conf ]; then
    for d in /proc/sys/net/ipv6/conf/*/; do
        n=$(basename "$d")
        [ "$n" = "all" ] && continue
        echo 1 > "$d/disable_ipv6" 2>/dev/null && _n6=$((_n6 + 1))
    done
fi
say "ipv6 disabled on $_n6 nodes"

# ── 2) TCP 参数 ────────────────────────────────────────────────
_t4() { echo "$2" > "/proc/sys/net/ipv4/$1" 2>/dev/null; }
_t4 tcp_mtu_probing 1
_t4 tcp_fastopen 3
_t4 tcp_rmem "4096 262144 16777216"
_t4 tcp_wmem "4096 65536 16777216"
_t4 tcp_slow_start_after_idle 0
_t4 tcp_notsent_lowat 65536
_t4 tcp_tw_reuse 1
say "tcp tuned: mtu_probing=$(cat /proc/sys/net/ipv4/tcp_mtu_probing 2>/dev/null) fastopen=$(cat /proc/sys/net/ipv4/tcp_fastopen 2>/dev/null)"

# ── 3) dnsmasq 缓存 300 → 10000 ─────────────────────────────────
_cur=$(uci get dhcp.lan_dns.cachesize 2>/dev/null)
if [ "$_cur" != "10000" ]; then
    if uci set dhcp.lan_dns.cachesize=10000 2>/dev/null && uci commit dhcp 2>/dev/null; then
        /etc/init.d/dnsmasq restart >/dev/null 2>&1
        say "dnsmaqq cachesize: $_cur -> 10000 (restarted)"
    else
        say "WARN dnsmasq cachesize set failed (cur=$_cur)"
    fi
else
    say "dnsmasq cachesize already 10000"
fi

exit 0
