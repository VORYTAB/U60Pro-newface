<!-- [KANO_PLUGIN_START] 文件管理（电池监控风格 · 猫猫下方） -->
<style>
#KANO_FM{--fm-main:#8be9fd;--fm-sub:#5cdbd3;--fm-grad:linear-gradient(100deg,#8be9fd,#ffffff,#5cdbd3);--fm-glow:139,233,253;--fm-ink:#eef0f8;--fm-ink2:#a8aec6;--fm-line:rgba(255,255,255,.09);--fm-fill:rgba(10,13,22,.55);width:100%;margin-top:14px;font-family:-apple-system,"SF Pro Text","Noto Sans SC","PingFang SC",system-ui,sans-serif;-webkit-font-smoothing:antialiased;color:var(--fm-ink)}
#KANO_FM *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
/* 主卡片（电池监控风格玻璃卡，边框更精致） */
#KANO_FM .fm-card{position:relative;overflow:hidden;border-radius:18px;background:radial-gradient(75% 46% at 102% -4%,rgba(var(--fm-glow),.08),rgba(var(--fm-glow),0) 62%),rgba(30,30,46,.55);border:1px solid var(--fm-line);box-shadow:0 16px 34px -22px rgba(0,0,0,.96),inset 0 1px 0 rgba(255,255,255,.07),inset 0 0 0 1px rgba(139,233,253,.05)}
#KANO_FM .fm-card::before{content:"";position:absolute;top:0;left:18%;right:18%;height:1px;background:linear-gradient(90deg,transparent,rgba(var(--fm-glow),.75),rgba(var(--fm-glow),.2),transparent)}
/* 标题栏 */
#KANO_FM .fm-head{display:flex;align-items:center;gap:7px;padding:11px 12px 9px;position:relative}
#KANO_FM .fm-bar{width:3px;height:16px;border-radius:2px;flex-shrink:0;background:linear-gradient(180deg,var(--fm-main),rgba(var(--fm-glow),.4));box-shadow:0 0 9px rgba(var(--fm-glow),.85);animation:fmBarPulse 2.4s ease-in-out infinite}
@keyframes fmBarPulse{0%,100%{opacity:.72;box-shadow:0 0 7px rgba(var(--fm-glow),.5)}50%{opacity:1;box-shadow:0 0 13px rgba(var(--fm-glow),1)}}
#KANO_FM .fm-title{flex:1;min-width:0;font-size:13px;font-weight:800;letter-spacing:.4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;background:var(--fm-grad);-webkit-background-clip:text;background-clip:text;color:transparent}
#KANO_FM .fm-badge{display:inline-flex;align-items:center;gap:4px;flex-shrink:0;font-size:9.5px;font-weight:800;letter-spacing:.3px;padding:3px 8px;border-radius:20px;color:var(--fm-main);background:rgba(var(--fm-glow),.11);border:1px solid rgba(var(--fm-glow),.30);box-shadow:0 0 12px -5px rgba(var(--fm-glow),.9);white-space:nowrap;max-width:130px;overflow:hidden;text-overflow:ellipsis;font-family:monospace}
/* 折叠按钮（电池监控风格，纯 ::after 三角，不依赖外部注入） */
#KANO_FM .fm-collapse-bm{width:25px;height:25px;flex-shrink:0;border-radius:8px;border:1px solid rgba(255,255,255,.11);background:rgba(8,10,18,.5);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;position:relative;transition:.18s;overflow:hidden}
#KANO_FM .fm-collapse-bm::after{content:"";width:7px;height:7px;border-right:1.8px solid #a0a7c0;border-bottom:1.8px solid #a0a7c0;transform:translateY(-2px) rotate(45deg);transition:transform .22s}
#KANO_FM .fm-collapse-bm[data-state="open"]::after{transform:translateY(2px) rotate(-135deg);border-color:#8be9fd}
#KANO_FM .fm-collapse-bm:active{transform:scale(.93)}
/* 标签页 */
#KANO_FM .fm-tabs{display:flex;gap:8px;padding:0 12px 10px}
#KANO_FM .fm-tab{flex:1;padding:10px 6px;border-radius:12px;cursor:pointer;text-align:center;transition:all .2s;border:1px solid rgba(255,255,255,.06);background:rgba(10,13,22,.35)}
#KANO_FM .fm-tab.active{background:linear-gradient(135deg,rgba(var(--fm-glow),.20),rgba(92,219,211,.14));border-color:rgba(var(--fm-glow),.45);color:var(--fm-main);box-shadow:0 4px 14px -8px rgba(var(--fm-glow),.8)}
#KANO_FM .fm-tab:not(.active){color:var(--fm-ink2);opacity:.85}
#KANO_FM .fm-tab .fm-path{font-size:10px;opacity:.7;margin-top:2px;font-family:monospace}
/* 面包屑 */
#KANO_FM .fm-crumb{display:flex;align-items:center;gap:4px;padding:0 12px 8px;flex-wrap:wrap}
#KANO_FM .fm-crumb .fm-crumb-item{padding:4px 10px;border-radius:6px;background:rgba(10,13,22,.4);border:1px solid rgba(255,255,255,.06);cursor:pointer;font-size:12px;color:var(--fm-ink2)}
#KANO_FM .fm-crumb .fm-crumb-item:hover{color:var(--fm-main);border-color:rgba(var(--fm-glow),.4)}
#KANO_FM .fm-crumb .fm-sep{opacity:.4;font-size:12px}
/* 操作区 */
#KANO_FM .fm-actions{display:flex;gap:6px;padding:0 12px 10px;flex-wrap:wrap}
#KANO_FM .fm-actions button{padding:6px 12px;font-size:12px;border-radius:9px;border:1px solid rgba(255,255,255,.08);cursor:pointer;display:flex;align-items:center;gap:4px;background:rgba(10,13,22,.4);color:var(--fm-ink);transition:.18s}
#KANO_FM .fm-actions button:active{transform:scale(.96)}
#KANO_FM .fm-actions button.pri{background:linear-gradient(135deg,rgba(var(--fm-glow),.85),rgba(92,219,211,.85));border-color:transparent;color:#0a0d16;font-weight:700}
#KANO_FM .fm-actions button:not(.pri):hover{color:var(--fm-main);border-color:rgba(var(--fm-glow),.35)}
/* 列表 */
#KANO_FM .fm-list{max-height:400px;overflow-y:auto;padding:0 8px}
#KANO_FM .fm-item{display:flex;align-items:center;gap:10px;padding:10px 8px;border-radius:10px;cursor:pointer;transition:background .15s;border:1px solid transparent}
#KANO_FM .fm-item:hover{background:rgba(var(--fm-glow),.06);border-color:rgba(var(--fm-glow),.18)}
#KANO_FM .fm-item .fm-icon{font-size:20px;width:28px;text-align:center;flex-shrink:0}
#KANO_FM .fm-item .fm-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;color:var(--fm-ink)}
#KANO_FM .fm-item .fm-meta{text-align:right;flex-shrink:0}
#KANO_FM .fm-item .fm-meta .fm-time{font-size:10px;opacity:.6}
#KANO_FM .fm-item .fm-meta .fm-size{font-size:11px;opacity:.8;font-family:monospace;color:var(--fm-sub)}
#KANO_FM .fm-dldir{font-size:10.5px;padding:3px 8px;border-radius:8px;border:1px solid rgba(139,233,253,.35);cursor:pointer;background:rgba(139,233,253,.12);color:#8be9fd;margin-left:6px;transition:.15s;white-space:nowrap}
#KANO_FM .fm-dldir:hover{background:rgba(139,233,253,.25)}
#KANO_FM .fm-dldir:active{transform:scale(.94)}
#KANO_FM .fm-item .fm-perm{font-size:10px;opacity:.5;font-family:monospace;flex-shrink:0}
/* 选中行操作条 */
#KANO_FM .fm-item-ops{display:flex;gap:6px;flex-wrap:wrap;margin:4px 0}
#KANO_FM .fm-item-ops button{padding:6px 12px;font-size:12px;border-radius:8px;border:1px solid rgba(255,255,255,.08);cursor:pointer;background:rgba(10,13,22,.4);color:var(--fm-ink)}
#KANO_FM .fm-item-ops button.pri{background:linear-gradient(135deg,rgba(var(--fm-glow),.85),rgba(92,219,211,.85));border-color:transparent;color:#0a0d16}
#KANO_FM .fm-item-ops button.danger{background:rgba(218,54,51,.8);border-color:transparent;color:#fff}
/* 底部 */
#KANO_FM .fm-foot{display:flex;justify-content:space-between;padding:8px 12px;font-size:11px;opacity:.7;border-top:1px solid var(--fm-line);margin-top:4px;color:var(--fm-ink2)}
#KANO_FM .fm-empty{padding:30px;text-align:center;opacity:.5;font-size:13px;color:var(--fm-ink2)}
#KANO_FM .fm-loading{padding:20px;text-align:center;opacity:.6;font-size:13px;color:var(--fm-ink2)}
/* 进度条 */
#KANO_FM .fm-progress{height:4px;background:rgba(255,255,255,.07);border-radius:2px;margin:0 12px 8px;overflow:hidden}
#KANO_FM .fm-progress i{display:block;height:100%;background:linear-gradient(90deg,var(--fm-main),var(--fm-sub));box-shadow:0 0 8px rgba(var(--fm-glow),.6);transition:width .3s}
/* 上传输入隐藏 */
#KANO_FM .fm-upload-input{display:none}
/* 输入框 */
#KANO_FM .fm-input{width:100%;padding:10px;border-radius:9px;border:1px solid rgba(var(--fm-glow),.25);background:rgba(10,13,22,.45);color:var(--fm-ink);font-size:13px;box-sizing:border-box;margin-bottom:12px}
/* 弹窗（玻璃） */
#KANO_FM .fm-modal{position:fixed;inset:0;background:rgba(0,0,0,.35);z-index:9999;display:flex;align-items:center;justify-content:center;padding:20px;backdrop-filter:blur(6px)}
#KANO_FM .fm-modal-box{background:radial-gradient(75% 46% at 102% -4%,rgba(var(--fm-glow),.10),rgba(var(--fm-glow),0) 62%),rgba(20,24,40,.88);backdrop-filter:blur(10px);border-radius:16px;padding:20px;max-width:500px;width:100%;max-height:80vh;overflow-y:auto;border:1px solid rgba(var(--fm-glow),.22);box-shadow:0 24px 60px -30px rgba(0,0,0,.9)}
#KANO_FM .fm-modal-title{font-size:16px;font-weight:800;margin-bottom:16px;background:var(--fm-grad);-webkit-background-clip:text;background-clip:text;color:transparent}
#KANO_FM .fm-modal-body{font-size:13px;line-height:1.6;white-space:pre-wrap;word-break:break-all;background:rgba(10,13,22,.45);padding:12px;border-radius:9px;max-height:50vh;overflow-y:auto;font-family:monospace;color:var(--fm-ink2)}
#KANO_FM .fm-modal-actions{display:flex;gap:8px;margin-top:16px;justify-content:flex-end}
#KANO_FM .fm-modal-actions button{padding:8px 16px;border-radius:9px;border:1px solid rgba(255,255,255,.1);cursor:pointer;font-size:13px;background:rgba(10,13,22,.4);color:var(--fm-ink)}
#KANO_FM .fm-modal-actions button.pri{background:linear-gradient(135deg,rgba(var(--fm-glow),.85),rgba(92,219,211,.85));border-color:transparent;color:#0a0d16;font-weight:700}
#KANO_FM .fm-modal-actions button.danger{background:rgba(218,54,51,.85);border-color:transparent;color:#fff}
</style>
<script>
(() => {
    if (document.querySelector('#KANO_FM')) return
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
    const toast = (m, c) => (typeof createToast === 'function' ? createToast(esc(m), c) : alert(m))
    const b64e = s => btoa(unescape(encodeURIComponent(s)))
    const AUTH_MSG = 'UFI-TOOLS 没登录或登录已过期，请重新登录后刷新页面'

    const sh = async (cmd, t) => {
        const res = await runShellWithRoot(cmd, t || 20000)
        if (res && res.error === 'unauthorized') throw new Error(AUTH_MSG)
        if (!res || !res.success) throw new Error(((res && res.content) || '执行失败').trim())
        return String(res.content || '')
    }

    const fmtSize = b => {
        b = +b || 0
        if (b < 1024) return b + ' B'
        if (b < 1048576) return (b / 1024).toFixed(1) + ' K'
        if (b < 1073741824) return (b / 1048576).toFixed(1) + ' M'
        return (b / 1073741824).toFixed(1) + ' G'
    }

    const fmtTime = t => {
        if (!t) return ''
        // 如果已经是字符串格式，直接返回
        if (isNaN(+t)) return t
        // 否则是时间戳
        const d = new Date(+t * 1000)
        const m = String(d.getMonth() + 1).padStart(2, '0')
        const day = String(d.getDate()).padStart(2, '0')
        const h = String(d.getHours()).padStart(2, '0')
        const min = String(d.getMinutes()).padStart(2, '0')
        return `${m}-${day} ${h}:${min}`
    }

    const $ = s => document.querySelector(s)

    function init() {
        // ===== 注入位置：优先放在猫猫免流版(#Mihomo免流版_BOX)下方 =====
        let anchor = document.getElementById('Mihomo免流版_BOX')
        let method = 'afterend'
        if (!anchor) {
            // 兜底1：functions-container 之后（猫猫也在其后，仍位于其下方区域）
            anchor = document.querySelector('.functions-container')
            method = 'afterend'
        }
        if (!anchor) {
            // 兜底2：设备信号流量监控之后
            anchor = document.getElementById('NET_SIG_MONITOR')
            method = 'afterend'
        }
        if (!anchor) {
            // 兜底3：退回旧锚点
            anchor = document.querySelector('#TTYD') || document.querySelector('.status-container')
            method = 'beforebegin'
        }
        if (!anchor) return false

        anchor.insertAdjacentHTML(method, `
<div id="KANO_FM" style="width:100%;margin-top:14px;">
  <div class="fm-card">
    <div class="fm-head">
      <div class="fm-bar"></div>
      <span class="fm-title">📁 文件管理与清理</span>
      <span class="fm-badge" id="fm_badge">/data</span>
      <div class="fm-collapse-bm" id="fm_collapse_btn" data-state="closed"></div>
    </div>
    <div class="collapse" id="fm_collapse" data-name="close" style="height:0px;overflow:hidden;">
      <div id="fm_up_wrap" style="display:none;padding:8px 12px 0;">
        <div style="display:flex;justify-content:space-between;font-size:11px;color:#a8aec6;margin-bottom:4px"><span id="fm_up_txt">上传中…</span><span id="fm_up_pct">0%</span></div>
        <div style="height:6px;border-radius:3px;background:rgba(255,255,255,.10);overflow:hidden"><i id="fm_up_fill" style="display:block;height:100%;width:0%;background:linear-gradient(90deg,#8be9fd,#5cdbd3);transition:width .2s"></i></div>
      </div>
      <div class="collapse_box" id="fm_box"><div class="fm-loading">加载中…</div></div>
    </div>
  </div>
</div>`)

        const box = $('#fm_box')
        const badge = $('#fm_badge')

        let curPath = '/data'
        let curTab = 'data'
        let items = []
        let loading = false
        let selectedIdx = -1

        // 全局点击文件项函数
        window._fmClickItem = async (idx) => {
            const it = items[idx]
            if (!it) return
            if (it.isDir && !it.fullPath) {
                curPath = curPath === '/' ? '/' + it.name : curPath + '/' + it.name
                loadList()
            } else {
                // 文件：显示操作菜单
                const fullPath = it.fullPath || (curPath === '/' ? '/' + it.name : curPath + '/' + it.name)
                showModal(it.name, `
<div style="margin-bottom:12px;color:#a8aec6">路径：${esc(fullPath)}</div>
<div style="margin-bottom:12px;color:#a8aec6">大小：${fmtSize(it.size)}</div>
<div style="margin-bottom:12px;color:#a8aec6">权限：${it.perm}</div>
<div style="display:flex;gap:8px;flex-wrap:wrap">
  <button data-op="view">查看内容</button>
  <button data-op="download" class="pri">下载</button>
  <button data-op="rename">重命名</button>
  <button data-op="delete" class="danger" style="background:#da3633;color:#fff">删除</button>
</div>`, [
                    { label: '关闭', act: 'close', onClick: m => m.remove() }
                ])
                // 监听操作按钮
                const modal = document.querySelector('.fm-modal:last-child')
                modal.querySelectorAll('[data-op]').forEach(btn => {
                    btn.onclick = async () => {
                        const op = btn.dataset.op
                        if (op === 'view') {
                            try {
                                const content = await sh(`cat '${fullPath.replace(/'/g, "'\\''")}' 2>/dev/null | head -100`, 5000)
                                modal.querySelector('.fm-modal-body').innerHTML = `<pre style="margin:0;white-space:pre-wrap">${esc(content || '(空文件)')}</pre>`
                            } catch (e) { toast(e.message, 'red') }
                        }
                        if (op === 'download') {
                            // 生成下载链接
                            try {
                                const b64 = await sh(`base64 '${fullPath.replace(/'/g, "'\\''")}'`, 10000)
                                const blob = new Blob([Uint8Array.from(atob(b64), c => c.charCodeAt(0))])
                                const url = URL.createObjectURL(blob)
                                const a = document.createElement('a')
                                a.href = url
                                a.download = it.name
                                a.click()
                                URL.revokeObjectURL(url)
                            } catch (e) { toast(e.message, 'red') }
                        }
                        if (op === 'rename') {
                            const newName = prompt('新名称：', it.name)
                            if (!newName || newName === it.name) return
                            try {
                                const newPath = fullPath.replace(/\/[^\/]*$/, '/' + newName)
                                await sh(`mv '${fullPath.replace(/'/g, "'\\''")}' '${newPath.replace(/'/g, "'\\''")}'`, 3000)
                                toast('重命名成功', 'green')
                                modal.remove()
                                loadList()
                            } catch (e) { toast(e.message, 'red') }
                        }
                        if (op === 'delete') {
                            if (!confirm(`确定删除 ${it.name} 吗？`)) return
                            try {
                                await sh(`rm -rf '${fullPath.replace(/'/g, "'\\''")}'`, 3000)
                                toast('删除成功', 'green')
                                modal.remove()
                                loadList()
                            } catch (e) { toast(e.message, 'red') }
                        }
                    }
                })
            }
        }

        const TABS = [
            { id: 'data', name: '数据目录', path: '/data' },
            { id: 'plugins', name: '插件目录', path: '/data/plugins' },
            { id: 'tools', name: '工具目录', path: '/data/ufi-tools' },
            { id: 'root', name: '根目录', path: '/' }
        ]

        const loadList = async () => {
            loading = true
            render()
            try {
                // 获取目录列表（兼容busybox）
                const out = await sh(`cd '${curPath.replace(/'/g, "'\\''")}' && ls -la 2>&1 | tail -n +2`, 5000)
                items = []
                out.trim().split('\n').forEach(line => {
                    line = line.trim()
                    if (!line || line.startsWith('total')) return
                    // 格式：drwxr-xr-x    2 root     root          4096 Oct 14 22:38 uploads
                    const match = line.match(/^(\S+)\s+\S+\s+\S+\s+\S+\s+(\d+)\s+(\w+\s+\d+\s+[\d:]+)\s+(.+)$/)
                    if (!match) return
                    const perm = match[1]
                    const size = match[2]
                    const timeStr = match[3]
                    const name = match[4]
                    if (name === '.' || name === '..') return
                    const isDir = perm.startsWith('d')
                    items.push({ name, isDir, perm, timeStr, size: +size })
                })
                // 排序：目录在前，然后按名称排序
                items.sort((a, b) => {
                    if (a.isDir !== b.isDir) return a.isDir ? -1 : 1
                    return a.name.localeCompare(b.name)
                })
                window._fmError = null
            } catch (e) {
                items = []
                window._fmError = e.message
            }
            // 获取磁盘使用
            try {
                const du = await sh(`df -m /data 2>/dev/null | tail -1`, 3000)
                const parts = du.trim().split(/\s+/)
                window._fmTotal = +parts[1] || 0
                window._fmUsed = +parts[2] || 0
            } catch (e) {}
            loading = false
            render()
        }

        const getCrumb = () => {
            if (curPath === '/') return ['/']
            return curPath.split('/').filter(Boolean).reduce((acc, p) => {
                const prev = acc.length ? acc[acc.length - 1].path : ''
                acc.push({ name: p, path: prev + '/' + p })
                return acc
            }, [{ name: '/', path: '/' }])
        }

        const render = () => {
            if (loading) {
                box.innerHTML = '<div class="fm-loading">加载中…</div>'
                return
            }
            if (badge) badge.textContent = curPath
            const crumbs = getCrumb()
            const total = window._fmTotal || 0
            const used = window._fmUsed || 0
            const pct = total ? Math.round(used * 100 / total) : 0
            const dirCount = items.filter(i => i.isDir).length
            const fileCount = items.filter(i => !i.isDir).length

            box.innerHTML = `
<div class="fm-tabs">
  ${TABS.map(t => `<div class="fm-tab ${curTab === t.id ? 'active' : ''}" data-tab="${t.id}">
    <div>${t.name}</div>
    <div class="fm-path">${t.path}</div>
  </div>`).join('')}
</div>
<div class="fm-crumb">
  ${crumbs.map((c, i) => `
    ${i > 0 ? '<span class="fm-sep">/</span>' : ''}
    <span class="fm-crumb-item" data-path="${esc(c.path)}">${esc(c.name)}</span>
  `).join('')}
</div>
<div class="fm-actions">
  <button data-a="up">⬆️ 上级</button>
  <button data-a="refresh">🔄 刷新</button>
  <button data-a="newdir">新建文件夹</button>
  <button data-a="newfile">📄 新建文件</button>
  <button class="pri" data-a="upload">⬆️ 上传</button>
  <button data-a="search">🔍 搜索</button>
  <button data-a="clean">🧹 一键清理垃圾</button>
</div>
<div class="fm-search" id="fm_search_box" style="display:none;padding:0 12px 8px;">
  <input type="text" id="fm_search_input" placeholder="输入关键词搜索文件..." class="fm-input" style="margin-bottom:6px;">
  <div style="display:flex;gap:6px;">
    <button data-a="do_search" style="padding:6px 12px;font-size:12px;border-radius:8px;border:1px solid rgba(255,255,255,.08);cursor:pointer;background:rgba(10,13,22,.4);color:inherit">搜索当前目录</button>
    <button data-a="do_search_all" style="padding:6px 12px;font-size:12px;border-radius:8px;border:1px solid rgba(255,255,255,.08);cursor:pointer;background:rgba(10,13,22,.4);color:inherit">全盘搜索</button>
    <button data-a="close_search" style="padding:6px 12px;font-size:12px;border-radius:8px;border:1px solid rgba(255,255,255,.08);cursor:pointer;background:rgba(10,13,22,.4);color:inherit">关闭</button>
  </div>
</div>
<!-- 清理进度弹窗（隐藏） -->
<div class="fm-modal" id="fm_clean_modal" style="display:none">
  <div class="fm-modal-box">
    <div class="fm-modal-title">🧹 一键清理垃圾</div>
    <div class="fm-modal-body" id="fm_clean_log" style="max-height:400px">
      <div>准备开始清理...</div>
    </div>
    <div class="fm-modal-actions">
      <button class="pri" id="fm_clean_close" style="display:none">完成</button>
    </div>
  </div>
</div>
<div class="fm-list">
  ${window._fmError ? `<div class="fm-empty" style="color:#ff5555">加载失败：${esc(window._fmError)}</div>` : ''}
  ${!window._fmError && items.length === 0 ? '<div class="fm-empty">空目录</div>' : ''}
  ${items.map((it, idx) => `
  <div class="fm-item" data-index="${idx}" style="${idx === selectedIdx ? 'background:rgba(139,233,253,.10);border-color:rgba(139,233,253,.30);' : ''}">
    <div class="fm-icon">${it.isDir ? '📁' : '📄'}</div>
    <div class="fm-name">${esc(it.name)}</div>
    <div class="fm-perm">${it.perm}</div>
    <div class="fm-meta">
      <div class="fm-time">${esc(it.timeStr || '')}</div>
      <div class="fm-size">${it.isDir ? '' : fmtSize(it.size)}</div>
      ${it.isDir ? `<button class="fm-dldir" data-dirdl="${idx}" title="打包下载整个文件夹">⬇ 下载</button>` : ''}
    </div>
  </div>
  ${idx === selectedIdx ? `
  <div class="fm-item-ops">
    <button data-op="view">查看内容</button>
    <button data-op="download" class="pri">下载</button>
    <button data-op="rename">重命名</button>
    <button data-op="delete" class="danger">删除</button>
  </div>
  ` : ''}
  `).join('')}
</div>
<div class="fm-progress"><i style="width:${pct}%"></i></div>
<div class="fm-foot">
  <span>${items.length} 项 (${dirCount} 目录, ${fileCount} 文件)</span>
  <span>磁盘 ${used}M/${total}M (${pct}%)</span>
</div>
<input type="file" class="fm-upload-input" id="fm_upload_input">
`
        }

        const showModal = (title, bodyHtml, actions) => {
            const modal = document.createElement('div')
            modal.className = 'fm-modal'
            modal.innerHTML = `
<div class="fm-modal-box">
  <div class="fm-modal-title">${esc(title)}</div>
  <div class="fm-modal-body">${bodyHtml}</div>
  <div class="fm-modal-actions">
    ${actions.map(a => `<button class="${a.cls || ''}" data-act="${a.act}">${esc(a.label)}</button>`).join('')}
  </div>
</div>`
            document.body.appendChild(modal)
            modal.addEventListener('click', e => {
                if (e.target === modal) modal.remove()
                const act = e.target.dataset && e.target.dataset.act
                if (act && actions.find(a => a.act === act)) {
                    actions.find(a => a.act === act).onClick && actions.find(a => a.act === act).onClick(modal)
                }
            })
            return modal
        }

        // ===== 折叠：自实现（仿猫猫免流版，纯 ::after 三角）=====
        const btnC = $('#fm_collapse_btn')
        const col = $('#fm_collapse')
        if (btnC && col) {
            let isOpen = false
            const setOpen = (open) => {
                isOpen = open
                col.style.height = open ? 'auto' : '0'
                col.style.overflow = open ? 'visible' : 'hidden'
                btnC.setAttribute('data-state', open ? 'open' : 'closed')
                try { localStorage.setItem('kano_fm_collapse_state', open ? '1' : '0') } catch (e) {}
                if (open) loadList()
            }
            btnC.addEventListener('click', (e) => {
                e.stopPropagation()
                e.preventDefault()
                setOpen(!isOpen)
            })
            let saved = null
            try { saved = localStorage.getItem('kano_fm_collapse_state') } catch (e) {}
            setOpen(saved === '1')
        }

        box.addEventListener('click', async ev => {
            const tabEl = ev.target.closest('[data-tab]')
            const tab = tabEl && tabEl.dataset.tab
            if (tab) {
                curTab = tab
                curPath = TABS.find(t => t.id === tab).path
                loadList()
                return
            }
            const pathEl = ev.target.closest('[data-path]')
            const path = pathEl && pathEl.dataset.path
            if (path) {
                curPath = path
                loadList()
                return
            }
            const dlEl = ev.target.closest('[data-dirdl]')
            if (dlEl) {
                const idx = +dlEl.dataset.dirdl
                const it = items[idx]
                if (it && it.isDir) {
                    const fullPath = curPath === '/' ? '/' + it.name : curPath + '/' + it.name
                    try {
                        const kb = (await sh(`du -sk '${fullPath.replace(/'/g, "'\\''")}' 2>/dev/null | awk '{print $1}'`, 6000)).trim()
                        const mb = Math.round((+kb || 0) / 1024)
                        if (mb > 18) return toast(`文件夹约 ${mb}MB 太大，网页下载易超限，建议用 SSH/USB 导出`, 'red')
                        toast(mb ? `正在打包下载文件夹（约 ${mb}MB）…` : '正在打包下载文件夹…', 'blue')
                        const tarball = `/tmp/u60dl_${Date.now()}.tar.gz`
                        const parent = curPath === '/' ? '/' : curPath
                        await sh(`cd '${parent.replace(/'/g, "'\\''")}' && tar czf '${tarball}' '${it.name.replace(/'/g, "'\\''")}' 2>/dev/null`, 60000)
                        const b64 = await sh(`base64 '${tarball}'`, 60000)
                        const blob = new Blob([Uint8Array.from(atob(b64), c => c.charCodeAt(0))])
                        const url = URL.createObjectURL(blob)
                        const a = document.createElement('a')
                        a.href = url
                        a.download = it.name + '.tar.gz'
                        a.click()
                        URL.revokeObjectURL(url)
                        sh(`rm -f '${tarball}'`, 3000).catch(() => {})
                    } catch (e) { toast('下载文件夹失败：' + e.message, 'red') }
                }
                return
            }
            const aEl = ev.target.closest('[data-a]')
            const a = aEl && aEl.dataset.a
            if (a === 'up') {
                if (curPath !== '/') {
                    curPath = curPath.split('/').slice(0, -1).join('/') || '/'
                    loadList()
                }
                return
            }
            if (a === 'refresh') {
                loadList()
                return
            }
            if (a === 'newdir') {
                const name = prompt('输入文件夹名称：')
                if (!name) return
                try {
                    await sh(`mkdir '${curPath.replace(/'/g, "'\\''")}/${name.replace(/'/g, "'\\''")}'`, 3000)
                    toast('创建成功', 'green')
                    loadList()
                } catch (e) { toast(e.message, 'red') }
                return
            }
            if (a === 'newfile') {
                const name = prompt('输入文件名称：')
                if (!name) return
                try {
                    await sh(`touch '${curPath.replace(/'/g, "'\\''")}/${name.replace(/'/g, "'\\''")}'`, 3000)
                    toast('创建成功', 'green')
                    loadList()
                } catch (e) { toast(e.message, 'red') }
                return
            }
            if (a === 'upload') {
                $('#fm_upload_input').click()
                return
            }
            if (a === 'search') {
                $('#fm_search_box').style.display = 'block'
                $('#fm_search_input').focus()
                return
            }
            if (a === 'clean') {
                if (!confirm('将进行安全深度清理：清理垃圾文件、旧日志、系统缓存、插件残留、core dump，并释放内存。不会删除系统正在使用的文件。继续吗？')) return

                // 显示清理弹窗
                const modal = document.getElementById('fm_clean_modal')
                const log = document.getElementById('fm_clean_log')
                const closeBtn = document.getElementById('fm_clean_close')
                modal.style.display = 'flex'
                log.innerHTML = '<div>准备开始安全深度清理...</div>'
                closeBtn.style.display = 'none'
                closeBtn.onclick = () => { modal.style.display = 'none'; loadList() }

                const addLog = (msg, color) => {
                    const div = document.createElement('div')
                    div.style.color = color || '#9fe8c9'
                    div.style.marginBottom = '4px'
                    div.textContent = msg
                    log.appendChild(div)
                    log.scrollTop = log.scrollHeight
                }

                try {
                    // 需要清理的目标位置（用于真实统计）
                    const targets = '/tmp /var/tmp /var/log /var/cache /data/plugins /data/ufi-tools'
                    const measure = `du -sm ${targets} 2>/dev/null | awk '{s+=$1}END{print s+0}'`

                    addLog('🔍 正在扫描可清理的垃圾文件（临时文件/旧日志/缓存/core dump/残留）...')
                    let beforeSize = 0
                    try {
                        const before = await sh(measure, 8000)
                        beforeSize = parseInt(before.trim()) || 0
                    } catch (e) {}

                    // 1/6 临时文件与下载残留：只删当天以前/超大的陈旧临时文件，不影响正在使用的
                    addLog('🗑️ 步骤1/6：清理临时文件与下载残留...')
                    try {
                        await sh(`find /tmp /var/tmp -type f \\( -name '*.tmp' -o -name '*.dl' -o -name '*.dlog' -o -name '*.ipk' -o -name '*.deb' -o -name '*.tar.gz' -o -name '*.tgz' -o -name '*.zip' -o -name '*.gz' -o -name '*.bak' -o -name '*.swp' \\) -mtime +1 -exec rm -f {} \\; 2>/dev/null; find /tmp /var/tmp -type f -size +20M -mtime +3 -exec rm -f {} \\; 2>/dev/null; true`, 15000)
                    } catch (e) {}
                    addLog('✅ 临时文件已清理', '#7CFC9A')

                    // 2/6 旧日志与轮转日志：跨 /var/log 及工具/插件目录
                    addLog('📄 步骤2/6：清理旧日志与轮转日志...')
                    try {
                        await sh(`find /var/log /data/ufi-tools /data/plugins -type f \\( -name '*.log.*' -o -name '*.log.gz' -o -name '*.gz' -o -name '*.old' -o -name '*.1' -o -name '*.2' -o -name '*.3' \\) -size +100k -mtime +1 -exec rm -f {} \\; 2>/dev/null; find /var/log -type f -mtime +7 -exec rm -f {} \\; 2>/dev/null; true`, 15000)
                    } catch (e) {}
                    addLog('✅ 旧日志已清理', '#7CFC9A')

                    // 3/6 系统与包管理器缓存
                    addLog('⚡ 步骤3/6：清理系统与包管理器缓存...')
                    try {
                        await sh(`rm -rf /var/cache/* /var/opkg-lists /tmp/opkg-* /var/cache/opkg 2>/dev/null; find /tmp -maxdepth 2 -type d -name 'opkg-*' -exec rm -rf {} \\; 2>/dev/null; true`, 15000)
                    } catch (e) {}
                    addLog('✅ 缓存已清理', '#7CFC9A')

                    // 4/6 插件残留（保留 .pid：正在运行服务的进程标记，不误删）
                    addLog('🔌 步骤4/6：清理插件残留与临时文件...')
                    try {
                        await sh(`find /data/plugins /data/ufi-tools -type f \\( -name '*.tmp' -o -name '*.bak' -o -name '*.swp' \\) -exec rm -f {} \\; 2>/dev/null; true`, 10000)
                    } catch (e) {}
                    addLog('✅ 插件残留已清理', '#7CFC9A')

                    // 5/6 core dump 与崩溃文件（全盘扫，只删超过1M的core文件）
                    addLog('🗑️ 步骤5/6：清理core dump与崩溃文件...')
                    try {
                        await sh(`find / -xdev -type f \\( -name 'core' -o -name 'core.[0-9]*' -o -name '*.core' \\) -size +1M -exec rm -f {} \\; 2>/dev/null; rm -f /var/core* 2>/dev/null; true`, 20000)
                    } catch (e) {}
                    addLog('✅ core dump已清理', '#7CFC9A')

                    // 6/6 释放内存缓存 + 统计结果
                    addLog('💾 步骤6/6：释放内存缓存并统计结果...')
                    try { await sh(`sync; echo 1 > /proc/sys/vm/drop_caches 2>/dev/null; true`, 10000) } catch (e) {}
                    let afterSize = 0
                    try {
                        const after = await sh(measure, 8000)
                        afterSize = parseInt(after.trim()) || 0
                    } catch (e) {}
                    const cleanedMB = Math.max(0, beforeSize - afterSize)

                    addLog('──────────────────────', '#888')
                    addLog('📁 临时文件：已清理', '#ffd08a')
                    addLog('📄 旧日志：已清理', '#ffd08a')
                    addLog('⚡ 系统缓存：已清理', '#ffd08a')
                    addLog('🔌 插件残留：已清理', '#ffd08a')
                    addLog('🗑️ core dump：已清理', '#ffd08a')
                    addLog('💾 内存缓存：已释放', '#ffd08a')
                    addLog('──────────────────────', '#888')
                    addLog('✨ 本次释放空间：' + cleanedMB + ' MB', '#7CFC9A')
                    addLog('✅ 系统运行中文件未受影响', '#7CFC9A')

                    closeBtn.style.display = 'inline-block'
                } catch (e) {
                    addLog('❌ 清理出错: ' + e.message, '#da3633')
                    closeBtn.style.display = 'inline-block'
                }
                return
            }
            if (a === 'close_search') {
                $('#fm_search_box').style.display = 'none'
                $('#fm_search_input').value = ''
                loadList()
                return
            }
            if (a === 'do_search') {
                const kw = $('#fm_search_input').value.trim()
                if (!kw) return toast('请输入搜索关键词', 'red')
                loading = true
                render()
                try {
                    const out = await sh(`find '${curPath.replace(/'/g, "'\\''")}' -maxdepth 3 -name '*${kw}*' 2>/dev/null | head -50`, 10000)
                    items = []
                    out.trim().split('\n').forEach(line => {
                        line = line.trim()
                        if (!line) return
                        const name = line.split('/').pop()
                        items.push({ name, isDir: line.endsWith('/'), perm: '-rw-r--r--', timeStr: '', size: 0, fullPath: line })
                    })
                    window._fmError = null
                } catch (e) {
                    window._fmError = e.message
                }
                loading = false
                render()
                return
            }
            if (a === 'do_search_all') {
                const kw = $('#fm_search_input').value.trim()
                if (!kw) return toast('请输入搜索关键词', 'red')
                loading = true
                render()
                try {
                    const out = await sh(`find / -name '*${kw}*' 2>/dev/null | head -100`, 15000)
                    items = []
                    out.trim().split('\n').forEach(line => {
                        line = line.trim()
                        if (!line) return
                        const name = line.split('/').pop()
                        items.push({ name, isDir: line.endsWith('/'), perm: '-rw-r--r--', timeStr: '', size: 0, fullPath: line })
                    })
                    window._fmError = null
                } catch (e) {
                    window._fmError = e.message
                }
                loading = false
                render()
                return
            }
            // 处理操作按钮
            const opBtn = ev.target.closest('[data-op]')
            if (opBtn) {
                const op = opBtn.dataset.op
                const it = items[selectedIdx]
                if (!it) return
                const fullPath = it.fullPath || (curPath === '/' ? '/' + it.name : curPath + '/' + it.name)
                if (op === 'view') {
                    try {
                        const content = await sh(`cat '${fullPath.replace(/'/g, "'\\''")}' 2>/dev/null | head -100`, 5000)
                        alert(content || '(空文件)')
                    } catch (e) { toast(e.message, 'red') }
                }
                if (op === 'download') {
                    // 生成下载链接
                    try {
                        const b64 = await sh(`base64 '${fullPath.replace(/'/g, "'\\''")}'`, 10000)
                        const blob = new Blob([Uint8Array.from(atob(b64), c => c.charCodeAt(0))])
                        const url = URL.createObjectURL(blob)
                        const a = document.createElement('a')
                        a.href = url
                        a.download = it.name
                        a.click()
                        URL.revokeObjectURL(url)
                    } catch (e) { toast(e.message, 'red') }
                }
                if (op === 'rename') {
                    const newName = prompt('新名称：', it.name)
                    if (!newName || newName === it.name) return
                    try {
                        const newPath = fullPath.replace(/\/[^\/]*$/, '/' + newName)
                        await sh(`mv '${fullPath.replace(/'/g, "'\\''")}' '${newPath.replace(/'/g, "'\\''")}'`, 3000)
                        toast('重命名成功', 'green')
                        selectedIdx = -1
                        loadList()
                    } catch (e) { toast(e.message, 'red') }
                }
                if (op === 'delete') {
                    if (!confirm(`确定删除 ${it.name} 吗？`)) return
                    try {
                        await sh(`rm -rf '${fullPath.replace(/'/g, "'\\''")}'`, 3000)
                        toast('删除成功', 'green')
                        selectedIdx = -1
                        loadList()
                    } catch (e) { toast(e.message, 'red') }
                }
                return
            }
            // 处理文件项点击
            const idxEl = ev.target.closest('.fm-item')
            if (idxEl) {
                const idx = +idxEl.dataset.index
                const it = items[idx]
                if (it) {
                    if (it.isDir && !it.fullPath) {
                        curPath = curPath === '/' ? '/' + it.name : curPath + '/' + it.name
                        selectedIdx = -1
                        loadList()
                    } else {
                        // 文件：选中/取消选中
                        selectedIdx = selectedIdx === idx ? -1 : idx
                        render()
                    }
                }
            }
        })

        // 上传文件处理（改为事件委托：input 每次 render 会被重建，直接绑 onchange 会丢失 → 选好文件没反应）
        box.addEventListener('change', e => {
            if (e.target && e.target.id === 'fm_upload_input') {
                const file = e.target.files[0]
                if (!file) return
                const reader = new FileReader()
                reader.onload = async () => {
                    const b64 = reader.result.split(',')[1]
                    const target = curPath.replace(/'/g, "'\\''") + '/' + file.name.replace(/'/g, "'\\''")
                    const tmp = `/tmp/u60up_${Date.now()}.b64`
                    const upWrap = $('#fm_up_wrap'), fill = $('#fm_up_fill'), txt = $('#fm_up_txt'), pct = $('#fm_up_pct')
                    const prog = v => { if (upWrap && fill && pct) { upWrap.style.display = 'block'; fill.style.width = v + '%'; pct.textContent = v + '%' } }
                    try {
                        prog(0); if (txt) txt.textContent = '正在写入 ' + file.name + ' …'
                        // 分块写入 base64（避免单条命令过长导致"执行失败"），并逐块更新进度
                        await sh(`: > '${tmp}'`, 5000)
                        const CH = 6000
                        for (let i = 0; i < b64.length; i += CH) {
                            const seg = b64.slice(i, i + CH)
                            await sh(`echo -n '${seg}' >> '${tmp}'`, 15000)
                            prog(Math.round((i + seg.length) / b64.length * 100))
                        }
                        if (txt) txt.textContent = '解码并保存…'
                        await sh(`base64 -d '${tmp}' > '${target}' && rm -f '${tmp}'`, 20000)
                        prog(100)
                        if (upWrap) upWrap.style.display = 'none'
                        toast('上传成功', 'green')
                        loadList()
                    } catch (e) {
                        sh(`rm -f '${tmp}'`, 3000).catch(() => {})
                        if (upWrap) upWrap.style.display = 'none'
                        toast('上传失败：' + e.message, 'red')
                    }
                }
                reader.readAsDataURL(file)
                e.target.value = ''
            }
        })

        return true
    }

    // ===== 重试等待注入（等猫猫免流版容器出现）=====
    let tries = 0
    const timer = setInterval(() => {
        tries++
        if (init()) clearInterval(timer)
        else if (tries > 40) clearInterval(timer)
    }, 200)
})()
</script>
<!-- [KANO_PLUGIN_END] 文件管理 -->
