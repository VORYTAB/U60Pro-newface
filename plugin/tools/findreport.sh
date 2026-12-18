#!/bin/sh
# U60Pro 查找设备 - 上报守护
# 1) 优先 GPS 精确定位
# 2) GPS 不可用时上报基站+IP，服务器做 IP 定位兜底
# 3) 绑定码持久化
# 用法: findreport.sh [loop|once|key|gps]

SRV="http://47.94.247.214:23117/nf"
KEYFILE="/data/plugins/u60pro-devui/finddevice.key"
LOG="/tmp/nf-locate.log"
LOCK="/tmp/nf-locate.lock"
NETF="/tmp/u60-netinfo.json"
GPSOUT="/tmp/nf-gps.txt"
POLL=30
TIMEOUT_GPS=12

log() { echo "[$(date '+%m-%d %H:%M:%S')] $*" >> "$LOG"; }

get_key() {
  if [ -s "$KEYFILE" ]; then
    cat "$KEYFILE"
    return
  fi
  IMEI=""
  if [ -x /data/plugins/u60pro-devui/tools/qc-imei ]; then
    IMEI=$(/data/plugins/u60pro-devui/tools/qc-imei read 2>/dev/null | tr -dc '0-9')
  fi
  [ -z "$IMEI" ] && IMEI="$(date +%s)$$"
  TAIL=$(echo "$IMEI" | tail -c 9)
  RND=$(awk -v s="$$$(date +%s)" 'BEGIN{srand(s); printf "%04d", int(rand()*10000)}')
  K="U${TAIL}${RND}"
  mkdir -p /data/plugins/u60pro-devui 2>/dev/null
  echo "$K" > "$KEYFILE"
  log "KEY_GEN $K imei=$IMEI"
  echo "$K"
}

jget() {
  awk -v k="\"$2\"" '
    {
      p = index($0, k)
      if (p > 0) {
        rest = substr($0, p + length(k))
        q = index(rest, ":")
        if (q > 0) {
          v = substr(rest, q + 1)
          sub(/^[ \t]+/, "", v)
          if (substr(v, 1, 1) == "\"") { sub(/^"/, "", v); sub(/".*/, "", v) }
          else { sub(/[,}\r].*/, "", v); sub(/[ \t]+$/, "", v) }
          print v
          exit
        }
      }
    }' "$1" 2>/dev/null
}

# jnum：取 json 数字字段（jget 只取字符串值）。本文件原本缺这个函数，
# try_cell 调 jnum 拿到空串 → 基站定位永远失败。
jnum() {
  sed -n "s/.*\"$1\"[[:space:]]*:[[:space:]]*\([-0-9][0-9]*\).*/\1/p" "$2" 2>/dev/null | head -n1
}

get_pubip() {
  for u in "http://ip.3322.net" "http://ip.3322.org"; do
    ip=$(curl -4 -s -m 6 "$u" 2>/dev/null | tr -dc '0-9.\n' | head -1)
    [ -n "$ip" ] && { echo "$ip"; return; }
  done
  echo ""
}

