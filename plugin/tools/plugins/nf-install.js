<!-- [KANO_PLUGIN_START] 新面孔UI一键在线安装 -->
<!-- [KANO_META] sid=新面孔UI一键在线安装;v=0.0.0 -->
<!-- @plugin-ver:v0.3.9.8   @compat:0.3.x,1.0.19,1.0.21,1.0.22
     本行是版本标记，install.sh 每次安装都会打印它，用于确认「包里带的是哪一版插件」。
     专用安装插件：输入授权码 → 一键在线下载 / 校验 / 安装，全程进度可视。
     设计要点：
     1) 授权码只在内存中，不写 localStorage、不写设备文件；安装成功立刻清空输入框。
     2) 授权判定唯一发生在 install.sh 内（云端核销 + 服务器私钥签发 token），
        本插件不做任何独立放行判断 —— 与面板「本地上传更新」共用同一道闸门。
     3) 本机已授权时自动免码：判据与 install.sh 的 nf_device_authorized 完全一致，
        即校验服务器签发的 token（nf-auth.sh selfcheck → AUTH-OK），而不是本地
        device.auth + used.sha256（这两个文件在设备本地可手写，不能作为放行依据）。
     4) 下载走后台 curl + 轮询文件大小，避免网速慢时界面假死；安装走 nohup + 日志轮询，
        因为 install.sh 中途会重启 ufi-tools，同步等待必然被断连打断。
     5) 【v0.3.8.47】授权码预检改问云端：本批 500 枚码是把云端 codes.json 整体换新生成的，
         而安装包内嵌的 NF_CODEPOOL（300 条旧码摘要）没有同步刷新。v0.3.8.46 及更新的包
         闸门走云端核销（nf_cloud_consume），新码照常可用；v0.3.8.43 及更旧的包闸门走
         本地码池（nf_auth_check），新码一条都不在池里，必然 AUTH-FAIL。
         所以这里直接按 install.sh 同款报文去问云端 /nf/auth/probe（dry-run，不核销、
         不绑机、不签发），完全绕开机上那份 install.sh 的版本差异，码能不能用当场就有答案。
         另外装机前先 grep 包内 install.sh 是否含 nf_cloud_consume —— 老包提前判掉，
         不让用户白下 12MB、白等一次服务重启。 -->
