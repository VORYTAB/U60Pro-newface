<!-- [KANO_PLUGIN_START] Mihomo -->
<!-- [KANO_META] sid=Mihomo -->
//<script>
(async()=>{
if(window._mihomo_plugin_loaded){return}
window._mihomo_plugin_loaded=true
const P='Mihomo免流版',D='/data/ufi-tools/mihomo',B=D+'/mihomo',C=D+'/config.yaml',M=D+'/mm.sh',U=D+'/ui'
const F=[{n:'chnroute.txt',d:'中国IPv4段'},{n:'chnroute6.txt',d:'中国IPv6段'},{n:'GeoSite.dat',d:'地理站点数据'},{n:'geoip.metadb',d:'地理IP数据'}]
const P1='https://github.com/Jack-bin183/WebSSH-u60pro/releases/download/latest-data/'
const P2='https://github.com/Zhengjian12345/backup-files/releases/download/backup/'
const PX=['https://v6.gh-proxy.org/','https://ghfast.top/','https://gh-proxy.com/','https://ghproxy.net/','https://gh.llkk.cc/','https://hub.gitmirror.com/','https://gh-proxy.org/','https://ghp.ci/','https://ghproxy.cn/','https://ghproxy.cc/','https://mirror.ghproxy.com/','https://ghps.cc/']
const GH_API='https://api.github.com/repos/MetaCubeX/mihomo/releases/latest'
const UI_TAR_URL='https://github.com/MetaCubeX/MetacubexD/archive/refs/heads/gh-pages.tar.gz' 

if(typeof window.runShellWithRoot!=='function'){
window.runShellWithRoot=async(cmd,timeoutMs=30000)=>{try{const base=(typeof KANO_baseURL!=='undefined'&&KANO_baseURL)?KANO_baseURL:'/api',headers={'Content-Type':'application/json'};if(typeof common_headers!=='undefined'&&common_headers){Object.assign(headers,common_headers);headers['Content-Type']='application/json'}const response=await fetch(`${base}/run_shell`,{method:'POST',headers,body:JSON.stringify({cmd:String(cmd),timeout:Number(timeoutMs)||30000})});if(!response.ok)return{success:false,content:`HTTP ${response.status}`};const data=await response.json();return{success:!!data.success,content:data.content||''}}catch(e){return{success:false,content:String(e&&e.message||e)}}}}
const W=ms=>new Promise(r=>setTimeout(r,ms))
const shq=s=>String(s).replace(/'/g,"'\''")
const toB64=s=>{const b=new TextEncoder().encode(s);let o='';for(let i=0;i<b.length;i++)o+=String.fromCharCode(b[i]);return btoa(o)}
const fsz=b=>!b||b<=0?'-':b<1024?b+' B':b<1048576?(b/1024).toFixed(1)+' KB':(b/1048576).toFixed(1)+' MB'
const $=id=>document.getElementById(id)
let S={run:0,pid:0,dir:0,bin:0,cfg:0,ver:'',dv:'',files:[],as:0,api:'',sec:'',aon:0,av:'',ps:'',cv:'',kcv:'',ui_e:0}
let curTab='overview',pe=null,ce=null
let bestProxy=null,lastProxyTestTime=0,currentProxy=''
const PROXY_CACHE_TTL=3600000
const UI={
  createProgress(){if(pe){pe.style.display='block';return}
    const h=`<div id="m_dl_p" style="display:block;padding:8px 12px;border-top:1px solid var(--dark-border-color);margin-top:4px"><div style="font-size:12px;color:var(--dark-text-color-secondary,#909399);margin-bottom:4px" id="m_dl_l">准备下载...</div><div style="background:#333;border-radius:4px;height:16px;overflow:hidden;position:relative"><div id="m_dl_b" style="height:100%;background:linear-gradient(90deg,#409eff,#67c23a);width:0%;transition:width .3s;border-radius:4px"></div><div id="m_dl_pct" style="position:absolute;top:0;left:0;right:0;bottom:0;display:flex;align-items:center;justify-content:center;font-size:11px;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.5)">0%</div></div><div style="font-size:11px;color:var(--dark-text-color-secondary,#909399);margin-top:3px" id="m_dl_i"></div></div>`
    const sb=document.querySelector(`#${P}_BOX .collapse_box`);if(sb){sb.insertAdjacentHTML('afterbegin',h);pe=$('m_dl_p')}},
  updateProgress(l,pct,i){if(!pe)this.createProgress();else if(pe.style.display==='none')pe.style.display='block';const b=$('m_dl_b'),pc=$('m_dl_pct'),lb=$('m_dl_l'),inb=$('m_dl_i');if(lb)lb.textContent=l;if(b)b.style.width=Math.min(100,pct)+'%';if(pc)pc.textContent=Math.round(pct)+'%';if(inb)inb.textContent=i||''},
  hideProgress(){if(pe)pe.style.display='none'},
  createCmd(title){if(ce){ce.style.display='block';return}
    const h=`<div id="m_cmd_o" style="display:block;padding:8px 12px;border-top:1px solid var(--dark-border-color);margin-top:4px"><div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px"><span style="font-size:12px;font-weight:bold;color:#e6a23c" id="m_cmd_t">${title||'执行中...'}</span><span style="font-size:11px;color:var(--dark-text-color-secondary,#909399)" id="m_cmd_s">运行中</span></div><pre id="m_cmd_l" style="background:var(--dark-bg-color,#1e1e1e);color:#d4d4d4;padding:10px;border-radius:6px;font-size:11px;line-height:1.5;max-height:200px;overflow-y:auto;white-space:pre-wrap;word-break:break-all;margin:0;min-height:40px"></pre></div>`
    const sb=document.querySelector(`#${P}_BOX .collapse_box`);if(sb){const pb=$('m_dl_p');if(pb)pb.insertAdjacentHTML('afterend',h);else sb.insertAdjacentHTML('afterbegin',h);ce=$('m_cmd_o')}},
  appendCmd(t){const e=$('m_cmd_l');if(e)e.textContent+=t+'\n'},
  setCmdStatus(t,c){const e=$('m_cmd_s');if(e){e.textContent=t;e.style.color=c||'#909399'}},
  hideCmd(){if(ce)ce.style.display='none'},
  ok(msg,dur=3000){createToast(msg,'green',dur)},
  err(msg,dur=5000){createToast(msg,'red',dur)},
  info(msg,dur=3000){createToast(msg,'pink',dur)},
  confirmModal(opts){return new Promise(resolve=>{
    const mid='m_cf_m',old=$(mid);if(old)old.remove()
    const {title,body,confirmText='确认',cancelText='取消',confirmColor='#f56c6c',danger=false}=opts
    const bodyHtml=typeof body==='string'?`<div style="font-size:13px;line-height:1.6;color:var(--dark-text-color,#c0c0c0);margin-bottom:8px">${body}</div>`:''
    const warnHtml=danger?`<div style="font-size:13px;color:#f56c6c;font-weight:bold;margin-bottom:20px">此操作不可恢复！</div>`:''
    document.body.insertAdjacentHTML('beforeend',`<div class="mask" id="${mid}" style="display:none;position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.6);z-index:9999;align-items:center;justify-content:center;backdrop-filter:blur(2px)"><div style="background:var(--dark-bg-color,#1e1e1e);border:1px solid var(--dark-border-color,#333);border-radius:12px;padding:24px;max-width:340px;width:85%;box-shadow:0 8px 32px rgba(0,0,0,0.4)"><div style="font-size:16px;font-weight:bold;margin-bottom:12px;color:#fff">${title}</div>${bodyHtml}${warnHtml}<div style="display:flex;gap:12px;justify-content:flex-end"><button class="btn" id="m_cf_c" style="background:transparent;border:1px solid var(--dark-border-color);color:var(--dark-text-color-secondary,#909399);padding:8px 20px">${cancelText}</button><button class="btn" id="m_cf_ok" style="background:${confirmColor};color:#fff;padding:8px 20px">${confirmText}</button></div></div></div>`)
    $('m_cf_c').onclick=()=>{closeModal('#'+mid);resolve(false)}
    let lastClick=0,confirmed=false
    $('m_cf_ok').onclick=()=>{if(danger){const now=Date.now();if(now-lastClick<3000&&!confirmed){lastClick=now;const btn=$('m_cf_ok');btn.textContent='再次点击确认';btn.style.background='#c45656';return}confirmed=true}closeModal('#'+mid);resolve(true)}
    showModal('#'+mid)
  })}
}
const Downloader={
  async testProxySpeed(proxyUrl){
    const testUrl=proxyUrl+'https://github.com'
    const cmd=`curl -fsSL --connect-timeout 5 --max-time 10 -o /dev/null -w '%{time_total}' "${testUrl}" 2>/dev/null || echo "-1"`
    const r=await runShellWithRoot(cmd,15000)
    const val=(r.content||'').trim()
    if(val==='-1'||!val)return-1
    const ms=Math.round(parseFloat(val)*1000)
    if(isNaN(ms)||ms<=0||ms>30000)return-1
    return ms
  },
  async findBestProxy(){
    if(bestProxy&&(Date.now()-lastProxyTestTime<PROXY_CACHE_TTL))return bestProxy
    UI.createProgress()
    const total=PX.length,results=[]
    for(let i=0;i<total;i++){
      const pct=Math.floor((i+1)/total*100)
      const shortUrl=PX[i].replace(/https?:\/\//,'').replace(/\/$/,'')
      UI.updateProgress(`测速中 [${i+1}/${total}] ${shortUrl}`,pct,i<total-1?'请稍候...':'测速完成')
      try{const ms=await this.testProxySpeed(PX[i]);if(ms>0)results.push({url:PX[i],ms})}catch(e){}
    }
    if(results.length===0){UI.updateProgress('所有代理均不可用',0,'将尝试直连');UI.err('所有代理均不可用，将尝试直连',5000);UI.hideProgress();return''}
    results.sort((a,b)=>a.ms-b.ms)
    bestProxy=results[0].url;currentProxy=bestProxy.replace(/https?:\/\//,'').replace(/\/$/,'');lastProxyTestTime=Date.now()
    UI.updateProgress(`最优代理: ${currentProxy} (${results[0].ms}ms)`,100,`共测试${total}个代理，${results.length}个可用`)
    UI.ok(`最优代理: ${currentProxy} (${results[0].ms}ms)`,3000)
    UI.hideProgress()
    return bestProxy
  },
  getProxyList(){if(bestProxy)return[bestProxy,...PX.filter(p=>p!==bestProxy),''];return[...PX,'']},
  async download(url,dest,timeout=120,label='',expSize=0){
    const tag=Date.now(),df=`/tmp/m_dl_d_${tag}`,ff=`/tmp/m_dl_f_${tag}`,sc=`/tmp/m_dl_${tag}.sh`
    await runShellWithRoot(`rm -f ${df} ${ff} ${dest}`,3000)
    const s=`#!/bin/sh\ncurl -fsSL --connect-timeout 30 --max-time ${timeout} -o ${dest} "${url}" 2>/dev/null\nRC=$?\nif [ $RC -eq 0 ]&&[ -s ${dest} ];then touch ${df};else rm -f ${dest};touch ${ff};fi\n`
    let actualExpSize=expSize
    if(actualExpSize<=0){UI.updateProgress(label,0,'正在获取文件大小...');const rh=await runShellWithRoot(`curl -fsIL --connect-timeout 15 --max-time 30 "${url}" 2>/dev/null|grep -i '^content-length:'|tail -1|awk '{print $2}'|tr -d '\r'`,15000);const hv=(rh.content||'').trim();if(hv&&/^(\d+)$/.test(hv)){const hvSize=+hv;if(hvSize>0)actualExpSize=hvSize}}if(actualExpSize<=0){const rw=await runShellWithRoot(`wget --spider --timeout=15 -S "${url}" 2>&1|grep -i 'Content-Length'|tail -1|awk '{print $2}'|tr -d '\r'`,15000);const wv=(rw.content||'').trim();if(wv&&/^(\d+)$/.test(wv)){const wvSize=+wv;if(wvSize>0)actualExpSize=wvSize}}
    await runShellWithRoot(`echo '${toB64(s)}'|base64 -d>${sc}&&chmod 755 ${sc}`,5000)
    await runShellWithRoot(`nohup sh ${sc}>/dev/null 2>&1 &`,3000)
    const t0=Date.now(),max=timeout*1000+30000;let ls=0,lt=t0
    while(Date.now()-t0<max){await W(800)
      const r=await runShellWithRoot(`if [ -f ${df} ];then echo "D $(wc -c<${dest} 2>/dev/null)";elif [ -f ${ff} ];then echo F;else echo "P $(wc -c<${dest} 2>/dev/null||echo 0)";fi`,5000)
      const o=(r.content||'').trim()
      if(o.startsWith('D')){await runShellWithRoot(`rm -f ${df} ${ff} ${sc}`,3000);UI.updateProgress(label,100,'完成');return true}
      if(o.startsWith('F')){await runShellWithRoot(`rm -f ${df} ${ff} ${sc}`,3000);return false}
      const m=o.match(/^P (\d+)/),cs=m?+m[1]:0,n=Date.now(),dt=(n-lt)/1000;let spd='';if(dt>=2){const sp=(cs-ls)/dt/1024;spd=sp>0?` | ${sp.toFixed(0)} KB/s`:'';ls=cs;lt=n}
      const el=(n-t0)/1000;let pct;if(actualExpSize>0&&cs>0)pct=Math.min(95,Math.floor(cs/actualExpSize*100));else if(cs>0)pct=Math.min(95,el*.3);else pct=Math.min(90,el*2)
      UI.updateProgress(label,pct,`${fsz(cs)}${spd}`)}
    await runShellWithRoot(`killall curl 2>/dev/null;killall -9 curl 2>/dev/null;pkill -f 'm_dl_' 2>/dev/null;rm -f ${df} ${ff} ${sc} ${dest}`,5000);return false
  },
  async downloadFromBackup(fn,dest,chk,timeout=90){
    const urls=[P1+fn,P2+fn];UI.createProgress()
    for(let si=0;si<urls.length;si++){const sn=si===0?'主':'备'
      const pl=this.getProxyList();for(let i=0;i<pl.length;i++){const p=pl[i];const lb=`[${sn}${i+1}/${pl.length}] ${fn}`;UI.updateProgress(lb,0,`代理:${p||'直连'}`);if(await this.download(p+urls[si],dest,timeout,lb,chk)){if(!chk){UI.hideProgress();return true}const rc=await runShellWithRoot(`wc -c<${dest} 2>/dev/null`,3000);if((+(rc.content||'').trim()||0)>=chk){UI.hideProgress();return true}}}
    }
    UI.hideProgress();return false
  }
}
const ConfigParser={
  getSubProviders(text){
    const providers=[];if(!text)return providers
    const lines=text.split('\n')
    let inProviders=false,currentName='',currentUrl='',providerIndent=-1
    for(let i=0;i<lines.length;i++){
      const ln=lines[i],trimmed=ln.trim()
      const cleanKey1=trimmed.replace(/\s*#.*$/,'');if(cleanKey1==='proxy-providers:'){inProviders=true;providerIndent=-1;currentName='';currentUrl='';continue}
      if(!inProviders)continue
      const indent=(ln.match(/^(\s*)/)||['',''])[1].length
      if(indent===0&&trimmed.length>0&&!trimmed.startsWith('#')&&cleanKey1!=='proxy-providers:'){
        if(currentName){providers.push({name:currentName,url:currentUrl})}
        if(!/^[a-zA-Z_][a-zA-Z0-9_-]*:\s*&[a-zA-Z_]/.test(trimmed)){inProviders=false;continue}
      }
      if(!trimmed||trimmed.startsWith('#'))continue
      if(providerIndent===-1&&trimmed.endsWith(':')&&!/^(url|path|<<|override|health-check|type|interval|filter|exclude-filter|dialer-proxy|proxy|header|udp|ipv6|expected-status|max-failed-times|force-health-check|update-interval):/.test(trimmed))providerIndent=indent
      if(providerIndent!==-1&&indent===providerIndent&&trimmed.endsWith(':')){
        if(currentName){providers.push({name:currentName,url:currentUrl})}
        const nm=trimmed.match(/^([^:]+):\s*$/)
        if(nm){currentName=nm[1].trim();currentUrl=''}
        continue
      }
      if(currentName&&indent>providerIndent){
        const um=trimmed.match(/^url:\s*["']?(.+?)["']?\s*(?:#.*)?$/)
        if(um){currentUrl=um[1].trim().replace(/["']$/,'')}
      }
    }
    if(inProviders&&currentName){providers.push({name:currentName,url:currentUrl})}
    return providers
  },
  getControllerPort(text){if(!text)return'9090';const m=text.match(/^external-controller\s*[:\s]+.*?:(\d+)/m);return m?m[1]:'9090'},
  setSubProviders(text,providers,port){
    const lines=text.split('\n')
    let ppStart=-1,ppEnd=-1
    for(let i=0;i<lines.length;i++){
      const trimmed=lines[i].trim().replace(/\s*#.*$/,'')
      if(trimmed==='proxy-providers:'){ppStart=i;continue}
      if(ppStart>=0&&ppEnd<0){
        const indent=(lines[i].match(/^(\s*)/)||['',''])[1].length
        const t=lines[i].trim()
        if(indent===0&&t.length>0&&!t.startsWith('#')&&t.replace(/\s*#.*$/,'')!=='proxy-providers:'){
          if(!/^[a-zA-Z_][a-zA-Z0-9_-]*:\s*&[a-zA-Z_]/.test(t)){ppEnd=i;break}
        }
      }
    }
    if(ppStart<0)return text;if(ppEnd<0)ppEnd=lines.length
    const providerBlocks=[];let currentName='',currentStart=-1,currentUrl='',blockIndent=-1
    for(let i=ppStart+1;i<ppEnd;i++){
      const ln=lines[i],trimmed=ln.trim()
      if(!trimmed||trimmed.startsWith('#'))continue
      const indent=(ln.match(/^(\s*)/)||['',''])[1].length
      if(blockIndent<0&&trimmed.endsWith(':')&&!/^(url|path|<<|override|health-check|type|interval|filter|exclude-filter|dialer-proxy|proxy|header|udp|ipv6|expected-status|max-failed-times|force-health-check|update-interval):/.test(trimmed)){blockIndent=indent}
      if(blockIndent>=0&&indent===blockIndent&&trimmed.endsWith(':')){
        if(currentName&&currentStart>=0){providerBlocks.push({name:currentName,start:currentStart,end:i-1,url:currentUrl})}
        currentName=trimmed.replace(/:$/,'').trim();currentStart=i;currentUrl='';continue
      }
      if(currentName&&indent>blockIndent){
        const um=trimmed.match(/^url:\s*["']?(.+?)["']?\s*(?:#.*)?$/)
        if(um){currentUrl=um[1].trim().replace(/["']$/,'')}
      }
    }
    if(currentName&&currentStart>=0&&currentStart<ppEnd){providerBlocks.push({name:currentName,start:currentStart,end:ppEnd-1,url:currentUrl})}
    const oldNames=providerBlocks.map(b=>b.name)
    const newProviders=providers.filter(p=>p.name)
    const newNames=newProviders.map(p=>p.name)
    const toDelete=oldNames.filter(n=>!newNames.includes(n))
    const toAdd=newProviders.filter(p=>!oldNames.includes(p.name))
    const toUpdate=newProviders.filter(p=>oldNames.includes(p.name))
    let refIndent='  '
    for(let i=ppStart+1;i<ppEnd;i++){
      const m=lines[i].match(/^(\s+)/)
      if(m&&lines[i].trim().length>0&&!lines[i].trim().startsWith('#')){refIndent=m[1];break}
    }
    const newBlocks=[];let nameIdx=0
    for(const block of providerBlocks){
      if(toDelete.includes(block.name))continue
      nameIdx++;const newName='机场'+nameIdx
      const prov=toUpdate.find(p=>p.name===block.name)
      const url=prov?prov.url:block.url
      newBlocks.push(`${refIndent}${newName}:`,`${refIndent}  <<: *p`,`${refIndent}  override:`,`${refIndent}    additional-prefix: "${newName}"`,`${refIndent}  url: "${url}"`,`${refIndent}  path: ./proxy_providers/${newName}.yaml`)
    }
    for(const addP of toAdd){
      nameIdx++;const newName='机场'+nameIdx
      newBlocks.push(`${refIndent}${newName}:`,`${refIndent}  <<: *p`,`${refIndent}  override:`,`${refIndent}    additional-prefix: "${newName}"`,`${refIndent}  url: "${addP.url||''}"`,`${refIndent}  path: ./proxy_providers/${newName}.yaml`)
    }
    const finalNames=[];for(let i=1;i<=nameIdx;i++)finalNames.push('机场'+i)
    const newLines=[...lines.slice(0,ppStart+1),...newBlocks,...lines.slice(ppEnd)]
    let inAnchor=false,anchorIndent=-1
    for(let i=0;i<newLines.length;i++){
      const ln=newLines[i],trimmed=ln.trim()
      const cleanKey=trimmed.replace(/\s*#.*$/,'')
      if(/^[A-Za-z_]\w*:\s*&\w+$/.test(cleanKey)){
        const an=cleanKey.match(/^(\w+):/)[1]
        if(an==='A'||an==='All'){inAnchor=true;anchorIndent=(ln.match(/^(\s*)/)||['',''])[1].length;continue}
      }
      if(inAnchor){
        const indent=(ln.match(/^(\s*)/)||['',''])[1].length
        if(indent<=anchorIndent&&trimmed.length>0&&!trimmed.startsWith('#')){inAnchor=false;continue}
        if(trimmed==='use:'){
          let j=i+1;const items=[]
          while(j<newLines.length){
            const tln=newLines[j].trim()
            const tindent=(newLines[j].match(/^(\s*)/)||['',''])[1].length
            if(tindent<=anchorIndent&&tln.length>0&&!tln.startsWith('#'))break
            if(tln.match(/^-\s+/)){items.push(j);j++}else if(tln.length===0){j++}else{break}
          }
          const itemStart=items.length>0?items[0]:i+1
          const itemEnd=items.length>0?items[items.length-1]:i
          const itemBaseIndent=' '.repeat(anchorIndent+4)
          const newItems=finalNames.map(n=>`${itemBaseIndent}- ${n}`)
          newLines.splice(itemStart,itemEnd-itemStart+1,...newItems)
          i=itemStart+newItems.length-1;inAnchor=false
        }
      }
    }
    let portReplaced=false
    for(let i=0;i<newLines.length;i++){
      if(newLines[i].match(/^external-controller\s*[:\s]/)){
        newLines[i]=newLines[i].replace(/^(external-controller\s*[:\s]\s*)(.+?)$/,(match,p1,p2)=>{const newVal=p2.replace(/:\d+/,`:${port}`);return p1+newVal})
        portReplaced=true
      }
    }
    if(!portReplaced&&port){newLines.push(`external-controller: 127.0.0.1:${port}`)}
    return newLines.join('\n')
  }
}
async function load(){
  const r1=await runShellWithRoot(`[ -d ${D} ]&&echo ok||echo no`,3000)
  S.dir=(r1.content||'').trim()=='ok'
  if(!S.dir){S.run=S.pid=S.bin=S.cfg=0;S.ver=S.dv='';S.files=F.map(f=>({...f,e:0,sz:0,mt:'-'}));S.as=0;S.ui_e=0;render();return}
  const rp=await runShellWithRoot(`cat ${D}/mihomo.pid 2>/dev/null`,3000)
  const p=(rp.content||'').trim()
  if(p){const ra=await runShellWithRoot(`[ -d /proc/${shq(p)} ]&&echo alive||echo dead`,3000);S.run=(ra.content||'').trim()=='alive';S.pid=S.run?+p:0}else{S.run=S.pid=0}
  const rbe=await runShellWithRoot(`[ -f ${B} ]&&echo ok||echo no`,3000)
  let be=(rbe.content||'').trim()=='ok'
  if(be){
    const rbp=await runShellWithRoot(`[ -x ${B} ]&&echo ok||echo no`,3000)
    if((rbp.content||'').trim()!='ok'){
      await runShellWithRoot(`chmod 755 ${B}`,3000)
      const rc=await runShellWithRoot(`[ -x ${B} ]&&echo ok||echo no`,3000)
      if((rc.content||'').trim()!='ok'){
        await runShellWithRoot(`cp ${B} ${B}.tmp&&rm ${B}&&install -m 755 ${B}.tmp ${B}&&rm -f ${B}.tmp`,5000)
        const rc2=await runShellWithRoot(`[ -x ${B} ]&&echo ok||echo no`,3000)
        if((rc2.content||'').trim()!='ok')await runShellWithRoot(`cp ${B} /tmp/mb&&chmod 755 /tmp/mb&&mount --bind /tmp/mb ${B}`,5000)
      }
    }
    const rbf=await runShellWithRoot(`[ -x ${B} ]&&echo ok||echo no`,3000);S.bin=(rbf.content||'').trim()=='ok'
    if(S.bin){const rv=await runShellWithRoot(`${B} -v 2>/dev/null|head -1`,5000);S.ver=(rv.content||'').trim()}
  }else S.bin=0

  const rui=await runShellWithRoot(`[ -d ${U} ] && [ -f ${U}/index.html ] && echo ok || echo no`,3000)
  S.ui_e=(rui.content||'').trim()=='ok'

  if(S.run){
    const rc=await runShellWithRoot(`cat ${C} 2>/dev/null`,5000),txt=rc.content||''
    let addr='',sec=''
    for(const l of txt.split('\n')){
      const ln=l.trim()
      if(ln.match(/^external-controller[:\s]/)){let v=ln.replace(/^external-controller[:\s]*/,'').trim().replace(/^['"]|['"]$/g,'').replace(/#.*$/,'').trim();const m=v.match(/(\d+\.\d+\.\d+\.\d+)?(\[?::\]?)?(\d+\.\d+\.\d+\.\d+)?[:\s]*(\d+)/);if(m)addr=`${m[1]||m[3]||'127.0.0.1'}:${m[4]}`;else if(v.match(/^:\d+/))addr=v;else if(v)addr=v}
      if(ln.match(/^secret[:\s]/)){let v=ln.replace(/^secret[:\s]*/,'').trim().replace(/^['"]|['"]$/g,'').replace(/#.*$/,'').trim();sec=v}
    }
    const ip=(typeof UFI_DATA!=='undefined'&&UFI_DATA.lan_ipaddr)? UFI_DATA.lan_ipaddr:'192.168.0.1'
    let port='9090';const pm=addr.match(/:(\d+)$/);if(pm)port=pm[1]
    S.api=`${ip}:${port}`;S.sec=sec
    let av=''
    // 绕过 http_proxy 代理劫持直连探测（mihomo 运行后会设置 http_proxy，wget/curl 默认走代理导致误报离线）
    const probe=(u)=>`curl -fsSL --max-time 6 --noproxy '*' "${u}" 2>/dev/null || wget -qO- --no-proxy --timeout=6 "${u}" 2>/dev/null || echo FAIL`
    const tryApis=[`http://127.0.0.1:${port}/version`,`http://${ip}:${port}/version`]
    for(const apiUrl of tryApis){
      const rav=await runShellWithRoot(probe(apiUrl),9000)
      av=(rav.content||'').trim();if(av&&av!='FAIL')break
    }
    if((av=='FAIL'||!av)&&port!='9090'){
      const rav=await runShellWithRoot(probe(`http://${ip}:9090/version`),9000)
      av=(rav.content||'').trim();if(av&&av!='FAIL'){S.api=`${ip}:9090`;port='9090'}
    }
    // 底层兜底：HTTP 探测失败时，检查端口是否真的在监听（proxy/curl 缺失等环境下仍能判定在线）
    if(av=='FAIL'||!av){
      const ls=await runShellWithRoot(`ss -tlnp 2>/dev/null | grep -q ":${port} "; A=$?; netstat -tlnp 2>/dev/null | grep -q ":${port} "; B=$?; [ $A -eq 0 -o $B -eq 0 ] && echo LISTEN || echo NO`,6000)
      const st=(ls.content||'').trim()
      if(st=='LISTEN'){S.aon=1;S.av='(端口监听)'}
      else S.aon=0
    }else S.aon=1
    S.av=S.aon?(av&&av!='FAIL'?av:S.av):''
    const rps=await runShellWithRoot(`pidof mihomo>/dev/null 2>&1 && cat /proc/$(pidof mihomo)/cmdline 2>/dev/null | tr '\\0' ' ' || echo ''`,3000);S.ps=(rps.content||'').trim()
  }else{S.api=S.sec=S.ps='';S.aon=0;S.av=''}
  const rcfg=await runShellWithRoot(`[ -f ${C} ]&&echo ok||echo no`,3000);S.cfg=(rcfg.content||'').trim()=='ok'
  const rdv=await runShellWithRoot(`cat ${D}/data_version.txt 2>/dev/null`,3000);S.dv=(rdv.content||'').trim()
  const fr=await Promise.all(F.map(f=>runShellWithRoot(`if [ -f ${D}/${f.n} ];then echo "ok $(wc -c<${D}/${f.n}) $(stat -c '%Y' ${D}/${f.n} 2>/dev/null||echo 0)";else echo no;fi`,3000)))
  S.files=F.map((f,i)=>{const ln=(fr[i].content||'').trim();if(ln.startsWith('ok')){const p=ln.split(' ');return{...f,e:1,sz:+p[1]||0,mt:p[2]?new Date(+p[2]*1000).toLocaleString('zh-CN'):'-'}}return{...f,e:0,sz:0,mt:'-'}})
  const rb=await runShellWithRoot(`[ -f /sdcard/ufi_tools_boot.sh ]&&grep -qF '${M} start' /sdcard/ufi_tools_boot.sh 2>/dev/null&&echo yes||echo no`,3000)
  S.as=(rb.content||'').trim()=='yes'
  render()
}
async function installUI(){
  if(!S.dir){UI.err('请先安装Mihomo基础环境',3000);return}
  UI.info('正在寻找加速节点下载控制面板...');
  const proxy=await Downloader.findBestProxy();
  const dlUrl=proxy+UI_TAR_URL;
  const tmpTar='/tmp/metacubexd.tar.gz';
  UI.createProgress();
  const ok=await Downloader.download(dlUrl,tmpTar,120,'下载Web UI面板包...');
  if(!ok){
    UI.err('代理拉取失败，尝试直连下载...');
    const retry=await Downloader.download(UI_TAR_URL,tmpTar,120,'直连下载 Web UI...');
    if(!retry){UI.err('控制面板下载失败，请稍后再试');UI.hideProgress();return}
  }
  UI.updateProgress('解压并部署 Web UI...',85,'正在释放并多重兼容覆盖');
  const cmd=`mkdir -p ${U} && rm -rf /tmp/m_ui_tmp && mkdir -p /tmp/m_ui_tmp && tar -xzvf ${tmpTar} -C /tmp/m_ui_tmp/ && FIRST_DIR=$(ls /tmp/m_ui_tmp/ | head -n 1) && cp -rf /tmp/m_ui_tmp/\$FIRST_DIR/* ${U}/ && rm -rf /tmp/m_ui_tmp ${tmpTar} && echo ok`;
  const res=await runShellWithRoot(cmd,30000);
  if((res.content||'').trim().includes('ok')){
    UI.ok('控制面板部署就绪！',3000);
  }else{
    UI.info('标准 tar 存在变异，尝试 BusyBox 混合解压流...');
    const fallbackCmd=`tar -xf ${tmpTar} -C /tmp/m_ui_tmp/ && FIRST_DIR=$(ls /tmp/m_ui_tmp/ | head -n 1) && cp -rf /tmp/m_ui_tmp/\$FIRST_DIR/* ${U}/ && rm -rf /tmp/m_ui_tmp ${tmpTar} && echo ok`;
    const fbRes=await runShellWithRoot(fallbackCmd,30000);
    if((fbRes.content||'').trim().includes('ok')){
      UI.ok('控制面板(备用流)部署就绪！',3000);
    }else{
      UI.err('解压失败，系统 tar 环境损坏或缺失权限。');
    }
  }
  UI.hideProgress();
  await load();
}
async function ensureTun(){
  const chkT=`ls /dev/net/tun 2>/dev/null&&echo YES||echo NO`
  let r=await runShellWithRoot(chkT,4000);let devOK=(r.content||'').trim()=='YES'
  if(!devOK){
    await runShellWithRoot(`mkdir -p /dev/net; mknod /dev/net/tun c 10 200 2>/dev/null; chmod 666 /dev/net/tun 2>/dev/null; chmod 666 /dev/tun 2>/dev/null; true`,4000)
    r=await runShellWithRoot(chkT,4000);devOK=(r.content||'').trim()=='YES'
  }
  // 内核是否带 tun 模块（/proc/misc 里有 tun）
  const kt=await runShellWithRoot(`grep -qE '\\btun\\b' /proc/misc 2>/dev/null&&echo YES||echo NO`,4000)
  const kernelTun=(kt.content||'').trim()=='YES'
  // 已有 tun 块？读出 enable / stack 现状
  const rc=await runShellWithRoot(`grep -A8 '^tun:' ${C} 2>/dev/null|grep -E 'enable:|stack:'|head -4`,4000)
  const raw=(rc.content||'').trim()
  const cfgHasTun=(raw.indexOf('enable:')!==-1||raw.indexOf('stack:')!==-1)
  let tunOK=true, stackFix=false
  if(!cfgHasTun){
    // 无 tun 块：直接注入，用兼容性最好的 mixed 栈
    const tunYaml=`\ntun:\n  enable: true\n  stack: mixed\n  auto-route: true\n  auto-redirect: false\n  auto-detect-interface: true\n  dns-hijack:\n    - any:53\n`
    const rs=await runShellWithRoot(`cp ${C} ${C}.bak-tun 2>/dev/null; echo ''${toB64(tunYaml)}''|base64 -d >> ${C}; grep -qE '^tun:' ${C}&&echo OK||echo FAIL`,8000)
    tunOK=(rs.content||'').trim()=='OK'
    stackFix=tunOK
  }else{
    // 已有 tun 块：若是 flow style 一行式(如 `tun: {enable:..., stack: system...}`)则整行重写为块式+mixed，
    // 否则用 sed 修正块内 enable/stack。system/gvisor 在部分固件建不出 utun，统一换 mixed。
    const flow=await runShellWithRoot(`grep -qE '^tun: *\\{' ${C} 2>/dev/null&&echo YES||echo NO`,4000)
    const isFlow=(flow.content||'').trim()=='YES'
    let f
    if(isFlow){
      f=await runShellWithRoot(`cp ${C} ${C}.bak-tun 2>/dev/null; sed -i 's/^tun:.*$/tun:\\n  enable: true\\n  stack: mixed\\n  device: utun\\n  auto-route: false\\n  auto-detect-interface: false\\n  dns-hijack:\\n    - any:53/' ${C} 2>/dev/null; grep -A7 '^tun:' ${C}|grep -cE 'enable: true|stack: mixed'`,8000)
    }else{
      f=await runShellWithRoot(`cp ${C} ${C}.bak-tun 2>/dev/null; sed -i '/^tun:/,/^[a-zA-Z_][a-zA-Z0-9_-]*:/ {s/^[[:space:]]*enable:.*/  enable: true/; s/^[[:space:]]*stack:.*/  stack: mixed/;}' ${C} 2>/dev/null; grep -A8 '^tun:' ${C}|grep -cE 'enable: true|stack: mixed'`,8000)
    }
    const n=+((f.content||'').trim())||0
    stackFix=(n>=2)
  }
  return {devOK,kernelTun,cfgHasTun,tunOK,stackFix}
}
async function ctrl(act){
  if(!S.dir){UI.err('请先安装Mihomo',3000);return}
  const nm={start:'启动',stop:'停止',restart:'重启','reload-ipset':'重载ipset'},dn=nm[act]||act
  UI.createCmd(`${dn}中...`);const le=$('m_cmd_l');if(le)le.textContent='';UI.setCmdStatus('运行中','#e6a23c')
  // 启动/重启前先自愈 TUN 环境，避免 utun 未出现导致启动失败
  if(act=='start'||act=='restart'){
    const tun=await ensureTun()
    UI.appendCmd(`TUN自愈: /dev/net/tun=${tun.devOK?'OK':'缺失'} | 内核tun=${tun.kernelTun?'支持':'缺失'} | tun块=${tun.cfgHasTun?'已有':'已注入'} | 栈=${tun.stackFix?'mixed(已修正)':(tun.tunOK?'已就绪':'失败')} | 若utun仍不出现,可编辑config把stack换成system/gvisor测试`)
  }
  const tag=Date.now(),lf=`/tmp/m_cmd_${tag}.log`,df=`/tmp/m_cmd_d_${tag}`,cs=`/tmp/m_cmd_${tag}.sh`
  const s=`#!/bin/sh\nsh ${M} ${act}>${lf} 2>&1\necho $? >${df}\n`
  const rw=await runShellWithRoot(`echo '${toB64(s)}'|base64 -d>${cs}&&chmod 755 ${cs}`,5000)
  if(!rw.success){UI.setCmdStatus('脚本写入失败','#f56c6c');return}
  await runShellWithRoot(`nohup sh ${cs}>/dev/null 2>&1 &`,3000)
  const t0=Date.now(),max=120000;let lo='',nc=0
  while(Date.now()-t0<max){await W(2000)
    const rd=await runShellWithRoot(`cat ${df} 2>/dev/null||echo NO`,3000),dv=(rd.content||'').trim()
    if(dv!='NO'){
      const rl=await runShellWithRoot(`cat ${lf} 2>/dev/null`,5000);if(le)le.textContent=rl.content||'(无输出)'
      const ec=+dv||1;const ra=await runShellWithRoot(`pidof mihomo>/dev/null 2>&1&&echo A||echo D`,3000);const al=(ra.content||'').trim()=='A'
      let ok=act=='stop'?!al:act=='reload-ipset'?(ec===0||al):ec===0||al
      if(ok){
        UI.setCmdStatus(`${dn}完成`,'#67c23a');UI.ok(`${dn}完成`,3000)
        // 启动成功后自动删除chnroute直连规则，让国内流量也走代理
        if(act=='start'||act=='restart'){
          await W(2000) // 等2秒让iptables规则加载完
          await runShellWithRoot('iptables -t nat -D MIHOMO_TCP -m set --match-set chnroute dst -j RETURN 2>/dev/null',3000)
          await runShellWithRoot('iptables -t mangle -D MIHOMO_UDP -m set --match-set chnroute dst -j RETURN 2>/dev/null',3000)
          UI.appendCmd('\n已自动删除chnroute直连规则，国内流量现在走代理')
        }
      }else{UI.setCmdStatus(`${dn}失败(exit ${ec})`,'#f56c6c');UI.err(`${dn}失败`,5000)}
      await runShellWithRoot(`rm -f ${df} ${lf} ${cs}`,3000);await load();setTimeout(()=>UI.hideCmd(),5000);return
    }
    const rl=await runShellWithRoot(`cat ${lf} 2>/dev/null`,5000);const no=rl.content||'';if(no!=lo){if(le){le.textContent=no;le.scrollTop=le.scrollHeight}lo=no;nc=0}else{nc++;if(nc>=15){const rp=await runShellWithRoot(`pgrep -f 'mm.sh ${act}'>/dev/null 2>&1&&echo R||echo S`,3000);if((rp.content||'').trim()=='S')break}}
  }
  const rf=await runShellWithRoot(`cat ${lf} 2>/dev/null`,5000);if(le)le.textContent=(rf.content||'')||'(无输出，可能超时)'
  UI.setCmdStatus(`${dn}超时或异常`,'#e6a23c');UI.err(`${dn}超时`,5000)
  await runShellWithRoot(`rm -f ${df} ${lf} ${cs}`,3000);await load();setTimeout(()=>UI.hideCmd(),8000)
}
async function install(){
  UI.info('正在安装...');await runShellWithRoot(`killall curl 2>/dev/null;killall -9 curl 2>/dev/null;pkill -f 'm_dl_' 2>/dev/null;rm -f /tmp/m_dl_*`,5000);await runShellWithRoot(`mkdir -p ${D} ${D}/logs`,5000);UI.createProgress()
  const rbc=await runShellWithRoot(`[ -s ${B} ]&&wc -c<${B}||echo 0`,3000),bs=(+(rbc.content||'').trim()||0)>5000000
  const rmc=await runShellWithRoot(`[ -s ${M} ]&&grep -c 'ufi-tools' ${M} 2>/dev/null||echo 0`,3000),ms=(+(rmc.content||'').trim()||0)>0
  const rcc=await runShellWithRoot(`[ -s ${C} ]&&echo ok||echo no`,3000),cs=(rcc.content||'').trim()=='ok'
  if(bs&&ms&&cs){UI.updateProgress('文件已存在',100,'无需重新下载');UI.ok('文件已存在',3000);UI.hideProgress();await load();return}
  if(!bs){
    let bo=false;const bu=[P1+'mihomo-linux-arm64',P2+'mihomo-linux-arm64']
    const proxyOriginal=await Downloader.findBestProxy()
    const au=[]
    for(let si=0;si<bu.length;si++){const sn=si===0?'主':'备';const pl=Downloader.getProxyList();for(let i=0;i<pl.length;i++){const p=pl[i];au.push({u:p+bu[si],l:`[${sn}${i+1}/${pl.length}] mihomo`,p:p||'直连'})}}
    for(const d of au){if(bo)break;UI.updateProgress(d.l,0,d.p);bo=await Downloader.download(d.u,B,180,d.l,44000000);if(bo){const rc=await runShellWithRoot(`wc -c<${B} 2>/dev/null`,3000);if((+(rc.content||'').trim()||0)<5000000){bo=false;await runShellWithRoot(`rm -f ${B}`,3000)}}}
    if(bo){
      await runShellWithRoot(`chmod 755 ${B}`,3000)
      for(const cmd of [`[ -x ${B} ]&&echo ok||echo no`,`cp ${B} ${B}.tmp&&rm ${B}&&install -m 755 ${B}.tmp ${B}&&rm -f ${B}.tmp&&[ -x ${B} ]&&echo ok||echo no`,`busybox chmod 755 ${B}&&[ -x ${B} ]&&echo ok||echo no`,`cp ${B} /tmp/mn&&chmod 755 /tmp/mn&&cat /tmp/mn>${B}&&chmod 755 ${B}&&rm -f /tmp/mn&&[ -x ${B} ]&&echo ok||echo no`]){
        const rp=await runShellWithRoot(cmd,5000);if((rp.content||'').trim()=='ok')break
      }
      UI.updateProgress('mihomo下载完成',40,'正在下载mm.sh...');UI.ok('mihomo下载完成',1500)
    }else{UI.updateProgress('mihomo下载失败',0,'所有源均失败');UI.err('mihomo下载失败',5000);UI.hideProgress();await load();return}
  }else UI.updateProgress('mihomo已存在',40,'检查mm.sh...')
  if(!ms){
    let mo=false;const mu=[P1+'mm.sh',P2+'mm.sh'],am=[]
    for(let si=0;si<mu.length;si++){const sn=si===0?'主':'备';const pl=Downloader.getProxyList();for(let i=0;i<pl.length;i++){const p=pl[i];am.push({u:p+mu[si],l:`[${sn}${i+1}/${pl.length}] mm.sh`,p:p||'直连'})}}
    for(const d of am){if(mo)break;UI.updateProgress(d.l,40,d.p);mo=await Downloader.download(d.u,M,60,d.l);if(mo){const rc=await runShellWithRoot(`[ -s ${M} ]&&echo ok||echo no`,3000);if((rc.content||'').trim()!='ok'){mo=false;await runShellWithRoot(`rm -f ${M}`,3000)}}}
    if(mo){
      await runShellWithRoot(`chmod 755 ${M}`,3000)
      await runShellWithRoot(`sed -i 's|/data/kano_plugins/mihomo|/data/ufi-tools/mihomo|g' ${M}`,5000)
      const rv=await runShellWithRoot(`grep -c 'kano_plugins' ${M} 2>/dev/null||echo 0`,3000)
      if((+(rv.content||'').trim()||0)>0)await runShellWithRoot(`cat ${M}|sed 's|/data/kano_plugins/mihomo|/data/ufi-tools/mihomo|g'>${M}.new&&mv ${M}.new ${M}&&chmod 755 ${M}`,5000)
      UI.updateProgress('mm.sh下载完成',70,'正在下载config.yaml...');UI.ok('mm.sh下载完成',1500)
    }else{UI.updateProgress('mm.sh下载失败',40,'请手动上传mm.sh');UI.err('mm.sh下载失败,请手动上传',5000);UI.hideProgress();await load();return}
  }else UI.updateProgress('mm.sh已存在',70,'检查config.yaml...')
  if(!cs){
    let co=false;const cu=[P2+'config.yaml',P1+'config.yaml'],acu=[]
    for(let si=0;si<cu.length;si++){const sn=si===0?'主':'备';const pl=Downloader.getProxyList();for(let i=0;i<pl.length;i++){const p=pl[i];acu.push({u:p+cu[si],l:`[${sn}${i+1}/${pl.length}] config.yaml`,p:p||'直连'})}}
    for(const d of acu){if(co)break;UI.updateProgress(d.l,70,d.p);co=await Downloader.download(d.u,C,60,d.l);if(co){const rc=await runShellWithRoot(`[ -s ${C} ]&&echo ok||echo no`,3000);if((rc.content||'').trim()!='ok'){co=false;await runShellWithRoot(`rm -f ${C}`,3000)}}}
    if(co){UI.updateProgress('安装完成',100,'所有文件已就绪');UI.ok('安装完成!所有文件已就绪',5000)}
    else{UI.updateProgress('config.yaml下载失败',70,'请手动上传config.yaml');UI.err('config.yaml下载失败,请手动上传',5000)}
  }else{UI.updateProgress('安装完成',100,'所有文件已就绪');UI.ok('所有文件已就绪',3000)}
  UI.hideProgress();await load()
}
async function uninstall(){
  const confirmed=await UI.confirmModal({
    title:'⚠️ 确认卸载',
    body:`将停止 mihomo 并删除整个目录 <code style="background:rgba(64,158,255,0.15);color:#409eff;padding:2px 6px;border-radius:4px;font-size:12px">${D}</code>`,
    confirmText:'确认卸载',
    danger:true
  })
  if(!confirmed)return
  await runShellWithRoot(`sh ${M} stop 2>/dev/null;rm -rf ${D}`,15000)
  await runShellWithRoot(`[ -f /sdcard/ufi_tools_boot.sh ]&&grep -v 'mihomo/mm.sh' /sdcard/ufi_tools_boot.sh>/tmp/m_boot.tmp 2>/dev/null&&mv /tmp/m_boot.tmp /sdcard/ufi_tools_boot.sh&&chmod 755 /sdcard/ufi_tools_boot.sh||true`,5000)
  UI.ok('已卸载',3000);await load()
}
async function update(){
  if(!S.dir){UI.err('请先安装Mihomo',3000);return}
  UI.info('正在检查云端版本...')
  const rlv=await runShellWithRoot(`cat ${D}/data_version.txt 2>/dev/null||echo ''`,3000);const localVer=(rlv.content||'').trim()
  const tmpVer='/tmp/m_cloud_ver.txt';await runShellWithRoot(`rm -f ${tmpVer}`,3000)
  const okv=await Downloader.downloadFromBackup('data_version.txt',tmpVer,0,30)
  if(!okv){UI.err('云端版本检查失败',3000);UI.hideProgress();return}
  const rcv=await runShellWithRoot(`cat ${tmpVer} 2>/dev/null||echo ''`,3000);const cloudVer=(rcv.content||'').trim()
  await runShellWithRoot(`rm -f ${tmpVer}`,3000)
  if(cloudVer&&localVer&&cloudVer==localVer){UI.ok(`数据文件已是最新 (${cloudVer})`,3000);UI.hideProgress();await load();return}
  UI.info(`发现新版本: ${cloudVer||'未知'} (本地: ${localVer||'无'})`,3000)
  for(const f of F){
    const dest=`${D}/${f.n}`
    const rl=await runShellWithRoot(`if [ -f ${dest} ];then echo "ok $(wc -c<${dest}|tr -d ' ') $(stat -c '%Y' ${dest} 2>/dev/null||echo 0)";else echo no;fi`,3000)
    const li=(rl.content||'').trim()
    if(li.startsWith('ok')){
      const p=li.split(' '),ls=+p[1]||0;const tmp=`/tmp/m_${f.n}_t`
      const ok=await Downloader.downloadFromBackup(f.n,tmp,100,90)
      if(ok){const rt=await runShellWithRoot(`wc -c<${tmp}|tr -d ' '`,3000);const ts=+(rt.content||'').trim()||0;if(ts==ls){UI.ok(`${f.n}已是最新(${fsz(ls)})`,1500);await runShellWithRoot(`rm -f ${tmp}`,3000)}else{await runShellWithRoot(`mv ${tmp} ${dest}`,3000);UI.ok(`${f.n}更新完成(${fsz(ls)}->${fsz(ts)})`,1500)}}
      else{UI.err(`${f.n}检查更新失败`,1500)}
    }else{const ok=await Downloader.downloadFromBackup(f.n,dest,100,90);if(ok)UI.ok(`${f.n}下载完成`,1500);else UI.err(`${f.n}下载失败`,1500)}
  }
  await Downloader.downloadFromBackup('data_version.txt',`${D}/data_version.txt`,0,30)
  UI.ok('数据文件更新完成',3000);await load()
}
async function backup(){
  if(!S.dir){UI.err('请先安装Mihomo',3000);return}
  if(!S.cfg){UI.err('config.yaml不存在',3000);return}
  const r=await runShellWithRoot(`cat ${C}`,10000);if(!r.success){UI.err('读取配置失败',3000);return}
  const blob=new Blob([r.content],{type:'text/yaml'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`mihomo-config-${new Date().toISOString().slice(0,10)}.yaml`;document.body.appendChild(a);a.click();document.body.removeChild(a);URL.revokeObjectURL(url);UI.ok('配置已备份到下载目录',3000)
}
async function edit(){
  if(!S.dir){UI.err('请先安装Mihomo',3000);return}
  if(!S.cfg){UI.err('config.yaml不存在,请先上传',3000);return}
  const r=await runShellWithRoot(`cat ${C}`,10000);if(!r.success){UI.err('读取配置失败',3000);return}
  const content=r.content||''
  const mid='m_cfg_m',old=$(mid);if(old)old.remove()
  document.body.insertAdjacentHTML('beforeend',`<div class="mask" id="${mid}" style="display:none;position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.6);z-index:9999;align-items:center;justify-content:center"><div class="modal" style="width:90%;max-width:800px;max-height:85vh;display:flex;flex-direction:column"><div class="title">编辑config.yaml</div><div style="flex:1;overflow:auto;margin-top:8px"><textarea id="m_cfg_e" style="width:100%;height:55vh;background:var(--dark-bg-color,#1e1e1e);color:#d4d4d4;border:1px solid var(--dark-border-color);border-radius:6px;padding:12px;font-family:Consolas,Monaco,monospace;font-size:13px;line-height:1.6;resize:vertical;box-sizing:border-box">${content.replace(/</g,'&lt;').replace(/>/g,'&gt;')}</textarea></div><div style="margin-top:12px;display:flex;gap:10px;justify-content:flex-end"><button class="btn" onclick="closeModal('#${mid}')">取消</button><button class="btn" id="m_cfg_tb" style="background:#e6a23c;color:#fff">测试配置</button><button class="btn" id="m_cfg_sb" style="background:var(--dark-btn-color-active)">保存</button></div><div id="m_cfg_tr" style="display:none;margin-top:8px;padding:8px 12px;border-radius:6px;font-size:12px;line-height:1.5;max-height:120px;overflow-y:auto;white-space:pre-wrap;word-break:break-all"></div></div></div>`)
  $('m_cfg_tb').onclick=async()=>{const ed=$('m_cfg_e').value,tr=$('m_cfg_tr'),tb=$('m_cfg_tb');tb.disabled=true;tb.textContent='测试中...';tr.style.display='block';tr.style.background='#1e1e1e';tr.style.color='#909399';tr.textContent='正在写入临时文件并测试...';const tmp='/tmp/m_tc.yaml';const rs=await runShellWithRoot(`echo '${toB64(ed)}'|base64 -d>${tmp}&&HOME=/data/ufi-tools/mihomo ${B} -t -f ${tmp} 2>&1;echo "EXIT:$?"`,15000);const o=(rs.content||'').trim(),em=o.match(/EXIT:(\d+)/),ec=em?+em[1]:-1,to=o.replace(/EXIT:\d+$/,'').trim();if(ec===0){tr.style.background='rgba(103,194,58,.1)';tr.style.color='#67c23a';tr.textContent='配置测试通过!'+(to?'\n'+to:'')}else{tr.style.background='rgba(245,108,108,.1)';tr.style.color='#f56c6c';tr.textContent='配置测试失败:\n'+(to||'未知错误')};tb.disabled=false;tb.textContent='测试配置';await runShellWithRoot(`rm -f ${tmp}`,3000)}
  $('m_cfg_sb').onclick=async()=>{const nc=$('m_cfg_e').value;UI.info('正在保存...');const rs=await runShellWithRoot(`cp ${C} ${C}.bak 2>/dev/null;echo '${toB64(nc)}'|base64 -d>${C}&&echo ok`,10000);if((rs.content||'').trim()=='ok'){UI.ok('配置已保存(已备份原文件)',3000);closeModal('#'+mid)}else UI.err('保存失败:'+rs.content,5000)}
  showModal('#'+mid)
}
async function upload(){
  if(!S.dir){UI.err('请先安装Mihomo',3000);return}
  const mid='m_up_m',old=$(mid);if(old)old.remove()
  document.body.insertAdjacentHTML('beforeend',`<div class="mask" id="${mid}" style="display:none;position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.6);z-index:9999;align-items:center;justify-content:center"><div class="modal" style="width:90%;max-width:500px;display:flex;flex-direction:column"><div class="title">上传config.yaml</div><div style="margin-top:12px"><div style="border:2px dashed var(--dark-border-color);border-radius:8px;padding:20px;text-align:center;cursor:pointer" id="m_up_dz"><div style="font-size:32px;margin-bottom:8px">📄</div><div style="font-size:13px;color:var(--dark-text-color-secondary,#909399)">点击选择文件或拖拽文件到此处</div><div style="font-size:11px;color:#606266;margin-top:4px">仅支持.yaml/.yml文件</div><input type="file" id="m_up_fi" style="display:none" accept=".yaml,.yml"></div><div id="m_up_finfo" style="display:none;margin-top:10px;padding:8px 12px;background:var(--dark-bg-color,#1e1e1e);border-radius:6px;font-size:12px"><span id="m_up_fn" style="color:#67c23a"></span><span id="m_up_fs" style="color:var(--dark-text-color-secondary,#909399);margin-left:8px"></span></div><div id="m_up_st" style="display:none;margin-top:8px;padding:8px 12px;border-radius:6px;font-size:12px"></div></div><div style="margin-top:12px;display:flex;gap:10px;justify-content:flex-end"><button class="btn" onclick="closeModal('#${mid}')">取消</button><button class="btn" id="m_up_db" style="background:var(--dark-btn-color-active)" disabled>上传</button></div></div></div>`)
  let sf=null;const fi=$('m_up_fi'),dz=$('m_up_dz'),fn=$('m_up_fn'),fsize=$('m_up_fs'),finfo=$('m_up_finfo'),db=$('m_up_db'),st=$('m_up_st')
  dz.onclick=()=>fi.click();fi.onchange=e=>{if(e.target.files&&e.target.files[0]){sf=e.target.files[0];fn.textContent='✓ '+sf.name;fsize.textContent=fsz(sf.size);finfo.style.display='block';db.disabled=false;dz.style.borderColor='#67c23a'}}
  dz.ondragover=e=>{e.preventDefault();dz.style.borderColor='#409eff'};dz.ondragleave=()=>{dz.style.borderColor=sf?'#67c23a':'var(--dark-border-color)'}
  dz.ondrop=e=>{e.preventDefault();dz.style.borderColor='var(--dark-border-color)';if(e.dataTransfer.files&&e.dataTransfer.files[0]){sf=e.dataTransfer.files[0];fn.textContent='✓ '+sf.name;fsize.textContent=fsz(sf.size);finfo.style.display='block';db.disabled=false;dz.style.borderColor='#67c23a'}}
  db.onclick=async()=>{if(!sf)return;db.disabled=true;db.textContent='上传中...';st.style.display='block';st.style.background='#1e1e1e';st.style.color='#909399';st.textContent='正在读取文件...'
    try{const fc=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(sf)});const bd=fc.split(',')[1];if(!bd){st.style.color='#f56c6c';st.textContent='文件读取失败';db.disabled=false;db.textContent='上传';return}
      st.textContent='正在写入到设备...';await runShellWithRoot(`mkdir -p ${D}&&>${C}`,5000);const cs=50000,tl=bd.length;for(let o=0;o<tl;o+=cs){const ch=bd.substring(o,o+cs);st.textContent=`写入中...${Math.min(Math.round((o+cs)/tl*100),100)}%`;await runShellWithRoot(`echo -n '${ch}'|base64 -d>>${C}`,10000)}
      const rc=await runShellWithRoot(`[ -s ${C} ]&&echo "OK $(wc -c<${C})"||echo FAIL`,3000);const cr=(rc.content||'').trim()
      if(cr.startsWith('OK')){st.style.background='rgba(103,194,58,.1)';st.style.color='#67c23a';st.textContent=`上传成功!文件大小:${fsz(sf.size)}`;UI.ok('config.yaml上传成功',3000);await load();setTimeout(()=>closeModal('#'+mid),1500)}else{st.style.color='#f56c6c';st.textContent='写入失败,请重试';db.disabled=false;db.textContent='上传'}}
    catch(err){st.style.color='#f56c6c';st.textContent='上传出错:'+err.message;db.disabled=false;db.textContent='上传'}}
  showModal('#'+mid)
}
async function toggleAS(){
  if(!S.dir){UI.err('请先安装Mihomo',3000);return}
  if(S.as){
    const r1=await runShellWithRoot(`[ -f /sdcard/ufi_tools_boot.sh ]&&grep -v 'mihomo/mm.sh' /sdcard/ufi_tools_boot.sh>/tmp/m_boot.tmp 2>/dev/null&&mv /tmp/m_boot.tmp /sdcard/ufi_tools_boot.sh&&chmod 755 /sdcard/ufi_tools_boot.sh&&echo ok||echo no`,5000)
    if((r1.content||'').trim()=='ok')UI.ok('已关闭开机自启',3000);else UI.err('关闭自启失败',3000)
  }else{
    const bootFile='/sdcard/ufi_tools_boot.sh',bootDir='/sdcard'
    await runShellWithRoot(`mkdir -p ${bootDir} 2>/dev/null;echo $?`,3000)
    await runShellWithRoot(`if [ ! -f ${bootFile} ];then echo '#!/bin/sh'>${bootFile}&&echo '# UFI-TOOLS plugin boot'>>${bootFile}&&chmod 755 ${bootFile}&&echo created;else echo exists;fi`,3000)
    const r3=await runShellWithRoot(`grep -qF '${M} start' ${bootFile} 2>/dev/null&&echo yes||echo no`,3000)
    if((r3.content||'').trim()=='yes'){UI.ok('自启已存在',3000)}
    else{const r4=await runShellWithRoot(`echo '${M} start'>>${bootFile}&&echo ok||echo fail`,3000);if((r4.content||'').trim()=='ok'){const r5=await runShellWithRoot(`grep -qF '${M} start' ${bootFile} 2>/dev/null&&echo yes||echo no`,3000);if((r5.content||'').trim()=='yes')UI.ok('已开启开机自启',3000);else UI.err('自启写入验证失败',3000)}else UI.err('自启写入失败',3000)}
  }
  await load()
}
function switchTab(tab){
  curTab=tab
  const tabs=['overview','data','config','install']
  tabs.forEach(t=>{
    const btn=$('m_tab_'+t),page=$('m_page_'+t)
    if(btn){btn.style.background=t===tab?'rgba(64,158,255,0.25)':'transparent';btn.style.color=t===tab?'#409eff':'var(--dark-text-color,#c0c0c0)';btn.style.borderBottom=t===tab?'2px solid #409eff':'2px solid transparent'}
    if(page)page.style.display=t===tab?'block':'none'
  })
  render();
}
function renderSubProviders(providers,port){
  const box=$('m_sub_box'),list=$('m_sub_list_inline'),portEl=$('m_sub_port')
  if(!box||!list)return
  if(portEl)portEl.value=port||'9090'
  let displayProviders=providers.filter(p=>p.name).slice()
  let h=''
  for(let i=0;i<displayProviders.length;i++){
    const p=displayProviders[i],hasUrl=!!p.url
    h+=`<div class="m-sub-row" style="display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:4px;background:rgba(64,158,255,${hasUrl?0.08:0.03});margin-bottom:4px;border:1px solid ${hasUrl?'rgba(64,158,255,0.2)':'rgba(64,158,255,0.1)'}"><span style="color:#409eff;font-size:11px;flex-shrink:0;width:48px">${p.name}</span><input type="text" data-sub-index="${i}" value="${(p.url||'').replace(/"/g,'&quot;')}" placeholder="输入订阅地址..." style="flex:1;background:var(--dark-bg-color,#1e1e1e);color:#d4d4d4;border:1px solid var(--dark-border-color);border-radius:4px;padding:5px 8px;font-size:11px;font-family:monospace;outline:none" onfocus="this.style.borderColor='#409eff'" onblur="this.style.borderColor='var(--dark-border-color)'"><span class="m-sub-copy" style="font-size:10px;color:#67c23a;flex-shrink:0;cursor:pointer;padding:4px;${hasUrl?'':'visibility:hidden'}" title="复制">📋</span><span class="m-sub-clear" style="font-size:10px;color:#e6a23c;flex-shrink:0;cursor:pointer;padding:4px" title="清空">✕</span><span class="m-sub-del" style="font-size:10px;color:#f56c6c;flex-shrink:0;cursor:pointer;padding:4px" title="删除">🗑</span></div>`
  }
  h+=`<div id="m_sub_add_btn" style="display:flex;align-items:center;justify-content:center;padding:6px;margin-top:4px;cursor:pointer;border-radius:4px;border:1px dashed rgba(64,158,255,0.3);color:#409eff;font-size:12px" onmouseover="this.style.background='rgba(64,158,255,0.1)'" onmouseout="this.style.background='transparent'">+ 添加订阅地址</div>`
  list.innerHTML=h
  const rows=list.querySelectorAll('.m-sub-row')
  rows.forEach((row,idx)=>{
    const copyBtn=row.querySelector('.m-sub-copy'),clearBtn=row.querySelector('.m-sub-clear'),delBtn=row.querySelector('.m-sub-del')
    if(copyBtn)copyBtn.onclick=()=>{const input=row.querySelector('input');if(input)copySubUrl(input.value)}
    if(clearBtn)clearBtn.onclick=()=>{const input=row.querySelector('input');if(input){input.value='';renderSubProviders(getSubProvidersFromUI(),$('m_sub_port').value)}}
    if(delBtn)delBtn.onclick=()=>removeSubProvider(idx)
  })
  const addBtn=$('m_sub_add_btn');if(addBtn)addBtn.onclick=()=>addSubProvider()
  box.style.display='block';$('m_sub_count').textContent=displayProviders.filter(p=>p.url).length
}
function getSubProvidersFromUI(){
  const list=$('m_sub_list_inline');if(!list)return[]
  const rows=list.querySelectorAll('.m-sub-row'),providers=[]
  rows.forEach(row=>{const nameEl=row.querySelector('span:first-child'),input=row.querySelector('input');if(nameEl&&input)providers.push({name:nameEl.textContent.trim(),url:input.value.trim()})})
  return providers
}
function addSubProvider(){
  const providers=getSubProvidersFromUI().filter(p=>p.name&&p.url)
  let maxNum=0;providers.forEach(p=>{const m=p.name.match(/(\d+)/);if(m)maxNum=Math.max(maxNum,+m[1])})
  providers.push({name:'机场'+(maxNum+1),url:''})
  renderSubProviders(providers,$('m_sub_port')?$('m_sub_port').value:'9090')
  setTimeout(()=>{const inputs=document.querySelectorAll('#m_sub_list_inline input');const el=inputs[inputs.length-1];if(el)el.focus()},50)
}
function removeSubProvider(index){
  const providers=getSubProvidersFromUI().filter(p=>p.name)
  if(index>=0&&index<providers.length){providers.splice(index,1);providers.forEach((p,i)=>{p.name='机场'+(i+1)})}
  renderSubProviders(providers,$('m_sub_port')?$('m_sub_port').value:'9090')
}
function copySubUrl(url){
  if(!url)return
  if(navigator.clipboard&&navigator.clipboard.writeText){
    navigator.clipboard.writeText(url).then(()=>UI.ok('订阅地址已复制',2000)).catch(()=>fallbackCopy(url))
  }else fallbackCopy(url)
}
function fallbackCopy(url){
  const ta=document.createElement('textarea');ta.value=url;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();try{document.execCommand('copy');UI.ok('订阅地址已复制',2000)}catch(e){UI.err('复制失败',2000)}document.body.removeChild(ta)
}
function updateConfigWithSubs(){
  const ta=$('m_cfg_e');if(!ta)return
  const providers=getSubProvidersFromUI(),port=$('m_sub_port')?$('m_sub_port').value:'9090'
  ta.value=ConfigParser.setSubProviders(ta.value,providers,port)
  UI.ok('订阅地址已更新到配置',2000)
}
function render(){
  const se=$('m_st');if(se){
    const tc=S.run?'#67c23a':'#909399',tt=S.run?'运行中':'已停止',pt=S.run?` | PID ${S.pid}`:'',vt=S.ver?` | ${S.ver}`:''
    se.innerHTML=`<span style="display:inline-block;padding:2px 10px;border-radius:4px;font-size:13px;font-weight:bold;background:${tc};color:#fff">${tt}</span><span style="color:#909399;font-size:12px;margin-left:8px">${pt}${vt}</span>`
  }
  const de=$('m_de');if(de){
    if(S.run){
      const ac=S.aon?'#67c23a':'#f56c6c',at=S.aon?'在线':'离线'
      const ca=S.api||'192.168.0.1:9090',cu=`http://${ca}/ui/`
      const uiTip=S.ui_e?`<a href="${cu}" target="_blank" style="color:#409eff;text-decoration:underline">${cu}</a>`:`<span style="color:#f56c6c">本地面板未安装，请在 [数据更新] 页中点击一键部署</span>`
      de.innerHTML=`<div style="font-size:12px;line-height:2"><div><span style="color:#909399">路径：</span><span style="font-family:monospace">${D}</span></div><div><span style="color:#909399">版本：</span>${S.ver||'-'}</div><div><span style="color:#909399">API状态：</span><span style="color:${ac}">${at}</span>${S.av?` <span style="color:#909399">(${S.av})</span>`:''}</div><div><span style="color:#909399">控制面板：</span>${uiTip}</div>${S.ps?`<div style="margin-top:4px;color:#606266;font-family:monospace;font-size:11px;word-break:break-all">${S.ps.replace(/</g,'&lt;')}</div>`:''}</div>`
      de.style.display='block';const db=$('m_btn_d');if(db && S.ui_e)db.style.display='inline-block'
    }else{de.style.display='none';const db=$('m_btn_d');if(db)db.style.display='none'}
  }
  const fe=$('m_fl');if(fe){
    let h='<table style="width:100%;font-size:12px;border-collapse:collapse"><tr style="border-bottom:1px solid var(--dark-border-color)"><th style="text-align:left;padding:4px 6px">文件</th><th style="text-align:left;padding:4px 6px">说明</th><th style="padding:4px 6px">状态</th><th style="padding:4px 6px">大小</th></tr>'
    for(const f of S.files){const sc=f.e?'#67c23a':'#f56c6c',st=f.e?'存在':'缺失';h+=`<tr style="border-bottom:1px solid var(--dark-border-color)"><td style="padding:4px 6px;font-family:monospace">${f.n}</td><td style="padding:4px 6px;color:#909399">${f.d}</td><td style="padding:4px 6px;text-align:center;color:${sc}">${st}</td><td style="padding:4px 6px;text-align:right">${f.e?(f.sz/1024).toFixed(1)+' KB':'-'}</td></tr>`}
    h+=`<tr style="border-bottom:1px solid var(--dark-border-color)"><td style="padding:4px 6px;font-family:monospace">mihomo</td><td style="padding:4px 6px;color:#909399">内核二进制</td><td style="padding:4px 6px;text-align:center;color:${S.bin?'#67c23a':'#f56c6c'}">${S.bin?'存在':'缺失'}</td><td style="padding:4px 6px;text-align:right">${S.ver||'-'}</td></tr>`
    h+=`<tr><td style="padding:4px 6px;font-family:monospace">config.yaml</td><td style="padding:4px 6px;color:#909399">Clash Meta配置</td><td style="padding:4px 6px;text-align:center;color:${S.cfg?'#67c23a':'#f56c6c'}">${S.cfg?'存在':'缺失'}</td><td style="padding:4px 6px;text-align:right">-</td></tr></table>`
    fe.innerHTML=h
  }
  const uist=$('m_ui_status');if(uist){uist.innerHTML=S.ui_e?`<span style="color:#67c23a;font-weight:bold">已部署 (MetacubexD)</span>`:`<span style="color:#f56c6c">未安装 (本地面板缺失)</span>`}
  const ve=$('m_ver');if(ve)ve.textContent=S.dv||'未知'
  const ae=$('m_ast');if(ae){ae.textContent=S.as?'已开启':'已关闭';ae.style.color=S.as?'#67c23a':'#909399'}
  const cve=$('m_cver');if(cve)cve.textContent=S.cv||'—'
  const rve=$('m_rv');if(rve)rve.textContent=S.kcv||'—'
  const pne=$('m_proxy_node');if(pne)pne.textContent=currentProxy||'未测速'
  const ive=$('m_iv');if(ive)ive.textContent=S.bin?(S.ver.match(/v[0-9]+\.[0-9]+\.[0-9]+/)?S.ver.match(/v[0-9]+\.[0-9]+\.[0-9]+/)[0]:S.ver):'未安装'
  const bs=$('m_btn_s');if(bs)bs.style.background=S.run?'#909399':'#67c23a'
  const i2=$('m_btn_i2');if(i2){i2.style.background=S.bin?'#909399':'#409eff';i2.style.color='#fff'}
  if(S.cfg&&curTab==='config'){
    const ta=$('m_cfg_e')
    if(ta&&!ta.value){
      runShellWithRoot(`cat ${C}`,10000).then(r=>{if(ta&&r.success){ta.value=r.content||'';renderSubProviders(ConfigParser.getSubProviders(r.content||''),ConfigParser.getControllerPort(r.content||''))}})
    }
  }
}
document.querySelector('.functions-container').insertAdjacentHTML('afterend',`<div id="${P}_BOX" class="mihomo-bm-card" style="width:100%;margin-top:12px;position:relative;overflow:hidden;border-radius:18px;background:radial-gradient(75% 46% at 102% -4%,rgba(139,233,253,.08),rgba(139,233,253,0) 62%),rgba(30,30,46,.55);border:1px solid rgba(255,255,255,.075);box-shadow:0 16px 34px -22px rgba(0,0,0,.96),inset 0 1px 0 rgba(255,255,255,.06)"><div style="position:absolute;top:0;left:18%;right:18%;height:1px;background:linear-gradient(90deg,transparent,rgba(139,233,253,.75),rgba(139,233,253,.2),transparent);pointer-events:none;z-index:1"></div><div class="mihomo-bm-head" style="display:flex;align-items:center;gap:7px;padding:7px 12px 6px;position:relative"><div style="width:3px;height:16px;border-radius:2px;flex-shrink:0;background:linear-gradient(180deg,#8be9fd,rgba(139,233,253,.4));box-shadow:0 0 9px rgba(139,233,253,.85);animation:mihomoBarPulse 2.4s ease-in-out infinite"></div><span style="flex:1;min-width:0;font-size:12.5px;font-weight:800;letter-spacing:.4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;background:linear-gradient(100deg,#8be9fd,#ffffff,#5cdbd3);-webkit-background-clip:text;background-clip:text;color:transparent">🐱 Mihomo</span><button id="m_btn_help" style="width:25px;height:25px;flex-shrink:0;border-radius:8px;border:1px solid rgba(255,255,255,.11);background:rgba(8,10,18,.5);color:#a0a7c0;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;transition:.18s;padding:0;margin:0;font-size:12px">?</button><div class="mihomo-collapse-bm" id="${P}_collapse_btn" data-state="closed" style="width:25px;height:25px;flex-shrink:0;border-radius:8px;border:1px solid rgba(255,255,255,.11);background:rgba(8,10,18,.5);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;position:relative;transition:.18s;overflow:hidden"></div></div><style>@keyframes mihomoBarPulse{0%,100%{opacity:.72;box-shadow:0 0 7px rgba(139,233,253,.5)}50%{opacity:1;box-shadow:0 0 13px rgba(139,233,253,1)}}.mihomo-collapse-bm::after{content:"";width:7px;height:7px;border-right:1.8px solid #a0a7c0;border-bottom:1.8px solid #a0a7c0;transform:translateY(-2px) rotate(45deg);transition:transform .22s}.mihomo-collapse-bm[data-state="open"]::after{transform:translateY(2px) rotate(-135deg);border-color:#8be9fd}.mihomo-collapse-bm:active{transform:scale(.93)}#Mihomo免流版_BOX .collapse_box{padding:0 12px 12px}#Mihomo免流版_BOX .btn{border-radius:8px;padding:5px 12px;font-size:12px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.06);color:#eef0f8;cursor:pointer;transition:.15s}#Mihomo免流版_BOX .btn:active{transform:scale(.96)}#Mihomo免流版_BOX .btn:hover{background:rgba(255,255,255,.1)}</style><div class="collapse" id="${P}_collapse" data-name="close" style="height:0;overflow:hidden"><div class="collapse_box"><div style="display:flex;border-bottom:1px solid var(--dark-border-color);margin-bottom:4px"><div id="m_tab_overview" style="flex:1;text-align:center;padding:10px 4px;font-size:13px;cursor:pointer;background:rgba(64,158,255,0.25);color:#409eff;border-bottom:2px solid #409eff">总览</div><div id="m_tab_data" style="flex:1;text-align:center;padding:10px 4px;font-size:13px;cursor:pointer;background:transparent;color:var(--dark-text-color,#c0c0c0);border-bottom:2px solid transparent">数据更新</div><div id="m_tab_config" style="flex:1;text-align:center;padding:10px 4px;font-size:13px;cursor:pointer;background:transparent;color:var(--dark-text-color,#c0c0c0);border-bottom:2px solid transparent">配置文件</div><div id="m_tab_install" style="flex:1;text-align:center;padding:10px 4px;font-size:13px;cursor:pointer;background:transparent;color:var(--dark-text-color,#c0c0c0);border-bottom:2px solid transparent">安装管理</div></div><div id="m_page_overview" style="display:block"><div style="padding:8px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px"><div id="m_st" style="display:flex;align-items:center;gap:8px"></div><div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn" id="m_btn_d" style="background:#409eff;color:#fff;display:none">打开控制面板</button><button class="btn" id="m_btn_s" style="background:#67c23a;color:#fff">启动</button><button class="btn" id="m_btn_r" style="background:#e6a23c;color:#fff">重启</button><button class="btn" id="m_btn_t" style="background:#f56c6c;color:#fff">停止</button><button class="btn" id="m_btn_ip">重载ipset</button><button class="btn" id="m_btn_cn_proxy" style="background:#9c27b0;color:#fff">国内走代理</button><button class="btn" id="m_btn_refresh_global" style="background:var(--dark-btn-color);color:var(--dark-text-color);padding:4px 14px;font-size:12px">刷新</button></div></div><div id="m_de" style="display:none;padding:8px 12px;border-top:1px solid var(--dark-border-color);margin-top:4px"></div><div style="padding:8px;display:flex;gap:6px;flex-wrap:wrap;border-top:1px solid var(--dark-border-color);margin-top:4px"><button class="btn" id="m_btn_b" style="background:#67c23a;color:#fff">备份配置</button><button class="btn" id="m_btn_as">开机自启: <span id="m_ast">-</span></button></div></div><div id="m_page_data" style="display:none"><div style="padding:8px;margin-bottom:6px;background:linear-gradient(158deg,rgba(139,233,253,.08),rgba(139,233,253,.02) 46%,rgba(10,13,22,.25) 100%),rgba(10,13,22,.45);border-radius:10px;border:1px solid rgba(139,233,253,.18);font-size:12px;"><div style="display:flex;justify-content:space-between;align-items:center;"><span>🌐 <strong>Web 控制面板独立状态：</strong><span id="m_ui_status">排查中...</span></span><button class="btn" id="m_btn_install_ui" style="background:#409eff;color:#fff;font-size:11px;padding:2px 8px;">一键安装/更新控制面板</button></div></div><div style="padding:8px;display:flex;gap:6px;flex-wrap:wrap;border-bottom:1px solid var(--dark-border-color);margin-bottom:4px"><button class="btn" id="m_btn_check_data">检查更新</button><button class="btn" id="m_btn_ud" style="background:#409eff;color:#fff">一键更新</button></div><div style="padding:8px"><div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px"><span style="font-size:13px;font-weight:bold">数据文件</span><span style="font-size:12px;color:var(--dark-text-color-secondary,#909399)">云端最新: <span id="m_cver" style="color:#67c23a;font-weight:bold">—</span> | 本地版本: <span id="m_ver">-</span></span></div><div id="m_fl"></div></div></div><div id="m_page_config" style="display:none"><div style="padding:8px;display:flex;gap:6px;flex-wrap:wrap;border-bottom:1px solid var(--dark-border-color);margin-bottom:4px"><button class="btn" id="m_btn_up" style="background:#e6a23c;color:#fff">上传config.yaml</button><button class="btn" id="m_btn_reload">重新加载</button><button class="btn" id="m_btn_test" style="background:#67c23a;color:#fff">测试配置</button><button class="btn" id="m_btn_save" style="background:#409eff;color:#fff">保存</button></div><div style="padding:8px"><div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px"><div style="font-size:12px;color:var(--dark-text-color-secondary,#909399);font-family:monospace">${C}</div><div style="position:relative"><button class="btn" id="m_btn_sub_toggle" style="background:rgba(64,158,255,0.15);color:#409eff;padding:4px 12px;font-size:11px;border:1px solid rgba(64,158,255,0.3)">📡 订阅地址 (<span id="m_sub_count">0</span>)</button></div></div><div id="m_sub_box" style="display:none;margin-bottom:8px;padding:10px;background:linear-gradient(158deg,rgba(139,233,253,.105),rgba(139,233,253,.032) 46%,rgba(10,13,22,.30) 100%),rgba(10,13,22,.55);border:1px solid rgba(139,233,253,.20);border-radius:10px;box-shadow:0 4px 12px -6px rgba(0,0,0,.5)"><div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px"><span style="font-size:12px;font-weight:bold;color:#409eff">🔍 订阅地址管理</span><span style="font-size:10px;color:var(--dark-text-color-secondary,#909399);cursor:pointer" onclick="document.getElementById('m_sub_box').style.display='none'">✕ 隐藏</span></div><div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;padding:6px 8px;background:rgba(103,194,58,0.05);border:1px solid rgba(103,194,58,0.15);border-radius:4px"><span style="font-size:11px;color:#67c23a;flex-shrink:0">⚙️ 控制端口</span><input type="text" id="m_sub_port" value="9090" style="flex:1;background:var(--dark-bg-color,#1e1e1e);color:#d4d4d4;border:1px solid var(--dark-border-color);border-radius:4px;padding:4px 8px;font-size:11px;font-family:monospace;width:80px;outline:none" onfocus="this.style.borderColor='#67c23a'" onblur="this.style.borderColor='var(--dark-border-color)'" title="external-controller 端口"><span style="font-size:10px;color:var(--dark-text-color-secondary,#909399)">修改后点击保存生效</span></div><div id="m_sub_list_inline"></div><div style="display:flex;gap:8px;margin-top:8px"><button class="btn" id="m_btn_sub_save" style="background:#409eff;color:#fff;padding:4px 14px;font-size:11px">💾 更新到配置</button><button class="btn" id="m_btn_sub_sync" style="background:#67c23a;color:#fff;padding:4px 14px;font-size:11px">🔄 同步到编辑器</button></div></div><div style="margin-bottom:8px;padding:10px;background:linear-gradient(158deg,rgba(139,233,253,.105),rgba(139,233,253,.032) 46%,rgba(10,13,22,.30) 100%),rgba(10,13,22,.55);border:1px solid rgba(139,233,253,.20);border-radius:10px;box-shadow:0 4px 12px -6px rgba(0,0,0,.5)"><div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px"><span style="font-size:12px;font-weight:bold;color:#ce93d8">🎭 伪装域名(Host)批量修改</span><span style="font-size:10px;color:var(--dark-text-color-secondary,#909399)">一键替换所有节点的host</span></div><input type="text" id="m_host_input" placeholder="输入伪装域名，如: gw.alicdn.com:80" style="width:100%;background:var(--dark-bg-color,#1e1e1e);color:#d4d4d4;border:1px solid rgba(156,39,176,0.3);border-radius:4px;padding:6px 10px;font-size:12px;font-family:monospace;box-sizing:border-box;outline:none;margin-bottom:8px" onfocus="this.style.borderColor='#ce93d8'" onblur="this.style.borderColor='rgba(156,39,176,0.3)'"><div style="display:flex;gap:8px"><button class="btn" id="m_btn_host_apply" style="background:#9c27b0;color:#fff;padding:4px 14px;font-size:11px">🔧 批量改Host</button></div></div><textarea id="m_cfg_e" style="width:100%;height:50vh;background:var(--dark-bg-color,#1e1e1e);color:#d4d4d4;border:1px solid var(--dark-border-color);border-radius:6px;padding:12px;font-family:Consolas,Monaco,monospace;font-size:12px;line-height:1.6;resize:vertical;box-sizing:border-box" placeholder="点击编辑config.yaml或上传配置文件..."></textarea><div id="m_cfg_tr" style="display:none;margin-top:8px;padding:8px 12px;border-radius:6px;font-size:12px;line-height:1.5;max-height:120px;overflow-y:auto;white-space:pre-wrap;word-break:break-all"></div></div></div><div id="m_page_install" style="display:none"><div style="padding:12px"><div style="background:linear-gradient(158deg,rgba(139,233,253,.105),rgba(139,233,253,.032) 46%,rgba(10,13,22,.30) 100%),rgba(10,13,22,.55);border:1px solid rgba(139,233,253,.20);border-radius:12px;padding:14px;margin-bottom:14px;box-shadow:0 4px 12px -6px rgba(0,0,0,.5)"><div style="font-size:12px;color:var(--dark-text-color-secondary,#909399);margin-bottom:4px">已安装版本</div><div style="font-size:14px;color:#fff;font-weight:bold;margin-bottom:12px" id="m_iv">未安装</div><div style="font-size:12px;color:var(--dark-text-color-secondary,#909399);margin-bottom:4px">远端最新版本</div><div style="font-size:14px;color:#fff;margin-bottom:12px" id="m_rv">—</div><div style="font-size:12px;color:var(--dark-text-color-secondary,#909399);margin-bottom:4px">安装目录</div><div style="font-size:13px;color:#fff;font-family:monospace">${D}</div><div style="font-size:12px;color:var(--dark-text-color-secondary,#909399);margin-bottom:4px;margin-top:12px">下载节点</div><div style="font-size:13px;color:#67c23a;font-weight:bold" id="m_proxy_node">${currentProxy||"未测速"}</div></div><div style="display:flex;gap:8px;margin-bottom:14px"><button class="btn" id="m_btn_i2" style="background:#409eff;color:#fff">${S.dir?"重新安装":"安装Mihomo"}</button><button class="btn" id="m_btn_check">检查版本</button><button class="btn" id="m_btn_update" style="background:#409eff;color:#fff">更新内核</button></div><div style="display:flex;align-items:center;margin:16px 0"><div style="flex:1;height:1px;background:var(--dark-border-color)"></div><span style="padding:0 12px;color:var(--dark-text-color-secondary,#909399);font-size:12px">卸载</span><div style="flex:1;height:1px;background:var(--dark-border-color)"></div></div><div style="display:flex;gap:8px;margin-bottom:14px"><button class="btn" id="m_btn_rm_bin" style="background:#e6a23c;color:#fff">仅删除内核</button><button class="btn" id="m_btn_rm_all" style="background:#f56c6c;color:#fff">完全卸载</button></div></div></div></div></div></div>`)
const bind=(id,fn)=>{const el=$(id);if(el)el.onclick=fn}
bind('m_tab_overview',()=>switchTab('overview'))
bind('m_tab_data',()=>switchTab('data'))
bind('m_tab_config',()=>switchTab('config'))
bind('m_tab_install',()=>switchTab('install'))
bind('m_btn_refresh_global',async()=>{await load();UI.ok('已刷新',1500)})
bind('m_btn_host_apply',async()=>{
  const v=($('m_host_input').value||'').trim()
  if(!v){UI.err('请输入伪装域名',2000);return}
  UI.info('正在设置伪装域名...',2000)
  const r=await runShellWithRoot(`cat ${C}`,10000)
  if(!r.success){UI.err('读取配置失败',3000);return}
  let lines=(r.content||'').split('\n')
  let out=[],count=0,inOverride=false,overrideIndent='',inProxies=false
  for(let i=0;i<lines.length;i++){
    const line=lines[i]
    // 检测 proxy-providers 的 override 块
    if(/^\s+override:\s*$/.test(line)){
      out.push(line)
      inOverride=true
      overrideIndent=line.match(/^(\s*)/)[1]
      continue
    }
    if(inOverride){
      const indent=line.match(/^(\s*)/)[1]
      if(indent.length<=overrideIndent.length && line.trim()!==''){
        // override块结束前插入 servername
        out.push(overrideIndent+'  servername: '+v)
        inOverride=false
        count++
      } else if(/^\s*servername:\s*/.test(line)){
        out.push(overrideIndent+'  servername: '+v)
        count++
        continue
      } else if(/^\s*host:\s*/.test(line)){
        out.push(overrideIndent+'  servername: '+v)
        count++
        continue
      }
    }
    // 检测 proxies: 列表，替换每个节点的 servername
    if(/^proxies:\s*$/.test(line)){ inProxies=true; out.push(line); continue }
    if(inProxies && /^\S/.test(line)){ inProxies=false }
    if(inProxies && /^\s*servername:\s*/.test(line)){
      out.push(line.replace(/servername:.*/, 'servername: '+v))
      count++
      continue
    }
    out.push(line)
  }
  // 文件结束时还在override块里
  if(inOverride){ out.push(overrideIndent+'  servername: '+v); count++ }
  const c=out.join('\n')
  const ta=$('m_cfg_e');if(ta)ta.value=c
  const w=await runShellWithRoot(`cat > ${C} << 'MCN_EOF'\n${c}\nMCN_EOF`,5000)
  if(w.success){UI.ok(`已在 ${count} 处设置伪装域名: ${v}，请点重启`,4000)}else{UI.err('写入失败',3000)}
})
bind('m_btn_help',()=>{
  const mid='m_help_modal',old=$(mid);if(old)old.remove()
  document.body.insertAdjacentHTML('beforeend',`<div class="mask" id="${mid}" style="display:none;position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.6);z-index:9999;align-items:center;justify-content:center;backdrop-filter:blur(4px)"><div style="background:linear-gradient(135deg,rgba(30,40,60,0.95),rgba(20,25,40,0.95));border:1px solid rgba(64,158,255,0.3);border-radius:16px;padding:24px;max-width:360px;width:88%;box-shadow:0 8px 32px rgba(64,158,255,0.2);max-height:70vh;overflow-y:auto"><div style="font-size:16px;font-weight:bold;margin-bottom:16px;color:#409eff;display:flex;align-items:center;gap:8px"><span style="font-size:20px">📖</span>使用说明</div><div style="font-size:13px;line-height:1.8;color:var(--dark-text-color,#c0c0c0)">
    <p style="margin:0 0 10px"><strong style="color:#67c23a">1. 启动</strong><br>点击"启动"按钮，等待状态变为"运行中"</p>
    <p style="margin:0 0 10px"><strong style="color:#409eff">2. 配置订阅</strong><br>在"配置文件"页上传你的yaml配置，或在订阅地址里填入机场链接</p>
    <p style="margin:0 0 10px"><strong style="color:#e6a23c">3. 选择节点</strong><br>打开控制面板，在代理页面选择国内出口和国外出口节点</p>
    <p style="margin:0 0 10px"><strong style="color:#9c27b0">4. 国内走代理</strong><br>每次重启后点击紫色"国内走代理"按钮，让国内流量也走节点（自动删除iptables直连规则）</p>
    <p style="margin:0 0 10px"><strong style="color:#f56c6c">5. 改Host</strong><br>在配置文件页可以批量修改伪装域名，如 gw.alicdn.com:80</p>
    <p style="margin:0;color:#909399;font-size:11px">💡 免流原理：通过修改Host伪装域名，让运营商以为是免费流量</p>
  </div><div style="margin-top:16px;text-align:center"><button class="btn" onclick="closeModal('#${mid}')" style="background:#409eff;color:#fff;padding:8px 32px;border-radius:8px">知道了</button></div></div></div>`)
  showModal('#'+mid)
})
bind('m_btn_s',()=>ctrl('start'))
bind('m_btn_r',()=>ctrl('restart'))
bind('m_btn_t',()=>ctrl('stop'))
bind('m_btn_ip',()=>ctrl('reload-ipset'))
bind('m_btn_cn_proxy',async()=>{
  UI.createCmd('正在删除国内IP段直连规则...')
  UI.appendCmd('=== 删除MIHOMO_TCP链chnroute规则 ===')
  const del1=await runShellWithRoot('iptables -t nat -D MIHOMO_TCP -m set --match-set chnroute dst -j RETURN 2>&1;echo exit=$?',5000)
  UI.appendCmd(del1.content||'')
  UI.appendCmd('')
  UI.appendCmd('=== 删除MIHOMO_UDP链chnroute规则 ===')
  const del2=await runShellWithRoot('iptables -t mangle -D MIHOMO_UDP -m set --match-set chnroute dst -j RETURN 2>&1;echo exit=$?',5000)
  UI.appendCmd(del2.content||'')
  UI.appendCmd('')
  UI.appendCmd('=== 删除IPv6 chnroute规则 ===')
  const del3=await runShellWithRoot('ip6tables -t mangle -D MIHOMO_UDP -m set --match-set chnroute6 dst -j RETURN 2>&1;echo exit=$?',5000)
  UI.appendCmd(del3.content||'')
  UI.appendCmd('')
  UI.appendCmd('=== 删除后MIHOMO_TCP链规则 ===')
  const after=await runShellWithRoot('iptables -t nat -L MIHOMO_TCP -n --line-numbers 2>/dev/null',5000)
  UI.appendCmd(after.content||'(空)')
  UI.appendCmd('')
  UI.appendCmd('完成！现在访问ip.cn测试IP')
  UI.setCmdStatus('完成','#67c23a')
  UI.ok('已删除国内IP段直连规则',5000)
})
bind('m_btn_d',()=>{const cu=S.api?`http://${S.api}/ui/`:`http://${(typeof UFI_DATA!=='undefined'&&UFI_DATA.lan_ipaddr)?UFI_DATA.lan_ipaddr:'192.168.0.1'}:9090/ui/`;window.open(cu,'_blank')})
bind('m_btn_b',()=>backup())
bind('m_btn_as',()=>toggleAS())
bind('m_btn_install_ui',()=>installUI())
bind('m_btn_check_data',async()=>{
  UI.info('正在检查数据文件版本...',3000)
  const rlv=await runShellWithRoot(`cat ${D}/data_version.txt 2>/dev/null||echo ''`,3000);const localVer=(rlv.content||'').trim()
  let cloudVer='';const pl=Downloader.getProxyList()
  for(let i=0;i<pl.length;i++){const r=await runShellWithRoot(`curl -fsSL --connect-timeout 10 --max-time 20 "${pl[i]}${P1}data_version.txt" 2>/dev/null || echo ''`,15000);const v=(r.content||'').trim();if(v&&v.length>0){cloudVer=v;break}}
  if(!cloudVer){const r=await runShellWithRoot(`curl -fsSL --connect-timeout 10 --max-time 20 "${P1}data_version.txt" 2>/dev/null || echo ''`,15000);const v=(r.content||'').trim();if(v&&v.length>0)cloudVer=v}
  if(!cloudVer){const r=await runShellWithRoot(`curl -fsSL --connect-timeout 10 --max-time 20 "${P2}data_version.txt" 2>/dev/null || echo ''`,15000);const v=(r.content||'').trim();if(v&&v.length>0)cloudVer=v}
  S.cv=cloudVer||'获取失败';render()
  if(!cloudVer){UI.err('云端版本检查失败',3000);return}
  if(cloudVer===localVer){UI.ok('数据文件已是最新 ('+cloudVer+')',3000)}else{UI.info('发现新版本: '+cloudVer+' (本地: '+(localVer||'无')+')，请点击一键更新下载',5000)}
  await load()
})
bind('m_btn_ud',()=>update())
bind('m_btn_up',()=>upload())
bind('m_btn_reload',async()=>{
  const ta=$('m_cfg_e');if(ta){const r=await runShellWithRoot(`cat ${C}`,10000);if(r.success){ta.value=r.content||'';renderSubProviders(ConfigParser.getSubProviders(r.content||''),ConfigParser.getControllerPort(r.content||''));UI.ok('配置已重新加载',2000)}}
})
bind('m_btn_test',async()=>{
  const ta=$('m_cfg_e'),tr=$('m_cfg_tr');if(!ta)return
  if(!ta.value.trim()){tr.style.display='block';tr.style.background='rgba(245,108,108,.1)';tr.style.color='#f56c6c';tr.textContent='错误: 请先加载或上传配置文件';return}
  const providers=getSubProvidersFromUI(),port=$('m_sub_port')?$('m_sub_port').value:'9090'
  const cfgText=ConfigParser.setSubProviders(ta.value,providers,port)
  tr.style.display='block';tr.style.background='#1e1e1e';tr.style.color='#909399';tr.textContent='正在测试...'
  const tmp='/tmp/m_tc_'+Date.now()+'.yaml'
  const rs=await runShellWithRoot(`echo '${toB64(cfgText)}'|base64 -d>${tmp}&&HOME=/data/ufi-tools/mihomo ${B} -t -f ${tmp} 2>&1;echo "EXIT:$?"`,15000)
  const o=(rs.content||'').trim(),em=o.match(/EXIT:(\d+)/),ec=em?+em[1]:-1,to=o.replace(/EXIT:\d+$/,'').trim()
  if(ec===0){tr.style.background='rgba(103,194,58,.1)';tr.style.color='#67c23a';tr.textContent='配置测试通过!'+(to?'\n'+to:'')}else{tr.style.background='rgba(245,108,108,.1)';tr.style.color='#f56c6c';tr.textContent='配置测试失败:\n'+(to||'未知错误')}
  await runShellWithRoot(`rm -f ${tmp}`,3000)
})
bind('m_btn_save',async()=>{
  const ta=$('m_cfg_e');if(!ta)return;UI.info('正在保存...')
  const providers=getSubProvidersFromUI(),port=$('m_sub_port')?$('m_sub_port').value:'9090'
  const cfgText=ConfigParser.setSubProviders(ta.value,providers,port)
  const rs=await runShellWithRoot(`cp ${C} ${C}.bak 2>/dev/null;echo '${toB64(cfgText)}'|base64 -d>${C}&&echo ok`,10000)
  if((rs.content||'').trim()=='ok'){UI.ok('配置已保存(已备份原文件)',3000);await load()}else UI.err('保存失败:'+rs.content,5000)
})
bind('m_btn_sub_toggle',()=>{const box=$('m_sub_box');if(box)box.style.display=box.style.display==='none'?'block':'none'})
bind('m_btn_sub_save',()=>updateConfigWithSubs())
bind('m_btn_sub_sync',()=>{const ta=$('m_cfg_e');if(!ta)return;renderSubProviders(ConfigParser.getSubProviders(ta.value),ConfigParser.getControllerPort(ta.value));UI.ok('已从编辑器同步订阅地址',2000)})
bind('m_btn_check',async()=>{
  if(!S.dir){UI.err('请先安装Mihomo',3000);return}
  UI.info('正在检查云端版本...',3000)
  let cloudVer='';const pl=Downloader.getProxyList()
  for(let i=0;i<pl.length;i++){const r=await runShellWithRoot(`curl -fsSL --connect-timeout 10 --max-time 20 "${pl[i]}${GH_API}" 2>/dev/null | grep '"tag_name"' | head -1`,25000);const v=(r.content||'').trim();if(v){const idx=v.indexOf('"v');if(idx>=0){const end=v.indexOf('"',idx+1);if(end>idx)cloudVer=v.substring(idx+1,end)}}if(cloudVer)break}
  if(!cloudVer){const r=await runShellWithRoot(`curl -fsSL --connect-timeout 10 --max-time 20 "${GH_API}" 2>/dev/null | grep '"tag_name"' | head -1`,25000);const v=(r.content||'').trim();if(v){const idx=v.indexOf('"v');if(idx>=0){const end=v.indexOf('"',idx+1);if(end>idx)cloudVer=v.substring(idx+1,end)}}}
  S.kcv=cloudVer||'获取失败'
  let localVer='';if(S.ver){const m=S.ver.match(/v[0-9]+\.[0-9]+\.[0-9]+/);if(m)localVer=m[0]}
  const hasUpdate=cloudVer&&localVer&&cloudVer!==localVer
  if(hasUpdate){UI.info('发现新版本: '+cloudVer+' (当前: '+localVer+')',5000)}else if(cloudVer&&cloudVer!=='获取失败'){UI.ok('已是最新版本: '+cloudVer,3000)}else{UI.err('版本检查失败，请检查网络',3000)}
  render()
})
bind('m_btn_update',()=>install())
bind('m_btn_rm_bin',(function(){let lastClick=0;return async function(){const now=Date.now();if(now-lastClick<3000){lastClick=0;if(!S.dir){UI.err('未安装',2000);return}UI.info('正在删除内核...');await runShellWithRoot(`rm -f ${B}`,3000);UI.ok('内核已删除',2000);await load()}else{lastClick=now;UI.err('再次点击确认删除内核',3000)}}})())
bind('m_btn_rm_all',()=>uninstall())
bind('m_btn_i2',()=>install())

;(function(){
  const btn=document.getElementById(P+"_collapse_btn");
  const col=document.getElementById(P+"_collapse");
  if(!btn||!col)return;
  let isOpen=false;
  const setOpen=(open)=>{
    isOpen=open;
    col.style.display=open?"block":"none";
    col.style.height=open?"auto":"0";
    col.style.overflow=open?"visible":"hidden";
    btn.setAttribute("data-state",open?"open":"closed");
    try{localStorage.setItem(P+"_collapse_state",open?"1":"0")}catch(e){}
  };
  btn.addEventListener("click",function(e){
    e.stopPropagation();
    e.preventDefault();
    setOpen(!isOpen);
  });
  setOpen(false);
})()
await load()
})()
//</script>
<!-- [KANO_PLUGIN_END] Mihomo -->
