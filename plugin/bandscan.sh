#!/bin/sh
# 扫描所有频段（附近基站页）—— 不锁频、不断网版
#
# 【2026-11-16 重写：彻底避开「扫一次就把整机搞断网」】
#
# 旧实现：把 5G 依次锁到每个频段 → 等它附着 → 记信号 → 还原。
# 真机实测证明这条路在本地环境无解：锁到本地区没信号的频段（如 n78）后，终端
# 射频失去附着，Wi-Fi 管理面、屏幕后台、ttyd、ubus 一起挂死，只能物理重启。
# 换锁频接口（set_nrbandlock / set_sa_bandlock）、加看门狗、加每段还原，
# 全都救不回来 —— 因为「锁到无信号频段」本身就是断网动作，是射频层行为，
# 脚本层面无法规避（三种锁频写法逐一实测都会断开，reset 恢复也要重新附着）。
#
# 新实现：完全不写锁频、不切网络模式，只读不写，靠「服务小区 + 载波聚合列表」累积：
#
#   ① 当前服务小区：nr5g_action_band / nr5g_rsrp / nr5g_snr / nr5g_pci /
#      nr5g_action_channel —— 正在用的那个频段一定有真实值。
#   ② nrca（邻区/载波聚合列表）每项格式（实测）：
#         idx,pci,x,band,arfcn,bw,y,rsrp,rsrq,sinr,rssi
#      例："0,1001,2,41,527070,60,0,-92.1,-11.2,9.0,-80.9;1,1001,2,28,152890,30,0,-73.2,-10.9,18.0,-62.4;"
#          → n41 -92.1/9.0 ；n28 -73.2/18.0
#      注意：单载波时模组会填占位阈值 -140.0/-43.0/-23.0/-120.0，这类行必须丢弃。
#   ③ 每轮把观测追加进临时文件（只 append，不做 sed/grep 原地改，避开 BusyBox 差异），
#      全部轮次结束后用一次 awk 汇总：每个频段取 rsrp 最好的一条。
#   ④ 全程只读，不写任何锁频/模式配置 —— 中断、被杀、断电都不会留残余状态，
#      也绝不会把设备扫断网（真机实测整轮通道保持连通，网络始终 SA 附着）。
#
#   状态 /tmp/u60-bandscan.state   "run n41 <第几轮> <共几轮> <时间>" | "done <时间>" | "stopped <时间>"
#   结果 /tmp/u60-bandscan.res     每行 "n78 ok <rsrp> <sinr> <pci> <arfcn>" 或 "n78 none"
#   当前 /tmp/u60-bandscan.cur     扫描前正在用的频段（结果里标「当前」）
#   停止 touch /tmp/u60-bandscan.stop
#
# 【BusyBox 坑（2026-11-16 实测）】
#   · sed 的 \{0,1\} 量词不可靠 —— 用 sed 写字段提取会恒返回空，一律改 awk。
#   · case 的多模式通配（如 case ",$A," in *",$b,"*) ）会误判不匹配 —— 一律改 for 遍历。
#   · grep "^n$b " 在刚写入的文件上偶发匹配不到 —— 改为先 append 原始观测、最后统一汇总。
S=/tmp/u60-bandscan.state; R=/tmp/u60-bandscan.res; C=/tmp/u60-bandscan.cur
STOP=/tmp/u60-bandscan.stop; P=/tmp/u60-bandscan.pid
O=/tmp/u60-bandscan.orig; OBS=/tmp/u60-bandscan.obs
BANDS="78 41 28 1 3 5 8 79"          # 国内运营商在用的 5G 频段
ROUNDS=12                            # 轮询轮数（每轮 ~2s，约 24s）
NI='ubus -t 5 call zte_nwinfo_api'

exec 9>/tmp/u60-bandscan.lock
flock -n 9 || exit 0                  # 已经有一次在扫
rm -f $STOP
: > $R
: > $OBS

