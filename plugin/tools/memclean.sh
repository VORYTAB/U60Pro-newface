#!/bin/sh
# U60Pro新面孔 · 一键清理（屏幕「控制中心」清理按钮调用）
#
# 【v0.3.5 重写：从「只扫固定清单」升级为「三层分级清理」】
#
# 旧版只删一份写死的临时文件清单（十来个文件名），实际能捞到的垃圾很少。
# 2026-11-02 全盘普查发现设备上真正吃空间的是：
#   · /data/dsh_swap            1,048,580KB  1GB 空 swap，未启用、无引用、内容全零
#   · /tmp/combo /tmp/combo2     42,240KB   构建规则时的中间产物
#   · /tmp/other_*.txt 等        ~46MB      规则源预处理副本
#   · u60pro-devui.bak2          22,788KB   与现版 diff 完全为 0 的冗余副本
#   · 各种 .bak2 / .bak.v2        ~60KB     旧脚本备份
# 合计约 1.14GB。新版把这些纳入清理范围。
#
# 【三层分级，越往下越保守】
#   L1 固定清单     —— 明确的安装/升级中转产物，直接删
#   L2 模式匹配     —— *.b64 / *.dump / *.tmp / *.old / *.new 等临时后缀
#   L3 分级核查     —— 磁盘垃圾需通过「内容一致 / 未被引用」校验才删
#
# 【绝对不碰（硬性排除表）】
#   /tmp/dnsmasq.d/        拦截规则（nf-ads-merged.conf），删了拦截直接失效
#   /tmp/dnsmasq.log       活跃日志，有进程持有 fd，只能截断不能删
#   /tmp/run/              系统运行时状态（pid / fw3.state / config.md5 等）
#   /tmp/.ufi_ns_overlay/  挂载点
#   /tmp/nf-stage/         屏幕进程 cwd
#   /tmp/adblock_live.json 面板实时统计缓存（删了会闪 0，重算又费 CPU）
#   /tmp/.memclean_res     本脚本自己的输出文件
#   所有 *.pid / 锁文件
#
# 【输出】屏幕程序按这几个字段解析并排版：
#   freed=  内存可用增量(KB)   —— 屏幕显示成「释放 X MB」
#   tmpfreed= /tmp 缩减量(KB)  —— 屏幕显示成「/tmp Y MB」
#   files= dirs= logs=         —— 明细计数
# 新增 diskfreed=（磁盘回收KB），旧版屏幕程序会忽略未知字段，不影响显示。

# ── 时区 ─────────────────────────────────────────────────
# 【2026-11-02 修复】旧版无条件 export TZ=CST-8。CST-8 意为「本地=UTC+8」，
# 前提是系统时钟为 UTC；但本机 date 与 date -u 输出相同（时钟已是本地时间），
# 再叠一次会变成 UTC+16，日期跳到次日。
_SYS_T="$(date '+%Y%m%d%H')"
_UTC_T="$(date -u '+%Y%m%d%H')"
if [ "$_SYS_T" != "$_UTC_T" ]; then
    export TZ=CST-8
fi
unset _SYS_T _UTC_T

# ── 1) 基线 ──────────────────────────────────────────────
avail() { awk '/^MemAvailable/{print $2}' /proc/meminfo 2>/dev/null | tr -dc '0-9'; }
tmp_kb() { df -k /tmp 2>/dev/null | awk 'NR==2{print $3}' | tr -dc '0-9'; }
data_kb() { df -k /data 2>/dev/null | awk 'NR==2{print $4}' | tr -dc '0-9'; }

BEFORE=$(avail);        [ -z "$BEFORE" ] && BEFORE=0
TMP_BEFORE=$(tmp_kb);   [ -z "$TMP_BEFORE" ] && TMP_BEFORE=0
DATA_BEFORE=$(data_kb); [ -z "$DATA_BEFORE" ] && DATA_BEFORE=0

N_FILES=0
N_DIRS=0
N_LOGS=0

