#!/bin/sh
# 高铁模式 · 网络质量探测（NF-HSR-QOS v0.4.1）
#
# 用途：给屏幕详情页提供「延迟 / 丢包 / 抖动」三个指标，
#       对齐参考图里的「实时网络 · 高铁仪表」。
#
# 设计要点：
#   · 绝不在渲染线程里同步跑 ping —— 一次 3 包要 2 秒，会把 1fps 的
#     整页刷新直接拖到卡死。所以：detect 只 fork 一个后台进程去探测，
#     结果写到缓存文件，详情页只读缓存（0ms）。
#   · 缓存 8 秒内不重复探测，避免来回切页把设备 CPU 打满。
#   · 目标选 223.5.5.5（阿里 DNS，国内铁路沿线可达性最好）与
#     119.29.29.29（腾讯 DNS）做备用，任一通就用。
#   · 输出 KEY=VALUE 单行，方便 C 侧逐行解析。
#
# 用法：
#   hsr-qos.sh tick     触发一次后台探测（有缓存则跳过），立即返回
#   hsr-qos.sh read     输出缓存（没有就输出空值占位）
#   hsr-qos.sh run      前台执行一次探测（调试用）
#   hsr-qos.sh clear    清掉缓存

CACHE=/tmp/u60-hsr-qos.txt
LOCK=/tmp/u60-hsr-qos.lock
TTL=8

# ---- 一次探测 ----
probe() {
    target=""
    for t in 223.5.5.5 119.29.29.29 114.114.114.114; do
        if ping -c 1 -W 1 "$t" >/dev/null 2>&1; then target="$t"; break; fi
    done

    if [ -z "$target" ]; then
        echo "QOS=0"
        echo "LAT=--"
        echo "LOSS=--"
        echo "JIT=--"
        echo "QOSN=离线"
        return 0
    fi

    # 4 包，间隔 0.2s（mdev 由 ping 直接给出，等价于抖动）
    out=$(ping -c 4 -i 0.2 -W 2 "$target" 2>/dev/null)

    # 丢包率：BusyBox 与 iputils 的文案不同，两种都尝试
    loss=$(echo "$out" | sed -n 's/.*, \([0-9]*\)% packet loss.*/\1/p' | head -1)
    [ -n "$loss" ] || loss=$(echo "$out" | sed -n 's/.* \([0-9]*\)% packet loss.*/\1/p' | head -1)

    # rtt min/avg/max/mdev = a/b/c/d ms
    rtt=$(echo "$out" | sed -n 's/.*rtt[^=]*= *\([0-9.]*\)\/\([0-9.]*\)\/\([0-9.]*\)\/\([0-9.]*\).*/\2 \4/p' | head -1)
    avg=$(echo "$rtt" | cut -d' ' -f1)
    mdev=$(echo "$rtt" | cut -d' ' -f2)

    [ -n "$loss" ] || loss=100
    [ -n "$avg" ]  || avg=0
    [ -n "$mdev" ] || mdev=0

    # 取整，屏幕上不显示小数更干净
    avgi=$(printf '%.0f' "$avg" 2>/dev/null || echo 0)
    jiti=$(printf '%.0f' "$mdev" 2>/dev/null || echo 0)

    echo "QOS=1"
    echo "LAT=$avgi"
    echo "LOSS=$loss"
    echo "JIT=$jiti"
    # 一句话结论，给详情页顶部用
    if [ "$loss" -ge 50 ]; then
        echo "QOSN=链路不稳"
    elif [ "$avgi" -le 60 ] && [ "$jiti" -le 20 ]; then
        echo "QOSN=非常稳"
    elif [ "$avgi" -le 120 ] && [ "$jiti" -le 50 ]; then
        echo "QOSN=良好"
    else
        echo "QOSN=一般"
    fi
    return 0
}

case "$1" in
    run)
        probe
        exit 0
        ;;
    read)
        if [ -s "$CACHE" ]; then
            cat "$CACHE"
        else
            printf 'QOS=-1\nLAT=--\nLOSS=--\nJIT=--\nQOSN=检测中\n'
        fi
        exit 0
        ;;
    tick)
        # 缓存还新鲜就不动
        if [ -s "$CACHE" ]; then
            now=$(date +%s)
            mt=$(stat -c %Y "$CACHE" 2>/dev/null || echo 0)
            [ $((now - mt)) -lt "$TTL" ] && exit 0
        fi
        # 已有探测在跑就不重复
        [ -f "$LOCK" ] && exit 0
        : > "$LOCK"
        (
            probe > "$CACHE.tmp" 2>/dev/null
            mv -f "$CACHE.tmp" "$CACHE" 2>/dev/null
            rm -f "$LOCK"
        ) >/dev/null 2>&1 &
        exit 0
        ;;
    clear)
        rm -f "$CACHE" "$LOCK" "$CACHE.tmp" 2>/dev/null
        exit 0
        ;;
    *)
        echo "usage: $0 <tick|read|run|clear>" >&2
        exit 2
        ;;
esac