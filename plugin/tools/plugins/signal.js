<!-- [KANO_PLUGIN_START] 设备监控大屏 -->
<script>
(async () => {
    const PLUGIN_NAME = '设备监控'
        const VERSION = 'v7.09'
    const AUTHOR = '小陌言'
    const LOG = (...a) => console.log(`[${PLUGIN_NAME}]`, ...a)

    // ========== 防重注入 + 自动升级替换 ==========
    const ROOT_ID = 'NET_SIG_MONITOR'
    const existing = document.getElementById(ROOT_ID)
    if (existing) {
        if (existing.dataset && existing.dataset.version === VERSION) {
            LOG(`已是 ${VERSION}，跳过重复加载`)
            return
        }
        existing.remove()
    }
    try {
        let legacyFound = false   // v6.88：仅真实清理到残留时才打"检测到旧版"日志（与 v6.81 线同源）
        ['NS_BOX', 'REALTIME_MONITOR'].forEach(id => {
            const old = document.getElementById(id)
            if (old) { old.remove(); legacyFound = true }
        })
        document.querySelectorAll('style').forEach(s => {
            if (s.textContent && (s.textContent.indexOf('.rm-card') >= 0 || s.textContent.indexOf('NS_carriers') >= 0 || s.textContent.indexOf('NET_SIG') >= 0 || s.textContent.indexOf('NSM_') >= 0)) {
                s.remove(); legacyFound = true
            }
        })
        document.querySelectorAll('[id^="NSM_"]').forEach(el => { el.remove(); legacyFound = true })
        const oldModal = document.getElementById('NSM_nw_modal')
        if (oldModal) { oldModal.remove(); legacyFound = true }
        if (legacyFound) LOG('检测到旧版残留，已移除并升级到 ' + VERSION)
    } catch (e) { console.warn('[设备监控] 升级替换警告:', e) }

    // ========== 全局自诊断 ==========
    try { await main() }
    catch (e) {
        console.error('[设备监控] 致命错误:', e)
        try {
            const d = document.createElement('div')
            d.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:99999;background:#7a1a1a;color:#fff;padding:12px 16px;font-size:13px;font-family:monospace;line-height:1.6;word-break:break-all;'
            d.textContent = '❌ [设备监控] 加载失败: ' + (e && e.message || e)
            document.body.appendChild(d)
        } catch (e2) {}
    }

    async function main() {
        // ========== 底层执行 shim ==========
        // 注意：此 shim 定义在 signedFetch 之前，用延迟引用在调用时取签名函数
        // v6.85 P0 修复：guard 由「不存在才定义」改为「现有实现无签名标记则覆盖」。
        // 原写法在旧版插件（v6.77/6.78 等，无签名 shim）已注入的同页面升级场景下，
        // 会因 window.runShellWithRoot 已存在而跳过定义，导致新后台 run_shell 全部 401，
        // shell 通道（WiFi 控制器/系统采集/AT 兜底）整体失效且永不自愈。
        const _nsmSignedShim = async (cmd, timeoutMs = 30000) => {
            try {
                const base = (typeof KANO_baseURL !== 'undefined' && KANO_baseURL) ? KANO_baseURL : '/api'
                const headers = { 'Content-Type': 'application/json' }
                if (typeof common_headers !== 'undefined' && common_headers) {
                    Object.assign(headers, common_headers)
                    headers['Content-Type'] = 'application/json'
                }
                // 优先走签名 fetch（window.__kanoSignedFetch 在 signedFetch 定义后挂载）
                const _doFetch = window.__kanoSignedFetch || fetch
                // v6.87 修复：兑现 signedFetch 注释承诺——长调用传 __timeoutMs 放宽前端超时。
                // 此前 atScript 首轮全列表探测最坏 ~42s，而 signedFetch 默认 12s 就 abort，
                // 兜底通道在慢端口设备上必然跑不完即被掐断（atFailCount 连续累计→熔断 5 分钟）。
                // 前端超时取「后端 timeout + 3s 缓冲」，不封顶——外层 sh() 的 Promise.race
                // 兜底用的就是同一个 t，fetch 比 t 略晚 abort 才能保证后端先超时/完成；
                // 若封顶（如 60s）会把 wifiSetIface 的 230s 长等待提前掐断、误报失败。
                const _timeoutMs = Number(timeoutMs) || 30000
                const res = await _doFetch(`${base}/run_shell`, {
                    method: 'POST', headers,
                    body: JSON.stringify({ cmd: String(cmd), timeout: _timeoutMs }),
                    __timeoutMs: _timeoutMs + 3000
                })
                if (!res.ok) return { success: false, content: `HTTP ${res.status}` }
                const t = await res.text()
                try { const d = JSON.parse(t); return { success: !!d.success, content: d.content || '' } }
                catch (e) { return { success: false, content: '解析失败: ' + t.slice(0, 100) } }
            } catch (e) { return { success: false, content: String(e && e.message || e) } }
        }
        _nsmSignedShim.__nsmSigned = true   // 标记：本 shim 走签名头，与旧版无签名 shim 区分
        if (!(typeof window.runShellWithRoot === 'function' && window.runShellWithRoot.__nsmSigned)) {
            window.runShellWithRoot = _nsmSignedShim
            LOG(`runShellWithRoot 已接管（签名版 ${VERSION}）`)
        }
        const sh = (cmd, t) => {
  // 前端超时兜底：即使后端 shell 挂住，也在 t 毫秒后返回失败
  return Promise.race([
    window.runShellWithRoot(cmd, t),
    new Promise(resolve => setTimeout(() => resolve({ success: false, content: '(前端超时)' }), t || 15000))
  ])
}

        // ========== 【适配新版后台】手动签名 fetch（不依赖页面拦截器） ==========
        // 新版 /api/* 需 kano-t/kano-sign/X-Device-Token/Authorization 四头。
        // 页面未对自定义头部注入脚本包装 window.fetch，必须自行实现 §2.2 签名算法。
        const KANO_SECRET = 'minikano_kOyXz0Ciz4V7wR0IeKmJFYFQ20jd'
        // ---- 纯 JS MD5（Web Crypto 不支持 MD5，仅用于 HMAC-MD5 签名）。经对拍验证 ----
        const _md5 = (() => {
            const S = [7,12,17,22,7,12,17,22,7,12,17,22,7,12,17,22,5,9,14,20,5,9,14,20,5,9,14,20,5,9,14,20,4,11,16,23,4,11,16,23,4,11,16,23,4,11,16,23,6,10,15,21,6,10,15,21,6,10,15,21,6,10,15,21]
            const K = []; for (let i = 0; i < 64; i++) K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) >>> 0
            const rol = (x, n) => (((x << n) | (x >>> (32 - n)))) >>> 0
            return (bytes) => {
                // 填充：append 0x80，再补 0 到 len%64==56，最后 8 字节小端位长
                const msg = bytes.slice(); msg.push(0x80)
                while (msg.length % 64 !== 56) msg.push(0)
                // 位长用两个 32 位表示，避免 JS 位移 mod32 陷阱（消息远小于 2^32 位，高 32 位恒 0）
                const lo = (bytes.length * 8) >>> 0
                msg.push(lo & 0xff, (lo >>> 8) & 0xff, (lo >>> 16) & 0xff, (lo >>> 24) & 0xff, 0, 0, 0, 0)
                let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476
                for (let off = 0; off < msg.length; off += 64) {
                    const M = []
                    // 字序：小端；>>>0 转无符号防止 <<24 产生负数
                    for (let i = 0; i < 16; i++) M[i] = ((msg[off + i*4]) | (msg[off + i*4+1] << 8) | (msg[off + i*4+2] << 16) | (msg[off + i*4+3] << 24)) >>> 0
                    let A = a0, B = b0, C = c0, D = d0
                    for (let i = 0; i < 64; i++) {
                        let F, g
                        if (i < 16) { F = (B & C) | (~B & D); g = i }
                        else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16 }
                        else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16 }
                        else { F = C ^ (B | ~D); g = (7 * i) % 16 }
                        F = (F + A + K[i] + M[g]) >>> 0
                        A = D; D = C; C = B
                        B = (B + rol(F, S[i])) >>> 0
                    }
                    a0 = (a0 + A) >>> 0; b0 = (b0 + B) >>> 0; c0 = (c0 + C) >>> 0; d0 = (d0 + D) >>> 0
                }
                const out = []
                ;[a0, b0, c0, d0].forEach(w => { for (let i = 0; i < 4; i++) out.push((w >>> (i * 8)) & 0xff) })
                return out
            }
        })()
        const _utf8 = (s) => Array.from(new TextEncoder().encode(s))
        const _hmacMd5 = (keyBytes, msgBytes) => {
            const Kb = keyBytes.length > 64 ? _md5(keyBytes) : keyBytes.slice()
            while (Kb.length < 64) Kb.push(0)
            const ipad = Kb.map(b => b ^ 0x36), opad = Kb.map(b => b ^ 0x5c)
            return _md5(opad.concat(_md5(ipad.concat(msgBytes))))
        }
        // ---- 纯 JS SHA-256（HTTP 非安全上下文下浏览器 WebCrypto 不可用，必须纯软件实现）----
        // 标准 FIPS 180-4 实现，输入字节数组，输出字节数组（同步）
        const _sha256 = (() => {
            const K = [
                0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
                0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
                0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
                0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
                0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
                0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
                0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
                0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]
            const rotr = (x, n) => ((x >>> n) | (x << (32 - n))) >>> 0
            return (bytes) => {
                // 预填充
                const msg = bytes.slice()
                const bitLenLo = (bytes.length * 8) >>> 0
                const bitLenHi = Math.floor(bytes.length / 0x20000000) >>> 0
                msg.push(0x80)
                while (msg.length % 64 !== 56) msg.push(0)
                msg.push((bitLenHi >>> 24) & 0xff, (bitLenHi >>> 16) & 0xff, (bitLenHi >>> 8) & 0xff, bitLenHi & 0xff,
                         (bitLenLo >>> 24) & 0xff, (bitLenLo >>> 16) & 0xff, (bitLenLo >>> 8) & 0xff, bitLenLo & 0xff)
                let h0=0x6a09e667,h1=0xbb67ae85,h2=0x3c6ef372,h3=0xa54ff53a,h4=0x510e527f,h5=0x9b05688c,h6=0x1f83d9ab,h7=0x5be0cd19
                const w = new Array(64)
                for (let off = 0; off < msg.length; off += 64) {
                    for (let i = 0; i < 16; i++) w[i] = ((msg[off+i*4]<<24)|(msg[off+i*4+1]<<16)|(msg[off+i*4+2]<<8)|msg[off+i*4+3])>>>0
                    for (let i = 16; i < 64; i++) {
                        const s0 = (rotr(w[i-15],7) ^ rotr(w[i-15],18) ^ (w[i-15]>>>3))>>>0
                        const s1 = (rotr(w[i-2],17) ^ rotr(w[i-2],19) ^ (w[i-2]>>>10))>>>0
                        w[i] = (w[i-16] + s0 + w[i-7] + s1)>>>0
                    }
                    let a=h0,b=h1,c=h2,d=h3,e=h4,f=h5,g=h6,h=h7
                    for (let i = 0; i < 64; i++) {
                        const S1=(rotr(e,6)^rotr(e,11)^rotr(e,25))>>>0
                        const ch=((e&f)^(~e&g))>>>0
                        const t1=(h+S1+ch+K[i]+w[i])>>>0
                        const S0=(rotr(a,2)^rotr(a,13)^rotr(a,22))>>>0
                        const maj=((a&b)^(a&c)^(b&c))>>>0
                        const t2=(S0+maj)>>>0
                        h=g;g=f;f=e;e=(d+t1)>>>0;d=c;c=b;b=a;a=(t1+t2)>>>0
                    }
                    h0=(h0+a)>>>0;h1=(h1+b)>>>0;h2=(h2+c)>>>0;h3=(h3+d)>>>0;h4=(h4+e)>>>0;h5=(h5+f)>>>0;h6=(h6+g)>>>0;h7=(h7+h)>>>0
                }
                const out=[]
                ;[h0,h1,h2,h3,h4,h5,h6,h7].forEach(wd=>{out.push((wd>>>24)&0xff,(wd>>>16)&0xff,(wd>>>8)&0xff,wd&0xff)})
                return out
            }
        })()
        const _hex = (bytes) => bytes.map(b => b.toString(16).padStart(2, '0')).join('')
        // §2.2 签名：raw = "minikano"+METHOD+path+kano_t → HMAC-MD5 → 两段SHA256拼接 → 再SHA256 → hex（全同步）
        const _kanoSign = (method, path, t) => {
            const raw = _utf8('minikano' + method.toUpperCase() + path + t)
            const mac = _hmacMd5(_utf8(KANO_SECRET), raw)
            const s1 = _sha256(mac.slice(0, 8))
            const s2 = _sha256(mac.slice(8, 16))
            return _hex(_sha256(s1.concat(s2)))
        }
        // ---- 鉴权上下文：device_token（免鉴权接口取）+ Authorization（来自 common_headers 或免鉴权） ----
        // v7.09 P0 修复：原 _authCtx 快照缓存会把「登录前取到的空/旧 auth」冻结整个会话，
        // main.js 登录后原地更新 common_headers.authorization 也传不进缓存 → 持续 401。
        // 现改为 authToken 每次实时读，仅 device_token 缓存（免鉴权接口取，值稳定）。
        let _devTokenCache = ''
        const _getAuthCtx = async () => {
            const base = apiBase()
            let deviceToken = '', authToken = ''
            // common_headers 里若已有 Authorization/X-Device-Token（页面登录后注入），直接复用
            if (typeof common_headers !== 'undefined' && common_headers) {
                const ch = common_headers
                authToken = ch['Authorization'] || ch['authorization'] || ''
                if (!_devTokenCache) deviceToken = ch['X-Device-Token'] || ch['x-device-token'] || ''
            }
            if (_devTokenCache) deviceToken = _devTokenCache
            if (!authToken && typeof window.KANO_TOKEN === 'string' && window.KANO_TOKEN) {
                authToken = window.KANO_TOKEN
            }
            // 缺 device_token 时走免鉴权接口取
            if (!deviceToken) {
                try {
                    // v6.85 P0 修复：need_token 裸 fetch 加超时，挂起时不再卡死调用链
                    let done = false, j = null
                    if (typeof AbortController === 'function') {
                        const ctl = new AbortController()
                        const tmr = setTimeout(() => { try { ctl.abort() } catch (e) {} }, 8000)
                        try {
                            const r = await fetch(`${base}/need_token`, { method: 'GET', signal: ctl.signal })
                            if (r.ok) j = await r.json().catch(() => null)
                            done = true
                        } finally { clearTimeout(tmr) }
                    }
                    if (!done) {
                        const r = await fetch(`${base}/need_token`, { method: 'GET' })
                        if (r.ok) j = await r.json().catch(() => null)
                    }
                    if (j) deviceToken = j.device_token || ''
                } catch (e) { LOG('need_token 获取失败:', e && e.message) }
            }
            _devTokenCache = deviceToken
            return { deviceToken, authToken }
        }
        // 签名 fetch：对每个请求重算 kano-t / kano-sign（签名只用不含 query 的 path）
        // v6.85 P0 修复①：统一超时——所有走 signedFetch 的 API 调用（goform 轮询/全量发现/
        //   /api/AT/run_shell 等）此前均无超时，后端挂起时 Promise 永久 pending，refreshing
        //   锁卡死、面板数据永久停滞。现默认 12s 超时，executeAT 等长调用经 __timeoutMs 放宽。
        //   AbortController 不可用的老 WebView 自动退回无超时（与旧行为一致）。
        // v6.85 P0 修复②：401 自愈——device_token/Authorization 失效后原实现缓存永不刷新，
        //   所有请求持续 401 直到手动刷新页面。现检测到 401 时清空 _authCtx 并重取 token
        //   重算签名，仅重试一次（__retried 防循环）。
        const signedFetch = async (url, opts = {}) => {
            const method = (opts.method || 'GET').toUpperCase()
            let path
            try { path = new URL(url, location.origin).pathname } catch (e) { path = url.split('?')[0] }
            const t = String(Date.now())
            const sign = await _kanoSign(method, path, t)
            const ctx = await _getAuthCtx()
            const headers = Object.assign({}, opts.headers || {})
            // v7.09 P0 修复②（重复头）：调用方常把 common_headers（含小写 authorization/
            // x-device-token）预展开进 headers，此处再按大写键设一次——JS 对象键区分
            // 大小写，两个键共存，fetch 发送时合并成 "值, 值" 重复头 → 后端 bad credential
            // 401。发送前剥掉任意大小写的旧键，统一由 ctx 注入单值。
            for (const k of Object.keys(headers)) {
                const lk = k.toLowerCase()
                if (lk === 'authorization' || lk === 'x-device-token') delete headers[k]
            }
            headers['kano-t'] = t
            headers['kano-sign'] = sign
            if (ctx.deviceToken) headers['X-Device-Token'] = ctx.deviceToken
            if (ctx.authToken) headers['Authorization'] = ctx.authToken

            const timeoutMs = opts.__timeoutMs || 12000
            let signal = opts.signal || null, timer = null
            if (typeof AbortController === 'function' && !opts.signal) {
                const ctl = new AbortController()
                timer = setTimeout(() => { try { ctl.abort() } catch (e) {} }, timeoutMs)
                signal = ctl.signal
            }
            let res
            try {
                const fetchOpts = Object.assign({}, opts)
                delete fetchOpts.__timeoutMs
                delete fetchOpts.__retried
                if (signal) fetchOpts.signal = signal
                res = await fetch(url, Object.assign({}, fetchOpts, { headers }))
            } finally {
                if (timer) clearTimeout(timer)
            }
            // 401 自愈：清缓存 → 重取 token → 重算签名（kano-t 已变）重试一次
            // v6.87 修复：重试前剥离旧 opts.signal。旧 signal 的 AbortController 计时器
            // 已在上一轮 finally 中 clearTimeout，若原样带入，重试分支检测到 opts.signal
            // 存在便不再新建超时控制器——重试请求将完全失去前端超时保护；一旦重试时
            // 后端恰好挂起，fetch 永久 pending → refreshing 锁永不释放（v6.85 P0①同源场景）。
            if (res && res.status === 401 && !opts.__retried) {
                LOG('收到 401，重置鉴权上下文并重试一次')
                _devTokenCache = ''
                const retryOpts = Object.assign({}, opts, { __retried: true })
                delete retryOpts.signal   // 剥离旧 signal，使重试走新建 AbortController 超时路径
                return signedFetch(url, retryOpts)
            }
            return res
        }
        // 挂载到 window，供前面的 runShellWithRoot shim 延迟引用
        window.__kanoSignedFetch = signedFetch

        const wait = (ms = 100) => new Promise(r => setTimeout(r, ms))
        // 【适配新版后台】UFI_DATA 在新版中字段不保证存在（文档§3：字段可能因设备/datad版本缺失），
        // 等待带超时 + 存在性双重判断，避免空转3秒
        {
            let _w = 0
            while (typeof UFI_DATA === 'undefined') {
                if (_w >= 300) { LOG('UFI_DATA 未就绪（3秒），跳过等待继续渲染'); break }
                await wait(); _w += 100
            }
        }
        const toast = (msg, color, t) => {
            try { if (typeof createToast === 'function') createToast(msg, color || '', t || 3000); else console.log('[toast]', msg) }
            catch (e) { console.log('[toast]', msg) }
        }
        // v6.93：带宽明细居中弹窗——title 悬停在触摸屏上不可用（无 hover），
        // 点击带宽徽章后屏幕居中弹出明细卡片，5 秒自动淡出，右上角 × 可立即关闭。
        // 配色对齐带宽胶囊（深蓝底/蓝字/蓝描边）；明细为频段级行「5G N41：100MHz」
        // （5G 蓝 / 4G 绿，与载波卡片语义一致），整体居中布局。自包含实现（不依赖
        // createToast），单例复用 + 内容 key 缓存：数据不变时不重建 DOM 只重置计时器；
        // × 节点终身单例、监听器只绑一次，innerHTML 重建后重新挂载同一节点。
        // 定时器句柄挂弹窗元素上，面板被移除时节点连同句柄/× 监听器一并被 GC，无泄漏。
        const escBw = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))
        const showBwDetail = (totalText, rows) => {
            try {
                let box = document.getElementById('NSM_bw_pop')
                if (!box) {
                    box = document.createElement('div')
                    box.id = 'NSM_bw_pop'
                    box.style.cssText = 'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);z-index:99998;background:rgba(21,40,66,0.95);color:#93c5fd;border:1px solid rgba(96,165,250,0.4);border-radius:14px;padding:16px 22px 12px;font-size:12px;font-weight:600;text-align:center;box-shadow:0 8px 32px rgba(0,0,0,0.45);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);max-width:86vw;transition:opacity .35s;opacity:0;pointer-events:none'
                    document.body.appendChild(box)
                }
                // 单例复用：清掉旧计时器与淡出状态，重弹
                if (box.__hideTimer) { clearTimeout(box.__hideTimer); box.__hideTimer = null }
                const list = Array.isArray(rows) ? rows : []
                // 内容 key 缓存：数据没变就不重建 DOM（只重置计时器重启动画）
                const key = String(totalText) + '|' + list.map(r => r.net + r.band + (r.bw == null ? '-' : r.bw) + (r.est ? '~' : '')).join(';')
                if (box.__bwKey !== key) {
                    box.__bwKey = key
                    // v6.93：整体居中布局——标题大字居中，分隔线短横居中，明细行居中加大
                    box.innerHTML =
                        '<div style="font-size:11px;opacity:.7;margin-bottom:2px">总带宽</div>' +
                        '<div style="font-size:17px;color:#dbeafe;font-weight:800;line-height:1.5;margin-bottom:9px">' + escBw(totalText) + '</div>' +
                        '<div style="width:44px;height:2px;background:linear-gradient(90deg,transparent,rgba(96,165,250,0.6),transparent);margin:0 auto 9px;border-radius:1px"></div>' +
                        (list.length ? list.map(r => {
                            const netColor = r.net === '5G' ? '#60a5fa' : '#4ade80'
                            const bwText = (r.bw == null || r.bw === '') ? '--' : ((r.est ? '~' : '') + r.bw + 'MHz')
                            return '<div style="line-height:2.2;font-size:13px">' +
                                '<span style="color:' + netColor + '">' + (r.net === '5G' ? '5G' : '4G') + '</span>' +
                                '<span style="color:#e2e8f0;margin:0 4px">' + escBw(r.band) + '</span>' +
                                '<span style="color:rgba(226,232,240,0.45);margin:0 5px">:</span>' +
                                '<span style="color:#bfdbfe;font-weight:700">' + bwText + '</span></div>'
                        }).join('') : '<div style="opacity:.55;line-height:2">暂无载波明细</div>') +
                        (list.some(r => r.est) ? '<div style="margin-top:6px;font-size:10px;opacity:.5">~为估算值</div>' : '')
                    // × 终身单例：首次创建并绑定一次关闭监听；innerHTML 重建后重新挂载
                    // v6.93：圆形毛玻璃按钮（带边框/内阴影，悬停视觉更精致）
                    if (!box.__xEl) {
                        const xEl = document.createElement('span')
                        xEl.id = 'NSM_bw_pop_x'
                        xEl.textContent = '×'
                        xEl.style.cssText = 'position:absolute;top:10px;right:10px;pointer-events:auto;cursor:pointer;width:22px;height:22px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:13px;line-height:1;font-weight:700;color:#bfdbfe;background:rgba(96,165,250,0.12);border:1px solid rgba(96,165,250,0.35);box-shadow:inset 0 1px 2px rgba(0,0,0,0.2)'
                        xEl.addEventListener('click', (ev) => {
                            ev.stopPropagation()
                            if (box.__hideTimer) { clearTimeout(box.__hideTimer); box.__hideTimer = null }
                            box.style.opacity = '0'
                        })
                        box.__xEl = xEl
                    }
                    box.appendChild(box.__xEl)
                }
                box.style.opacity = '0'
                // 强制重排以重启动画（连续点击场景）
                void box.offsetWidth
                box.style.opacity = '1'
                box.__hideTimer = setTimeout(() => {
                    box.style.opacity = '0'
                    box.__hideTimer = null
                }, 5000)
            } catch (e) { console.log('[bw-detail]', totalText) }
        }
        // ========== goform 数据 ==========
        // 函数声明提升：_getAuthCtx() 在插件较早的初始化路径里也会调用，避免 TDZ
        function apiBase() {
            return (typeof KANO_baseURL !== 'undefined' && KANO_baseURL) ? KANO_baseURL : '/api'
        }
        // 主循环轮询字段（含 net_select：网络制式当前模式，免登录读取）
        // v7.04：新增 ltecasig（LTE CA 辅载波信号数据，与 lteca 配对使用）
        // v7.03：新增 LTE CA 变体字段名（适配版为显式字段请求模式，pick 的所有候选
        //        字段名都必须在请求列表中，否则 goform 不会返回、解析永远 miss）
        const NP_CMDS = 'network_type,network_signalbar,network_provider_fullname,network_provider,nr5g_status,net_select,realtime_rx_thrpt,realtime_tx_thrpt,day_rx_bytes,day_tx_bytes,month_rx_bytes,month_tx_bytes,lte_rsrp,lte_rsrq,lte_rssi,Lte_bands,Lte_fcn,Lte_pci,Lte_snr,Lte_bands_widths,lteca,ltecasig,LteCaSig,LTECA,lteca_state,lte_ca_state,wan_lte_ca,lte_ca,Lte_CA,LTE_CA,lteca_info,LteCaInfo,ca_state,CA_State,ca_info,CaInfo,lte_scell,Lte_Scell,lte_scell_info,LTE_Scell,scell_info,SCell_Info,secondary_cell,SecondaryCell,lte_agg,LTE_Agg,lte_aggregation,ca,CA,Z5g_rsrp,nr_rsrq,nr_rssi,Nr_bands,Nr_fcn,Nr_pci,Nr_snr,Nr_bands_widths,nrca,qci,lte_qci,nr_qci,lte_ambr_dl,lte_ambr_ul,nr_ambr_dl,nr_ambr_ul,ambr_dl,ambr_ul,ambr_dl_ext,ambr_ul_ext,subscrib_dl,subscrib_ul,contract_dl,contract_ul,qos_dl,qos_ul,data_rate_dl,data_rate_ul,dl_ambr,ul_ambr'
        const goformGetAll = async () => {
            // 【适配新版后台】显式字段请求（旧版后台对"不带cmd取全量"返回空/失败，必须带cmd）
            const headers = {}
            if (typeof common_headers !== 'undefined' && common_headers) {
                Object.assign(headers, common_headers)
                delete headers['Content-Type']
            }
            const res = await signedFetch(`${apiBase()}/goform/goform_get_cmd_process?isTest=false&cmd=${NP_CMDS}&_=${Date.now()}`, { headers })
            if (!res.ok) throw new Error(`HTTP ${res.status}`)
            return await res.json()
        }
        // v6.87 清理：移除未被调用的 goformSet 死代码（v6.79 线同源遗留）。
        // 网络制式切换实际走 UFI 页面 login/postData 通道（见 setNetworkMode），
        // 未来若需恢复，按 signedFetch 风格重写即可（自带 12s 超时与 401 自愈）。

        const rawGet = (d, key) => {
            if (!d) return undefined
            if (d[key] !== undefined && d[key] !== '' && d[key] !== null) return d[key]
            const lc = key.toLowerCase()
            if (d[lc] !== undefined && d[lc] !== '' && d[lc] !== null) return d[lc]
            const uc = key.toUpperCase()
            if (d[uc] !== undefined && d[uc] !== '' && d[uc] !== null) return d[uc]
            return undefined
        }
        const pick = (d, ...keys) => {
            for (const k of keys) { const v = rawGet(d, k); if (v !== undefined) return v }
            return undefined
        }
        // ========== HTML 转义 ==========
        // 注意：双引号必须转义为 " —— 接入设备名(dhcp.leases hostname)由用户填写，
        // 未转义的引号会破坏属性上下文（如 renderDevices 里的 div），造成结构错乱/注入。
        const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

        // ========== 系统状态合批采集（2s 缓存） ==========
        const SYS_CMD = `
max=0; bt=0
for z in /sys/class/thermal/thermal_zone*; do
    t=$(cat "$z/type" 2>/dev/null)
    case "$t" in
        cpuss-*) v=$(cat "$z/temp" 2>/dev/null); [ -n "$v" ] && [ "$v" -gt "$max" ] 2>/dev/null && max=$v ;;
        battery|battery_therm|bat-therm|battery-*) v=$(cat "$z/temp" 2>/dev/null); [ -n "$v" ] && [ "$v" -gt 0 ] 2>/dev/null && [ "$bt" -eq 0 ] && bt=$v ;;
    esac
done
[ "$max" -eq 0 ] && { v=$(cat /sys/class/thermal/thermal_zone16/temp 2>/dev/null); [ -n "$v" ] && max=$v; }
[ "$bt" -eq 0 ] && { v=$(cat /sys/class/thermal/thermal_zone39/temp 2>/dev/null); [ -n "$v" ] && bt=$v; }
echo "CT $max"
echo "BT $bt"
echo "BC $(cat /sys/class/power_supply/battery_zte/capacity_mbb 2>/dev/null || cat /sys/class/power_supply/battery/capacity 2>/dev/null)"
echo "BS $(cat /sys/class/power_supply/battery/status 2>/dev/null)"
for c in $(ls /sys/devices/system/cpu 2>/dev/null | grep -E '^cpu[0-9]+$'); do
    echo "F $c $(cat /sys/devices/system/cpu/$c/cpufreq/scaling_cur_freq 2>/dev/null)"
done
echo "G $(cat /sys/devices/system/cpu/cpu0/cpufreq/scaling_governor 2>/dev/null)"
echo "GA $(cat /sys/devices/system/cpu/cpu0/cpufreq/scaling_available_governors 2>/dev/null)"
echo "UP $(cut -d' ' -f1 /proc/uptime 2>/dev/null)"
awk '/^cpu[0-9]+/{print "S "$1" "$2+$3+$4+$5+$6+$7+$8" "$5+$6}' /proc/stat 2>/dev/null
echo "AR $(grep -c '0x2' /proc/net/arp 2>/dev/null)"
awk '$3=="0x2"{print "A "$1" "$4}' /proc/net/arp 2>/dev/null
lf=/tmp/dhcp.leases
[ -f "$lf" ] || lf=/var/lib/misc/dnsmasq.leases
[ -f "$lf" ] && awk '{print "L "$2" "$3" "$4}' "$lf" 2>/dev/null
echo "END"
`
        let sysCache = null, sysTime = 0
        const getSysStat = async (force) => {
            const now = Date.now()
            if (!force && sysCache && (now - sysTime) < 2000) return sysCache
            sysTime = now
            const r = await sh(SYS_CMD, 8000)
            const out = (r && r.success && r.content) || ''
            const st = {
                cpuTemp: '--', batTemp: '--',
                batCap: null, batStatus: '',
                freqs: {}, governor: '', governors: [], uptime: null,
                stat: {}, arpCount: 0, arpList: [], leases: {}
            }
            out.split('\n').forEach(line => {
                line = line.trim()
                if (!line) return
                if (line.startsWith('CT ')) { const v = parseInt(line.slice(3)); if (v > 0) st.cpuTemp = (v / 1000).toFixed(1) }
                else if (line.startsWith('BT ')) { const v = parseInt(line.slice(3)); if (v > 0) st.batTemp = (v / 1000).toFixed(1) }
                else if (line.startsWith('BC ')) { const v = parseInt(line.slice(3)); if (!isNaN(v)) st.batCap = v }
                else if (line.startsWith('BS ')) st.batStatus = line.slice(3).trim()
                else if (line.startsWith('F ')) { const m = line.match(/^F (cpu\d+) (\d+)$/); if (m) st.freqs[m[1]] = Math.round(parseInt(m[2], 10) / 1000) }
                else if (line.startsWith('G ') && !line.startsWith('GA ')) st.governor = line.slice(2).trim()
                else if (line.startsWith('GA ')) st.governors = line.slice(3).trim().split(/\s+/).filter(Boolean)
                else if (line.startsWith('UP ')) { const v = parseFloat(line.slice(3)); if (!isNaN(v)) st.uptime = v }
                else if (line.startsWith('S ')) { const m = line.match(/^S (cpu\d+) (\d+) (\d+)$/); if (m) st.stat[m[1]] = { total: +m[2], idle: +m[3] } }
                else if (line.startsWith('AR ')) { const v = parseInt(line.slice(3)); if (!isNaN(v)) st.arpCount = v }
                else if (line.startsWith('A ')) { const p = line.slice(2).split(/\s+/); if (p.length >= 2) st.arpList.push({ ip: p[0], mac: p[1].toLowerCase() }) }
                else if (line.startsWith('L ')) { const p = line.slice(2).split(/\s+/); if (p.length >= 3) st.leases[p[0].toLowerCase()] = { ip: p[1], name: p.slice(2).join(' ') } }
            })
            if (st.batTemp === '--') {
                try {
                    const bt = parseFloat(rawGet(typeof UFI_DATA !== 'undefined' ? UFI_DATA : null, 'battery_temperature'))
                    if (bt > 0) st.batTemp = (bt / 10).toFixed(1)
                } catch (e) {}
            }
            sysCache = st
            return st
        }

        // ========== AT 通道 v4：优先调用 /api/AT（与原版高级后台一致），失败退回 shell 直操作 ==========
        // 原版后台通过 /api/AT?command=... 发送 AT 命令，由后台服务统一处理端口和协议
        const executeAT = async (command) => {
            try {
                const base = apiBase()
                const headers = {}
                if (typeof common_headers !== 'undefined' && common_headers) Object.assign(headers, common_headers)
                // v6.87 补齐：executeAT 传 __timeoutMs（v6.85 注释承诺"executeAT 等长调用经
                // __timeoutMs 放宽"但从未实际传入）。AT 命令交互（探针+响应+解析）在慢
                // 模组上可能超过默认 12s，故放宽到 25s，超时返回 null 触发 shell 兜底。
                const res = await signedFetch(`${base}/AT?command=${encodeURIComponent(command)}&slot=0`, { headers, __timeoutMs: 25000 })
                if (!res.ok) return null
                const j = await res.json().catch(() => null)
                return j && j.result ? String(j.result) : null
            } catch (e) { return null }
        }

        // 解析 CGEQOSRDP 返回（与原版 parseCGEQOSRDP 完全一致）
        const parseCGEQOSRDP = (input) => {
            const match = input.match(/\+CGEQOSRDP:\s*(.+?)(?:\s*OK|$)/)
            if (!match) return null
            const parts = match[1].split(',').map(s => Number(s.trim()))
            if (parts.length < 8) return null
            return { qci: parts[1], amDl: parts[6], amUl: parts[7] }  // amDl/amUl 单位 kbps
        }

        // v7.03：解析 AT+QCAINFO 输出中的 LTE CA 辅载波（/api/AT 与 shell 双通道共用）
        // 返回格式：+QCAINFO: "PCC",<pci>,<arfcn>,<band>,<bw>,<rsrp>,<rsrq>,<sinr>,<rssi>,<unknown>
        //          +QCAINFO: "SCC",<pci>,<arfcn>,<band>,<bw>,<rsrp>,<rsrq>,<sinr>,<rssi>,<unknown>
        // 只提取 SCC 行作为辅载波（PCC 主载波信息已从 goform 主字段获取）
        const parseQcaInfo = (rawText, info) => {
            try {
                if (!rawText) return
                const sccLines = String(rawText).split(/[\r\n]+/).filter(l => /SCC/i.test(l))
                for (const line of sccLines) {
                    const m = line.match(/\+QCAINFO:\s*"SCC[^"]*",\s*(\d+),\s*(\d+),\s*(\d+),\s*([\d.]+),\s*(-?\d+),\s*(-?[\d.]+),\s*(-?[\d.]+)/i)
                    if (m) {
                        info.lteSCells.push({
                            type: 0, pci: m[1] || '',
                            band: 'B' + (m[3] || ''), arfcn: m[2] || '', bandwidth: m[4] || '',
                            rsrp: m[5] || null, rsrq: m[6] || null, sinr: m[7] || null,
                            rssi: null, isNR: false
                        })
                    }
                }
                if (info.lteSCells.length > 0) {
                    LOG('AT+QCAINFO 解析到 LTE 辅载波:', info.lteSCells.length, '个')
                }
            } catch (e) { LOG('QCAINFO 解析失败:', e) }
        }

        // Shell 方案（v6.80 重写）：端口自适应探测。原版只认 /dev/smd11，在 U60Pro 等
        // 新平台上没有该节点导致 AT 通道全挂、签约速率永远无数据。新版策略：
        //   缓存端口优先 → 全列表逐个探测（发 AT 等响应，而非只看节点是否存在）→
        //   仍无则临时停 port-bridge-atd 再探一轮并恢复；覆盖 ZTE 新平台 at_mdm/ttyUSB/mhi
        //   与老平台 smd；输出 ==PORT== / ==CGEQOSRDP== / ==CGEQOS== / ==STATE== 结构化段落。
        const atScript = () => `
exec 9>/tmp/kano-operator-at.lock 2>/dev/null
if command -v flock >/dev/null 2>&1; then
    flock -n 9 2>/dev/null || { echo '==STATE=='; echo ATBUSY; exit 0; }
fi
R=/tmp/nsm6_at.$$
R2=/tmp/nsm6_probe.$$
CACHE=/tmp/nsm6_port.cache
PORTS="/dev/at_mdm1 /dev/at_mdm0 /dev/ttyUSB4 /dev/ttyUSB3 /dev/ttyUSB2 /dev/ttyUSB1 /dev/ttyUSB0 /dev/mhi_DUN /dev/mhi_AT /dev/smd11 /dev/smd10 /dev/smd8 /dev/smd7 /dev/smd0"
WAS=0
cleanup() {
    exec 3>&- 2>/dev/null
    [ "$WAS" = 1 ] && /etc/init.d/port-bridge-atd start >/dev/null 2>&1
    rm -f "$R" "$R2"
}
trap 'cleanup' EXIT INT TERM
probe_port() {
    (
      exec 3<>"$1" 2>/dev/null || exit 1
      : > "$R2"
      dd bs=4096 count=64 <&3 > "$R2" 2>/dev/null &
      RD=$!
      sleep 1
      printf 'AT\\r' >&3
      e=0
      while [ $e -lt 2 ]; do
          sleep 1; e=$((e+1))
          tr -d '\\000' < "$R2" 2>/dev/null | tr '\\r' '\\n' | grep -aq '^OK' && break
      done
      kill $RD 2>/dev/null; wait $RD 2>/dev/null
      tr -d '\\000' < "$R2" 2>/dev/null | tr '\\r' '\\n' | grep -aq '^OK'
    )
}
PORT=""
if [ -f "$CACHE" ]; then
    C=$(cat "$CACHE" 2>/dev/null)
    if [ -n "$C" ] && [ -e "$C" ]; then
        probe_port "$C" && PORT="$C"
    fi
fi
if [ -z "$PORT" ]; then
    for p in $PORTS; do
        [ -e "$p" ] || continue
        probe_port "$p" && { PORT="$p"; break; }
    done
fi
if [ -z "$PORT" ] && pidof port-bridge-at >/dev/null 2>&1; then
    WAS=1
    /etc/init.d/port-bridge-atd stop >/dev/null 2>&1
    i=0
    while pidof port-bridge-at >/dev/null 2>&1 && [ $i -lt 5 ]; do sleep 1; i=$((i+1)); done
    # v6.86 P1 修复：停桥后只探高概率端口（ZTE 新平台主用 at_mdm1/at_mdm0）。
    # 原实现重放全列表 14 端口最坏 42s，超过外层 35s 超时会被 SIGKILL，
    # trap cleanup 不执行、port-bridge-atd 不被拉起，桥挂死不恢复。
    for p in /dev/at_mdm1 /dev/at_mdm0; do
        [ -e "$p" ] || continue
        probe_port "$p" && { PORT="$p"; break; }
    done
fi
[ -z "$PORT" ] && { echo '==STATE=='; echo NOPORT; exit 0; }
echo "$PORT" > "$CACHE"
exec 3<>"$PORT" 2>/dev/null || { echo '==STATE=='; echo ATOPENFAIL; exit 0; }
atcmd() {
    : > "$R"
    dd bs=4096 count=64 <&3 > "$R" 2>/dev/null &
    RD=$!
    sleep 1
    printf '%s\\r' "$1" >&3
    e=0
    while [ $e -lt $2 ]; do
        sleep 1; e=$((e+1))
        tr -d '\\000' < "$R" 2>/dev/null | tr '\\r' '\\n' | grep -aqE '^(OK|ERROR|\\+CME)' && break
    done
    kill $RD 2>/dev/null; wait $RD 2>/dev/null
    tr -d '\\000' < "$R" 2>/dev/null | tr '\\r' '\\n' | grep -avE '^(AT|)$'
}
echo '==PORT=='
echo "$PORT"
echo "==CGEQOSRDP=="; atcmd 'AT+CGEQOSRDP=1' 5
echo "==CGEQOS=="; atcmd 'AT+CGEQOS?' 4
# v7.03: 查询 LTE 载波聚合状态
# AT+QCAINFO 返回所有激活载波（PCC + SCC），格式：
# +QCAINFO: <type>,<pci>,<arfcn>,<band>,<bw>,<rsrp>,<rsrq>,<sinr>,<rssi>,<unknown>
echo "==QCAINFO=="; atcmd 'AT+QCAINFO' 6
echo '==STATE=='
echo OK
`

        let atInfo = { port: null, qci: null, amDl: null, amUl: null, ok: false, state: '', lteSCells: [] }   // v6.87 清理：移除 plmn/copsAct（atScript v4 已无 COPS 查询）
        let atBusy = false, lastAtTime = 0, atFailCount = 0
        // 提取 atScript 结构化输出中 ==NAME== 段落的内容
        const atSection = (out, name) => {
            try {
                const m = String(out).match(new RegExp('==' + name + '==\\r?\\n([\\s\\S]*?)(?=\\n==|$)'))
                return m ? m[1] : ''
            } catch (e) { return '' }
        }
        const getAtInfo = async (force) => {
            const now = Date.now()
            if (!force && atInfo.ok && (now - lastAtTime) < 60000) return atInfo
            // v6.80：探测连续失败后熔断，常规 60s 轮询不再空跑；诊断/首轮 force=true 仍会探测
            if (!force && atFailCount >= 3 && (now - lastAtTime) < 300000) return atInfo
            if (atBusy) return atInfo
            atBusy = true
            try {
                const info = { port: 'api/AT', qci: null, amDl: null, amUl: null, ok: false, state: '', lteSCells: [] }   // v6.87 清理：同上，移除 plmn/copsAct

                // 【适配新版后台】优先用 /api/AT 调用 AT+CGEQOSRDP=1（与原版高级后台完全一致）
                const rdpRes = await executeAT('AT+CGEQOSRDP=1')
                if (rdpRes) {
                    const rdp = parseCGEQOSRDP(rdpRes)
                    if (rdp) {
                        info.qci = String(rdp.qci)
                        info.amDl = rdp.amDl  // kbps，下游统一÷1000
                        info.amUl = rdp.amUl  // kbps
                        info.ok = true
                        info.state = 'OK'
                        LOG('签约速率[AT API]: QCI=' + info.qci + ', DL=' + info.amDl + 'kbps, UL=' + info.amUl + 'kbps')
                    }
                }

                // v7.03：/api/AT 通道可用时，同步查询 AT+QCAINFO 获取 LTE CA 辅载波
                // （不依赖上面 CGEQOSRDP 是否成功，QCAINFO 独立解析；
                //  查询失败静默忽略——LTE CA 主要还是依赖 goform 的 lteca 字段，此处只是兜底增强）
                if (info.ok || atInfo.ok) {
                    try {
                        const qcaRes = await executeAT('AT+QCAINFO')
                        if (qcaRes) parseQcaInfo(qcaRes, info)
                    } catch (e) { /* QCAINFO 失败不影响主流程 */ }
                }

                // v6.80：/api/AT 失败或没数据，退回 shell 端口自适应探测（U60Pro 等新平台主通道）
                // v7.03：超时 35s → 50s。新增 AT+QCAINFO 查询（等待 6s），全脚本最坏耗时
                // 探测(11s~42s) + CGEQOSRDP(5s) + CGEQOS(4s) + QCAINFO(6s) 需要更多余量，
                // 与旧版后台 v7.05 的 50s 超时对齐。
                if (!info.ok) {
                    try {
                        const r = await sh(atScript(), 50000)
                        const out = (r && r.success && r.content) || ''
                        const portSec = atSection(out, 'PORT').trim()
                        const stateFirst = atSection(out, 'STATE').trim().split(/\r?\n/)[0] || ''
                        if (portSec && stateFirst === 'OK') {
                            info.port = portSec.split(/\r?\n/)[0]
                            const rdpSec = atSection(out, 'CGEQOSRDP')
                            const qosSec = atSection(out, 'CGEQOS')
                            // CGEQOSRDP：ZTE 扩展 8 字段 = cid,qci,dl_mbr,ul_mbr,dl_gbr,ul_gbr,dl_ambr,ul_ambr
                            //           （parts[6]/[7] 为 Session-AMBR）；标准 6 字段时回退 parts[2]/[3]（MBR）
                            const m1 = rdpSec.match(/\+CGEQOSRDP:\s*([^\r\n]+)/)
                            if (m1) {
                                const parts = m1[1].split(',').map(s => Number(s.trim()))
                                if (parts.length >= 2 && parts[1] >= 1 && parts[1] <= 254) info.qci = String(parts[1])
                                if (parts.length >= 8) {
                                    if (parts[6] > 0) info.amDl = parts[6]
                                    if (parts[7] > 0) info.amUl = parts[7]
                                } else if (parts.length >= 4) {
                                    if (parts[2] > 0) info.amDl = parts[2]
                                    if (parts[3] > 0) info.amUl = parts[3]
                                }
                            }
                            if (!info.amDl && !info.amUl) {
                                const m2 = qosSec.match(/\+CGEQOS:\s*(\d+),(\d+)(?:,(-?\d+)(?:,(-?\d+))?)?/)
                                if (m2) {
                                    const q = parseInt(m2[2])
                                    if (q >= 1 && q <= 254) info.qci = String(q)
                                    if (m2[3] && Number(m2[3]) > 0) info.amDl = Number(m2[3])
                                    if (m2[4] && Number(m2[4]) > 0) info.amUl = Number(m2[4])
                                }
                            }
                            if (info.qci || info.amDl || info.amUl) {
                                info.ok = true
                                info.state = 'OK'
                                LOG('签约速率[shell ' + info.port + ']: QCI=' + info.qci + ', DL=' + info.amDl + 'kbps, UL=' + info.amUl + 'kbps')
                            } else {
                                info.state = 'ATNODATA'
                            }
                            // v7.03：解析 AT+QCAINFO 获取 LTE 载波聚合辅载波信息
                            // （解析逻辑抽为公共函数 parseQcaInfo，与 /api/AT 通道共用）
                            parseQcaInfo(atSection(out, 'QCAINFO'), info)
                        } else {
                            info.state = stateFirst || 'ATFAIL'
                            LOG('AT 端口探测失败: state=' + info.state)
                        }
                    } catch (shellErr) {
                        LOG('AT shell 通道失败:', shellErr)
                        info.state = 'SHELL_ERROR: ' + (shellErr.message || shellErr)
                    }
                }

                if (info.ok) { atInfo = info; atFailCount = 0 }
                // v7.03 补充：QoS 数据缺失但 QCAINFO 解析出 LTE 辅载波时，
                // 不丢弃辅载波数据——合并进全局 atInfo 供 refresh 的 AT 兜底使用。
                // 注意：atInfo 只更新 lteSCells 字段，避免 ok:false 的整体覆盖
                // 丢失上一轮成功的 QoS 缓存。
                else if (info.lteSCells && info.lteSCells.length > 0) {
                    atInfo.lteSCells = info.lteSCells
                    atFailCount++
                }
                else atFailCount++
                lastAtTime = now
                return info
            } catch (e) {
                LOG('AT 采集失败', e)
                // v6.88 修复：异常路径计入熔断并刷新时间戳。原实现两者都不更新，
                // 异常时（如签名 fetch 抛错）既不累计 atFailCount 也不刷新 lastAtTime，
                // 绕过熔断判断导致每 60s 空跑一次完整 AT 探测。
                atFailCount++
                lastAtTime = now
                return atInfo
            } finally {
                atBusy = false
            }
        }
        // 签约速率归一化（统一为 kbps 口径）
        // v6.71 修正：v6.70 以 1000000 为界判断 bps，恰好把 1000 Mbps 套餐的 kbps 值 1000000
        // 误判为 bps，导致显示 1 M。改用「量级合理性」判据，不再依赖边界：
        //   - 真实 bps 量级在 1e8~1e10（1000 Mbps = 1e9），真实 kbps 量级在 1e2~1e6；
        //   - 因此仅当 v > 20000000 才视为 bps，其余一律按 kbps 处理，
        //     既能覆盖 bps 输入，也绝不会误伤 kbps。
        const ambrKbps = (v) => {
            v = Number(v)
            if (!(v > 0)) return null
            if (v > 20000000) return Math.round(v / 1000)   // >2e7 才视为 bps（>=20Gbps）
            return Math.round(v)                            // 其余按 kbps
        }

        // ========== v6.80：AMBR/QCI 字段匹配与 goform 全量字段发现 ==========
        // matchAmbrIn：在任意状态对象（goform 显式响应 / goform 全量 map / UFI_DATA）中
        // 按字段名启发式匹配 AMBR 与 QCI。原逻辑内联在 refresh 中（v6.72~6.79），抽出复用。
        const matchAmbrIn = (d) => {
            if (!d) return null
            const dlK = [], ulK = [], plainK = []
            for (const k of Object.keys(d)) {
                const lk = k.toLowerCase()
                if (lk.includes('enable') || lk.includes('switch') || lk.includes('flag') ||
                    lk.includes('mask') || lk.includes('support')) continue
                const isDl = lk.includes('dl') || lk.includes('downlink')
                const isUl = lk.includes('ul') || lk.includes('uplink')
                if (!/ambr|am_br|subscrib|contract|qci/.test(lk)) continue
                const n = Number(d[k])
                if (!(n > 0)) continue
                // v6.80：纯 QCI 字段（qci / *_qci）只用于 QCI，不作为 AMBR 候选，
                // 否则 qci=9 会被 plainK 兜底误当成「签约下行 9 Mbps」显示（v6.79 隐患）
                if (lk.endsWith('qci')) continue
                if (isDl && !isUl) dlK.push({ k: k, v: n })
                else if (isUl && !isDl) ulK.push({ k: k, v: n })
                else plainK.push({ k: k, v: n })
            }
            const qciKeys = Object.keys(d).filter(k => {
                const lk = k.toLowerCase()
                if (lk !== 'qci' && !lk.endsWith('_qci') && !lk.endsWith('qci')) return false
                if (lk.includes('enable') || lk.includes('flag') || lk.includes('mask')) return false
                return true
            }).sort((a, b) => a.length - b.length)
            let qci = null
            for (const k of qciKeys) {
                const n = parseInt(String(d[k]).trim(), 10)
                if (!isNaN(n) && n >= 1 && n <= 254) { qci = String(n); break }
            }
            let amDl = null, amUl = null
            const dbg = { dl: null, ul: null }
            if (dlK.length) { amDl = dlK[0].v; dbg.dl = dlK[0] }
            if (ulK.length) { amUl = ulK[0].v; dbg.ul = ulK[0] }
            if (!amDl && !amUl && plainK.length) { amDl = plainK[0].v; dbg.dl = plainK[0] }
            if (!amDl && !amUl && !qci) return null
            return { amDl: amDl, amUl: amUl, qci: qci, dbg: dbg }
        }

        // 全量发现的 AMBR 字段单位未知（可能 bps/kbps/Mbps），按量级归一为 Mbps：
        //   >2e7 视为 bps（≥20Gbps），>3e4 视为 kbps（30Mbps~20Gbps），其余视为 Mbps
        const toMbpsFromUnknown = (v) => {
            v = Number(v)
            if (!(v > 0)) return null
            if (v > 20000000) return Math.round(v / 1000000)
            if (v > 30000) return Math.round(v / 1000)
            return Math.round(v)
        }

        // v6.80：goform 全量字段发现——显式候选（NP_CMDS）未命中时，从「全量状态 map」
        // （API 文档 §6.1：不带 cmd 返回全量）与页面 UFI_DATA 中自动发现任意命名的 AMBR/QCI
        // 字段。结果 60s 缓存；请求失败或未发现时按退避熔断（1min → 5min → 30min），
        // 避免在主循环 1.5s 频次下空转。诊断可用 force=true 绕过缓存与熔断。
        let __gFull = { t: 0, res: null, fail: 0, retryAt: 0 }
        const getGoformAmbrFull = async (force) => {
            const now = Date.now()
            if (!force) {
                if (__gFull.res && (now - __gFull.t) < 60000) return __gFull.res
                if (now < __gFull.retryAt) return null
            }
            try {
                const headers = {}
                if (typeof common_headers !== 'undefined' && common_headers) {
                    Object.assign(headers, common_headers)
                    delete headers['Content-Type']
                }
                let full = null
                // 先不带 cmd（全量 map），失败再试 cmd 为空串（两种「全量」姿势都兼容）
                let res = await signedFetch(`${apiBase()}/goform/goform_get_cmd_process?isTest=false&_=${Date.now()}`, { headers })
                if (res.ok) full = await res.json().catch(() => null)
                if (!full || !Object.keys(full).length) {
                    res = await signedFetch(`${apiBase()}/goform/goform_get_cmd_process?isTest=false&cmd=&_=${Date.now()}`, { headers })
                    if (res.ok) full = await res.json().catch(() => null)
                }
                // 候选数据源：goform 全量 map + 页面状态对象 UFI_DATA（浅层）
                const sources = []
                if (full && Object.keys(full).length) sources.push(full)
                if (typeof UFI_DATA !== 'undefined' && UFI_DATA) sources.push(UFI_DATA)
                let found = null
                for (const s of sources) {
                    const m = matchAmbrIn(s)
                    if (m && (m.amDl || m.amUl || m.qci)) {
                        found = {
                            amDl: m.amDl ? toMbpsFromUnknown(m.amDl) : null,
                            amUl: m.amUl ? toMbpsFromUnknown(m.amUl) : null,
                            qci: m.qci,
                            dbg: m.dbg
                        }
                        break
                    }
                }
                if (found) {
                    __gFull = { t: now, res: found, fail: 0, retryAt: 0 }
                    LOG('签约速率[全量发现] ' + (found.dbg.dl ? found.dbg.dl.k + '=' + found.dbg.dl.v : '--') +
                        ' | ' + (found.dbg.ul ? found.dbg.ul.k + '=' + found.dbg.ul.v : '--') +
                        ' → ' + found.amDl + '/' + found.amUl + ' Mbps')
                    return found
                }
                throw new Error('no ambr field')
            } catch (e) {
                const fail = (__gFull.fail || 0) + 1
                const backoff = fail >= 5 ? 1800000 : fail >= 3 ? 300000 : 60000
                __gFull = { t: __gFull.t, res: __gFull.res, fail: fail, retryAt: now + backoff }
                return null
            }
        }
        // ========== WiFi 频段开关 / 覆盖模式控制器 ==========
        // v7.08 重写：频段开关改走厂商原生 uci 通道（wireless.*.disabled），
        // 由系统 WiFi 服务自行加载，状态天然持久化，重启自动恢复。
        // 已彻底移除：
        //   1) ifconfig wlanX up/down —— 直接改接口链路态会让 hostapd 异常退出，
        //      且与 zwrt_wlan 守护进程 reconcile 冲突，是"WiFi 死亡只能恢复出厂"的根因；
        //   2) 开机自启脚本注入（/data/plugins/ufi_tools_boot.sh）—— uci 本身已持久化，
        //      注入是冗余的，却把"可恢复"变成"重启也无效"；
        //   3) 开关状态的本地持久化（state.conf 的 WLAN0~3 / REV / SOURCE）——
        //      uci 是唯一状态源，双份状态必然不一致。
        // 目录也与「WiFi节能控制插件」隔离，避免双方互相重写 boot.sh。
        const WIFI_DIR = '/data/plugins/nsm-wifi'
        const WIFI_BOOT = `${WIFI_DIR}/boot.sh`
        const SCREEN_PSM_CONFIG = '/data/plugins/u60pro-devui/wifi-power-save.conf'
        // 控制器脚本版本：修改等待策略后递增，确保已部署的 boot.sh 会被更新
        const CONTROLLER_BUILD = '20261020a'
        // 旧版自启标记：仅用于清理历史残留（不再写入）
        const LEGACY_BOOT_KEY = 'wifi_power_save_boot'
        const LEGACY_BOOT_DIR = '/data/plugins/wifi-power-save'
        // v7.08：历史遗留清理——旧版可能已把自启行写进系统启动脚本、
        // 并把 disabled=1 持久化进 uci。这两者都必须在插件加载时无条件清掉，
        // 保证"只要还能打开网页，就能把设备救回来"。
        const cleanLegacyWifiState = async () => {
            const r = await sh(`
FOUND=0
# 1) 清理所有可能路径上的开机自启行
for f in /data/plugins/ufi_tools_boot.sh /sdcard/ufi_tools_boot.sh /data/ufi-tools/sdcard/ufi_tools_boot.sh; do
    if [ -f "$f" ] && grep -qF '${LEGACY_BOOT_KEY}' "$f" 2>/dev/null; then
        sed -i '/${LEGACY_BOOT_KEY}/d' "$f" 2>/dev/null
        [ -s "$f" ] || rm -f "$f"
        FOUND=1
    fi
done
# 2) 清理旧版控制器目录（旧 boot.sh 内含 ifconfig 逻辑）
if [ -d ${LEGACY_BOOT_DIR} ]; then
    rm -rf ${LEGACY_BOOT_DIR} 2>/dev/null
    FOUND=1
fi
# 3) 清理被旧版持久化的禁用状态（这是"点开启也没用"的根因）
for k in wireless.wifi0.disabled wireless.main_2g.disabled wireless.wifi1.disabled wireless.main_5g.disabled; do
    if [ "$(uci -q get $k)" = 1 ]; then
        uci set $k=0 2>/dev/null
        FOUND=1
    fi
done
if [ "$(uci -q get wireless.zte_mbb.wifi_onoff)" = 0 ]; then
    uci set wireless.zte_mbb.wifi_onoff=1 2>/dev/null
    uci set wireless.zte_mbb.wifi_onoff_by_user=1 2>/dev/null
    FOUND=1
fi
[ "$FOUND" = 1 ] && { uci commit wireless 2>/dev/null; echo FIXED; } || echo CLEAN
`, 15000)
            const out = String((r && r.content) || '')
            if (/FIXED/.test(out)) LOG('检测到旧版遗留的 WiFi 禁用状态/自启项，已自动恢复')
            return /FIXED/.test(out)
        }

        // v7.08：fail-safe 自愈——插件加载时无条件检查并清除旧版遗留：
        //   · /data/plugins/ufi_tools_boot.sh 里的开机自启行
        //   · 旧控制器目录 /data/plugins/wifi-power-save
        //   · 被旧版持久化的 wireless.*.disabled=1
        // 只要网页还能打开，就能把"WiFi 半死"的设备救回来。
        // 放在定义之后调用（const 箭头函数有 TDZ，不能提到定义之前）。
        // 失败不影响主流程（如设备无 uci 或权限不足）。
        try { await cleanLegacyWifiState() } catch (e) { LOG('遗留清理跳过:', e && e.message) }


        const toB64 = (s) => {
            const bytes = new TextEncoder().encode(s)
            let bin = ''; for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i])
            return btoa(bin)
        }

        const buildControllerScript = () => `#!/bin/sh
# WIFI_CONTROL_V9_SCREEN_CONFIG_READ_ONLY
# BUILD=${CONTROLLER_BUILD}
DIR=${WIFI_DIR}
STATE=$DIR/state.conf
LOCK=$DIR/state.lock
SCREEN_CFG=${SCREEN_PSM_CONFIG}
HOSTAPD_CLI=/usr/sbin/hostapd_cli
[ -x "$HOSTAPD_CLI" ] || HOSTAPD_CLI=$(which hostapd_cli 2>/dev/null)
[ -x "$HOSTAPD_CLI" ] || HOSTAPD_CLI=hostapd_cli
IW=/usr/sbin/iw
[ -x "$IW" ] || IW=$(which iw 2>/dev/null)
[ -x "$IW" ] || IW=iw
detect_hostapd_ctrl() {
    local p
    for p in /data/vendor/wifi/hostapd/ctrl /data/vendor/wifi/hostapd /var/run/hostapd; do
        if [ -d "$p" ] && $HOSTAPD_CLI -p "$p" -i wlan0 ping >/dev/null 2>&1; then
            echo "$p"; return 0
        fi
    done
    echo /data/vendor/wifi/hostapd
}
HOSTAPD_CTRL=$(detect_hostapd_ctrl)

iface_for_band() {
    local band="$1" radio ap expected wanted_mac w actual_mac
    case "$band" in
        2g) radio=wifi0; ap=main_2g ;;
        5g) radio=wifi1; ap=main_5g ;;
        *) return 2 ;;
    esac
    expected=$(uci -q get wireless.$ap.ifname)
    wanted_mac=$(uci -q get wireless.$radio.macaddr | tr 'A-Z' 'a-z')
    for w in "$expected" $(ls /sys/class/net 2>/dev/null | grep '^wlan'); do
        [ -n "$w" ] && [ -d "/sys/class/net/$w" ] || continue
        actual_mac=$(cat "/sys/class/net/$w/address" 2>/dev/null | tr 'A-Z' 'a-z')
        if [ -n "$wanted_mac" ] && [ "$actual_mac" = "$wanted_mac" ]; then
            echo "$w"
            return 0
        fi
    done
    [ -n "$expected" ] && [ -d "/sys/class/net/$expected" ] && echo "$expected"
}
ap_state() {
    local band="$1" iface r ap d
    case "$band" in
        2g) r=wifi0; ap=main_2g ;;
        5g) r=wifi1; ap=main_5g ;;
        *) echo missing; return ;;
    esac
    iface=$(iface_for_band "$band")
    [ -n "$iface" ] || { echo missing; return; }
    # v7.08：以厂商 uci 的 disabled 为准（1=用户主动关闭），再叠加接口运行态。
    # 旧版只看接口链路态，导致"uci 说开着但接口 down"这种半死状态被误判为正常。
    d=$(uci -q get wireless.$r.disabled)
    [ "$d" = 1 ] && { echo down; return; }
    d=$(uci -q get wireless.$ap.disabled)
    [ "$d" = 1 ] && { echo down; return; }
    if /sbin/ip link show dev "$iface" 2>/dev/null | head -1 | grep -q '<[^>]*UP[,>]'; then
        echo up
    else
        echo down
    fi
}
psm_state() {
    local m w
    for w in wlan0 wlan1 wlan2 wlan3; do
        [ -d "/sys/class/net/$w" ] || continue
        m=$($IW dev "$w" get power_save 2>/dev/null | awk -F: '/Power save:/{gsub(/ /,"",$2);print $2;exit}')
        case "$m" in on|off) echo "$m"; return ;; esac
    done
    return 1
}
screen_psm_state() {
    local m
    m=$(sed -n '1p' "$SCREEN_CFG" 2>/dev/null | tr -d '[:space:]')
    case "$m" in on|off) echo "$m"; return 0 ;; esac
    return 1
}
reported_psm_state() {
    local m
    m=$(screen_psm_state)
    case "$m" in on|off) echo "$m"; return 0 ;; esac
    load_state
    case "$SOURCE" in web)
        case "$PSM" in on|off) echo "$PSM"; return 0 ;; esac
        ;;
    esac
    m=$(psm_state)
    case "$m" in on|off) echo "$m"; return 0 ;; esac
    case "$PSM" in on|off) echo "$PSM"; return 0 ;; esac
    echo off
}
set_uci_if_needed() {
    local key=$1 value=$2
    [ "$(uci -q get "$key")" = "$value" ] && return 0
    uci set "$key=$value" && UCI_CHANGED=1
}
ensure_master_config() {
    # v7.08 关键修正：原实现会强制把 wifi0/main_2g/wifi1/main_5g 的 disabled 全部写回 0，
    # 于是插件每次启动/每次 ensureWifiCtl 都会把用户刚关掉的 2.4G 又打开，
    # 造成"关了又自己开"的诡异现象，也让 set_band 的结果无法保持。
    # 现在只保证 WiFi 总开关是开的，单频段 disabled 完全交给用户与 uci 决定。
    UCI_CHANGED=0
    set_uci_if_needed wireless.zte_mbb.wifi_onoff 1
    set_uci_if_needed wireless.zte_mbb.wifi_onoff_by_user 1
    set_uci_if_needed 'qcmap_wlan_current.@wlanconfig[0].mode' 2
    [ "$UCI_CHANGED" = 1 ] && { uci commit wireless; uci commit qcmap_wlan_current; }
    return 0
}
load_state() {
    # v7.08：频段开关状态不再本地持久化（uci 是唯一状态源），
    # state.conf 只保存 PSM 这一项运行时偏好。
    PSM=$(sed -n 's/^PSM=//p' "$STATE" 2>/dev/null | head -1)
    SOURCE=$(sed -n 's/^SOURCE=//p' "$STATE" 2>/dev/null | head -1)
    case "$PSM" in on|off) ;; *) PSM=$(psm_state) ;; esac
    case "$SOURCE" in web|boot|migrate) ;; *) SOURCE=migrate ;; esac
}
write_state() {
    tmp=$STATE.tmp.$$
    printf 'PSM=%s\\nSOURCE=%s\\n' "$PSM" "$SOURCE" > "$tmp" && mv -f "$tmp" "$STATE"
}
ensure_state() {
    mkdir -p "$DIR" 2>/dev/null
    (
        flock -x 9
        if [ ! -s "$STATE" ]; then
            PSM=$(psm_state)
            case "$PSM" in on|off) ;; *) PSM=$(screen_psm_state) ;; esac
            case "$PSM" in on|off) ;; *) PSM=off ;; esac
            SOURCE=migrate
            write_state
        else
            load_state
        fi
    ) 9>"$LOCK"
}
vendor_ready() {
    local band iface state
    for band in 2g 5g; do
        iface=$(iface_for_band "$band")
        [ -n "$iface" ] || return 1
        [ "$($HOSTAPD_CLI -p "$HOSTAPD_CTRL" -i "$iface" ping 2>/dev/null | head -1)" = PONG ] || return 1
        state=$($HOSTAPD_CLI -p "$HOSTAPD_CTRL" -i "$iface" status 2>/dev/null | sed -n 's/^state=//p' | head -1)
        case "$state" in ENABLED|DFS|ACS|HT_SCAN) ;; *) return 1 ;; esac
    done
    return 0
}
# v7.08：单频段健康检查。DISABLED 视为"用户主动关闭"= 正常态，
# 不再像 vendor_ready 那样把它判为"未就绪"进而触发强拉双频。
#
# 关键设计：这里必须"宁可放行也不误拒"。原实现要求 hostapd_cli 能 ping 通
# 且状态为 ENABLED，一旦 hostapd_cli 路径变化 / 接口名不匹配（不同固件版本
# 可能叫 wlan1、wlan2 甚至 aiwlan0），就会永久拒绝关闭 2.4G，功能直接不可用。
# 因此改为三级降级：
#   1) 能 ping 到 hostapd 且状态正常 → 在线
#   2) 接口存在但 hostapd 探测不可用 → 退回读 uci disabled（0 视为在线）
#   3) 什么都探测不到 → 读 uci disabled（0 视为在线），避免误拦
vendor_band_ready() {
    local band=$1 iface state d r_if ap_if
    case "$band" in
        2g) r_if=wifi0; ap_if=main_2g ;;
        5g) r_if=wifi1; ap_if=main_5g ;;
        *) return 1 ;;
    esac

    # 第一级：hostapd 实际探测（最可信）
    iface=$(iface_for_band "$band")
    if [ -n "$iface" ] && [ -d "/sys/class/net/$iface" ]; then
        if [ "$($HOSTAPD_CLI -p "$HOSTAPD_CTRL" -i "$iface" ping 2>/dev/null | head -1)" = PONG ]; then
            state=$($HOSTAPD_CLI -p "$HOSTAPD_CTRL" -i "$iface" status 2>/dev/null | sed -n 's/^state=//p' | head -1)
            case "$state" in
                ENABLED|DFS|ACS|HT_SCAN) return 0 ;;   # 确认在线
                DISABLED) return 1 ;;                   # 确认被关闭
            esac
            # 状态未知（空值/未知取值）→ 继续降级判断
        fi
    fi

    # 第二/三级：降级读 uci。disabled 明确为 1 才算关闭，其余一律视为在线，
    # 保证安全阀不会因为探测能力不足而把正常功能拦死。
    d=$(uci -q get wireless.$r_if.disabled)
    [ "$d" = 1 ] && return 1
    d=$(uci -q get wireless.$ap_if.disabled)
    [ "$d" = 1 ] && return 1
    return 0
}
wait_vendor_ready() {
    local limit=\${1:-90} elapsed=0
    while [ "$elapsed" -lt "$limit" ]; do
        vendor_ready && return 0
        sleep 2
        elapsed=$((elapsed + 2))
    done
    return 1
}
start_vendor_dual() {
    ubus call zwrt_qcmap_cli wlan_opt '{"wifi_opt":1,"wifi_mode":2,"wifi_work_mode":0}' >/dev/null 2>&1
}
enable_vendor_aps() {
    local band iface
    for band in 2g 5g; do
        iface=$(iface_for_band "$band")
        [ -n "$iface" ] || continue
        $HOSTAPD_CLI -p "$HOSTAPD_CTRL" -i "$iface" enable >/dev/null 2>&1 || :
    done
}
ensure_vendor_ready() {
    ensure_master_config
    vendor_ready && return 0
    enable_vendor_aps
    # 分两阶段等待：先尝试启用现有 AP，随后启动厂商双频；总等待上限约 200 秒
    wait_vendor_ready 40 && return 0
    start_vendor_dual
    wait_vendor_ready 160
}
# ═══ v7.08 频段开关（核心重写）═══
# 设计原则：只改厂商 uci 的 disabled 字段，由系统 WiFi 服务自己重启 radio。
# 全程不碰 ifconfig / ip link / hostapd 进程，任何一步失败都只是"没改成"，
# 不存在把设备改坏、改到只能恢复出厂的可能。
#
# 参数：$1=band(2g|5g) $2=on|off $3=force（关闭时跳过客户端检查）
# 返回：0 成功 / 1 失败 / 2 参数错 / 3 5G未就绪 / 4 双频合一 / 5 有客户端需确认
set_band() {
    local band=$1 target=$2 force=$3 r_if ap_if onoff n
    case "$band" in
        2g) r_if=wifi0; ap_if=main_2g ;;
        5g) r_if=wifi1; ap_if=main_5g ;;
        *) return 2 ;;
    esac
    case "$target" in
        on)  onoff=0 ;;
        off) onoff=1 ;;
        *) return 2 ;;
    esac

    # ── 安全阀①：双频合一时 2.4G/5G 同 SSID，单关 2.4G 会让客户端全部掉线 ──
    # 这个检查放在最前面：它是"用户配置冲突"，提示最明确，优先级高于环境探测。
    if [ "$band" = 2g ] && [ "$onoff" = 1 ]; then
        [ "$(uci -q get wireless.zte_mbb.lbd)" = 1 ] && { echo "REFUSE:lbd_on"; return 4; }
        # ── 安全阀②：关闭 2.4G 前，5G 必须在线，否则关了就是彻底失联 ──
        vendor_band_ready 5g || { echo "REFUSE:5g_not_ready"; return 3; }
        # ── 安全阀③：2.4G 上还有在线客户端，交由前端二次确认 ──
        if [ "$force" != force ]; then
            n=$($IW dev wlan0 station dump 2>/dev/null | grep -c '^Station')
            case "$n" in ''|*[!0-9]*) n=0 ;; esac
            [ "$n" -gt 0 ] && { echo "WARN:clients=$n"; return 5; }
        fi
    fi

    # 已是目标状态则不重复写（避免无谓的 radio 重启）
    if [ "$(uci -q get wireless.$r_if.disabled)" = "$onoff" ] \
        && [ "$(uci -q get wireless.$ap_if.disabled)" = "$onoff" ]; then
        echo "OK:$band:$target"
        return 0
    fi

    uci set wireless.$r_if.disabled=$onoff  2>/dev/null || { echo "ERR:uci_radio"; return 1; }
    uci set wireless.$ap_if.disabled=$onoff 2>/dev/null || { echo "ERR:uci_ap"; return 1; }
    uci commit wireless 2>/dev/null || { echo "ERR:commit"; return 1; }

    # reload 会重启 radio，必须后台化：前台等待容易被外层超时 SIGKILL，
    # 留下"uci 已改但 radio 未重启"的中间态。后台跑则即使被杀，uci 也是对的，
    # 下次开机系统自己会应用。
    ( ubus call zwrt_wlan reload >/dev/null 2>&1 & )

    echo "OK:$band:$target"
    return 0
}
# ═══ v7.08 一键复位：任何异常都调它，等价于"把 WiFi 恢复到全开" ═══
band_rescue() {
    uci set wireless.zte_mbb.wifi_onoff=1          2>/dev/null
    uci set wireless.zte_mbb.wifi_onoff_by_user=1  2>/dev/null
    uci set wireless.wifi0.disabled=0              2>/dev/null
    uci set wireless.main_2g.disabled=0            2>/dev/null
    uci set wireless.wifi1.disabled=0              2>/dev/null
    uci set wireless.main_5g.disabled=0            2>/dev/null
    uci commit wireless 2>/dev/null
    ( ubus call zwrt_wlan reload >/dev/null 2>&1 & )
    echo "RESCUE:DONE"
}
apply_psm() {
    local w
    for w in wlan0 wlan1 wlan2 wlan3; do
        [ -d "/sys/class/net/$w" ] || continue
        $IW dev "$w" set power_save "$1" 2>/dev/null || :
    done
    return 0
}
apply_saved() {
    # v7.08：只恢复 PSM。频段开关由 uci 自行持久化，此处不得再重放，
    # 否则会把用户手动开启的频段又关回去（旧版 ifconfig 重放正是重启无效的根因）。
    local effective_psm spsm
    ensure_vendor_ready || return 1
    (
        flock -x 9
        load_state
        effective_psm=$PSM
        case "$SOURCE" in web) ;;
            *)
                spsm=$(screen_psm_state)
                case "$spsm" in on|off) effective_psm=$spsm ;; esac
                ;;
        esac
        apply_psm "$effective_psm"
    ) 9>"$LOCK"
}
set_psm() {
    local target=$1 src=$2
    case "$target" in on|off) ;; *) return 2 ;; esac
    case "$src" in web|boot) ;; *) src=web ;; esac
    ensure_vendor_ready || return 1
    (
        flock -x 9
        load_state
        SOURCE=$src; PSM=$target
        write_state
        apply_psm "$target"
    ) 9>"$LOCK"
}
runtime_status() {
    local iface band oper clients psm saved_psm r_if ap_if
    saved_psm=$(sed -n 's/^PSM=//p' "$STATE" 2>/dev/null | head -1)
    for iface in wlan0 wlan2; do
        case "$iface" in
            wlan0) band="2.4G"; r_if=wifi0; ap_if=main_2g ;;
            wlan2) band="5G";   r_if=wifi1; ap_if=main_5g ;;
        esac
        # v7.08：频段关闭后接口节点可能整体消失，但仍需上报 exists，
        # 前端才能区分"用户主动关闭"与"接口不存在"。故先按 uci 判断。
        oper=down
        if [ "$(uci -q get wireless.$r_if.disabled)" = 1 ] \
            || [ "$(uci -q get wireless.$ap_if.disabled)" = 1 ]; then
            oper=down
        elif [ -d "/sys/class/net/$iface" ] \
            && /sbin/ip link show dev "$iface" 2>/dev/null | head -1 | grep -q '<[^>]*UP[,>]'; then
            oper=up
        fi
        clients=0
        [ -d "/sys/class/net/$iface" ] && \
            clients=$($IW dev "$iface" station dump 2>/dev/null | grep -c '^Station')
        case "$clients" in ''|*[!0-9]*) clients=0 ;; esac
        psm=$saved_psm
        case "$psm" in on|off) ;; *) psm=off ;; esac
        echo "$iface=exists|iface=$iface|psm=$psm|oper=$oper|band=$band|clients=$clients"
    done
}

# === WiFi 覆盖模式 (近距离/标准/穿墙) ===
# ZTE U60Pro: txpower(dBm)由驱动从txpowerpercent计算; 百分比映射: 近距离=40 标准=80 穿墙=100
# v7.06: 近距离档由 30/14/13 对齐为中兴原生 40/15/14（实测中兴服务会把 30 吸附到 40，
#        且 30 不在其映射表内导致中兴APP标签不更新；40 为其原生近距离档位值）
get_coverage_mode() {
    local p2g p5g p
    p2g=$(uci -q get wireless.wifi0.txpowerpercent)
    p5g=$(uci -q get wireless.wifi1.txpowerpercent)
    p2g=\${p2g:-100}
    p5g=\${p5g:-100}
    case "$p2g" in ''|*[!0-9]*) p2g=100 ;; esac
    case "$p5g" in ''|*[!0-9]*) p5g=100 ;; esac
    if [ "$p2g" -le "$p5g" ] 2>/dev/null; then p=$p2g; else p=$p5g; fi
    if [ "$p" -le 70 ] 2>/dev/null; then
        echo near
    elif [ "$p" -ge 100 ] 2>/dev/null; then
        echo wall
    else
        echo standard
    fi
}
set_coverage_mode() {
    local mode=$1 pct tx2g tx5g mbm2g mbm5g v2g v5g
    case "$mode" in
        near)     pct=40;  tx2g=15; tx5g=14 ;;
        standard) pct=80;  tx2g=18; tx5g=17 ;;
        wall)     pct=100; tx2g=19; tx5g=18 ;;
        *) return 2 ;;
    esac
    mbm2g=$((tx2g * 100))
    mbm5g=$((tx5g * 100))
    uci set wireless.wifi0.txpowerpercent="$pct"
    uci set wireless.wifi1.txpowerpercent="$pct"
    uci set wireless.wifi0.txpower="$tx2g"
    uci set wireless.wifi1.txpower="$tx5g"
    uci set wireless.main_2g.wifiSyncparasFlag='1'
    uci set wireless.main_5g.wifiSyncparasFlag='1'
    uci commit wireless
    for iface in wlan0 wlan2; do
        [ -d "/sys/class/net/$iface" ] || continue
        case "$iface" in
            wlan0) $IW dev "$iface" set txpower limit "$mbm2g" 2>/dev/null || : ;;
            wlan2) $IW dev "$iface" set txpower limit "$mbm5g" 2>/dev/null || : ;;
        esac
    done
    ubus call zwrt_wlan reload >/dev/null 2>&1 || :
    sleep 2
    v2g=$(uci -q get wireless.wifi0.txpowerpercent)
    v5g=$(uci -q get wireless.wifi1.txpowerpercent)
    if [ "$v2g" != "$pct" ] || [ "$v5g" != "$pct" ]; then
        uci set wireless.wifi0.txpowerpercent="$pct"
        uci set wireless.wifi1.txpowerpercent="$pct"
        uci set wireless.wifi0.txpower="$tx2g"
        uci set wireless.wifi1.txpower="$tx5g"
        uci commit wireless
        for iface in wlan0 wlan2; do
            [ -d "/sys/class/net/$iface" ] || continue
            case "$iface" in
                wlan0) $IW dev "$iface" set txpower limit "$mbm2g" 2>/dev/null || : ;;
                wlan2) $IW dev "$iface" set txpower limit "$mbm5g" 2>/dev/null || : ;;
            esac
        done
    fi
    ubus call zwrt_wlan report >/dev/null 2>&1 || :
    ubus call zwrt_wlan set "{\\"txpowerpercent\\":\\"$pct\\"}" >/dev/null 2>&1 || :
    return 0
}

CMD="\${1:-daemon}"
case "$CMD" in
    init) ensure_state; ensure_master_config ;;
    daemon)
        ensure_state
        if [ "\${2:-observe}" = restore ]; then
            apply_saved
        else
            ensure_master_config
        fi
        ;;
    restore) ensure_state; apply_saved ;;
    apply) ensure_state; apply_saved ;;
    band-set) set_band "$2" "$3" "$4" ;;
    band-on)  set_band "$2" on ;;
    band-off) set_band "$2" off "$3" ;;
    rescue)   band_rescue ;;
    set-psm) ensure_state; set_psm "$2" "$3" ;;
    coverage) get_coverage_mode ;;
    set-coverage) set_coverage_mode "$2" ;;
    sync) ensure_state ;;
    runtime) runtime_status ;;
    runtime-psm) ensure_state; reported_psm_state ;;
    status) ensure_state; cat "$STATE" ;;
    *) exit 2 ;;
esac
`

        let wifiCtlReady = false, wifiCtlFailT = 0
        const ensureWifiCtl = async () => {
            if (wifiCtlReady) return
            if (Date.now() - wifiCtlFailT < 60000) throw new Error('WiFi 控制器暂不可用（将在1分钟后重试）')
            const b64 = toB64(buildControllerScript())
            const r = await sh(`
mkdir -p ${WIFI_DIR} 2>/dev/null
mkdir -p $(dirname ${SCREEN_PSM_CONFIG}) 2>/dev/null
UPDATE=no
[ -x ${WIFI_BOOT} ] || UPDATE=yes
grep -qF '# BUILD=${CONTROLLER_BUILD}' ${WIFI_BOOT} 2>/dev/null || UPDATE=yes
if [ "$UPDATE" = yes ]; then
    echo '${b64}' | base64 -d > ${WIFI_BOOT}.new
    chmod +x ${WIFI_BOOT}.new
    mv -f ${WIFI_BOOT}.new ${WIFI_BOOT}
fi
${WIFI_BOOT} init >/dev/null 2>&1 && echo ok
`, 20000)
            if (!r || !r.success || !/(^|\n)ok(\n|$)/.test(r.content || '')) {
                wifiCtlFailT = Date.now()
                throw new Error(`WiFi 控制器安装失败: ${String((r && r.content) || '(无响应)').slice(0, 120)}`)
            }
            wifiCtlReady = true
            LOG('WiFi 控制器就绪（V9 兼容版）')
        }

        // v7.08：bootAuto 字段已移除（不再有开机自启概念）
        let wifiCache = { t: 0, ifaces: {}, coverage: 'standard', psm: 'off', ok: false }
        const getWifiState = async (force) => {
            const now = Date.now()
            if (!force && wifiCache.ok && (now - wifiCache.t) < 5000) return wifiCache
            try {
                await ensureWifiCtl()
                const r = await sh(`
${WIFI_BOOT} runtime 2>/dev/null
echo "COVERAGE=$(${WIFI_BOOT} coverage 2>/dev/null | head -1)"
echo "PSM=$(${WIFI_BOOT} runtime-psm 2>/dev/null | head -1)"
`, 12000)
                const out = (r && r.success && r.content) || ''
                const st = { t: now, ifaces: {}, coverage: wifiCache.coverage || 'standard', psm: wifiCache.psm || 'off', ok: false }
                out.split('\n').forEach(l => {
                    l = l.trim()
                    if (!l) return
                    if (l.startsWith('COVERAGE=')) {
                        const c = l.slice(9)
                        if (c === 'near' || c === 'standard' || c === 'wall') st.coverage = c
                        return
                    }
                    if (l.startsWith('PSM=')) {
                        const p = l.slice(4)
                        if (p === 'on' || p === 'off') st.psm = p
                        return
                    }
                    const m = l.match(/^(wlan\d+)=(.+)$/)
                    if (!m) return
                    if (m[2] === 'missing') { st.ifaces[m[1]] = { exists: false }; return }
                    const fields = { exists: true }
                    m[2].split('|').forEach(p => { const i = p.indexOf('='); if (i > 0) fields[p.slice(0, i)] = p.slice(i + 1) })
                    st.ifaces[m[1]] = fields
                })
                // v7.08：开机自启查询整段移除——频段开关由 uci 持久化，
                // 系统启动时 WiFi 服务自己会应用，不再需要任何自启脚本。
                // v6.94：双频合一状态并入 WiFi 状态（renderNetRow 依据 ws.dual 显示徽章）。
                // queryDualBand 自带 30s 缓存（命中时零 shell 开销）与失败降级（false 不拦截开关）。
                try { st.dual = await queryDualBand() } catch (e2) { st.dual = false }
                if (Object.keys(st.ifaces).length > 0 || /COVERAGE=(near|standard|wall)/.test(out) || /PSM=(on|off)/.test(out)) st.ok = true
                wifiCache = st
            } catch (e) {
                LOG('WiFi 状态查询失败:', e && e.message)
                // v6.95：失败分支 dual 保留旧值（从未成功过则保持 undefined→徽章隐藏），
                // 不再降级为 false——否则首次查询失败时 ifaces 为空，徽章会误显示「WiFi已关」。
                wifiCache = { t: now, ifaces: wifiCache.ifaces || {}, coverage: wifiCache.coverage || 'standard', psm: wifiCache.psm || 'off', dual: wifiCache.dual, ok: false }
            }
            return wifiCache
        }

        // ═══ v7.08 频段开关（前端）═══
        // 走 uci 通道，超时从 230s 降到 25s——不再需要等 radio 重启完成，
        // reload 已在后端后台化。返回值语义：
        //   { ok:true }                    成功
        //   { needConfirm: n }             2.4G 上有 n 台设备在线，需二次确认
        // 失败抛 Error，消息直接可展示给用户。
        const wifiSetBand = async (band, on, force) => {
            await ensureWifiCtl()
            const r = await sh(`${WIFI_BOOT} band-set ${band} ${on ? 'on' : 'off'} ${force ? 'force' : ''} 2>&1`, 25000)
            const out = String((r && r.content) || '')
            if (/REFUSE:5g_not_ready/.test(out)) throw new Error('5G 当前未在线，关闭 2.4G 会导致失联，已拒绝')
            if (/REFUSE:lbd_on/.test(out)) throw new Error('双频合一已开启，请先在中兴后台关闭「双频合一」再单独关 2.4G')
            const wm = out.match(/WARN:clients=(\d+)/)
            if (wm) return { needConfirm: parseInt(wm[1]) || 0 }
            if (!/OK:/.test(out)) throw new Error(`频段设置失败: ${out.slice(0, 120) || '(空响应)'}`)
            return { ok: true }
        }

        // ═══ v7.08 安全看门狗 ═══
        // 关闭 2.4G 后 25 秒做一次巡检：若另一频段（5G）掉线，立即自动复位全部频段。
        // 这是最后一道保险——即便 uci 通道本身没问题，也防止设备固件在
        // "radio 重启"过程中出现意外把 5G 一起带走。
        const bandWatchdog = async (band) => {
            await new Promise(res => setTimeout(res, 25000))
            try {
                const r = await sh(`${WIFI_BOOT} runtime 2>/dev/null`, 10000)
                const txt = String((r && r.content) || '')
                // 关的是 2.4G 就要确认 5G(wlan2) 仍在线；反之亦然
                const otherIface = band === '2g' ? 'wlan2' : 'wlan0'
                const re = new RegExp(otherIface + '=[^\\n]*oper=up')
                if (!re.test(txt)) {
                    LOG(`看门狗：关闭 ${band} 后 ${otherIface} 未在线，自动复位`)
                    await sh(`${WIFI_BOOT} rescue >/dev/null 2>&1`, 15000)
                    toast('检测到另一频段异常，已自动恢复全部 WiFi', 'red', 5000)
                    return false
                }
            } catch (e) { LOG('看门狗巡检跳过:', e && e.message) }
            return true
        }

        // ═══ v7.08 一键复位 ═══
        const wifiRescue = async () => {
            await ensureWifiCtl()
            const r = await sh(`${WIFI_BOOT} rescue 2>&1`, 20000)
            const out = String((r && r.content) || '')
            if (!/RESCUE:DONE/.test(out)) throw new Error(`复位失败: ${out.slice(0, 120) || '(空响应)'}`)
        }

        // ═══ v6.94 双频合一（双频合并）检测 ═══
        // 与「WiFi节能控制插件 v1.2.4」的 queryDualBand 同源：两插件行为一致，避免用户
        // 在任一插件里遇到"一边能关一边不能关"的困惑。
        // ZTE 随身WiFi（U60Pro/MU5250 同系）双频合一判定（只读，不修改任何配置）：
        //   1. wireless.zte_mbb.lbd = '1' → LBD 频段引导（双频合一）开启
        //      （LBD 开启时 2.4G/5G 共用同一 SSID，由 LBD daemon 自动引导设备漫游，
        //        readonly.lbd_suffix='_5G' 字段即 LBD 关闭时 5G 需加后缀的佐证）
        //   2. 兜底：main_2g.ssid 与 main_5g.ssid 完全同名 → 视为双频合一
        // 判定失败（uci 不可用等）默认返回 false，不阻塞正常开关操作（安全降级）。
        // 结果缓存 30s，随 getWifiState 的节奏刷新，避免每轮轮询都跑一次 uci。
        let _dualCache = { t: 0, v: false, ok: false }
        const queryDualBand = async () => {
            const now = Date.now()
            if (_dualCache.ok && (now - _dualCache.t) < 30000) return _dualCache.v
            try {
                const r = await sh(`
LBD=$(uci -q get wireless.zte_mbb.lbd 2>/dev/null)
S2=$(uci -q get wireless.main_2g.ssid 2>/dev/null)
S5=$(uci -q get wireless.main_5g.ssid 2>/dev/null)
echo "LBD=$LBD"
echo "S2=$S2"
echo "S5=$S5"
`, 8000)
                const out = String((r && r.success && r.content) || '')
                let lbd = '', s2 = '', s5 = ''
                out.split('\n').forEach(l => {
                    l = l.trim()
                    if (l.startsWith('LBD=')) lbd = l.slice(4)
                    else if (l.startsWith('S2=')) s2 = l.slice(3)
                    else if (l.startsWith('S5=')) s5 = l.slice(3)
                })
                const lbdOn = (lbd === '1' || lbd === 'on' || lbd === 'true')
                const ssidSame = (s2 !== '' && s5 !== '' && s2 === s5)
                const v = lbdOn || ssidSame
                _dualCache = { t: now, v: v, ok: true }
                if (v) LOG('双频合一已开启 (lbd=' + lbd + ', ssidSame=' + ssidSame + ')')
                return v
            } catch (e) {
                LOG('双频合一检测失败（安全降级为未开启）:', e && e.message)
                _dualCache = { t: now, v: false, ok: false }   // 不缓存失败结果，下次重试
                return false
            }
        }

        const wifiSetCoverage = async (mode) => {
            await ensureWifiCtl()
            const r = await sh(`${WIFI_BOOT} set-coverage ${mode} 2>&1; echo "rc=$?"`, 25000)
            const m = String((r && r.content) || '').match(/rc=(\d+)/)
            if (!r || !r.success || (m && m[1] !== '0')) throw new Error(`设置覆盖模式失败: ${String((r && r.content) || '(空)').slice(0, 120)}`)
        }

        const wifiSetPsm = async (target) => {
            await ensureWifiCtl()
            const r = await sh(`${WIFI_BOOT} set-psm ${target} web 2>/dev/null && echo ${target} > ${SCREEN_PSM_CONFIG} 2>/dev/null; echo "rc=$?"`, 30000)
            const m = String((r && r.content) || '').match(/rc=(\d+)/)
            if (!r || !r.success || (m && m[1] !== '0')) throw new Error(`WiFi PSM 设置失败: ${String((r && r.content) || '(空)').slice(0, 120)}`)
        }

        // v7.08：installBoot / removeBoot 整段删除——不再向任何系统启动脚本写入内容。
        // 频段开关状态由 uci 持久化，开机时 zwrt_wlan 自动应用，无需自启脚本。
        // 这是旧版"重启也无法恢复、只能恢复出厂"的直接原因，必须彻底移除。

        // ========== 网络制式（官方 SET_BEARER_PREFERENCE 协议，对齐手机端切换菜单） ==========
        // v6.87 清理：移除从未使用的 npKey 死变量
        let npMode = 'auto', npBusy = false, npLastQuery = 0
        // 六种模式：官方 BearerPreference 取值（来自设备原生 Web UI）
        const NP_OPTIONS = [
            { key: 'auto',  label: '5G/4G/3G', short: '自动',    str: 'WL_AND_5G' },
            { key: 'nsa',   label: '5G NSA',   short: '5G NSA', str: 'LTE_AND_5G' },
            { key: 'sa',    label: '5G SA',    short: '5G SA',  str: 'Only_5G' },
            { key: 'lte3g', label: '4G/3G',    short: '4G/3G',  str: 'WCDMA_AND_LTE' },
            { key: 'lte',   label: '仅 4G',    short: '仅4G',   str: 'Only_LTE' },
            { key: 'td',    label: '仅 3G',    short: '仅3G',   str: 'Only_WCDMA' }
        ]
        const NP_LABEL = {}; NP_OPTIONS.forEach(o => { NP_LABEL[o.key] = o.label })
        const NP_SHORT = {}; NP_OPTIONS.forEach(o => { NP_SHORT[o.key] = o.short })
        const NP_STR = {}; NP_OPTIONS.forEach(o => { NP_STR[o.key] = o.str })
        const npModeOf = (raw) => {
            if (raw == null) return null
            const s = String(raw).trim()
            if (!s) return null
            const hit = NP_OPTIONS.find(o => o.str.toLowerCase() === s.toLowerCase())
            if (hit) return hit.key
            const s2 = s.toLowerCase()
            if (/^\d+$/.test(s2)) {
                const idx = parseInt(s2, 10)
                if (idx >= 0 && idx < NP_OPTIONS.length) return NP_OPTIONS[idx].key
            }
            return null
        }
        // v6.87 清理：移除只写不读的 lastGoform 死变量
        const detectNp = async (d) => {
            try {
                // 优先：goform 轮询数据里的 net_select 字段（免登录）
                const v = d ? rawGet(d, 'net_select') : undefined
                if (v !== undefined && v !== '') {
                    const m = npModeOf(v)
                    if (m) { npMode = m; renderNp(); return }
                }
                // 兜底：低频独立查询（节流 60s，带 cmd=net_select 参数）
                const now = Date.now()
                if (now - npLastQuery > 60000) {
                    npLastQuery = now
                    const base = (typeof KANO_baseURL !== 'undefined' && KANO_baseURL) ? KANO_baseURL : '/api'
                    const res = await signedFetch(`${base}/goform/goform_get_cmd_process?isTest=false&cmd=net_select&_=${Date.now()}`, {
                        headers: (typeof common_headers !== 'undefined' && common_headers) ? { ...common_headers } : {}
                    })
                    if (res.ok) {
                        const j = await res.json().catch(() => null)
                        const v2 = j ? rawGet(j, 'net_select') : undefined
                        const m2 = npModeOf(v2)
                        if (m2) { npMode = m2 }
                    }
                }
            } catch (e) {}
            renderNp()
        }
        const setNetworkMode = async (mode) => {
            if (npBusy) return
            npBusy = true
            toast(`正在切换到「${NP_LABEL[mode]}」，设备将重新搜网…`, '')
            try {
                let okFlag = false, errMsg = ''
                // 通道A：复用 UFI-TOOLS 页面现成的 login/postData/SHA256（自动处理AD签名与Cookie）
                try {
                    if (typeof login === 'function' && typeof postData === 'function') {
                        const cookie = await login()
                        if (cookie) {
                            const res = await postData(cookie, { goformId: 'SET_BEARER_PREFERENCE', BearerPreference: NP_STR[mode] })
                            const j = await res.json().catch(() => null)
                            if (j && String(j.result) === 'success') okFlag = true
                            else errMsg = j ? String(j.result) : '响应解析失败'
                        } else errMsg = '登录失败'
                    } else errMsg = '无UFI函数'
                } catch (eA) { errMsg = 'A:' + (eA && eA.message || eA) }
                // 通道B：AT 指令兜底（AT+ZSETNWMODE，ZTE 私有指令）
                if (!okFlag) {
                    try {
                        const r = await sh(`sendat /dev/ttyGS0 'AT+ZSETNWMODE=1,${NP_STR[mode]}' 2>/dev/null || sendat 'AT+ZSETNWMODE=1,${NP_STR[mode]}' 2>/dev/null; echo "rc=$?"`, 20000)
                        const m = String((r && r.content) || '').match(/rc=(\d+)/)
                        if (r && r.success && m && m[1] === '0') okFlag = true
                        else errMsg = 'B:' + String((r && r.content) || '').slice(0, 80)
                    } catch (eB) { errMsg = 'B:' + (eB && eB.message || eB) }
                }
                if (okFlag) {
                    npMode = mode
                    renderNp()
                    toast(`已切换到「${NP_LABEL[mode]}」，正在重新搜网…`, 'green')
                    setTimeout(() => { refresh(true).catch(() => {}) }, 4000)
                } else {
                    toast(`切换失败：${errMsg || '设备未接受该设置'}`, 'red')
                    LOG('切换失败', mode, errMsg)
                }
            } finally { npBusy = false }
        }
        const renderNp = () => {
            const btn = document.getElementById('NSM_np_btn')
            if (btn) btn.textContent = NP_SHORT[npMode] || '自动'
            document.querySelectorAll('#NSM_net_content [data-np]').forEach(b => {
                const on = b.getAttribute('data-np') === npMode
                b.style.background = on ? 'rgba(96,165,250,0.22)' : 'rgba(255,255,255,0.08)'
                b.style.borderColor = on ? 'rgba(96,165,250,0.55)' : 'rgba(255,255,255,0.14)'
                const lb = b.querySelector('.np-lb')
                if (lb) {
                    lb.style.color = on ? '#93c5fd' : 'rgba(255,255,255,0.75)'
                    lb.style.fontWeight = on ? '700' : '400'
                }
                const dot = b.querySelector('.np-dot')
                if (dot) {
                    dot.style.border = on ? '5px solid #60a5fa' : '2px solid rgba(255,255,255,0.3)'
                    dot.style.background = on ? 'transparent' : 'transparent'
                    dot.style.boxShadow = on ? '0 0 6px rgba(96,165,250,0.5)' : 'none'
                }
            })
        }

        // ========== 格式化 ==========
        const fmtBytes = (b) => {
            b = Number(b) || 0
            if (b < 1048576) return (b / 1024).toFixed(1) + ' KB'
            if (b < 1073741824) return (b / 1048576).toFixed(1) + ' MB'
            return (b / 1073741824).toFixed(2) + ' GB'
        }
        // 频段显示格式化：LTE BAND 3 → B3，n41 → N41（v6.93 统一大写前缀，窄列不截断）
        const fmtBand = (b) => {
            if (b == null || b === '' || b === '--') return b
            const s = String(b).trim()
            const m = s.match(/^LTE\s*BAND\s*(\d+.*)$/i)
            if (m) return 'B' + m[1].trim()
            // v6.93：NR 频段统一大写 N 前缀（n41 → N41），弹窗明细与载波卡片风格一致
            const n = s.match(/^n(\d+)$/i)
            if (n) return 'N' + n[1]
            return s
        }
        const fmtUptime = (sec) => {
            sec = Math.floor(Number(sec) || 0)
            if (sec <= 0) return '--'
            const d = Math.floor(sec / 86400), h = Math.floor(sec % 86400 / 3600), m = Math.floor(sec % 3600 / 60)
            return d + '天' + h + '时' + m + '分'
        }
        const fmtKbps = (v) => {
            v = Number(v) || 0
            if (v >= 1000) return (v / 1000).toFixed(2) + ' Mbps'
            return Math.round(v) + ' Kbps'
        }
        const LTE_BW_EST = { 1: 20, 3: 20, 5: 5, 7: 20, 8: 5, 28: 10, 34: 20, 38: 20, 39: 20, 40: 20, 41: 20, 42: 20, 48: 20, 66: 20, 71: 10 }
        const estimateLteBw = (bandStr) => {
            const m = String(bandStr || '').match(/\d+/)
            if (!m) return null
            return LTE_BW_EST[parseInt(m[0])] || null
        }
        // v6.93 P1-4：NR 带宽估算表——旧代码 NR 缺带宽时复用 estimateLteBw，
        // n41 会被 LTE 表估成 20MHz（实际 60~100MHz），误差最高 5 倍。
        // 表值取国内主流部署的典型值（保守取向）：
        //   n41/n78/n79 大带宽 100M；n28 广电 30M；
        //   低频重耕频段 n1/n3/n5/n8/n20 为 10~30M 量级（绝无 100M 的可能）。
        const NR_BW_EST = { 1: 20, 3: 30, 5: 10, 8: 15, 20: 10, 28: 30, 41: 100, 77: 100, 78: 100, 79: 100 }
        const estimateNrBw = (bandStr) => {
            const m = String(bandStr || '').match(/(\d+)/)
            if (!m) return null
            return NR_BW_EST[parseInt(m[1])] || null
        }
        // v6.93 P2：带宽合法性白名单——parseCAState 第三层兜底"数字块"解析
        // 可能因固件格式漂移错位取值（bandwidth 取到 arfcn 等数字），
        // 单载波合法带宽只有固定几档，白名单外的值一律视为解析失败丢弃，
        // 让后续 est 估算链路兜底，宁可显示 ~ 估算值也不显示离谱实测值。
        // NR 白名单含 25M（3GPP TS 38.101 合法信道带宽）。
        const LTE_BW_VALID = [1.4, 3, 5, 10, 15, 20]
        const NR_BW_VALID = [5, 10, 15, 20, 25, 30, 40, 50, 60, 70, 80, 90, 100]
        const validBw = (v, isNR) => {
            const n = Number(v)
            if (!(n > 0)) return null
            const list = isNR ? NR_BW_VALID : LTE_BW_VALID
            // 容差 0.5：兼容个别固件返回 19.9 / 100.1 之类的舍入值
            const hit = list.find(t => Math.abs(t - n) <= 0.5)
            return hit || null
        }
        // v6.93 P1-2：复合带宽解析——旧实现 replace(/[^0-9.]/gi,'') 把 "100+100"
        // 拼成 100100 直接爆表；改为分量级提取求和，每个分量独立过白名单校验，
        // 全部合法才返回总和（"100+100"→200，"100"→100，"504990"→null，"abc"→null）。
        // 分量级校验同时解决了"复合值总和 200 会撞白名单上限"的矛盾——
        // 校验的是每个分量而非总和，CA 聚合总带宽可以合法超过单载波上限。
        const parseBwMulti = (s, isNR) => {
            if (s == null || s === '' || s === '--') return null
            const nums = String(s).match(/\d+(?:\.\d+)?/g)
            if (!nums) return null
            let sum = 0, n = 0
            for (const t of nums) {
                const v = validBw(parseFloat(t), isNR)
                if (!v) return null       // 任一分量非法 → 整体拒绝，走估算链路
                sum += v; n++
            }
            return n > 0 ? sum : null
        }
        // v6.93：显示层口径说明——载波级"实测/估算"互斥进桶（同一载波只进一边），
        // 总带宽 = val + est 相加（与 5GA 判定同口径）。卡片段显示用。
        const bwDisp = (realVal, estVal, isNR) => {
            // v6.93：显示前过分量级白名单，离谱值（疑似错位解析）降级走估算链路
            const v = parseBwMulti(realVal, isNR)
            if (v) return v + ' MHz'
            if (estVal) return '~' + estVal + ' MHz'
            return '-'
        }
        const cnCarrier = (name) => {
            if (!name || name === '--') return name
            const s = String(name).trim().toLowerCase()
            const rules = [
                [/china\s*mobile|cmcc|中国移动/, '中国移动'],
                [/china\s*unicom|cucc|中国联通/, '中国联通'],
                [/china\s*telecom|ctcc|中国电信/, '中国电信'],
                [/china\s*broadcasting|cbn|中国广电|广播/, '中国广电']
            ]
            for (let i = 0; i < rules.length; i++) if (rules[i][0].test(s)) return rules[i][1]
            return name
        }
        // 运营商品牌识别（返回 key）
        const carrierKeyOf = (name) => {
            if (!name || name === '--') return null
            const s = String(name).trim().toLowerCase()
            if (/china\s*mobile|cmcc|中国移动|cmcc\s*5g/.test(s)) return 'mobile'
            if (/china\s*unicom|cucc|中国联通/.test(s)) return 'unicom'
            if (/china\s*telecom|ctcc|中国电信/.test(s)) return 'telecom'
            if (/china\s*broadcasting|cbn|中国广电|广播/.test(s)) return 'cbn'
            return null
        }
        // 运营商品牌徽章（官方矢量 logo：Arcticons 开源库 china-mobile/unicom/telecom 路径；广电为波纹图形）
        const carrierIcon = (key) => {
            // viewBox 0 0 48 48 的官方线条路径
            const S = {
                mobile: ['linear-gradient(135deg,#0072ce 0%,#00a8e8 100%)', // 中国移动：官方双回纹M标
                    '<path fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M6 15.5S18 3 24 3s16 11 21 17"/><path fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M12 21s10-11 15-11s18 15 18 15"/><path fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M4 18s10 12 13 12s11-12 14-12s13 12 13 12"/><path fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M36 27S26 38 21 38S3 23 3 23"/><path fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M42 32.5S30 45 24 45S8 34 3 28"/>'],
                unicom: ['linear-gradient(135deg,#e60012 0%,#ff5a3c 100%)', // 中国联通：官方中国结标
                    '<path fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="m16.192 27.054l-5.112-5.305c-3.137-3.255-6.728-.153-6.576 2.83a3.794 3.794 0 0 0 6.673 2.185l5.015-5.304m5.2-5.654l5.015-4.919c3.597-3.528 9.406 1.23 5.208 5.401L16.377 31.43c-4.406 4.378 1.925 8.877 5.4 5.401l4.534-4.533"/><path fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="m26.31 15.902l-4.918-5.208c-3.344-3.54-9.08 1.388-5.401 5.112l15.527 15.722c4.21 4.26-1.84 9.372-5.497 5.786l-5.015-4.918m10.802-11.093l5.112 5.305c3.137 3.255 6.728.153 6.576-2.83a3.794 3.794 0 0 0-6.673-2.185l-5.015 5.304"/>'],
                telecom: ['linear-gradient(135deg,#1a56c4 0%,#3b8bff 100%)', // 中国电信：官方旋涡标
                    '<path fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M32.594 30.945c-.699 3.721-1.858 7.623-4.587 10.379c-1.448 1.698-3.58.263-4.378-1.309c-3.203-5.033-4.204-11.177-4.078-17.064c.238-5.273 1.327-10.719 4.28-15.176c1.004-2.257 3.892-1.907 5.083-.033c.618.721 1.11 1.542 1.534 2.389"/><path fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M16.729 8.329c-3.866 1.52-7.923 3.434-10.38 6.93c-1.334 1.724-1.104 4.41.746 5.669c3.317 2.357 7.647 2.446 11.563 2.332c6.782-.441 13.615-2.267 19.33-6.03c2.132-1.538 4.634-3.626 4.507-6.519c-.364-2.705-3.307-3.9-5.639-4.46a20 20 0 0 0-1.803-.34"/>'],
                cbn: ['linear-gradient(135deg,#00897b 0%,#20d3b2 100%)', // 中国广电：广播波纹图形
                    '<circle cx="20" cy="27.5" r="3.4" fill="#fff"/><path d="M13.5 21 A 9.2 9.2 0 0 1 26.5 21" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M8.5 15 A 16.5 16.5 0 0 1 31.5 15" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>']
            }
            if (!key || !S[key]) return ''
            const [bg, svg] = S[key]
            const vb = key === 'cbn' ? '0 0 40 40' : '0 0 48 48'
            return `<span style="display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:50%;background:${bg};flex-shrink:0;box-shadow:0 2px 6px rgba(0,0,0,0.35),inset 0 1px 1px rgba(255,255,255,0.25)"><svg viewBox="${vb}" style="width:18px;height:18px;display:block">${svg}</svg></span>`
        }

        // ========== 信号颜色 ==========
        const rsrpC = (v) => { v = parseInt(v); if (isNaN(v)) return '#fff'; if (v >= -90) return '#22c55e'; if (v >= -100) return '#fbbf24'; return '#ef4444' }
        const rsrqC = (v) => { v = parseFloat(v); if (isNaN(v)) return '#fff'; if (v >= -10) return '#22c55e'; if (v >= -15) return '#fbbf24'; return '#ef4444' }
        const snrC  = (v) => { v = parseFloat(v); if (isNaN(v)) return '#fff'; if (v >= 10) return '#22c55e'; if (v >= 5) return '#fbbf24'; return '#ef4444' }
        const rssiC = (v) => { v = parseInt(v); if (isNaN(v)) return '#fff'; if (v >= -70) return '#22c55e'; if (v >= -80) return '#fbbf24'; return '#ef4444' }
        // v6.95 能量条填充百分比（与上方颜色阈值对齐：红区 0~40% · 黄区 40~60% · 绿区 60~100%，条长与颜色语义自洽）
        // 量程：RSRP[-120,-70] RSRQ[-25,0] SINR[-5,20] RSSI[-100,-50]，边界恰为绿/黄/红阈值
        const rsrpP = (v) => { v = parseFloat(v); return isNaN(v) ? 50 : Math.max(0, Math.min(100, 2 * (v + 120))) }
        const rsrqP = (v) => { v = parseFloat(v); return isNaN(v) ? 50 : Math.max(0, Math.min(100, 4 * v + 100)) }
        const snrP  = (v) => { v = parseFloat(v); return isNaN(v) ? 50 : Math.max(0, Math.min(100, 4 * v + 20)) }
        const rssiP = (v) => { v = parseFloat(v); return isNaN(v) ? 50 : Math.max(0, Math.min(100, 2 * v + 200)) }

        // v7.07 信号值跨帧保持（30 秒）：goform 全量轮询在弱场/小区重选/空闲态测量
        // 关闭等场景下会短暂上报空值，四个射频指标若逐帧独立渲染，会出现
        // "RSRP/RSRQ/RSSI 闪成 -- 而仅 SINR 有值"的割裂观感（N28 弱场高发）。
        // holdIn() 逻辑：本帧有合法值 → 记录并返回；本帧为空 → 30 秒内沿用最近
        // 一次有效值，超时才放行为 null（sigCard 显示 --）。伪空值防御：'0'
        // 对 RSRP/RSRQ/RSSI 均非法，直接视为无效不写入缓存。
        // 缓存按 NS/LTE 命名空间隔离：NSA 双连接时 5G 与 4G 卡片同帧渲染，
        // 共用缓存会互相串值（如 LTE 空帧错用 NR 残留值）。
        const SIG_HOLD_MS = 30000
        const sigHoldNS = {
            NR:  { vals: { RSRP: null, RSRQ: null, RSSI: null, SINR: null }, ts: { RSRP: 0, RSRQ: 0, RSSI: 0, SINR: 0 } },
            LTE: { vals: { RSRP: null, RSRQ: null, RSSI: null, SINR: null }, ts: { RSRP: 0, RSRQ: 0, RSSI: 0, SINR: 0 } }
        }
        const holdIn = (ns, label, v) => {
            const c = sigHoldNS[ns]
            if (v != null && v !== '' && v !== '--' && String(v) !== '0') {
                c.vals[label] = v; c.ts[label] = Date.now(); return v
            }
            return (Date.now() - c.ts[label] < SIG_HOLD_MS && c.vals[label] != null) ? c.vals[label] : null
        }
        // v7.07 成组一致性兜底：RSRP/RSRQ/RSSI 全空而仅 SINR 有值在物理上不可能
        // 成立（SINR 依赖参考信号测量）。规则：仅当功率组（含保持值）至少一项
        // 有效时才显示 SINR；功率组彻底无值时，SINR 连同保持值一并放空——
        // 彻底杜绝"三个 -- + 一个孤立 8.5"的矛盾画面，也覆盖固件永久缺
        // 功率字段的场景（此时宁整组显示 --，也不显示孤立 SINR）。
        const sigGroup = (ns, rsrp, rsrq, rssi, sinr) => {
            const h = (label, v) => holdIn(ns, label, v)
            const pR = h('RSRP', rsrp), pQ = h('RSRQ', rsrq), pI = h('RSSI', rssi)
            const anyPower = (pR != null || pQ != null || pI != null)
            return {
                RSRP: pR, RSRQ: pQ, RSSI: pI,
                SINR: anyPower ? h('SINR', sinr) : null
            }
        }

        const signalBars = (n) => {
             n = parseInt(n) || 0
             // v7.01 信号条分级配色（直观显示信号好坏）：
             // 0格=灰#94a3b8(无信号) · 1格=红#f87171(差) · 2格=橙#fb923c(较差)
             // 3格=黄#fbbf24(良好) · 4格=黄绿#a3e635(好) · 5格=亮绿#4ade80(优秀)
             const colors = ['#94a3b8', '#f87171', '#fb923c', '#fbbf24', '#a3e635', '#4ade80']
             let h = '<div style="display:flex;gap:2px;align-items:flex-end;height:18px">'
             for (let i = 1; i <= 5; i++) {
                 const a = i <= n, c = a ? colors[Math.min(n, 5)] : (n === 0 ? colors[0] : 'rgba(255,255,255,.14)')
                 h += `<div style="width:5px;height:${5 + i * 3}px;border-radius:2px;background:${c};box-shadow:${a ? '0 0 8px ' + c + '66' : 'none'};transition:all .3s"></div>`
             }
             return h + '</div>'
         }

        // ===== 样式常量 =====
        const F = "font-family:-apple-system,'PingFang SC','Helvetica Neue',sans-serif"
        // ===== SVG 图标集（单色细线风格，与整体 UI 统一，替代 emoji）=====
        const ICO = {
            // 半圆调色：清晰/毛玻璃模式切换
            bg: '<svg viewBox="0 0 24 24" style="width:12px;height:12px;vertical-align:-2px"><path d="M12 3a9 9 0 1 0 0 18z" fill="currentColor" opacity="0.9"/><path d="M12 3a9 9 0 0 1 0 18" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
            // 水滴半填充：深色浓度调节
            drop: '<svg viewBox="0 0 24 24" style="width:12px;height:12px;vertical-align:-2px"><path d="M12 3.2c3.6 4.3 6 7.5 6 10.3a6 6 0 0 1-12 0c0-2.8 2.4-6 6-10.3z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7.5v8.6a3.2 3.2 0 0 1 0-8.6z" fill="currentColor"/></svg>',
            // 上/下箭头（速度指示）
            up: '<svg viewBox="0 0 24 24" style="width:10px;height:10px;vertical-align:-1px"><path d="M12 4l6 8h-4v8h-4v-8H6z" fill="currentColor"/></svg>',
            down: '<svg viewBox="0 0 24 24" style="width:10px;height:10px;vertical-align:-1px"><path d="M12 20l6-8h-4V4h-4v8H6z" fill="currentColor"/></svg>',
            // 折叠箭头（展开时向上）
            chev: '<svg viewBox="0 0 24 24" style="width:10px;height:10px;transition:transform .25s;vertical-align:-1px"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
            // 细线图标集（12px 线宽 2，12->16px 线宽 1.8 统一体量）
            gear: '<svg viewBox="0 0 24 24" style="width:13px;height:13px;vertical-align:-2px"><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/></svg>',
            bolt: '<svg viewBox="0 0 24 24" style="width:13px;height:13px;vertical-align:-2px"><path d="M13 2L5 13h6l-1 9 8-11h-6l1-9z" fill="currentColor"/></svg>',
            clock: '<svg viewBox="0 0 24 24" style="width:13px;height:13px;vertical-align:-2px"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7v5l3.5 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
            wifi: '<svg viewBox="0 0 24 24" style="width:13px;height:13px;vertical-align:-2px"><path d="M2.5 9.5a15 15 0 0 1 19 0M5.5 12.8a10 10 0 0 1 13 0M8.5 16a5.5 5.5 0 0 1 7 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="19" r="1.6" fill="currentColor"/></svg>',
            shield: '<svg viewBox="0 0 24 24" style="width:13px;height:13px;vertical-align:-2px"><path d="M12 2l8 3.5v5.5c0 5-3.5 8.5-8 11-4.5-2.5-8-6-8-11V5.5L12 2z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M8.5 12l2.5 2.5 4.5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
            thermo: '<svg viewBox="0 0 24 24" style="width:12px;height:12px;vertical-align:-1px"><path d="M10 4a2 2 0 0 1 4 0v9.3a4.5 4.5 0 1 1-4 0V4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="17" r="1.8" fill="currentColor"/></svg>',
            pc: '<svg viewBox="0 0 24 24" style="width:12px;height:12px;vertical-align:-1px"><rect x="3" y="4" width="18" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 20h8M12 16v4" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/></svg>',
            chart: '<svg viewBox="0 0 24 24" style="width:12px;height:12px;vertical-align:-1px"><path d="M4 20V10M10 20V4M16 20v-8M22 20H2" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/></svg>',
            cpu: '<svg viewBox="0 0 24 24" style="width:13px;height:13px;vertical-align:-2px"><rect x="7" y="7" width="10" height="10" rx="1.5" fill="none" stroke="currentColor" stroke-width="2"/><rect x="10" y="10" width="4" height="4" rx="0.5" fill="currentColor"/><path d="M9 4v3M15 4v3M9 17v3M15 17v3M4 9h3M4 15h3M17 9h3M17 15h3" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/></svg>',
            cell: '<svg viewBox="0 0 24 24" style="width:13px;height:13px;vertical-align:-2px"><path d="M10 2v6h4V2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><rect x="9" y="8" width="6" height="5" rx="1" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 13v9" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M7 22h10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M6.5 8a8 8 0 0 1 11 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" opacity="0.5"/><path d="M9 5.5a4.5 4.5 0 0 1 6 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" opacity="0.5"/></svg>',
            signal: '<svg viewBox="0 0 24 24" style="width:13px;height:13px;vertical-align:-2px"><rect x="2" y="14" width="4" height="8" rx="1" fill="currentColor"/><rect x="8.5" y="10" width="4" height="12" rx="1" fill="currentColor"/><rect x="15" y="6" width="4" height="16" rx="1" fill="currentColor"/><rect x="21.5" y="2" width="2.5" height="20" rx="1" fill="currentColor" opacity="0.4"/></svg>'
        }
        // 背景/清晰模式：检测到后台图片背景时自动切换（可手动切换，记忆在 localStorage）
        // - glass（默认）：毛玻璃 blur(18px)，适合纯色/渐变后台
        // - clear（清晰）：去掉 backdrop 模糊 + 深色底，壁纸清晰、文字更清楚
        // 深色浓度可调：NSM_bg_opacity ∈ {40,50,60,80,88,100}，默认 60%
        let nsmClearBg = false
        try { nsmClearBg = localStorage.getItem('NSM_bg_clear') === '1' } catch (e) {}
        let nsmOpacity = 60
        try {
            const _op = parseInt(localStorage.getItem('NSM_bg_opacity'))
            if ([40, 50, 60, 80, 88, 100].includes(_op)) nsmOpacity = _op
        } catch (e) {}
        const nsmCardBg = () => `rgba(13,17,28,${(nsmOpacity / 100).toFixed(2)})`
        // 卡片底色随记忆模式构建：clear=清晰深底（无模糊）/ glass=毛玻璃
        let CARD = (nsmClearBg ? `background:${nsmCardBg()}` : 'background:rgba(255,255,255,0.08);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px)')
            + ';border-radius:16px;border:1px solid rgba(255,255,255,0.18);box-shadow:0 8px 32px rgba(0,0,0,0.15)'
        const ROW_CARD = 'background:rgba(255,255,255,0.08);border-radius:8px;border:1px solid rgba(255,255,255,0.12)'
        const TAG = 'font-size:10px;color:rgba(255,255,255,0.55);background:rgba(255,255,255,0.12);padding:2px 8px;border-radius:8px;white-space:nowrap'
        const TOGGLE_ROW = 'display:flex;align-items:center;justify-content:space-between;padding:10px 12px;background:rgba(255,255,255,0.07);border-radius:10px;border:1px solid rgba(255,255,255,0.14);cursor:pointer;margin-top:8px'

        // 切换卡片背景模式：clear=清晰（无模糊+深底）/ glass=毛玻璃；浓度统一走 nsmCardBg()
        const applyBgMode = (clear) => {
            nsmClearBg = !!clear
            try { localStorage.setItem('NSM_bg_clear', nsmClearBg ? '1' : '0') } catch (e) {}
            const card = document.querySelector('#NET_SIG_MONITOR .nsc-card')
            if (card) {
                card.style.setProperty('background', nsmClearBg ? nsmCardBg() : 'rgba(255,255,255,0.08)', 'important')
                card.style.setProperty('backdrop-filter', nsmClearBg ? 'none' : 'blur(18px)', 'important')
                card.style.setProperty('-webkit-backdrop-filter', nsmClearBg ? 'none' : 'blur(18px)', 'important')
            }
            const btn = document.getElementById('NSM_bg_btn')
            if (btn) btn.innerHTML = ICO.bg + (nsmClearBg ? '清晰' : '毛玻璃')
        }
        // 调节深色浓度（仅清晰模式生效）：40→50→60→80→88→100 循环
        const applyBgOpacity = (val) => {
            nsmOpacity = val
            try { localStorage.setItem('NSM_bg_opacity', String(nsmOpacity)) } catch (e) {}
            if (nsmClearBg) {
                const card = document.querySelector('#NET_SIG_MONITOR .nsc-card')
                if (card) card.style.setProperty('background', nsmCardBg(), 'important')
            }
            const opBtn = document.getElementById('NSM_op_btn')
            if (opBtn) opBtn.textContent = nsmOpacity + '%'
            LOG('深色浓度: ' + nsmOpacity + '%')
        }
        // 自动检测后台是否设置了图片背景（body/html/固定全屏层/img 壁纸/常见壁纸类名）
        const detectBgImage = () => {
            try {
                const hasUrl = (s) => { s = String(s || ''); return s.indexOf('url(') >= 0 }
                const vw = window.innerWidth || 1, vh = window.innerHeight || 1
                // 1) body / html 自身的背景图
                if (hasUrl(getComputedStyle(document.body).backgroundImage)) return true
                if (hasUrl(getComputedStyle(document.documentElement).backgroundImage)) return true
                // 2) body 直接子元素中的固定/全屏图片层（壁纸最常见的挂载方式）
                const kids = document.body ? document.body.children : []
                for (let i = 0; i < kids.length && i < 60; i++) {
                    const cs = getComputedStyle(kids[i])
                    if (!hasUrl(cs.backgroundImage)) continue
                    if (cs.position === 'fixed' || cs.position === 'absolute') return true
                    const r = kids[i].getBoundingClientRect()
                    if (r.width >= vw * 0.8 && r.height >= vh * 0.8) return true
                }
                // 2.5) body/html 伪元素壁纸（::before/::after url()）
                for (const pe of ['::before', '::after']) {
                    if (hasUrl(getComputedStyle(document.body, pe).backgroundImage)) return true
                    if (hasUrl(getComputedStyle(document.documentElement, pe).backgroundImage)) return true
                }
                // 3) 视口中心元素祖先链上的全页图片背景（壁纸嵌在内容容器祖先上的情况）
                const el = document.elementFromPoint(Math.round(vw / 2), Math.round(vh / 2))
                for (let n = el, i = 0; n && n !== document.documentElement && i < 6; n = n.parentElement, i++) {
                    const cs = getComputedStyle(n)
                    if (!hasUrl(cs.backgroundImage)) continue
                    if (cs.position === 'fixed') return true
                    const r = n.getBoundingClientRect()
                    if (r.width >= vw * 0.9 && r.height >= vh * 0.9) return true
                }
                // 4) fixed/absolute 定位的全屏 <img>（以 img 标签实现的壁纸）
                const imgs = document.images || []
                for (let i = 0; i < imgs.length && i < 30; i++) {
                    const cs = getComputedStyle(imgs[i])
                    if (cs.position !== 'fixed' && cs.position !== 'absolute') continue
                    const r = imgs[i].getBoundingClientRect()
                    if (r.width >= vw * 0.8 && r.height >= vh * 0.8) return true
                }
                // 5) 常见壁纸类名兜底（类名含 bg/background/wallpaper 且带图片背景的元素）
                for (const sel of ['.bg-img', '.bg-image', '.bgImg', '.background-img', '.page-bg', '[class*="wallpaper"]', '[class*="background"]', '[class*="bg"]']) {
                    let nodes
                    try { nodes = document.querySelectorAll(sel) } catch (e) { continue }
                    for (let i = 0; i < nodes.length && i < 20; i++) {
                        const cs = getComputedStyle(nodes[i])
                        if (!hasUrl(cs.backgroundImage)) continue
                        if (cs.position === 'fixed' || cs.position === 'absolute') return true
                        const r = nodes[i].getBoundingClientRect()
                        if (r.width >= vw * 0.8 && r.height >= vh * 0.5) return true
                    }
                }
            } catch (e) {}
            return false
        }

        // v6.95 信号胶囊能量条化：胶囊内左侧起彩色填充条（长度=信号质量百分比），
        // 数值改纯白粗体居中（预览图方案）。填充底色/圆角/高度与旧版完全一致，
        // 配色沿用绿=好/黄=一般/红=差语义；渐变增强立体感。填充百分比由
        // pct 参数提供（各指标调用方按自身量程映射 0~100）。
        // v7.02 中文注解：四个射频指标英文缩写通俗化——在信号胶囊下方追加一行
        // 居中中文说明（字号 9px 与上方 RSRP 英文标签一致），不懂缩写也能看懂。
        // 映射表集中定义，未知标签（预留扩展）不显示注解，不影响布局。
        const SIG_CN = { RSRP: '信号功率', RSRQ: '信号质量', RSSI: '总场强度', SINR: '信干噪比' }
        const sigCard = (label, val, unit, color, pct) => {
            // v6.99 尾零清理：数据源常给出 -140.0/-43.0 这类无意义小数位，原样显示
            // 既冗长又更易触发胶囊截断，统一去掉纯零小数尾巴（17.6 这类有效小数保留）
            const v = val != null && val !== '' ? String(val).replace(/\.0+$/, '') : '--'
            const hasVal = v !== '--'
            // 填充条颜色：有值时用语义色（深色底部+亮色顶部渐变），无值时半透明灰
            const fillC = hasVal ? (color || '#22c55e') : '#6b7280'
            // 填充比例：调用方未传 pct 时按 50% 兜底（有值）/8%（无值）
            const p = hasVal ? Math.max(4, Math.min(100, (typeof pct === 'number' && !isNaN(pct)) ? pct : 50)) : 8
            // v6.99 自适应字号：数值+单位总字符过长（如 -140 dBm / 18.8 dBm）时自动降至 8px，
            // 防止等长胶囊内溢出截断（v6.97 的 10px 仍放不下会被截成 -1...）；
            // 常规 2~3 位数保持 11px 清晰显示；单位字号随数值联动（数值缩小时单位同步缩小）
            const fs2 = hasVal && (v.length + String(unit || '').length) > 6 ? 8 : 11
            const fsU = fs2 === 8 ? 7 : 9
            return `<div style="text-align:center;padding:8px 10px">
                <div style="font-size:9px;color:rgba(255,255,255,0.55);margin-bottom:4px;font-weight:600;text-transform:uppercase;letter-spacing:.5px">${label}</div>
                <div style="position:relative;height:22px;margin:0;width:100%;padding:0 6px;border-radius:11px;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.16);box-sizing:border-box;overflow:hidden">
                    <div style="position:absolute;left:0;top:0;height:100%;width:${p}%;background:linear-gradient(180deg,${fillC} 0%,${fillC}dd 100%);opacity:.9;border-radius:11px 0 0 11px"></div>
                    <div style="position:relative;display:flex;align-items:center;justify-content:center;gap:3px;height:100%;${F}"><span style="font-size:${fs2}px;font-weight:700;color:#ffffff;line-height:1;-webkit-text-stroke:0.03px rgba(15,23,42,0.85);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${v}</span>${hasVal ? `<span style="font-size:${fsU}px;font-weight:600;color:rgba(255,255,255,0.85);line-height:1;white-space:nowrap">${unit}</span>` : ''}</div>
                </div>
                ${SIG_CN[label] ? `<div style="font-size:9px;color:rgba(255,255,255,0.55);margin-top:4px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${SIG_CN[label]}</div>` : ''}
            </div>`
        }
        const bandTag = (label, val) => {
            const hasVal = val && val !== '--'
            return `<div style="flex:1;min-width:0;text-align:center">
                <div style="font-size:9px;color:rgba(255,255,255,0.5);font-weight:700;text-transform:uppercase;letter-spacing:.5px;margin-bottom:2px">${label}</div>
                <div style="font-size:14px;font-weight:800;color:${hasVal ? '#fff' : 'rgba(255,255,255,.3)'};${F};text-shadow:0 1px 2px rgba(0,0,0,.4);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${val || '--'}</div>
            </div>`
        }
        const infoBarHTML = (items) => {
            let tags = ''
            items.forEach(([label, val]) => { tags += bandTag(label, val) })
            return `<div style="margin-bottom:10px;padding:9px 8px;background:rgba(255,255,255,0.07);border-radius:8px;border:1px solid rgba(255,255,255,0.12);display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center">${tags}</div>`
        }
        const sectionTitleHTML = (text, subtitle, color) =>
            `<div style="display:flex;align-items:center;gap:8px;margin-bottom:10px">
                <div style="width:3px;height:16px;border-radius:2px;background:${color};box-shadow:none"></div>
                <span style="font-size:15px;font-weight:800;color:#fff;${F};text-shadow:0 1px 3px rgba(0,0,0,.4)">${text}</span>
                <span style="font-size:9px;color:rgba(255,255,255,0.7);padding:2px 8px;border-radius:8px;font-weight:700;text-transform:uppercase;letter-spacing:.5px;border:1px solid rgba(255,255,255,0.25);background:rgba(255,255,255,0.08)">${subtitle}</span>
            </div>`
        const carrierCard = (title, subtitle, color, infoItems, sigCards) =>
            `<div style="margin-top:8px;padding:14px;background:rgba(255,255,255,0.07);border-radius:12px;border:1px solid rgba(255,255,255,0.14)">
                ${sectionTitleHTML(title, subtitle, color)}
                ${infoBarHTML(infoItems)}
                <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px">${sigCards}</div>
            </div>`

        // ===== 解析 nrca/lteca =====
        // v7.04：重写 LTE CA 解析，支持 ZTE/固件常见的 "pci,band,type,arfcn,bandwidth;" 格式
        // 旧实现三种正则都无法解析此格式：
        //   1) hPattern 要求 (H: ...) 包裹 — 此格式无
        //   2) seqPattern 要求连续10个逗号数字 — 此格式是5个一组分号分隔
        //   3) chunk 分割按 ; 切得5个数字，但要求 >= 8 个才入库 — 被跳过
        // 新增第四层解析：按 ; 分割，每组5字段 = pci,band,type,arfcn,bandwidth
        // 再从 ltecasig 字段补充 rsrp/rsrq/sinr/rssi（按分号分隔的信号组对应）
        const parseCAState = (stateStr, isNR, sigStr) => {
            if (!stateStr || typeof stateStr !== 'string') return []
            const s = String(stateStr).trim()
            if (s === '0' || s === '' || s === 'false' || s === 'off') return []
            const cells = []
            const hPattern = /\(H:\s*([^)]+)\)/gi
            let m
            while ((m = hPattern.exec(s)) !== null) {
                const parts = m[1].split(',').map(v => v.trim())
                if (parts.length >= 8) {
                    cells.push({
                        type: parseInt(parts[0]) || 0, pci: parts[1] || '',
                        band: (isNR ? 'N' : 'B') + (parts[3] || ''), arfcn: parts[4] || '', bandwidth: parts[5] || '',
                        rsrp: parts[7] || null, rsrq: parts[8] || null, sinr: parts[9] || null,
                        rssi: parts[10] || null, isNR
                    })
                }
            }
            if (cells.length === 0) {
                const seqPattern = /(\d+),(\d+),(\d+),(\d+),(\d+),(\d+),(-?\d+),(-?[\d.]+),(-?[\d.]+),(-?[\d.]+)/g
                while ((m = seqPattern.exec(s)) !== null) {
                    const afterSinr = s.substring(m.index + m[0].length)
                    const rssiMatch = afterSinr.match(/^,(-?[\d.]+)/)
                    cells.push({
                        type: parseInt(m[1]) || 0, pci: m[2],
                        band: (isNR ? 'N' : 'B') + m[4], arfcn: m[5], bandwidth: m[6],
                        rsrp: m[8], rsrq: m[9], sinr: m[10],
                        rssi: rssiMatch ? rssiMatch[1] : null, isNR
                    })
                }
            }
            if (cells.length === 0) {
                const chunks = s.split(/[;|\n]/)
                for (const chunk of chunks) {
                    const nums = chunk.match(/-?\d+\.?\d*/g)
                    if (nums && nums.length >= 8) {
                        cells.push({
                            type: parseInt(nums[0]) || 0, pci: nums[1] || '',
                            band: (isNR ? 'N' : 'B') + (nums[3] || ''), arfcn: nums[4] || '', bandwidth: nums[5] || '',
                            rsrp: nums[7] || null, rsrq: nums[8] || null, sinr: nums[9] || null, rssi: nums[10] || null, isNR
                        })
                    }
                }
            }
            // v7.04 第四层：ZTE 简洁格式 "pci,band,type,arfcn,bandwidth;" 重复
            // 每组5个字段，信号数据从 ltecasig 字段按序补充
            // type=0 是 PCC（主载波），主载波已从 goform 主字段获取，这里跳过只取 SCell
            if (cells.length === 0) {
                const sigChunks = sigStr ? String(sigStr).trim().split(';').map(c => c.trim()).filter(c => c) : []
                const chunks = s.split(';').map(c => c.trim()).filter(c => c)
                chunks.forEach((chunk, idx) => {
                    const parts = chunk.split(',').map(v => v.trim())
                    if (parts.length >= 5) {
                        const type = parseInt(parts[2]) || 0
                        // type=0 是 PCC 主载波，跳过（主载波由 goform 主字段提供）
                        if (type === 0) return
                        const pci = parts[0] || ''
                        const band = parts[1] || ''
                        const arfcn = parts[3] || ''
                        const bandwidth = parts[4] || ''
                        // 从 ltecasig 对应位置取信号：rsrp,rsrq,sinr,rssi(,?,?)
                        let rsrp = null, rsrq = null, sinr = null, rssi = null
                        if (sigChunks[idx]) {
                            const sigParts = sigChunks[idx].split(',').map(v => v.trim())
                            if (sigParts.length >= 1) rsrp = sigParts[0] || null
                            if (sigParts.length >= 2) rsrq = sigParts[1] || null
                            if (sigParts.length >= 3) sinr = sigParts[2] || null
                            if (sigParts.length >= 4) rssi = sigParts[3] || null
                        }
                        cells.push({
                            type, pci, band: (isNR ? 'N' : 'B') + band,
                            arfcn, bandwidth, rsrp, rsrq, sinr, rssi, isNR
                        })
                    }
                })
            }
            return cells
        }

        // ========== 注入 UI ==========
        // v6.88 P1 修复：main() 注入前幂等（与 v6.81 线同源修复）。
        // SPA observer 双触发或升级替换残留时 main() 可能被并发调用两次，
        // 原实现会无条件插入第二个面板，而 getElementById 只命中第一个，
        // 第二个成为无人更新的僵尸面板。
        const existingPanel = document.getElementById('NET_SIG_MONITOR')
        if (existingPanel) existingPanel.remove()
        const container = document.querySelector('.functions-container') || document.body
        container.insertAdjacentHTML('afterend', `
<div id="NET_SIG_MONITOR" data-version="${VERSION}" style="width:100%;margin-top:14px;position:relative;${F};color:#eaf2ff;background:linear-gradient(135deg,rgba(96,165,250,0.12),rgba(16,185,129,0.08),rgba(168,85,247,0.10));border-radius:16px;padding:1px">
    <div class="nsc-card" style="${CARD};padding:16px">
        <style id="NSM_style">
            #NET_SIG_MONITOR .NSM_sw{display:flex;align-items:center;gap:6px;cursor:pointer;user-select:none;-webkit-user-select:none}
            #NET_SIG_MONITOR .NSM_sw .lb{font-size:11px;color:rgba(255,255,255,.85);font-weight:600;display:inline-flex;align-items:center;line-height:22px}
            #NET_SIG_MONITOR .NSM_sw .tk{width:38px;height:22px;border-radius:11px;background:rgba(255,255,255,.18);position:relative;transition:background .25s;flex-shrink:0;display:flex;align-items:center;justify-content:flex-start}
            #NET_SIG_MONITOR .NSM_sw .tk::after{content:'';position:absolute;top:2px;left:2px;width:18px;height:18px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.35);transition:left .25s}
            #NET_SIG_MONITOR .NSM_sw.on .tk{background:#22c55e}
            #NET_SIG_MONITOR .NSM_sw.on .tk::after{left:18px}
            #NET_SIG_MONITOR .NSM_sw.busy{opacity:.5;pointer-events:none}
            #NET_SIG_MONITOR .NSM_sw.dis{opacity:.35;pointer-events:none}
            #NET_SIG_MONITOR .NSM_bolt{animation:NSM_bolt_pulse 1.6s ease-in-out infinite}
            @keyframes NSM_bolt_pulse{0%,100%{opacity:1;filter:drop-shadow(0 0 1.5px rgba(253,224,71,0.9))}50%{opacity:0.55;filter:drop-shadow(0 0 0.5px rgba(253,224,71,0.3))}}
        </style>
        <div id="NSM_head" style="display:flex;justify-content:center;align-items:center;margin-bottom:12px;gap:8px;flex-wrap:wrap">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                <span style="font-size:16px;font-weight:800;color:#fff;${F};letter-spacing:.5px">设备监控</span>
                <span id="NSM_bat_badge" style="display:inline-flex;align-items:center;white-space:nowrap;line-height:1">--</span>
            </div>
<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;flex-shrink:0">
                <a id="NSM_op_btn" style="display:inline-flex;align-items:center;gap:3px;font-size:10px;font-weight:700;color:#c4b5fd;cursor:pointer;text-decoration:none;user-select:none;white-space:nowrap;padding:3px 9px;border-radius:10px;background:rgba(167,139,250,0.12);border:1px solid rgba(167,139,250,0.25)" title="调节卡片深色浓度（40%→100% 循环）">${ICO.drop}${nsmOpacity}%</a>
                <a id="NSM_bg_btn" style="display:inline-flex;align-items:center;gap:3px;font-size:10px;font-weight:700;color:#a5b4fc;cursor:pointer;text-decoration:none;user-select:none;white-space:nowrap;padding:3px 9px;border-radius:10px;background:rgba(96,165,250,0.10);border:1px solid rgba(96,165,250,0.22)" title="切换卡片背景模式：毛玻璃 / 清晰（有壁纸时推荐清晰）">${ICO.bg}${nsmClearBg ? '清晰' : '毛玻璃'}</a>
                <a id="NSM_collapse_btn" style="display:inline-flex;align-items:center;gap:3px;font-size:10px;font-weight:700;color:rgba(255,255,255,0.65);cursor:pointer;text-decoration:none;user-select:none;white-space:nowrap;padding:3px 9px;border-radius:10px;background:rgba(255,255,255,0.07);border:1px solid rgba(255,255,255,0.16)"><span id="NSM_chev">${ICO.chev}</span><span id="NSM_collapse_txt">收起</span></a>
            </div>
        </div>

        <div id="NSM_body">
        <div style="display:grid;grid-template-columns:1.3fr 1fr;gap:16px;align-items:stretch;margin-bottom:12px">
            <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;padding:9px 11px;background:rgba(255,255,255,0.07);border:1px solid rgba(255,255,255,0.12);border-radius:10px">
                <div style="display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap">
                    <span id="NSM_bars" title="信号强度" style="display:inline-flex;align-items:center"></span>
                    <span id="NSM_type" style="font-size:24px;font-weight:800;color:#fff;${F};letter-spacing:-1px;line-height:1;white-space:nowrap;flex-shrink:0">--</span>
                    <span id="NSM_ca_badge" style="display:none;font-size:9px;font-weight:800;padding:3px 8px;border-radius:8px;letter-spacing:1px">CA</span>
                </div>
                <div style="display:flex;align-items:center;justify-content:center;gap:6px;flex-wrap:wrap">
                    <span id="NSM_carrier_icon" style="display:none"></span>
                    <span id="NSM_carrier" style="font-size:12px;color:rgba(255,255,255,0.78);font-weight:600">--</span>
                    <span id="NSM_online" style="font-size:10px;font-weight:700;padding:1px 8px;border-radius:8px;background:rgba(255,255,255,0.18);border:1px solid rgba(255,255,255,0.25);width:38px;text-align:center;display:inline-flex;justify-content:center;flex-shrink:0">--</span>
                </div>
                <div style="display:flex;align-items:stretch;gap:6px;width:100%;margin-top:5px">
                    <span id="NSM_dBm" title="主载波 RSRP" style="display:inline-flex;align-items:center;justify-content:center;white-space:nowrap;flex-shrink:0">--</span>
                    <span id="NSM_bw_badge" title="载波聚合总带宽" style="display:inline-flex;align-items:center;justify-content:center;gap:3px;font-size:10px;font-weight:800;color:#93c5fd;${F};padding:2px 8px;border-radius:9px;background:rgba(96,165,250,0.12);border:1px solid rgba(96,165,250,0.4);white-space:nowrap;flex:4;min-width:0;overflow:hidden;text-overflow:ellipsis">--</span>
                </div>
                <div style="display:flex;align-items:stretch;gap:6px;width:100%;margin-top:5px">
                    <div id="NSM_qci" title="QoS 等级（QCI）" style="display:inline-flex;align-items:center;justify-content:center;gap:4px;font-size:10px;font-weight:800;color:#4ade80;${F};padding:2px 8px;border-radius:9px;background:rgba(34,197,94,0.12);border:1px solid rgba(74,222,128,0.4);white-space:nowrap;width:38px;box-sizing:content-box;flex-shrink:0;overflow:hidden;text-overflow:ellipsis"><span id="NSM_qci_val" style="overflow:hidden;text-overflow:ellipsis">--</span></div>
                    <div id="NSM_ambr" title="签约速度（上下行 AMBR）" style="display:inline-flex;align-items:center;justify-content:center;gap:4px;font-size:10px;font-weight:800;color:#4ade80;${F};padding:2px 8px;border-radius:9px;background:rgba(34,197,94,0.12);border:1px solid rgba(74,222,128,0.4);white-space:nowrap;flex:2;min-width:0;overflow:hidden;text-overflow:ellipsis"><span style="display:inline-flex;flex-shrink:0">${ICO.bolt}</span><span id="NSM_ambr_txt" style="overflow:hidden;text-overflow:ellipsis">--</span></div>
                </div>
            </div>
            <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;padding:9px 11px;background:rgba(255,255,255,0.07);border:1px solid rgba(255,255,255,0.12);border-radius:10px">
                    <span id="NSM_speed_up" style="display:inline-flex;align-items:center;justify-content:center;gap:3px;font-size:10px;font-weight:700;color:#93c5fd;padding:2px 9px;border-radius:9px;background:rgba(96,165,250,0.12);border:1px solid rgba(96,165,250,0.25);white-space:nowrap;width:100%;box-sizing:border-box;overflow:hidden;text-overflow:ellipsis;text-align:center">--</span>
                    <span id="NSM_speed_down" style="display:inline-flex;align-items:center;justify-content:center;gap:3px;font-size:10px;font-weight:700;color:#86efac;padding:2px 9px;border-radius:9px;background:rgba(34,197,94,0.12);border:1px solid rgba(34,197,94,0.25);white-space:nowrap;width:100%;box-sizing:border-box;overflow:hidden;text-overflow:ellipsis;text-align:center">--</span>
                <div id="NSM_uptime" title="系统运行时间" style="display:inline-flex;align-items:center;justify-content:center;gap:4px;font-size:10px;font-weight:800;color:#fbbf24;${F};padding:2px 8px;border-radius:9px;background:rgba(251,191,36,0.12);border:1px solid rgba(251,191,36,0.4);white-space:nowrap;width:100%;box-sizing:border-box;overflow:hidden;text-overflow:ellipsis;text-align:center"><span style="display:inline-flex;flex-shrink:0">${ICO.clock}</span><span id="NSM_uptime_txt" style="overflow:hidden;text-overflow:ellipsis">--</span></div>
                <div id="NSM_temp" style="display:flex;flex-direction:column;align-items:center;gap:5px;white-space:nowrap;width:100%">--</div>
            </div>
        </div>

        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">
            <div style="text-align:center;padding:8px 2px;${ROW_CARD}">
                <div style="font-size:9px;color:rgba(255,255,255,0.55);margin-bottom:3px;font-weight:600">今日流量</div>
                <div id="NSM_day_data" style="font-size:13px;font-weight:700;color:rgba(255,255,255,0.9);${F}">--</div>
            </div>
            <div style="text-align:center;padding:8px 2px;${ROW_CARD}">
                <div style="font-size:9px;color:rgba(255,255,255,0.55);margin-bottom:3px;font-weight:600">本月流量</div>
                <div id="NSM_month_data" style="font-size:13px;font-weight:700;color:rgba(255,255,255,0.9);${F}">--</div>
            </div>
            <div style="text-align:center;padding:8px 2px;${ROW_CARD}">
                <div style="font-size:9px;color:rgba(255,255,255,0.55);margin-bottom:3px;font-weight:600">更新时间</div>
                <div id="NSM_time" style="font-size:13px;font-weight:700;color:rgba(255,255,255,0.9);${F}">--</div>
            </div>
        </div>

        <div id="NSM_wpsm_toggle" style="${TOGGLE_ROW};cursor:pointer">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                <span style="display:inline-flex;color:rgba(255,255,255,0.6)">${ICO.wifi}</span>
                <span id="NSM_wpsm_title" style="font-size:13px;font-weight:600;color:rgba(255,255,255,0.85)">WiFi</span>
                <button id="NSM_wpsm_badge" type="button" style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:8px;background:rgba(255,255,255,0.12);border:1px solid rgba(255,255,255,0.2);color:rgba(255,255,255,0.85);cursor:pointer;white-space:nowrap">节能</button>
                <button id="NSM_cov_badge" type="button" style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:8px;background:rgba(255,255,255,0.12);border:1px solid rgba(255,255,255,0.2);color:rgba(255,255,255,0.85);cursor:pointer;white-space:nowrap">标准</button>
            </div>
            <span id="NSM_wpsm_arrow" style="font-size:12px;color:rgba(255,255,255,0.5)">▶ 展开</span>
        </div>
        <div id="NSM_wpsm_content" style="display:none;margin-top:6px;padding:10px 12px;background:rgba(255,255,255,0.07);border-radius:10px;border:1px solid rgba(255,255,255,0.14)">
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;justify-content:center">
                <div class="NSM_sw dis" id="NSM_sw_24g" title="2.4G WiFi 频段开关">
                    <span class="lb">2.4G</span><div class="tk"></div>
                </div>
                <div class="NSM_sw dis" id="NSM_sw_5g" title="5G WiFi 频段开关">
                    <span class="lb">5G</span><div class="tk"></div>
                </div>
                <button data-wpsm="on" id="NSM_wpsm_save" style="padding:5px 14px;border-radius:10px;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.14);color:rgba(255,255,255,0.75);font-size:11px;font-weight:700;cursor:pointer;transition:all .2s;white-space:nowrap">🍃 节能</button>
                <button data-wpsm="off" id="NSM_wpsm_perf" style="padding:5px 14px;border-radius:10px;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.14);color:rgba(255,255,255,0.75);font-size:11px;font-weight:700;cursor:pointer;transition:all .2s;white-space:nowrap">⚡ 性能</button>
                <div id="NSM_wpsm_rescue" title="一键恢复：把所有频段强制开启（uci 复位 + 重启 WiFi 服务）" style="display:flex;align-items:center;gap:6px;cursor:pointer;padding:5px 12px;border-radius:10px;background:rgba(239,68,68,0.14);border:1px solid rgba(239,68,68,0.45)">
                    <span style="font-size:11px;font-weight:800;color:#fca5a5;white-space:nowrap">⟳ 恢复全部 WiFi</span>
                </div>
                <div id="NSM_cov_row" style="display:flex;gap:8px">
                    <button data-cov="near" style="padding:5px 14px;border-radius:10px;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.14);color:rgba(255,255,255,0.75);font-size:11px;font-weight:700;cursor:pointer;transition:all .2s;white-space:nowrap">近距离</button>
                    <button data-cov="standard" style="padding:5px 14px;border-radius:10px;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.14);color:rgba(255,255,255,0.75);font-size:11px;font-weight:700;cursor:pointer;transition:all .2s;white-space:nowrap">标准</button>
                    <button data-cov="wall" style="padding:5px 14px;border-radius:10px;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.14);color:rgba(255,255,255,0.75);font-size:11px;font-weight:700;cursor:pointer;transition:all .2s;white-space:nowrap">穿墙</button>
                </div>
            </div>
        </div>

        <div id="NSM_net_toggle" style="${TOGGLE_ROW};cursor:pointer">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                <span style="display:inline-flex;color:rgba(255,255,255,0.6)">${ICO.signal}</span>
                <span style="font-size:13px;font-weight:600;color:rgba(255,255,255,0.85)">网络制式</span>
                <button id="NSM_np_btn" type="button" style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:8px;background:rgba(255,255,255,0.12);border:1px solid rgba(255,255,255,0.2);color:rgba(255,255,255,0.85);cursor:pointer;white-space:nowrap">自动</button>
            </div>
            <span id="NSM_net_arrow" style="font-size:12px;color:rgba(255,255,255,0.5)">▶ 展开</span>
        </div>
        <div id="NSM_net_content" style="display:none;margin-top:6px">
            <div style="padding:10px 12px;background:rgba(255,255,255,0.07);border-radius:10px;border:1px solid rgba(96,165,250,0.3)">
                <div style="display:flex;align-items:center;gap:6px;font-size:11px;font-weight:700;color:#93c5fd;margin-bottom:8px"><span style="display:inline-flex">${ICO.signal}</span>蜂窝网络模式优先级</div>
                <div style="display:flex;flex-direction:column;gap:6px">
                    <div data-np="auto" role="button" tabindex="0" style="display:flex;align-items:center;justify-content:space-between;padding:9px 12px;border-radius:10px;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.14);cursor:pointer">
                        <span class="np-lb" style="font-size:13px;color:rgba(255,255,255,0.75)">5G/4G/3G</span>
                        <span class="np-dot" style="width:16px;height:16px;border-radius:50%;border:2px solid rgba(255,255,255,0.3);background:transparent;flex-shrink:0;margin-left:10px"></span>
                    </div>
                    <div data-np="nsa" role="button" tabindex="0" style="display:flex;align-items:center;justify-content:space-between;padding:9px 12px;border-radius:10px;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.14);cursor:pointer">
                        <span class="np-lb" style="font-size:13px;color:rgba(255,255,255,0.75)">5G NSA</span>
                        <span class="np-dot" style="width:16px;height:16px;border-radius:50%;border:2px solid rgba(255,255,255,0.3);background:transparent;flex-shrink:0;margin-left:10px"></span>
                    </div>
                    <div data-np="sa" role="button" tabindex="0" style="display:flex;align-items:center;justify-content:space-between;padding:9px 12px;border-radius:10px;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.14);cursor:pointer">
                        <span class="np-lb" style="font-size:13px;color:rgba(255,255,255,0.75)">5G SA</span>
                        <span class="np-dot" style="width:16px;height:16px;border-radius:50%;border:2px solid rgba(255,255,255,0.3);background:transparent;flex-shrink:0;margin-left:10px"></span>
                    </div>
                    <div data-np="lte3g" role="button" tabindex="0" style="display:flex;align-items:center;justify-content:space-between;padding:9px 12px;border-radius:10px;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.14);cursor:pointer">
                        <span class="np-lb" style="font-size:13px;color:rgba(255,255,255,0.75)">4G/3G</span>
                        <span class="np-dot" style="width:16px;height:16px;border-radius:50%;border:2px solid rgba(255,255,255,0.3);background:transparent;flex-shrink:0;margin-left:10px"></span>
                    </div>
                    <div data-np="lte" role="button" tabindex="0" style="display:flex;align-items:center;justify-content:space-between;padding:9px 12px;border-radius:10px;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.14);cursor:pointer">
                        <span class="np-lb" style="font-size:13px;color:rgba(255,255,255,0.75)">仅 4G</span>
                        <span class="np-dot" style="width:16px;height:16px;border-radius:50%;border:2px solid rgba(255,255,255,0.3);background:transparent;flex-shrink:0;margin-left:10px"></span>
                    </div>
                    <div data-np="td" role="button" tabindex="0" style="display:flex;align-items:center;justify-content:space-between;padding:9px 12px;border-radius:10px;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.14);cursor:pointer">
                        <span class="np-lb" style="font-size:13px;color:rgba(255,255,255,0.75)">仅 3G</span>
                        <span class="np-dot" style="width:16px;height:16px;border-radius:50%;border:2px solid rgba(255,255,255,0.3);background:transparent;flex-shrink:0;margin-left:10px"></span>
                    </div>
                </div>
                <div style="font-size:10px;color:rgba(255,255,255,0.4);margin-top:8px;line-height:1.6">切换后设备将重新搜网，生效需数秒；2.4G / 5G 为 WiFi 频段开关，关闭对应频段后该频段已连接设备将断开。</div>
        </div>
        </div>

        <div id="NSM_freq_toggle" style="${TOGGLE_ROW}">
            <div style="display:flex;align-items:center;gap:8px">
                <span style="display:inline-flex;color:rgba(255,255,255,0.6)">${ICO.cpu}</span>
                <span style="font-size:13px;font-weight:600;color:rgba(255,255,255,0.85)">CPU 监控</span>
            </div>
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:flex-end">
                <span id="NSM_cpu_total" title="四核平均使用率（点击行展开查看每核频率与占用）" style="font-size:11px;font-weight:800;color:#4ade80;${F};padding:2px 9px;border-radius:9px;background:rgba(34,197,94,0.12);border:1px solid rgba(74,222,128,0.4);white-space:nowrap">--</span>
                <span id="NSM_gov_tag" style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:8px;background:rgba(167,139,250,0.2);border:1px solid rgba(167,139,250,0.4);color:#c4b5fd;white-space:nowrap">--</span>
                <span id="NSM_freq_arrow" style="font-size:12px;color:rgba(255,255,255,0.5)">▶ 展开</span>
            </div>
        </div>
        <div id="NSM_freq_content" style="display:none;margin-top:6px"></div>

        <div id="NSM_carriers_toggle" style="${TOGGLE_ROW}">
            <div style="display:flex;align-items:center;gap:8px">
                <span style="display:inline-flex;color:rgba(255,255,255,0.6)">${ICO.chart}</span>
                <span style="font-size:13px;font-weight:600;color:rgba(255,255,255,0.85)">载波详情</span>
                <span id="NSM_carriers_count" style="${TAG}">--</span>
            </div>
            <span id="NSM_carriers_arrow" style="font-size:12px;color:rgba(255,255,255,0.5)">▶ 展开</span>
        </div>
        <div id="NSM_carriers_content" style="display:none;margin-top:6px"></div>

        <div id="NSM_dev_toggle" style="${TOGGLE_ROW}">
            <div style="display:flex;align-items:center;gap:8px">
                <span style="display:inline-flex;color:rgba(255,255,255,0.6)">${ICO.shield}</span>
                <span style="font-size:13px;font-weight:600;color:rgba(255,255,255,0.85)">接入设备</span>
                <span id="NSM_dev_count" style="${TAG}">--</span>
            </div>
            <span id="NSM_dev_arrow" style="font-size:12px;color:rgba(255,255,255,0.5)">▶ 展开</span>
        </div>
        <div id="NSM_dev_content" style="display:none;margin-top:6px"></div>
        </div>
    </div>
</div>
`)

        // ===== 通用折叠条 =====
        // v6.86 P1 修复：localStorage 读取统一走安全助手。原 makeToggle/setCollapsed
        // 直接裸调 localStorage.getItem，在禁用存储的 WebView（SecurityError）里
        // 会在启动路径直接抛异常导致整个面板不渲染；写入侧原本就有 try/catch，读取侧补齐。
        const nsmLSGet = (k) => { try { return localStorage.getItem(k) } catch (e) { return null } }
        const makeToggle = (toggleId, contentId, arrowId, storeKey) => {
            const tg = document.getElementById(toggleId), ct = document.getElementById(contentId), ar = document.getElementById(arrowId)
            const setOpen = (open) => {
                ct.style.display = open ? 'block' : 'none'
                ar.textContent = open ? '▼ 收起' : '▶ 展开'
                try { localStorage.setItem(storeKey, open ? '1' : '0') } catch (e) {}
            }
            tg.addEventListener('click', () => setOpen(ct.style.display === 'none'))
            setOpen(nsmLSGet(storeKey) === '1')
            return setOpen
        }
        const bodyDom = document.getElementById('NSM_body')
        const collapseBtn = document.getElementById('NSM_collapse_btn')
        const COLLAPSE_KEY = 'NSM_collapsed'
        // ===== 折叠：收起时消除底部留白（隐藏分隔线/去掉下边距），箭头旋转 =====
        let nsmChevSvg = null
        const setCollapsed = (collapsed) => {
            bodyDom.style.display = collapsed ? 'none' : 'block'
            const txt = document.getElementById('NSM_collapse_txt')
            if (txt) txt.textContent = collapsed ? '展开' : '收起'
            // 箭头旋转：展开状态▽（点击收起），收起状态△（点击展开）
            if (!nsmChevSvg) nsmChevSvg = document.querySelector('#NSM_chev svg')
            if (nsmChevSvg) nsmChevSvg.style.transform = collapsed ? 'rotate(180deg)' : 'rotate(0deg)'
            const head = document.getElementById('NSM_head')
            if (head) head.style.marginBottom = collapsed ? '0' : '12px'
            // 收起时卡片底部内边距收窄，消除底部空洞
            const cardEl = document.querySelector('#NET_SIG_MONITOR .nsc-card')
            if (cardEl) cardEl.style.setProperty('padding-bottom', collapsed ? '12px' : '16px', 'important')
            try { localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0') } catch (e) {}
        }
        collapseBtn.addEventListener('click', () => setCollapsed(bodyDom.style.display !== 'none'))

        // ===== CPU 占用差值采样 =====
        let lastCpuStat = null
        const cpuUsage = {}
        const calcCpuUsage = (stat) => {
            const keys = Object.keys(stat).sort()
            if (!keys.length) return
            if (lastCpuStat) {
                keys.forEach(k => {
                    const prev = lastCpuStat[k], cur = stat[k]
                    if (!prev) return
                    const dTotal = cur.total - prev.total, dIdle = cur.idle - prev.idle
                    if (dTotal > 0) cpuUsage[k] = Math.max(0, Math.min(100, Math.round((1 - dIdle / dTotal) * 100)))
                })
            }
            lastCpuStat = JSON.parse(JSON.stringify(stat))
        }

        // ===== 电池徽章（SVG 电池 + 动态电量填充 + 百分比，随电量变色） =====
        // v6.96 电池徽章大改版（手机状态栏样式，与 v6.93 同步）：
        //   1. 电池外框 36×17 短厚造型（宽高比 2.1）+ 正极凸起，无外层胶囊裸显；
        //   2. 百分比数字内嵌电池：白色粗体 + 深色描边（paint-order=stroke），去 % 符号（手机同款）；
        //   3. 充电图标固定数字右侧：⚡闪电（呼吸动画）——数字与图标组合后在电池内水平居中，
        //      数字左端与图标右端各留均等内边距，1~3 位数均保持呼吸空间（间隙 2.0 单位）。
        //   4. 电量填充带视觉补偿：满格基准 32.8、公式 0.04+0.96×电量，
        //      74% 视觉占比约 76%（避免看着像六成电），100% 顶格，低电保底 1.8 可见；
        //   5. 电量 ≤20% 红 / 21~50% 黄 / >50% 绿；垂直中心线五元素全部对齐 y=13；
        //   6. stateKey 缓存：电量与充电状态不变时跳过 innerHTML 重建，
        //      呼吸动画得以连续播放不被轮询重启，同时减少无用 DOM 写入。
        const renderBatteryBadge = (cap, status) => {
            const el = document.getElementById('NSM_bat_badge')
            if (!el) return
            const s = String(status || '').trim().toLowerCase()
            const c = parseInt(cap)
            let color = '#4ade80'
            if (!isNaN(c)) {
                if (c <= 20) color = '#ef4444'
                else if (c <= 50) color = '#fbbf24'
            }
            // 电量填充（绿条饱满度与比例感）：
            //   满格基准 32.8（x:3.6~36.4，与描边内缘仅留 0.7 空隙，几乎顶满电池）；
            //   高 14（y:6~20，上下空隙 0.75，更饱满）；
            //   视觉补偿公式 0.04+0.96×pct：抵消描边/圆角造成的视觉缩短，
            //   74% 电量绿条视觉占比约 76%（旧版只有 64%，看着像六成电，比例失真）。
            const fillBase = 32.8
            const pctV = isNaN(c) ? 50 : c
            const w = Math.max(1.8, Math.min(fillBase, Math.round(fillBase * (0.04 + 0.96 * pctV / 100))))
            const charging = s === 'charging' || s === 'full'
            const pctText = isNaN(c) ? '--' : c + '%'
            el.title = charging ? '充电中 · ' + pctText : '电量 ' + pctText
            const stateKey = (isNaN(c) ? 'x' : c) + '|' + (charging ? 'chg' : 'bat')
            if (el.dataset.bk === stateKey) return
            el.dataset.bk = stateKey
            // 数字在左、图标在右，组合水平居中（手机状态栏样式）
            // 字号 11 + 字间距 0.5 文本宽度估算（Arial 数字 0.556em/字符实测校准）：
            //   两位数 13.0 / 一位数 6.2 / 三位数 19.6 / 未知 12.8，闪电宽 5.6，间隙 2.0
            const num = isNaN(c) ? '--' : String(c)
            const ls = 0.55   // 数字间字间距（74 的 7/4 之间稍舒展，多位数更均匀）
            const tw = num.length === 3 ? 21.4 : num.length === 1 ? 6.8 : num === '--' ? 14.0 : 14.2
            const iconW = 5.6, gap = 2.0, pad = 1.2
            const totalW = charging ? tw + gap + iconW : tw
            const numX = 4.5 + pad + Math.max(0, (31 - 2 * pad - totalW) / 2)
            // 字间距居中补偿：letter-spacing 会给末字符后也追加间隙，用 x 轴微调消除偏移
            const numXC = numX + ls / 2
            let iconSvg = ''
            if (charging) {
                // 闪电：宽 5.6 高 9.8，垂直中心对齐电池中心 y=13（y:8.1~17.9）
                const bx = numXC + tw + gap
                iconSvg = `<path class="NSM_bolt" d="M${(bx + 5.6).toFixed(1)} 8.1 L${bx.toFixed(1)} 13.9 H${(bx + 2.3).toFixed(1)} L${(bx + 1.2).toFixed(1)} 17.9 L${(bx + 5.6).toFixed(1)} 12.1 H${(bx + 3.3).toFixed(1)} Z" fill="#fde047" stroke="rgba(15,23,42,0.75)" stroke-width="0.3" stroke-linejoin="round" paint-order="stroke"/>`
            }
            el.innerHTML = `<svg viewBox="0 0 45 26" style="width:45px;height:26px;flex-shrink:0"><rect x="2" y="4.5" width="36" height="17" rx="4.5" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="1.8"/><rect x="40.2" y="9.8" width="2.4" height="6.4" rx="1.2" fill="rgba(255,255,255,0.55)"/><rect x="3.6" y="6" width="${w}" height="14" rx="3" fill="${color}"/>${iconSvg}<text x="${numXC.toFixed(1)}" y="17.3" font-size="12" font-weight="800" letter-spacing="${ls}" fill="#ffffff" stroke="rgba(15,23,42,0.85)" stroke-width="0.167" paint-order="stroke" font-family="Arial,sans-serif">${num}</text></svg>`
        }

        // ===== Governor → 模式映射 =====
        const GOV_MAP = {
            performance: ['性能模式', '#c4b5fd', 'rgba(167,139,250,0.2)', 'rgba(167,139,250,0.4)'],
            schedutil: ['均衡模式', '#4ade80', 'rgba(34,197,94,0.15)', 'rgba(34,197,94,0.35)'],
            interactive: ['均衡模式', '#4ade80', 'rgba(34,197,94,0.15)', 'rgba(34,197,94,0.35)'],
            ondemand: ['均衡模式', '#4ade80', 'rgba(34,197,94,0.15)', 'rgba(34,197,94,0.35)'],
            powersave: ['省电模式', '#fbbf24', 'rgba(251,191,36,0.15)', 'rgba(251,191,36,0.35)'],
            conservative: ['省电模式', '#fbbf24', 'rgba(251,191,36,0.15)', 'rgba(251,191,36,0.35)'],
            userspace: ['自定义', '#60a5fa', 'rgba(96,165,250,0.15)', 'rgba(96,165,250,0.35)']
        }
        let govBusy = false
        const setGovernor = async (governor, label) => {
            if (govBusy) return
            govBusy = true
            toast(`正在切换到 ${label} …`, '')
            try {
                await sh(`for p in /sys/devices/system/cpu/cpu*/cpufreq/scaling_governor /sys/devices/system/cpu/cpufreq/policy*/scaling_governor; do echo ${governor} > $p 2>/dev/null; done`, 8000)
                const rd = await sh('for c in /sys/devices/system/cpu/cpu*/cpufreq/scaling_governor; do echo "$c=$(cat $c 2>/dev/null)"; done', 8000)
                const out = (rd && rd.content) || ''
                const fails = []
                out.split('\n').forEach(line => {
                    const m = line.match(/^(.+)=(.+)$/)
                    if (m && m[2].trim() !== governor) fails.push(m[1])
                })
                if (fails.length === 0) toast(`已切换到 ${label} ✓`, 'green')
                else toast(`${label} 部分核心未生效（${fails.length}核失败）`, 'red')
                await getSysStat(true)
                renderGov()
            } catch (e) {
                toast(`切换失败: ${e && e.message || e}`, 'red')
            } finally { govBusy = false }
        }
        const renderGov = () => {
            const sys = sysCache || {}
            const gm = GOV_MAP[sys.governor]
            const govEl = document.getElementById('NSM_gov_tag')
            if (!govEl) return
            if (gm) {
                govEl.textContent = gm[0]
                govEl.style.color = gm[1]; govEl.style.background = gm[2]; govEl.style.borderColor = gm[3]
            } else {
                govEl.textContent = sys.governor || '--'
                govEl.style.color = 'rgba(255,255,255,0.6)'; govEl.style.background = 'rgba(255,255,255,0.08)'; govEl.style.borderColor = 'rgba(255,255,255,0.2)'
            }
            // v6.86 P2 修复：data-gov 选择器限定到本插件面板根容器。
            // 原全局 document.querySelectorAll('[data-gov]') 会命中页面上其他插件/页面
            // 自带的同名 data-gov 元素，造成跨插件视觉污染（样式被本插件的高亮逻辑改写）。
            const btns = document.querySelectorAll('#NET_SIG_MONITOR [data-gov]')
            const cur = sys.governor === 'performance' ? 'performance'
                : (sys.governor === 'powersave' || sys.governor === 'conservative') ? 'powersave'
                    : (sys.governor ? 'schedutil' : '')
            btns.forEach(b => {
                const k = b.getAttribute('data-gov')
                const active = (k === 'performance' && cur === 'performance') ||
                    (k === 'schedutil' && cur === 'schedutil') ||
                    (k === 'powersave' && cur === 'powersave')
                b.style.background = active ? 'rgba(167,139,250,0.25)' : 'rgba(255,255,255,0.08)'
                b.style.borderColor = active ? 'rgba(167,139,250,0.5)' : 'rgba(255,255,255,0.14)'
                b.style.color = active ? '#c4b5fd' : 'rgba(255,255,255,0.75)'
                b.style.fontWeight = active ? '700' : '400'
            })
        }

        // ===== 实时速率 =====
        // v6.88：lastAmbrDiagMsg 为 AMBR 诊断日志去重基线（跨 refresh 保持），
        // refresh 主循环 1.5s 一次，原 D 段日志每次都打造成控制台刷屏。
        let lastAmbrDiagMsg = null
        // 修复：ZTE goform API 的 realtime_rx_thrpt/realtime_tx_thrpt 字段刷新率约2-3秒，
        // 而插件轮询间隔为1秒，导致API返回缓存的旧值(0)时速度闪烁跳零。
        // 方案：1) 每次都更新 lastMono 基线；2) 当实时字段为0时用月流量差值兜底；
        //       3) 兜底也为0时保持上次有效速度（惯性保持3秒），避免持续下载时跳零。
        let lastMono = { t: 0, rx: 0, tx: 0 }
        let lastValidSpeed = { up: 0, down: 0, t: 0 }
        const speedKbps = (d) => {
            const now = Date.now()
            const rt = parseFloat(pick(d, 'realtime_tx_thrpt', 'realtime_tx_throughput', 'tx_thrpt'))
            const rr = parseFloat(pick(d, 'realtime_rx_thrpt', 'realtime_rx_throughput', 'rx_thrpt'))
            // Path A：设备实时字段有有效值时直接采用
            if (!isNaN(rt) && rt >= 0 && !isNaN(rr) && rr >= 0 && (rt > 0 || rr > 0)) {
                lastValidSpeed = { up: rt, down: rr, t: now }
            }
            // Path B：实时字段返回0时，用月流量差值兜底计算
            const mr = Number(pick(d, 'month_rx_bytes')) || 0
            const mt = Number(pick(d, 'month_tx_bytes')) || 0
            if (!lastValidSpeed.t || (rt === 0 && rr === 0) || (isNaN(rt) && isNaN(rr))) {
                let up = 0, down = 0
                if (lastMono.t && now > lastMono.t) {
                    const el = (now - lastMono.t) / 1000
                    const dRx = mr - lastMono.rx
                    const dTx = mt - lastMono.tx
                    if (dRx > 0 || dTx > 0) {
                        up = Math.max(0, dTx) * 8 / el / 1000
                        down = Math.max(0, dRx) * 8 / el / 1000
                        if (up > 0 || down > 0) {
                            lastValidSpeed = { up, down, t: now }
                        }
                    }
                }
            }
            // 无论走实时字段还是兜底，都刷新基线，避免长时间 Path A 后基线过期导致兜底算成 0
            lastMono = { t: now, rx: mr, tx: mt }
            // Path C：兜底也为0时，在3秒惯性窗口内保持上次有效速度
            if (lastValidSpeed.t && (now - lastValidSpeed.t) < 3000) {
                return { up: lastValidSpeed.up, down: lastValidSpeed.down }
            }
            return { up: 0, down: 0 }
        }

        // ===== CPU 频率 + 使用率合并渲染（含性能模式按钮） =====
        const cpuUColor = (u) => u >= 80 ? '#ef4444' : u >= 55 ? '#fbbf24' : '#22c55e'
        const renderFreqContent = (freqs, govName, governors) => {
            if (!document.getElementById('NSM_freq_content')) return
            const keys = Object.keys(freqs).sort()
            let grid = ''
            keys.forEach((k, i) => {
                const u = cpuUsage[k]
                const hasU = u != null && !isNaN(u)
                grid += `<div style="text-align:center;padding:10px 4px 8px;background:rgba(255,255,255,0.07);border-radius:8px;border:1px solid rgba(255,255,255,0.12)">
                    <div style="font-size:9px;color:rgba(255,255,255,0.55);font-weight:600">核${i + 1}</div>
                    <div style="font-size:17px;font-weight:700;color:#fff;${F};line-height:1.2">${freqs[k] || '--'}</div>
                    <div style="font-size:9px;color:rgba(255,255,255,0.45);margin-bottom:6px">MHz${hasU ? ' <span style="color:' + cpuUColor(u) + ';font-weight:700">· ' + u + '%</span>' : ''}</div>
                    <div style="height:5px;border-radius:3px;background:rgba(255,255,255,0.12);overflow:hidden">
                        <div style="height:100%;width:${hasU ? Math.min(100, u) : 0}%;border-radius:3px;background:${hasU ? cpuUColor(u) : 'transparent'};transition:width .5s"></div>
                    </div>
                </div>`
            })
            const avail = governors || []
            const hasPS = avail.includes('powersave'), hasSU = avail.includes('schedutil') || avail.includes('interactive') || avail.includes('ondemand'), hasPF = avail.includes('performance')
            const freqHTML =
                (keys.length ? `<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px">${grid}</div>` : `<div style="padding:14px;text-align:center;color:rgba(255,255,255,0.25);font-size:12px">无频率数据</div>`) +
                `<div style="margin-top:8px;padding:10px 12px;background:rgba(255,255,255,0.07);border-radius:8px;border:1px solid rgba(167,139,250,0.3)">
                    <div style="display:flex;align-items:center;gap:6px;font-size:11px;font-weight:700;color:#c4b5fd;margin-bottom:8px"><span style="display:inline-flex">${ICO.bolt}</span>性能模式调节（governor: ${esc(govName || '--')}）</div>
                    <div style="display:flex;gap:8px;flex-wrap:wrap">
                        <button data-gov="powersave" style="flex:1;min-width:80px;padding:8px 0;border-radius:10px;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.14);color:rgba(255,255,255,0.75);font-size:12px;cursor:pointer;${hasPS ? '' : 'opacity:.4'}">省电模式</button>
                        <button data-gov="schedutil" style="flex:1;min-width:80px;padding:8px 0;border-radius:10px;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.14);color:rgba(255,255,255,0.75);font-size:12px;cursor:pointer;${hasSU ? '' : 'opacity:.4'}">均衡模式</button>
                        <button data-gov="performance" style="flex:1;min-width:80px;padding:8px 0;border-radius:10px;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.14);color:rgba(255,255,255,0.75);font-size:12px;cursor:pointer;${hasPF ? '' : 'opacity:.4'}">性能模式</button>
                    </div>
                </div>`
            const freqEl = document.getElementById('NSM_freq_content')
            if (freqEl && freqEl.__sig !== freqHTML) { freqEl.innerHTML = freqHTML; freqEl.__sig = freqHTML }
            document.querySelectorAll('#NSM_freq_content [data-gov]').forEach(b => {
                b.onclick = async (ev) => {
                    ev.stopPropagation()
                    const k = b.getAttribute('data-gov')
                    if (k === 'powersave') await setGovernor('powersave', '省电模式')
                    else if (k === 'schedutil') await setGovernor(sysCache && sysCache.governors && sysCache.governors.includes('schedutil') ? 'schedutil' : (sysCache && sysCache.governors || []).find(g => ['schedutil', 'interactive', 'ondemand'].includes(g)) || 'schedutil', '均衡模式')
                    else await setGovernor('performance', '性能模式')
                }
            })
            renderGov()
        }

        // ===== 接入设备渲染 =====
        const renderDevices = (arpList, leases) => {
            const el = document.getElementById('NSM_dev_content')
            if (!el) return
            if (!arpList.length) { el.innerHTML = `<div style="padding:16px;text-align:center;color:rgba(255,255,255,0.25);font-size:12px">暂无设备接入</div>`; return }
            let h = ''
            arpList.forEach(a => {
                const l = leases[a.mac] || {}
                const name = l.name || ('设备_' + a.mac.slice(-5).replace(/:/g, ''))
                h += `<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 12px;background:rgba(255,255,255,0.07);border-radius:8px;border:1px solid rgba(255,255,255,0.12);margin-bottom:6px">
                    <div style="display:flex;align-items:center;gap:8px">
                        <span style="display:inline-flex;color:rgba(255,255,255,0.55)">${ICO.pc}</span>
                        <div>
                            <div style="font-size:12px;font-weight:600;color:#fff">${esc(name)}</div>
                            <div style="font-size:10px;color:rgba(255,255,255,0.45);margin-top:2px">${esc(a.ip)} · ${esc(a.mac)}</div>
                        </div>
                    </div>
                    <span style="font-size:9px;font-weight:700;color:#4ade80;background:rgba(34,197,94,0.12);border:1px solid rgba(34,197,94,0.3);padding:2px 8px;border-radius:8px">在线</span>
                </div>`
            })
            el.innerHTML = h
        }

        // ===== 网络制式行 / 覆盖模式 渲染与绑定 =====
        const renderNetRow = (ws) => {
            const el24 = document.getElementById('NSM_sw_24g'), el5 = document.getElementById('NSM_sw_5g')
            if (!el24 || !el5) return
            const s24 = (ws && ws.ifaces && ws.ifaces.wlan0) || null
            const s5 = (ws && ws.ifaces && ws.ifaces.wlan2) || null
            const up24 = !!(s24 && s24.exists && /^up$/i.test(s24.oper || ''))
            const up5 = !!(s5 && s5.exists && /^up$/i.test(s5.oper || ''))
            el24.classList.toggle('on', up24)
            el5.classList.toggle('on', up5)
            el24.classList.toggle('dis', !(s24 && s24.exists))
            el5.classList.toggle('dis', !(s5 && s5.exists))
            const c24 = s24 && s24.clients ? (parseInt(s24.clients) || 0) : 0
            const c5 = s5 && s5.clients ? (parseInt(s5.clients) || 0) : 0
            el24.title = `2.4G WiFi（${c24} 台设备接入）`
            el5.title = `5G WiFi（${c5} 台设备接入）`
            // v6.95：双频徽章常显 + 直接反映在线状态（与旧版后台 v6.91 同步，用户一眼看懂）：
            //   双频合一开启          → 蓝色「双频合一」（该状态无法单独关频段，必须醒目提示）
            //   双频分开 + 两频段均开 → 绿色「双频在线」
            //   双频分开 + 仅 2.4G 开 → 绿色「2.4G在线」
            //   双频分开 + 仅 5G 开   → 绿色「5G在线」
            //   双频分开 + 均已关闭   → 灰色「WiFi已关」
            // 在线状态取自上方的 up24/up5（wlan0/wlan2 运行态实时判定）；
            // dual === undefined 表示状态从未就绪（首次加载/查询从未成功），此时隐藏徽章避免误导。
            const dualRaw = ws && ws.dual
            let dbadge = document.getElementById('NSM_dual_badge')
            if (dualRaw === undefined) {
                if (dbadge) dbadge.style.display = 'none'
            } else {
                if (!dbadge) {
                    dbadge = document.createElement('button')
                    dbadge.id = 'NSM_dual_badge'
                    dbadge.type = 'button'
                    dbadge.style.cssText = 'font-size:10px;font-weight:700;padding:2px 8px;border-radius:8px;cursor:default;white-space:nowrap'
                    const titleEl = document.getElementById('NSM_wpsm_title')
                    if (titleEl && titleEl.parentElement) titleEl.insertAdjacentElement('afterend', dbadge)
                }
                if (dualRaw) {
                    dbadge.textContent = '双频合一'
                    dbadge.title = '双频合一已开启：2.4G 与 5G 共用同一 SSID，由 LBD 自动引导漫游。此状态下无法单独关闭某个频段。'
                    dbadge.style.color = '#93c5fd'
                    dbadge.style.background = 'rgba(96,165,250,0.15)'
                    dbadge.style.border = '1px solid rgba(96,165,250,0.45)'
                } else if (up24 && up5) {
                    dbadge.textContent = '双频在线'
                    dbadge.title = '双频分开模式：2.4G 与 5G 均在线广播（各自独立 SSID，可单独关闭任一频段）。'
                    dbadge.style.color = '#4ade80'
                    dbadge.style.background = 'rgba(34,197,94,0.12)'
                    dbadge.style.border = '1px solid rgba(74,222,128,0.4)'
                } else if (up24) {
                    dbadge.textContent = '2.4G在线'
                    dbadge.title = '双频分开模式：仅 2.4G 频段在线，5G 频段已关闭。'
                    dbadge.style.color = '#4ade80'
                    dbadge.style.background = 'rgba(34,197,94,0.12)'
                    dbadge.style.border = '1px solid rgba(74,222,128,0.4)'
                } else if (up5) {
                    dbadge.textContent = '5G在线'
                    dbadge.title = '双频分开模式：仅 5G 频段在线，2.4G 频段已关闭。'
                    dbadge.style.color = '#4ade80'
                    dbadge.style.background = 'rgba(34,197,94,0.12)'
                    dbadge.style.border = '1px solid rgba(74,222,128,0.4)'
                } else {
                    dbadge.textContent = 'WiFi已关'
                    dbadge.title = '2.4G 与 5G 频段均已关闭。'
                    dbadge.style.color = 'rgba(255,255,255,0.55)'
                    dbadge.style.background = 'rgba(255,255,255,0.10)'
                    dbadge.style.border = '1px solid rgba(255,255,255,0.25)'
                }
                dbadge.style.display = ''
            }
        }

        // v6.89：COV_LABEL 前置到 renderCoverage 之前定义（近距离/标准/穿墙 中文名映射）
        const COV_LABEL = { near: '近距离', standard: '标准', wall: '穿墙' }
        const renderCoverage = (cur) => {
            // v6.90：覆盖徽章同步改为小号轻量标签配色（蓝紫色系，透明度对齐 gov_tag 风格）。
            const badge = document.getElementById('NSM_cov_badge')
            if (badge) {
                const label = COV_LABEL[cur] || COV_LABEL.standard
                badge.textContent = label
                badge.title = `当前信号覆盖：${label}（点击对应按钮可切换）`
                badge.style.color = '#c7d2fe'
                badge.style.background = 'rgba(99,102,241,0.18)'
                badge.style.border = '1px solid rgba(99,102,241,0.45)'
            }
            document.querySelectorAll('#NSM_cov_row [data-cov]').forEach(b => {
                const on = b.getAttribute('data-cov') === cur
                b.style.background = on ? 'rgba(99,102,241,0.75)' : 'rgba(255,255,255,0.10)'
                b.style.color = on ? '#fff' : 'rgba(255,255,255,0.6)'
                b.style.boxShadow = on ? '0 0 10px rgba(99,102,241,0.45)' : 'none'
            })
        }

        let wpsmBusy = false
        const renderWifiPsm = (psm) => {
            const btnSave = document.getElementById('NSM_wpsm_save')
            const btnPerf = document.getElementById('NSM_wpsm_perf')
            if (!btnSave || !btnPerf) return
            const isSave = psm === 'on'
            const isPerf = psm === 'off'
            // v6.90：徽章改为小号轻量标签样式（对齐 CPU 监控行「均衡模式」gov_tag 规格：
            // 10px 字号 / 2px 8px 内边距 / 8px 圆角 / 半透明底 + 细边框 + 彩色文字），
            // 纯文字「性能/节能」与「穿墙」等两字徽章宽度一致；
            // 节能=绿色系 / 性能=橙色系，与面板内按钮高亮颜色语义一致。
            const badge = document.getElementById('NSM_wpsm_badge')
            if (badge) {
                badge.textContent = isPerf ? '性能' : '节能'
                badge.title = isPerf ? '当前：性能模式（PSM 关闭，WiFi 满血运行）' : '当前：节能模式（PSM 开启，WiFi 休眠省电）'
                badge.style.color = isPerf ? '#ffb74d' : '#81c784'
                badge.style.background = isPerf ? 'rgba(255,152,0,0.15)' : 'rgba(76,175,80,0.15)'
                badge.style.border = '1px solid ' + (isPerf ? 'rgba(255,152,0,0.45)' : 'rgba(76,175,80,0.45)')
            }
            btnSave.style.background = isSave ? 'rgba(76,175,80,0.25)' : 'rgba(255,255,255,0.08)'
            btnSave.style.borderColor = isSave ? 'rgba(76,175,80,0.6)' : 'rgba(255,255,255,0.14)'
            btnSave.style.color = isSave ? '#81c784' : 'rgba(255,255,255,0.75)'
            btnSave.style.boxShadow = isSave ? '0 0 8px rgba(76,175,80,0.3)' : 'none'
            btnPerf.style.background = isPerf ? 'rgba(255,152,0,0.25)' : 'rgba(255,255,255,0.08)'
            btnPerf.style.borderColor = isPerf ? 'rgba(255,152,0,0.6)' : 'rgba(255,255,255,0.14)'
            btnPerf.style.color = isPerf ? '#ffb74d' : 'rgba(255,255,255,0.75)'
            btnPerf.style.boxShadow = isPerf ? '0 0 8px rgba(255,152,0,0.3)' : 'none'
        }

        const bindWifiPsm = () => {
            const btnSave = document.getElementById('NSM_wpsm_save')
            const btnPerf = document.getElementById('NSM_wpsm_perf')
            const handler = async (target, label) => {
                if (wpsmBusy || wifiCache.psm === target) return
                wpsmBusy = true
                toast(`正在切换到 WiFi ${label} …`, '')
                try {
                    await wifiSetPsm(target)
                    await getWifiState(true)
                    renderWifiPsm(wifiCache.psm)
                    toast(`已切换到 WiFi ${label} ✓`, 'green')
                } catch (e) {
                    toast(`WiFi ${label} 切换失败: ${e && e.message || e}`, 'red')
                    try { await getWifiState(true) } catch (e2) {}
                    renderWifiPsm(wifiCache.psm)
                } finally { wpsmBusy = false }
            }
            if (btnSave) btnSave.addEventListener('click', (ev) => { ev.stopPropagation(); handler('on', '节能模式') })
            if (btnPerf) btnPerf.addEventListener('click', (ev) => { ev.stopPropagation(); handler('off', '性能模式') })
        }

        // v7.08：renderBootAuto / bindBootAuto 已移除（不再有开机自启概念）。
        // 替换为「恢复全部 WiFi」按钮：任何情况下都能一键把两频段强制开启，
        // 走 band_rescue（uci 全量复位 + 后台 reload），不依赖任何历史状态。
        let rescueBusy = false
        const bindRescue = () => {
            const el = document.getElementById('NSM_wpsm_rescue')
            if (!el) return
            el.addEventListener('click', async (ev) => {
                ev.stopPropagation()
                if (rescueBusy) return
                const ok = await promptConfirm('恢复全部 WiFi ?',
                    '将把 2.4G 与 5G 频段全部强制开启，并重启 WiFi 服务。<br>WiFi 会断开重连约 5~10 秒。')
                if (!ok) { toast('已取消'); return }
                rescueBusy = true
                toast('正在恢复全部 WiFi …', '')
                try {
                    await wifiRescue()
                    await new Promise(res => setTimeout(res, 6000))
                    await getWifiState(true)
                    renderNetRow(wifiCache)
                    toast('已恢复全部 WiFi ✓', 'green')
                } catch (e) {
                    toast(`恢复失败: ${e && e.message || e}`, 'red', 5000)
                } finally { rescueBusy = false }
            })
        }

        // 二选一确认（关闭 WiFi 频段可能掐掉当前连接）
        const promptConfirm = (title, body) => new Promise((resolve) => {
            if (typeof createFixedToast !== 'function') {
                try { resolve(confirm(`${title}\n${body.replace(/<[^>]+>/g, '')}`)) } catch (e) { resolve(false) }
                return
            }
            try {
                const { el, close } = createFixedToast('NSM_confirm_toast', `
<div style="pointer-events:all;width:88vw;max-width:420px;">
    <div class="title" style="margin:0">${title}</div>
    <div style="margin-top:10px;font-size:.7rem;line-height:1.7;">${body}</div>
    <div style="margin-top:12px;text-align:right;">
        <button class="NSM_confirm_ok">确认关闭</button>
        <button class="NSM_confirm_cancel">取消</button>
    </div>
</div>`)
                el.querySelector('.NSM_confirm_ok').onclick = () => { close(); resolve(true) }
                el.querySelector('.NSM_confirm_cancel').onclick = () => { close(); resolve(false) }
            } catch (e) { resolve(false) }
        })

        // ═══ v7.08 频段开关交互 ═══
        // band: '2g' | '5g'（后端 uci 标识），label 仅用于提示文案
        const bindBandSw = (el, band, label) => {
            if (!el) return
            el.addEventListener('click', async (ev) => {
                ev.stopPropagation()
                if (el.classList.contains('dis') || el.classList.contains('busy')) return
                const targetUp = !el.classList.contains('on')

                // 双频合一保护（保留原逻辑）：同 SSID 时单独关任一频段都会让客户端掉线
                if (!targetUp) {
                    const dual = await queryDualBand()
                    if (dual) {
                        toast('你已开启双频合一，无法单独关闭频段', 'red', 4000)
                        LOG(`拦截关闭 ${label}: 双频合一已开启`)
                        return
                    }
                }

                el.classList.add('busy')
                try {
                    if (!targetUp) {
                        // 第一次调用：不带 force，让后端判断 5G 是否就绪 / 是否有客户端
                        const r1 = await wifiSetBand(band, false, false)
                        if (r1 && r1.needConfirm) {
                            const ok = await promptConfirm(`关闭 ${label} WiFi ?`,
                                `当前有 <b>${r1.needConfirm}</b> 台设备连在 ${label} 上，关闭后它们会立即断开。<br>` +
                                '<i style="color:#ffb3b3">⚠️ 若你正通过该频段连接面板，关闭后会立刻失联。</i><br>' +
                                '关闭后 5G 不受影响，可随时重新开启。')
                            if (!ok) { toast('已取消'); return }
                            toast(`正在关闭 ${label} WiFi…`, '')
                            await wifiSetBand(band, false, true)   // 带 force 重试
                        } else {
                            toast(`正在关闭 ${label} WiFi…`, '')
                        }
                    } else {
                        toast(`正在开启 ${label} WiFi…`, '')
                        await wifiSetBand(band, true, false)
                    }

                    // 等 radio 重启生效后再读状态
                    await new Promise(res => setTimeout(res, 6000))
                    await getWifiState(true)
                    renderNetRow(wifiCache)
                    toast(`${label} WiFi 已${targetUp ? '开启' : '关闭'} ✓`, 'green')

                    // 关闭操作后启动看门狗：25s 后确认另一频段仍在线，否则自动复位
                    if (!targetUp) {
                        bandWatchdog(band).then(alive => {
                            if (!alive) {
                                getWifiState(true).then(() => renderNetRow(wifiCache)).catch(() => {})
                            }
                        })
                    }
                } catch (e) {
                    toast(`操作失败: ${e && e.message || e}`, 'red', 5000)
                    try { await getWifiState(true) } catch (e2) {}
                    renderNetRow(wifiCache)
                } finally {
                    el.classList.remove('busy')
                }
            })
        }

        let covBusy = false
        const bindCoverage = () => {
            document.querySelectorAll('#NSM_cov_row [data-cov]').forEach(b => {
                b.addEventListener('click', async (ev) => {
                    ev.stopPropagation()
                    const mode = b.getAttribute('data-cov')
                    if (covBusy || mode === wifiCache.coverage) return
                    covBusy = true
                    toast(`正在切换到「${COV_LABEL[mode]}」模式…`, '')
                    try {
                        await wifiSetCoverage(mode)
                        await getWifiState(true)
                        renderCoverage(wifiCache.coverage)
                        toast(`已切换到「${COV_LABEL[mode]}」模式 ✓`, 'green')
                    } catch (e) {
                        toast(`切换失败: ${e && e.message || e}`, 'red')
                    } finally { covBusy = false }
                })
            })
        }

        // v6.89：标题行两个胶囊徽章的点击交互（对齐 bindNp：点击展开面板）
        const bindWpsmBadges = (setOpenWpsm) => {
            ['NSM_wpsm_badge', 'NSM_cov_badge'].forEach(id => {
                const el = document.getElementById(id)
                if (!el) return
                el.addEventListener('click', (ev) => {
                    ev.stopPropagation()
                    const ct = document.getElementById('NSM_wpsm_content')
                    setOpenWpsm(ct.style.display === 'none')
                })
            })
        }

        const bindNp = (setOpenNet) => {
            const btn = document.getElementById('NSM_np_btn')
            if (!btn) return
            btn.addEventListener('click', (ev) => {
                ev.stopPropagation()
                const ct = document.getElementById('NSM_net_content')
                setOpenNet(ct.style.display === 'none')
            })
            document.querySelectorAll('#NSM_net_content [data-np]').forEach(b => {
                b.addEventListener('click', async (ev) => {
                    ev.stopPropagation()
                    const mode = b.getAttribute('data-np')
                    if (npBusy || mode === npMode) return
                    await setNetworkMode(mode)
                })
            })
        }

        let refreshing = false
        const refresh = async (force) => {
            if (!document.getElementById('NSM_body')) return
            if (refreshing) return
            refreshing = true
            try {
                const [d, sys] = await Promise.all([goformGetAll(), getSysStat(!!force)])

                document.getElementById('NSM_bars').innerHTML = signalBars(pick(d, 'network_signalbar'))
                const ntype = pick(d, 'network_type') || '--'
                // v6.92 修复：4G/3G 制式下误显 5G（与旧后台 v6.87 同源修复）。
                // 旧逻辑两处缺陷：
                //   1) 仅凭 Z5g_rsrp 有值即判 5G 活跃——切换制式后 modem 不清空该字段，
                //      残留的 NR 测量值（如 -94）会把 LTE 误判成 5G：主信号栏错显 5G、
                //      主载波 RSRP 也错取 NR 残留值（-94 而非真实 LTE -98）；
                //   2) 正则 /5G|connect/i 会误匹配 disconnect 中的 connect 子串。
                // 新规则：network_type 含 5G 优先（SA/NSA 场景设备原生均会上报）；
                // 状态字段需"明确已连接"（正向含 connect/5G 且排除 disconnect/not/none 等）；
                // 残留 Z5g_rsrp 不再单独作为 5G 判据（NSA 双连接已被前两条覆盖）。
                const nr5gSt = String(pick(d, 'nr5g_status', 'Z5g_status') || '')
                const nr5gActive = /connect|5g/i.test(nr5gSt) && !/disconnect|not|none|idle|off/i.test(nr5gSt)
                // v6.92 加固：制式设置硬约束——用户明确锁定「4G/3G」「仅4G」「仅3G」时，
                // 无论 nr5g_status/Z5g_rsrp 残留什么值，modem 都不可能驻留 5G，直接压掉误判。
                // net_select 已包含在主循环轮询字段（见 NP_CMDS），每轮都能拿到当前制式；
                // npModeOf 解析失败（字段缺失/未知取值）返回 null 时不做约束，安全降级。
                const npCur = npModeOf(rawGet(d, 'net_select'))
                const npExcludes5G = (npCur === 'lte3g' || npCur === 'lte' || npCur === 'td')
                const is5G = !npExcludes5G && (ntype.includes('5G') || nr5gActive)
                const is4G = ntype.includes('4G') || ntype.includes('LTE')
                const nrRsrp = pick(d, 'Z5g_rsrp', 'nr_rsrp', 'Z5G_RSRP', 'NR_RSRP', 'nr5g_rsrp')
                const nrBand = pick(d, 'Nr_bands', 'nr_bands', 'NR_BANDS', 'nr5g_action_band')
                const lteRsrp = pick(d, 'lte_rsrp', 'LTE_RSRP')
                const lteBand = pick(d, 'Lte_bands', 'lte_bands', 'LTE_BANDS')
                // ===== 运营商识别 + 品牌徽章 =====
                const rawCarrier = pick(d, 'network_provider_fullname', 'network_provider') || '--'
                const cnName = cnCarrier(rawCarrier)
                const cKey = carrierKeyOf(rawCarrier)
                document.getElementById('NSM_carrier').textContent = cnName
                const cIconEl = document.getElementById('NSM_carrier_icon')
                if (cIconEl) {
                    if (cKey) {
                        if (cIconEl.getAttribute('data-key') !== cKey) {
                            cIconEl.innerHTML = carrierIcon(cKey)
                            cIconEl.setAttribute('data-key', cKey)
                        }
                        cIconEl.style.display = 'inline-flex'
                    } else {
                        cIconEl.style.display = 'none'
                        cIconEl.innerHTML = ''
                        cIconEl.removeAttribute('data-key')
                    }
                }

                // v7.07：主 dBm 徽章与卡片 RSRP 同源同策——经 NR/LTE 命名空间跨帧保持，
                // 空帧 30 秒内显示最近有效值而非闪烁成 --；成组校验后功率组全空时
                // （如固件永久缺 Z5g_* 功率字段）显示原生的 -- 占位。
                const mg = is5G ? sigGroup('NR', nrRsrp, null, null, null) : sigGroup('LTE', lteRsrp, null, null, null)
                const mainRsrp = mg.RSRP
                const dBmEl = document.getElementById('NSM_dBm')
                if (dBmEl) {
                    if (mainRsrp !== undefined && mainRsrp !== '' && mainRsrp !== null) {
                        const rs = parseInt(mainRsrp)
                        let dTxt = '', dCol = '', dBg = '', dBd = ''
                        if (!isNaN(rs)) {
                            if (rs >= -90) { dCol = '#4ade80'; dBg = 'linear-gradient(135deg,rgba(34,197,94,0.28),rgba(74,222,128,0.10))'; dBd = 'rgba(74,222,128,0.5)' }
                            else if (rs >= -100) { dCol = '#fbbf24'; dBg = 'linear-gradient(135deg,rgba(251,191,36,0.28),rgba(251,191,36,0.10))'; dBd = 'rgba(251,191,36,0.5)' }
                            else { dCol = '#f87171'; dBg = 'linear-gradient(135deg,rgba(239,68,68,0.28),rgba(248,113,113,0.10))'; dBd = 'rgba(248,113,113,0.5)' }
                            dTxt = '信号' + (rs >= -90 ? '良好' : rs >= -100 ? '一般' : '较差') + ' · 主载波 RSRP ' + esc(String(mainRsrp))
                        }
                        dBmEl.innerHTML = '<span style="display:inline-flex;align-items:center;justify-content:center;gap:3px;font-size:10px;font-weight:800;color:' + (dCol || '#eaf2ff') + ';' + F + ';padding:2px 8px;border-radius:9px;background:' + (dBg || 'rgba(255,255,255,0.10)') + ';border:1px solid ' + (dBd || 'rgba(255,255,255,0.22)') + ';white-space:nowrap;width:38px;box-sizing:content-box;overflow:hidden;text-overflow:ellipsis"><span style="display:inline-flex;justify-content:center">' + esc(String(mainRsrp)) + '</span><span style="font-size:8px;color:' + (dCol || 'rgba(255,255,255,0.5)') + ';opacity:.8;font-weight:700">dBm</span></span>'
                        if (dTxt) dBmEl.title = dTxt
                    } else {
                        dBmEl.innerHTML = '<span style="display:inline-flex;align-items:center;font-size:10px;font-weight:800;color:rgba(255,255,255,0.3);' + F + ';padding:2px 8px;border-radius:9px;background:rgba(255,255,255,0.10);border:1px solid rgba(255,255,255,0.22);white-space:nowrap;width:38px;box-sizing:content-box">--</span>'
                    }
                }

                const online = ntype !== '--' && !/no service|离线|无服务/i.test(ntype)
                const olEl = document.getElementById('NSM_online')
                olEl.textContent = online ? '在线' : '离线'
                olEl.style.color = online ? '#22c55e' : '#ef4444'
                olEl.style.borderColor = online ? 'rgba(34,197,94,.3)' : 'rgba(239,68,68,.3)'

                // 温度徽章（胶囊样式与上方运行时间一致；颜色保持原有语义：CPU 橙、电池蓝；独立胶囊留缝隙）
                document.getElementById('NSM_temp').innerHTML =
                    '<span style="display:inline-flex;align-items:center;justify-content:center;gap:4px;font-size:10px;font-weight:800;color:#f97316;' + F + ';padding:2px 8px;border-radius:9px;background:rgba(249,115,22,0.12);border:1px solid rgba(249,115,22,0.4);white-space:nowrap;width:100%;box-sizing:border-box;overflow:hidden;text-overflow:ellipsis">' + ICO.thermo + '<span style="overflow:hidden;text-overflow:ellipsis">CPU ' + sys.cpuTemp + '°C</span></span>' +
                    '<span style="display:inline-flex;align-items:center;justify-content:center;gap:4px;font-size:10px;font-weight:800;color:#60a5fa;' + F + ';padding:2px 8px;border-radius:9px;background:rgba(96,165,250,0.12);border:1px solid rgba(96,165,250,0.4);white-space:nowrap;width:100%;box-sizing:border-box;overflow:hidden;text-overflow:ellipsis">' + ICO.thermo + '<span style="overflow:hidden;text-overflow:ellipsis">电池 ' + sys.batTemp + '°C</span></span>'

                const dr = pick(d, 'day_rx_bytes'), dt = pick(d, 'day_tx_bytes')
                const mr = pick(d, 'month_rx_bytes'), mt = pick(d, 'month_tx_bytes')
                document.getElementById('NSM_day_data').textContent = fmtBytes((+dr || 0) + (+dt || 0))
                document.getElementById('NSM_month_data').textContent = fmtBytes((+mr || 0) + (+mt || 0))
                document.getElementById('NSM_time').textContent = new Date().toLocaleTimeString('zh-CN', { hour12: false })

                const spd = speedKbps(d)
                document.getElementById('NSM_speed_up').innerHTML = ICO.up + fmtKbps(spd.up)
                document.getElementById('NSM_speed_down').innerHTML = ICO.down + fmtKbps(spd.down)
                renderBatteryBadge(sys.batCap, sys.batStatus)
                document.getElementById('NSM_uptime_txt').textContent = fmtUptime(sys.uptime)
                // ===== QCI / 签约速度 =====
                // v6.72 关键修正：goform 的 AMBR 字段单位是 Mbps（不是 kbps）。
                //   v6.69/6.70/6.71 一直按 kbps 处理，导致 1000 Mbps 被 ÷1000 显示成 1。
                //   实测证据：设备界面 1000 M/100 M，插件下行显示 1（=1000÷1000）、上行显示 100（=100，未达 1000 故漏网）。
                // 取值口径：
                //   A. goform：AMBR 字段单位 Mbps，直接采用，不再做任何换算；
                //   B. AT（仅兜底）：AT+CGCONTRDP / AT+CGEQOS 返回单位 kbps，需 ÷1000 折成 Mbps；
                //   C. 统一以 Mbps 数值渲染，不再带单位。
                let qci = null, amDl = null, amUl = null, amSrc = ''
                let dbgRaw = null   // 诊断用：记录命中的原始字段名与原值

                // --- A. goform 显式字段：只认明确的 AMBR / 签约字段，单位 Mbps（v6.80 抽出 matchAmbrIn 复用） ---
                {
                    const m = matchAmbrIn(d)
                    if (m) {
                        if (m.amDl) { amDl = m.amDl; amSrc = 'goform' }
                        if (m.amUl) { amUl = m.amUl; amSrc = 'goform' }
                        if (!qci && m.qci) qci = m.qci
                        dbgRaw = (m.dbg && (m.dbg.dl || m.dbg.ul)) ? m.dbg : null
                    }
                }

                // --- A2. goform 全量字段发现（v6.80）：显式候选未命中时，从全量 map / UFI_DATA 自动发现 ---
                if (!amDl && !amUl) {
                    const f = await getGoformAmbrFull()
                    if (f) {
                        if (!amDl && f.amDl) { amDl = f.amDl; amSrc = 'goform-full' }
                        if (!amUl && f.amUl) { amUl = f.amUl; amSrc = 'goform-full' }
                        if (!qci && f.qci) qci = f.qci
                        if (f.dbg && (f.dbg.dl || f.dbg.ul)) dbgRaw = f.dbg
                    }
                }

                // --- C. AT：goform 缺失时才兜底；AT 单位为 kbps，折成 Mbps ---
                {
                    const at = atInfo
                    if (at && at.ok) {
                        if (!qci && at.qci) qci = at.qci
                        if (!amDl && at.amDl) { amDl = ambrKbps(at.amDl) / 1000; amSrc = 'AT' }
                        if (!amUl && at.amUl) { amUl = ambrKbps(at.amUl) / 1000; amSrc = 'AT' }
                    }
                }

                // --- D. 诊断日志：原始字段名与原值，便于核对真实单位与来源 ---
                // v6.88 清理：按内容去重（与 v6.81 线同源）。原实现每 1.5s 轮询刷一条，
                // 控制台刷屏。仅在诊断内容变化时输出（字段命中/数值/来源任一变化才打一条）。
                {
                    const diagMsg = dbgRaw
                        ? '签约速度[' + amSrc + '] ' + (dbgRaw.dl ? dbgRaw.dl.k + '=' + dbgRaw.dl.v : '--') +
                          ' | ' + (dbgRaw.ul ? dbgRaw.ul.k + '=' + dbgRaw.ul.v : '--')
                        : (amSrc === 'AT'
                            ? '签约速度[AT兜底] kbps -> Mbps: ' + amDl + '/' + amUl
                            : '签约速度[无数据] 未匹配到 AMBR 字段' + (qci ? '（QCI=' + qci + '）' : ''))
                    if (diagMsg !== lastAmbrDiagMsg) {
                        lastAmbrDiagMsg = diagMsg
                        LOG(diagMsg)
                    }
                }

                document.getElementById('NSM_qci_val').textContent = qci ? 'QCI: ' + qci : 'QCI: --'
                document.getElementById('NSM_qci_val').title = qci ? 'QoS 等级 QCI ' + qci : 'QoS 等级'
                const fmtAmbrVal = (v) => {
                    v = Math.round(v)
                    if (v >= 1000) {
                        const t = Math.round((v / 1000) * 10) / 10
                        return (t % 1 === 0 ? String(t) : t.toFixed(1)) + 'G'
                    }
                    return v + 'M'
                }
                const ambrParts = []
                if (amDl) ambrParts.push('↓' + fmtAmbrVal(amDl))
                if (amUl) ambrParts.push('↑' + fmtAmbrVal(amUl))
                document.getElementById('NSM_ambr_txt').textContent = (ambrParts.join(' ') || '--')
                {
                    const ambrEl = document.getElementById('NSM_ambr')
                    if (ambrEl) {
                        ambrEl.title = amSrc === 'AT'
                            ? '签约速度（goform 无 AMBR 字段，当前为网络侧 Session-AMBR 兜底值，单位 Mbps）'
                            : amSrc === 'goform-full'
                            ? '签约速度（全量状态字段自动发现，单位 Mbps）'
                            : '签约速度（上下行 AMBR，单位 Mbps）'
                    }
                }

                // ===== 网络制式（蜂窝网络模式） =====
                detectNp(d)

                // ===== CPU 使用率（已合并进 CPU 监控区，总占用徽章随负载变色） =====
                calcCpuUsage(sys.stat)
                const usageKeys = Object.keys(cpuUsage).sort()
                let sum = 0, cnt = 0
                usageKeys.forEach(k => { sum += cpuUsage[k]; cnt++ })
                const cpuTotalEl = document.getElementById('NSM_cpu_total')
                if (cpuTotalEl) {
                    const avg = cnt ? Math.round(sum / cnt) : null
                    cpuTotalEl.textContent = avg != null ? avg + '%' : '--'
                    if (avg != null) {
                        cpuTotalEl.style.color = cpuUColor(avg)
                        cpuTotalEl.style.background = avg >= 80 ? 'rgba(239,68,68,0.15)' : avg >= 55 ? 'rgba(251,191,36,0.15)' : 'rgba(34,197,94,0.15)'
                        cpuTotalEl.style.borderColor = avg >= 80 ? 'rgba(239,68,68,0.5)' : avg >= 55 ? 'rgba(251,191,36,0.5)' : 'rgba(74,222,128,0.5)'
                    }
                }

                // ===== CPU 频率 + 性能模式 =====
                const freqKeys = Object.keys(sys.freqs).sort()
                renderFreqContent(sys.freqs, sys.governor, sys.governors)

// ===== 载波卡片 =====
                // v6.93：带宽双桶拆分（同步自旧版 v6.88 修复）——旧实现 nr/lte 混在
                // 一个 bwSum 里，5GA 判定阈值（纯 NR 语义）会混入 LTE 锚点带宽导致虚亮。
                // 新结构：nr/lte 各自 {val(实测), est(估算)}，显示层 val+est 相加，
                // 5GA 判定只看 NR 侧（nr.val || nr.est）。
                const nrBwSum = { val: 0, est: 0 }
                const lteBwSum = { val: 0, est: 0 }
                // v6.93：弹窗频段明细收集器——每渲染一张载波卡片收集一行 {net,band,bw,est}
                const bwRows = []
                let cardsHTML = ''
                const carrierCount = { v: 0 }
                // v6.87 清理：移除 caSet（只 add 从不读取的死变量）
                // v6.92：NR 卡片渲染条件收紧为 is5G——旧条件 (is5G || nrRsrp || nrBand)
                // 在 4G/3G 制式下会因 modem 残留的 NR 测量值渲染出一张"空壳 5G NR"卡片
                // （只有 RSRP 一个值，频段/频点/带宽/PCI 全空），误导用户以为驻留在 5G。
                // NSA 真实连接时 network_type/nr5g_status 已保证 is5G 为 true，不受影响。
                if (is5G) {
                    const nrBw = pick(d, 'Nr_bands_widths', 'nr_bands_widths', 'NR_BANDS_WIDTHS', 'nr_bandwidth', 'NR_Bandwidth', 'nr_dl_bandwidth')
                    // v6.93 P2：实测值过白名单，合法才计入 val；离谱值（错位解析）
                    // 落入 est 估算链路兜底（P1-4：NR 用 NR 表，不再错套 LTE 表）
                    const nrBwV = parseBwMulti(nrBw, true)
                    if (nrBwV) nrBwSum.val += nrBwV
                    else { const ne = estimateNrBw(nrBand); if (ne) nrBwSum.est += ne }
                    // v6.93：收集频段明细行（实测/估算标记与卡片显示一致）
                    bwRows.push({ net: '5G', band: fmtBand(nrBand), bw: nrBwV ? nrBwV : (estimateNrBw(nrBand) || null), est: !nrBwV })
                    cardsHTML += carrierCard(
                        '5G NR', 'PCell · 主载波', '#3b82f6',
                        [['频段', fmtBand(nrBand)], ['频点', pick(d, 'Nr_fcn', 'nr_fcn', 'nr5g_action_channel')], ['带宽', bwDisp(nrBw, estimateNrBw(nrBand), true)], ['PCI', pick(d, 'Nr_pci', 'nr_pci', 'nr5g_pci')]],
                        // v7.07 修复：RSRQ/RSSI/SINR 补齐 Z5g_* 字段族候选（原代码仅 RSRP
                        // 有 Z5g_rsrp 候选，部分固件只上报 Z5g_rsrq/Z5g_rssi/Z5g_snr，
                        // 导致三个指标永久 -- 而仅 SINR 有值）；四值统一经 sigGroup
                        // 做跨帧保持 + "功率组全空则 SINR 一并放空"的成组校验。
                        (() => { const g = sigGroup('NR', nrRsrp, pick(d, 'Z5g_rsrq', 'Z5G_RSRQ', 'nr_rsrq', 'Nr_rsrq', 'NR_RSRQ'), pick(d, 'Z5g_rssi', 'Z5G_RSSI', 'nr_rssi', 'Nr_rssi', 'NR_RSSI'), pick(d, 'Z5g_snr', 'Z5G_SNR', 'Nr_snr', 'nr_snr', 'NR_SNR'))
                            return sigCard('RSRP', g.RSRP, 'dBm', rsrpC(g.RSRP), rsrpP(g.RSRP)) +
                        sigCard('RSRQ', g.RSRQ, 'dB', rsrqC(g.RSRQ), rsrqP(g.RSRQ)) +
                        sigCard('RSSI', g.RSSI, 'dBm', rssiC(g.RSSI), rssiP(g.RSSI)) +
                        sigCard('SINR', g.SINR, 'dB', snrC(g.SINR), snrP(g.SINR))
                        })()
                    )
                    carrierCount.v++
                }
                // v6.93 P1-1：NR 辅载波残留清理——旧代码不检查 is5G，
                // 锁 4G 后 modem 残留的 nrca 值会渲染出幽灵 NR 辅载波卡片、
                // 残留带宽计入总带宽、CA 徽章被误点亮。与 v6.87 主载波修复同族。
                const nrCaState = pick(d, 'nrca', 'NRCA', 'nrca_state', 'nr_ca_state', 'nr5g_ca_status', 'nr5g_ca_state')
                const nrSCells = is5G ? parseCAState(nrCaState, true) : []
                const hasNRCA = nrSCells.length > 0
                if (hasNRCA) {
                    nrSCells.forEach(scc => {
                        // v6.93 P1-3+P2：SCell 带宽过白名单后计入；带宽缺失/非法时
                        // 用 NR 频段估算表兜底进 est。
                        const scBwV = parseBwMulti(scc.bandwidth, true)
                        if (scBwV) nrBwSum.val += scBwV
                        else { const se = estimateNrBw(scc.band); if (se) nrBwSum.est += se }
                        // 估算值只算一次，避免同轮询内重复调用
                        const scEst = estimateNrBw(scc.band)
                        // v6.93：收集频段明细行
                        bwRows.push({ net: '5G', band: scc.band, bw: scBwV ? scBwV : (scEst || null), est: !scBwV })
                        const bw = scBwV ? scBwV + ' MHz' : (scEst ? '~' + scEst + ' MHz' : '--')
                        cardsHTML += carrierCard(
                            '5G NR', 'SCell · 辅载波' + (scc.type > 0 ? ' ' + scc.type : ''), '#3b82f6',
                            [['频段', scc.band], ['频点', scc.arfcn], ['带宽', bw], ['PCI', scc.pci]],
                            sigCard('RSRP', scc.rsrp, 'dBm', rsrpC(scc.rsrp), rsrpP(scc.rsrp)) +
                            sigCard('RSRQ', scc.rsrq, 'dB', rsrqC(scc.rsrq), rsrqP(scc.rsrq)) +
                            sigCard('RSSI', scc.rssi, 'dBm', rssiC(scc.rssi), rssiP(scc.rssi)) +
                            sigCard('SINR', scc.sinr, 'dB', snrC(scc.sinr), snrP(scc.sinr))
                        )
                        carrierCount.v++
                    })
                }
                if (is4G || lteRsrp || lteBand) {
                    const lteBw = pick(d, 'Lte_bands_widths', 'lte_bands_widths', 'LTE_BANDS_WIDTHS', 'lte_bandwidth', 'LTE_Bandwidth', 'LTE_BANDWIDTH', 'LTE_BandWidth', 'lte_dl_bandwidth', 'lte_ul_bandwidth', 'Lte_DL_BW', 'Lte_UL_BW', 'LTE_BW', 'lte_bw')
                    // v6.93 P2：实测带宽过白名单，非法值走估算链路
                    const lteBwV = parseBwMulti(lteBw, false)
                    if (lteBwV) lteBwSum.val += lteBwV
                    else { const le = estimateLteBw(lteBand); if (le) lteBwSum.est += le }
                    // v6.93：收集频段明细行（实测/估算标记与卡片显示一致）
                    bwRows.push({ net: '4G', band: fmtBand(lteBand), bw: lteBwV ? lteBwV : (estimateLteBw(lteBand) || null), est: !lteBwV })
                    cardsHTML += carrierCard('4G LTE', 'PCell · 主载波', '#22c55e',
                        [['频段', fmtBand(lteBand)], ['频点', pick(d, 'Lte_fcn', 'lte_fcn')], ['带宽', bwDisp(lteBw, estimateLteBw(lteBand), false)], ['PCI', pick(d, 'Lte_pci', 'lte_pci')]],
                        // v7.07：4G 主载波四指标同样接入 sigGroup 跨帧保持 + 成组校验
                        (() => { const g = sigGroup('LTE', lteRsrp, pick(d, 'lte_rsrq', 'LTE_RSRQ'), pick(d, 'lte_rssi', 'LTE_RSSI'), pick(d, 'Lte_snr', 'lte_snr', 'LTE_SNR'))
                            return sigCard('RSRP', g.RSRP, 'dBm', rsrpC(g.RSRP), rsrpP(g.RSRP)) +
                        sigCard('RSRQ', g.RSRQ, 'dB', rsrqC(g.RSRQ), rsrqP(g.RSRQ)) +
                        sigCard('RSSI', g.RSSI, 'dBm', rssiC(g.RSSI), rssiP(g.RSSI)) +
                        sigCard('SINR', g.SINR, 'dB', snrC(g.SINR), snrP(g.SINR))
                        })()
                    )
                    carrierCount.v++
                }
                // v7.03 修复：扩展 LTE CA 字段名匹配列表。
                // 原实现仅匹配 5 个字段名（lteca/LTECA/lteca_state/lte_ca_state/wan_lte_ca），
                // 部分固件（如展锐/翱捷等）使用不同的字段名上报 LTE 载波聚合信息，
                // 导致辅载波数据丢失、4G+ 标识不显示。新增多个常见变体字段名。
                const lteCaState = pick(d,
                    'lteca', 'LTECA', 'lteca_state', 'lte_ca_state', 'wan_lte_ca',   // 原有字段名
                    'lte_ca', 'Lte_CA', 'LTE_CA', 'lteca_info', 'LteCaInfo',           // 常见变体
                    'ca_state', 'CA_State', 'ca_info', 'CaInfo',                       // 通用 CA 字段
                    'lte_scell', 'Lte_Scell', 'lte_scell_info', 'LTE_Scell',            // 辅载波字段
                    'scell_info', 'SCell_Info', 'secondary_cell', 'SecondaryCell',     // SCell 命名
                    'lte_agg', 'LTE_Agg', 'lte_aggregation', 'ca', 'CA'                 // 聚合命名
                )
                let lteSCells = parseCAState(lteCaState, false, pick(d, 'ltecasig', 'LteCaSig', 'LTECASIG'))
                // v7.03 AT 兜底：goform 未返回 LTE CA 数据时，尝试从 AT 缓存中补充。
                // 部分固件的 goform 不上报 lteca，但 AT+QCAINFO 可直接查询 modem CA 状态。
                // 注意：不要求 atInfo.ok——getAtInfo 中 QoS 缺失但 QCAINFO 解析成功时
                // lteSCells 已单独合并进 atInfo（ok:false 的 QoS 通道不该拖累 CA 兜底）。
                if (lteSCells.length === 0 && atInfo && atInfo.lteSCells && atInfo.lteSCells.length > 0) {
                    lteSCells = atInfo.lteSCells
                    LOG('LTE CA 数据来自 AT+QCAINFO 兜底，载波数:', lteSCells.length)
                }
                const hasLTECA = lteSCells.length > 0
                if (hasLTECA) {
                    lteSCells.forEach(scc => {
                        // v6.93 P2：SCell 实测带宽过白名单；非法/缺失走 LTE 估算表
                        const scBwV = parseBwMulti(scc.bandwidth, false)
                        if (scBwV) lteBwSum.val += scBwV
                        else { const se = estimateLteBw(scc.band); if (se) lteBwSum.est += se }
                        // 估算值只算一次，避免同轮询内重复调用
                        const scEst = estimateLteBw(scc.band)
                        // v6.93：收集频段明细行
                        bwRows.push({ net: '4G', band: scc.band, bw: scBwV ? scBwV : (scEst || null), est: !scBwV })
                        const bw = scBwV ? scBwV + ' MHz' : (scEst ? '~' + scEst + ' MHz' : '--')
                        cardsHTML += carrierCard(
                            '4G LTE', 'SCell · 辅载波' + (scc.type > 0 ? ' ' + scc.type : ''), '#22c55e',
                            [['频段', scc.band], ['频点', scc.arfcn], ['带宽', bw], ['PCI', scc.pci]],
                            sigCard('RSRP', scc.rsrp, 'dBm', rsrpC(scc.rsrp), rsrpP(scc.rsrp)) +
                            sigCard('RSRQ', scc.rsrq, 'dB', rsrqC(scc.rsrq), rsrqP(scc.rsrq)) +
                            sigCard('RSSI', scc.rssi, 'dBm', rssiC(scc.rssi), rssiP(scc.rssi)) +
                            sigCard('SINR', scc.sinr, 'dB', snrC(scc.sinr), snrP(scc.sinr)))
                        carrierCount.v++
                    })
                }
                const carCountEl = document.getElementById('NSM_carriers_count')
                if (carCountEl) carCountEl.textContent = carrierCount.v + ' 个'
                const carContentEl = document.getElementById('NSM_carriers_content')
                if (carContentEl) {
                    const carHTML = cardsHTML || `<div style="padding:20px;text-align:center;color:rgba(255,255,255,0.15);font-size:12px">无载波数据</div>`
                    if (carContentEl.__sig !== carHTML) { carContentEl.innerHTML = carHTML; carContentEl.__sig = carHTML }
                }

                const caActive = hasNRCA || hasLTECA
                const bwEl = document.getElementById('NSM_bw_badge')
                if (bwEl) {
                    // v6.93：显示层口径说明——载波级"实测/估算"互斥进桶（同一载波
                    // 只进一边），因此总带宽 = val + est 相加（与 5GA 判定同口径）。
                    // 全部为估算时（无任何实测）带 ~ 前缀提示；
                    // 混合场景（部分实测+部分估算）数字不带 ~，点击徽章可查看
                    // 构成明细（触摸屏无悬停，title 在手机上不可用，改为点击弹窗）。
                    const valAll = nrBwSum.val + lteBwSum.val
                    const estAll = nrBwSum.est + lteBwSum.est
                    const bwVal = (valAll + estAll) > 0 ? (valAll === 0 ? '~' : '') + (valAll + estAll) + ' MHz' : '--'
                    bwEl.innerHTML = '<span style="font-size:8px;font-weight:700;opacity:.75">带宽</span><span style="display:inline-flex;justify-content:center">' + bwVal + '</span>'
                    // v6.93 优化：弹窗明细改为频段级行「5G N41：100 MHz」（收集器 bwRows），
                    // 比制式汇总更直观；rows 存到 DOM 属性上，点击处理器统一读取。
                    // 只有内容变化才更新 __bwDetail，避免每 1.5s 无谓重写 DOM 属性
                    const detailKey = bwRows.map(r => r.net + r.band + (r.bw == null ? '-' : r.bw) + (r.est ? '~' : '')).join(';') + '|' + bwVal
                    if (bwEl.__bwDetailKey !== detailKey) {
                        bwEl.__bwDetailKey = detailKey
                        bwEl.__bwDetail = bwRows
                        bwEl.__bwTotal = bwVal
                        bwEl.style.cursor = 'pointer'
                        // 幂等绑定：只挂一次监听器（refresh 每 1.5s 跑一次）
                        if (!bwEl.__bwClickBound) {
                            bwEl.__bwClickBound = true
                            bwEl.addEventListener('click', (ev) => {
                                ev.stopPropagation()
                                showBwDetail(bwEl.__bwTotal || '--', bwEl.__bwDetail || [])
                            })
                        }
                    }
                    bwEl.style.color = caActive ? '#86efac' : '#93c5fd'
                    bwEl.style.background = caActive ? 'rgba(34,197,94,0.12)' : 'rgba(96,165,250,0.12)'
                    bwEl.style.borderColor = caActive ? 'rgba(74,222,128,0.4)' : 'rgba(96,165,250,0.4)'
                }

                const typeEl = document.getElementById('NSM_type'), caBadge = document.getElementById('NSM_ca_badge')
                // ===== v6.91：三档制式显示 5GA / 5G+ / 5G SA + 载波数徽章（同步自 6.86 最终版逻辑）=====
                // 5GA 判定阈值来自社区实测（非运营商官方规范），可按当地网络微调：
                //   全运营商：2CC≥200M 点亮 5GA（移动 n41+n79=200M、电信/联通 n78 100M+100M 均为官方 5G-A 配置）
                //   电信/联通：3CC≥130M；移动/广电：3CC≥180M
                const BW_3CC_TEL = 130, BW_2CC = 200, BW_3CC_MOB = 180
                const nrCC = 1 + nrSCells.length                          // NR 侧载波数（PCell + SCells）
                // v6.93：5GA 判定改用纯 NR 口径——旧 bwFinal 混入 LTE 锚点带宽
                // （如 n41 100M + B3 20M = 120 去比 200 阈值，语义漂移且可能虚亮）。
                // 注意：载波级"实测/估算"互斥进桶（同一载波只进一边），
                // 所以 NR 总带宽 = val + est 相加——旧写法 val||est 在
                // "n41 实测100 + n79 估算100"的混合场景会丢弃估算部分，
                // 导致 5GA 判定带宽只剩 100M（本应由测试用例抓出的缺陷）。
                const nrBwFinal = nrBwSum.val + nrBwSum.est          // 纯 NR 总带宽（实测+估算分载波互斥，直接相加）
                const isMob = (cKey === 'mobile' || cKey === 'cbn')
                const isTrue5GA = is5G && caActive && ((nrCC >= 2 && nrBwFinal >= BW_2CC)      // 任何运营商：2CC≥200M（含移动 n41+n79 场馆配置）
                    || (isMob ? (nrCC >= 3 && nrBwFinal >= BW_3CC_MOB)                        // 移动/广电：3CC 且 ≥180M
                              : (nrCC >= 3 && nrBwFinal >= BW_3CC_TEL)))                       // 电信/联通：3CC≥130M
                let dt2 = ntype                                             // 设备原生 network_type（如 "5G SA"）
                if (is4G && !is5G) { dt2 = caActive ? '4G+' : '4G' }
                else if (isTrue5GA)             dt2 = '5GA'                 // 达到 5G-A 规格
                else if (is5G && caActive)      dt2 = '5G+'                 // 轻度载波聚合
                else if (is5G && !ntype.includes('5G')) dt2 = '5G'          // 单载波兜底（ntype 无 5G 字样时）
                // 单载波时 dt2 保持 ntype 原样 → "5G SA" / "5G NSA" 完整保留，不再被替换成 A
                typeEl.textContent = dt2
                if (caActive) {
                    // v6.91：徽章显示实际载波数（carrierCount.v = 面板载波卡片总数，所见即所得）
                    caBadge.textContent = carrierCount.v > 1 ? carrierCount.v + 'CA' : 'CA'
                    caBadge.title = '载波聚合：共 ' + carrierCount.v + ' 个载波'
                    caBadge.style.display = 'inline-block'
                    caBadge.style.background = is5G ? '#3b82f6' : '#22c55e'   // 5G 聚合=蓝色，4G 聚合=绿色
                    caBadge.style.color = '#fff'
                    caBadge.style.boxShadow = 'none'
                } else {
                    caBadge.style.display = 'none'
                }

                // ===== 接入设备 =====
                document.getElementById('NSM_dev_count').textContent = sys.arpCount + ' 台在线'
                renderDevices(sys.arpList, sys.leases)

            } catch (e) {
                LOG('refresh error', e)
            } finally {
                refreshing = false
            }
        }
        // WiFi 状态异步刷新（不阻塞主渲染，5s 缓存）
        const refreshWifiAsync = () => {
            getWifiState(false).then(ws => {
                renderNetRow(ws)
                renderCoverage(ws.coverage)
                renderWifiPsm(ws.psm)
            }).catch(() => {})
        }

        // ===== P1 修复：句柄与监听器提升为模块级，供 main() 重入时清理/复用 =====
        // 背景：SPA 路由切换会再次调用 main()。原实现每次新建定时器且从不清理、
        // visibilitychange 监听器每次叠加一个新的匿名函数，重注入若干次后
        // 1.5s 主轮询会变成 N×1.5s，请求量与 CPU 占用成倍增长。
        // 方案：句柄挂在 window 上跨次保持，重入时先统一 clear；监听器改为
        // 具名函数并先 removeEventListener 再 addEventListener，保证全局唯一。
        const T = (window.__NSM_TIMERS = window.__NSM_TIMERS || {})
        const clearAllTimers = () => {
            try { clearInterval(T.atIntervalId); clearInterval(T.wifiIntervalId) } catch (e) {}
            try { clearInterval(T.intervalId) } catch (e) {}
            try { clearTimeout(T.bgCheckTimeoutId) } catch (e) {}
            T.atIntervalId = T.wifiIntervalId = T.intervalId = T.bgCheckTimeoutId = null
        }
        const onVisibility = () => {
            if (document.hidden) {
                clearInterval(T.intervalId)
                clearInterval(T.atIntervalId)
                clearInterval(T.wifiIntervalId)
                clearTimeout(T.bgCheckTimeoutId)
                LOG('页面隐藏，停止全部轮询')
            } else {
                refresh()
                refreshWifiAsync()
                T.atIntervalId = setInterval(() => { getAtInfo(false).then(() => refresh(true)).catch(() => {}) }, 60000)
                T.wifiIntervalId = setInterval(refreshWifiAsync, 10000)
                T.intervalId = setInterval(refresh, 1500)
                T.bgCheckTimeoutId = setTimeout(autoDetectBg, 3000)
                LOG('页面显示，恢复全部轮询')
            }
        }


        // ===== 启动 =====
        const setOpenWpsm = makeToggle('NSM_wpsm_toggle', 'NSM_wpsm_content', 'NSM_wpsm_arrow', 'NSM_wpsm_expanded')
        makeToggle('NSM_freq_toggle', 'NSM_freq_content', 'NSM_freq_arrow', 'NSM_freq_expanded')
        const setOpenNet = makeToggle('NSM_net_toggle', 'NSM_net_content', 'NSM_net_arrow', 'NSM_netmode_expanded')
        makeToggle('NSM_carriers_toggle', 'NSM_carriers_content', 'NSM_carriers_arrow', 'NSM_carriers_expanded')
        makeToggle('NSM_dev_toggle', 'NSM_dev_content', 'NSM_dev_arrow', 'NSM_devices_expanded')
        setCollapsed(nsmLSGet(COLLAPSE_KEY) === '1')

        // 初始渲染（避免空白，随后由数据刷新覆盖）
        renderCoverage(wifiCache.coverage)
        renderWifiPsm(wifiCache.psm)
        renderNp()
        renderNetRow(wifiCache)

        // 绑定交互
        bindBandSw(document.getElementById('NSM_sw_24g'), '2g', '2.4G')
        bindBandSw(document.getElementById('NSM_sw_5g'), '5g', '5G')
        bindCoverage()
        bindWifiPsm()
        bindRescue()
        bindNp(setOpenNet)
        bindWpsmBadges(setOpenWpsm)

         // ===== 背景清晰模式：应用记忆模式 + 自动检测壁纸 + 手动切换 =====
        let nsmBgTouched = false
        const bgBtn = document.getElementById('NSM_bg_btn')
        if (bgBtn) {
            bgBtn.addEventListener('click', () => {
                nsmBgTouched = true
                applyBgMode(!nsmClearBg)
                const newTxt = document.getElementById('NSM_bg_btn')
                if (newTxt) newTxt.innerHTML = ICO.bg + (nsmClearBg ? '清晰' : '毛玻璃')
                toast(nsmClearBg ? '已切换：清晰模式（无模糊）' : '已切换：毛玻璃模式', '')
            })
        }
        // 深色浓度调节：40→50→60→80→88→100 循环
        const OP_STEPS = [40, 50, 60, 80, 88, 100]
        const opBtn = document.getElementById('NSM_op_btn')
        if (opBtn) {
            opBtn.addEventListener('click', () => {
                const idx = OP_STEPS.indexOf(nsmOpacity)
                const next = OP_STEPS[(idx + 1) % OP_STEPS.length]
                applyBgOpacity(next)
                const newTxt = document.getElementById('NSM_op_btn')
                if (newTxt) newTxt.innerHTML = ICO.drop + nsmOpacity + '%'
                toast('深色浓度：' + nsmOpacity + '%', '')
            })
        }
        const autoDetectBg = () => {
            if (nsmBgTouched) return          // 用户手动选过，本次会话不再自动切
            if (nsmClearBg) return            // 已是清晰模式，无需处理
            if (detectBgImage()) {
                applyBgMode(true)
                const btn = document.getElementById('NSM_bg_btn')
                if (btn) btn.innerHTML = ICO.bg + '清晰'
                LOG('检测到后台图片背景，已自动切换为清晰模式（点击「半圆」可切回毛玻璃）')
            }
        }
        applyBgMode(nsmClearBg)               // 先应用 localStorage 记忆的模式
        {
            const b = document.getElementById('NSM_bg_btn')
            if (b) b.innerHTML = ICO.bg + (nsmClearBg ? '清晰' : '毛玻璃')
        }
        autoDetectBg()                        // 立即检测一次

        // ===== 首屏立即渲染（goform 快速通道，秒级出数据）；AT/WiFi 慢速通道后台补全 =====
        // P1：重入时先清理上一轮残留的定时器，再建立本轮，避免叠加
        clearAllTimers()
        refresh()
        getAtInfo(true).then(() => refresh(true)).catch(e => LOG('首轮 AT 失败', e))
        refreshWifiAsync()
        // 记录所有后台定时器，页面隐藏时全部暂停，避免后台继续占用 CPU（句柄存于 window.__NSM_TIMERS）
        T.atIntervalId = setInterval(() => { getAtInfo(false).then(() => refresh(true)).catch(() => {}) }, 60000)
        T.wifiIntervalId = setInterval(refreshWifiAsync, 10000)
        T.intervalId = setInterval(refresh, 1500)
        T.bgCheckTimeoutId = setTimeout(autoDetectBg, 3000)
        // P1：监听器去重（removeEventListener 传 null 对匿名函数无效，
        // 但此处引用的是模块级 onVisibility，可保证全局唯一一份）
        // v6.85 P0 修复：onVisibility 实际定义在 main() 内部，SPA 重注入会生成新函数实例，
        // 原写法 removeEventListener 移除的是"本次"的新实例，旧监听器永久残留，导致
        // 锁屏解锁一轮后定时器泄漏 (N-1)×4 个、轮询叠加、内存泄漏。
        // 方案：监听器引用挂 window.__NSM_VIS_HANDLER，重入时先摘除旧引用再挂新。
        const VIS_KEY = '__NSM_VIS_HANDLER'
        try {
            if (window[VIS_KEY]) document.removeEventListener('visibilitychange', window[VIS_KEY])
        } catch (e) {}
        window[VIS_KEY] = onVisibility
        document.addEventListener('visibilitychange', onVisibility)
        // ===== SPA 重注入：面板路由切换导致 DOM 被替换时自动重新装载 =====
        // v6.88 P1 修复：observer 句柄挂全局（与 __NSM_VIS_HANDLER 同思路，v6.81 线同源）。
        // 原实现 observer 是 main() 局部变量：升级替换（existing.remove() 路径）时旧
        // observer 无人 disconnect 永久挂在 body 上；双 observer 同时回调会各自
        // setTimeout(main) 叠加出多个僵尸面板（配合上方注入幂等已可兜底，但句柄仍需全局唯一）。
        const SPA_OBS_KEY = '__NSM_SPA_OBSERVER'
        try {
            if (window[SPA_OBS_KEY]) {
                try { window[SPA_OBS_KEY].disconnect() } catch (e) {}
            }
        } catch (e) {}
        let spaGuard = false
        const spaObserver = new MutationObserver(() => {
            if (spaGuard) return
            if (document.getElementById('NET_SIG_MONITOR')) return
            spaGuard = true
            LOG('检测到面板 DOM 被移除（SPA 路由切换），准备重新注入...')
            try { clearAllTimers() } catch (e) {}
            try { spaObserver.disconnect() } catch (e) {}
            setTimeout(() => {
                try { main() } catch (e) { LOG('重新注入失败', e) }
                spaGuard = false
            }, 800)
        })
        try { spaObserver.observe(document.body, { childList: true, subtree: true }) }
        catch (e) { LOG('SPA 观察器启动失败', e) }
        window[SPA_OBS_KEY] = spaObserver

        LOG(`设备监控 ${VERSION}（作者：${AUTHOR}）已启动`)
        }
})()
//</script>

<!-- [KANO_PLUGIN_END] 设备监控大屏 -->
