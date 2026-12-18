#!/bin/sh
# U60Pro 新面孔 · 双击点亮屏幕（独立附加脚本，零侵入）
#
# ══ 承诺：不修改设备上任何已有文件 / 功能 ═══════════════════════
#   · 不碰 u60pro-devui 二进制（一个字节都不改）
#   · 不碰 install.sh / 任何 .html / .css / 其他 .sh
#   · 不碰版本号文件、不改任何配置
#   · 只新增本文件 + /tmp 下的运行时小文件；停用 = 删本文件并 kill 进程，
#     设备立即回到完全原始状态，没有任何残留副作用
#
# ══ 唤醒方式：复用屏幕程序自带的官方钩子 ═════════════════════════
#   源码 htmlmain.c 主循环（每 250ms 轮询）：
#       if (access("/tmp/u60-wake", F_OK) == 0) {
#           unlink("/tmp/u60-wake");
#           screen_on(&disp, CUR_PATH);      /* 完整官方亮屏路径 */
#           last_act = now;
#       }
#   → 只要创建 /tmp/u60-wake 文件即可唤醒，亮屏动画/解锁封面/恢复状态
#     全部由屏幕程序自己走它原本的流程，行为与短按电源键完全一致。
#     所以本脚本不需要、也没有权限去操作 DRM 或背光。
#
# ══ 熄屏时触摸事件可读（2026-12-01 真机实证）═══════════════════
#   背光=0 状态下持续点划 30 秒，抓 /dev/input/event3 得到
#   86568 字节 = 3607 条事件：
#       ABS_MT_TRACKING_ID(code 57)  250 条（-1 抬起 / 348… 按下）
#       BTN_TOUCH        (code 330)  249 条（0/1）
#       ABS_MT_POSITION_X(code 53)   925 条
#       ABS_MT_POSITION_Y(code 54)   959 条
#       SYN_REPORT       (type 0/0) 1119 条
#   → 熄屏时触摸芯片照常上报，双击点亮可行。
#
# ══ 读取方式（踩坑记录）═════════════════════════════════════════
#   坑1 `od -w24 <字符设备>` → EINVAL（od 内部 lseek，evdev 不可 seek）
#   坑2 `dd | od` 管道 → BusyBox 的 od 侧块缓冲，事件到了也不吐行，
#       主循环看起来"永远读不到"
#   坑3 `od` 默认每行 16 字节，24 字节拆两行，`tr -d '\n'` 后数字粘连，
#       字段整体错位 → 必须 -w24
#   坑4 每轮重新 open(dev) 会漏掉打开瞬间到达的事件
#   正解：常驻 `cat` 把事件流写进 /tmp 缓冲文件（一次 open，永不丢事件），
#         主循环用 `dd if=uffer bs=24 skip=N` 从普通文件按偏移读，
#         普通文件可 seek ⇒ 不会阻塞。
#
# SPDX-License-Identifier: MIT

DEV=${NF_DTAP_DEV:-/dev/input/event3}
BL=${NF_DTAP_BL:-/sys/class/leds/led:lcd/brightness}
WAKE=${NF_DTAP_WAKE:-/tmp/u60-wake}
LOG=${NF_DTAP_LOG:-/tmp/u60-dtap.log}
BUF=/tmp/u60-dtap.buf
PIDF=/tmp/u60-dtap.pid
CATF=/tmp/u60-dtap.catpid

WIN_MS=${NF_DTAP_WIN_MS:-400}     # 双击间隔上限（毫秒）
MAX_DXY=${NF_DTAP_MAX_DXY:-80}    # 两次点击位移容差（像素，屏宽仅 320）
ARM_MS=${NF_DTAP_ARM_MS:-400}     # 熄屏后忽略触摸的时间（防止熄屏那一下误触发）
POLL_MS=${NF_DTAP_POLL_MS:-2}     # 主循环空转间隔（单位：0.01s，用 sleep 0.02）

