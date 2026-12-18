#!/bin/sh

# ── v2.4：统一北京时间（UTC+8）────────────────────────────
# 本机 libc 只认 TZ 环境变量，不读 /etc/localtime 也不读 /etc/TZ，
# 因此必须在脚本内显式导出，否则 date/os.date 会按 UTC 输出，
# 导致归档日期与面板/ZTE 界面相差 8 小时（凌晨时段差一天）。
export TZ=CST-8

# ============================================================
# U60 Pro 广告拦截 · 单源下载与转换
# 版本：v2.6（三源架构：StevenBlack + anti-AD + hagezi PRO）
#
# 用法：
#   srcupdate.sh steven   下载 StevenBlack hosts   -> steven.conf
#   srcupdate.sh antiad   下载 anti-AD dnsmasq     -> antiad.conf
#   srcupdate.sh hagezi   下载 hagezi Multi PRO    -> hagezi.conf
#
# 状态写入 /tmp/adblock_src_state.<name>，供 Web 轮询：
#   phase=download|apply|done|error
#   bytes= / total= / msg=
#
# 设计要点：
#   · 分段下载（每段 4 秒），避免被上层超时中断
#   · 转换后做规模校验（过小则判定失败，保留旧名单）
#   · 原子替换：先写 .new，校验通过再 mv，避免半成品污染
# ============================================================
set -u
NAME="$1"
DIR=/data/adblock
DL_DIR=/tmp/adblock_dl
STATE=/tmp/adblock_src_state.$NAME
WORK=$DL_DIR/$NAME

say() {
    printf 'phase=%s\
bytes=%s\
total=%s\
msg=%s\
' "$1" "$2" "$3" "$4" > "$STATE"
}

if [ -z "$NAME" ]; then
    echo "usage: $0 {steven|antiad|hagezi|awa}"
    exit 1
fi

# ------------------------------------------------------------
# NF-UPDATE-ALL 2026-11-17: update all rule sources in one shot.
nf_update_all() {
    echo "NF-UPDATE-ALL start"
    for _s in steven antiad hagezi awa; do
        echo "--- $_s ---"
        sh "$0" "$_s" 2>&1 | tail -3
    done
    sh /data/adblock/adblock.sh on >/dev/null 2>&1
    echo "NF-UPDATE-ALL done"
}
if [ "$NAME" = "all" ]; then nf_update_all; exit 0; fi

