#!/bin/sh
# U60Pro 新面孔 · 查找设备（finddevice）
#
# ── 真机实测约束（不要改回"看起来更准"的写法）──────────────────────
# · /dev/gps 被内核 [gps] 线程独占，用户态读不到 NMEA。
# · 高通 Location API 组件齐全（loc_launcher / location_hal_daemon /
#   location_client_api_testapp），但降到 locclient 后发
#   getSingleTerrestrialFix / getSingleFusedFix 均无回调，
#   本固件没把定位结果开放给上层 → 不能做 GPS 定位。
# · wlan0 / wlan2 都工作在 AP 模式，iw scan 不可用，
#   拿不到周边 BSSID → 做不了 WiFi 指纹定位。
# · 本机 HTTP 出网被限：wget 能建连但连接被 reset，
#   外部 IP 定位接口一律取不到数据。
#     → 脚本自己不能去问公网定位接口。
#
# 数据来源：
#   1) 基站信息：读 /tmp/u60-netinfo.json，本机原生可用。
#   2) 大致位置：由「局域网注入」提供，见下。
#
# ── 位置注入协议 ────────────────────────────────────────────────
#   /data/plugins/u60pro-devui/finddevice.loc
#   格式：lat|lon|地区名|来源|时间戳|精度(米)
#   来源取值：gps / cell / ip
#   例：  38.0360|114.4700|河北省石家庄市|cell|1763000000|433
# 没有注入文件时，页面显示"位置未同步"，不编造坐标。
#
# 输出：ui/subpages/finddevice.html

set -u

UI_DIR="${UI_DIR:-/data/plugins/u60pro-devui/ui}"
BASE="$(dirname "$UI_DIR")"
PAGE="$UI_DIR/subpages/finddevice.html"
LOCF="$BASE/finddevice.loc"
NI=/tmp/u60-netinfo.json
LOG=/tmp/u60-finddevice.log

log() { echo "$(date '+%m-%d %H:%M:%S') $*" >>"$LOG" 2>/dev/null; }

jget() {
    sed -n 's/.*"'"$1"'"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' "$2" 2>/dev/null | head -n1
}
jnum() {
    sed -n 's/.*"'"$1"'"[[:space:]]*:[[:space:]]*\([-0-9][0-9]*\).*/\1/p' "$2" 2>/dev/null | head -n1
}

refresh_ni() {
    [ -f "$NI" ] && return 0
    ubus -t 5 call zte_nwinfo_api nwinfo_get_netinfo >"$NI.new" 2>/dev/null \
        && mv "$NI.new" "$NI" 2>/dev/null
    [ -f "$NI" ]
}

read_loc() {
    [ -f "$LOCF" ] || return 1
    _l=$(sed -n '1p' "$LOCF" 2>/dev/null)
    [ -n "$_l" ] || return 1
    printf '%s' "$_l"
    return 0
}

cell_info() {
    refresh_ni || return 1
    _nrt=$(jget network_type "$NI")
    _band=$(jget wan_active_band "$NI")
    [ -n "$_band" ] || _band=$(jget nr5g_action_band "$NI")
    _cid=$(jnum nr5g_cell_id "$NI")
    [ -n "$_cid" ] || _cid=$(jnum lte_cell_id "$NI")
    _tac=$(jnum lac_code "$NI")
    _pci=$(jnum nr5g_pci "$NI")
    [ -n "$_pci" ] || _pci=$(jnum lte_pci "$NI")
    _rsrp=$(jnum nr5g_rsrp "$NI")
    [ -n "$_rsrp" ] || _rsrp=$(jnum lte_rsrp "$NI")
    _op=$(jget network_provider "$NI")
    printf '%s|%s|%s|%s|%s|%s|%s\n' "$_nrt" "$_band" "$_cid" "$_tac" "$_pci" "$_rsrp" "$_op"
}

to_hex() {
    case "$1" in ''|*[!0-9]*) printf '%s' "-" ; return ;; esac
    printf '%X' "$1" 2>/dev/null || printf '%s' "-"
}

rsrp_text() {
    _r=$1
    case "$_r" in ''|*[!0-9-]*) printf '未知' ; return ;; esac
    if   [ "$_r" -ge -85 ];  then printf '很强'
    elif [ "$_r" -ge -95 ];  then printf '良好'
    elif [ "$_r" -ge -105 ]; then printf '一般'
    elif [ "$_r" -ge -115 ]; then printf '较弱'
    else printf '很弱'
    fi
}