log() {
    printf '%s %s\n' "$(date '+%m-%d %H:%M:%S' 2>/dev/null)" "$*" >>"$LOG" 2>/dev/null
}

bl_on() {
    v=$(cat "$BL" 2>/dev/null)
    case "$v" in
        ''|*[!0-9]*) return 1 ;;
    esac
    [ "$v" -gt 0 ]
}

# /proc/uptime 形如 "25356.71"（百分秒）→ 毫秒，精度 10ms，双击判定足够
now_ms() {
    t=$(cut -d' ' -f1 /proc/uptime 2>/dev/null)
    case "$t" in
        ''|*[!0-9.]*) echo 0; return ;;
    esac
    s=${t%%.*}
    f=${t#*.}
    while [ ${#f} -lt 3 ]; do f="${f}0"; done
    f=$(printf '%s' "$f" | cut -c1-3)
    echo $((s * 1000 + f))
}

cleanup() {
    [ -f "$CATF" ] && kill -9 "$(cat "$CATF" 2>/dev/null)" 2>/dev/null
    rm -f "$CATF" "$PIDF" "$BUF.rd"
    log "EXIT"
}

# ── 前置检查 ──────────────────────────────────────────────────────
[ -r "$DEV" ] || { log "FATAL 触摸设备不可读 $DEV"; exit 1; }
[ -e "$BL" ]  || { log "FATAL 背光节点不存在 $BL"; exit 1; }

# 单实例保护（用 kill -0 存活探测，不依赖 pidof/pgrep/pkill）
if [ -f "$PIDF" ]; then
    old=$(cat "$PIDF" 2>/dev/null)
    if [ -n "$old" ] && kill -0 "$old" 2>/dev/null; then
        log "ALREADY_RUNNING pid=$old"
        exit 0
    fi
fi
echo $$ >"$PIDF" 2>/dev/null
trap cleanup EXIT INT TERM

log "START pid=$$ dev=$DEV win=${WIN_MS} dxy=$MAX_DXY arm=${ARM_MS}"

# ── 常驻采集：一次 open，把事件流追加进缓冲文件 ───────────────────
# 注意：不用 `cat > file` 直接写，因为主循环要按偏移读，必须能独立 seek；
#       cat 的写指针和主循环读指针互不影响，符合需求。
rm -f "$BUF"
cat "$DEV" >>"$BUF" 2>/dev/null &
echo $! >"$CATF"
log "CAT_START pid=$(cat "$CATF" 2>/dev/null)"

# ── 状态 ──────────────────────────────────────────────────────────
read_off=0        # 已消费到的字节偏移（必须 24 的整数倍）
pressed=0
tap_count=0
last_tap_ms=0
last_tap_x=0
last_tap_y=0
cur_x=0
cur_y=0
wake_req=0        # 本次循环是否请求唤醒（延到 SYN 之后统一做）

while :; do
    # 采集进程挂了就重启它（设备没有 pkill，用 kill -0 探测）
    cp=$(cat "$CATF" 2>/dev/null)
    if [ -n "$cp" ] && ! kill -0 "$cp" 2>/dev/null; then
        log "CAT_DIED 重启"
        cat "$DEV" >>"$BUF" 2>/dev/null &
        echo $! >"$CATF"
    fi

    total=$(stat -c %s "$BUF" 2>/dev/null)
    case "$total" in ''|*[!0-9]*) total=0 ;; esac

    # 缓冲区被截断/重建（如重启）时重置偏移
    if [ "$total" -lt "$read_off" ]; then
        read_off=0
        pressed=0; tap_count=0
        log "BUF_RESET"
    fi

    # 至少要够一条 24 字节事件
    if [ $((total - read_off)) -ge 24 ]; then
        # 从普通文件按偏移读一条：普通文件可 seek ⇒ 绝不阻塞
        dd if="$BUF" of="$BUF.rd" bs=24 count=1 skip=$((read_off / 24)) 2>/dev/null
        raw=$(od -An -tu1 -v -w24 "$BUF.rd" 2>/dev/null | tr -d '\n')
        read_off=$((read_off + 24))

        # shellcheck disable=SC2086
        set -- $raw
        if [ $# -ge 24 ]; then
            e_type=${17}
            e_code=${18}

            # ── SYN_REPORT：一拍结束 ──────────────────────────────
            if [ "$e_type" -eq 0 ] && [ "$e_code" -eq 0 ]; then
                if [ "$wake_req" -eq 1 ]; then
                    wake_req=0
                    log "DOUBLE_TAP dt=${dt_seen}ms dxy=${dxy_seen} -> wake"
                    : >"$WAKE" 2>/dev/null || log "WAKE_WRITE_FAIL $WAKE"
                    # 等屏幕程序翻完背光（它 250ms 轮询 + 渐变），最多等 2s
                    i=0
                    while [ "$i" -lt 40 ]; do
                        sleep 0.05 2>/dev/null
                        bl_on && break
                        i=$((i + 1))
                    done
                    if bl_on; then
                        log "WAKE_OK brightness=$(cat "$BL" 2>/dev/null)"
                    else
                        log "WAKE_NO_BACKLIGHT（钩子已写，但背光未亮）"
                    fi
                fi

                # 亮屏期间完全不介入，清掉一切判定状态
                if bl_on; then
                    pressed=0; tap_count=0
                fi
                continue
            fi

            # ── 只在熄屏期间判定 ──────────────────────────────────
            if bl_on; then
                continue
            fi

            # ── 收集坐标 / 按下沿 ─────────────────────────────────
            is_down=0
            if [ "$e_type" -eq 3 ]; then
                case "$e_code" in
                    53)  # ABS_MT_POSITION_X
                        cur_x=$(( ${21} + ${22} * 256 ))
                        continue
                        ;;
                    54)  # ABS_MT_POSITION_Y
                        cur_y=$(( ${21} + ${22} * 256 ))
                        continue
                        ;;
                    57)  # ABS_MT_TRACKING_ID：>=0 按下，-1(0xFFFFFFFF) 抬起
                        v=$(( ${21} + ${22} * 256 + ${23} * 65536 + ${24} * 16777216 ))
                        if [ "$v" -lt 0 ]; then
                            pressed=0
                            continue
                        fi
                        is_down=1
                        ;;
                    *)
                        continue
                        ;;
                esac
            elif [ "$e_type" -eq 1 ] && [ "$e_code" -eq 330 ]; then
                # BTN_TOUCH 作为按下沿的备份信号
                v=$(( ${21} + ${22} * 256 ))
                if [ "$v" -eq 0 ]; then
                    pressed=0
                    continue
                fi
                is_down=1
            else
                continue
            fi

            [ "$is_down" -eq 1 ] || continue
            [ "$pressed" -eq 1 ] && continue     # 同一次按下只算一次
            pressed=1

            t=$(now_ms)

            if [ "$tap_count" -eq 1 ]; then
                dt=$((t - last_tap_ms))
                dx=$((cur_x - last_tap_x)); [ "$dx" -lt 0 ] && dx=$((-dx))
                dy=$((cur_y - last_tap_y)); [ "$dy" -lt 0 ] && dy=$((-dy))
                if [ "$dt" -le "$WIN_MS" ] && [ "$dx" -le "$MAX_DXY" ] && [ "$dy" -le "$MAX_DXY" ]; then
                    wake_req=1
                    dt_seen=$dt
                    dxy_seen="${dx},${dy}"
                    tap_count=0
                    pressed=0
                else
                    last_tap_ms=$t; last_tap_x=$cur_x; last_tap_y=$cur_y
                    tap_count=1
                fi
            else
                last_tap_ms=$t; last_tap_x=$cur_x; last_tap_y=$cur_y
                tap_count=1
            fi
        fi
    else
        # 没有新事件：短睡，避免忙等吃 CPU
        sleep 0.02 2>/dev/null || sleep 1
    fi
done