# 设备侧基站定位：服务器出不了网，但本机能访问 cellocation（实测设备可通），
# 所以在本机查好坐标再随上报一起发给服务器，服务器直接采信 client 坐标。
# 返回 "lat lon acc addr"（acc 整数、addr 可含空格，故 addr 用 \x1f 分隔符不合用，
# 这里改成 lat|lon|acc|addr 单行输出，调用方自己切）。
# 【v0.3.9 NF-LOCFIX】netinfo 自愈：原来只读文件，文件不在就 "TC nofile" 直接放弃，
# 导致定位从来不通（屏幕程序没跑 / 拉取失败时永远没有 /tmp/u60-netinfo.json）。
# 现在缺失时主动调 ubus 拉一次，并给 3 秒落盘机会。
refresh_ni() {
  [ -s "$NETF" ] && return 0
  ubus -t 5 call zte_nwinfo_api nwinfo_get_netinfo > "$NETF.new" 2>/dev/null \
    && mv "$NETF.new" "$NETF" 2>/dev/null
  [ -s "$NETF" ] && return 0
  # ubus 直接不通时，让屏幕程序那条路径补一次（二进制内部同样走 ubus）
  [ -x /data/plugins/u60pro-devui/u60pro-devui ] && {
    ( /data/plugins/u60pro-devui/u60pro-devui >/dev/null 2>&1 & ) 2>/dev/null
  }
  N=0
  while [ $N -lt 3 ]; do
    [ -s "$NETF" ] && return 0
    sleep 1
    N=$((N+1))
  done
  return 1
}
try_cell() {
  refresh_ni || { log "TC nofile"; return 1; }
  _lac=$(jnum lac_code "$NETF")
  _ci=$(jnum nr5g_cell_id "$NETF")
  [ -n "$_ci" ] || _ci=$(jnum lte_cell_id "$NETF")
  _pv=$(jget network_provider "$NETF")
  log "TC ids lac=[$_lac] ci=[$_ci] pv=[$_pv]"
  case "$_lac" in ''|*[!0-9]*) log "TC badlac"; return 1 ;; esac
  case "$_ci" in ''|*[!0-9]*) log "TC badci"; return 1 ;; esac
  _mnc=0
  case "$_pv" in
    *UNICOM*|*联通*|CU) _mnc=1 ;;
    *TELECOM*|*电信*|CT) _mnc=3 ;;
  esac
  U="http://api.cellocation.com:84/cell/?mcc=460&mnc=$_mnc&lac=$_lac&ci=$_ci&coord=wgs84&output=json"
  R=$(curl -4 -s --connect-timeout 4 -m 7 "$U" 2>/dev/null)
  log "CELLQ lac=$_lac ci=$_ci mnc=$_mnc len=${#R} first=$(printf '%s' "$R" | cut -c1-80)"
  case "$R" in *'"errcode": 0'*|*'"errcode":0'*) ;; *) log "CELLQ noerr0"; return 1 ;; esac
  _clat=$(printf '%s' "$R" | sed -n 's/.*"lat":[[:space:]]*"\([-0-9.]*\)".*/\1/p' | head -n1)
  _clon=$(printf '%s' "$R" | sed -n 's/.*"lon":[[:space:]]*"\([-0-9.]*\)".*/\1/p' | head -n1)
  _crad=$(printf '%s' "$R" | sed -n 's/.*"radius":[[:space:]]*"\([0-9]*\)".*/\1/p' | head -n1)
  _caddr=$(printf '%s' "$R" | sed -n 's/.*"address":[[:space:]]*"\([^"]*\)".*/\1/p' | head -n1)
  case "$_clat" in ''|*[!0-9.-]*) return 1 ;; esac
  case "$_clon" in ''|*[!0-9.-]*) return 1 ;; esac
  [ -n "$_crad" ] || _crad=800
  printf '%s|%s|%s|%s\n' "$_clat" "$_clon" "$_crad" "$_caddr"
  return 0
}