op_label() {
    case "$1" in
        CMCC) printf '中国移动' ;;
        CUCC|UNICOM) printf '中国联通' ;;
        CTCC|TELECOM) printf '中国电信' ;;
        '') printf '—' ;;
        *) printf '%s' "$1" ;;
    esac
}

render() {
    _KEYF="$BASE/finddevice.key"
    _bindk="$(cat "$_KEYF" 2>/dev/null | tr -dc "A-Za-z0-9")"
    # 【v0.3.9 NF-QRBIND2】key 缺失时现场自愈生成，绝不留「未生成」占位。
    # 真机事故：装完包后 finddevice.key 不存在 → render() 直接跳过写 qrbind.url
    # → 查找设备页永远只有空盒子，二维码画不出来。install.sh 的 nf_findd_ensure
    # 只在安装期跑一次，运行期被清掉就再也补不回来，所以必须在 render 里兜住。
    if [ -z "$_bindk" ]; then
        _k=""
        if [ -f "$BASE/tools/findreport.sh" ]; then
            _k=$( (cd "$BASE" && sh tools/findreport.sh key) 2>/dev/null | tr -dc 'A-Za-z0-9' )
        fi
        if [ -z "$_k" ]; then
            _imei=""
            if [ -x "$BASE/tools/qc-imei" ]; then
                _imei=$("$BASE/tools/qc-imei" read 2>/dev/null | tr -dc '0-9')
            fi
            [ -n "$_imei" ] || _imei="$(date +%s)$$"
            _tail=$(printf '%s' "$_imei" | tail -c 9)
            _rnd=$(awk -v s="$$$(date +%s)" 'BEGIN{srand(s); printf "%04d", int(rand()*10000)}')
            _k="U${_tail}${_rnd}"
        fi
        if [ -n "$_k" ]; then
            mkdir -p "$BASE" 2>/dev/null
            printf '%s\n' "$_k" > "$_KEYF" 2>/dev/null && chmod 600 "$_KEYF" 2>/dev/null
            _bindk="$_k"
            log "QRBIND2 key 自愈生成"
        fi
    fi
    [ -n "$_bindk" ] || _bindk="未生成"
    # 二维码目标：设备一直移动，码里只放 key，扫码时由服务端现查最新位置再跳地图，
    # 写死坐标会永久失效。
    if [ "$_bindk" != "未生成" ]; then
        printf 'http://47.94.247.214:23117/nf/bind?key=%s' "$_bindk" \
            > "$BASE/qrbind.url" 2>/dev/null
        chmod 644 "$BASE/qrbind.url" 2>/dev/null
        # 【v0.3.9 NF-QRBIND2】每次渲染都重写，确保旧版本残留的旧服务器地址被纠正
        log "QRBIND2 url 已刷新"
    fi
    mkdir -p "$UI_DIR/subpages" 2>/dev/null

    _hasloc=0
    _line=""
    if _line=$(read_loc); then
        _lat=$(echo "$_line" | cut -d'|' -f1)
        _lon=$(echo "$_line" | cut -d'|' -f2)
        _place=$(echo "$_line" | cut -d'|' -f3)
        _locop=$(echo "$_line" | cut -d'|' -f4)
        _lts=$(echo "$_line" | cut -d'|' -f5)
        _lacc=$(echo "$_line" | cut -d'|' -f6)
        if [ -n "$_lat" ] && [ -n "$_lon" ]; then
            _hasloc=1
        fi
    fi

    if [ "$_hasloc" = "1" ]; then
        [ -n "$_place" ] || _place="未知地区"
        _coord="$_lat, $_lon"
        case "$_lts" in
            ''|*[!0-9]*) _ltime="—" ;;
            *) _ltime=$(date -d "@$_lts" '+%m-%d %H:%M' 2>/dev/null) || _ltime="—" ;;
        esac
        # 定位来源与误差（不把基站/IP 冒充成 GPS）
        case "$_locop" in
            gps)  _srctxt="GPS 卫星定位" ;;
            cell) _srctxt="基站定位 · 约数百米" ;;
            ip)   _srctxt="网络粗定位 · 误差较大" ;;
            *)    _srctxt="后台定位" ;;
        esac
        case "$_lacc" in
            ''|*[!0-9]*) _acctxt="" ;;
            *)           _acctxt="精度 ±${_lacc}m" ;;
        esac
        _stattxt="$_srctxt"
        [ -n "$_acctxt" ] && _stattxt="$_srctxt · $_acctxt"
        _stat="位置已同步"
        _statcls="ok"
    else
        _place="位置未同步"
        _coord="—"
        _lts=""
        _ltime="—"
        _stattxt="等待后台同步位置"
        _stat="等待后台同步位置"
        _statcls="wait"
    fi

    _cell=$(cell_info)
    _nrt=$(echo "$_cell" | cut -d'|' -f1)
    _band=$(echo "$_cell" | cut -d'|' -f2)
    _cid=$(echo "$_cell" | cut -d'|' -f3)
    _tac=$(echo "$_cell" | cut -d'|' -f4)
    _pci=$(echo "$_cell" | cut -d'|' -f5)
    _rsrp=$(echo "$_cell" | cut -d'|' -f6)
    _opraw=$(echo "$_cell" | cut -d'|' -f7)

    [ -n "$_nrt" ] || _nrt="—"
    [ -n "$_band" ] || _band="—"
    [ -n "$_cid" ] || _cid="—"
    [ -n "$_tac" ] || _tac="—"
    [ -n "$_pci" ] || _pci="—"
    _op=$(op_label "$_opraw")

    if [ "$_cid" = "—" ]; then
        _cidhex=""
    else
        _cidhex="0x$(to_hex "$_cid")"
    fi
    _rtxt=$(rsrp_text "$_rsrp")
    [ -n "$_rsrp" ] || _rsrp="—"

    cat > "$PAGE.tmp" <<HTML