case "$NAME" in
  steven)
    URLS="https://ghproxy.net/https://raw.githubusercontent.com/StevenBlack/hosts/master/hosts https://raw.githubusercontent.com/StevenBlack/hosts/master/hosts https://cdn.jsdelivr.net/gh/StevenBlack/hosts@master/hosts"
    SRC_RAW=$WORK/hosts
    OUT=/data/adblock/steven.conf
    MIN=10000
    DLMIN=100000
    ;;
  antiad)
    # NF-ANTIAD-OFFICIAL：原源是 217heidai/adblockfilters 的 adblockdnsmasqlite（精简版，
    # 实测只有 8480 条），而且三个地址全在 github / ghproxy，2026-12 实测设备
    # 完全访问不到（recv failure），于是 antiad.conf 永远停在首次写入的旧版本。
    # 直接后果：105,000 条规则缺失，其中包括 api.cupid.iqiyi.com、mi.gdt.qq.com、
    # splash-ads.cdn.unity.cn 这些**开屏广告域名** —— 用户反馈「拦不住开屏广告」。
    # 换成官方 anti-ad.net（国内可达，实测 200 / 108,148 条），格式是纯域名列表，
    # 由下面的 ANTIFMT=plain 分支转成 address=/域名/#。
    URLS="https://anti-ad.net/domains.txt https://anti-ad.net/domains.txt"
    SRC_RAW=$WORK/antiad.conf
    OUT=/data/adblock/antiad.conf
    ANTIFMT=plain
    MIN=2000
    DLMIN=20000
    ;;
  hagezi)
    # hagezi Multi PRO（完整版）—— 官方提供 dnsmasq 原生格式，无需格式转换
    # 备用地址（若主地址失效可切换）：
    #   adblock 格式 https://ghproxy.net/https://raw.githubusercontent.com/hagezi/dns-blocklists/main/adblock/pro.txt
    URLS="https://ghproxy.net/https://raw.githubusercontent.com/hagezi/dns-blocklists/main/dnsmasq/pro.txt https://raw.githubusercontent.com/hagezi/dns-blocklists/main/dnsmasq/pro.txt https://cdn.jsdelivr.net/gh/hagezi/dns-blocklists@main/dnsmasq/pro.txt"
    SRC_RAW=$WORK/hagezi.txt
    OUT=/data/adblock/hagezi.conf
    MIN=50000
    DLMIN=100000
    ;;
  awa)
    # AdBlock-CN（Cats-Team AdRules SmartDNS 版）—— 中文广告，dnsmasq 原生格式
    # 【真机故障修复】原先只写 cdn.jsdelivr.net，而国内网络对 jsdelivr 普遍是
    # “Connection reset by peer / 0 字节”，于是点「更新此源」必然报“下载失败（仅 0 字节）”。
    # 实测本机：jsdelivr=000/0B(被重置)，adrules.top=20s 只拿到 1.2/6.6MB，
    # ghproxy.net=16.6s 完整拿到 6.65MB —— 故把 ghproxy 放首位，其余作候选，逐个故障转移。
    URLS="https://ghproxy.net/https://raw.githubusercontent.com/Cats-Team/AdRules/main/smart-dns.conf https://adrules.top/smart-dns.conf https://cdn.jsdelivr.net/gh/Cats-Team/AdRules@main/smart-dns.conf"
    SRC_RAW=$WORK/adrules.txt
    OUT=/data/adblock/awa.conf
    MIN=10000
    DLMIN=100000
    ;;
  *)
    echo "unknown source: $NAME"
    exit 1
    ;;
esac

mkdir -p "$WORK"
rm -f "$SRC_RAW" "$WORK/best.raw"
: > "$STATE"

say prepare 0 0 "准备中…"

# ---------- 1. 候选镜像排序（上次成功的放最前） ----------
LAST_MIRROR=""
[ -f "$DIR/.mir_$NAME" ] && LAST_MIRROR=$(cat "$DIR/.mir_$NAME" 2>/dev/null | head -1)
URL_ORDER=""
[ -n "$LAST_MIRROR" ] && URL_ORDER="$LAST_MIRROR"
for u in $URLS; do
    [ "$u" = "$LAST_MIRROR" ] && continue
    URL_ORDER="$URL_ORDER $u"
done
MIRROR_TOTAL=$(echo $URLS | wc -w)
MIRROR_NO=0

