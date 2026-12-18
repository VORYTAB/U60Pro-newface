#!/bin/sh
# U60Pro新面孔 · 授权运行时（云端核销 + RSA 验签 + 周期自检）
# 由 start.sh 与 adblock-bridge.sh 等常驻脚本调用；install.sh 也调用。
# 关键设计：
#   1. 包里没有任何明文授权码，也不存"是否已授权"的布尔标记 —— 只存服务器签名。
#   2. 每次自检都重新验签（签名绑 code+imei+exp）；删掉本文件不会变"已授权"。
#   3. 签名过期后必须联网重新核销；离线宽容 7 天。
NF_AUTH_DIR=/data/u60pro-nfauth
NF_AUTH_TOK=$NF_AUTH_DIR/token
NF_AUTH_PUB=$NF_AUTH_DIR/pub.pem
NF_AUTH_TS=$NF_AUTH_DIR/last_ok
NF_AUTH_API="http://47.94.247.214:23116/nf/auth/verify"
NF_AUTH_TTL=604800
NF_VER=""
[ -f /data/plugins/u60pro-devui/VERSION ] && NF_VER=$(head -1 /data/plugins/u60pro-devui/VERSION 2>/dev/null | tr -d ' \r\n')
[ -n "$NF_VER" ] || NF_VER="v0.3.8.45"

nf_pubkey() {
    cat <<'PUBEOF'
-----BEGIN PUBLIC KEY-----
MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA4bfJU38UbmSGjO8r5PCb
pgEnMS0iDszOOORasMMrYc11ubcJXJ+a+fedFm7uHcV6V5ql0BCJ82FDinffCLH3
tbWhimz7opBbNWsLfWUAu5l3zsKy2XeoU2AhGD/vJxbKjGblRFjXMqmZ5AbdiTR8
DiYR0kepZTyUXZtRNFyqu3ItTWWzDzfcYy+IL8CwiBghhA9a1xN4uo/QyEzY+Y+i
f3Wje6MuiHcC4CAmuyKYaXBwryLcNTPvK3L7FWQuhiQzJbqsoB3hna/g3py7QGCN
AdM49epthf31cBDRtdebJjKm0pnmwLEs2sKO6vTAaV/8ooNFVe/XKRCeMg4HIuI4
KQIDAQAB
-----END PUBLIC KEY-----
PUBEOF
}