# 硬性排除表：这些路径一律不删，前缀匹配保护整棵子树。
is_protected() {
    case "$1" in
        /tmp/dnsmasq.d|/tmp/dnsmasq.d/*)              return 0 ;;
        /tmp/dnsmasq.log)                             return 0 ;;
        /tmp/run|/tmp/run/*)                          return 0 ;;
        /tmp/.ufi_ns_overlay|/tmp/.ufi_ns_overlay/*)  return 0 ;;
        /tmp/nf-stage|/tmp/nf-stage/*)                return 0 ;;
        /tmp/adblock_live.json)                       return 0 ;;
        /tmp/.memclean_res)                           return 0 ;;
        /tmp/.logstat_running)                        return 0 ;;
        /tmp/u60pro-devui.log)                        return 0 ;;
        /tmp/statsd.pid)                              return 0 ;;
        /tmp/rb.sh)                                   return 0 ;;
    esac
    case "$1" in
        *.pid|*.lock) return 0 ;;
    esac
    return 1
}

safe_rm() {
    [ -e "$1" ] || return 1
    is_protected "$1" && return 1
    rm -f "$1" 2>/dev/null && return 0
    return 1
}

safe_rmdir() {
    [ -d "$1" ] || return 1
    is_protected "$1" && return 1
    rm -rf "$1" 2>/dev/null && return 0
    return 1
}

# ══════════════════════════════════════════════════════════
# L1 —— 固定清单（明确的安装/升级中转产物）
# ══════════════════════════════════════════════════════════
for f in \
    /tmp/u60-new.bin /tmp/u60-new.bin.b64 \
    /tmp/u60pro-devui.new /tmp/u60pro-devui.new.b64 \
    /tmp/newbin2 /tmp/newbin3 /tmp/nf-ads.keep \
    /tmp/bak_awa.conf /tmp/bak_steven.conf /tmp/bak_hagezi.conf /tmp/bak_antiad.conf \
    /tmp/fb.dump /tmp/*.b64 /tmp/style.css.new /tmp/qs.b64 \
    /tmp/.stats_new /tmp/adblock_live.tmp /tmp/q.out /tmp/q.done /tmp/q.sh /tmp/q.b64 \
    /tmp/nf39_stress.txt /tmp/tbg.txt /tmp/tbg2.txt \
    /tmp/combo /tmp/combo2 /tmp/combo.tgz \
    /tmp/old.txt /tmp/prev-merged.conf /tmp/nf-combo-pull.conf \
    /tmp/other_antiad.txt /tmp/other_steven.txt /tmp/other_hagezi.txt /tmp/other_awa.txt \
    /tmp/ag.txt /tmp/agx.txt \
    /tmp/win.txt /tmp/snew.txt /tmp/pb.b64 /tmp/qout.txt \
    /tmp/tp_version.log /tmp/fmt2.log /tmp/fmt3.log /tmp/fmt_dnsmasq.log \
    /tmp/u60pro-install.log
do
    safe_rm "$f" && N_FILES=$((N_FILES + 1))
done

for d in /tmp/nf-up /tmp/bakdd /tmp/bakdd2 /tmp/adblock_dl /tmp/u60-nav /tmp/adbktmp \
         /tmp/pv34 /tmp/pv34b /tmp/ck34 /tmp/fin34 /tmp/ck33
do
    safe_rmdir "$d" && N_DIRS=$((N_DIRS + 1))
done

# 屏幕程序的临时截图/缓存帧
for f in /tmp/.u60-*.png /tmp/u60-shot*.png; do
    safe_rm "$f" && N_FILES=$((N_FILES + 1))
done

# ══════════════════════════════════════════════════════════
# L2 —— 模式匹配（/tmp 根层级常见临时后缀）
# 只扫 /tmp 一层不递归，且仍走排除表。
# ══════════════════════════════════════════════════════════
for pat in '*.b64' '*.dump' '*.old' '*.tmp' '*.new' '*~' '*.orig' '*.rej'; do
    for f in /tmp/$pat; do
        [ -e "$f" ] || continue
        safe_rm "$f" && N_FILES=$((N_FILES + 1))
    done
done

# ══════════════════════════════════════════════════════════
# L3 —— 磁盘垃圾（/data，需过校验才删）
# ══════════════════════════════════════════════════════════

# --- 3.1 /data/dsh_swap：1GB 空 swap 文件 ---
# 三重确认才删：a) 未在 /proc/swaps  b) 无进程持有 fd  c) 前 16KB 全零
# 任一条不满足就跳过，宁可留着也不误删有效 swap。
if [ -f /data/dsh_swap ]; then
    _sw_ok=0
    grep -q 'dsh_swap' /proc/swaps 2>/dev/null || _sw_ok=1
    if [ "$_sw_ok" = "1" ]; then
        if ls -l /proc/*/fd 2>/dev/null | grep -q 'dsh_swap'; then
            _sw_ok=0
        fi
    fi
    if [ "$_sw_ok" = "1" ]; then
        _nz=$(dd if=/data/dsh_swap bs=4096 count=4 2>/dev/null | tr -d '\0' | wc -c)
        [ "$_nz" -eq 0 ] || _sw_ok=0
    fi
    [ "$_sw_ok" = "1" ] && safe_rm /data/dsh_swap && N_FILES=$((N_FILES + 1))
fi

# --- 3.2 插件目录冗余副本（只有与现役完全一致才删）---
for b in /data/plugins/u60pro-devui.bak /data/plugins/u60pro-devui.bak2 \
         /data/plugins/u60pro-devui.old; do
    [ -d "$b" ] || continue
    [ -d /data/plugins/u60pro-devui ] || continue
    _dl=$(diff -rq /data/plugins/u60pro-devui "$b" 2>/dev/null | wc -l)
    [ "$_dl" -eq 0 ] && safe_rmdir "$b" && N_DIRS=$((N_DIRS + 1))
done

# --- 3.3 广告拦截目录旧备份 ---
# 保留 *.bak.1793631615（官方原版脚本，回滚锚点），其余旧备份清掉。
for f in /data/adblock/*.bak2 /data/adblock/.on_*.bak2 /data/adblock/*.bak.v2 \
         /data/adblock/adblock.sh.bak.20261102 /data/adblock/srcupdate.sh.bak-* \
         /data/adblock/ad-hourly.sh.bak.1793529976
do
    [ -e "$f" ] || continue
    case "$f" in
        *.bak.1793631615) continue ;;
    esac
    safe_rm "$f" && N_FILES=$((N_FILES + 1))
done

# --- 3.4 其它已知残留 ---
safe_rm /data/plugins/hosts/hosts.bak && N_FILES=$((N_FILES + 1))

# ══════════════════════════════════════════════════════════
# 4) 日志截断（不是删除）
# dnsmasq 超 4MB 截断（数据已由 stats.sh 归档），devui 超 512KB 留尾部。
# 只做「超限才截」，避免每次点清理都把有用的近期日志清空。
# ══════════════════════════════════════════════════════════
sz=$(wc -c < /tmp/dnsmasq.log 2>/dev/null | tr -dc '0-9'); [ -z "$sz" ] && sz=0
if [ "$sz" -gt 4194304 ]; then
    : > /tmp/dnsmasq.log 2>/dev/null
    echo 0 > /data/adblock/.stats_pos 2>/dev/null
    N_LOGS=$((N_LOGS + 1))
fi
sz=$(wc -c < /tmp/u60pro-devui.log 2>/dev/null | tr -dc '0-9'); [ -z "$sz" ] && sz=0
if [ "$sz" -gt 524288 ]; then
    tail -c 131072 /tmp/u60pro-devui.log > /tmp/.devui_tail 2>/dev/null \
        && mv -f /tmp/.devui_tail /tmp/u60pro-devui.log 2>/dev/null
    N_LOGS=$((N_LOGS + 1))
fi

# ══════════════════════════════════════════════════════════
# 5) statsd 重复实例收敛
# 本设备 busybox 没有 pkill（返回 127），只能用 ps + kill。
# 旧版统计守护曾堆积到 10 个实例吃满一个核，这里顺手收敛到 1 个。
# ══════════════════════════════════════════════════════════
_sn=$(ps w 2>/dev/null | grep -c '[s]tatsd.sh')
case "${_sn:-0}" in ''|*[!0-9]*) _sn=0 ;; esac
if [ "$_sn" -gt 1 ]; then
    _keep=""
    for _p in $(ps w 2>/dev/null | grep '[s]tatsd.sh' | awk '{print $1}'); do
        if [ -z "$_keep" ]; then
            _keep=$_p
        else
            kill -9 "$_p" 2>/dev/null
            N_DIRS=$((N_DIRS + 1))
        fi
    done
    [ -n "$_keep" ] && echo "$_keep" > /tmp/statsd.pid 2>/dev/null
fi

# ══════════════════════════════════════════════════════════
# 6) 内核页缓存
# ══════════════════════════════════════════════════════════
sync 2>/dev/null
# 3 = pagecache + dentries + inodes，设备上该节点可写（实测有效）。
# drop_caches 只回收可丢弃缓存，不影响数据。
echo 3 > /proc/sys/vm/drop_caches 2>/dev/null

# ══════════════════════════════════════════════════════════
# 7) 结果
# drop_caches 后内核要过一小会儿才把缓存计入可用内存。
#
# 【性能取舍】旧版固定 sleep 1，白等 1 秒。实测 drop_caches 本身约 1.5 秒，
# 结束后通常已经统计完成，所以改成「最多等 1 秒、数据达标就立刻返回」的
# 轮询，既保证数字准确，又不白耗时间。
# ══════════════════════════════════════════════════════════
_i=0
while [ "$_i" -lt 10 ]; do
    _a=$(avail); [ -z "$_a" ] && _a=0
    [ "$_a" -gt "$BEFORE" ] && break
    sleep 0.1 2>/dev/null || sleep 1
    _i=$((_i + 1))
done

AFTER=$(avail);         [ -z "$AFTER" ] && AFTER=0
TMP_AFTER=$(tmp_kb);    [ -z "$TMP_AFTER" ] && TMP_AFTER=0
DATA_AFTER=$(data_kb);  [ -z "$DATA_AFTER" ] && DATA_AFTER=0

FREED=$((AFTER - BEFORE))
[ "$FREED" -lt 0 ] && FREED=0
TMP_FREED=$((TMP_BEFORE - TMP_AFTER))
[ "$TMP_FREED" -lt 0 ] && TMP_FREED=0
DISK_FREED=$((DATA_AFTER - DATA_BEFORE))
[ "$DISK_FREED" -lt 0 ] && DISK_FREED=0

# 第一行给屏幕程序解析。屏幕端弹层模板是 "%d<br> %d /tmp %ldMB"，
# 即 freed 显示「释放 X MB」、tmpfreed 显示「/tmp Y MB」。
# diskfreed 是新增字段，旧版程序会忽略未知字段，不影响显示。
echo "freed=$FREED before=$BEFORE after=$AFTER tmpfreed=$TMP_FREED files=$N_FILES dirs=$N_DIRS logs=$N_LOGS diskfreed=$DISK_FREED"
echo "detail=释放 $((FREED / 1024))MB / 磁盘 $((DISK_FREED / 1024))MB"