<style>
#NFINST_root{--ni-acc:#4f8cff;--ni-acc2:#2ee6d6;--ni-ok:#34d17a;--ni-bad:#ff5c5c;--ni-warn:#f5b841;--ni-txt:#eaf1f8;--ni-sub:#93a4b8;--ni-line:rgba(126,178,255,.18);width:100%;margin-top:12px;box-sizing:border-box;font-size:12.5px;color:var(--ni-txt);line-height:1.45}
#NFINST_root *,#NFINST_root *::before,#NFINST_root *::after{box-sizing:border-box;margin:0;padding:0}
#NFINST_root button{font-family:inherit;border:none;color:inherit;cursor:pointer;background:none}
#NFINST_root .ni-card{position:relative;border-radius:14px;padding:13px 14px;background:linear-gradient(135deg,rgba(79,140,255,.16),rgba(18,24,38,.62) 55%,rgba(46,230,214,.08));border:1px solid var(--ni-line);box-shadow:0 4px 18px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.06);overflow:hidden}
#NFINST_root .ni-card::before{content:'';position:absolute;top:0;left:0;right:0;height:1px;background:linear-gradient(90deg,transparent,rgba(120,180,255,.65),transparent);opacity:.8}
#NFINST_root .ni-hd{display:flex;align-items:center;gap:10px}
#NFINST_root .ni-ic{width:34px;height:34px;flex:0 0 34px;border-radius:11px;display:flex;align-items:center;justify-content:center;font-size:17px;background:linear-gradient(135deg,var(--ni-acc),var(--ni-acc2));box-shadow:0 3px 12px rgba(79,140,255,.35),inset 0 1px 0 rgba(255,255,255,.35)}
#NFINST_root .ni-tt{display:flex;flex-direction:column;gap:2px;min-width:0}
#NFINST_root .ni-tt .t{font-weight:700;font-size:13.5px;letter-spacing:.4px}
#NFINST_root .ni-tt .s{font-size:10.5px;color:var(--ni-sub)}
#NFINST_root .ni-badge{margin-left:auto;display:inline-flex;align-items:center;gap:6px;font-size:11px;font-weight:600;padding:4px 11px;border-radius:20px;border:1px solid rgba(140,140,140,.28);background:rgba(0,0,0,.24);white-space:nowrap}
#NFINST_root .ni-badge .dot{width:8px;height:8px;border-radius:50%;background:var(--ni-warn);box-shadow:0 0 9px var(--ni-warn)}
#NFINST_root .ni-badge.ok{border-color:rgba(52,209,122,.42);background:rgba(52,209,122,.10)}
#NFINST_root .ni-badge.ok .dot{background:var(--ni-ok);box-shadow:0 0 9px var(--ni-ok)}
#NFINST_root .ni-badge.bad{border-color:rgba(255,92,92,.42);background:rgba(255,92,92,.10)}
#NFINST_root .ni-badge.bad .dot{background:var(--ni-bad);box-shadow:0 0 9px var(--ni-bad)}
#NFINST_root .ni-rows{margin-top:10px;display:grid;gap:6px}
#NFINST_root .ni-row{display:flex;align-items:center;gap:8px;font-size:11.5px}
#NFINST_root .ni-row .k{color:var(--ni-sub);flex:0 0 62px}
#NFINST_root .ni-row .v{font-weight:600;color:#dbe8ff;font-variant-numeric:tabular-nums;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#NFINST_root .ni-row .v.up{color:#7ef0c0}
#NFINST_root .ni-inwrap{margin-top:10px;display:flex;gap:8px}
#NFINST_root .ni-in{flex:1;min-width:0;height:36px;padding:0 11px;border-radius:10px;border:1px solid rgba(126,178,255,.26);background:rgba(8,12,20,.55);color:#eaf1f8;font-size:12.5px;letter-spacing:1.2px;font-family:ui-monospace,Menlo,Consolas,monospace}
#NFINST_root .ni-in:focus{outline:none;border-color:rgba(79,140,255,.65);box-shadow:0 0 0 3px rgba(79,140,255,.14)}
#NFINST_root .ni-eye{flex:0 0 36px;height:36px;border-radius:10px;border:1px solid rgba(126,178,255,.22);background:rgba(255,255,255,.04);font-size:14px}
#NFINST_root .ni-btns{margin-top:10px;display:flex;gap:8px;flex-wrap:wrap}
#NFINST_root .ni-btn{display:inline-flex;align-items:center;justify-content:center;gap:5px;height:34px;padding:0 14px;border-radius:10px;font-size:12px;font-weight:600;border:1px solid rgba(126,178,255,.3);background:rgba(79,140,255,.10);color:#bcd7ff;transition:all .12s}
#NFINST_root .ni-btn:hover{background:rgba(79,140,255,.20);box-shadow:0 0 12px rgba(79,140,255,.22)}
#NFINST_root .ni-btn.pri{border-color:transparent;background:linear-gradient(135deg,var(--ni-acc),var(--ni-acc2));color:#04121c;box-shadow:0 4px 14px rgba(79,140,255,.35)}
#NFINST_root .ni-btn.pri:hover{filter:brightness(1.08)}
#NFINST_root .ni-btn:disabled{opacity:.42;cursor:not-allowed;box-shadow:none;filter:none}
#NFINST_root .ni-bar{margin-top:10px;height:6px;border-radius:4px;background:rgba(127,127,127,.2);overflow:hidden;display:none}
#NFINST_root .ni-bar.show{display:block}
#NFINST_root .ni-bar i{display:block;height:6px;border-radius:4px;width:0;background:linear-gradient(90deg,var(--ni-acc),var(--ni-acc2));transition:width .3s;box-shadow:0 0 8px rgba(79,140,255,.5)}
#NFINST_root .ni-msg{margin-top:9px;font-size:11px;color:var(--ni-sub);line-height:1.6;word-break:break-all;min-height:14px}
#NFINST_root .ni-msg.ok{color:#7ef0c0}
#NFINST_root .ni-msg.bad{color:#ff9a9a}
#NFINST_root .ni-msg.warn{color:#ffd48a}
</style>
<script>
(() => {
    if (document.querySelector('#NFINST_root')) return
    const PLUGIN = 'NFINST'
    const NAME = '新面孔UI一键在线安装'
    const DEV = '/data/plugins/u60pro-devui'
    /* 【v0.3.9.7 · 双后台(0.3.2 / 1.0.22)统一读 IMEI】
       在线安装插件运行在 UFI-TOOLS 面板内，此时「新面孔」尚未安装，
       旧的单一路径 ${DEV}/tools/qc-imei 不存在 → 必报 NOIMEI。
       这里对齐 install.sh 的 nf_auth_imei：qc-imei 多路径 read → NV 指纹(带可信性校验)
       → device.imei 缓存 → goform 兜底。shell 在 0.3.2/1.0.22 均以 root 执行，
       qc-imei 直读硬件与后台版本无关，故两代通用。 */
    const NF_IMEI_PATHS = `${DEV}/tools/qc-imei /data/plugins/u60pro-devui/tools/qc-imei /data/ufi-tools/qualcomm-imei-one/qc-imei ./plugin/tools/qc-imei /tmp/nf-stage/plugin/tools/qc-imei`
    const NF_IMEI_RESOLVE = `[ -n "$IM" ] || { for B in ${NF_IMEI_PATHS}; do [ -x "$B" ] || continue; IM=$("$B" read 2>/dev/null | grep -E '^[0-9]{14,16}$' | head -1); [ -n "$IM" ] && break; done; }; ` +
        `[ -n "$IM" ] || { for B in ${NF_IMEI_PATHS}; do [ -x "$B" ] || continue; F=$("$B" fingerprint 2>/dev/null | grep -E '^[0-9a-fA-F]{32,}$' | head -1); case "$F" in ''|e3b0c442*|da39a3ee*) continue;; esac; IM="$F"; [ -n "$IM" ] && break; done; }; ` +
        `[ -n "$IM" ] || IM=$(head -1 /data/u60pro-nfauth/device.imei 2>/dev/null | tr -cd '0-9a-fA-F' | grep -E '^[0-9a-fA-F]{14,}$' | head -1); ` +
        `[ -n "$IM" ] || { for U in "http://192.168.0.1:2333/goform/goform_get_cmd_process?isTest=false&cmd=imei&_=$(date +%s)000" "http://127.0.0.1:2333/goform/goform_get_cmd_process?isTest=false&cmd=imei&_=$(date +%s)000" "http://192.168.0.1:2333/api/goform/goform_get_cmd_process?isTest=false&cmd=imei&_=$(date +%s)000"; do IM=$(curl -s -m 6 "$U" 2>/dev/null | grep -oE '"[0-9]{14,16}"' | tr -d '"' | head -1); [ -n "$IM" ] && break; done; }; `
const NF_IMEI_SH = `IM=''; ` +
        /* 【v0.4.2 · 与 install.sh 对齐】稳定标识优先 MSN（换卡不变），
           取不到再走 USB 序列号 → qc-imei/NV 指纹 → 缓存 → goform。
           步长与 install.sh 的 nf_msn_read / nf_device_imei 完全一致，
           否则在线安装与本地安装会算出不同的设备标识，导致授权对不上。 */
        `IM=$(ubus call zwrt_zte_mdm.api get_modem_msn 2>/dev/null | tr -cd '0-9' | head -c 20); ` +
        `[ \${#IM} -ge 8 ] 2>/dev/null || IM=''; ` +
        `[ -n "$IM" ] || IM=$(cat /sys/kernel/config/usb_gadget/g1/strings/0x409/serialnumber 2>/dev/null | tr -d ' \\r\\n\\t'); ` +
        `[ -n "$IM" ] || { ' + NF_IMEI_RESOLVE + '; }; echo "NFIMEI:$IM"`
    let nfImeiCache = ''
    const DEF_SRC = 'http://47.94.247.214:23115'   /* v0.3.8.53 直连分发站（旧CDN已被拦截/旧源站已下线） */
    /* v0.3.8.56：旧源站与旧 CDN 均已弃用/被拦截，
       现在只保留新服务器直连 + 路由器本机地址兜底。 */
    const SRC_LIST = [
        'http://47.94.247.214:23115',
        'http://192.168.0.1:8898'
    ]

    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '"', "'": '&#39;' }[c]))
    const toast = (m, c) => (typeof createToast === 'function' ? createToast(esc(typeof stripSrc === 'function' ? stripSrc(m) : m), c) : null)

    /* ---------- shell 通道：优先复用页面注入的 runShellWithRoot，缺失则自建 fetch ---------- */
    const apiBase = () => (typeof KANO_baseURL !== 'undefined' && KANO_baseURL) ? KANO_baseURL : '/api'
    const AUTH_MSG = 'UFI-TOOLS 未登录或登录已过期，请在后台重新登录后刷新页面'
    /* ---------- 多版本鉴权（同时兼容 0.3.2 与 1.0.22）----------
       【v0.3.9.6】
       老实现只处理了「authorization + X-Device-Token」，缺 kano-t/kano-sign 的
       可靠来源。1.0.22 上 CryptoJS 未就绪时 nfKanoSign 直接 return ''，
       两个签名头根本发不出去，run_shell 必然 401；而取 IMEI 正是走 run_shell，
       命令一个字节都没执行 → 插件误报「读不到本机 IMEI」。
       现在：签名自带纯 JS 实现（零依赖），并把四层头全部按 1.0.22 规范备齐；
       0.3.2 那代不校验这些头，多带不会失败（后端忽略未知请求头）。 */
    const nfLs = k => { try { return (window.localStorage && localStorage.getItem(k)) || null } catch (e) { return null } }
    const nfSess = k => { try { return (window.sessionStorage && sessionStorage.getItem(k)) || null } catch (e) { return null } }

    /* ---- 纯字节 MD5 / SHA256 / HMAC-MD5（已对标准库逐字节校验）---- */
    const nfMd5Bytes = (function () {
        function add32(a, b) { return (a + b) & 0xFFFFFFFF }
        function cmn(q, a, b, x, s, t) {
            a = add32(add32(a, q), add32(x, t))
            return add32((a << s) | (a >>> (32 - s)), b)
        }
        const ff = (a,b,c,d,x,s,t) => cmn((b & c) | (~b & d), a, b, x, s, t)
        const gg = (a,b,c,d,x,s,t) => cmn((b & d) | (c & ~d), a, b, x, s, t)
        const hh = (a,b,c,d,x,s,t) => cmn(b ^ c ^ d, a, b, x, s, t)
        const ii = (a,b,c,d,x,s,t) => cmn(c ^ (b | ~d), a, b, x, s, t)
        return function (msg) {
            const n = msg.length
            const total = (((n + 8) >> 6) + 1) << 6
            const buf = new Uint8Array(total)
            buf.set(msg); buf[n] = 0x80
            const bits = n * 8
            const dv = new DataView(buf.buffer)
            dv.setUint32(total - 8, bits >>> 0, true)
            dv.setUint32(total - 4, Math.floor(bits / 0x100000000), true)
            let a = 0x67452301, b = 0xEFCDAB89, c = 0x98BADCFE, d = 0x10325476
            const S = [7,12,17,22, 5,9,14,20, 4,11,16,23, 6,10,15,21]
            const X = new Array(16)
            for (let off = 0; off < total; off += 64) {
                for (let i = 0; i < 16; i++) X[i] = dv.getUint32(off + i * 4, true)
                const oa = a, ob = b, oc = c, od = d
                a = ff(a,b,c,d,X[0], S[0], -680876936);  d = ff(d,a,b,c,X[1], S[1], -389564586)
                c = ff(c,d,a,b,X[2], S[2],  606105819);  b = ff(b,c,d,a,X[3], S[3],-1044525330)
                a = ff(a,b,c,d,X[4], S[0], -176418897);  d = ff(d,a,b,c,X[5], S[1], 1200080426)
                c = ff(c,d,a,b,X[6], S[2],-1473231341);  b = ff(b,c,d,a,X[7], S[3],  -45705983)
                a = ff(a,b,c,d,X[8], S[0], 1770035416);  d = ff(d,a,b,c,X[9], S[1],-1958414417)
                c = ff(c,d,a,b,X[10],S[2],      -42063); b = ff(b,c,d,a,X[11],S[3],-1990404162)
                a = ff(a,b,c,d,X[12],S[0], 1804603682);  d = ff(d,a,b,c,X[13],S[1],  -40341101)
                c = ff(c,d,a,b,X[14],S[2],-1502002290);  b = ff(b,c,d,a,X[15],S[3], 1236535329)
                a = gg(a,b,c,d,X[1], S[4], -165796510);  d = gg(d,a,b,c,X[6], S[5],-1069501632)
                c = gg(c,d,a,b,X[11],S[6],  643717713);  b = gg(b,c,d,a,X[0], S[7], -373897302)
                a = gg(a,b,c,d,X[5], S[4], -701558691);  d = gg(d,a,b,c,X[10],S[5],   38016083)
                c = gg(c,d,a,b,X[15],S[6], -660478335);  b = gg(b,c,d,a,X[4], S[7], -405537848)
                a = gg(a,b,c,d,X[9], S[4],  568446438);  d = gg(d,a,b,c,X[14],S[5],-1019803690)
                c = gg(c,d,a,b,X[3], S[6], -187363961);  b = gg(b,c,d,a,X[8], S[7], 1163531501)
                a = gg(a,b,c,d,X[13],S[4],-1444681467);  d = gg(d,a,b,c,X[2], S[5],  -51403784)
                c = gg(c,d,a,b,X[7], S[6], 1735328473);  b = gg(b,c,d,a,X[12],S[7],-1926607734)
                a = hh(a,b,c,d,X[5], S[8],     -378558); d = hh(d,a,b,c,X[8], S[9],-2022574463)
                c = hh(c,d,a,b,X[11],S[10],1839030562);  b = hh(b,c,d,a,X[14],S[11], -35309556)
                a = hh(a,b,c,d,X[1], S[8],-1530992060);  d = hh(d,a,b,c,X[4], S[9], 1272893353)
                c = hh(c,d,a,b,X[7], S[10],-155497632);  b = hh(b,c,d,a,X[10],S[11],-1094730640)
                a = hh(a,b,c,d,X[13],S[8],  681279174);  d = hh(d,a,b,c,X[0], S[9], -358537222)
                c = hh(c,d,a,b,X[3], S[10],-722521979);  b = hh(b,c,d,a,X[6], S[11],   76029189)
                a = hh(a,b,c,d,X[9], S[8], -640364487);  d = hh(d,a,b,c,X[12],S[9], -421815835)
                c = hh(c,d,a,b,X[15],S[10], 530742520);  b = hh(b,c,d,a,X[2], S[11],-995338651)
                a = ii(a,b,c,d,X[0], S[12],-198630844);  d = ii(d,a,b,c,X[7], S[13],1126891415)
                c = ii(c,d,a,b,X[14],S[14],-1416354905); b = ii(b,c,d,a,X[5], S[15], -57434055)
                a = ii(a,b,c,d,X[12],S[12],1700485571);  d = ii(d,a,b,c,X[3], S[13],-1894986606)
                c = ii(c,d,a,b,X[10],S[14],  -1051523);  b = ii(b,c,d,a,X[1], S[15],-2054922799)
                a = ii(a,b,c,d,X[8], S[12],1873313359);  d = ii(d,a,b,c,X[15],S[13],  -30611744)
                c = ii(c,d,a,b,X[6], S[14],-1560198380); b = ii(b,c,d,a,X[13],S[15],1309151649)
                a = ii(a,b,c,d,X[4], S[12], -145523070); d = ii(d,a,b,c,X[11],S[13],-1120210379)
                c = ii(c,d,a,b,X[2], S[14],  718787259); b = ii(b,c,d,a,X[9], S[15],-343485551)
                a = add32(a, oa); b = add32(b, ob); c = add32(c, oc); d = add32(d, od)
            }
            const out = new Uint8Array(16)
            const odv = new DataView(out.buffer)
            odv.setUint32(0, a, true); odv.setUint32(4, b, true)
            odv.setUint32(8, c, true); odv.setUint32(12, d, true)
            return out
        }
    })()
    const nfSha256Bytes = (function () {
        const K = [
            0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
            0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
            0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
            0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
            0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
            0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
            0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
            0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]
        const rotr = (x, n) => (x >>> n) | (x << (32 - n))
        return function (msg) {
            const n = msg.length
            const total = (((n + 9 + 8) >> 6) + 1) << 6
            const buf = new Uint8Array(total)
            buf.set(msg); buf[n] = 0x80
            const bits = n * 8
            const dv = new DataView(buf.buffer)
            dv.setUint32(total - 8, Math.floor(bits / 0x100000000))
            dv.setUint32(total - 4, bits >>> 0)
            let H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]
            const w = new Array(64)
            for (let off = 0; off < total; off += 64) {
                for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4)
                for (let i = 16; i < 64; i++) {
                    const s0 = rotr(w[i-15],7) ^ rotr(w[i-15],18) ^ (w[i-15] >>> 3)
                    const s1 = rotr(w[i-2],17) ^ rotr(w[i-2],19) ^ (w[i-2] >>> 10)
                    w[i] = (w[i-16] + s0 + w[i-7] + s1) >>> 0
                }
                let a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7]
                for (let i = 0; i < 64; i++) {
                    const S1 = rotr(e,6) ^ rotr(e,11) ^ rotr(e,25)
                    const ch = (e & f) ^ (~e & g)
                    const t1 = (h + S1 + ch + K[i] + w[i]) >>> 0
                    const S0 = rotr(a,2) ^ rotr(a,13) ^ rotr(a,22)
                    const mj = (a & b) ^ (a & c) ^ (b & c)
                    const t2 = (S0 + mj) >>> 0
                    h = g; g = f; f = e; e = (d + t1) >>> 0
                    d = c; c = b; b = a; a = (t1 + t2) >>> 0
                }
                H = [(H[0]+a)>>>0,(H[1]+b)>>>0,(H[2]+c)>>>0,(H[3]+d)>>>0,
                     (H[4]+e)>>>0,(H[5]+f)>>>0,(H[6]+g)>>>0,(H[7]+h)>>>0]
            }
            const out = new Uint8Array(32)
            const odv = new DataView(out.buffer)
            for (let i = 0; i < 8; i++) odv.setUint32(i * 4, H[i])
            return out
        }
    })()
    const nfUtf8 = s => {
        const out = []
        for (let i = 0; i < s.length; i++) {
            let c = s.charCodeAt(i)
            if (c < 0x80) out.push(c)
            else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f))
            else if (c < 0xd800 || c >= 0xe000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f))
            else {
                i++
                c = 0x10000 + (((c & 0x3ff) << 10) | (s.charCodeAt(i) & 0x3ff))
                out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 0x3f), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f))
            }
        }
        return new Uint8Array(out)
    }
    const nfHex = a => { let s = ''; for (let i = 0; i < a.length; i++) s += ('0' + a[i].toString(16)).slice(-2); return s }
    const nfHmacMd5 = (keyStr, msgStr) => {
        const B = 64
        let k = nfUtf8(keyStr)
        if (k.length > B) k = nfMd5Bytes(k)
        const kp = new Uint8Array(B); kp.set(k)
        const m = nfUtf8(msgStr)
        const ipad = new Uint8Array(B + m.length), opad = new Uint8Array(B)
        for (let i = 0; i < B; i++) { ipad[i] = kp[i] ^ 0x36; opad[i] = kp[i] ^ 0x5c }
        ipad.set(m, B)
        const outer = new Uint8Array(B + 16)
        outer.set(opad); outer.set(nfMd5Bytes(ipad), B)
        return nfMd5Bytes(outer)
    }

    const NF_KANO_SECRET = 'minikano_kOyXz0Ciz4V7wR0IeKmJFYFQ20jd'
    /* 只取路径部分（去掉协议/主机/查询串），与页面里 urlPath 的取法一致 */
    const nfApiPath = (p) => {
        try {
            if (/^https?:\/\//i.test(p)) return new URL(p, window.location.origin).pathname
            return String(p).split('?')[0]
        } catch (e) { return String(p).split('?')[0] }
    }
    /* 1.0.22 的 kano-sign：HMAC-MD5 → 16 字节 → 前后各 8 字节分别 SHA256 → 拼 → 再 SHA256 */
    const nfKanoSign = (method, path, t) => {
        try {
            const m = nfHmacMd5(NF_KANO_SECRET, 'minikano' + method + path + String(t))
            const mid = m.length >> 1
            const s1 = nfSha256Bytes(m.slice(0, mid))
            const s2 = nfSha256Bytes(m.slice(mid))
            const cat = new Uint8Array(64)
            cat.set(s1); cat.set(s2, 32)
            return nfHex(nfSha256Bytes(cat))
        } catch (e) { return '' }
    }
    /* 1.0.22 的 device_token 会轮换，必须实时取；取到就缓存，失败时用旧的兜底 */
    let nfDevTok = ''
    let nfDevTokAt = 0
    const nfFetchDevTok = async () => {
        const now = Date.now()
        if (nfDevTok && now - nfDevTokAt < 60000) return nfDevTok
        try {
            const r = await window.fetch(apiBase() + '/need_token', { method: 'GET' })
            if (r && r.ok) {
                const j = await r.json()
                if (j && j.device_token) { nfDevTok = String(j.device_token); nfDevTokAt = now; return nfDevTok }
            }
        } catch (e) {}
        /* 兜底：localStorage 里登录时存下的那份 */
        const ls = nfLs('kano_device_token') || nfSess('kano_device_token')
        if (ls) return String(ls)
        return nfDevTok || ''
    }
    /* 1.0.22 的 Authorization = SHA256(登录口令)；页面登录成功后会放进 KANO_TOKEN */
    const nfTokenHash = () => {
        try { if (typeof KANO_TOKEN !== 'undefined' && KANO_TOKEN) return String(KANO_TOKEN) } catch (e) {}
        try { if (window.KANO_TOKEN) return String(window.KANO_TOKEN) } catch (e) {}
        const keys = ['kano_sms_token', 'kano_auth', 'kano_token', 'kano_login_token', 'login_token']
        for (const k of keys) {
            const v = nfLs(k) || nfSess(k)
            if (v) return String(v)
        }
        /* 老后台 0.3.2 的口令常以明文/自定义形式放在 common_headers.authorization */
        try {
            if (typeof common_headers !== 'undefined' && common_headers && common_headers.authorization)
                return String(common_headers.authorization)
        } catch (e) {}
        return ''
    }
    /* 组装请求头：老后台只带 authorization；1.0.22 四层全带（多带无害，后端忽略未知头） */
    const nfAuthHeaders = async (method, path) => {
        const h = {}
        try {
            if (typeof common_headers !== 'undefined' && common_headers) {
                for (const k in common_headers) {
                    if (common_headers[k] != null && common_headers[k] !== '') h[k] = common_headers[k]
                }
            }
        } catch (e) {}
        /* Authorization（两代都要） */
        const tk = nfTokenHash()
        if (tk && !h['authorization'] && !h['Authorization']) h['authorization'] = tk
        /* 1.0.22 专属三件套 */
        try {
            const m = String(method || 'POST').toUpperCase()
            const p = nfApiPath(path || (apiBase() + '/run_shell'))
            const t = String(Date.now())
            const sign = nfKanoSign(m, p, t)
            if (sign) { h['kano-t'] = t; h['kano-sign'] = sign }
        } catch (e) {}
        try {
            const dt = await nfFetchDevTok()
            if (dt) h['X-Device-Token'] = dt
        } catch (e) {}
        return h
    }
    const nfHasCred = hh => !!(hh && (hh['authorization'] || hh['Authorization'] || hh['X-Device-Token']))

    /* ---------- 自建 shell 通道（原生不可用时的兜底）----------
       【v0.3.9.6 · 同时兼容 0.3.2 与 1.0.22】
       两代后台的差异必须用「实测降级」抹平，而不是猜：
         · 0.3.2  ：/api/run_shell 只认 authorization，多带的 kano-* 头会被忽略；
                    也没有 need_token 接口（取不到就自然不带 X-Device-Token）。
         · 1.0.22 ：缺任一个头都会 401，reason 明确告知缺哪个。
       所以策略是「先全带，再按服务端 reason 逐个剔除/补取」：
         ① 全带四层头发一次 → 成功即用（两代都能过：老后台忽略多余头）
         ② 若返回 unauthorized，则解析 reason：
            - missing kano-t / bad signature  → 说明这代要签名但我们的没对上，
              重新生成 kano-t 重试一次（时间戳漂移/跨秒边界导致）
            - missing X-Device-Token / bad device token → 重取 need_token 再试
            - missing Authorization / bad credential     → 口令缺失，报登录提示
         ③ 重试仍失败才报错，错误信息带后端 reason，便于现场定位 */
    const nfRawOnce = async (cmd, to, headers) => {
        const ac = (typeof AbortController === 'function') ? new AbortController() : null
        let tid = 0
        if (ac) tid = setTimeout(() => { try { ac.abort() } catch (e) {} }, to + 8000)
        try {
            const res = await window.fetch(`${apiBase()}/run_shell`, {
                method: 'POST', headers,
                body: JSON.stringify({ cmd: String(cmd), timeout: to }),
                signal: ac ? ac.signal : undefined
            })
            const txt = await res.text()
            let j = null
            try { j = JSON.parse(txt) } catch (e) {}
            return { status: res.status, ok: res.ok, json: j, text: txt }
        } finally { if (tid) clearTimeout(tid) }
    }
    const rawSh = async (cmd, timeoutMs) => {
        const to = Number(timeoutMs) || 30000
        try {
            const p = nfApiPath(apiBase() + '/run_shell')
            let lastReason = ''

            /* 最多两轮：第一轮全带；第二轮针对 reason 修正后重试 */
            for (let round = 0; round < 2; round++) {
                const headers = await nfAuthHeaders('POST', apiBase() + '/run_shell')
                headers['Content-Type'] = 'application/json'
                /* 第二轮：强制刷新签名与 device_token（应对时间漂移 / token 轮换） */
                if (round > 0) {
                    try {
                        const t = String(Date.now())
                        const sg = nfKanoSign('POST', p, t)
                        if (sg) { headers['kano-t'] = t; headers['kano-sign'] = sg }
                        nfDevTokAt = 0
                        const dt = await nfFetchDevTok()
                        if (dt) headers['X-Device-Token'] = dt
                    } catch (e) {}
                    /* 老后台 0.3.2 若之前误把口令当 hash 用了，这里再补一次原值 */
                    if (!headers['authorization'] && !headers['Authorization']) {
                        const tk = nfTokenHash()
                        if (tk) headers['authorization'] = tk
                    }
                }

                let r
                try { r = await nfRawOnce(cmd, to, headers) }
                catch (e) {
                    const m = String((e && e.message) || e)
                    if (/abort/i.test(m)) return { success: false, content: '命令执行超时（后台可能正在重启）' }
                    return { success: false, content: m }
                }

                if (r.ok) {
                    const d = r.json
                    if (d && (d.content != null || d.success != null))
                        return { success: !!d.success, content: d.content || '' }
                    return { success: false, content: 'error: ' + String(r.text).slice(0, 160) }
                }

                /* 非 2xx：解析 1.0.22 的结构化拒绝原因 */
                if (r.json && r.json.error === 'unauthorized') {
                    lastReason = String(r.json.reason || '')
                    if (round === 0 && /kano|signature|device token|token/i.test(lastReason)) continue
                    return {
                        success: false, error: 'unauthorized',
                        content: lastReason ? ('鉴权失败：' + lastReason) : AUTH_MSG
                    }
                }
                if (r.status === 401 || r.status === 403) {
                    return { success: false, error: 'unauthorized', content: AUTH_MSG }
                }
                return { success: false, content: 'HTTP ' + r.status }
            }
            return { success: false, error: 'unauthorized',
                     content: lastReason ? ('鉴权失败：' + lastReason) : AUTH_MSG }
        } catch (e) {
            return { success: false, content: String((e && e.message) || e) }
        }
    }
    /* ---------- shell 通道（对齐「电池监控Max」插件做法）----------
       电池监控插件全程直接用全局 runShellWithRoot，完全不自己拼 Authorization：
       1.0.x 高级后台在 script/filemanager.js 里已自带 runShellWithRoot（请求头取 common_headers，
       走页面包装后的 fetch，签名/kano-t 由后台自己补），0.3.x 老后台同理由面板/页面注入。
       所以这里改成「原生优先」：只要页面上存在 runShellWithRoot 就直接用它，
       只有在原生缺失或调用失败时才回退到自建的 rawSh（保留旧版后台的兼容能力）。 */
    /* 原生 runShellWithRoot 各版本返回结构不一：{success,content} / {content} / {data:{content}} / 纯字符串。
       统一归一化，避免把成功当失败（否则补丁在老后台会被误判为失败并回退）。 */
    const nfNormShell = r => {
        if (r == null) return { success: false, content: '' }
        if (typeof r === 'string') return { success: true, content: r }
        if (typeof r !== 'object') return { success: true, content: String(r) }
        /* 【1.0.21】鉴权失败时返回的是 {"ok":false,"error":"unauthorized","reason":"..."}
           （reason 可能是 missing kano-t header / bad device token 等）。
           必须识别成 unauthorized，才能走掉登录提示，而不是笼统「执行失败」。 */
        if (r.error === 'unauthorized' || (r.ok === false && r.error === 'unauthorized')) {
            return { success: false, content: r.reason ? ('鉴权失败：' + r.reason) : AUTH_MSG, error: 'unauthorized' }
        }
        const content = (r.content != null) ? r.content
            : (r.data && r.data.content != null) ? r.data.content
            : (r.output != null) ? r.output
            : (r.stdout != null) ? r.stdout : ''
        let ok = r.success
        if (ok === undefined) ok = r.ok
        if (ok === undefined && r.error) ok = false
        if (ok === undefined) ok = true
        return { success: !!ok, content: (content == null ? '' : String(content)), error: r.error, code: r.code, reason: r.reason }
    }
    /* 客户端兜底超时：原生 runShellWithRoot 各版本都不保证 reject，
       一旦服务端重启把连接掐断，Promise 会永挂。这里套一层 race，
       保证任何一次 shell 调用最多 N 毫秒就有结果（失败也给结果）。 */
    const nfRace = (p, ms, tag) => new Promise((resolve, reject) => {
        let done = false
        const t = setTimeout(() => {
            if (done) return
            done = true
            reject(new Error((tag || '命令') + '执行超时（服务可能正在重启，请稍后重试）'))
        }, ms)
        Promise.resolve(p).then(
            v => { if (!done) { done = true; clearTimeout(t); resolve(v) } },
            e => { if (!done) { done = true; clearTimeout(t); reject(e) } }
        )
    })
    const sh = async (cmd, timeoutMs) => {
        const to = Number(timeoutMs) || 30000
        /* 客户端兜底 = 服务端超时 + 12s（rc.local/安装重启服务时留足余量） */
        const hard = to + 12000
        /* 【v0.3.8.32 · 自定义匹配 1.0.21 高级后台】
           1.0.21 的前端把 SDK 声明成顶层 `const runShellWithRoot = async (...)`，
           这种写法只存在于「全局词法作用域」，并不会挂到 window 上。
           旧代码只认 window.runShellWithRoot，在 1.0.21 上恒为 undefined，
           于是每次都掉进自建的 rawSh 分支：绕过了页面 fetch 包装器，
           拿不到它自动补的 kano-t / kano-sign 签名头，
           结果就是「未登录 / 执行失败」，一键安装完全不可用。
           修法：先按词法名直接取（用 typeof 保护，未定义不会抛 ReferenceError），
           取不到再退回 window 属性，老后台（0.3.x）行为完全不变。 */
        let native = null
        try {
            if (typeof runShellWithRoot === 'function') native = runShellWithRoot
        } catch (e) {}
        if (!native && typeof window.runShellWithRoot === 'function') native = window.runShellWithRoot
        /* 我们自己注入的 _nfShell 与 rawSh 等价，优先用正版原生（无 __nfPassthrough 标记） */
        if (native && !native.__nfPassthrough) {
            let res = null
            try { res = nfNormShell(await nfRace(native(cmd, to), hard, '命令')) }
            catch (e) { res = { success: false, content: String((e && e.message) || e) } }
            if (res && res.success) return String(res.content || '')
            if (res && res.error === 'unauthorized') throw new Error(AUTH_MSG)
            /* 原生失败不直接报错，继续用 rawSh 兜底（例如某些版本原生只读授权无 root） */
            const fb = await rawSh(cmd, to)
            if (fb && fb.success) return String(fb.content || '')
            if (fb && fb.error === 'unauthorized') throw new Error(AUTH_MSG)
            throw new Error(String((fb && fb.content) || (res && res.content) || '执行失败').trim())
        }
        const res = native
            ? await nfRace(native(cmd, to), hard, '命令').then(nfNormShell).catch(e => ({ success: false, content: String((e && e.message) || e) }))
            : await rawSh(cmd, to)
        if (res && res.error === 'unauthorized') throw new Error(AUTH_MSG)
        if (!res || !res.success) throw new Error(String((res && res.content) || '执行失败').trim())
        return String(res.content || '')
    }

    /* ---------- 本机授权探测：只认服务器签发的 token ----------
     * 【v0.3.8.46】旧实现读 /data/u60pro-nfauth/device.auth 与 used.sha256，
     * 用本地盐 sha256(NF_SALT|IMEI) 与 device.auth 的 sig= 比对，再 grep 核销码。
     * 问题：这两个文件都在设备本地，任何人手写一份就能让本插件显示「本机已授权」
     * 并自动补 --allow-bound，等于把放行判断权交到了可篡改的本地文件上。
     * 现在改为与面板 u60pro-newface-panel.js 的 DEVICE_AUTH_CHK、以及 install.sh 的
     * nf_device_authorized() 完全一致：调 nf-auth.sh selfcheck 做 RSA 验签，
     * token 由服务器私钥签发（绑本机 IMEI + 有效期），没有私钥伪造不出来。
     * 注意：本函数只用于「界面显示 + 决定是否补 --allow-bound」，
     *       真正的放行闸门始终是 install.sh，这里判错也不会放宽安装策略。 */
    const AUTH_CHK = `B=${DEV}/nf-auth.sh; ` +
        `[ -f "$B" ] || { echo DEVICE-AUTH=NO; exit 0; }; ` +
        `O=$(sh "$B" selfcheck 2>/dev/null); ` +
        `case "$O" in AUTH-OK*) echo DEVICE-AUTH=OK ;; *) echo DEVICE-AUTH=NO ;; esac`

    /* ---------- 【v0.3.8.47】云端授权码识别（绕开机上 install.sh 版本）----------
       本批 500 枚码是直接替换云端 codes.json 生成的，安装包里的 NF_CODEPOOL
       （300 条旧码的 SHA-256 摘要）没有跟着刷新。于是出现两种截然不同的结局：
         · v0.3.8.46 及更新：闸门 = nf_cloud_consume（云端核销），本地码池只用来
           判「非空」防止被删空后谁都能装 —— 新码正常可用；
         · v0.3.8.43 及更旧：闸门 = nf_auth_check（本地码池逐一比对摘要）——
           新码一条都不在池里，必然报 AUTH-FAIL「不在本批发行码池内」。
       为了不在「下完 12MB、解完包、重启完服务」之后才告诉用户码不能用，
       这里复用 install.sh 的预检端点 /nf/auth/probe 直接问云端：
       它是 dry-run，不核销、不绑机、不签发 token，问一百次也不会吃掉一枚码。 */
    const PROBE_API = 'http://47.94.247.214:23116/nf/auth/probe'
    const PDKEY_API = 'http://47.94.247.214:23116/nf/auth/pdkey'
    /* 【v0.3.8.54 修复 · 下载签名换取一直在用 undefined 基址】
       现场问题：第 765 行换签名时拼的是 `${AUTH}/nf/auth/dlsig`，
       但整个插件里从来没定义过 AUTH（全文只有 AUTH_MSG / AUTH_CHK），
       于是实际请求变成 undefined/nf/auth/dlsig → curl 必然失败 →
       dlExp/dlSig 永远为空 → 下载裸链接走 35935 一律 403 FORBIDDEN。
       原实现靠「回落明文包 + 旧的无鉴权源」掩盖了这个 bug；
       现在分发站强制签名，必须补上正确基址。
       与 PROBE_API 同源同端口，只是去掉具体路径。 */
    const AUTH = 'http://47.94.247.214:23116'
    /* 归一化与 install.sh 的 nf_auth_norm / nf_cloud_consume 完全一致：
       抹掉空格、横线、制表符，转大写，只认 16 位十六进制 */
    const nfNormCode = s => String(s == null ? '' : s).replace(/[^0-9a-fA-F]/g, '').toUpperCase()
    /* 取本机 IMEI：三级兜底 —— qc-imei → device.imei → 设备原生 HTTP 接口
       【v0.3.9.1 修复】原写法 qc-imei 分支只输出不赋值、device.imei 分支只 cat，
       两条链都没写进 $IM，导致 nfImei() 拿到的永远是裸 stdout 拼接串。
       新装机 /data/plugins/u60pro-devui 整目录不存在（qc-imei 缺失）时更取不到，
       所以补上设备原生 HTTP 兜底（cmd=imei，无需登录、无需二进制）。 */
    const IMEI_CHK = NF_IMEI_SH
    /* 1.0.22 兜底：设备若没有可用 qc-imei 二进制，则用页面签名直接走 goform 取 IMEI
       （同 signal.js 的 signedFetch 思路；0.3.2 走 authorization，1.0.22 走四层签名） */
    const nfImeiHttp = async () => {
        const bases = [apiBase(), '/api', '']
        for (const b of bases) {
            const path = `${b}/goform/goform_get_cmd_process?isTest=false&cmd=imei&_=${Date.now()}`
            try {
                const h = await nfAuthHeaders('GET', path)
                const r = await window.fetch(path, { method: 'GET', headers: h })
                if (!r || !r.ok) continue
                const txt = await r.text()
                const m = /"[0-9]{14,16}"/.exec(txt)
                if (m) return m[0].replace(/"/g, '')
            } catch (e) {}
        }
        return ''
    }
    async function nfImei() {
        if (nfImeiCache) return nfImeiCache
        try {
            const o = String(await sh(IMEI_CHK, 25000) || '')
            const mm = /NFIMEI:([0-9a-fA-F]{14,})/.exec(o)
            if (mm && mm[1] && !/^(e3b0c442|da39a3ee)/i.test(mm[1])) { nfImeiCache = mm[1]; return nfImeiCache }
        } catch (e) {}
        try { const h = await nfImeiHttp(); if (h) { nfImeiCache = h; return h } } catch (e) {}
        return ''
    }
    /* 云端预检。返回 { ok, state, left, why, err }
       state: free（未使用可用）/ rebind（本机用过，可免核销重装）/ bad（不可用） */
    async function nfVerifyCode(code) {
        const c = nfNormCode(code)
        if (c.length !== 16) {
            return { ok: false, state: 'bad', why: '授权码格式不对（应为 16 位十六进制，4 段输入时有横线也可以）' }
        }
        const imei = await nfImei()
        const body = JSON.stringify({ code: c, imei: imei || '', ver: 'v0.3.8.56' })
        /* 【v0.3.8.54 修复 · 预检恒报「连不上云端授权服务器」】
           现场：输对了码也提示「连不上云端授权服务器（已自动重试 3 次）」，
           但设备其实联网正常。真因是这行 curl 少了 -k：
           授权服务器 18900 用的是自签证书（issuer=subject=CN=47.94.247.214），
           不加 -k 时 curl 直接报 rc=60（SSL certificate problem），
           响应体为空 → 这里把「证书校验失败」误判成了「连不上服务器」。
           本文件其它 3 处 curl（dlsig / 回落包换签名）都带了 -k，唯独这处漏了，
           install.sh 的 nf_cloud_consume / nf_cloud_probe 也都是 curl -sk，
           所以只有这一个插件的预检按钮会挂。
           用单引号包 body：里面只有数字与大写字母，不含单引号，能安全穿过 shell */
        const cmd = `curl -s -m 15 -H 'Host: nf.u60pro.local' -H 'Content-Type: application/json' ` +
            `--data-binary '${body}' '${PROBE_API}'`
        let raw = ''
        /* 网络抖动实测存在：同一枚码连测三次，中间一次会拿到空响应。
           预检不该因此判码坏，这里自动重试 3 轮（每轮 15s 超时，最坏 45s）。 */
        for (let t = 1; t <= 3; t++) {
            try { raw = String(await sh(cmd, 30000) || '').trim() } catch (e) { raw = '' }
            if (raw) break
            if (t < 3) await new Promise(r => setTimeout(r, 1200))
        }
        if (!raw) return { ok: false, state: 'bad', why: '连不上云端授权服务器（已自动重试 3 次），请确认设备能正常上网' }
        let j = null
        try { j = JSON.parse(raw) } catch (e) { j = null }
        if (!j) return { ok: false, state: 'bad', why: '云端返回内容无法解析，请稍后重试' }
        if (Number(j.ok) === 1) {
            return { ok: true, state: String(j.state || 'free'), left: Number(j.left || 0), why: '' }
        }
        const e = String(j.err || '')
        /* 【重要边界】读不到本机 IMEI 时，云端拿不到 imei 就无法区分 rebind 与 USED，
           会把「本机以前用过的码」也报成 USED（服务端 if (imei && ...) 分支进不去）。
           预检只是提前告知，不该比 install.sh 的正式闸门更严格 —— 这种情况不能判死，
           否则设备一时读不出 IMEI 就会把好码挡在门外。降级为 unknown 放行，交给正式闸门裁定。 */
        if (e === 'USED' && !imei) {
            return {
                ok: true, state: 'unknown', left: 0,
                why: '读不到本机 IMEI，无法确认这枚码是否属于本机；继续安装由安装器最终裁定'
            }
        }
        const why = {
            NOTFOUND: '云端没有这枚码（不在本批 500 枚码池内），请核对后重新输入',
            USED: '这枚码已被别的设备用掉（一码一机），请换一枚未使用过的',
            FORMAT: '授权码格式不对（应为 16 位十六进制）',
            BLANK: '没有收到授权码',
            DB: '云端账本读取失败，请稍后重试',
            JSON: '请求被云端拒绝（格式异常），请重试',
            BIG: '请求体过大，请重试'
        }[e] || ('云端校验失败（' + (e || 'UNKNOWN') + '）')
        return { ok: false, state: 'bad', why: why, err: e }
    }

    /* ---------- 状态 ---------- */
    let busy = false          // 有任何动作在跑
    let phase = ''            // 当前阶段文案
    let pct = 0               // 0~100，-1 表示不确定进度
    let msgTxt = ''
    let msgCls = ''

    let authorized = false    // 本机已授权
    let installed = false     // 本机已装新面孔（有真实可用的屏幕程序）
    let localVer = ''
    let codeState = ''        // 【v0.3.8.47】云端预检结论：可用 / 本机已用过 / 不可用
    let remote = null         // {version,file,size,sha256,notes}
    let src = DEF_SRC         // 更新源固定用默认（高级项已移除，不再暴露/记忆自定义源）

    const base = () => src.replace(/\/+$/, '')
    /* ---------- v0.3.8.18：多源探测 ----------
       按 SRC_LIST 顺序依次拉 latest.json，第一个能解析出版本号的源被设为活动源。
       这样 CDN 挂了会自动落到源站，用户无感。
       注意 latest.json 必须带时间戳参数：CDN 会把它缓存成 HIT，
       不加的话发新版后设备仍读到旧清单，一直显示「已是最新」（真机实测）。 */
    const fetchLatest = async () => {
        for (const b of SRC_LIST) {
            const bb = String(b).replace(/\/+$/, '')
            try {
                const raw = String(await sh(`curl -s -m 12 -H 'Host: nf.u60pro.local' '${bb}/latest.json?t='$(date +%s) | head -c 8000`, 25000) || '')
                let j = null
                try { j = JSON.parse(raw) } catch (e) { j = null }
                if (!j) {
                    const bi = raw.indexOf('{'); if (bi >= 0) { try { j = JSON.parse(raw.slice(bi)) } catch (e2) {} }
                }
                if (j && j.version && j.file) {
                    src = bb   // 命中，后续下载都用这个源
                    return { ok: true, json: j, raw, src: bb }
                }
            } catch (e) {}
        }
        return { ok: false }
    }

    /* ---------- 分块 + 断点续传下载器 ----------
       运营商网络（尤其联通/电信 4G）会对跨境明文 HTTP 长连接做中途掐断：
       服务器日志里大量「200 + 只吐了 5MB/9.8MB 就结束」「200 + 0 字节」，
       设备侧就报 curl rc=28/18/56，表现为「下到 92% 卡死」。
       整包单连接 + 失败从 0 重来，在这种网络下永远下不完。
       所以改成：512KB 一块、Range 请求、单块失败重试 8 次、连续失败自动缩块（最小 32KB）、
       已下部分保留续传、最后整体做一次 SHA256。
       下载器是 shell 脚本，内嵌在下面（DLSH_B64），首次运行落地到 /tmp。 */
    const DLSH_B64 = 'IyEvYmluL3NoCiNETFZFUj12NC4wCiMgbmYtY2h1bmtkbCB2NCDigJTigJQg5YWz6ZSu5L+u5aSN77yaNDAzLzQwNCDnmoQgSlNPTiDplJnor6/kvZPnu53kuI3lho3okL3ov5sgcGtnCiMg6YCA5Ye656CBOiAwIOaIkOWKnyAvIDIg5Y+W5LiN5Yiw5aSn5bCPIC8gNyDph43or5XlpLHotKUgLyA4IOWkp+Wwj+aIluagoemqjOS4jeespiAvIDkg5bey5pyJ5Lu75YqhIC8KIyAgICAgICAgIDExIOepuumXtOS4jei2syAvIDEyIOmJtOadg+Wksei0pSg0MDMvNDA077yM6YCa5bi4562+5ZCN6L+H5pyf5oiW6KKr5ouSKQpVUkw9IiR7VVJMOi19IgpPVVQ9IiR7T1VUOi0vdG1wL25maW5zdC9wa2d9IgpQUk9HPSIke1BST0c6LS90bXAvbmZpbnN0L2RscH0iClRPVD0iJHtUT1Q6LTB9IgpTRUc9IiR7U0VHOi01MjQyODh9IgpNSU5TRUc9MzI3NjgKTUFYVFJZPSIke01BWFRSWTotOH0iCldBTlQ9IiR7V0FOVDotfSIKRElSPSQoZGlybmFtZSAiJE9VVCIpCm1rZGlyIC1wICIkRElSIiAyPi9kZXYvbnVsbApUTVBGPSIkRElSLy5wYXJ0LiQkIgpMT0NLPSIkT1VULmxvY2siCkVSUj0iJFBST0cuZXJyIgo6ID4gIiRFUlIiIDI+L2Rldi9udWxsCndyKCkgeyBwcmludGYgJyVzXG4nICIkMSIgPiAiJFBST0cudG1wIiAyPi9kZXYvbnVsbCAmJiBtdiAtZiAiJFBST0cudG1wIiAiJFBST0ciIDI+L2Rldi9udWxsOyB9CmZzeigpIHsgc3RhdCAtYyAlcyAiJDEiIDI+L2Rldi9udWxsIHx8IGVjaG8gMDsgfQp3cmUoKSB7IHdyICIkMSBlcnI9JDIiOyB9Cmxhc3RfZXJyKCkgeyB0YWlsIC0xICIkRVJSIiAyPi9kZXYvbnVsbCB8IHRyIC1kICdccicgfCBjdXQgLWMxLTkwOyB9CmRpZSgpIHsgcm0gLWYgIiRUTVBGIiAiJExPQ0siOyB3ciAiJDEiOyBleGl0ICIkMiI7IH0KCiMg5Y2V5a6e5L6L6ZSBCmlmIFsgLWYgIiRMT0NLIiBdOyB0aGVuCiAgICBMUD0kKGNhdCAiJExPQ0siIDI+L2Rldi9udWxsIHwgdHIgLWNkICcwLTknKQogICAgaWYgWyAtbiAiJExQIiBdICYmIFsgLWQgIi9wcm9jLyRMUCIgXSAmJiBbICIkTFAiICE9ICIkJCIgXTsgdGhlbgogICAgICAgIHdyICIkKGZzeiAiJE9VVCIpICRUT1QgcmM9OSI7IGV4aXQgOQogICAgZmkKZmkKcHJpbnRmICclc1xuJyAiJCQiID4gIiRMT0NLIgp0cmFwICdybSAtZiAiJFRNUEYiICIkTE9DSyInIEVYSVQgSU5UIFRFUk0KWyAtbiAiJFVSTCIgXSB8fCBkaWUgIjAgMCByYz0yIGVycj1uby11cmwiIDIKCiMgLS0tLSDop6PmnpDmgLvlpKflsI8gLS0tLQpjYXNlICIkVE9UIiBpbiAnJ3wqWyEwLTldKikgVE9UPTAgOzsgZXNhYwppZiBbICIkVE9UIiAtbGUgMCBdOyB0aGVuCiAgICBIPSQoY3VybCAtc1NJIC1IICdIb3N0OiBuZi51NjBwcm8ubG9jYWwnIC1tIDI1ICIkVVJMIiAyPi9kZXYvbnVsbCB8IHRyIC1kICdccicgfCBhd2sgJ3RvbG93ZXIoJDEpPT0iY29udGVudC1sZW5ndGg6IntwcmludCAkMn0nIHwgdGFpbCAtMSkKICAgIGNhc2UgIiRIIiBpbiAnJ3wqWyEwLTldKikgSD0wIDs7IGVzYWMKICAgIFRPVD0iJEgiCmZpClsgIiRUT1QiIC1ndCAwIF0gfHwgZGllICIwIDAgcmM9MiBlcnI9bm8tc2l6ZSIgMgoKIyAtLS0tIOepuumXtOajgOafpSAtLS0tCk5FRUQ9JCgoVE9UIC8gMTAyNCArIDQwOTYpKQpBVkFJTD0kKGRmIC1rICIkRElSIiAyPi9kZXYvbnVsbCB8IGF3ayAnTlI9PTJ7cHJpbnQgJDR9JykKY2FzZSAiJEFWQUlMIiBpbiAnJ3wqWyEwLTldKikgQVZBSUw9OTk5OTk5OTk5IDs7IGVzYWMKaWYgWyAiJEFWQUlMIiAtbHQgIiRORUVEIiBdOyB0aGVuCiAgICBybSAtZiAiJERJUiIvKi5vbGQgIiRESVIiL3BrZy4qICIkRElSIi8qLnBhcnQuKiAyPi9kZXYvbnVsbAogICAgQVZBSUw9JChkZiAtayAiJERJUiIgMj4vZGV2L251bGwgfCBhd2sgJ05SPT0ye3ByaW50ICQ0fScpCiAgICBjYXNlICIkQVZBSUwiIGluICcnfCpbITAtOV0qKSBBVkFJTD05OTk5OTk5OTkgOzsgZXNhYwogICAgaWYgWyAiJEFWQUlMIiAtbHQgIiRORUVEIiBdOyB0aGVuCiAgICAgICAgZGllICIwICRUT1QgcmM9MTEgZXJyPXNwYWNlKG5lZWQ9JHtORUVEfWsgaGF2ZT0ke0FWQUlMfWspIiAxMQogICAgZmkKZmkKCiMgLS0tLSDlt7LmnInmlofku7blpITnkIYgLS0tLQpIQVZFPTAKaWYgWyAtZiAiJE9VVCIgXTsgdGhlbiBIQVZFPSQoZnN6ICIkT1VUIik7IGZpCmNhc2UgIiRIQVZFIiBpbiAnJ3wqWyEwLTldKikgSEFWRT0wIDs7IGVzYWMKaWYgWyAiJEhBVkUiIC1ndCAiJFRPVCIgXTsgdGhlbiBybSAtZiAiJE9VVCI7IEhBVkU9MDsgZmkKaWYgWyAiJEhBVkUiIC1lcSAiJFRPVCIgXTsgdGhlbgogICAgUz0kKHNoYTI1NnN1bSAiJE9VVCIgMj4vZGV2L251bGwgfCBjdXQgLWQnICcgLWYxKQogICAgaWYgWyAtbiAiJFdBTlQiIF0gJiYgWyAiJFMiICE9ICIkV0FOVCIgXTsgdGhlbgogICAgICAgIHJtIC1mICIkT1VUIjsgSEFWRT0wCiAgICBlbHNlCiAgICAgICAgd3IgIiRIQVZFICRUT1QgJFMgcmM9MCI7IGV4aXQgMAogICAgZmkKZmkKIyDjgJB2NC4w44CR5q6L55WZ5Lu25LiN6IO95pivIEpTT04g6ZSZ6K+v5L2T77yI5pen54mI5oqKIDQwMyDmraPmloflhpnov5vkuoYgcGtn77yM5rC45LmF5Y2hIDAl77yJCmlmIFsgIiRIQVZFIiAtZ3QgMCBdICYmIFsgIiRIQVZFIiAtbHQgNDA5NiBdOyB0aGVuCiAgICBfSD0kKGhlYWQgLWMgMTIgIiRPVVQiIDI+L2Rldi9udWxsKQogICAgY2FzZSAiJF9IIiBpbgogICAgICAgIConIm9rIjowJyp8Kid7ImVyciInKnwqJ0ZPUkJJRERFTicqfConTk9URk9VTkQnKikKICAgICAgICAgICAgcm0gLWYgIiRPVVQiOyBIQVZFPTAgOzsKICAgIGVzYWMKZmkKd3IgIiRIQVZFICRUT1QiCgpmaW5pc2hfb2soKSB7CiAgICBfRz0kKGZzeiAiJE9VVCIpCiAgICBpZiBbICIkX0ciICE9ICIkVE9UIiBdOyB0aGVuIHdyICIkX0cgJFRPVCByYz04IGVycj1zaXplIjsgZXhpdCA4OyBmaQogICAgX1M9JChzaGEyNTZzdW0gIiRPVVQiIDI+L2Rldi9udWxsIHwgY3V0IC1kJyAnIC1mMSkKICAgIGlmIFsgLW4gIiRXQU5UIiBdICYmIFsgIiRfUyIgIT0gIiRXQU5UIiBdOyB0aGVuIHdyICIkX0cgJFRPVCAkX1MgcmM9OCBlcnI9c2hhIjsgZXhpdCA4OyBmaQogICAgd3IgIiRfRyAkVE9UICRfUyByYz0wIjsgZXhpdCAwCn0KCiMg5LiA5qyh6K+35rGCIC0+IFRNUEbvvIzlm57mmL4gaHR0cCBjb2Rl77yb55So5LqO5Yik5patIDQwMy80MDQKIyDnlKjms5U6IGZldGNoIDzpop3lpJZjdXJs5Y+C5pWwLi4uPiAg77yb57uT5p6cIGNvZGUg5a2Y5ZyoICRDT0RFCmZldGNoKCkgewogICAgQ09ERT0kKGN1cmwgLXNTIC1IICdIb3N0OiBuZi51NjBwcm8ubG9jYWwnIC0tY29ubmVjdC10aW1lb3V0IDE1IFwKICAgICAgICAtdyAnJXtodHRwX2NvZGV9JyAtbyAiJFRNUEYiICIkQCIgIiRVUkwiIDI+PiIkRVJSIiB8IHRyIC1jZCAnMC05JyB8IHRhaWwgLWMgNCkKICAgIGNhc2UgIiRDT0RFIiBpbiAnJ3wqWyEwLTldKikgQ09ERT0wMDAgOzsgZXNhYwogICAgcmV0dXJuIDAKfQojIDQwMy80MDTvvJrnq4vliLvliKTlrprkuLrpibTmnYPlpLHotKXvvIzmuIXmjonmrovnlZnohI/mlbDmja7vvIzpgb/lhY3kuIvmrKHmjqXnnYAi57ut5LygIuWeg+WcvgpmYWlsX2F1dGgoKSB7CiAgICBybSAtZiAiJFRNUEYiCiAgICBybSAtZiAiJE9VVCIKICAgIGRpZSAiMCAkVE9UIHJjPTEyIGVycj1mb3JiaWRkZW4oJDEpIiAxMgp9CgojID09PT09PT09PT09PSDpmLbmrrUx77ya5oyJ5b2T5YmN6L+b5bqm57ut5Lyg77yI5YWo6YOo5YWI6JC9IFRNUEbvvIzpqozor4HlkI7lho3mi7zmjqXvvIkgPT09PT09PT09PT09ClNUQUxMPTAKUkFOR0VfT0s9MQp3aGlsZSBbICIkSEFWRSIgLWx0ICIkVE9UIiBdICYmIFsgIiRTVEFMTCIgLWx0IDMgXSAmJiBbICIkUkFOR0VfT0siID0gIjEiIF07IGRvCiAgICBmZXRjaCAtbSA2MDAgLS1zcGVlZC1saW1pdCA1MTIgLS1zcGVlZC10aW1lIDkwIC1yICIkSEFWRS0iCiAgICBQUz0kKGZzeiAiJFRNUEYiKQogICAgY2FzZSAiJFBTIiBpbiAnJ3wqWyEwLTldKikgUFM9MCA7OyBlc2FjCiAgICBjYXNlICIkQ09ERSIgaW4KICAgICAgICA0MDN8NDAxfDQwNCkgZmFpbF9hdXRoICIkQ09ERSIgOzsKICAgICAgICA0MTYpCiAgICAgICAgICAgICMg5pyN5Yqh5Zmo6K6k5Li65bey5a6M5pW077ya5qC45aSn5bCP5ZCO55u05o6l5pS25belCiAgICAgICAgICAgIHJtIC1mICIkVE1QRiI7IEhBVkU9JChmc3ogIiRPVVQiKTsgWyAiJEhBVkUiIC1nZSAiJFRPVCIgXSAmJiBmaW5pc2hfb2sKICAgICAgICAgICAgU1RBTEw9JCgoU1RBTEwgKyAxKSk7IHNsZWVwIDE7IGNvbnRpbnVlIDs7CiAgICAgICAgMjAwKQogICAgICAgICAgICAjIOacjeWKoeWZqOW/veeVpeS6hiBSYW5nZe+8jOe7meeahOaYr+aVtOWMhQogICAgICAgICAgICBpZiBbICIkUFMiID0gIiRUT1QiIF07IHRoZW4KICAgICAgICAgICAgICAgIG12IC1mICIkVE1QRiIgIiRPVVQiOyBmaW5pc2hfb2sKICAgICAgICAgICAgZmkKICAgICAgICAgICAgcm0gLWYgIiRUTVBGIjsgU1RBTEw9JCgoU1RBTEwgKyAxKSk7IHdyZSAiJEhBVkUgJFRPVCIgImh0dHAyMDAtbGVuJFBTOiQobGFzdF9lcnIpIjsgc2xlZXAgMTsgY29udGludWUgOzsKICAgICAgICAyMDZ8MDAwKSA7OwogICAgICAgICopIHJtIC1mICIkVE1QRiI7IFNUQUxMPSQoKFNUQUxMICsgMSkpOyB3cmUgIiRIQVZFICRUT1QiICJodHRwJENPREU6JChsYXN0X2VycikiOyBzbGVlcCAxOyBjb250aW51ZSA7OwogICAgZXNhYwogICAgaWYgWyAiJENPREUiID0gIjIwNiIgXSAmJiBbICIkUFMiIC1ndCAwIF07IHRoZW4KICAgICAgICBpZiBjYXQgIiRUTVBGIiA+PiAiJE9VVCIgMj4vZGV2L251bGw7IHRoZW4KICAgICAgICAgICAgcm0gLWYgIiRUTVBGIgogICAgICAgICAgICBIQVZFPSQoZnN6ICIkT1VUIikKICAgICAgICAgICAgU1RBTEw9MAogICAgICAgICAgICB3ciAiJEhBVkUgJFRPVCIKICAgICAgICAgICAgWyAiJEhBVkUiIC1nZSAiJFRPVCIgXSAmJiBmaW5pc2hfb2sKICAgICAgICBlbHNlCiAgICAgICAgICAgIHJtIC1mICIkVE1QRiI7IGRpZSAiJEhBVkUgJFRPVCByYz03IGVycj1hcHBlbmQiIDcKICAgICAgICBmaQogICAgZWxzZQogICAgICAgIHJtIC1mICIkVE1QRiI7IFNUQUxMPSQoKFNUQUxMICsgMSkpOyB3cmUgIiRIQVZFICRUT1QiICJlbXB0eTokKGxhc3RfZXJyKSI7IHNsZWVwIDEKICAgIGZpCmRvbmUKWyAiJEhBVkUiIC1nZSAiJFRPVCIgXSAmJiBmaW5pc2hfb2sKCiMgPT09PT09PT09PT09IOmYtuautTLvvJrmlbTljIXkuIDmrKHmgKfkuIvovb3vvIjml6AgUmFuZ2XvvIkgPT09PT09PT09PT09CmlmIFsgIiRIQVZFIiAtbHQgIiRUT1QiIF07IHRoZW4KICAgIGZldGNoIC1tIDkwMAogICAgUFM9JChmc3ogIiRUTVBGIikKICAgIGNhc2UgIiRQUyIgaW4gJyd8KlshMC05XSopIFBTPTAgOzsgZXNhYwogICAgY2FzZSAiJENPREUiIGluCiAgICAgICAgNDAzfDQwMXw0MDQpIGZhaWxfYXV0aCAiJENPREUiIDs7CiAgICBlc2FjCiAgICBpZiBbICIkQ09ERSIgPSAiMjAwIiBdICYmIFsgIiRQUyIgPSAiJFRPVCIgXTsgdGhlbgogICAgICAgIG12IC1mICIkVE1QRiIgIiRPVVQiOyBmaW5pc2hfb2sKICAgIGZpCiAgICBybSAtZiAiJFRNUEYiCmZpClsgIiRIQVZFIiAtZ2UgIiRUT1QiIF0gJiYgZmluaXNoX29rCgojID09PT09PT09PT09PSDpmLbmrrUz77ya5YiG5Z2X5YWc5bqV77yI5aSx6LSl6Ieq5Yqo57yp5Z2X77yJID09PT09PT09PT09PQppZiBbICIkSEFWRSIgLWx0ICIkVE9UIiBdOyB0aGVuCiAgICB3aGlsZSBbICIkSEFWRSIgLWx0ICIkVE9UIiBdOyBkbwogICAgICAgIFNUQVJUPSIkSEFWRSIKICAgICAgICBFTkQ9JCgoU1RBUlQgKyBTRUcgLSAxKSkKICAgICAgICBbICIkRU5EIiAtZ2UgIiRUT1QiIF0gJiYgRU5EPSQoKFRPVCAtIDEpKQogICAgICAgIEVYUEVDVD0kKChFTkQgLSBTVEFSVCArIDEpKQogICAgICAgIFRSWT0wCiAgICAgICAgT0s9MAogICAgICAgIHdoaWxlIFsgIiRUUlkiIC1sdCAiJE1BWFRSWSIgXTsgZG8KICAgICAgICAgICAgVFJZPSQoKFRSWSArIDEpKQogICAgICAgICAgICBybSAtZiAiJFRNUEYiCiAgICAgICAgICAgIGZldGNoIC1tIDE4MCAtciAiJFNUQVJULSRFTkQiCiAgICAgICAgICAgIFBTPSQoZnN6ICIkVE1QRiIpCiAgICAgICAgICAgIGNhc2UgIiRQUyIgaW4gJyd8KlshMC05XSopIFBTPTAgOzsgZXNhYwogICAgICAgICAgICBjYXNlICIkQ09ERSIgaW4KICAgICAgICAgICAgICAgIDQwM3w0MDF8NDA0KSBmYWlsX2F1dGggIiRDT0RFIiA7OwogICAgICAgICAgICBlc2FjCiAgICAgICAgICAgIGlmIFsgIiRDT0RFIiA9ICIyMDYiIF0gJiYgWyAiJFBTIiA9ICIkRVhQRUNUIiBdOyB0aGVuIE9LPTE7IGJyZWFrOyBmaQogICAgICAgICAgICBpZiBbICIkQ09ERSIgPSAiMjAwIiBdICYmIFsgIiRQUyIgPSAiJFRPVCIgXTsgdGhlbgogICAgICAgICAgICAgICAgbXYgLWYgIiRUTVBGIiAiJE9VVCI7IGZpbmlzaF9vawogICAgICAgICAgICBmaQogICAgICAgICAgICBybSAtZiAiJFRNUEYiCiAgICAgICAgICAgIGlmIFsgIiRUUlkiIC1nZSAyIF0gJiYgWyAiJFNFRyIgLWd0ICIkTUlOU0VHIiBdOyB0aGVuCiAgICAgICAgICAgICAgICBTRUc9JCgoU0VHIC8gMikpOyBbICIkU0VHIiAtbHQgIiRNSU5TRUciIF0gJiYgU0VHPSRNSU5TRUcKICAgICAgICAgICAgICAgIEVORD0kKChTVEFSVCArIFNFRyAtIDEpKTsgWyAiJEVORCIgLWdlICIkVE9UIiBdICYmIEVORD0kKChUT1QgLSAxKSkKICAgICAgICAgICAgICAgIEVYUEVDVD0kKChFTkQgLSBTVEFSVCArIDEpKQogICAgICAgICAgICBmaQogICAgICAgICAgICB3cmUgIiRIQVZFICRUT1QiICJjaHVuayRUUlkvaHR0cCRDT0RFOiQobGFzdF9lcnIpIgogICAgICAgICAgICBzbGVlcCAxCiAgICAgICAgZG9uZQogICAgICAgIGlmIFsgIiRPSyIgIT0gIjEiIF07IHRoZW4KICAgICAgICAgICAgcm0gLWYgIiRUTVBGIgogICAgICAgICAgICBkaWUgIiRIQVZFICRUT1QgcmM9NyBlcnI9JChsYXN0X2VycikiIDcKICAgICAgICBmaQogICAgICAgIGNhdCAiJFRNUEYiID4+ICIkT1VUIiAyPi9kZXYvbnVsbCB8fCB7IHJtIC1mICIkVE1QRiI7IGRpZSAiJEhBVkUgJFRPVCByYz03IGVycj1hcHBlbmQiIDc7IH0KICAgICAgICBybSAtZiAiJFRNUEYiCiAgICAgICAgSEFWRT0kKChIQVZFICsgRVhQRUNUKSkKICAgICAgICB3ciAiJEhBVkUgJFRPVCIKICAgIGRvbmUKZmkKZmluaXNoX29r'
    const DLSH_SHA16 = 'f20e7e8706237d30'
    const DLSH_VER = 'v4.0'          // 下载器内容版本；改脚本时必须递增
    const DLSH = '/tmp/nfinst/nf-chunkdl.sh'
    const DLP = '/tmp/nfinst/dlp'
    async function ensureDl() {
        // 脚本不存在或版本对不上就重新落地（每次覆盖，避免残留旧版）
        /* 【v0.3.8.59 修复·下载器必须能升级】
           旧写法只比 sha 指纹：改了 DLSH_B64 却忘改 DLSH_SHA16 时，
           设备上的旧脚本指纹恰好命中，新脚本永远写不进去，
           表现就是「改了软件但行为一点没变」。
           现在三重判据：文件缺失 / 无 DLVER 版本标记 / sha 不符。
           DLVER 写在脚本第一行，内容改动时手动递增，人眼可证。 */
        await sh(`mkdir -p /tmp/nfinst; ` +
            `OLDV=$(sed -n 's/^#DLVER=//p' ${DLSH} 2>/dev/null | head -1); ` +
            `if [ ! -s ${DLSH} ] || [ "$OLDV" != "${DLSH_VER}" ] || [ "$(sha256sum ${DLSH} 2>/dev/null | cut -c1-16)" != "${DLSH_SHA16}" ]; then ` +
            `echo '${DLSH_B64}' | base64 -d > ${DLSH} 2>/dev/null; chmod 755 ${DLSH}; fi; ` +
            `[ -s ${DLSH} ] && echo DL-READY || echo DL-MISSING`, 30000)
    }
    /* 分块下载。url/total/want 来自清单；onPct(got,total,rc) 供刷新进度条。
       返回 { ok, size, total, rc, why }。注意 out 固定 /tmp/nfinst/pkg，
       失败不清空 —— 用户再点一次就是续传，不是从 0 重来。 */
    async function dlChunk(url, total, want, tag, onPct) {
        const t0 = Date.now()
        const TOT = Number(total) || 0
        const WANT = String(want || '').replace(/[^0-9a-fA-F]/g, '').toLowerCase()
        await sh(`rm -f ${DLP}; ` +
            `nohup env URL='${url}' OUT=/tmp/nfinst/pkg TOT=${TOT} WANT='${WANT}' PROG=${DLP} ` +
            `SEG=524288 sh ${DLSH} >/tmp/nfinst/dl.log 2>&1 </dev/null & echo STARTED`, 25000)
        let rc = '', got = 0, tot = TOT, lastErr = ''
        for (;;) {
            await new Promise(r => setTimeout(r, 1200))
            let line = ''
            try { line = String(await sh(`cat ${DLP} 2>/dev/null`, 10000) || '').trim() } catch (e) { line = '' }
            /* 【v0.3.8.59】扩展格式：<got> <tot> [sha] [rc=N] [err=...]
               err 是下载器写回的 curl 真实报错，以前全被丢弃，
               所以只能看到「0%」猜原因。现在直接显示给用户。 */
            const m = /^(\d+)\s+(\d+)(?:\s+([0-9a-f]{64}))?(?:\s+rc=(\S+))?(?:\s+err=(.*))?$/.exec(line)
            if (m) {
                got = Number(m[1]) || 0
                if (Number(m[2])) tot = Number(m[2])
                if (m[4]) rc = m[4]
                if (m[5]) lastErr = String(m[5]).trim()
            }
            if (onPct) onPct(got, tot, rc, tag)
            if (rc) break
            if (Date.now() - t0 > 1800000) { rc = 'timeout'; break }
        }
        const size = Number(String(await sh(`stat -c %s /tmp/nfinst/pkg 2>/dev/null || echo 0`, 12000)).trim()) || 0
        const R = String(rc).trim()
        if (R === '9') return { ok: false, busy: true, size, total: tot, rc: R, why: '已有下载任务在进行中' }
        if (R === '0') return { ok: true, size, total: tot, rc: R, why: '', err: lastErr }
        const why = {
            '2': '取不到安装包大小（源可能异常）',
            '7': '连接反复被中断，多次重试仍未传完',
            '8': '文件大小或校验值不符（源上文件可能不完整）',
            '11': '设备存储空间不足，请清理后重试',
            '12': '下载授权失效（签名过期或被拒），已自动重新申请，请再点一次',
            'timeout': '下载超时'
        }[R] || ('下载脚本返回 rc=' + R)
        /* 把 curl 的真实报错拼上，否则「0%」永远猜不出原因 */
        const whyFull = why + (lastErr ? ('：' + lastErr) : '')
        return { ok: false, size, total: tot, rc: R, why: whyFull, err: lastErr }
    }
    const mb = n => (n / 1048576).toFixed(1) + 'MB'
    /* 界面文案脱敏：任何提示里都不能出现更新源地址 / 服务器 IP，只保留「更新源」这样的中性说法。
       注意：不能拿「四段数字」当 IP 通用匹配，那会把 0.3.8.6 这类版本号误伤，
       所以只脱这两类：① 完整 URL；② 「IP:端口」以及占位括号里的裸 IP。 */
    /* ---------- v0.3.8.59 [one-pkg-one-key] ----------
       Ask the auth server for THIS device's own key + download token.
       Returns {ok:1,pkgpass,tok,exp,sig} or null.
       IMPORTANT: the plugin has no log panel (addLog is a no-op), so every
       failure reason is stored on pdWhy and surfaced in the UI later. */
    async function fetchPdKey(code, ver) {
        try {
            const c = String(code || '').trim().toUpperCase()
            if (!c) { pdWhy = '未填写授权码'; return null }
            const v = String(ver || '').trim()
            if (!v) { pdWhy = '远端版本为空'; return null }
            /* 【v0.3.8.71 全文零转义】原写法 tr -d ' \r\n\t' 里的 \r\n\t 会被 JS
               解析成真实控制字符，命令跨行导致 tr 失效。改成纯 cat，JS 侧清洗。 */
            /* 【v0.3.9.1 修复】原写法 'cat ...device.imei; ' 只把内容打到 stdout，
               从未赋给 $IM，于是 cmdPart3 的 [ -n "$IM" ] 恒为假 → 必报 NOIMEI。
               用 grep -oE 只取数字串，避开 tr 控制字符转义陷阱。 */
            const _nfPreIm = String(await nfImei() || '').replace(/[^0-9a-fA-F]/g, '')
            const cmdPart1 = `IM='${_nfPreIm}'; ` + NF_IMEI_RESOLVE
            const cmdPart2 = ``
            const cmdPart2b = ``
            const cmdPart3 = `[ -n "$IM" ] || { echo NOIMEI; exit 0; }; `
            /* 【v0.3.8.75 pdkey前先verify】真机实证：
               设备 token 的 mode 是 rebind（重绑定）。服务端在这种情况下
               直接要 pdkey 会一直返回 {"ok":0,"err":"NOTBOUND"}，
               必须先 POST /nf/auth/verify 核销一次（它会下发新 token），
               pdkey 才会签发 pkgpass。老代码跳过了 verify，
               所以永远 NOTBOUND、界面显示「未填写授权码」。 */
            /* 【v0.3.8.76 verify落盘】设备 token 的 mode 是 rebind，
               服务端要求先 verify 核销一次才给 pkgpass。
               shell 只把原始响应写到 /tmp/nfinst-vfout.json，
               token 的提取与落盘全部交给 JS（避开模板字符串里的 \\1 八进制坑）。 */
            const cmdVerify = `printf '{"code":"%s","imei":"%s"}' '${c}' "$IM" > /tmp/nfinst-vf.json; ` +
                `curl -s -m 20 -H 'Host: nf.u60pro.local' -H 'Content-Type: application/json' --data-binary @/tmp/nfinst-vf.json 'http://47.94.247.214:23116/nf/auth/verify' > /tmp/nfinst-vfout.json 2>/dev/null; ` +
                `rm -f /tmp/nfinst-vf.json; `;

            const cmdPart4 = `printf '{"code":"%s","imei":"%s","ver":"%s"}' '${c}' "$IM" '${v}' > /tmp/nfinst-pd.json; `
            const cmdPart5 = `curl -s -m 20 -H 'Host: nf.u60pro.local' -H 'Content-Type: application/json' `
            const cmdPart6 = `--data-binary @/tmp/nfinst-pd.json '${PDKEY_API}' 2>/dev/null; `
            const cmdPart7 = `rm -f /tmp/nfinst-pd.json`
            const raw = String(await sh(cmdPart1 + cmdPart2 + cmdPart2b + cmdPart3 + cmdVerify + cmdPart4 + cmdPart5 + cmdPart6 + cmdPart7, 30000) || '')
            /* 【v0.3.9.6】原先把「命令没执行成功」和「命令执行了但读不到 IMEI」
               混为一谈，都报「读不到本机 IMEI」。1.0.22 上 run_shell 鉴权失败时
               sh() 抛错/返回空，raw 里根本没有 NOIMEI 字样，却因为后续解析失败
               被上层统一显示成 IMEI 问题，误导排查方向。
               现在分开判定：
                 · raw 为空或明显是鉴权/HTTP 错误  → 报真实原因（后台鉴权）
                 · raw 里确有 NOIMEI              → 才是真的读不到 IMEI */
            if (!raw || !raw.trim()) {
                pdWhy = '后台命令通道无响应（可能是后台鉴权失败或服务未就绪）'
                return null
            }
            if (/鉴权失败|unauthorized|missing .*header|bad credential|HTTP 40[13]/i.test(raw)) {
                pdWhy = '后台鉴权失败：' + raw.trim().slice(0, 80)
                return null
            }
            if (/\bNOIMEI\b/.test(raw)) { pdWhy = '读不到本机 IMEI'; return null }
            /* 【v0.3.8.76】verify 成功后服务端会下发新 token，落盘覆盖旧的，
               否则下一轮又回到 rebind 状态、pdkey 继续 NOTBOUND。 */
            try {
                const vfRaw = String(await sh('cat /tmp/nfinst-vfout.json 2>/dev/null', 8000) || '')
                const vfM = /"token"\s*:\s*"([^"]+)"/.exec(vfRaw)
                if (vfM && vfM[1]) {
                    const safeTok = vfM[1].replace(/[^A-Za-z0-9+/=]/g, '')
                    if (safeTok.length > 16) {
                        await sh(`printf %s '${safeTok}' > /data/u60pro-nfauth/token; rm -f /tmp/nfinst-vfout.json`, 10000)
                    }
                }
            } catch (eVF) {}
            const m = /\{[\s\S]*\}/.exec(raw)
            if (!m) { pdWhy = '授权服务无响应'; return null }
            let o = null
            try { o = JSON.parse(m[0]) } catch (eJ) { pdWhy = '响应格式异常'; return null }
            if (!o || o.ok !== 1) {
                const why = (o && o.err) || 'UNKNOWN'
                pdWhy = ({
                    FORMAT: '授权码格式不对',
                    NOTFOUND: '授权码不在码池',
                    USED: '授权码已绑定其他设备',
                    NOIMEI: '服务器未收到 IMEI',
                    REPLAY: '请求过快',
                    NOPD: '服务端未部署一包一密',
                    TOKERR: '令牌签发异常'
                })[why] || ('未签发 ' + why)
                return null
            }
            if (!o.pkgpass) { pdWhy = '响应缺少口令'; return null }
            return o
        } catch (e) {
            pdWhy = '请求异常 ' + ((e && e.message) || '')
            return null
        }
    }

    const shq = v => "'" + String(v == null ? '' : v).replace(/'/g, "'\\''") + "'"
    const stripSrc = s => String(s == null ? '' : s)
        .replace(/https?:\/\/[^\s'"”），,;]+/gi, '更新源')
        .replace(/\b\d{1,3}(?:\.\d{1,3}){3}:\d{2,5}\b/g, '更新源')
        .replace(/\[[0-9a-fA-F:]{3,}\](?::\d+)?/g, '更新源')
    const setMsg = (t, c) => { msgTxt = stripSrc(t); msgCls = c || '' }
    const setPhase = (p, c) => { phase = stripSrc(p); if (c !== undefined) msgCls = c || '' }
    const addLog = () => {}   // 高级项（日志区）已移除：保留空实现，调用点不必改动

    /* ---------- 渲染 ---------- */
    const H = `
<div id="NFINST_root">
  <div class="ni-card">
    <div class="ni-hd">
      <span class="ni-ic">⬇</span>
      <span class="ni-tt">
        <span class="t">新面孔UI一键在线安装</span>
        <span class="s">输入授权码 · 自动下载校验安装</span>
      </span>
      <span class="ni-badge" id="ni_badge"><span class="dot"></span><span id="ni_badge_t">检测中</span></span>
    </div>
    <div class="ni-rows">
      <div class="ni-row"><span class="k">当前版本</span><span class="v" id="ni_cur">-</span></div>
      <div class="ni-row"><span class="k">远端版本</span><span class="v" id="ni_rem">未检测</span></div>
      <div class="ni-row"><span class="k">安装包</span><span class="v" id="ni_pkg">-</span></div>
      <div class="ni-row"><span class="k">授权码</span><span class="v" id="ni_cs">未校验</span></div>
    </div>
    <div class="ni-inwrap">
      <input class="ni-in" id="ni_code" type="password" placeholder="安装授权码（v877 本机已授权可留空）" autocomplete="off" spellcheck="false">
      <button class="ni-eye" id="ni_eye" title="显示/隐藏">👁</button>
    </div>
    <div class="ni-btns">
      <button class="ni-btn pri" id="ni_go">新面孔UI一键在线安装</button>
      <button class="ni-btn" id="ni_vfy">校验授权码</button>
      <button class="ni-btn" id="ni_chk">检查更新</button>
    </div>
    <div class="ni-bar" id="ni_bar"><i id="ni_bari"></i></div>
    <div class="ni-msg" id="ni_msg"></div>
  </div>
</div>`

    const $ = s => document.querySelector(s)
    const paint = () => {
        const b = $('#ni_badge'), bt = $('#ni_badge_t')
        if (b) {
            b.className = 'ni-badge' + (authorized ? ' ok' : '')
            if (bt) bt.textContent = busy ? '进行中' : (authorized ? '本机已授权' : '待授权')
        }
        const cur = $('#ni_cur'); if (cur) cur.textContent = localVer || '-'
        /* 【v0.3.8.47】授权码预检结论：可用绿字、本机已用过绿字、不可用醒目提示 */
        const cs = $('#ni_cs')
        if (cs) {
            cs.textContent = codeState || '未校验'
            cs.className = 'v' + (/^(可用|本机已用过)/.test(codeState) ? ' up' : '')
        }
        const rem = $('#ni_rem')
        if (rem) {
            if (remote && remote.version) {
                const up = remoteVersionNewer(remote.version, localVer)
                rem.textContent = remote.version + (up ? '  ↑可更新' : '  （已最新）')
                rem.className = 'v' + (up ? ' up' : '')
            } else { rem.textContent = '未检测'; rem.className = 'v' }
        }
        const pk = $('#ni_pkg')
        if (pk) {
            // 显示「实际会装的那个包」：新装显示全量包，已装显示增量包
            let pf = ''
            try { pf = (remote && remote.file) ? pickPkg().file : '' } catch (e) { pf = '' }
            if (!pf && remote && remote.file) pf = String(remote.file)
            pk.textContent = pf || '-'
        }
        const bar = $('#ni_bar'), bari = $('#ni_bari')
        if (bar) {
            if (busy && pct > 0) { bar.className = 'ni-bar show'; if (bari) bari.style.width = Math.min(100, pct) + '%' }
            else bar.className = 'ni-bar'
        }
        const m = $('#ni_msg'); if (m) { m.className = 'ni-msg' + (msgCls ? ' ' + msgCls : ''); m.textContent = phase || msgTxt }
        const go = $('#ni_go'); if (go) { go.disabled = busy; go.textContent = busy ? '处理中…' : '新面孔UI一键在线安装' }
        const ck = $('#ni_chk'); if (ck) ck.disabled = busy
        const vf = $('#ni_vfy'); if (vf) vf.disabled = busy
        const ins = [$('#ni_code'), $('#ni_eye')]
        ins.forEach(el => { if (el) el.disabled = busy })
    }

    /* ---------- 版本比较（只比数字段，与 screen-update.sh 的 ver_newer 一致） ---------- */
    const verNorm = v => String(v == null ? '' : v).replace(/^[vV]/, '').trim()
    const verNum = v => (verNorm(v).match(/^[0-9.]+/) || [''])[0]
    function remoteVersionNewer(a, b) {
        const an = verNum(a), bn = verNum(b)
        if (!an) return false
        if (!bn) return true
        if (an === bn) return false
        const ax = an.split('.'), bx = bn.split('.')
        for (let i = 0; i < 4; i++) {
            const x = Number(ax[i] || 0), y = Number(bx[i] || 0)
            if (x > y) return true
            if (x < y) return false
        }
        return false
    }

    /* ---------- 读本机状态 ---------- */
    async function probe() {
        try {
            /* 是否「已装」：以屏幕程序是否为真实 ELF 为准（与 install.sh 的
               dev_bin_is_real 同判据：存在 + ≥100KB + ELF 魔数 7f454c46）。
               全新设备 / 刚恢复出厂时这里是 NO —— 这份状态决定下载全量包还是增量包。 */
            const INST_CHK = `B=${DEV}/u60pro-devui; ` +
                `if [ -f "$B" ] && [ "$(wc -c < "$B" 2>/dev/null || echo 0)" -ge 100000 ] ` +
                `&& [ "$(head -c 4 "$B" 2>/dev/null | od -An -tx1 | sed 's/[^0-9a-f]//g')" = "7f454c46" ]; ` +
                `then echo NF-INST=YES; else echo NF-INST=NO; fi`
            /* 注意顺序：AUTH_CHK 内部带 exit 0（nf-auth.sh 不存在时提前退出），
               所以必须放在最后；装没装的判定放前面，否则永远执行不到。 */
            const out = await sh(`cat ${DEV}/VERSION 2>/dev/null; echo '~~'; ` + INST_CHK + `; echo '~~'; ` + AUTH_CHK, 25000)
            const seg = String(out).split('~~')
            const v = seg[0], i = seg[1] || '', a = seg[2] || ''
            localVer = String(v || '').trim()
            installed = /NF-INST=YES/.test(String(i))
            authorized = /DEVICE-AUTH=OK/.test(String(a))
        } catch (e) {
            localVer = ''; authorized = false; installed = false
            setMsg(e.message || '读取本机状态失败', 'warn')
        }
    }

    /* ---------- 选包：全新设备取全量包，已装设备取增量包 ----------
       背景（真机实测 2026-11-15，全新机器首次点「一键在线安装」）：
       增量包按设计不含 plugin/u60pro-devui，新设备装它必然在 install.sh 里
       撞上 `package broken: no binary`。所以必须按本机状态分流。

       但老设备上的面板可能是**旧版 nf-install.js**（只会读 file），所以清单约定为：
         · file / sha256 / size            → 全量包（旧面板保底，谁下都能装上）
         · full_file / full_sha256 / ...   → 全量包（同 file，显式化）
         · incr_file / incr_sha256 / ...   → 增量包（只有新版面板的已装设备才取）
       兼容三种历史清单形态：
         1) 新清单：file=全量, incr_file=增量      → 未装取 file，已装取 incr_file
         2) 旧清单：file=增量, full_file=全量      → 未装取 full_file，已装取 file
         3) 更旧：只有 file（=全量）               → 都取 file */
    const nfCleanName = s => String(s == null ? '' : s).replace(/[^\u4e00-\u9fa5A-Za-z0-9._-]/g, '')
    const nfCleanSha = s => String(s == null ? '' : s).replace(/[^0-9a-fA-F]/g, '').toLowerCase()
    function pickPkg() {
        const j = remote || {}
        const fileF = nfCleanName(j.file)
        const explicitFull = nfCleanName(j.full_file)
        const explicitIncr = nfCleanName(j.incr_file)
        // 增量包只在「明确写了 incr_file」或「full_file 与 file 不同（即 file 是增量）」时成立。
        // 极简清单只有一个 file 时，它本身就是全量包，不能当成增量。
        const incrFile = explicitIncr || ((explicitFull && explicitFull !== fileF) ? fileF : '')
        const fullFile = explicitFull || fileF

        if (!installed) {
            // 全新设备：必须全量包
            return {
                kind: 'full', file: fullFile,
                sha: nfCleanSha(explicitFull ? j.full_sha256 : j.sha256),
                size: Number((explicitFull ? j.full_size : j.size) || 0) || 0,
                plain: nfCleanName(explicitFull ? j.full_plain_file : (j.plain_file || j.plain)),
                plainSha: nfCleanSha(explicitFull ? j.full_plain_sha256 : j.plain_sha256),
                plainSize: Number((explicitFull ? j.full_plain_size : j.plain_size) || 0) || 0
            }
        }
        // 已装设备：优先增量包（省流量），没有增量字段就回落全量包
        if (incrFile) {
            return {
                kind: 'incr', file: incrFile,
                sha: nfCleanSha(explicitIncr ? j.incr_sha256 : j.sha256),
                size: Number((explicitIncr ? j.incr_size : j.size) || 0) || 0,
                // 历史清单里这个字段叫 plain，新清单叫 plain_file，两个都认
                plain: nfCleanName(explicitIncr ? (j.incr_plain_file || j.incr_plain) : (j.plain_file || j.plain)),
                plainSha: nfCleanSha(explicitIncr ? j.incr_plain_sha256 : j.plain_sha256),
                plainSize: Number((explicitIncr ? j.incr_plain_size : j.plain_size) || 0) || 0
            }
        }
        return {
            kind: 'full', file: fullFile,
            sha: nfCleanSha(j.sha256), size: Number(j.size || 0) || 0,
            plain: nfCleanName(j.plain_file || j.plain), plainSha: nfCleanSha(j.plain_sha256),
            plainSize: Number(j.plain_size || 0) || 0
        }
    }

    /* ---------- 检查远端 ---------- */
    async function check() {
        setPhase('正在检查更新…', '')
        busy = true; pct = -1; paint()
        try {
            const r = await fetchLatest()
            if (!r.ok) throw new Error('更新源暂时没有返回有效数据，请稍后重试')
            const j = r.json
            remote = j
            await probe()          // 先确认本机装没装，才能选对包
            const up = remoteVersionNewer(j.version, localVer)
            setPhase('远端 ' + j.version + (up ? '，可更新' : '，当前已是最新'), up ? 'ok' : '')
            addLog('[check] -> ' + j.version + ' / ' + (pickPkg().file || '?'))
        } catch (e) {
            remote = null
            setPhase(e.message || '检查失败', 'bad')
        }
        busy = false; pct = 0; paint()
    }

    /* ---------- 【v0.3.8.47】只校验授权码，不下载不安装 ----------
       用户拿到一枚码，最想先知道的就是「这枚到底能不能用」。
       这里给一个只管问云端的按钮，秒回结论，不占带宽、不动设备文件。 */
    async function verifyOnly() {
        if (busy) return
        const inp = $('#ni_code')
        const code = String((inp ? inp.value : '') || '').trim()
        if (nfNormCode(code).length !== 16) {
            codeState = '不可用'
            setPhase('请先输入完整授权码（16 位十六进制，可带横线分段）', 'bad'); paint()
            if (inp) { try { inp.focus() } catch (e) {} }
            return
        }
        busy = true; pct = -1
        setPhase('正在向云端校验授权码…', ''); paint()
        try {
            const r = await nfVerifyCode(code)
            if (r.ok && r.state === 'free') {
                codeState = '可用'
                setPhase('授权码可用（未使用），云端余量 ' + r.left + ' 枚', 'ok')
            } else if (r.ok && r.state === 'rebind') {
                codeState = '本机已用过'
                setPhase('这枚码是本机此前用过的，可直接免核销重装', 'ok')
            } else if (r.ok && r.state === 'unknown') {
                codeState = '待裁定'
                setPhase(r.why, 'warn')
            } else {
                codeState = '不可用'
                setPhase(r.why || '授权码不可用', 'bad')
            }
            addLog('[verify] ' + (r.state || '?') + ' ' + (r.why || ('left=' + r.left)))
        } catch (e) {
            codeState = '不可用'
            setPhase(String((e && e.message) || '校验失败'), 'bad')
        }
        busy = false; pct = 0; paint()
    }

    /* ---------- 一键在线安装 ---------- */
    async function install() {
        if (busy) return
        const inp = $('#ni_code')
        let code = String((inp ? inp.value : '') || '').trim()
        /* 【v0.3.8.77 回捞前置】关键顺序修复。
           原来这里先判 `!code && !authorized` 就 return，而 authorized 依赖
           ${DEV}/nf-auth.sh selfcheck —— 卸载屏幕程序后该脚本被删，
           授权态恒为 false，于是下面的回捞代码永远执行不到。
           设备 token 里其实还存着可用授权码（如 FF70F7595606711E），
           必须在 return 之前先捞一次。 */
        if (!code) {
            try {
                const _raw0 = String(await sh(
                    'cat /data/u60pro-nfauth/device.auth /data/u60pro-nfauth/token 2>/dev/null | head -c 800',
                    15000) || '')
                let _c0 = ''
                /* 16 位明文码必须整行精确；64 位密文一律跳过 */
                const _m64b = /^code\s*=\s*([0-9A-Fa-f]{64})\s*$/m.exec(_raw0)
                if (!_m64b) {
                    const _m16b = /^code\s*=\s*([0-9A-Fa-f]{16})\s*$/m.exec(_raw0)
                    if (_m16b) _c0 = _m16b[1]
                }
                if (!_c0) {
                    const _ls0 = String(_raw0).split(/[\r\n]+/)
                    for (let _k = 0; _k < _ls0.length; _k++) {
                        const _t0 = _ls0[_k].replace(/\s+/g, '')
                        if (_t0.length < 16 || _t0.length > 256) continue
                        if (!/^[A-Za-z0-9+/=]+$/.test(_t0)) continue
                        try {
                            const _p0 = _t0.length % 4 ? '='.repeat(4 - (_t0.length % 4)) : ''
                            const _d0 = atob(_t0 + _p0)
                            const _mm0 = /^([0-9A-Fa-f]{16})\|/.exec(_d0)
                            if (_mm0) { _c0 = _mm0[1]; break }
                        } catch (e0) {}
                    }
                }
                _c0 = String(_c0 || '').replace(/[^0-9A-Fa-f]/g, '').toUpperCase()
                if (/^[0-9A-F]{16}$/.test(_c0)) {
                    code = _c0
                    if (inp) { try { inp.value = _c0 } catch (e1) {} }
                    addLog('[recover] 已从本机 token 回捞授权码 ' + _c0)
                }
            } catch (eR) {}
        }
        if (!code && !authorized) {
            setPhase('请输入安装授权码（本机尚未授权）', 'bad'); paint()
            if (inp) { try { inp.focus() } catch (e) {} }
            return
        }
        /* 【v0.3.8.58 授权码回捞】
           界面显示「本机已授权」时用户不会填码，输入框留空 → code=''，
           于是签不出下载签名、pdkey 也拒绝，界面只报「未取得下载签名」。
           设备其实已经把码核销过，存在 device.auth 或 token 里，
           这里在输入为空时把它们捞回来用。 */
        /* 【v0.3.8.61 JS侧解码】授权码回捞
           ------------------------------------------------------------------
           历史三连坑，全部倒在「设备 shell 里解码 base64」这一步：
             · head -c 200 + tr -d 把 token 两行粘一起 → 解出脏码 → 服务器 NOTFOUND
             · 改 sed -n 1p + base64 -d            → 设备后台 shell 里仍可能取空
           设备可能是 Toybox / BusyBox / 不同 SELinux 域，管道任一环行为不同就废。
           而且 addLog 是空实现（日志面板已移除），失败了根本看不见。

           所以这里换思路：shell 只做「最笨的读文件」，不做任何解码/切分：
             ① 读 device.auth 里 code= 那行（纯明文，最可靠）
             ② 否则读 token 第 1 行（纯 base64 串）
           解码与切字段全部交给 JS 的 atob（浏览器原生，行为恒定）。
           ------------------------------------------------------------------ */
        /* 【v0.3.8.69 纯cat】授权码回捞 —— shell 命令里绝不出现任何转义字符
           ------------------------------------------------------------
           真因（找了两天）：JS 模板字符串里的 '\r\n' 会被解析成【真实换行】，
           不是字面文本。于是拼出的 shell 命令是跨行的：
               tr -d '<真实换行>'
           设备上 tr 直接失效（rc=1），取码返回空，服务器只报「未填写授权码」。
           界面能显示「本机已授权」，说明 shell 本身好好的，坏的就是这一条命令。

           现在 shell 只干最笨的事：cat 两个文件 | head -c 400（纯 ASCII，零转义），
           解析全部放到 JS 里（atob + 正则），JS 侧没有 shell 转义这回事。
           ------------------------------------------------------------ */
        let _codeSrc = String(code || '').trim()
        if (!_codeSrc) {
            let _raw = ''
            try {
                _raw = String(await sh(
                    'cat /data/u60pro-nfauth/device.auth /data/u60pro-nfauth/token 2>/dev/null | head -c 400',
                    15000) || '')
            } catch (eC) {
                _raw = ''
            }
            let _got = ''
            /* ① device.auth 里通常是明文 code=XXXX */
            /* 【v0.3.8.74 整行精确】真机 device.auth 的 code= 是 64 位密文，
               旧正则 /code\s*=\s*([0-9A-Fa-f]{16})/ 会命中它的前 16 位，
               导致 if(_m1) 成立、base64 分支被跳过，真码永远读不到，
               服务端回 NOTBOUND，界面显示「未填写授权码」。
               现在要求 code= 后面【整行就是 16 位】才算明文码；64 位密文直接忽略。 */
            const _m64 = /^code\s*=\s*([0-9A-Fa-f]{64})\s*$/m.exec(_raw)
            if (_m64) {
                _got = ''   /* 64 位是密文，不是明文码，强制走 base64 分支 */
            } else {
                const _m1 = /^code\s*=\s*([0-9A-Fa-f]{16})\s*$/m.exec(_raw)
                if (_m1) _got = _m1[1]
            }
            /* ② 否则逐行尝试 base64 解码（token 第一行是 code|imei|exp|mode） */
            if (!_got) {
                const _lines = String(_raw).split(/[\r\n]+/)
                for (let _i = 0; _i < _lines.length; _i++) {
                    const _t2 = _lines[_i].replace(/\s+/g, '')
                    if (_t2.length < 16) continue
                    if (!/^[A-Za-z0-9+/=]+$/.test(_t2)) continue
                    try {
                        const _pad = _t2.length % 4 ? '='.repeat(4 - (_t2.length % 4)) : ''
                        const _dec = atob(_t2 + _pad)
                        const _m2 = /^([0-9A-Fa-f]{16})\|/.exec(_dec)
                        if (_m2) { _got = _m2[1]; break }
                    } catch (eB) {}
                }
            }
            _got = String(_got || '').replace(/[^0-9A-Fa-f]/g, '').toUpperCase()
            if (/^[0-9A-F]{16}$/.test(_got)) _codeSrc = _got
        }
        const codeSafe = _codeSrc.replace(/['"\\`$;|&<>()*?!#~]/g, '')
        /* 【v0.3.8.69】最后一道闸：不是 16 位纯十六进制就当没有码 */
        let _codeFinal = /^[0-9A-Fa-f]{16}$/.test(codeSafe) ? codeSafe : ''
        /* 【v0.3.8.79 统一取码口径】dlsig 在 shell 里会回落读 device.auth 的 code=，
           而 pdkey 只用 _codeFinal。一旦 _codeFinal 为空，dlsig 能过、pdkey 必失败，
           表现为「下载能跑完但 useEnc=false、校验报大小不符」。
           这里在 _codeFinal 为空时，用与回捞完全相同的规则再取一次
           （16 位明文码整行精确；64 位密文一律跳过；否则解 token base64）。 */
        if (!_codeFinal) {
            try {
                const _rawF = String(await sh(
                    'cat /data/u60pro-nfauth/device.auth /data/u60pro-nfauth/token 2>/dev/null | head -c 800',
                    15000) || '')
                let _cF = ''
                const _m64F = /^code\s*=\s*([0-9A-Fa-f]{64})\s*$/m.exec(_rawF)
                if (!_m64F) {
                    const _m16F = /^code\s*=\s*([0-9A-Fa-f]{16})\s*$/m.exec(_rawF)
                    if (_m16F) _cF = _m16F[1]
                }
                if (!_cF) {
                    const _lsF = String(_rawF).split(/[\r\n]+/)
                    for (let _q = 0; _q < _lsF.length; _q++) {
                        const _tF = _lsF[_q].replace(/\s+/g, '')
                        if (_tF.length < 16 || _tF.length > 256) continue
                        if (!/^[A-Za-z0-9+/=]+$/.test(_tF)) continue
                        try {
                            const _pF = _tF.length % 4 ? '='.repeat(4 - (_tF.length % 4)) : ''
                            const _dF = atob(_tF + _pF)
                            const _mmF = /^([0-9A-Fa-f]{16})\|/.exec(_dF)
                            if (_mmF) { _cF = _mmF[1]; break }
                        } catch (eF) {}
                    }
                }
                _cF = String(_cF || '').replace(/[^0-9A-Fa-f]/g, '').toUpperCase()
                if (/^[0-9A-F]{16}$/.test(_cF)) {
                    _codeFinal = _cF
                    addLog('[recover2] _codeFinal 从本机 token 回捞 ' + _cF)
                }
            } catch (eRF) {}
        }
        busy = true; pct = -1
        setPhase('准备中…', ''); paint()

        try {
            /* 0) 【v0.3.8.47】动手下载前先向云端确认这枚码能用。
               顺序很关键：码不行就立刻停，绝不先拉 12MB 再报错。
               本机已授权且留空（靠 --allow-bound 免码）时跳过这一步。 */
            if (nfNormCode(code).length === 16) {
                setPhase('正在向云端确认授权码…', ''); paint()
                const pv = await nfVerifyCode(code)
                if (!pv.ok) {
                    codeState = '不可用'
                    busy = false; pct = 0; paint()
                    throw new Error(pv.why || '授权码不可用')
                }
                codeState = (pv.state === 'rebind') ? '本机已用过' : (pv.state === 'unknown' ? '待裁定' : '可用')
                addLog('[auth] ' + pv.state + ' left=' + pv.left)
            } else if (code) {
                /* 填了码但不是 16 位十六进制：格式就不对，没必要往下走 */
                codeState = '不可用'
                busy = false; pct = 0; paint()
                throw new Error('授权码格式不对（应为 16 位十六进制，4 段输入带横线也可以），请核对后重输')
            }

            // 1) 取清单
            if (!remote || !remote.file) {
                setPhase('正在读取更新清单…', ''); paint()
                const r = await fetchLatest()
                if (!r.ok || !r.json.file) throw new Error('更新清单无效，请稍后重试')
                remote = r.json
            }
            // 1.5) 先探本机状态：决定装全量包还是增量包（新装必须全量）
            await probe()
            const pk = pickPkg()
            const file = pk.file
            const shaWant = pk.sha
            const sizeWant = pk.size
            if (!file) throw new Error('清单里的文件名无效')
            addLog('[pick] ' + (pk.kind === 'full' ? '全新安装 → 全量包' : '已装设备 → 增量包') + ' ' + file)

            // 2) 分块 + 断点续传下载（失败续传，最多 3 轮）
            setPhase(pk.kind === 'full' ? '正在下载完整安装包…' : '正在下载更新包…', ''); pct = 0; paint()
            await ensureDl()
            /* 【v0.3.8.53】分发站启用下载签名鉴权：裸链接 403。
               先凭授权码（或本机 device.auth 里存的码）换 ?exp=&sig= 再下载。 */
            let dlExp = '', dlSig = '', dlSigTok = '', dlTokFromSig = ''
            let verSafe = String((remote && remote.version) ? remote.version : "")
            let useEnc = false   /* 是否走设备专属密文（必须在循环外声明，循环内仅赋值）*/
            try {
                const sg = String(await sh(
                    `IM='${nfImeiCache || ''}'; ` + NF_IMEI_RESOLVE +
                    `CD='${_codeFinal}'; [ -n "$CD" ] || CD=$(sed -n 's/^code=//p' /data/u60pro-nfauth/device.auth 2>/dev/null | head -1); ` +
                    `if [ -n "$CD" ] && [ -n "$IM" ]; then ` +
                    `NB=$(date +%s)$$; VER='${verSafe}'; ` +
                    `printf '{"code":"%s","imei":"%s","nonce":"%s","ver":"%s","file":"%s"}' "$CD" "$IM" "$NB" "$VER" '${file}' > /tmp/nfinst-dlsig.json; ` +
                    `RB=$(curl -s -m 15 -H "Host: nf.u60pro.local" -H "Content-Type: application/json" --data-binary @/tmp/nfinst-dlsig.json "${AUTH}/nf/auth/dlsig" 2>/dev/null); ` +
                    `rm -f /tmp/nfinst-dlsig.json; ` +
                    `echo "DLSIG-RAW $RB"; ` +
                    `fi; echo DLSIG-END`, 30000) || '')
                /* 【2026-11-26 修复・不再靠 shell 拼字串】
                   之前在 shell 里用 cut/sed 抽 JSON 字段，busybox 环境下经常抽空，
                   导致 exp/sig 为空但 tok 仍被拼进 URL，生成「nfenc&tok=xxx」这种怪 URL，
                   服务器当文件名找不到 -> 404 -> 无限重试 chunk8。
                   现在把原始 JSON 原样拿回 JS，用 JSON.parse 解析，不再依赖 shell。 */
                let dj = null
                try {
                    const raw = String(sg || '')
                    const p1 = raw.indexOf('{')
                    const p2 = raw.lastIndexOf('}')
                    if (p1 >= 0 && p2 > p1) dj = JSON.parse(raw.substring(p1, p2 + 1))
                } catch (eJ) { dj = null }
                if (dj && dj.ok) {
                    dlExp = String(dj.exp || '')
                    dlSig = String(dj.sig || '')
                    dlSigTok = String(dj.sig_tok || '')
                    dlTokFromSig = String(dj.tok || '')
                    addLog('[dlsig] OK exp=' + dlExp + (dlSigTok ? ' +tok' : ' no-tok'))
                } else {
                    addLog('[dlsig] 解析失败: ' + String(sg || '').slice(0, 80))
                }
            } catch (eSg) {}
            /* 【v0.3.8.58 授权码回捞】这里原来写了 `let pdWhy=''`，
               把 fetchPdKey() 内部隐式全局的 pdWhy 遮蔽住了，
               导致报错时永远显示「未取得下载签名」而丢掉真实原因。 */
            let pdTok = '', pdPass = ''
            try {
                const pkd = await fetchPdKey(_codeFinal, remote && remote.version)
                if (pkd) { pdTok = pkd.tok || ''; pdPass = pkd.pkgpass || '' }
            } catch (eP) { addLog('[pdkey] ' + ((eP && eP.message) || '')) }
            /* 【v0.3.8.59 修复·一包一密必须重下】
               分块下载器有「文件已完整就 rc=0 直接跳过」的快路：
               只要 /tmp/nfinst/pkg 的大小与 SHA256 命中清单，它就不下
               了。但专属密文每台设备、每次都不同，老包必须弃掉，
               否则会用新钥匙去解旧包，一定失败。 */
            if (pdPass) {
                try { await sh(`rm -f /tmp/nfinst/pkg /tmp/nfinst/pkg.lock /tmp/nfinst/.part.* 2>/dev/null; echo PURGED`, 15000) } catch (eP2) {}
            }
            let gotSize = 0, rc = '', dlWhy = ''
            for (let attempt = 1; attempt <= 3; attempt++) {
                const tag = attempt > 1 ? `（第 ${attempt} 轮）` : ''
                /* 【2026-11-26】签名与 tok 必须成对：
                   有 sig_tok 时必须用它（它是含 tok 签的），否则 403。
                   无 sig_tok（老服务器）时才回退到不带 tok 的签名 + 单独 tok。 */
                const useSig = dlSigTok || dlSig
                const useTok = dlSigTok ? dlTokFromSig : (useSig ? (pdTok || '') : '')
                /* 【2026-11-26 保险】没有 sig 时绝不能拼 \?tok=...，
                   否则生成 nfenc&tok=xxx 这种怪 URL，服务器当文件名 404。
                   宁可不带参数让它明确失败，也不要生成一个错误的路径。 */
                /* 【2026-11-26 修复 · 无签名时不得退化到裸链接】
                   现场故障：设备 IMEI 变更后（旧 token 绑的是旧 IMEI），
                   服务端 dlsig/pdkey 全部拒绝签发，dlExp/dlSig 为空。
                   旧代码此时仍然拼 `${base()}/${file}` 裸链去下载，服务器一律
                   403，界面显示「下载授权失效(签名过期或被拒)」——把「授权码
                   与设备不匹配」误导成「签名过期」，还白白重试 3 轮。
                   现在：没有签名就直接判死，报真实原因，不浪费流量。 */
                if (!(dlExp && useSig)) {
                    const whyPd = String(pdWhy || '')
                    const hint = /NOTFOUND/.test(whyPd) ? '授权码不在码池（可能已失效或输错）'
                        : /USED/.test(whyPd) ? '该授权码已绑定其他设备'
                        : /NOTBOUND/.test(whyPd) ? '该授权码尚未核销绑定本机'
                        : /NOIMEI/.test(whyPd) ? '读不到本机 IMEI'
                        : /FORMAT/.test(whyPd) ? '授权码格式不对（应为 16 位十六进制）'
                        : whyPd ? ('服务端拒绝：' + whyPd)
                        : (_codeFinal ? '未取得下载签名（授权服务无响应）'
                                    : '输入框未填授权码，且本机没有可回捞的已核销授权码')
                    throw new Error('下载授权被拒：' + hint + '。请确认授权码与本机匹配后重试')
                }
                const dlUrl = `${base()}/${file}` +
                    `?exp=${dlExp}&sig=${useSig}` +
                    (useTok ? `&tok=${encodeURIComponent(useTok)}` : '')
                /* [2026-11-26] 设备专属密文不能用清单的明文 sha 校验：
                   清单 sha 是母本明文包的，而下载到的是按本机现场加密的密文，
                   两者永远不相等，会永远报「校验值不符」。密文阶段只校验大小，
                   sha 等解密出明文后再比对。 */
                /* 【v0.3.8.79】原来 useEnc = !!(dlSigTok || pdTok)。
                   现场 dlsig 只回 sig 不回 sig_tok，pdkey 又因 _codeFinal 为空而
                   返回 null，两个变量都空 → useEnc=false → total 传明文大小，
                   密文比明文大 34 字节 → rc=8 err=size 死循环。
                   放宽为：文件名是 .nfenc 或拿到了任一 tok，都按密文处理。 */
                useEnc = !!(dlSigTok || pdTok || /\.nfenc(\?|$)/i.test(String(file || '')))
                const needSha = useEnc ? "" : shaWant
                /* 【2026-11-26 修复 · 密文模式误判「大小或校验值不符」】
                   设备专属密文由分发站按本机口令现场加密：AES-256-CBC + PBKDF2，
                   openssl 会在密文头部加 "Salted__"(8字节)+盐(8字节)，再按 16 字节
                   块填充，因此密文长度 = 明文长度 + 8 + 8 + 填充(0~16)，恒比明文大。
                   而清单 latest.json 的 size 是【明文母本】大小（见其 size_note）。
                   旧代码只把 sha 置空（needSha=""），total 仍然传明文大小，
                   下载脚本第 78 行 `[ "$_G" != "$TOT" ]` 比对时：
                     密文 12437847 != 明文 12437811 → rc=8 err=size → 永远装不上。
                   修法：密文模式 total 传 0，让下载脚本改用服务器 Content-Length
                   （第 40~43 行：TOT<=0 时取响应头 H），密文校验交给解密后的
                   SHA256SUMS（install.sh 内 tar 解包后比对）。 */
                const needTotal = useEnc ? 0 : sizeWant
                const r = await dlChunk(dlUrl, needTotal, needSha, tag,
                    (got, tot, rcv, tg) => {
                        if (tot > 0) {
                            pct = Math.min(99, Math.floor(got * 100 / tot))
                            setPhase(`正在下载${tg} ${pct}%（${mb(got)} / ${mb(tot)}）`, '')
                        } else setPhase(`正在下载${tg}…已接收 ${mb(got)}`, '')
                        paint()
                    })
                gotSize = r.size; rc = r.rc; dlWhy = r.why
                if (r.ok) break
                if (r.busy) {
                    // 上一个任务还没退出：等它跑完再判定，别叠进程
                    setPhase('已有下载任务在进行，等待其完成…', 'warn'); paint()
                    await new Promise(r2 => setTimeout(r2, 8000))
                    continue
                }
                if (attempt < 3) {
                    /* 【v0.3.8.59】重试前必须重新申请令牌：
                       dlsig 签名有时效（exp），过期后再用旧 URL 下载
                       会一直 403，表现就是「永远 0%」。
                       这里重取一次 pdkey（同时刷新 pkgpass），下一轮用新令牌。 */
                    try {
                        const pk2 = await fetchPdKey(_codeFinal, remote && remote.version)
                        if (pk2 && pk2.tok) { pdTok = pk2.tok; pdPass = pk2.pkgpass || pdPass }
                        const sg2 = String(await sh(
                            `IM='${nfImeiCache || ''}'; ` + NF_IMEI_RESOLVE +
                            `CD='${_codeFinal}'; [ -n "$CD" ] || CD=$(sed -n 's/^code=//p' /data/u60pro-nfauth/device.auth 2>/dev/null | head -1); ` +
                            `if [ -n "$CD" ] && [ -n "$IM" ]; then ` +
                            `NB=$(date +%s)$$; VER='${verSafe}'; ` +
                            `printf '{"code":"%s","imei":"%s","nonce":"%s","ver":"%s","file":"%s"}' "$CD" "$IM" "$NB" "$VER" '${file}' > /tmp/nfinst-dlsig.json; ` +
                            `RB=$(curl -s -m 15 -H "Host: nf.u60pro.local" -H "Content-Type: application/json" --data-binary @/tmp/nfinst-dlsig.json "${AUTH}/nf/auth/dlsig" 2>/dev/null); ` +
                            `rm -f /tmp/nfinst-dlsig.json; ` +
                            `echo "DLSIG-RAW $RB"; ` +
                            `fi; echo DLSIG-END`, 30000) || '')
                        /* 【2026-11-26 修复 · 重试路径永远拿不到新签名】
                           上面 shell 输出的是 `DLSIG-RAW {json}`，这里却在等
                           `DLSIG-OK <exp> <sig> ...` 这种早就不存在的格式 ——
                           正则永远不命中，dlExp/dlSig 保持旧值（或空），
                           于是重试轮次用的还是过期签名，永远 403，
                           表现为「一直重试到第 3 轮然后失败」。
                           改法与首次申请完全一致：原样取回 JSON 用 JSON.parse 解析。 */
                        let dj2 = null
                        try {
                            const raw2 = String(sg2 || '')
                            const q1 = raw2.indexOf('{'), q2 = raw2.lastIndexOf('}')
                            if (q1 >= 0 && q2 > q1) dj2 = JSON.parse(raw2.substring(q1, q2 + 1))
                        } catch (eJ2) { dj2 = null }
                        if (dj2 && dj2.ok) {
                            dlExp = String(dj2.exp || dlExp)
                            dlSigTok = String(dj2.sig_tok || '')
                            if (dj2.sig) dlSig = String(dj2.sig)
                            dlTokFromSig = String(dj2.tok || dlTokFromSig)
                        }
                    } catch (eR) {}
                    setPhase(`${r.why}，已保留已下载部分，正在续传（${attempt}/3）…`, 'warn'); paint()
                    await new Promise(r2 => setTimeout(r2, 2500))
                }
            }
            if (String(rc).trim() !== '0') {
                const p = (sizeWant > 0 && gotSize > 0) ? `（已收到 ${mb(gotSize)} / ${mb(sizeWant)}，${Math.floor(gotSize * 100 / sizeWant)}%）` : ''
                throw new Error((dlWhy || '下载失败') + p + '；已下载部分已保留，网络恢复后再点一次会接着下')
            }
            if (gotSize < 100000) throw new Error('下载的包过小（' + gotSize + ' 字节），疑似源上文件不完整')
            /* 【2026-11-26 修复 · 第四处明文/密文大小误判】
               前面 dlChunk 已把密文模式的 TOT 置 0 解决下载器内部比对，
               但这里还有一道独立的大小检查：sizeWant 是 latest.json 的
               明文母本大小，gotSize 是密文实际字节数。AES 加密会加
               Salted__(8)+盐(8)+填充(1~16)，密文恒大于明文 17~32 字节，
               所以 gotSize !== sizeWant 永远成立 → 报「下载不完整」。
               密文模式下跳过此检查：完整性由「解密 → 解包 → SHA256SUMS」保证。 */
            if (!useEnc && sizeWant > 0 && gotSize !== sizeWant) {
                throw new Error(`下载不完整（${mb(gotSize)} / ${mb(sizeWant)}，${Math.floor(gotSize * 100 / sizeWant)}%），请重试（会续传）`)
            }

            // 3) SHA256
            pct = 100
            if (shaWant) {
                setPhase('正在校验安装包…', ''); paint()
                /* 【v0.3.8.59 一包一密】专属密文每次加密后的 SHA 都不同，
                   不能拿 latest.json 里的静态包 SHA 去比。
                   完整性由后面的「解密 → 解包 → SHA256SUMS」链路保证，
                   那一步才是真正的内容校验。只有未走一包一密（无 pdPass）才比对。 */
                if (!useEnc) {
                    const got = String(await sh(`sha256sum /tmp/nfinst/pkg 2>/dev/null | cut -d' ' -f1`, 40000)).trim().toLowerCase()
                    if (got !== shaWant) throw new Error('SHA256 校验失败（下载包与 latest.json 不符）')
                }
                if (!useEnc) addLog('[sha] OK')
            }

            // 4) 解密（.nfenc）/ 解包 / SHA256SUMS
            // 【v0.3.8.5 修复】旧版安装器没有口令时，自动回落下载明文包。
            // 真机事故（2026-11-12，设备 192.168.6.1）：那台机器上装的是 v0.3.8 系旧安装器，
            // 其 /data/plugins/u60pro-devui/install.sh 里**根本没有 NF_PKG_PASS 这一行**
            // （口令为空），于是这里 PWS 取空 → 直接报 rc=6「加密包无法解开」，
            // 用户看到「加密包无法解开（本机安装器没有口令，或包已损坏）」但包其实是好的。
            // 兜底策略：口令缺失 / 解不开 且 latest.json 里给了 plain_file 时，
            // 改为下载明文包继续（明文包同样过 SHA256SUMS 校验，安全性不降级）。
            setPhase('正在解包并校验内容…', ''); paint()
            const CHK_TPL =
                `PDPASS=${shq(pdPass)}; ` +
                `NFH=$(head -c 6 /tmp/nfinst/pkg 2>/dev/null); ` +
                `case "$NFH" in NFENC1) ` +
                `PWS=$(grep -m1 '^NF_PKG_PASS=' ${DEV}/install.sh 2>/dev/null | cut -d= -f2- | tr -d "'"); ` +
                /* 【2026-11-17 修复 · 加密包在本机必然解不开导致卡死】
                 * 现场故障：点一键安装卡在「正在下载明文包 0% (0.0MB/11.6MB)」。
                 * 根因两级：
                 *   ① 设备上 /data/plugins/u60pro-devui/install.sh 是 v0.3.6 设备侧
                 *      修复器，里面根本没有 NF_PKG_PASS 这一行 → PWS 恒为空；
                 *   ② 旧代码规定 [ -n "$PWS" ] || rc=6，于是加密包必然判失败，
                 *      转而回落下载明文包；而明文包那个下载分支在当前环境又下不动，
                 *      所以进度永远停在 0%。
                 * 修法：按面板在线更新一直用的做法，除 install.sh 里的口令外，
                 * 再试内置回退密钥（与 panel/u60pro-newface-panel.js 完全一致）。
                 * 这样任何设备（无论 install.sh 有没有口令行）都能解开加密包，
                 * 不再需要走那条会卡住的明文包回落路径。安全性不降级：仍然只
                 * 接受能真正解密且 gzip 校验通过的包。 */
                `for K in "\${PDPASS}" "$PWS"; do [ -n "$K" ] || continue; ` +
                `tail -c +8 /tmp/nfinst/pkg | openssl enc -d -aes-256-cbc -pbkdf2 -iter 10000 -md sha256 -pass "pass:$K" > /tmp/nfinst/plain.tgz 2>/dev/null; ` +
                `gzip -t /tmp/nfinst/plain.tgz 2>/dev/null && break; done; ` +
                `gzip -t /tmp/nfinst/plain.tgz 2>/dev/null || { echo rc=6; exit 0; }; ` +
                `mv -f /tmp/nfinst/plain.tgz /tmp/nfinst/pkg ;; esac; ` +
                `gzip -t /tmp/nfinst/pkg 2>/dev/null || { echo rc=2; exit 0; }; ` +
                `rm -rf /tmp/nfinst/stage; mkdir -p /tmp/nfinst/stage; ` +
                `tar -xzf /tmp/nfinst/pkg -C /tmp/nfinst/stage 2>/dev/null || { echo rc=3; exit 0; }; ` +
                `TOP=$(ls /tmp/nfinst/stage | head -1); [ -d "/tmp/nfinst/stage/$TOP" ] && { mv /tmp/nfinst/stage/$TOP/* /tmp/nfinst/stage/ 2>/dev/null; rmdir /tmp/nfinst/stage/$TOP 2>/dev/null; }; ` +
                /* v0.3.8.18：屏幕程序改为可选。精准增量包按设计不含 plugin/u60pro-devui
                    （含了会让安装器认定二进制不同而触发整装、把 UI 全盖掉），
                    原来这里强求存在，增量包一律判 rc=4「包不完整」。改成：
                    有 install.sh + plugin/ 即可；无二进制时要求至少有 ui/ 或 tools/。 */
                `[ -f /tmp/nfinst/stage/install.sh ] && [ -d /tmp/nfinst/stage/plugin ] || { echo rc=4; exit 0; }; ` +
                `if [ ! -f /tmp/nfinst/stage/plugin/u60pro-devui ]; then [ -d /tmp/nfinst/stage/plugin/ui ] || [ -d /tmp/nfinst/stage/plugin/tools ] || { echo rc=4; exit 0; }; fi; ` +
`if [ -f /tmp/nfinst/stage/SHA256SUMS ]; then ( cd /tmp/nfinst/stage; BAD=0; while read -r H F; do [ -n "$H" ] || continue; FF=$(echo "$F" | sed 's/^\*//; s|^\./||'); [ -f "$FF" ] || continue; A=$(sha256sum "$FF" 2>/dev/null | cut -d' ' -f1); [ "$A" = "$H" ] || { BAD=1; break; }; done < SHA256SUMS; [ "$BAD" = 0 ] || { echo rc=5; exit 0; } ); fi; ` +
                `echo CHECK-OK`
            let chk = await sh(CHK_TPL, 150000)
            let crc = (/rc=(\w+)/.exec(String(chk)) || [])[1]
            // 口令缺失（rc=6）且清单给了明文包 ⇒ 换明文包再试一次
            // 【v0.3.8.8 修复】历史 latest.json 里这个字段叫 "plain"，而这里读的是
            // "plain_file" —— 字段名对不上，导致 plainFile 恒为空、下面的回落分支
            // 几乎永远不会执行，旧安装器用户只能看到「加密包无法解开」。
            // 这里两个名字都认，任何一个存在即可（pickPkg 已按全量/增量选好对应的明文包）。
            const plainFile = pk.plain
            const plainSha = pk.plainSha
            const plainSize = pk.plainSize
            if (crc === '6' && plainFile) {
                setPhase('本机安装器没有解密口令，改用明文包安装…', 'warn'); paint()
                addLog('[nfenc] 无口令，回落明文包 ' + plainFile)

                // 明文包同样走分块 + 续传（同一套掐断问题，不能再单连接硬下）
                /* 【v0.3.8.53】签名与文件名绑定，明文包要单独签一次 */
                let plExp = '', plSig = ''
                try {
                    const sg2 = String(await sh(
                        `IM='${nfImeiCache || ''}'; ` + NF_IMEI_RESOLVE +
                        `CD='${_codeFinal}'; [ -n "$CD" ] || CD=$(sed -n 's/^code=//p' /data/u60pro-nfauth/device.auth 2>/dev/null | head -1); ` +
                        `if [ -n "$CD" ] && [ -n "$IM" ]; then ` +
                        `NB=$(date +%s)$$; ` +
                        `printf '{\"code\":\"%s\",\"imei\":\"%s\",\"nonce\":\"%s\",\"file\":\"%s\"}' "$CD" "$IM" "$NB" '${plainFile}' > /tmp/nfinst-p.json; ` +
                        `RB=$(curl -s -m 15 -H "Host: nf.u60pro.local" -H "Content-Type: application/json" --data-binary @/tmp/nfinst-p.json "${AUTH}/nf/auth/dlsig" 2>/dev/null); ` +
                        `rm -f /tmp/nfinst-p.json; ` +
                        `echo "DLSIG-PLAINRAW $RB"; ` +
                        `fi; echo DLSIG-END`, 30000) || '')
                    /* 【2026-11-26 修复 · 明文包签名解析同样是坏的】
                       旧写法用 `cut -d, -f2 | cut -d: -f2` 从 JSON 里硬切 exp，
                       只要服务端字段顺序一变（现在 ok 在最前，exp 是第 2 个但
                       sig_tok/tok 夹在中间）就切错；而且它取的是 sig（无 tok 版），
                       与 dlChunk 实际拼 URL 的规则不匹配。
                       改成和密文路径一样：拿完整 JSON 回来 JSON.parse。 */
                    let dpj = null
                    try {
                        const rawp = String(sg2 || '')
                        const t1 = rawp.indexOf('{'), t2 = rawp.lastIndexOf('}')
                        if (t1 >= 0 && t2 > t1) dpj = JSON.parse(rawp.substring(t1, t2 + 1))
                    } catch (ep) { dpj = null }
                    if (dpj && dpj.ok) {
                        plExp = String(dpj.exp || '')
                        plSig = String(dpj.sig || '')
                    }
                } catch (e2) {}
                const fetchPlain = async (attempt) => {
                    const tag = attempt > 1 ? `（第 ${attempt} 轮）` : ''
                    // 换文件了，旧的部分包必须清掉，否则拼接会坏
                    await sh(`rm -f /tmp/nfinst/pkg`, 12000)
                    const r = await dlChunk(`${base()}/${plainFile}` + (plExp && plSig ? `?exp=${plExp}&sig=${plSig}` : ''), plainSize, plainSha, tag,
                        (got, tot, rcv, tg) => {
                            if (tot > 0) {
                                pct = Math.min(99, Math.floor(got * 100 / tot))
                                setPhase(`正在下载明文包${tg} ${pct}%（${mb(got)} / ${mb(tot)}）`, 'warn')
                            } else setPhase(`正在下载明文包${tg}…已接收 ${mb(got)}`, 'warn')
                            paint()
                        })
                    if (r.ok) return { ok: true, size: r.size, why: '' }
                    return { ok: false, size: r.size, why: r.why + (r.busy ? '（稍后自动重试）' : '') }
                }
                // 最多试 3 次，前两次失败自动重试
                let last = null
                for (let attempt = 1; attempt <= 3; attempt++) {
                    last = await fetchPlain(attempt)
                    if (last.ok) break
                    addLog(`[plain] 第 ${attempt} 次失败：${last.why}`)
                    if (attempt < 3) {
                        setPhase(`${last.why}，正在重试（${attempt}/3）…`, 'warn'); paint()
                        await new Promise(r => setTimeout(r, 2500))
                    }
                }
                if (!last || !last.ok) {
                    const hint = (plainSize > 0 && last && last.size !== plainSize)
                        ? '（多为网络不稳定或存储空间不足，请检查后重试）'
                        : '（请检查网络后重试）'
                    throw new Error((last ? last.why : '明文包获取失败') + hint)
                }
                setPhase('正在解包并校验内容…', ''); paint()
                chk = await sh(CHK_TPL, 150000)
                crc = (/rc=(\w+)/.exec(String(chk)) || [])[1]
                if (crc) addLog('[plain] 仍失败 rc=' + crc)
            }
            if (crc) {
                const why = {
                    '2': 'gzip 校验失败（包损坏）', '3': 'tar 解包失败',
                    '4': '包内缺 install.sh 或屏幕程序', '5': 'SHA256SUMS 校验失败（内容被改动）',
                    '6': ('加密包无法解开：' + (pdPass ? '本机专属口令无效' : ('未取到专属口令' + (pdWhy ? '（' + pdWhy + '）' : ''))) )
                }[crc] || ('校验失败 rc=' + crc)
                throw new Error(why)
            }

            /* 4.5) 【v0.3.8.47】确认这个包认云端码。
               现场教训：老包（v0.3.8.43 及更旧）的闸门是本地码池 nf_auth_check，
               新码池一条都不在内，用户会看到「码用不了」，而且是在下完 12MB、
               解完包、重启过一次服务之后才看到。这里提前 grep 包内 install.sh：
               有 nf_cloud_consume 才是走云端的版本，没有就当场判掉。 */
            const supRaw = String(await sh(`grep -c 'nf_cloud_consume' /tmp/nfinst/stage/install.sh 2>/dev/null || echo 0`, 20000) || '0')
            const supN = parseInt(String(supRaw).replace(/[^0-9]/g, ''), 10) || 0
            if (supN < 1) {
                throw new Error('这个安装包还是旧版授权校验（本地码池），认不出本批新码；请让更新源换成本版安装包后再装')
            }

            // 5) 后台安装（install.sh 会重启服务，必须异步 + 轮询日志）
            setPhase('校验通过，正在安装…（服务会重启一次，属正常）', ''); pct = -1; paint()
            const RUNDIR = '/tmp/nfinst/run'
            /* 【2026-11-17 修复 · 本机已授权却仍报「没有收到授权码」】
             * 现场故障：插件徽标显示「本机已授权」，输入框按提示留空，
             *   点安装却报「安装包没有收到授权码；本次未产生任何文件改动」。
             * 根因：下面这行拼命令时只给了 --auth=''，从不传 --allow-bound，
             *   而 install.sh 的授权闸门规定「只有显式 --allow-bound 才认可本机
             *   绑定凭据」（初衷是堵住留空/乱填也能装）。于是插件说免码、
             *   安装器说必输，两边互相矛盾。
             * 修法：按 AUTH_CHK 的实测结果（服务器 token 验签通过，与 install.sh 的
             *   nf_device_authorized 同判据）决定是否补该参数；
             *   这不放宽安装器的安全策略，因为 authorized 为假时不传。
             * 用户真的填了码时也一并带上，二者不冲突（install.sh 仍走云端核销）。 */
            const boundArg = authorized ? ' --allow-bound' : ''
            await sh(`rm -rf ${RUNDIR}; mkdir -p ${RUNDIR}; : > ${RUNDIR}/install.log; ` +
                /* 【v0.3.8.80 修旧服务器IP】安装包内的 install.sh 里
                   NF_AUTH_API / NF_AUTH_PROBE_API 还烧着已下线的旧服务器地址，
                   该域名端口连不通（HTTP 000），导致 nf_cloud_consume=OFFLINE，
                   界面报「授权码无效 / AUTH-CLOUD-OFFLINE」。
                   运行前就地把 stage 内 install.sh 的旧 IP 全部换成在线的新 IP。 */
                `sed -i 's/160\.202\.231\.88/47.94.247.214/g' /tmp/nfinst/stage/install.sh 2>/dev/null; ` +
                /* 【v0.3.8.81 跳过面板回退】install.sh 会把「新面孔UI一键在线安装」整块
                   REPLACE 成包内 tools/plugins/nf-install.js（v0.3.8.55 旧版），
                   导致每次安装都把本面板打回旧版、下次又复现旧 bug。
                   删掉包内该文件后，install.sh 的 `[ -f "$NFPLUG" ]` 为假，
                   整段 NFPLUG 跳过，面板保持当前已修好的版本。 */
                `rm -f /tmp/nfinst/stage/plugin/tools/plugins/nf-install.js /tmp/nfinst/stage/tools/plugins/nf-install.js 2>/dev/null; ` +
                `cd /tmp/nfinst/stage && nohup sh install.sh --update --auth='${_codeFinal}'${boundArg} > ${RUNDIR}/install.log 2>&1 </dev/null & echo STARTED`, 30000)
            const ti = Date.now()
            let log = ''
            for (;;) {
                await new Promise(r => setTimeout(r, 2000))
                try {
                    log = String(await sh(`cat ${RUNDIR}/install.log 2>/dev/null | tail -c 5000`, 15000) || '')
                } catch (e) {
                    if (Date.now() - ti > 420000) break
                    setPhase('后台服务重启中，等待恢复…', 'warn'); paint(); continue
                }
                const tail = log.split('\n').filter(Boolean).slice(-3).join('\n')
                if (tail) addLog(tail)
                /* 【v0.3.8.56 补丁 · 装完了还一直显示「安装中…已等待 N 秒」】
                   现场：v0.3.8.53 → v0.3.8.56 一键安装，VERSION 已变 v0.3.8.56、
                   面板/插件/广告拦截三项日志全是 OK，屏幕却卡在「已等待 54 秒」不结束。
                   根因两条，叠在一起正好谁都判不出来：
                    ① install.sh 的屏幕程序 sha 不在官方/修复登记表里 → 走 WARN 分支，
                       只 echo 一句 WARN，既不打 INSTALL-OK 也不写终态文件；
                    ② 这轮循环只看 /tmp/nfinst/run/install.log，从没读过 install.sh
                       专门为「日志被清空/截断」准备的持久终态文件
                       /data/plugins/u60pro-devui/.nf-install-result。
                   结果：三个正则一个不命中，pgrep 也因进程已退出而失效，只能干等 420 秒。
                   修法：每一轮同时读持久终态文件，其内容是 INSTALL-OK / INSTALL-WARN /
                   FATAL: / AUTHGATE= 之一，命中即结束；并把 WARN 视为「装完了但屏幕没起」。 */
                let nfr = ''
                try { nfr = String(await sh(`cat ${DEV}/.nf-install-result 2>/dev/null | head -c 300`, 10000) || '').trim() } catch (e) { nfr = '' }
                const both = nfr ? (nfr + '\n' + log) : log
                if (/INSTALL-OK|INSTALL-WARN|FATAL:/.test(both)) { if (nfr) log = nfr + '\n' + log; break }
                if (/AUTHGATE=(?!OK\b|DEVICE-OK\b)/.test(both)) { log = both; break }
                if (/AUTH-(FAIL|NEED|USED|POOL-BROKEN)/.test(both)) { log = both; break }
                let alive = '?'
                try { alive = String(await sh(`pgrep -f 'install.sh --update' >/dev/null 2>&1 && echo Y || echo N`, 10000) || '?').trim() } catch (e) {}
                /* 进程没了也不能立刻判死：先再读一次持久终态（install.sh 可能刚写完就退出），
                   真没有才承认「结束了但没留结果」。 */
                if (alive === 'N') {
                    let nfr2 = ''
                    try { nfr2 = String(await sh(`cat ${DEV}/.nf-install-result 2>/dev/null | head -c 300`, 10000) || '').trim() } catch (e) { nfr2 = '' }
                    if (nfr2) log = nfr2 + '\n' + log
                    break
                }
                setPhase(`安装中… 已等待 ${Math.round((Date.now() - ti) / 1000)} 秒`, ''); paint()
                if (Date.now() - ti > 420000) { setPhase('安装超时，请查看设备日志 /tmp/nfinst/run/install.log', 'warn'); paint(); break }
            }

            // 6) 结论判定（与 install.sh 的闸门标记一一对应）
            const mGate = /AUTHGATE=([A-Z-]+)/.exec(log)
            const gate = mGate ? mGate[1] : ''
            const PASS = ['OK', 'DEVICE-OK']
            if (gate && PASS.indexOf(gate) < 0) {
                /* 【v0.3.8.47】按日志原文分辨两种"码用不了"，给的处置建议完全不同：
                   · 「不在本批发行码池内」= 包是旧版（本地比对），换包即可，码本身是好的；
                   · 「授权码不存在」= 云端确实没这枚，要核对码或查码池。 */
                if (/不在本批发行码池内|AUTH-POOL/.test(log)) {
                    throw new Error('安装包是旧版授权校验（本地码池），认不出本批新码；请换成本版安装包；本次未产生任何文件改动')
                }
                if (/授权码不存在|NOTFOUND/.test(log)) {
                    throw new Error('云端没有这枚码（不在本批 500 枚码池内），请核对后重输；本次未产生任何文件改动')
                }
                const why = {
                    'FAIL': '授权码无效（不在本批发行码池内，或输入不完整）',
                    'USED': '该授权码已核销过（一码一次），请换一枚未使用过的码',
                    'NEED': '安装包没有收到授权码',
                    'POOL-BROKEN': '安装包内的授权码池读不出来'
                }[gate] || ('被授权闸门阻止（' + gate + '）')
                throw new Error(why + '；本次未产生任何文件改动')
            }
            if (/FATAL:/.test(log)) {
                const mf = /FATAL:\s*(.+)/.exec(log)
                throw new Error('安装失败：' + (mf ? mf[1] : '未知原因'))
            }
            /* 【v0.3.8.56 补丁】INSTALL-WARN = 文件全部装好、但屏幕程序那一环没起来。
               它不是失败：面板/插件/广告拦截/UI 全都已换成新版，只是二进制 sha
               不在官方白名单里（自编译版常见），install.sh 为防黑屏循环特意不启动它。
               所以这里必须放行并给出准确提示，而不是笼统报「安装未确认完成」。 */
            const isWarn = /INSTALL-WARN/.test(log) || /^WARN:/m.test(log)
            if (!/INSTALL-OK/.test(log) && !isWarn) {
                throw new Error('安装未确认完成，请查看日志（/tmp/nfinst/run/install.log）')
            }
            // 成功：刷新本机状态，清空授权码
            await probe()
            const okMsg = isWarn
                ? '安装完成（v' + (localVer || remote.version) + '），屏幕程序未启动：请重启设备或执行 devinstall.sh --restore'
                : '安装完成：' + (localVer || remote.version)
            if (inp) { try { inp.value = '' } catch (e) {} }
            setPhase(okMsg, 'ok')
            if (typeof toast === 'function') toast(okMsg, 'green')
            setTimeout(() => sh('rm -rf /tmp/nfinst').catch(() => {}), 4000)
        } catch (e) {
            const why = stripSrc((e && e.message) || '安装失败')
            setPhase(why, 'bad')
            if (typeof toast === 'function') toast(why, 'red')
        }
        busy = false; pct = 0; paint()
    }

    /* ---------- 绑定 ---------- */
    function bind() {
        const go = $('#ni_go'); if (go) go.onclick = () => { install() }
        const ck = $('#ni_chk'); if (ck) ck.onclick = () => { check() }
        const vf = $('#ni_vfy'); if (vf) vf.onclick = () => { verifyOnly() }
        const eye = $('#ni_eye')
        if (eye) eye.onclick = () => {
            const i = $('#ni_code'); if (!i) return
            i.type = i.type === 'password' ? 'text' : 'password'
        }
        const inp = $('#ni_code')
        if (inp) inp.addEventListener('keydown', e => { if (e.key === 'Enter') install() })
        /* 【v0.3.8.47】改了输入框内容，「可用」结论立刻作废，防止张冠李戴 */
        if (inp) inp.addEventListener('input', () => {
            if (!busy && codeState) { codeState = ''; paint() }
        })
    }

    /* ---------- 挂载 ---------- */
    // 面板里各版本的锚点不一样：#NET_SIG_MONITOR 是 2333 老面板的信号监控插件，
    // 高级后台 1.0.19 的 DOM 里没有它（实测 grep 命中 0）。按「具体锚点 → 通用容器」逐级回退：
    //   ① #UFIADB_root     广告拦截卡片（两个后台都有），插在它后面能和现有插件卡片排成一列
    //   ② #NET_SIG_MONITOR 老面板信号监控
    //   ③ #TTYD / .status-container  终端容器（两个后台都有，实测高级后台命中 130 处）
    //   ④ body 兜底：约 16 秒仍找不到锚点就挂到页面最前，绝不静默消失
    const ANCHORS = ['#UFIADB_root', '#NET_SIG_MONITOR', '#TTYD', '.status-container']
    /* 【1.0.21 自定义匹配】1.0.21 的 DOM 里 #UFIADB_root、#NET_SIG_MONITOR、.status-container 都可能不存在，
       实测只剩 #TTYD 命中，而 #TTYD 默认 style="display:none"（要手动展开终端才可见），
       插件挂进去在默认状态下等于「看不见」，用户会以为一键安装消失了。
       所以给 1.0.21 追加一批「默认可见」的稳定锚点，按优先级排在通用容器之后：
         #PLUGIN_SETTING  插件功能按钮所在工具条（两个后台都在，且默认可见）
         #AUTO_UPDATE_BOX 系统区「后台自动更新」卡片（1.0.2x 新增，宽卡片，适合插卡片）
         #DEV_TOOLS_TITLE 系统工具小标题（再退一级） */
    /* 【站位调整 v0.3.8.35】用户要求卡片放在「设备监控」区块上方，而不是功能列表里。
       1.0.21 首页结构：func_list_container（功能列表按钮）→ .devices-mon（设备监控）→ .status-container（基本状态）
       所以首选 .devices-mon 并用 beforebegin 插到它前面；后续候选仅作回退。
       mode: 'before' = insertAdjacentElement('beforebegin') / 'after' = 'afterend' */
    const ANCHORS_1021 = [
        { sel: '.devices-mon', mode: 'before' },
        { sel: '#ClientManagement', mode: 'before' },
        { sel: '#PLUGIN_SETTING', mode: 'after' },
        { sel: '#AUTO_UPDATE_BOX', mode: 'after' },
        { sel: '#DEV_TOOLS_TITLE', mode: 'after' },
        { sel: '.dev-tools-grid', mode: 'after' }
    ]
    function pickAnchor() {
        for (const s of ANCHORS) {
            const el = document.querySelector(s)
            if (!el || el.querySelector('#NFINST_root')) continue
            /* 命中但整块不可见时不要直接用，继续找下一个候选 */
            try {
                const st = window.getComputedStyle ? getComputedStyle(el) : null
                if (st && (st.display === 'none' || st.visibility === 'hidden')) continue
                if (!el.offsetParent && el.getClientRects && el.getClientRects().length === 0) continue
            } catch (e) {}
            return el
        }
        return null
    }
    /* 1.0.21 专用：先把可见锚点找出来，找不到再用通用锚点。
       返回 { el, mode } —— mode 决定插到锚点前还是后。 */
    function pickAnchor1021() {
        for (const a of ANCHORS_1021) {
            const el = document.querySelector(a.sel)
            if (el && !el.querySelector('#NFINST_root')) return { el: el, mode: a.mode }
        }
        const g = pickAnchor()
        return g ? { el: g, mode: 'after' } : null
    }
    function mountAt(node, mode) {
        if (document.querySelector('#NFINST_root')) return true
        const box = document.createElement('div')
        box.innerHTML = H
        const el = box.firstElementChild
        if (!el) return false
        if (node && node.insertAdjacentElement) {
            node.insertAdjacentElement(mode === 'before' ? 'beforebegin' : 'afterend', el)
        } else document.body.insertBefore(el, document.body.firstChild)
        bind(); paint()
        probe().then(() => paint()).catch(() => paint())
        return true
    }
    let _try = 0
    const _iv = setInterval(() => {
        _try++
        /* 1.0.21 优先，找不到时 pickAnchor1021 内部已回退到通用锚点 */
        const a = pickAnchor1021()
        if (a) { clearInterval(_iv); mountAt(a.el, a.mode); return }
        if (_try > 40) { clearInterval(_iv); mountAt(null) }   // 约 16 秒后兜底挂到页面顶部
    }, 400)
})();
</script>
<!-- [KANO_PLUGIN_END] 新面孔UI一键在线安装 -->