# 从 netinfo 文本里取 "key": value 的裸值（兼容带引号的字符串与裸数字）
getv() {
    printf '%s\n' "$1" | awk -v k="$2" '
        { n = index($0, "\"" k "\""); if (!n) next
          s = substr($0, n + length(k) + 2)
          sub(/^[ \t]*:[ \t]*/, "", s)
          gsub(/"/, "", s); sub(/,.*/, "", s); gsub(/[ \t\r]/, "", s)
          print s; exit }'
}

# 频段是否在扫描清单里（for 遍历，不用 case 通配）
inbands() {
    for _x in $BANDS; do [ "$_x" = "$1" ] && return 0; done
    return 1
}

J=$($NI nwinfo_get_netinfo 2>/dev/null)
if [ -z "$J" ]; then echo "fail $(date +%s) noinfo" > $S; exit 1; fi
getv "$J" nr5g_action_band > $C
# 进度页按 .orig 决定列哪几个频段：写完整表，保证 8 行都在
echo "$BANDS" | tr ' ' ',' > $O
echo $$ > $P

# 记一条观测到 $OBS（原始行，最后统一汇总）
note() {
    b=$1; r=$2; s=$3; p=$4; a=$5
    inbands "$b" || return 0
    case "$r" in ''|-|*[!0-9-]*) return 0 ;; esac
    [ "$r" -le -40 ] 2>/dev/null || return 0
    [ "$r" -ge -140 ] 2>/dev/null || return 0
    # 格式必须与屏幕程序 bs_results() 的 sscanf("%s %s %d %s %d") 对齐：
    #   band  ok  rsrp  sinr  pci
    # 第二字段缺 "ok" 会被判成未发现（整页全 0 的根因）。
    printf 'n%s ok %s %s %s\n' "$b" "$r" "$s" "$p" >> $OBS
}

# 解析一次 netinfo
parse_once() {
    J=$1
    cb=$(getv "$J" nr5g_action_band)
    case "$cb" in
        n*) note "${cb#n}" "$(getv "$J" nr5g_rsrp)" "$(getv "$J" nr5g_snr)" \
                 "$(getv "$J" nr5g_pci)" "$(getv "$J" nr5g_action_channel)" ;;
    esac
    ca=$(printf '%s\n' "$J" | awk '
        { n = index($0, "\"nrca\""); if (!n) next
          s = substr($0, n + 6); sub(/^[ \t]*:[ \t]*"/, "", s); sub(/".*/, "", s)
          print s; exit }')
    [ -n "$ca" ] || return 0
    printf '%s\n' "$ca" | tr ';' '\n' | while IFS=, read -r i0 p0 t0 b0 f0 w0 y0 r0 q0 s0 g0; do
        [ -n "$b0" ] || continue
        case "$b0" in ''|*[!0-9]*) continue ;; esac
        # 占位阈值行：rsrp -140.0 且 sinr -23.0，整行丢弃
        [ "$r0" = "-140.0" ] && continue
        [ "$r0" = "-140" ] && continue
        [ "$s0" = "-23.0" ] && continue
        ri=$(printf '%s\n' "$r0" | awk '{ printf "%d", ($1+0) }')
        si=$(printf '%s\n' "$s0" | awk '{ printf "%.1f", ($1+0) }')
        note "$b0" "$ri" "$si" "$p0" "$f0"
    done
}

trap 'echo "stopped $(date +%s)" > $S; rm -f $STOP $P' INT TERM HUP

i=0
while [ $i -lt $ROUNDS ]; do
    [ -f $STOP ] && break
    i=$((i + 1))
    J=$($NI nwinfo_get_netinfo 2>/dev/null)
    cur=$(getv "$J" nr5g_action_band)
    [ -n "$cur" ] && printf '%s\n' "$cur" > $C
    echo "run ${cur:-n41} $i $ROUNDS $(date +%s)" > $S
    [ -n "$J" ] && parse_once "$J"
    sleep 2
done

# ── 汇总：每个频段取 rsrp 最好的一条；没测到的补 none；按 BANDS 顺序输出 ──
awk -v order="$BANDS" '
    { b = $1; r = $3 + 0 }
    { if (!(b in best) || r > best[b]) { best[b] = r; line[b] = $0 } }
    END {
        n = split(order, arr, " ")
        for (i = 1; i <= n; i++) {
            k = "n" arr[i]
            if (k in line) print line[k]; else print k " none"
        }
    }' $OBS > $R 2>/dev/null
[ -s $R ] || { for _b in $BANDS; do echo "n$_b none" >> $R; done; }

if [ -f $STOP ]; then echo "stopped $(date +%s)" > $S; else echo "done $(date +%s)" > $S; fi
rm -f $STOP $P $OBS