try_gps() {
  # 1) 首选 u60loc：内部降权到 locclient + pty 驱动 testapp，回调解析成 json
  if [ -x /tmp/u60loc ] || [ -x /data/plugins/u60pro-devui/tools/u60loc ]; then
    B=/tmp/u60loc
    [ -x "$B" ] || B=/data/plugins/u60pro-devui/tools/u60loc
    rm -f /tmp/nf-loc.json
    "$B" "$TIMEOUT_GPS" /tmp/nf-loc.json >/dev/null 2>&1
    if [ -f /tmp/nf-loc.json ] && grep -q '"ok":1' /tmp/nf-loc.json 2>/dev/null; then
      G=$(sed -n 's/.*"lat":\([-0-9.]*\).*"lon":\([-0-9.]*\).*"acc":\([-0-9.]*\).*/\1 \2 \3/p' /tmp/nf-loc.json | head -1)
      [ -n "$G" ] && { echo "$G"; return 0; }
    fi
  fi
  # 2) 回退：直接跑 testapp 抓回调文本
  BIN=/usr/bin/location_client_api_testapp
  [ -x "$BIN" ] || return 1
  rm -f "$GPSOUT"
  ( "$BIN" getSingleFusedFix 20 1 1 0 > "$GPSOUT" 2>&1 ) &
  P=$!
  N=0
  while [ $N -lt $TIMEOUT_GPS ]; do
    if grep -q "lat=" "$GPSOUT" 2>/dev/null; then
      kill $P 2>/dev/null
      break
    fi
    sleep 1
    N=$((N+1))
  done
  kill $P 2>/dev/null

  LAT=$(grep -o "lat=[-0-9.]*" "$GPSOUT" 2>/dev/null | head -1 | cut -d= -f2)
  LON=$(grep -o "lon=[-0-9.]*" "$GPSOUT" 2>/dev/null | head -1 | cut -d= -f2)
  ACC=$(grep -oE "(accuracy|horzacc|horAcc)=[-0-9.]*" "$GPSOUT" 2>/dev/null | head -1 | cut -d= -f2)
  if [ -n "$LAT" ] && [ -n "$LON" ]; then
    [ -z "$ACC" ] && ACC=20
    echo "$LAT $LON $ACC"
    return 0
  fi
  return 1
}

do_report() {
  if [ -f "$LOCK" ]; then
    LOCKPID=$(cat "$LOCK" 2>/dev/null)
    if [ -n "$LOCKPID" ] && kill -0 "$LOCKPID" 2>/dev/null; then
      log "SKIP lock $LOCKPID"
      return
    fi
  fi
  echo $$ > "$LOCK"

  K=$(get_key)
  N="$NETF"

  nt=$(jget "$N" network_type)
  band=$(jget "$N" wan_active_band)
  prov=$(jget "$N" network_provider)
  cellid=$(jget "$N" nr5g_cell_id)
  [ -z "$cellid" ] && cellid=$(jget "$N" lte_cell_id)
  pci=$(jget "$N" nr5g_pci)
  tac=$(jget "$N" lac_code)
  rsrp=$(jget "$N" nr5g_rsrp)

  IP=$(get_pubip)

  LOC="null"
  SRCTAG="none"
  # ① GPS（本机 GPS 实际未对上层开放，基本走不到这里）
  GPSV=$(try_gps)
  if [ -n "$GPSV" ]; then
    set -- $GPSV
    LOC="{\"lat\":$1,\"lon\":$2,\"source\":\"gps\",\"acc\":$3}"
    SRCTAG="gps"
  fi
  # ② 基站定位：服务器侧查询被墙（api.cellocation.com:84 在服务器上超时），
  #    但本机能查通，所以由本机查好坐标后随上报直接带上，服务器原样采信。
  #    这一步是「实时定位」的关键：基站一换坐标就变，不再被服务器 lastCell 兜住。
  if [ "$SRCTAG" = "none" ]; then
    CV=$(try_cell)
    if [ -n "$CV" ]; then
      _cvlat=$(printf '%s' "$CV" | cut -d'|' -f1)
      _cvlon=$(printf '%s' "$CV" | cut -d'|' -f2)
      _cvacc=$(printf '%s' "$CV" | cut -d'|' -f3)
      _cva=$(printf '%s' "$CV" | cut -d'|' -f4-)
      # addr 里的反斜杠/双引号会破坏 JSON，先剔掉
      _cva=$(printf '%s' "$_cva" | tr -d '\\\"' | tr '\n\r' '  ')
      [ -n "$_cvacc" ] || _cvacc=800
      if [ -n "$_cvlat" ] && [ -n "$_cvlon" ]; then
        LOC="{\"lat\":$_cvlat,\"lon\":$_cvlon,\"source\":\"cell\",\"acc\":$_cvacc,\"addr\":\"$_cva\"}"
        SRCTAG="cell"
        log "CELL_OK lat=$_cvlat lon=$_cvlon acc=$_cvacc addr=$_cva"
      fi
    fi
  fi

  TS=$(date +%s)
  BODY="{\"key\":\"$K\",\"name\":\"U60Pro\",\"model\":\"U60Pro\",\"ip\":\"$IP\",\"nettype\":\"${nt}_${band}\",\"rsrp\":\"$rsrp\",\"cell\":{\"cellid\":\"$cellid\",\"tac\":\"$tac\",\"pci\":\"$pci\",\"band\":\"$band\",\"provider\":\"$prov\"},\"loc\":$LOC,\"ts\":$TS}"

  R=$(curl -4 -s -m 20 -X POST -H "Content-Type: application/json" -d "$BODY" "$SRV/locate/report" 2>&1)
  case "$R" in
    *'"ok":1'*) log "OK src=$SRCTAG ip=$IP cell=$cellid $R" ;;
    *)          log "FAIL src=$SRCTAG resp=$R" ;;
  esac
  rm -f "$LOCK"

  # 服务器解析结果回写设备页（基站/IP 兜底时也能在屏幕上看到位置+误差）
  sync_loc "$K"
}