nf_msn() {
    # 【v0.4.2 · 换卡不再要求重新授权】设备稳定标识改用 MSN。
    #   IMEI 会随 SIM 卡变化（实测换卡 864128077082448 → 868267066374261），
    #   而 MSN 烧在 modem NV 里，跟插什么卡无关。
    # 取值来源：ubus call zwrt_zte_mdm.api get_modem_msn
    #   ⚠ 是「服务名.对象名 + 方法名」两段式，不是 zwrt_zte_mdm api '{"method":...}'。
    #     实测后者返回 "Command failed: Not found"。
    #   输出形如 {"modem_msn":"324451770633"}，直接过滤数字最稳
    #   （BusyBox 下 sed 匹配引号容易被多层引号吃坏）。
    command -v ubus >/dev/null 2>&1 || return 1
    _m=$(ubus call zwrt_zte_mdm.api get_modem_msn 2>/dev/null | tr -cd '0-9' | head -c 20)
    [ -n "$_m" ] || return 1
    # 长度自检：实测 12 位，放宽 8~20，避免把错误值当标识
    [ ${#_m} -ge 8 ] && [ ${#_m} -le 20 ] || return 1
    printf '%s' "$_m"
}

nf_imei() {
    for _b in "$1/tools/qc-imei" /data/plugins/u60pro-devui/tools/qc-imei; do
        [ -x "$_b" ] || continue
        _i=$("$_b" read 2>/dev/null | grep -E '^[0-9]{14,16}$' | head -1)
        [ -n "$_i" ] && { printf '%s' "$_i"; return 0; }
    done
    [ -s "$NF_AUTH_DIR/device.imei" ] && head -1 "$NF_AUTH_DIR/device.imei" | tr -d ' \r\n'
}

nf_sha() {
    _s=$(printf '%s' "$1" | sha256sum 2>/dev/null | cut -c1-64)
    [ -n "$_s" ] || _s=$(printf '%s' "$1" | openssl dgst -sha256 2>/dev/null | sed 's/.*[[:space:]]//')
    printf '%s' "$_s"
}

# 验签：$1=token(base64) $2=sig(base64)，出参 NF_AUTH_MODE/NF_AUTH_EXP
nf_verify() {
    # 【v0.3.8.55 补丁 · 公钥自愈】旧版只在 pub.pem 不存在时才写，导致设备上残留的
    # 旧公钥（c+rbkrjV.../76a5117d）永远不会被替换；而 token 已由当前服务器签发，
    # 用新私钥签发，旧公钥验签必然失败 → 装好了也一直显示「未授权」。
    # 现在每次验签前先对照内嵌公钥：不一致就用内嵌的覆盖，保证验签用对钥匙。
    nf_pubkey > /tmp/.nf-pub.chk 2>/dev/null
    if ! cmp -s /tmp/.nf-pub.chk "$NF_AUTH_PUB" 2>/dev/null; then
        mkdir -p "$NF_AUTH_DIR" 2>/dev/null
        cp -f /tmp/.nf-pub.chk "$NF_AUTH_PUB" 2>/dev/null && chmod 600 "$NF_AUTH_PUB" 2>/dev/null
    fi
    [ -f "$NF_AUTH_PUB" ] || return 1
    _payload=$(printf '%s' "$1" | base64 -d 2>/dev/null)
    [ -n "$_payload" ] || return 1
    printf '%s' "$2" | base64 -d > "$NF_AUTH_DIR/.sig" 2>/dev/null || return 1
    printf '%s' "$_payload" | openssl dgst -sha256 -binary 2>/dev/null > "$NF_AUTH_DIR/.dig" || return 1
    openssl dgst -sha256 -verify "$NF_AUTH_PUB" -signature "$NF_AUTH_DIR/.sig" "$NF_AUTH_DIR/.dig" >/dev/null 2>&1 || return 1
    _code=$(printf '%s' "$_payload" | cut -d'|' -f1)
    _imei=$(printf '%s' "$_payload" | cut -d'|' -f2)
    NF_AUTH_EXP=$(printf '%s' "$_payload" | cut -d'|' -f3)
    NF_AUTH_MODE=$(printf '%s' "$_payload" | cut -d'|' -f4)
    _now=$(date +%s)
    [ "$NF_AUTH_EXP" -ge "$_now" ] 2>/dev/null || return 1
    # 签名里的设备标识必须等于本机（防拷贝）。
    # 【v0.4.2】改为三口径兼容：MSN（新）/ 当前 IMEI（旧 token）/ device.imei 缓存。
    #   token 里的字段名仍叫 imei（服务端没改名），但值可能是 MSN。
    #   安全性不变：token 有 RSA 签名，改这里伪造不出新 token。
    _tokid=$(printf '%s' "$_imei" | tr 'a-z' 'A-Z')
    _im_ok=0
    _mine=$(nf_msn)
    [ -n "$_mine" ] && [ "$_tokid" = "$(printf '%s' "$_mine" | tr 'a-z' 'A-Z')" ] && _im_ok=1
    if [ "$_im_ok" = "0" ]; then
        _mi=$(nf_imei)
        [ -n "$_mi" ] && [ "$_tokid" = "$(printf '%s' "$_mi" | tr 'a-z' 'A-Z')" ] && _im_ok=1
    fi
    if [ "$_im_ok" = "0" ] && [ -s "$NF_AUTH_DIR/device.imei" ]; then
        _cch=$(head -1 "$NF_AUTH_DIR/device.imei" 2>/dev/null | tr -d ' \r\n\t' | tr 'a-z' 'A-Z')
        [ -n "$_cch" ] && [ "$_tokid" = "$_cch" ] && _im_ok=1
    fi
    [ "$_im_ok" = "1" ] || return 1
    NF_AUTH_CODE=$_code
    return 0
}

nf_status() {
    [ -s "$NF_AUTH_TOK" ] || return 1
    _t=$(sed -n 1p "$NF_AUTH_TOK")
    _s=$(sed -n 2p "$NF_AUTH_TOK")
    nf_verify "$_t" "$_s"
}

# nonce：防重放的请求唯一号。
# ⚠ 不能用 $RANDOM —— BusyBox ash 没有这个变量，展开成空串后 nonce 就退化成
#   「秒级时间戳 + pid」，同一秒内重试会完全一样，服务器判 REPLAY，用户看到
#   的是"校验失败"而不是"服务器忙，请重试"。改用 秒+pid+调用序号：同一进程内
#   单调递增，跨进程靠 pid 区分，重启靠时间戳区分，不会重复。
NF_NONCE_SEQ_FILE=/tmp/.nf-nonce-seq
nf_nonce() {
    _nn_s=$(date +%s 2>/dev/null)
    _nn_i=0
    if [ -r "$NF_NONCE_SEQ_FILE" ]; then
        read -r _nn_i < "$NF_NONCE_SEQ_FILE" 2>/dev/null
    fi
    case "$_nn_i" in ''|*[!0-9]*) _nn_i=0 ;; esac
    _nn_i=$((_nn_i + 1))
    printf '%s' "$_nn_i" > "$NF_NONCE_SEQ_FILE" 2>/dev/null
    printf '%s-%s-%s-%s' "$_nn_s" "$$" "$_nn_i" "$(printf '%s' "${1:-}" | cut -c1-6)"
}

# 云端核销：$1=明文码，成功写 token
nf_cloud() {
    _code=$(printf '%s' "$1" | tr -d ' \r\n\t-' | tr 'a-z' 'A-Z')
    [ ${#_code} -eq 16 ] || { NF_AUTH_ERR=FORMAT; return 1; }
    # 【v0.4.2】设备标识：MSN 优先（换卡不变），取不到退回 IMEI。
    _devid=$(nf_msn)
    [ -n "$_devid" ] || _devid=$(nf_imei "$2")
    [ -n "$_devid" ] || { NF_AUTH_ERR=NOIMEI; return 1; }
    # 原始 IMEI 单独上报，便于服务端把「老账本里的 IMEI」与「本机 MSN」对应起来
    _imei_raw=$(nf_imei "$2")
    _nonce=$(nf_nonce "$_code")
    # 旧 token 一并上报（base64(token\nsig)）：换卡后凭它让服务端验签确认是同一台机，
    # 把账本口径迁移到 MSN —— 已发出的码不失效。
    _old_tok=$(sed -n '1,2p' "$NF_AUTH_TOK" 2>/dev/null | tr -d '\r' | base64 -w0 2>/dev/null)
    _body="{\"code\":\"$_code\",\"devid\":\"$_devid\",\"imei\":\"$_imei_raw\",\"old_tok\":\"$_old_tok\",\"nonce\":\"$_nonce\",\"ver\":\"$NF_VER\"}"
    _r=$(curl -s -m 15 -H 'Content-Type: application/json' --data-binary "$_body" "$NF_AUTH_API" 2>/dev/null)
    [ -n "$_r" ] || { NF_AUTH_ERR=OFFLINE; return 1; }
    case "$_r" in
        *'"ok":1'*) : ;;
        *) NF_AUTH_ERR=$(printf '%s' "$_r" | sed 's/.*"err":"//;s/".*//'); return 1 ;;
    esac
    _tok=$(printf '%s' "$_r" | sed 's/.*"token":"//;s/".*//')
    _sig=$(printf '%s' "$_r" | sed 's/.*"sig":"//;s/".*//')
    [ -n "$_tok" ] && [ -n "$_sig" ] || { NF_AUTH_ERR=BADRESP; return 1; }
    mkdir -p "$NF_AUTH_DIR"
    printf '%s\n%s\n' "$_tok" "$_sig" > "$NF_AUTH_TOK.tmp" && mv "$NF_AUTH_TOK.tmp" "$NF_AUTH_TOK"
    chmod 600 "$NF_AUTH_TOK" 2>/dev/null
    nf_verify "$_tok" "$_sig" || { NF_AUTH_ERR=VERIFY; return 1; }
    # 缓存本次使用的设备标识（MSN 优先），供 nf_verify 第三口径兜底
    [ -n "$_devid" ] && printf '%s\n' "$_devid" > "$NF_AUTH_DIR/device.imei" 2>/dev/null
    date +%s > "$NF_AUTH_TS"
    return 0
}
# 只取 token 里的明文码（不校验 exp，供到期续期用）
nf_token_code() {
    [ -s "$NF_AUTH_TOK" ] || return 1
    _p=$(sed -n 1p "$NF_AUTH_TOK" | base64 -d 2>/dev/null)
    _c=$(printf '%s' "$_p" | cut -d'|' -f1)
    [ ${#_c} -eq 16 ] || return 1
    printf '%s' "$_c"
}
# 到期续期：拿旧 token 里的码重新向云端核销（同机同码服务器返回 rebind + 新签名）
nf_renew() {
    _c=$(nf_token_code) || { NF_AUTH_ERR=NOTOKEN; return 1; }
    nf_cloud "$_c" ""
}
# 供面板/安装器调用
case "$1" in
    status) nf_status && echo "AUTH-OK mode=$NF_AUTH_MODE exp=$NF_AUTH_EXP" ;;
    verify) nf_cloud "$2" "$3" && echo "AUTH-OK mode=$NF_AUTH_MODE exp=$NF_AUTH_EXP" || echo "AUTH-FAIL ${NF_AUTH_ERR:-UNKNOWN}" ;;
    imei)   nf_imei "$2" ;;
    msn)    nf_msn ;;
    renew)  nf_renew && echo "AUTH-RENEW-OK mode=$NF_AUTH_MODE exp=$NF_AUTH_EXP" || echo "AUTH-RENEW-FAIL ${NF_AUTH_ERR:-UNKNOWN}" ;;
    # 周期自检：先本地验签；失败说明 token 被删/被改/签名不符 → 标记未授权；
    # 若是纯过期（签名结构完好、只是 exp 过了）则联网续期一次。
    selfcheck)
        _d=/data/u60pro-nfauth
        mkdir -p "$_d" 2>/dev/null
        if nf_status; then
            rm -f "$_d/unauth" 2>/dev/null
            printf '%s\n' "$NF_AUTH_EXP" > "$_d/exp" 2>/dev/null
            echo "AUTH-OK mode=$NF_AUTH_MODE exp=$NF_AUTH_EXP"
        else
            _p=$(sed -n 1p "$NF_AUTH_TOK" 2>/dev/null | base64 -d 2>/dev/null)
            _e=$(printf '%s' "$_p" | cut -d'|' -f3)
            if [ -n "$_e" ] && [ "$_e" -lt "$(date +%s)" ] 2>/dev/null; then
                nf_renew >/dev/null 2>&1 && { rm -f "$_d/unauth" 2>/dev/null; echo "AUTH-OK-RENEW mode=$NF_AUTH_MODE exp=$NF_AUTH_EXP"; exit 0; }
                printf '%s\n' "EXPIRED" > "$_d/unauth" 2>/dev/null
                echo "AUTH-EXPIRED"; exit 2
            fi
            printf '%s\n' "INVALID" > "$_d/unauth" 2>/dev/null
            echo "AUTH-INVALID"; exit 1
        fi ;;
    *) nf_status && echo "AUTH-OK mode=$NF_AUTH_MODE exp=$NF_AUTH_EXP" || echo "AUTH-FAIL ${NF_AUTH_ERR:-NONE}" ;;
esac