# ---------- 2. 逐镜像下载（失败自动换下一个镜像） ----------
try_mirror() {
    URL="$1"
    rm -f "$SRC_RAW"
    # 总大小：部分 CDN 对 HEAD 不返 Content-Length，退回用上次成功大小估算进度
    TOTAL=$(curl -sI --max-time 10 "$URL" 2>/dev/null | grep -i '^content-length:' | tr -dc '0-9')
    if [ -z "$TOTAL" ] || [ "$TOTAL" = "0" ]; then
        [ -f "$DIR/.size_$NAME" ] && TOTAL=$(cat "$DIR/.size_$NAME" 2>/dev/null | tr -dc '0-9')
    fi
    [ -z "$TOTAL" ] && TOTAL=0
    # 分段续传：每段 6 秒，单镜像不超 45 秒墙钟（避免单个死镜像把整个更新卡死）
    END=$(( $(date +%s) + 45 ))
    i=0
    LAST=0
    STUCK=0
    while [ $i -lt 40 ]; do
        curl -s -C - --max-time 6 -o "$SRC_RAW" "$URL" 2>/dev/null
        NOW=$(wc -c "$SRC_RAW" 2>/dev/null | awk '{print $1}')
        [ -z "$NOW" ] && NOW=0
        say download "$NOW" "$TOTAL" "下载中…镜像 $MIRROR_NO/$MIRROR_TOTAL"
        if [ "$NOW" -ge "$DLMIN" ] && [ "$TOTAL" -gt 0 ] && [ "$NOW" -ge "$TOTAL" ]; then return 0; fi
        if [ "$NOW" -le "$LAST" ]; then
            STUCK=$((STUCK + 1))
            [ $STUCK -ge 3 ] && break
        else
            STUCK=0
        fi
        [ "$(date +%s)" -ge "$END" ] && break
        LAST=$NOW
        i=$((i + 1))
    done
    SIZE=$(wc -c "$SRC_RAW" 2>/dev/null | awk '{print $1}')
    [ -z "$SIZE" ] && SIZE=0
    # 兜底：整包一次下（限时 40 秒，不让死镜像无限拖）
    if [ "$SIZE" -lt "$DLMIN" ]; then
        say download "$SIZE" "$TOTAL" "重试整包…镜像 $MIRROR_NO/$MIRROR_TOTAL"
        curl -s --max-time 40 -o "$SRC_RAW" "$URL" 2>/dev/null
        SIZE=$(wc -c "$SRC_RAW" 2>/dev/null | awk '{print $1}')
        [ -z "$SIZE" ] && SIZE=0
    fi
    # 【完整性判定】慢镜像常只拉到一截（实测 adrules.top 20s 只得到 1.2/6.6MB）；
    # 旧写法只要字节数过 DLMIN 就算成功，会静默写入被截断的名单。
    # 现在：TOTAL 已知时必须接近 TOTAL（98%），不够就续传最多 3 轮补齐，仍不足则换镜像。
    if [ "$SIZE" -ge "$DLMIN" ]; then
        if [ "$TOTAL" -gt 0 ]; then
            NEED=$(( (TOTAL * 98 + 99) / 100 ))
            j=0
            while [ "$SIZE" -lt "$NEED" ] && [ $j -lt 3 ]; do
                curl -s -C - --max-time 20 -o "$SRC_RAW" "$URL" 2>/dev/null
                SIZE=$(wc -c "$SRC_RAW" 2>/dev/null | awk '{print $1}')
                [ -z "$SIZE" ] && SIZE=0
                j=$((j + 1))
            done
            if [ "$SIZE" -lt "$NEED" ]; then
                # 记下最大的一份并另存：SRC_RAW 会被下一个镜像 rm -f 重写，
                # 只记路径的话兜底文件会被删掉/变成更小的那份。
                if [ "$SIZE" -gt "$BEST_SIZE" ]; then
                    if cp -f "$SRC_RAW" "$WORK/best.raw" 2>/dev/null; then
                        BEST_SIZE=$SIZE
                        BEST_RAW="$WORK/best.raw"
                    fi
                fi
                return 1
            fi
        fi
        return 0
    fi
    return 1
}

BEST_SIZE=0
BEST_RAW=""
GOT=""
for u in $URL_ORDER; do
    MIRROR_NO=$((MIRROR_NO + 1))
    if try_mirror "$u"; then GOT="$u"; break; fi
done
OLD_N=0
if [ -z "$GOT" ] && [ -n "$BEST_RAW" ] && [ -s "$BEST_RAW" ]; then
    # 所有镜像都没拉全，但有一份过了 DLMIN（可能是截断版）。
    # 截断份转换后往往仍远高于 MIN（实测 1.2/6.6MB ≈ 3.8 万条 > MIN=10000），
    # 若直接降级使用，会用残缺名单覆盖掉原有完整名单，拦截效果倒退且不易察觉。
    [ -s "$OUT" ] && OLD_N=$(grep -c '^address=/' "$OUT" 2>/dev/null | tr -dc '0-9')
    [ -z "$OLD_N" ] && OLD_N=0
    if [ "$OLD_N" -gt 0 ]; then
        say error "$BEST_SIZE" "$TOTAL" "所有镜像均未拉全，已保留原有名单（$OLD_N 条），未用截断版覆盖"
        rm -f "$BEST_RAW"
        exit 1
    fi
    # 本机还没有可用名单：残缺也比没有强，用最大一份，并在结果里明确标注
    say download "$BEST_SIZE" "$TOTAL" "镜像均未拉全，暂用最大一份（名单可能不完整）…"
    cp -f "$BEST_RAW" "$SRC_RAW" 2>/dev/null
    SIZE=$BEST_SIZE
    GOT="partial"