# 从服务器取回已解析坐标 -> 写 finddevice.loc -> 重新渲染查找设备页
sync_loc() {
  [ -n "$1" ] || return 0
  TMP=/tmp/nf-loc-view.json
  curl -4 -s -m 12 "$SRV/locate/json?key=$1" -o "$TMP" 2>/dev/null || return 0
  [ -s "$TMP" ] || return 0
  _lat=$(jget "$TMP" lat)
  _lon=$(jget "$TMP" lon)
  case "$_lat" in ''|*[!0-9.-]*) rm -f "$TMP"; return 0 ;; esac
  case "$_lon" in ''|*[!0-9.-]*) rm -f "$TMP"; return 0 ;; esac
  _addr=$(jget "$TMP" addr)
  [ -n "$_addr" ] || _addr=$(jget "$TMP" city)
  [ -n "$_addr" ] || _addr="未知地区"
  _src=$(jget "$TMP" source)
  _acc=$(jget "$TMP" acc)
  _ts=$(jget "$TMP" ts)
  case "$_ts" in ''|*[!0-9]*) _ts=$(date +%s) ;; esac

  OLD=$(cat /data/plugins/u60pro-devui/finddevice.loc 2>/dev/null | head -1)
  # 坐标/地址/来源/精度实质变化时立即写文件并重渲染；
  # 位置没变但时间戳已经超过 180s，也刷新一次时间戳（页面上「更新于」要活着）。
  OLDKEY=$(printf '%s' "$OLD" | cut -d'|' -f1-4,6)
  NEWKEY="$_lat|$_lon|$_addr|$_src|$_acc"
  OLDTS=$(printf '%s' "$OLD" | cut -d'|' -f5)
  case "$OLDTS" in ''|*[!0-9]*) OLDTS=0 ;; esac
  NOW=$(date +%s)
  AGEMS=$(( NOW - OLDTS ))
  if [ "$OLDKEY" = "$NEWKEY" ] && [ "$AGEMS" -lt 180 ]; then
    rm -f "$TMP"
    return 0
  fi
  NEW="$_lat|$_lon|$_addr|$_src|$_ts|$_acc|$_src"
  mkdir -p /data/plugins/u60pro-devui 2>/dev/null
  printf '%s\n' "$NEW" > /data/plugins/u60pro-devui/finddevice.loc
  log "LOC_SYNC src=$_src acc=$_acc addr=$_addr"
  rm -f "$TMP"
  # 仅在查找设备页当前可见时才重渲染，避免打断其他页面
  if [ -x /data/plugins/u60pro-devui/tools/finddevice.sh ]; then
    /data/plugins/u60pro-devui/tools/finddevice.sh render >/dev/null 2>&1
  fi
}

case "$1" in
  once) do_report ;;
  key) get_key ;;
  gps) try_gps ;;
  *)
    log "=== LOOP START pid=$$ ==="
    echo $$ > /tmp/u60-findreport.pid 2>/dev/null
    while :; do
      do_report
      sleep "$POLL"
    done
    ;;
esac