<!DOCTYPE html>
<html lang="zh-CN">
<head><meta charset="UTF-8"><link rel="stylesheet" href="style.css"></head>
<body class="{{THEME}} one">
  {{STATUSBAR}}
  <div class="subtop"><a href="act:backfunc" id="bk" class="bk"></a><a href="act:backfunc" class="tl">查找设备</a></div>

  <div class="card fdhero">
    <div class="fdk">设备所在位置</div>
    <div class="fdcity" id="fdcity">$_place</div>
    <div class="fdcoord">$_coord</div>
    <div class="fdbadge">$_op · $_nrt · $_band</div>
    <div class="fdstat $_statcls">$_stat · 更新于 $_ltime</div>
    <div class="fdstat">$_stattxt</div>
  </div>

  <div class="card fdc">
    <div class="fdt">接入基站</div>
    <div class="fdr"><span class="k">Cell ID</span><span class="v">$_cid<i class="fx">$_cidhex</i></span></div>
    <div class="fdr"><span class="k">TAC</span><span class="v">$_tac</span></div>
    <div class="fdr"><span class="k">PCI</span><span class="v">$_pci</span></div>
    <div class="fdr"><span class="k">频段 / 信号</span><span class="v">$_band · $_rsrp dBm · $_rtxt</span></div>
    <div class="fdr"><span class="k">制式</span><span class="v">$_nrt</span></div>
  </div>

  <a href="act:sub:finddevice.html" class="card tgw fdrl"><span class="tl">刷新位置</span><span class="k">重新读取</span><span class="dv">›</span></a>

  <div class="card fdbindcard">
    <div class="fdbq" id="qrbind"></div>
    <div class="fdbt">
      <div class="fdnt">手机扫码绑定</div>
      <div class="k">扫码即绑定这台手机，随时看实时位置并可导航</div>
      <div class="fdbk">$_bindk</div>
      <div class="k fdk2">绑定码 $_bindk · 换上手机重扫即可</div>
    </div>
  </div>
  <div class="card fdn">
    <div class="fdnt">说明</div>
    <div class="k">· 位置来自后台定位服务，无卫星信号时自动用基站估算。</div>
    <div class="k">· 本机 GPS 未对上层开放，当前无法给出卫星坐标。</div>
    <div class="k">· 手机扫码即绑定，绑定后随时看实时位置、一键导航。</div>
  </div>

  {{TOAST}}
  <div class="pgpad"></div>
</body>
</html>
HTML
    mv -f "$PAGE.tmp" "$PAGE" 2>/dev/null
    log "rendered hasloc=$_hasloc place=$_place cid=$_cid"
}

case "${1:-render}" in
    render) render ;;
    setloc)
        [ -n "${2:-}" ] || { echo "usage: $0 setloc <lat|lon|place|op|ts>"; exit 2; }
        printf '%s\n' "$2" > "$LOCF"
        render
        ;;
    status)
        echo "page:  $PAGE"; [ -f "$PAGE" ] && wc -c "$PAGE"
        echo "loc:   $LOCF"; [ -f "$LOCF" ] && cat "$LOCF"
        echo "ni:    $NI";   [ -f "$NI" ] && wc -c "$NI"
        ;;
    *) echo "usage: $0 render|setloc <data>|status" ;;
esac