fi
if [ -z "$GOT" ]; then
    # 【修复点】原来“下载失败（仅 0 字节）”只反映最后一个镜像，且不给下一步。
    # 现在要么全部镜像都试过了才报错，报错原因可读、可行动。
    say error "$SIZE" "$TOTAL" "$MIRROR_TOTAL 个镜像均拉取失败，请确认设备已联网（数据开关/WiFi）后重试"
    exit 1
fi
# 截断份不记入首选镜像，避免下次继续优先走这个拉不全的镜像
[ "$GOT" = "partial" ] || echo "$GOT" > "$DIR/.mir_$NAME"
SIZE=$(wc -c "$SRC_RAW" 2>/dev/null | awk '{print $1}')
[ -z "$SIZE" ] && SIZE=0

# ---------- 4. 转换成 dnsmasq 规则 ----------
say apply "$SIZE" "$SIZE" "转换中…"
NEW=$WORK/new.conf
rm -f "$NEW"

case "$NAME" in
  steven)
    # hosts 格式：0.0.0.0 domain / 127.0.0.1 domain  ->  address=/domain/#
    # 域名首字符必须是字母数字，且不能以 0.0.0.0 之类的 IP 残片开头
    awk '/^(0\.0\.0\.0|127\.0\.0\.1)[ \t]+/ {
            d=$2
            if (d ~ /^[a-z0-9]/ && d ~ /\./) {
                sub(/^0\.0\.0\.0\./, "", d)      # 清掉误拼进来的 0.0.0.0 前缀
                if (d ~ /^[a-z0-9][a-z0-9.\-]*\.[a-z][a-z]+$/) print "address=/" d "/#"
            }
         }' "$SRC_RAW" | sort -u > "$NEW"
    ;;

  antiad)
    # 已是 address=/domain/ 格式（空 IP = NXDOMAIN）
    # 统一改成 address=/domain/#（返回 0.0.0.0），与 steven 源行为一致
    # NF-ANTIAD-OFFICIAL: two source formats must both work.
    #   old source (217heidai adblockdnsmasqlite) = address=/domain/
    #   new source (anti-ad.net/domains.txt) = PLAIN domain list, one per line
    # The original grep only matched address=/local= prefixes, so a plain list
    # converted to 0 lines -> blocked by the MIN threshold -> the new source
    # would never sync. Try plain first when ANTIFMT=plain, else legacy path.
    if [ "${ANTIFMT:-}" = "plain" ]; then
        grep -vE '^#|^$' "$SRC_RAW" \
            | grep -E '^[a-z0-9][a-z0-9._-]*\.[a-z]{2,}$' \
            | sort -u | sed 's|^|address=/|; s|$|/#|' > "$NEW"
    else
        grep -E '^(address=|local=)/[^/]+/$' "$SRC_RAW" \
            | sed -e 's|^local=/|address=/|' -e 's|^address=/\(.*\)/$|address=/\1/#|' \
            | sort -u > "$NEW"
    fi

    # 版本号写进 .ver_antiad（#VER=20261005054258）
    VER=$(grep -m1 '^#VER=' "$SRC_RAW" 2>/dev/null | cut -d= -f2 | tr -d '\r\
')
    [ -n "$VER" ] && echo "$VER" > "$DIR/.ver_antiad"
    ;;

  hagezi)
    # hagezi 原生 dnsmasq 格式：local=/domain/（不回上游解析）
    # 统一改成 address=/domain/#（返回 0.0.0.0），与其它源行为一致
    grep -E '^local=/[^/]+/$' "$SRC_RAW" \
        | sed 's|^local=/\(.*\)/$|address=/\1/#|' \
        | sort -u > "$NEW"

    # 版本号写进 .ver_hagezi（文件头 `# Version: 2026.1007.0913.48`）
    VER=$(grep -m1 '^# Version:' "$SRC_RAW" 2>/dev/null | sed 's/^# Version:[[:space:]]*//' | tr -d '\r\
')
    [ -n "$VER" ] && echo "$VER" > "$DIR/.ver_hagezi"
    ;;

  awa)
    # AdRules SmartDNS 格式：address /domain/#（空格分隔）
    # 统一改成 address=/domain/#（dnsmasq 格式，去空格），与其它源行为一致
    grep -E '^address /[^ ]+/#' "$SRC_RAW" \
        | sed 's|^address /\(.*\)/#|address=/\1/#|' \
        | sort -u > "$NEW"

    # 版本号写进 .ver_awa（文件头 `# Update: 2026-10-08 12:00:25(GMT+8)`）
    VER=$(grep -m1 '^# Update:' "$SRC_RAW" 2>/dev/null | sed 's/^# Update:[[:space:]]*//' | tr -d '\r\
')
    [ -n "$VER" ] && echo "$VER" > "$DIR/.ver_awa"
    ;;
esac

N=$(wc -l < "$NEW" 2>/dev/null | tr -dc '0-9')
[ -z "$N" ] && N=0

if [ "$N" -lt "$MIN" ]; then
    say error "$SIZE" "$SIZE" "转换后仅 $N 条，低于阈值，已保留旧名单"
    rm -f "$NEW"
    exit 1
fi

# ---------- 5. 原子替换 ----------
cp "$NEW" "$OUT.new" && mv "$OUT.new" "$OUT"
chmod 644 "$OUT"
rm -f "$NEW" "$SRC_RAW"

# 记录更新时间 + 本次文件大小（供下次无 Content-Length 时估进度）
# v2.2：更新时间只写日期（原本含 %H:%M，面板已只显示日期）
# partial（截断份）不记录更新时间与参考大小：
# .size_ 会被当作下次 TOTAL 的兜底参照，写进截断值会让完整性判定越跑越松
if [ "$GOT" != "partial" ]; then
    date '+%Y-%m-%d' > "$DIR/.up_$NAME"
    echo "$SIZE" > "$DIR/.size_$NAME"
fi
if [ "$NAME" = "steven" ]; then
    echo "$(date +%Y%m%d)" > "$DIR/.ver_steven"
fi
# hagezi 的版本号优先用文件头里的官方版本（转换阶段已写），
# 万一没提取到就兜底写当天日期
if [ "$NAME" = "hagezi" ] && [ ! -s "$DIR/.ver_hagezi" ]; then
    echo "$(date +%Y%m%d)" > "$DIR/.ver_hagezi"
fi
# AdRules 的版本号同理（文件头 `# Update: ...`）
if [ "$NAME" = "awa" ] && [ ! -s "$DIR/.ver_awa" ]; then
    echo "$(date +%Y%m%d)" > "$DIR/.ver_awa"
fi

# ---------- 6. 若该源处于启用状态，立即生效 ----------
if [ -f "$DIR/.on_$NAME" ] && [ "$(cat "$DIR/.on_$NAME")" = "1" ]; then
    sh "$DIR/adblock.sh" "src_on" "$NAME" >/dev/null 2>&1
fi

DONE_MSG="更新完成：$N 条规则"
[ "$GOT" = "partial" ] && DONE_MSG="更新完成：$N 条规则（镜像未拉全，名单可能不完整，建议稍后重试）"
say done "$SIZE" "$SIZE" "$DONE_MSG"
echo "OK:$N"

