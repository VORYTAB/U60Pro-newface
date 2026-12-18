<!-- [KANO_PLUGIN_START] U60Pro新面孔 -->
<style>
/* U60Pro新面孔 — 高级后台插件（视觉对齐「设备信号流量监控」· 青蓝玻璃系） */
/* 视觉原则：主色 #8be9fd；外层 18px 大卡 + 角部径向高光，内层 12~14px 玻璃卡；
   linear-gradient(158deg) 青蓝渐隐 + 深色底；细描边 + 柔和小投影 + 顶部 1px 内高光；
   标题用发光竖条 + 渐变字；胶囊标签带同色微光；数字等宽/表格数字。 */
#KANO_NF{
  --nf-acc:#8be9fd;--nf-acc2:#5cdbd3;--nf-ink:#071018;
  --nf-text:#eef0f8;--nf-muted:rgba(238,240,248,.68);--nf-faint:rgba(238,240,248,.46);
  --nf-rule:rgba(255,255,255,.075);--nf-border:rgba(139,233,253,.18);--nf-border-hi:rgba(139,233,253,.34);
  --nf-raised:rgba(8,10,18,.45);--nf-inset:rgba(255,255,255,.05);
  --nf-pos:#4ade80;--nf-neg:#f87171;--nf-warn:#fbbf24;
  --nf-card-bg:linear-gradient(158deg,rgba(139,233,253,.105),rgba(139,233,253,.032) 46%,rgba(10,13,22,.30) 100%),rgba(10,13,22,.55);
  --nf-card-bg-soft:linear-gradient(158deg,rgba(139,233,253,.08),rgba(139,233,253,.02) 46%,rgba(10,13,22,.25) 100%),rgba(10,13,22,.45);
  --nf-surface:rgba(10,13,22,.55);--nf-ground:rgba(30,30,46,.55);--nf-control:rgba(255,255,255,.14);
  --nf-btn:rgba(139,233,253,.22);--nf-btn-active:#8be9fd;
  --nf-shadow:0 4px 14px -8px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.05);
  --nf-blur:10px;
  --nf-mono:ui-monospace,SFMono-Regular,Menlo,Consolas,"JetBrains Mono",monospace;
  --dark-title-color:#8be9fd;--dark-text-color:#eef0f8;--dark-card-bg:rgba(10,13,22,.55);--dark-bg-color:#141a26;
  --dark-bgi-color:rgba(8,10,18,.6);--dark-tag-color:rgba(255,255,255,.075);
  --dark-btn-color:rgba(139,233,253,.12);--dark-btn-color-active:rgba(139,233,253,.32);--blur-rate:10px;
  width:100%;margin:12px 0 4px;font-size:13px;line-height:1.5;color:var(--nf-text);
  font-family:-apple-system,'SF Pro Text','Noto Sans SC','PingFang SC',system-ui,sans-serif;
  -webkit-font-smoothing:antialiased;
  background:radial-gradient(75% 46% at 102% -4%,rgba(139,233,253,.08),rgba(139,233,253,0) 62%),rgba(30,30,46,.55);
  border:1px solid rgba(255,255,255,.09);border-radius:18px;
  box-shadow:0 16px 34px -22px rgba(0,0,0,.96),inset 0 1px 0 var(--nf-inset),inset 0 0 0 1px rgba(139,233,253,.05);
  -webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);
  /* 不设 overflow:hidden / 固定高度：旧版把折叠动画套在最外层，
     展开「基本状态」时整块被压成 height:0 而看不见。折叠只由内层 #nf_collapse 负责。
     顶部那道青蓝高光线用绝对定位子元素做不到（会被裁），这里用背景叠加层实现。 */
  overflow:visible;position:relative;
}
/* 外壳顶边那道青蓝渐隐高光线 */
#KANO_NF::before{content:'';position:absolute;top:0;left:18%;right:18%;height:1px;z-index:1;pointer-events:none;
  background:linear-gradient(90deg,transparent,rgba(139,233,253,.75),rgba(139,233,253,.2),transparent)}
/* 折叠容器展开后必须完整撑开，不受视口高度限制（否则窄窗口下内容被裁掉） */
#KANO_NF .collapse[data-name="open"]{height:auto!important;min-height:0;overflow:visible!important}
#KANO_NF .collapse_box{overflow:visible}
#KANO_NF *{box-sizing:border-box}
#KANO_NF .title strong{font-size:13.5px;font-weight:800;letter-spacing:.4px;
  background:linear-gradient(100deg,#8be9fd,#ffffff 55%,#5cdbd3);-webkit-background-clip:text;background-clip:text;color:transparent}
#KANO_NF > .title{padding:12px 14px 8px;margin:0!important;border-left:0;position:relative}
#KANO_NF > .title::before{content:'';position:absolute;left:0;top:12px;width:3px;height:16px;border-radius:2px;
  background:linear-gradient(180deg,#8be9fd,rgba(139,233,253,.4));box-shadow:0 0 9px rgba(139,233,253,.85);
  animation:nfBarPulse 2.4s ease-in-out infinite}
@keyframes nfBarPulse{0%,100%{opacity:.72;box-shadow:0 0 7px rgba(139,233,253,.5)}50%{opacity:1;box-shadow:0 0 13px rgba(139,233,253,1)}}
/* 总状态栏与宿主「基本状态」共享同一张卡片底色变量 */
#KANO_NF .nf-status-card{background:var(--dark-card-bg,#00000024);border-color:var(--dark-tag-color,#4b556380)}
/* 折叠区：与宿主 .collapse / .collapse_box 同构，动画由 collapseGen 的观察器接管 */
/* tab：1px 青色下划线标记选中，线宽等于文字宽；不用填充胶囊 */
#KANO_NF .nf-tabs{display:flex;gap:4px;margin:0 16px 12px;border-bottom:1px solid var(--nf-rule);flex-wrap:wrap}
#KANO_NF .nf-tabs button{position:relative;border:0;background:transparent;color:var(--nf-muted);
  padding:8px 10px 9px;font-size:13px;cursor:pointer;white-space:nowrap;border-radius:0}
#KANO_NF .nf-tabs button::after{content:'';position:absolute;left:10px;right:10px;bottom:-1px;
  height:1px;background:transparent}
#KANO_NF .nf-tabs button.on{color:var(--nf-text);font-weight:600}
#KANO_NF .nf-tabs button.on::after{background:var(--nf-acc)}
#KANO_NF .nf-body{padding:0 16px 14px;overflow:visible}
/* 卡片：比底色更深一档，靠明度分层，无阴影 */
#KANO_NF .nf-card{background:var(--nf-surface);border:1px solid var(--nf-border);border-radius:6px;
  padding:12px 14px;margin-bottom:12px}
#KANO_NF .nf-card h4{display:flex;align-items:center;gap:8px;margin:0 0 10px;font-size:12px;
  font-weight:600;color:var(--nf-muted);text-transform:none;letter-spacing:0}
/* 行与值：表格数字 + 等宽数字 */
#KANO_NF .nf-kv{display:flex;justify-content:space-between;align-items:baseline;gap:12px;
  padding:6px 0;font-size:13px;border-top:1px solid var(--nf-rule)}
#KANO_NF .nf-kv:first-of-type{border-top:0}
#KANO_NF .nf-kv>span:first-child{color:var(--nf-muted);white-space:nowrap}
#KANO_NF .nf-kv>span:last-child{text-align:right;word-break:break-all;font-weight:500}
#KANO_NF .nf-kv b,.nf-num{font-family:var(--nf-mono);font-variant-numeric:tabular-nums;font-weight:500}
#KANO_NF .nf-note{font-size:12px;color:var(--nf-faint);line-height:1.6;margin-top:6px}
/* 安装授权码区（选包后展开）：一眼看出这是"闸门"，不是普通输入框 */
#KANO_NF .nf-gate{margin-top:10px;padding:10px 12px;border:1px solid var(--nf-acc);border-radius:6px;background:var(--nf-raised)}
#KANO_NF .nf-gate-hd{font-size:13px;font-weight:600;color:var(--nf-acc);letter-spacing:1px}
#KANO_NF .nf-gate-dev{font-size:12px;color:var(--nf-faint);margin:4px 0 8px;word-break:break-all}
#KANO_NF .nf-gate-dev b{color:var(--nf-text);font-family:Consolas,Monaco,monospace}
#KANO_NF .nf-gate-inp{width:100%;font-family:Consolas,Monaco,monospace;letter-spacing:2px}
#KANO_NF .nf-gate .nf-btns{margin-top:8px}
#KANO_NF .nf-note.bad{color:var(--nf-neg)}
#KANO_NF .nf-note.ok{color:var(--nf-pos)}
#KANO_NF .nf-note.warn{color:var(--nf-warn)}
#KANO_NF .nf-btns{display:flex;flex-wrap:wrap;gap:8px;margin-top:4px}
#KANO_NF .nf-rings{display:flex;flex-wrap:wrap;gap:10px;margin-top:10px}
#KANO_NF .nf-ring{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--nf-muted)}
#KANO_NF .nf-ring input[type=color]{width:44px;height:28px;padding:0;border:1px solid var(--nf-border);border-radius:6px;background:transparent}
/* 按钮：扁平、1px 描边、无填充、无阴影；主操作=青色描边+青字 */
/* 按钮：半透明天蓝底、8px 圆角、无阴影；主操作=active 深蓝底白字 */
#KANO_NF button{cursor:pointer;background:var(--nf-btn);color:var(--nf-text);
  border:1px solid var(--nf-btn);border-radius:8px;padding:7px 14px;font-size:13px;white-space:nowrap}
#KANO_NF button:active{opacity:.7;background:var(--nf-btn-active)}
#KANO_NF button.pri{background:var(--nf-btn-active);border-color:var(--nf-btn-active);color:#fff;font-weight:600}
#KANO_NF button.danger{border-color:var(--nf-neg);color:var(--nf-neg);background:rgba(229,86,111,.12)}
#KANO_NF button:disabled{opacity:.4;cursor:default}
#KANO_NF .nf-seg{display:inline-flex;gap:4px}
#KANO_NF .nf-seg button{position:relative;border:0;border-radius:0;padding:4px 12px;color:var(--nf-muted)}
#KANO_NF .nf-seg button::after{content:'';position:absolute;left:12px;right:12px;bottom:0;
  height:1px;background:transparent}
#KANO_NF .nf-seg button.on{color:var(--nf-acc);font-weight:600}
#KANO_NF .nf-seg button.on::after{background:var(--nf-acc)}
#KANO_NF .nf-switch{display:inline-flex;align-items:center;gap:8px;border:0;background:transparent;padding:3px 0;color:var(--nf-muted);font-size:12px;cursor:pointer}
#KANO_NF .nf-switch-track{position:relative;display:inline-block;width:42px;height:24px;border-radius:14px;background:#606875;transition:background .16s ease}
#KANO_NF .nf-switch-track i{position:absolute;left:3px;top:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:transform .16s ease}
#KANO_NF .nf-switch.on{color:var(--nf-acc)}
#KANO_NF .nf-switch.on .nf-switch-track{background:#168bd0}
#KANO_NF .nf-switch.on .nf-switch-track i{transform:translateX(18px)}
#KANO_NF .nf-grid{display:flex;flex-wrap:wrap;gap:0 18px}
#KANO_NF .nf-grid .nf-cell{flex:1 1 45%;min-width:120px}
#KANO_NF .nf-grid .nf-cell .nf-kv{padding:5px 0}
#KANO_NF .nf-input{width:100%;padding:7px 10px;font-size:13px;border-radius:4px;
  border:1px solid var(--nf-control);background:var(--nf-raised);color:var(--nf-text);margin-top:4px}
#KANO_NF select.nf-input{appearance:none}
#KANO_NF .nf-field{display:flex;flex-direction:column;gap:4px;margin-bottom:10px}
#KANO_NF .nf-field label{font-size:12px;color:var(--nf-muted)}
#KANO_NF .nf-bar{height:6px;border-radius:0;background:var(--nf-raised);overflow:hidden;margin-top:8px}
#KANO_NF .nf-bar i{display:block;height:6px;background:var(--nf-acc);width:0}
#KANO_NF .nf-msg{font-size:12px;color:var(--nf-muted);margin-top:6px}
#KANO_NF .nf-msg.bad{color:var(--nf-neg)}
#KANO_NF .nf-row{display:flex;align-items:center;justify-content:space-between;gap:10px;
  padding:5px 0;font-size:13px;border-top:1px solid var(--nf-rule)}
#KANO_NF .nf-row:first-of-type{border-top:0}
#KANO_NF .nf-row>span{color:var(--nf-muted)}
#KANO_NF .nf-list{max-height:220px;overflow-y:auto;margin-top:4px}
#KANO_NF .nf-item{display:flex;align-items:center;justify-content:space-between;gap:10px;
  padding:7px 0;font-size:13px;border-top:1px solid var(--nf-rule)}
#KANO_NF .nf-item:first-child{border-top:0}
#KANO_NF .nf-item .t{font-weight:600}
#KANO_NF .nf-item .s{color:var(--nf-muted);font-size:12px}
/* 状态标记：浅底深字（同色系），不用饱和白字胶囊 */
#KANO_NF .nf-chip{display:inline-block;padding:1px 8px;border-radius:4px;font-size:12px;font-weight:600}
#KANO_NF .nf-chip.ok{color:var(--nf-pos);background:rgba(68,162,130,.16)}
#KANO_NF .nf-chip.bad{color:var(--nf-neg);background:rgba(229,86,111,.16)}
#KANO_NF .nf-chip.warn{color:var(--nf-warn);background:rgba(217,164,65,.16)}
#KANO_NF .nf-chip.acc{color:var(--nf-acc);background:rgba(135,206,235,.18)}
#KANO_NF .nf-chip.mut{color:var(--nf-muted);background:var(--nf-raised)}
/* 二级 / 三级菜单：遥望下每个子页共用一套窄条 tab，视觉与一级 tab 同源 */
#KANO_NF .nf-sub{display:flex;flex-wrap:wrap;gap:0 2px;border-bottom:1px solid var(--nf-rule);margin-bottom:10px}
#KANO_NF .nf-sub button{border:0;background:transparent;padding:6px 11px;font-size:13px;
  color:var(--nf-muted);cursor:pointer;border-bottom:2px solid transparent}
#KANO_NF .nf-sub button.on{color:var(--nf-acc);font-weight:600;border-bottom-color:var(--nf-acc)}
#KANO_NF .nf-sub button:disabled{opacity:.5;cursor:default}
#KANO_NF .nf-badge{display:inline-block;min-width:18px;padding:0 5px;border-radius:9px;font-size:11px;
  line-height:16px;text-align:center;color:var(--nf-muted);background:var(--nf-raised);margin-left:4px}
#KANO_NF .nf-pre{max-height:320px;overflow:auto;font-family:Consolas,Monaco,monospace;font-size:11px;
  line-height:1.55;white-space:pre-wrap;word-break:break-all;background:var(--nf-raised);
  border:1px solid var(--nf-rule);border-radius:4px;padding:8px;margin-top:8px;color:var(--nf-text)}
#KANO_NF .nf-item>div{min-width:0;flex:1}
/* 遥望重做：采用猫猫式页面节奏——页头/状态卡/标签页/内容卡，
   操作集中在卡片底部，避免每个二级页重复一整块控制面板。 */
#KANO_NF .nf-yw-page{margin-top:2px}
#KANO_NF .nf-yw-tabs{display:flex;gap:2px;overflow-x:auto;scrollbar-width:none;margin:0 0 12px;padding:0 2px;border-bottom:1px solid var(--nf-rule)}
#KANO_NF .nf-yw-tabs::-webkit-scrollbar{display:none}
#KANO_NF .nf-yw-tabs button{border:0;border-bottom:2px solid transparent;border-radius:0;background:transparent;color:var(--nf-muted);padding:8px 11px;font-size:13px;white-space:nowrap}
#KANO_NF .nf-yw-tabs button.on{color:var(--nf-text);border-bottom-color:var(--nf-acc);font-weight:600}
#KANO_NF .nf-yw-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin:2px 2px 12px}
#KANO_NF .nf-yw-head .title{font-size:16px;font-weight:650;color:var(--nf-text)}
#KANO_NF .nf-yw-head .sub{font-size:12px;color:var(--nf-muted);margin-top:2px}
#KANO_NF .nf-yw-head .nf-chip{margin-top:2px;white-space:nowrap}
#KANO_NF .nf-yw-context{background:var(--nf-surface);border:1px solid var(--nf-border);border-radius:8px;padding:11px 13px;margin-bottom:12px}
#KANO_NF .nf-yw-context-top{display:flex;align-items:center;justify-content:space-between;gap:10px}
#KANO_NF .nf-yw-context-title{font-size:13px;font-weight:650;color:var(--nf-text)}
#KANO_NF .nf-yw-context-meta{font-size:11px;color:var(--nf-muted);margin-top:2px}
#KANO_NF .nf-yw-context-actions{display:flex;flex-wrap:wrap;gap:6px;margin-top:9px}
#KANO_NF .nf-yw-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;margin-top:10px}
#KANO_NF .nf-yw-stat{min-width:0;padding:8px 9px;border:1px solid var(--nf-rule);border-radius:6px;background:var(--nf-raised)}
#KANO_NF .nf-yw-stat .v{font-family:var(--nf-mono);font-size:15px;font-weight:600;color:var(--nf-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#KANO_NF .nf-yw-stat .k{font-size:11px;color:var(--nf-muted);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#KANO_NF .nf-yw-card{background:var(--nf-surface);border:1px solid var(--nf-border);border-radius:8px;padding:13px 14px;margin-bottom:12px}
#KANO_NF .nf-yw-card-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px}
#KANO_NF .nf-yw-card-title{font-size:13px;font-weight:650;color:var(--nf-text)}
#KANO_NF .nf-yw-card-desc{font-size:12px;line-height:1.6;color:var(--nf-muted);margin:-4px 0 10px}
#KANO_NF .nf-yw-row{padding:11px 0;border-top:1px solid var(--nf-rule)}
#KANO_NF .nf-yw-row:first-child{border-top:0;padding-top:0}
#KANO_NF .nf-yw-row:last-child{padding-bottom:0}
#KANO_NF .nf-yw-row-main{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}
#KANO_NF .nf-yw-row-title{min-width:0;flex:1;font-size:13px;font-weight:600;color:var(--nf-text)}
#KANO_NF .nf-yw-row-url{margin-top:3px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:11px var(--nf-mono);color:var(--nf-muted)}
#KANO_NF .nf-yw-row-meta{margin-top:5px;font-size:11px;color:var(--nf-muted);line-height:1.5}
#KANO_NF .nf-yw-row-actions{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:6px;flex:none}
#KANO_NF .nf-yw-row-actions button{padding:5px 9px;font-size:12px}
#KANO_NF .nf-yw-pills{display:flex;gap:6px;overflow-x:auto;padding-bottom:2px;scrollbar-width:none}
#KANO_NF .nf-yw-pills::-webkit-scrollbar{display:none}
#KANO_NF .nf-yw-pills button{border:1px solid var(--nf-border);background:transparent;color:var(--nf-muted);border-radius:6px;padding:6px 9px;font-size:12px;white-space:nowrap}
#KANO_NF .nf-yw-pills button.on{border-color:var(--nf-acc);color:var(--nf-text);background:rgba(135,206,235,.12)}
#KANO_NF .nf-yw-groups{display:flex;flex-direction:column;gap:10px}
#KANO_NF .nf-yw-sec-title{display:flex;align-items:center;justify-content:space-between;margin:4px 0 2px;font-size:12px;font-weight:650;color:var(--nf-muted)}
#KANO_NF .nf-yw-sec-title span{font-size:11px;font-weight:400}
#KANO_NF .nf-yw-group-current{width:100%;margin:8px 0 0 24px;display:flex;align-items:center;justify-content:space-between;gap:8px;border:1px dashed var(--nf-rule);border-radius:7px;background:transparent;padding:7px 10px;text-align:left;color:var(--nf-text);cursor:pointer}
#KANO_NF .nf-yw-group-current:hover{border-color:rgba(135,206,235,.42);background:rgba(135,206,235,.06)}

#KANO_NF .nf-yw-group{padding:12px 13px;background:var(--nf-surface);border:1px solid var(--nf-border);border-radius:8px}
#KANO_NF .nf-yw-group.is-open{border-color:rgba(135,206,235,.42)}
#KANO_NF .nf-yw-group-head{display:flex;align-items:center;gap:8px;min-width:0}
#KANO_NF .nf-yw-group-toggle{display:flex;align-items:center;gap:9px;min-width:0;flex:1;border:0!important;background:transparent!important;padding:0!important;text-align:left;color:var(--nf-text)!important}
#KANO_NF .nf-yw-group-toggle .arrow{width:15px;color:var(--nf-muted);font-size:11px;text-align:center}
#KANO_NF .nf-yw-group-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;font-weight:650}
#KANO_NF .nf-yw-group-type{font-size:11px;color:var(--nf-muted);font-weight:400;white-space:nowrap}
#KANO_NF .nf-yw-group-current{margin:8px 0 0 24px;display:flex;align-items:center;justify-content:space-between;gap:8px;color:var(--nf-text);font-size:12px}
#KANO_NF .nf-yw-group-current .name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#KANO_NF .nf-yw-node-grid{display:grid;grid-template-columns:repeat(1,minmax(0,1fr));gap:7px;margin:10px 0 0 24px}
#KANO_NF .nf-yw-node{display:flex;align-items:center;gap:9px;min-width:0;padding:8px 9px;border:1px solid var(--nf-rule);border-radius:7px;background:transparent;color:var(--nf-text);text-align:left}
#KANO_NF .nf-yw-node.selectable{cursor:pointer}
#KANO_NF .nf-yw-node.selectable:hover{border-color:rgba(135,206,235,.42);background:rgba(135,206,235,.06)}
#KANO_NF .nf-yw-node.current{border-color:rgba(135,206,235,.55);background:rgba(135,206,235,.10)}
#KANO_NF .nf-yw-node-info{min-width:0;flex:1}
#KANO_NF .nf-yw-node-info:not(:disabled){border:0;background:transparent;padding:0;text-align:left;color:var(--nf-text)}
#KANO_NF .nf-yw-node-info:disabled{border:0;background:transparent;padding:0;text-align:left;color:var(--nf-text);opacity:1}
#KANO_NF .nf-yw-node-name{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;font-weight:550}
#KANO_NF .nf-yw-node-meta{display:block;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;color:var(--nf-muted)}
#KANO_NF .nf-yw-node-test{flex:none;border:0!important;background:transparent!important;padding:3px 0!important;color:var(--nf-muted)!important;font:11px var(--nf-mono);font-weight:500}
#KANO_NF .nf-yw-node-test.ok{color:var(--nf-pos)!important}.nf-yw-node-test.warn{color:var(--nf-warn)!important}.nf-yw-node-test.bad{color:var(--nf-neg)!important}
#KANO_NF .nf-yw-group-foot{display:flex;align-items:center;gap:8px;margin:10px 0 0 24px;color:var(--nf-muted);font-size:11px}
#KANO_NF .nf-yw-device{padding:11px 0;border-top:1px solid var(--nf-rule)}
#KANO_NF .nf-yw-device:first-of-type{border-top:0;padding-top:0}
#KANO_NF .nf-yw-device-top{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}
#KANO_NF .nf-yw-device-hosts{margin-top:5px;font-size:11px;color:var(--nf-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
@media (min-width:700px){#KANO_NF .nf-yw-node-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
#KANO_NF .nf-yw-empty{padding:18px 8px;text-align:center;color:var(--nf-muted);font-size:12px;border:1px dashed var(--nf-border);border-radius:6px}
#KANO_NF .nf-yw-editor{padding:12px;border:1px solid rgba(135,206,235,.35);border-radius:7px;background:rgba(135,206,235,.05);margin-top:12px}
#KANO_NF .nf-yw-editor-title{font-size:13px;font-weight:650;color:var(--nf-text);margin-bottom:8px}
#KANO_NF .nf-yw-meter{height:5px;border-radius:3px;background:var(--nf-raised);overflow:hidden;margin-top:7px}
#KANO_NF .nf-yw-meter i{display:block;height:100%;background:var(--nf-acc)}
#KANO_NF .nf-yw-advanced{display:flex;gap:4px;overflow-x:auto;margin:-2px 0 12px;padding-bottom:1px;border-bottom:1px solid var(--nf-rule)}
#KANO_NF .nf-yw-advanced button{border:0;border-bottom:2px solid transparent;border-radius:0;background:transparent;color:var(--nf-muted);padding:6px 9px;font-size:12px;white-space:nowrap}
#KANO_NF .nf-yw-advanced button.on{color:var(--nf-acc);border-bottom-color:var(--nf-acc);font-weight:600}
@media (max-width:520px){#KANO_NF .nf-yw-stats{grid-template-columns:repeat(2,minmax(0,1fr))}#KANO_NF .nf-yw-row-main{display:block}#KANO_NF .nf-yw-row-actions{justify-content:flex-start;margin-top:8px}}
/* ============ 「设备信号流量监控」风格覆盖层 ============ */
/* 卡片：158° 青蓝渐隐玻璃 + 细描边 + 柔投影 */
#KANO_NF .nf-card,#KANO_NF .nf-yw-card,#KANO_NF .nf-yw-context,#KANO_NF .nf-yw-group{
  background:var(--nf-card-bg);border:1px solid var(--nf-border);border-radius:14px;
  box-shadow:var(--nf-shadow);-webkit-backdrop-filter:blur(var(--nf-blur));backdrop-filter:blur(var(--nf-blur))}
#KANO_NF .nf-card.nf-status-card{border-color:var(--nf-border-hi)}
#KANO_NF .nf-card h4,#KANO_NF .nf-yw-card-title,#KANO_NF .nf-yw-context-title,#KANO_NF .nf-yw-editor-title{
  color:var(--nf-acc);font-weight:700;letter-spacing:.3px}
#KANO_NF .nf-card h4::before,#KANO_NF .nf-yw-card-head>span:first-child::before{content:none}
#KANO_NF .nf-yw-card{background:var(--nf-card-bg-soft)}
#KANO_NF .nf-yw-head .title{font-size:15px;font-weight:800;
  background:linear-gradient(100deg,#8be9fd,#ffffff 60%,#5cdbd3);-webkit-background-clip:text;background-clip:text;color:transparent}
#KANO_NF .nf-yw-context,#KANO_NF .nf-yw-group{background:var(--nf-card-bg-soft)}
#KANO_NF .nf-yw-group.is-open{border-color:var(--nf-border-hi);box-shadow:0 6px 18px -12px rgba(0,0,0,.7),inset 0 0 0 1px rgba(139,233,253,.08)}
#KANO_NF .nf-yw-stat{background:var(--nf-card-bg-soft);border-color:var(--nf-border);border-radius:12px;box-shadow:var(--nf-shadow)}
#KANO_NF .nf-yw-stat .v{color:var(--nf-acc)}
#KANO_NF .nf-yw-node,#KANO_NF .nf-yw-group-current{border-radius:12px;border-color:rgba(255,255,255,.13);background:rgba(255,255,255,.05)}
#KANO_NF .nf-yw-node.selectable:hover,#KANO_NF .nf-yw-group-current:hover{border-color:var(--nf-border-hi);background:rgba(139,233,253,.10)}
#KANO_NF .nf-yw-node.current{border-color:var(--nf-border-hi);background:rgba(139,233,253,.13);box-shadow:inset 0 0 0 1px rgba(139,233,253,.12)}
#KANO_NF .nf-yw-pills button{border-radius:20px;border-color:rgba(255,255,255,.16)}
#KANO_NF .nf-yw-pills button.on{border-color:rgba(139,233,253,.45);color:var(--nf-acc);
  background:rgba(139,233,253,.13);box-shadow:0 0 12px -5px rgba(139,233,253,.9)}
#KANO_NF .nf-yw-editor{border-color:var(--nf-border-hi);background:var(--nf-card-bg-soft);border-radius:14px}
#KANO_NF .nf-yw-empty{border-color:rgba(139,233,253,.22);border-radius:12px;background:rgba(139,233,253,.04)}
/* tab：下划线换成 2px 青蓝发光条 */
#KANO_NF .nf-tabs button::after{left:12px;right:12px;bottom:-1px;height:2px;border-radius:2px}
#KANO_NF .nf-tabs button.on{color:var(--nf-acc);font-weight:700}
#KANO_NF .nf-tabs button.on::after{background:linear-gradient(90deg,#8be9fd,rgba(139,233,253,.45));box-shadow:0 0 10px rgba(139,233,253,.8)}
#KANO_NF .nf-sub button.on,#KANO_NF .nf-yw-advanced button.on{color:var(--nf-acc)}
#KANO_NF .nf-sub button.on,#KANO_NF .nf-yw-advanced button.on{border-bottom-color:#8be9fd}
#KANO_NF .nf-seg{gap:6px}
#KANO_NF .nf-seg button{border:1px solid rgba(255,255,255,.13);border-radius:20px;padding:4px 12px;background:rgba(255,255,255,.06)}
#KANO_NF .nf-seg button::after{content:none}
#KANO_NF .nf-seg button.on{color:var(--nf-ink);background:linear-gradient(180deg,#8be9fd,#5cc9e8);border-color:transparent;font-weight:700;
  box-shadow:0 0 12px -4px rgba(139,233,253,.9)}
/* 按钮：玻璃底 + 青蓝描边；主操作为青蓝实心（深色字） */
#KANO_NF button{background:rgba(139,233,253,.10);color:#dff4fb;border:1px solid rgba(139,233,253,.22);
  border-radius:10px;padding:7px 14px;font-size:13px;font-weight:600;
  box-shadow:0 4px 12px -8px rgba(0,0,0,.7),inset 0 1px 0 var(--nf-inset);transition:transform .14s,background .18s,box-shadow .18s}
#KANO_NF button:active{transform:scale(.97);opacity:1;background:rgba(139,233,253,.22)}
#KANO_NF button.pri{background:linear-gradient(180deg,#8be9fd,#5cc9e8);border-color:transparent;color:var(--nf-ink);font-weight:700;
  box-shadow:0 6px 16px -10px rgba(139,233,253,.9),inset 0 1px 0 rgba(255,255,255,.35)}
#KANO_NF button.danger{background:rgba(248,113,113,.12);border-color:rgba(248,113,113,.38);color:#ffb4b4;box-shadow:0 4px 12px -8px rgba(0,0,0,.7)}
#KANO_NF .nf-yw-row-actions button,#KANO_NF .nf-yw-context-actions button,#KANO_NF .nf-yw-pills button{border-radius:20px}
#KANO_NF .nf-yw-node-test{background:transparent!important;border:0!important;box-shadow:none!important}
/* 标签/胶囊 */
#KANO_NF .nf-chip{border-radius:20px;font-size:11px;font-weight:700;letter-spacing:.3px;border:1px solid transparent}
#KANO_NF .nf-chip.ok{color:var(--nf-pos);background:rgba(34,197,94,.12);border-color:rgba(74,222,128,.36);box-shadow:0 0 12px -6px rgba(74,222,128,.9)}
#KANO_NF .nf-chip.bad{color:var(--nf-neg);background:rgba(248,113,113,.12);border-color:rgba(248,113,113,.36);box-shadow:0 0 12px -6px rgba(248,113,113,.9)}
#KANO_NF .nf-chip.warn{color:var(--nf-warn);background:rgba(251,191,36,.12);border-color:rgba(251,191,36,.36);box-shadow:0 0 12px -6px rgba(251,191,36,.9)}
#KANO_NF .nf-chip.acc{color:var(--nf-acc);background:rgba(139,233,253,.11);border-color:rgba(139,233,253,.3);box-shadow:0 0 12px -5px rgba(139,233,253,.9)}
#KANO_NF .nf-chip.mut{color:var(--nf-muted);background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.16);box-shadow:none}
#KANO_NF .nf-badge{border-radius:20px;background:rgba(255,255,255,.09);border:1px solid rgba(255,255,255,.14);color:var(--nf-muted)}
/* 输入与授权闸门 */
#KANO_NF .nf-input,#KANO_NF input[type=text],#KANO_NF input[type=password],#KANO_NF input[type=number],#KANO_NF select,#KANO_NF textarea{
  border-radius:10px;background:rgba(8,10,18,.5);border:1px solid rgba(255,255,255,.13);color:var(--nf-text);
  box-shadow:inset 0 1px 3px rgba(0,0,0,.35)}
#KANO_NF .nf-input:focus,#KANO_NF select:focus,#KANO_NF textarea:focus{outline:none;border-color:var(--nf-border-hi);box-shadow:0 0 0 2px rgba(139,233,253,.14)}
#KANO_NF .nf-gate{border:1px solid rgba(139,233,253,.42);border-radius:14px;background:var(--nf-card-bg);
  box-shadow:0 8px 20px -14px rgba(0,0,0,.8),inset 0 0 0 1px rgba(139,233,253,.06)}
#KANO_NF .nf-gate-hd{color:var(--nf-acc);font-weight:800;letter-spacing:.6px}
#KANO_NF .nf-gate-inp{text-align:center}
#KANO_NF .nf-ring input[type=color],#KANO_NF input[type=color]{border:1px solid rgba(255,255,255,.16);border-radius:10px;background:rgba(8,10,18,.5)}
/* 开关：与参考插件 NSM_sw 同形（轨道 38×22，开启绿） */
#KANO_NF .nf-switch-track{width:38px;height:22px;border-radius:11px;background:rgba(255,255,255,.18)}
#KANO_NF .nf-switch-track i{left:2px;top:2px;width:18px;height:18px;box-shadow:0 1px 3px rgba(0,0,0,.35)}
#KANO_NF .nf-switch.on .nf-switch-track{background:#22c55e}
#KANO_NF .nf-switch.on .nf-switch-track i{transform:translateX(16px)}
/* 进度条：青蓝渐变 + 微光 */
#KANO_NF .nf-bar{height:8px;border-radius:6px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14)}
#KANO_NF .nf-bar i{height:100%;border-radius:5px;background:linear-gradient(180deg,#8be9fd 0%,#8be9fd 60%,#5cc9e8 100%);
  box-shadow:0 0 10px rgba(139,233,253,.55)}
#KANO_NF .nf-yw-meter{background:rgba(255,255,255,.08)}
#KANO_NF .nf-yw-meter i{background:linear-gradient(90deg,#8be9fd,#5cdbd3);box-shadow:0 0 8px rgba(139,233,253,.6)}
/* 文字层 */
#KANO_NF .nf-kv>span:first-child,#KANO_NF .nf-row>span,#KANO_NF .nf-item .s,#KANO_NF .nf-msg,#KANO_NF .nf-yw-row-meta,#KANO_NF .nf-yw-group-type{color:var(--nf-muted)}
#KANO_NF .nf-note{color:var(--nf-faint);font-size:11.5px;line-height:1.65}
#KANO_NF .nf-note.bad{color:#ffabab}#KANO_NF .nf-note.ok{color:#86efac}#KANO_NF .nf-note.warn{color:#fcd34d}
#KANO_NF .nf-pre{background:rgba(8,10,18,.55);border-color:rgba(255,255,255,.1);border-radius:12px;color:#cfe6ef}
#KANO_NF .nf-list::-webkit-scrollbar,#KANO_NF .nf-pre::-webkit-scrollbar{width:6px;height:6px}
#KANO_NF .nf-list::-webkit-scrollbar-thumb,#KANO_NF .nf-pre::-webkit-scrollbar-thumb{background:rgba(139,233,253,.28);border-radius:4px}
#KANO_NF .nf-yw-tabs::-webkit-scrollbar,#KANO_NF .nf-yw-pills::-webkit-scrollbar,#KANO_NF .nf-yw-advanced::-webkit-scrollbar{display:none}
/* 内嵌插件（广告拦截·四源防护）跟随同一色系：双 ID 选择器压过它自己的变量声明，
   不改插件源码，只把它的调色板变量重新指到青蓝玻璃系 */
#KANO_NF #nf_plug_host{padding:0 16px 10px}
#KANO_NF #UFIADB_root{--ua-acc:#8be9fd;--ua-acc2:#5cc9e8;--ua-txt:#eef0f8;
  --ua-sub:rgba(238,240,248,.68);--ua-line:rgba(139,233,253,.18);
  --ua-glass:linear-gradient(158deg,rgba(139,233,253,.08),rgba(139,233,253,.02) 46%,rgba(10,13,22,.25) 100%),rgba(10,13,22,.45);
  --ua-grad:linear-gradient(135deg,rgba(139,233,253,.22),rgba(92,201,232,.10));
  border-radius:14px!important;font-family:inherit}
/* 广告拦截弹窗打开时会被搬到 document.body（避开 #KANO_NF 的 backdrop-filter 包含块陷阱），
   此时上面那条 #KANO_NF #UFIADB_root 已命中不到它，故这里用 body 级选择器再映射一次同款调色板。
   选择器写成 body #ua_overlay，特异性(0,1,1)高于插件自带 #ua_overlay(0,1,0)，稳定压过默认青绿色。 */
body #ua_overlay{--ua-acc:#8be9fd;--ua-acc2:#5cc9e8;--ua-txt:#eef0f8;
  --ua-sub:rgba(238,240,248,.68);--ua-line:rgba(139,233,253,.18);
  --ua-glass:linear-gradient(158deg,rgba(139,233,253,.08),rgba(139,233,253,.02) 46%,rgba(10,13,22,.25) 100%),rgba(10,13,22,.45);
  --ua-grad:linear-gradient(135deg,rgba(139,233,253,.22),rgba(92,201,232,.10));
  font-family:inherit}
body #ua_overlay .ua-modal{border-color:rgba(139,233,253,.28);
  background:linear-gradient(180deg,rgba(19,24,38,.98),rgba(10,13,22,.97));
  box-shadow:0 14px 50px rgba(0,0,0,.65),0 0 0 1px rgba(255,255,255,.04),0 0 34px rgba(139,233,253,.14)}
body #ua_overlay .ua-mhead{background:linear-gradient(180deg,rgba(19,24,38,.98),rgba(16,20,32,.96))}
body #ua_overlay .ua-mtitle{background:linear-gradient(90deg,#ffffff,#cdeefb);-webkit-background-clip:text;background-clip:text}
body #ua_overlay .ua-kv,body #ua_overlay .ua-src{border-color:rgba(139,233,253,.14)}
body #ua_overlay .ua-btns button.pri{border-color:rgba(139,233,253,.55);color:#b6f2ff;
  background:linear-gradient(135deg,rgba(139,233,253,.20),rgba(92,201,232,.07));box-shadow:0 2px 10px rgba(139,233,253,.18)}
body #ua_overlay .ua-src-btns button{border-color:rgba(139,233,253,.42);color:#b6f2ff;background:rgba(139,233,253,.07)}
body #ua_overlay .ua-src-name,body #ua_overlay .ua-kv b{color:#dff4fd}
body #ua_overlay .ua-src-type{border-color:rgba(139,233,253,.3);background:rgba(139,233,253,.10);color:#b6f2ff}
body #ua_overlay .ua-prog i{background:linear-gradient(90deg,#8be9fd,#5cc9e8);box-shadow:0 0 8px rgba(139,233,253,.5)}
</style>
<script>
(() => {
    'use strict'
    // ============ 【DOM 就绪启动外壳 2026-12-07】 ============
    // 背景：custom_head 里的脚本块由 main.js 注入文档头部后“立即”执行，此时 body
    //   还没解析，#TTYD / .status-container / .container 三个锚点全都取不到。原代码是
    //   一条直线同步跑完的，一旦首个锚点为空就 return，后面 4000 行逻辑（含轮询自愈）
    //   全部不执行，表现为「后台完全没有本面板」且控制台无报错。
    // 历史上前端去重前残留过多份同名块，靠后面执行得晚的副本“偶然”掩盖了这个缺陷；
    //   去重成唯一一份后立刻暴露。
    // 做法：把原有 IIFE 内容整体包进 __nfBoot()，外面只加一个启动调度器，等锚点出现
    //   再调用一次。原有逻辑一行未删、未改语义 —— 只是延后执行时机。
    const __nfBoot = () => {

    // ============ 单例守卫 ============
    const INSTALL_KEY = '__u60NewFacePanel'
    try {
        const prev = window[INSTALL_KEY]
        if (prev && typeof prev.dispose === 'function') { try { prev.dispose() } catch (e) {} }
    } catch (e) {}

    const PLUGIN_NAME = 'U60Pro新面孔'
    const VERSION = '0.3.9.8'        // 项目统一发布号（与安装包 version.json 同号段）；设备屏幕版本单独从 VERSION 文件读取
    const D = '/data/plugins/u60pro-devui'
    const UPLINK_CONF = '/data/local/tmp/openui-uplink/config'
    // mihomo 安装目录探测：猫猫免流版装在 /data/ufi-tools/mihomo，遥望版装在 /data/plugins/mihomo。
    // 两版 mm.sh 命令面一致（start/stop/restart/reload-ipset），所以面板所有 mihomo 命令都带上
    // 这段探测：谁装了就控制谁，节点/订阅/配置/日志/内核更新等功能对两个版本一视同仁。
    const MMDET = `MM=/data/ufi-tools/mihomo; [ -f "$MM/mm.sh" ] || MM=/data/plugins/mihomo; [ -f "$MM/mm.sh" ] || MM=/data/plugins/mihomo`
    const MIHOMO = '$MM/mm.sh'

    // ============ auth: reuse page-injected fetch / runShellWithRoot (no self-signing) ============
    // 函数声明（不是 const 箭头）：会被提升到 IIFE 顶部，插件若在面板初始化
    // 早期就调用 runShellWithRoot，也不会撞上 `apiBase` 的 TDZ
    // （v0.3.6 实测：文件管理首次自动加载偶发 "Cannot access 'apiBase' before initialization"）。
    function apiBase() {
        return (typeof KANO_baseURL !== 'undefined' && KANO_baseURL) ? KANO_baseURL : '/api'
    }
    const LOG = (...a) => console.log('[' + PLUGIN_NAME + ']', ...a)
    const AUTH_MSG = 'UFI-TOOLS 未登录或登录已过期，请在后台重新登录后刷新页面'
    // ============ shell 通道：只做透传，签名交给页面包装后的 window.fetch ============
    // 页面 requests.js 提供的是 const runShellWithRoot（模块作用域），并未挂到 window，
    // 插件拿不到。这里只做「透传 + 超时放宽」，鉴权头来自 common_headers（登录后页面注入），
    // kano-t/kano-sign/X-Device-Token 由页面包装的 window.fetch 自动补，不自己签。
    /* 多版本高级后台兼容：凭据可能来自
       ① common_headers.authorization（0.3.x 老后台，登录后由页面注入）
       ② localStorage.kano_device_token（1.0.x 新后台，鉴权走 X-Device-Token，
          此时 authorization 恒为 null，旧判断会误报「未登录」）
       ③ 页面既没注入也拿不到 token 时，仍尝试直接请求（后端没开鉴权可通行） */
    const nfLs = k => { try { return (window.localStorage && localStorage.getItem(k)) || null } catch (e) { return null } }
    const nfAuthHeaders = () => {
        const h = {}
        const ch = (typeof common_headers !== 'undefined' && common_headers) ? common_headers : null
        if (ch) { for (const k in ch) { if (ch[k] != null && ch[k] !== '') h[k] = ch[k] } }
        /* 1.0.x 新后台实测：/api/run_shell 只认 Authorization，光带 X-Device-Token 会返回
           401 missing Authorization header；而 common_headers.authorization 在部分版本为空。
           此时用 localStorage 里的口令 hash（kano_sms_token）兜底作 Authorization —— 已验证 200 OK。 */
        if (!h['authorization'] && !h['Authorization']) {
            const st = nfLs('kano_sms_token') || nfLs('kano_auth') || nfLs('kano_token')
            if (st) h['authorization'] = st
        }
        const tok = nfLs('kano_device_token')
        if (tok) h['X-Device-Token'] = tok
        return h
    }
    const nfHasCred = hh => !!(hh && (hh['authorization'] || hh['Authorization'] || hh['X-Device-Token']))
    const _nfShell = async (cmd, timeoutMs = 30000) => {
        try {
            const base = apiBase()
            const headers = nfAuthHeaders()
            if (!nfHasCred(headers)) return { success: false, error: 'unauthorized', content: AUTH_MSG }
            headers['Content-Type'] = 'application/json'
            const _timeoutMs = Number(timeoutMs) || 30000
            const res = await window.fetch(`${base}/run_shell`, {
                method: 'POST', headers,
                body: JSON.stringify({ cmd: String(cmd), timeout: _timeoutMs })
            })
            // 401 语义化：auth 来自 common_headers 实时值，401=登录口令与后端不一致
            if (res.status === 401) return { success: false, error: 'unauthorized', content: AUTH_MSG }
            if (!res.ok) return { success: false, content: `HTTP ${res.status}` }
            const t = await res.text()
            try { const d = JSON.parse(t); return { success: !!d.success, content: d.content || '' } }
            catch (e) { return { success: false, content: 'error: ' + String(t).slice(0, 100) } }
        } catch (e) { return { success: false, content: String(e && e.message || e) } }
    }
    _nfShell.__nfPassthrough = true
    if (!(typeof window.runShellWithRoot === 'function' && window.runShellWithRoot.__nfPassthrough)) {
        window.runShellWithRoot = _nfShell
    }

    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
    const b64e = s => btoa(unescape(encodeURIComponent(s)))
    const b64d = s => { try { return decodeURIComponent(escape(atob(String(s).trim()))) } catch (e) { return String(s) } }
    // 兼容解析 latest.json：服务器可能因上传/缓存问题存成 base64，自动检测并解码
    const netupParseJson = (raw) => {
        const t = String(raw || '').trim()
        if (!t) return null
        // 先直接试明文 JSON（兼容历史）
        try {
            const j = JSON.parse(t)
            if (j && j.version) return j
        } catch (e) {}
        // 尝试从第一个 '{' 切片（兼容带 BOM/注释/前缀）
        const bi = t.indexOf('{')
        if (bi >= 0) {
            try {
                const j = JSON.parse(t.slice(bi))
                if (j && j.version) return j
            } catch (e) {}
        }
        // 尝试 base64 解码（服务器可能存成 base64 文本）
        try {
            const d = b64d(t)
            if (d && /\{/.test(d)) {
                const j = JSON.parse(d.slice(d.indexOf('{')))
                if (j && j.version) return j
            }
        } catch (e) {}
        return null
    }
    const toast = (m, c) => { try { if (typeof createToast === 'function') createToast(m, c || ''); else console.log('[' + PLUGIN_NAME + ']', m) } catch (e) { console.log('[' + PLUGIN_NAME + ']', m) } }

    const sh = async (cmd, t) => {
        const to = t || 20000
        const res = await Promise.race([
            _nfShell(cmd, to),
            new Promise(resolve => setTimeout(() => resolve({ success: false, content: '(前端超时)' }), to))
        ])
        if (res && res.error === 'unauthorized') throw new Error(AUTH_MSG)
        // 401 语义化：本面板 shell 通道 auth 来自 common_headers 实时值；401 = 登录口令
        // 与后端 login_token_sha256 不一致（页面没登录/口令改过），直接告诉用户怎么办，
        // 不再裸吐 HTTP 401。绝不在面板侧伪造/硬编码 auth。
        if (!res || !res.success) throw new Error(((res && res.content) || '执行失败').trim())
        return String(res.content || '')
    }
    const kv = t => {
        const o = {}
        String(t || '').split('\n').forEach(l => {
            l = l.replace(/\r$/, '')
            const i = l.indexOf('=')
            if (i > 0) o[l.slice(0, i)] = l.slice(i + 1)
        })
        return o
    }

    // 挂载点：插到 TTYD 之前。结构严格对齐其它插件
    //   div.kano_function_main（外层常驻，永不被 collapse 压成 0）
    //     └ div.title（标题 + 折叠开关按钮）
    //     └ div.collapse#nf_collapse[data-name]（只有这一层参与折叠动画）
    //         └ div.collapse_box
    // 旧版把 .collapse 提到了最外层，导致 #KANO_NF 自身 height:0/overflow:hidden，
    // 展开「基本状态」时被一起推走且内容不可见 —— 这里是那个 bug 的修复点。
    // 【DOM 时序修复 2026-12-07】
    // custom_head 的脚本块由 main.js 注入文档头部后立即执行，此时 body 尚未解析，
    // 三个锚点都 querySelector 不到。旧逻辑 `if (!anchor) return` 只试一次就永久放弃，
    // 表现为「后台页面完全没有本面板」且不报错。
    // 历史上前端去重前残留多份同名块，后面的副本执行得晚，偶然掩盖了这个缺陷；
    // 去重成一份后立刻暴露。这里改为等待 DOM 就绪后再挂载。
    // 注意：注释里不能出现 script 开始标签的字面写法，否则会提前闭合本脚本块。
    const nfFindAnchor = () => document.querySelector('#TTYD')
                || document.querySelector('.status-container')
                || document.querySelector('.container')
    const nfMountPanel = () => {
        const anchor = nfFindAnchor()
        if (!anchor) return false
        if (document.getElementById('KANO_NF')) return true
        anchor.insertAdjacentHTML('beforebegin', `
<div id="KANO_NF" class="kano_function_main" style="width:100%;margin-top:10px;">
  <div class="title" style="margin:6px 0;display:flex;align-items:center;gap:8px;">
    <strong>U60Pro新面孔</strong>
    <div style="display:inline-block;" id="nf_collapse_btn"></div>
  </div>
  <div class="collapse" id="nf_collapse" data-name="close">
    <div class="collapse_box">
      <div class="nf-tabs" id="nf_tabs"></div>
      <div class="nf-body" id="nf_body"></div>
    </div>
  </div>
</div>`)
        return true
    }
    // 立即试一次；DOM 未就绪则等 DOMContentLoaded，再不行就轮询补救
    if (!nfMountPanel()) {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', function () {
                if (nfMountPanel()) return
                var nfTries = 0
                var nfTimer = setInterval(function () {
                    if (nfMountPanel() || ++nfTries > 40) clearInterval(nfTimer)
                }, 500)
            }, { once: true })
        } else {
            var nfTries2 = 0
            var nfTimer2 = setInterval(function () {
                if (nfMountPanel() || ++nfTries2 > 40) clearInterval(nfTimer2)
            }, 500)
        }
    }
    // 这里若仍是没挂上，说明锚点还没出现 —— 现在 __nfBoot 会被启动器反复重试，
    // 所以直接 return 是安全的（不再是一次性放弃）。
    if (!document.getElementById('KANO_NF')) return


    const $ = s => document.querySelector(s)
    // box/tabsBox 必须是 let：#nf_body 一旦被外部逻辑摘走（见 hideDonate 里的真机事故
    // 注释），就需要重新挂回并重绑引用，否则后续 render 全部作用在孤儿节点上。
    let box = $('#nf_body')
    let tabsBox = $('#nf_tabs')
    // 自愈：确认 #nf_body / #nf_tabs 仍在文档里，被摘走就重建并接回 collapse_box。
    function ensureShell() {
        try {
            const host = document.querySelector('#nf_collapse .collapse_box')
            if (!host) return false
            if (!box || !box.isConnected) {
                const oldTabs = tabsBox
                box = document.createElement('div')
                box.className = 'nf-body'
                box.id = 'nf_body'
                if (oldTabs && oldTabs.isConnected && oldTabs.nextSibling) host.insertBefore(box, oldTabs.nextSibling)
                else host.appendChild(box)
                LOG('自愈：#nf_body 已重新挂载')
            }
            if (!tabsBox || !tabsBox.isConnected) {
                tabsBox = document.createElement('div')
                tabsBox.className = 'nf-tabs'
                tabsBox.id = 'nf_tabs'
                host.insertBefore(tabsBox, host.firstChild)
                LOG('自愈：#nf_tabs 已重新挂载')
            }
            return true
        } catch (e) { return false }
    }
    let S = {}, tab = 'dev', isOpen = false
    let job = null, timer = 0, sigTimer = 0, upBusy = false, mmBusy = false, atBusy = false
    // 卸载范围：lite=只删新面孔本体（保留广告拦截/中继/凭据），
    //          full=彻底（含中继引擎、拦截数据、注入插件、测速插件），
    //          full-auth=彻底并清除本机授权凭据（重装需新授权码）
    let uninstScope = 'full'
    // ── 本地上传更新：选包 → 弹密码框 → 校验通过才上传安装 ──
    let pkgPanelOpen = false     // 密码输入区是否展开
    let pkgPendingFile = null    // 已选中的文件（密码通过后才真正上传）
    let pkgDevAuthorized = false // 本机是否已授权（一机一码，装过一次就永久有效）
    /* 本机授权状态探测：只读 /data/u60pro-nfauth/device.auth 并比对 IMEI 签名，
     * 与 install.sh 里 nf_device_authorized 的判定完全一致。
     * 命中就说明这台设备已经用掉过一枚授权码，后续更新不必再输入。
     * 【v0.3.8.27 修复】qc-imei 随插件目录一起被卸载删除后，必须还能取到设备标识，
     * 否则「卸载 → 重装」会退化成必须输入授权码、而旧码又已被核销 ⇒ 死锁。
     * 现在三级回退：包内 payload → 插件目录 → device.imei 缓存（卸载不删）。 */
    const DEVICE_AUTH_CHK = `A=/data/u60pro-nfauth/device.auth; ` +
      `[ -f "$A" ] || { echo DEVICE-AUTH=NO; exit 0; }; ` +
      `S=$(sed -n 's/^sig=//p' "$A" 2>/dev/null | head -1); ` +
      `C=$(sed -n 's/^code=//p' "$A" 2>/dev/null | head -1); ` +
      `[ -n "$S" ] && [ -n "$C" ] || { echo DEVICE-AUTH=NO; exit 0; }; ` +
      `I=""; for B in /tmp/nf-stage/plugin/tools/qc-imei ` +
      `/data/plugins/u60pro-devui/tools/qc-imei ` +
      `/data/ufi-tools/qualcomm-imei-one/qc-imei; do ` +
      `[ -x "$B" ] || continue; ` +
      `I=$("$B" read 2>/dev/null | grep -E '^[0-9]{14,16}$' | head -1); [ -n "$I" ] && break; done; ` +
      `[ -n "$I" ] || { I=$(head -1 /data/u60pro-nfauth/device.imei 2>/dev/null | tr -d ' \r\n\t'); ` +
      `case "$I" in ''|*[!0-9a-f]*) I="" ;; esac; }; ` +
      `[ -n "$I" ] || { echo DEVICE-AUTH=NO; exit 0; }; ` +
      `H=$(printf '%s' "u60pro-newface-devbind-v1|$I" | sha256sum | cut -d' ' -f1); ` +
      `[ "$H" = "$S" ] || { echo DEVICE-AUTH=NO; exit 0; }; ` +
      `grep -qF "$C" /data/u60pro-nfauth/used.sha256 2>/dev/null || { echo DEVICE-AUTH=NO; exit 0; }; ` +
      `echo DEVICE-AUTH=OK`
    /* ── 共享安装主体：上传 → 解密(如为.nfenc) → 校验 → nohup install.sh → 轮询日志 ──
     * 本地上传更新 / 在线更新 共用这一份，避免两套逻辑分叉。
     * 授权码只由 install.sh 判（码池 + 一码一次；已授权设备 AUTHGATE=DEVICE-OK 免码）。
     * srcLabel 只用于把 toast 文案区分成「本地上传更新」/「在线更新」。 */
    async function installPkgFile(f, typed, srcLabel) {
        const tag = srcLabel || '本地上传更新'
        await sh('rm -rf /tmp/nf-up /tmp/nf-stage').catch(() => {})
        job = { kind: 'pkg', msg: '正在上传…', t: Date.now() }
        await render()
        try {
            const b64 = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.onerror = () => rej(new Error('文件读取失败')); r.readAsDataURL(f) })
            if (!b64) throw new Error('文件内容为空')
            const CHUNK = 50000
            for (let o = 0; o < b64.length; o += CHUNK) {
                const part = b64.slice(o, o + CHUNK)
                await sh(`mkdir -p /tmp/nf-up; printf '%s' '${part}' | base64 -d >> /tmp/nf-up/pkg.tar.gz || exit 1; echo OK`, 60000)
                job.msg = '正在上传 ' + Math.min(100, Math.round(o * 100 / b64.length)) + '%'
                if (o % (CHUNK * 4) === 0) await render()
            }
            job.msg = '正在校验…'
            await render()
            // 校验脚本：兼顾 .tar.gz 与 .nfenc（NFENC1 头 + AES-256-CBC 解密）
            const AUXC = String(typed || '').replace(/[^0-9A-Fa-f]/g, '').toUpperCase()
            const VF = `S=$(stat -c %s /tmp/nf-up/pkg.tar.gz 2>/dev/null || echo 0); [ "$S" -gt 100000 ] || { rm -rf /tmp/nf-up; echo rc=1; exit 1; }; ` +
                `NFH=$(head -c 6 /tmp/nf-up/pkg.tar.gz 2>/dev/null); case "$NFH" in NFENC1) ` +
                `rm -f /tmp/.nf-pkgpass; ` +
                `PKAPI="http://47.94.247.214:23116/nf/auth/pkgkey"; ` +
                `IM=$(cat /data/u60pro-nfauth/device.imei 2>/dev/null); ` +
                `[ -n "$IM" ] || IM=$(/data/plugins/u60pro-devui/tools/qc-imei read 2>/dev/null); ` +
                `if [ -n "${AUXC}" ] && [ -n "$IM" ]; then ` +
                `NB=$(date +%s)$$; ` +
                `RB=$(curl -sk -m 12 -H "Content-Type: application/json" --data-binary "{\"code\":\"${AUXC}\",\"imei\":\"$IM\",\"nonce\":\"$NB\"}" "$PKAPI" 2>/dev/null); ` +
                `PP=$(printf %s "$RB" | sed -n "s/.*pkgpass.:.\\([^\"]*\\)\".*/\\1/p"); ` +
                `[ -n "$PP" ] && printf %s "$PP" > /tmp/.nf-pkgpass; ` +
                `fi; ` +
                `PWS=$(cat /tmp/.nf-pkgpass 2>/dev/null); DEC=0; ` +
                `for K in "$PWS"; do [ -n "$K" ] || continue; ` +
                `tail -c +8 /tmp/nf-up/pkg.tar.gz | openssl enc -d -aes-256-cbc -pbkdf2 -iter 10000 -md sha256 -pass "pass:$K" > /tmp/nf-up/plain.tgz 2>/dev/null; ` +
                `gzip -t /tmp/nf-up/plain.tgz 2>/dev/null && { DEC=1; break; }; done; ` +
                `[ "$DEC" = 1 ] || { rm -rf /tmp/nf-up; echo rc=6; exit 6; }; mv -f /tmp/nf-up/plain.tgz /tmp/nf-up/pkg.tar.gz ;; esac; ` +
                `gzip -t /tmp/nf-up/pkg.tar.gz || { rm -rf /tmp/nf-up; echo rc=2; exit 2; }; ` +
                `rm -rf /tmp/nf-stage; mkdir -p /tmp/nf-stage; tar -xzf /tmp/nf-up/pkg.tar.gz -C /tmp/nf-stage || { rm -rf /tmp/nf-up /tmp/nf-stage; echo rc=3; exit 3; }; ` +
                `TOP=$(ls /tmp/nf-stage | head -1); [ -d "/tmp/nf-stage/$TOP" ] && { mv /tmp/nf-stage/$TOP/* /tmp/nf-stage/ 2>/dev/null; rmdir /tmp/nf-stage/$TOP 2>/dev/null; }; ` +
                `[ -f /tmp/nf-stage/install.sh ] && [ -f /tmp/nf-stage/plugin/u60pro-devui ] || { rm -rf /tmp/nf-up /tmp/nf-stage; echo rc=4; exit 4; }; ` +
                `if [ -f /tmp/nf-stage/SHA256SUMS ]; then cd /tmp/nf-stage; BAD=0; while read -r H F; do [ -n "$H" ] || continue; ` +
                `FF=$(echo "$F" | sed 's/^\*//; s|^\./||'); [ -f "$FF" ] || continue; ` +
                `A=$(sha256sum "$FF" 2>/dev/null | cut -d' ' -f1); [ "$A" = "$H" ] || { BAD=1; break; }; done < SHA256SUMS; cd /; ` +
                `[ "$BAD" = 0 ] || { rm -rf /tmp/nf-up /tmp/nf-stage; echo rc=5; exit 5; }; fi; echo CHECK-OK`
            try {
                await sh(VF, 120000)
            } catch (ve) {
                const cm = String(ve && ve.message || '').match(/rc=(\d+)/) || []
                const code = cm ? +cm[1] : 0
                const why = { 1: '包过小', 2: 'gzip 校验失败（包损坏）', 3: 'tar 解包失败', 4: '缺 install.sh / plugin/u60pro-devui', 5: 'SHA256SUMS 校验失败（内容被改动）', 6: '加密包无法解开（本机安装器口令不可用或包损坏）' }[code] || (ve && ve.message) || '未知原因'
                throw new Error('校验失败：' + why)
            }
            job.msg = '校验通过，正在安装…'
            await render()
            // install.sh 中途会重启 ufi-tools 两次，同步等待必被 HTTP 断连打断，
            // 所以后台 nohup 跑、日志落盘，面板按 2 秒轮询读进度与最终结论。
            const authSafe = String(typed || '').replace(/['"\\`$;|&<>()*?!#~]/g, '')
            const RUNDIR = '/tmp/nf-run'
            const authArg = authSafe ? ` --auth='${authSafe}'` : ''
            /* 【2026-11-16 修复 · 本机已授权却仍被要求输码】
             *
             * 现场故障：面板明确显示「本机已授权」，用户按提示留空，安装却报
             *   「安装包没有收到授权码；本次未产生任何文件改动」。
             *
             * 原因：install.sh 的授权闸门要求「只有显式 --allow-bound 才认可
             * 本机绑定凭据」，其初衷是堵住「留空/随便填也能装」的漏洞；而面板
             * 三处调用（本地选包 / 本地选包旧路径 / 在线更新）从来不传这个参数。
             * 于是界面说免码、安装器说必输，两边互相打脸。
             *
             * 修法：不放宽 install.sh 的安全策略（它仍然拒绝空码直装），而是让
             * 面板在「本机凭据确实有效」时显式传 --allow-bound —— 这正是该参数
             * 存在的意义。pkgDevAuthorized 由 DEVICE_AUTH_CHK 探测得到，判据是
             * IMEI 签名匹配 且 核销码已在 used.sha256 账本里，与 install.sh 的
             * nf_device_authorized 等价，不是「无条件放行」。
             *
             * 另外：用户真的填了码时也带上 --allow-bound，二者不冲突 —— 安装器
             * 仍会先验码池与一码一次，只是不会再因为本机已绑定而误拒。 */
            let authArg2 = authArg
            try {
                const devOk = await sh(DEVICE_AUTH_CHK, 15000)
                const ok = /DEVICE-AUTH=OK/.test(String(devOk || ''))
                pkgDevAuthorized = ok
                if (ok) authArg2 = authArg + ' --allow-bound'
            } catch (e0) {}
            await sh(`rm -rf ${RUNDIR}; mkdir -p ${RUNDIR}; : > ${RUNDIR}/install.log; ` +
                     `cd /tmp/nf-stage && nohup sh install.sh --update${authArg2} ` +
                     `> ${RUNDIR}/install.log 2>&1 </dev/null & echo STARTED`, 30000)
            job.msg = '安装已启动，正在等待设备完成…'
            await render()
            let log = ''
            const t0 = Date.now()
            for (;;) {
                await new Promise(r => setTimeout(r, 2000))
                try {
                    // 同时读持久结果文件：install.sh 会把 INSTALL-OK/FATAL/AUTHGATE
                    // 额外写到 /data/plugins/u60pro-devui/.nf-install-result（不在 /tmp，
                    // 不怕 service.sh restart 清 /tmp）。日志与结果文件任一命中即结束。
                    const nfR = String(await sh(`cat /data/plugins/u60pro-devui/.nf-install-result 2>/dev/null`, 15000) || '').trim()
                    log = String(await sh(`cat ${RUNDIR}/install.log 2>/dev/null | tail -c 4000`, 15000) || '')
                    if (nfR) log += '\n' + nfR
                } catch (e1) {
                    if (Date.now() - t0 > 300000) break
                    job.msg = '服务正在重启，等待恢复…'
                    continue
                }
                // AUTHGATE 合法值：OK / DEVICE-OK / FAIL / NEED / USED / POOL-BROKEN。
                // OK 与 DEVICE-OK 都是通过（DEVICE-OK = 本机已授权免码）。
                if (/INSTALL-OK|FATAL:/.test(log)) break
                if (/AUTHGATE=(?!OK\b|DEVICE-OK\b)/.test(log)) break
                if (/AUTH-(FAIL|NEED|USED|POOL-BROKEN)/.test(log)) break
                const sec = Math.round((Date.now() - t0) / 1000)
                job.msg = `安装中…已等待 ${sec} 秒（服务会重启一次，属正常）`
                const mEl = $('#nf_jmsg'); if (mEl) mEl.textContent = job.msg
                if (Date.now() - t0 > 300000) break
            }
            const gateTxt = String(log || '')
            const GATE_PASS = ['OK', 'DEVICE-OK']
            const mGate = /AUTHGATE=([A-Z-]+)/.exec(gateTxt)
            const mOld = /AUTH-(OK|FAIL|NEED|USED|POOL-BROKEN)/.exec(gateTxt)
            const gateVerdict = mGate ? mGate[1] : (mOld ? mOld[1] : '')
            if (gateVerdict && GATE_PASS.indexOf(gateVerdict) < 0) {
                job = null
                const whyGate = {
                    'FAIL': '安装授权码无效（不在本批发行码池内，或输入不完整）',
                    'USED': '该授权码已被使用过（一码一次），请换一枚未使用的',
                    'NEED': '安装包没有收到授权码，请重新输入后再上传',
                    'POOL-BROKEN': '安装包内的授权码池读不出来（包被改动或不完整），请重新下载正式包'
                }
                toast((whyGate[gateVerdict] || ('安装被授权码阻止（' + gateVerdict + '）')) + '，未产生任何文件改动', 'red')
                await sh(`rm -rf ${RUNDIR} /tmp/nf-up /tmp/nf-stage`).catch(() => {})
                await render(); return
            }
            job = null
            await sh(`rm -rf ${RUNDIR} /tmp/nf-up /tmp/nf-stage`).catch(() => {})
            if (/INSTALL-OK/.test(gateTxt)) {
                toast(tag + '完成，屏幕程序已重启', 'green')
            } else if (/FATAL:/.test(gateTxt)) {
                const mf = /FATAL:\s*(.+)/.exec(gateTxt)
                toast('安装失败：' + (mf ? mf[1] : '未知原因'), 'red')
            } else if (/WARN:/.test(gateTxt)) {
                toast(tag + '已完成，但屏幕程序未起来', 'orange')
            } else {
                toast('安装已提交，设备正在后台完成，请稍后刷新页面确认版本', 'orange')
            }
        } catch (e) {
            await sh('rm -rf /tmp/nf-run /tmp/nf-up /tmp/nf-stage').catch(() => {})
            job = null
            toast(tag + '失败：' + (e && e.message || e), 'red')
        }
        await render(); return refresh()
    }
    let pkgPendingName = ''
    let pkgPendingSize = ''
    let pkgInput = ''
    // ── 在线更新（自建静态源）：检测 → 一键下载 → 校验 → 安装 ──
    // 设备端通过 sh() 用 curl 拉取自建站点 latest.json 与安装包，
    // 下载到 /tmp/nf-net-up 后走与 pkg:go 相同校验+install.sh 流程。
    // ── 直连分发站：旧 CDN 已被其服务商拦截(未备案页)，改用当前服务器直连 IP + 高端口。
    // ── v0.3.9.3 只保留唯一服务器 47.94.247.214 ──
    // 旧宝塔与旧源站地址均已在源码树内清零：多源兜底看着稳，实际会在主源正常时
    // 也把请求摊到已下线的地址上，表现为「偶发卡在 0%」和「下载到旧包」。
    // 现在只有这一个源。
    const NETUP_DIRECT = 'http://47.94.247.214:23115'   // 唯一分发站
    const NETUP_BASE_DEF = 'http://47.94.247.214:23115'
    // ── v0.3.8.3 多源：支持主源 + 多个镜像，逗号分隔，主源失败自动切下一个 ──
    // 用户可在「更新源」框里覆盖，存 localStorage nf_netup_bases
    let netupBases = (() => {
        try {
            const v = localStorage.getItem('nf_netup_bases')
            const arr = String(v || '').split(/[,;\n]/).map(s => s.trim()).filter(s => /^https?:\/\//.test(s)).map(s => s.replace(/\/+$/, ''))
            if (arr.length) return arr
        } catch (e) {}
        return [NETUP_DIRECT, NETUP_BASE_DEF]
    })()
    // 兼容旧单源键 nf_netup_base：若用户此前配过单源，合并进多源列表（去重）
    try {
        const oldV = localStorage.getItem('nf_netup_base')
        if (oldV && /^https?:\/\//.test(oldV)) {
            const oldB = oldV.replace(/\/+$/, '')
            if (netupBases.indexOf(oldB) < 0) netupBases.unshift(oldB)
        }
    } catch (e) {}
    const NETUP_BASE = () => netupBases[0]      // 当前活动源（默认第一个，失败时回退）
    const NETUP_JSON = () => NETUP_BASE() + '/latest.json'
    // 依次探测各源的可达性：返回第一个能拿到 latest.json 的源（带短超时，主源慢则切镜像）
    async function netupPick() {
        const tried = []
        for (const b of netupBases) {
            tried.push(b)
            try {
                const raw = String(await sh(`curl -s -m 12 '${b}/latest.json?t='$(date +%s) | head -c 6000`, 16000) || '')
                const jj = netupParseJson(raw)
                if (jj && jj.version) return b
            } catch (e) {}
        }
        return netupBases[0]   // 都不可达则回退主源（下载时再报错）
    }
    let netupBusy = false        // 在线更新进行中（检测/下载/安装）
    let netupInfo = null         // latest.json 解析结果 {version,file,size,sha256,date,notes}
    let netupAuth = ''           // 在线更新授权码（本机已授权则免码）
    let netupAuthorized = false  // 本机已授权（一机一码，装过一次免码）
    // 多次点一级/二级 tab 时，旧的异步 shell 请求可能晚于新请求返回；序号令旧请求
    // 只能丢弃结果，不能把新页重新渲染回上一页（之前表现为「点了节点仍停在总览」）。
    let refreshSeq = 0
    let refreshRetry = 0   // v0.3.3：服务重启窗口内的连接重试计数
    let rpProfiles = [], wifiInfo = null, atResult = null, atNote = ''
    let panelOn = (() => { try { const v = localStorage.getItem('nf_panel'); return v === null ? true : v === '1' } catch (e) { return true } })()
    let panelIcons = (() => { try { const v = localStorage.getItem('nf_icons'); return v === null ? true : v === '1' } catch (e) { return true } })()

    // ============ 壁纸 / 彩环调色 / 字体颜色（「壁纸」页）============
    // 三项都靠「设备端脚本改文件 + 重启屏幕程序」落地，不需要重编二进制：
    //   壁纸 → 覆盖 wallpapers/<槽位>.png；二进制按固定名读图，槽位是硬编码的
    //          4 个（deepsea/dusk/forest/mist），主屏看 wallpaper=、锁屏看 lockwall=。
    //   彩环 → tools/ring-colors.sh 往 ui/style.css 写 NF-RING-COLOR 块
    //   字色 → tools/font-color.sh 往 ui/style.css 写 NF-FONT-COLOR 块
    const WPDIR = D + '/wallpapers'
    const WP_SLOTS = [['deepsea', '深海'], ['dusk', '暮色'], ['forest', '森林'], ['mist', '晨雾']]
    let wpInfo = null, wpBusy = false
    let fontColor = '#ffffff', fontBusy = false
    // 锁屏封面三环配色（电量 / 信号 / 流量）。默认值必须与 install.sh 里
    // ui_enhance 补的兜底三色、以及 style.css 注释一致。
    const RING_FALLBACK = ['#1fd1d6', '#f0b84a', '#c66bff']
    let ringColors = RING_FALLBACK.slice(), ringBusy = false

    const TABS = [
        ['dev', '本机'], ['uplink', 'Wi-Fi 中继'],
        ['adblock', '广告拦截'],
        ['mihomo', 'Mihomo'],
        ['wall', '壁纸'], ['panel', '面板']
    ]

    // 参考插件整块并入后，面板只做「宿主」：把插件的根节点搬进页签容器，
    // 不改插件源码、不改插件内部 DOM。节点是移走的，不是克隆的，插件的定时器、
    // 事件、内部状态都保持原样。
    const PLUG_HOSTS = {
        adblock: { sel: '#UFIADB_root', name: '广告拦截 · 四源防护' },
        // 【Mihomo 并入】Mihomo 原本是一张独立的第三方卡片，挂在「通用功能」区
        // （.functions-container）下面。这里把它的根节点整块搬进本面板的 Mihomo 页签，
        // 页面上就只剩一份，不再占着外面那一块。
        //
        // 选择器为什么是 #Mihomo免流版_BOX：该 id 由插件内的 ${P}_BOX 拼出，
        // 而 P 保持原值 'Mihomo免流版'（不能改，见 mihomo.js 顶部注释：
        // 设备上「u60投屏」等插件靠这个 id 找锚点）。卡片标题已单独改成「Mihomo」。
        //
        // 两个选择器都给：先按 id 找；找不到再按插件根 class 兜底
        // （万一将来插件把 P 改了，class="mihomo-bm-card" 仍在）。
        mihomo: { sel: '#Mihomo免流版_BOX', alt: '.mihomo-bm-card', name: 'Mihomo' }
    }
    const hostTries = {}
    let hostHolder = null
    function ensureHolder() {
        if (hostHolder && hostHolder.isConnected) return hostHolder
        const parent = box.parentElement
        hostHolder = document.createElement('div')
        hostHolder.id = 'nf_plug_host'
        hostHolder.style.cssText = 'display:none;padding:0 0 8px'
        parent.appendChild(hostHolder)
        return hostHolder
    }
    // 每个插件一个独立页容器：全部搬进 holder，但同一时刻只显示当前页签那一个。
    // 之前只搬「当前页签」的插件，其余插件仍留在页面底部（等于没做成页签）。
    function plugPage(key) {
        const holder = ensureHolder()
        let page = null
        holder.querySelectorAll('.nf-plug-page').forEach(p => { if (p.dataset.plug === key) page = p })
        if (!page) {
            page = document.createElement('div')
            page.className = 'nf-plug-page'
            page.dataset.plug = key
            page.style.display = 'none'
            holder.appendChild(page)
        }
        return page
    }
    // 插件自带的折叠卡可能是关着的，而它内部状态只在自己按钮的 click 里同步
    // （直接改 DOM data-name 不会触发 loadList/轮询）。所以优先点它自己的开关。
    function relaxPlug(el) {
        try {
            el.querySelectorAll('.collapse').forEach(c => {
                const h = String(c.style.height || '').trim()
                const closed = (h === '0' || h === '0px')
                if (closed) {
                    const id = c.id || ''
                    const cands = id ? [
                        '#' + id + '_btn',
                        '#' + id.replace(/^collapse_/, '') + '_collapse_btn',
                        '#' + id.replace(/_collapse$/, '') + '_collapse_btn'
                    ] : []
                    let btn = null
                    for (const sel of cands) { try { btn = el.querySelector(sel) } catch (e) {} if (btn) break }
                    if (btn) {
                        const inp = btn.querySelector ? btn.querySelector('input[type="checkbox"]') : null
                        try { (inp || btn).click() } catch (e) {}
                    }
                }
                if (c.dataset.name !== 'open') c.setAttribute('data-name', 'open')
                const h2 = String(c.style.height || '').trim()
                if (!h2 || h2 === '0' || h2 === '0px') c.style.height = 'auto'
                c.style.overflow = 'visible'
            })
            el.querySelectorAll('[data-panel-toggle]').forEach(t => { t.style.display = 'none' })
        } catch (e) {}
    }
    function hostPlugin(key) {
        const cfg = PLUG_HOSTS[key]
        if (!cfg) return true
        const page = plugPage(key)
        // 先按主选择器找；找不到时用 alt 兜底（插件可能改了根 id，但 class 一般稳定）。
        // 找到后若还不在我们的页容器里，就整块搬进来（移动而非克隆，插件状态不丢）。
        let el = null
        try { el = document.querySelector(cfg.sel) || page.querySelector(cfg.sel) } catch (e) {}
        if (!el && cfg.alt) {
            try { el = document.querySelector(cfg.alt) || page.querySelector(cfg.alt) } catch (e) {}
        }
        if (!el) return false
        if (el.parentElement !== page) {
            el.style.marginTop = '0'
            el.style.width = '100%'
            page.appendChild(el)
        }
        relaxPlug(el)
        // 插件自己的初始化可能早于宿主（折叠状态为关闭时不会拉数据）。
        // 搬家后补一次它自己的「刷新」，只点一次，避免 15s 巡检重复请求。
        if (!el.__nfNudged) {
            el.__nfNudged = 1
            // 两次：插件脚本自己的初始化有 200ms 轮询，首次点击可能落早；
            // 3s 后再补一次，保证首屏不是「空目录」。
            ;[900, 3000].forEach(ms => setTimeout(() => {
                try {
                    const b = Array.from(el.querySelectorAll('button'))
                        .find(x => /^\s*(🔄\s*)?刷新/.test(String(x.textContent || '')))
                    if (b) { el.__nfNudgeClicks = (el.__nfNudgeClicks || 0) + 1; b.click() }
                } catch (e) {}
            }, ms))
        }
        return true
    }
    function hostAll() {
        // 「是否已挂载」的判断必须与 hostPlugin 的查找口径一致（含 alt 兜底），
        // 否则插件改了根 id 时会永远判成未挂载，15s 巡检反复重试、页签一直转圈。
        const mounted = (cfg) => {
            if (!hostHolder) return false
            try { if (hostHolder.querySelector(cfg.sel)) return true } catch (e) {}
            if (cfg.alt) { try { if (hostHolder.querySelector(cfg.alt)) return true } catch (e) {} }
            return false
        }
        Object.keys(PLUG_HOSTS).forEach(k => {
            try {
                const was = mounted(PLUG_HOSTS[k])
                if (hostPlugin(k)) {
                    hostTries[k] = 0
                    if (!was && k === tab) { try { render() } catch (e) {} }
                }
            } catch (e) {}
        })
    }

    // ============ 命令集（与屏幕程序 / OpenUI 中继 / 信号监控对齐） ============
    const LOAD_DEV = `D=${D}
echo "ver=$(cat $D/VERSION 2>/dev/null)"
echo "ed=$(cat $D/EDITION 2>/dev/null)"
p=$(cat /tmp/u60pro-devui.pid 2>/dev/null)
[ -n "$p" ] && [ "$(cat /proc/$p/comm 2>/dev/null)" = u60pro-devui ] && echo run=1
[ -f $D/vendor-ui ] && echo vend=1
[ -f $D/noboot ] && echo noboot=1
true`

    const SWITCH_VENDOR = `D=${D}
touch $D/vendor-ui 2>/dev/null
grep -q vendor-ui $D/guard.sh 2>/dev/null || touch /tmp/u60pro-devui-pause 2>/dev/null
for p in /proc/[0-9]*; do read -r c 2>/dev/null < $p/comm && [ "$c" = u60pro-devui ] && kill -9 $(basename $p) 2>/dev/null; done
/etc/init.d/zte_topsw_devui enable 2>/dev/null
/etc/init.d/zte_topsw_devui start 2>/dev/null
sleep 2; pidof zte_topsw_devui >/dev/null && echo ok`

    const SWITCH_OURS = `D=${D}
rm -f $D/vendor-ui /tmp/u60pro-devui-pause 2>/dev/null
(nohup sh $D/start.sh legacy >/tmp/u60pro-boot.log 2>&1 </dev/null &)
i=0; while [ $i -lt 10 ]; do sleep 1; i=$((i+1)); for p in /proc/[0-9]*; do read -r c 2>/dev/null < $p/comm && [ "$c" = u60pro-devui ] && { echo ok; exit 0; }; done; done`

    // UNINSTALL_SH 改为函数：脚本体里引用了 RP（中继引擎路径），而 RP 的 const
    // 声明在本函数之后。模板字面量是立即求值的，早期写成 const 会撞 TDZ
    // （浏览器实测：Cannot access 'RP' before initialization）。改成调用时求值即可。
    const uninstallScript = () => `SC=${uninstScope}; #!/bin/sh
#!/bin/sh
# U60Pro新面孔 卸载（面板注入，BusyBox ash 兼容）
# SC = lite（仅新面孔） | full（彻底） | full-auth（彻底 + 清本机授权凭据）
W=/tmp/u60-nf-uninst
D=${D}
RP=${RP}
TOT=9
N=0
st() { printf 'st=%s\\nmsg=%s\\npct=%s\\n' "$1" "$2" "$N" > $W/state.n && mv $W/state.n $W/state; }
step() { N=$(($N+1)); st run "$1"; }
say() { echo "[$(date '+%H:%M:%S')] $1" >> $W/log 2>/dev/null; }
rm -rf $W; mkdir -p $W
st run "正在准备"

# 按 cmdline 关键字杀进程（本机 BusyBox 的 pkill -f 是空操作，实测过）
kpat() {
    for kd in /proc/[0-9]*; do
        [ -r $kd/cmdline ] || continue
        kc=$(tr '\\0' ' ' < $kd/cmdline 2>/dev/null)
        case "$kc" in
            *"$1"*) kill -9 $(basename $kd) 2>/dev/null; say "kill $1" ;;
        esac
    done
}
# 按 comm 精确杀（屏幕程序 / datad）
kcomm() {
    for kd in /proc/[0-9]*; do
        [ -r $kd/comm ] || continue
        rc=$(head -n1 $kd/comm 2>/dev/null)
        if [ "$rc" = "$1" ]; then kill -9 $(basename $kd) 2>/dev/null; say "kill $1"; fi
    done
}

# 1. 先断自启，避免边删边被拉起
step "正在停止自启与看门狗"
[ -x /etc/init.d/u60pro-devui ] && /etc/init.d/u60pro-devui disable 2>/dev/null
[ -x /etc/init.d/u60pro-devui ] && /etc/init.d/u60pro-devui stop 2>/dev/null
[ -x /etc/init.d/u60-datad ] && /etc/init.d/u60-datad disable 2>/dev/null
rm -f /etc/rc.d/S*u60pro-devui /etc/rc.d/K*u60pro-devui /etc/rc.d/S*u60-datad /etc/rc.d/K*u60-datad 2>/dev/null
touch $D/noboot 2>/dev/null
touch $D/vendor-ui 2>/dev/null
if [ -f /etc/rc.local ]; then
    sed -i '/u60pro_devui/d' /etc/rc.local 2>/dev/null
    sed -i '/u60pro-boot.log/d' /etc/rc.local 2>/dev/null
    sed -i '/u60pro_ota/d' /etc/rc.local 2>/dev/null
    sed -i '/ota-block/d' /etc/rc.local 2>/dev/null
    # 【v0.3.8.5】原来只删 devui / ota 三类钩子，漏了两条：
    #   ① 随装的 cpu-scheduler（CPU 温控/调度）在 rc.local 里有两处自启，
    #      服务目录删了钩子还在，每次开机都去拉一个不存在的脚本，日志天天报错；
    #   ② 屏幕更新桥 screen-update.sh 也可能被写进 rc.local。
    # 一并按关键字剔除，卸载后 rc.local 必须一条不剩。
    sed -i '/u60-cpu-scheduler-autostart/d' /etc/rc.local 2>/dev/null
    sed -i '/u60_cpu_scheduler/d' /etc/rc.local 2>/dev/null
    sed -i '/cpu-scheduler/d' /etc/rc.local 2>/dev/null
    sed -i '/screen-update/d' /etc/rc.local 2>/dev/null
    sed -i '/u60pro-nfupd/d' /etc/rc.local 2>/dev/null
    say "rc.local: devui / ota / 温控 / 更新桥 钩子已删"
fi

# 2. 停屏幕程序
step "正在停止屏幕程序"
kpat "${D}/start.sh"
kpat "${D}/guard.sh"
# 屏幕端「一键更新」桥：它 start 时会把自己拷到 /tmp/u60pro-nfupd.sh 再跑，
# 只杀 ${D}/screen-update.sh 杀不到。以前漏这一步 → 卸载后桥还在 tail 日志、
# 还在监听点击、还在往 sys.html 烙状态，于是「卸载了又自己装回来 / 版本残留」。
kpat "/tmp/u60pro-nfupd.sh"
kpat "${D}/screen-update.sh"
# 广告桥同一类问题：adblock-bridge.sh 启动时自拷到 /tmp/u60pro-adbridge.sh 再跑，
# 按 /data/adblock 路径去杀一律杀不到，卸载后它还在跑（真机实测）。
kpat "/tmp/u60pro-adbridge.sh"
kpat "/tmp/u60pro-adbridge"
kpat "${D}/adblock-bridge.sh"
kcomm u60pro-devui
kcomm zwrt-datad
sleep 1

# 3. 广告拦截
if [ "$SC" = "lite" ]; then
    step "保留广告拦截（仅新面孔）"
else
    step "正在关闭并清除广告拦截"
    if [ -f /data/adblock/adblock.sh ]; then
        sh /data/adblock/adblock.sh off >> $W/log 2>&1
        sh /data/adblock/adblock.sh boot_off >> $W/log 2>&1
        say "拦截已关 + 开机钩子已撤"
    fi
    for sp in statsd.sh logstat.sh adblock-bridge.sh ad-hourly.sh rc.sh stats.sh; do
        kpat "/data/adblock/$sp"
    done
    rm -f /tmp/statsd.pid /tmp/.logstat_running /tmp/adblock_live.json /tmp/adblock_live.tmp 2>/dev/null
    # 广告桥临时副本的运行态（自拷到 /tmp 后，pid/日志也跟着落在 /tmp）
    rm -f /tmp/u60pro-adbridge.sh /tmp/u60pro-adbridge.pid 2>/dev/null
    rm -f /tmp/u60pro-adbridge.log /tmp/adblock-bridge.log 2>/dev/null
    for cf in cnad.conf steven.conf antiad.conf hagezi.conf awa.conf nf-ads-merged.conf nf-ads.conf blockad.conf; do
        rm -f /tmp/dnsmasq.d/$cf 2>/dev/null
    done
    rm -f /data/adblock/nf-ads*.conf 2>/dev/null
    [ -f /tmp/dnsmasq.log ] && : > /tmp/dnsmasq.log 2>/dev/null
    rm -rf /data/adblock 2>/dev/null
    [ -x /etc/init.d/dnsmasq ] && /etc/init.d/dnsmasq restart >/dev/null 2>&1
    say "拦截规则与数据已清除"
fi

# 4. 云控 / OTA 撤防（lite 不动，保持原状态）
if [ "$SC" = "lite" ]; then
    step "保留云控与 OTA 屏蔽（仅新面孔）"
else
    step "正在撤防云控与 OTA 屏蔽"
    if [ -f /data/cloudctl/cloudctl.sh ]; then
        sh /data/cloudctl/cloudctl.sh off >> $W/log 2>&1
        sed -i '/u60pro cloudctl/,/u60pro cloudctl-end/d' /etc/rc.local 2>/dev/null
        say "云控已解除 + 开机钩子已撤"
    fi
    rm -rf /data/cloudctl 2>/dev/null
    for ob in /data/ota-block/ota-block.sh "$D/ota-block.sh"; do
        [ -f "$ob" ] || continue
        sh "$ob" off >> $W/log 2>&1
        say "OTA 屏蔽已撤：$ob"
    done
    rm -rf /data/ota-block 2>/dev/null
fi

# 5. Wi-Fi 中继引擎
if [ "$SC" = "lite" ]; then
    step "保留 Wi-Fi 中继引擎（仅新面孔）"
else
    step "正在拆除 Wi-Fi 中继"
    [ -f "$RP/backend.sh" ] && sh "$RP/backend.sh" disable >> $W/log 2>&1
    [ -f "$RP/backend.sh" ] && sh "$RP/backend.sh" restore >> $W/log 2>&1
    kpat "$RP/backend.sh"
    kpat "$RP/boot.sh"
    [ -x /etc/init.d/u60-repeater-boot ] && /etc/init.d/u60-repeater-boot disable 2>/dev/null
    [ -x /etc/init.d/u60-repeater-boot ] && /etc/init.d/u60-repeater-boot stop 2>/dev/null
    rm -f /etc/rc.d/S*u60-repeater-boot /etc/rc.d/K*u60-repeater-boot 2>/dev/null
    rm -f /etc/init.d/u60-repeater-boot 2>/dev/null
    rm -rf "$RP" /tmp/u60-wifi-repeater /data/local/tmp/openui-uplink 2>/dev/null
    say "中继引擎与开机服务已删除"
fi

# 6. 后台面板注入：把插件块从 custom_head 剔除（两套后台都处理）
step "正在移除后台面板注入"
strip_block() {
    sqlite3 "$1" "select writefile('$H3/h.new', value) from kv where key='custom_head';" >/dev/null 2>&1
    [ -s $H3/h.new ] || return 0
    S1="<!-- [KANO_PLUGIN_START] $2 -->"
    E1="<!-- [KANO_PLUGIN_END] $2 -->"
    # 【v0.3.8.5】旧逻辑用 grep -c 数「裸子串」，可插件块内部本身也带同名字面量
    # （本面板的残留自检就有一行），于是 START/END 计数永远不相等 → 直接跳过剔除，
    # 卸载后 custom_head 里插件块原样留着，这正是「卸载不干净」的真因。
    # 现在统一改成「行首锚定 + 整行相等」，并且对历史上被重复注入的多份同名块
    # 一次性全剔（设备实测有 32 份）。
    NS=$(awk -v s="$S1" '{t=$0; sub(/[ \t\r]+$/,"",t); if(t==s) n++} END{print n+0}' $H3/h.new)
    [ "$NS" = "0" ] && return 0
    cp -f $H3/h.new $H3/h.old
    awk -v s="$S1" -v e="$E1" '
        { t=$0; sub(/[ \t\r]+$/,"",t)
          if (t==s) { inblk=1; next }
          if (inblk==1) { if (t==e) inblk=0; next }
          print }
        END { if (inblk==1) exit 3 }
    ' $H3/h.new > $H3/h.out
    RS=$?
    if [ "$RS" != "0" ]; then
        # 末块没闭合：宁可不动，也不能把后面的内容一起吞掉
        rm -f $H3/h.out
        say "跳过 $2：末块未闭合，已放弃剔除（未改动）"
        return 0
    fi
    mv -f $H3/h.out $H3/h.new
    sqlite3 "$1" "update kv set value=readfile('$H3/h.new') where key='custom_head';" >/dev/null 2>&1
    LEFT=$(sqlite3 "$1" "select length(value) from kv where key='custom_head';" 2>/dev/null || echo 0)
    case "$LEFT" in ''|*[!0-9]*) LEFT=0 ;; esac
    sqlite3 "$1" "select writefile('$H3/h.chk', value) from kv where key='custom_head';" >/dev/null 2>&1
    STILL=$(awk -v s="$S1" '{t=$0; sub(/[ \t\r]+$/,"",t); if(t==s) n++} END{print n+0}' $H3/h.chk 2>/dev/null || echo 0)
    # 其它插件块是否还在（决定「剔除后该不该还有内容」）
    OTHER=$(awk -v s="$S1" '{t=$0; sub(/[ \t\r]+$/,"",t); if (t ~ /<!-- \[KANO_PLUGIN_START\]/ && t!=s) n++} END{print n+0}' $H3/h.old 2>/dev/null || echo 0)
    rm -f $H3/h.chk
    # 长度下限只在「库里还有别的插件块」时才有效；本面板是唯一块时，清空才是正确结果
    # （实测某后台 custom_head 8MB 全是本面板的历史重复块，剔除后只剩空行）。
    if [ "$LEFT" -lt 100 ] && [ "$OTHER" != "0" ]; then
        sqlite3 "$1" "update kv set value=readfile('$H3/h.old') where key='custom_head';" >/dev/null 2>&1
        say "WARN 剔除后长度异常($LEFT，另有 $OTHER 个块)，已回滚"
    elif [ "$STILL" != "0" ]; then
        sqlite3 "$1" "update kv set value=readfile('$H3/h.old') where key='custom_head';" >/dev/null 2>&1
        say "WARN 剔除后仍有 $STILL 处 [$2]，已回滚"
    else
        say "已剔除注入块 [$2]（原 $NS 份）"
    fi
    return 1
}
if command -v sqlite3 >/dev/null 2>&1; then
    DBS=""
    for cfg in /data/ufi-tools/config.json /data/u60-1688/config.json /data/ufi-tools/config.json.bak; do
        [ -f "$cfg" ] || continue
        dd=$(sed -n 's/.*"data_dir"[[:space:]]*:[[:space:]]*"\\([^"]*\\)".*/\\1/p' "$cfg" 2>/dev/null | head -1)
        [ -n "$dd" ] || continue
        [ -f "$dd/data/ufi-tools.db" ] || continue
        case " $DBS " in *" $dd/data/ufi-tools.db "*) ;; *) DBS="$DBS $dd/data/ufi-tools.db" ;; esac
    done
    for d2 in /data/u60-1688/data/ufi-tools.db /data/ufi-tools/data/ufi-tools.db; do
        [ -f "$d2" ] || continue
        case " $DBS " in *" $d2 "*) ;; *) DBS="$DBS $d2" ;; esac
    done
    H3=/tmp/u60-nf-head; rm -rf $H3; mkdir -p $H3
    for DB in $DBS; do
        say "扫描后台库 $DB"
        strip_block "$DB" "U60Pro新面孔"
        if [ "$SC" != "lite" ]; then
            strip_block "$DB" "广告拦截 · 四源防护"
        fi
    done
    rm -rf $H3
    [ -x /data/u60-1688/u60-1688-ctl.sh ] && sh /data/u60-1688/u60-1688-ctl.sh restart >/dev/null 2>&1
    [ -f /data/ufi-tools/service.sh ] && sh /data/ufi-tools/service.sh restart >/dev/null 2>&1
    say "后台服务已重启"
fi

# 7. 恢复原厂屏幕
step "正在恢复系统桌面"
if [ -x /etc/init.d/zte_topsw_devui ]; then
    /etc/init.d/zte_topsw_devui enable 2>/dev/null
    /etc/init.d/zte_topsw_devui start >/dev/null 2>&1
fi
sleep 2

# 8. 删程序与临时残留
step "正在删除程序文件"
rm -rf $D 2>/dev/null
rm -rf "$D.bak" "$D.bak2" 2>/dev/null
rm -f /tmp/u60pro-boot.log /tmp/u60pro-devui.log /tmp/u60pro-devui.pid /tmp/u60pro-devui-pause 2>/dev/null
rm -f /tmp/u60pro-guard.log /tmp/u60pro-devinstall-self.sh 2>/dev/null
rm -rf /tmp/u60pro-panel-stage /tmp/u60pro-ad-stage /tmp/u60pro-rescue-save /tmp/nf-stage 2>/dev/null
# 【v0.3.8.5】屏幕更新桥自己的运行态与工作目录（以前完全没清）
# .log 也要清：之前自检漏掉它，卸载后 /tmp 里还留着桥的日志，
# 用户 ls /tmp 一看就以为"没卸干净"（真机实测发现的最后一处）。
# 用通配而不是逐个列名，避免以后新增日志文件名又漏掉。
rm -f /tmp/u60pro-nfupd.pid /tmp/u60pro-nfupd.state /tmp/u60pro-nfupd.sh 2>/dev/null
rm -f /tmp/u60pro-nfupd.log /tmp/nfupd-install.log /tmp/nf-*.log /tmp/nf[0-9].log 2>/dev/null
# 注意：不能删 /tmp/u60-nf-uninst —— 卸载脚本自身就在这里写 log/state，删了以后
#       后续「残留自检」的结论就再也写不出来，用户反而看不到卸载结果。
rm -rf /tmp/nfupd /tmp/nf-net-up /tmp/nf-run /tmp/nf-stage /tmp/u60pro-nfenc-self /tmp/u60-nf-install 2>/dev/null
# 其它运行态杂项：启动标记 / 互斥锁 / 后台 socket / 守护 pid / 广告源状态。
# 这些留着不影响功能，但卸载后一眼看过去全是本项目的痕迹，观感上就是"没卸干净"。
rm -f /tmp/u60pro-booted /tmp/u60pro-devui.lock /tmp/u60-devui.sock 2>/dev/null
rm -f /tmp/u60pro-guard.pid /tmp/u60pro-pause 2>/dev/null
rm -f /tmp/adblock_src_state.* /tmp/adblock_src_*.log 2>/dev/null
# 随装的 cpu-scheduler（CPU 温控 / 调度服务）：服务本体与运行态也归本项目所有，
# 彻底卸载要连目录、pid、日志一起清，否则 /data/plugins 下永远多一个空壳。
kpat cpu-scheduler.sh
kpat /data/plugins/cpu-scheduler
rm -rf /data/plugins/cpu-scheduler 2>/dev/null
rm -f /var/run/u60-cpu-scheduler.pid /tmp/u60-cpu-scheduler.pid 2>/dev/null
rm -f /tmp/u60-cpu-scheduler*.log /tmp/cpu-scheduler*.log 2>/dev/null
say "屏幕更新桥 / 温控服务 / 运行态残留已清理"
if [ "$SC" != "lite" ]; then
    kpat /data/plugins/better-speedtest
    rm -rf /data/plugins/better-speedtest 2>/dev/null
    rm -f /data/backup/custom_head_before_*.txt 2>/dev/null
    # 安装包残留：设备上凡是能触发「一键更新 / 本机安装包更新」重装的包都要清，
    # 否则卸载后一点按钮（或桥没被杀干净）就从这里又装回来，看起来像「卸载不干净」。
    rm -f /data/local/tmp/u60pro-newface*.tar.gz /data/local/tmp/U60Pro-newface*.tar.gz 2>/dev/null
    rm -f /data/local/tmp/U60Pro-newface*.nfenc /data/local/tmp/U60Pro新面孔*.tar.gz 2>/dev/null
    rm -f /data/local/tmp/U60Pro新面孔*.nfenc 2>/dev/null
    rm -rf /data/local/tmp/nfupd 2>/dev/null
    rm -rf /data/u60pro /data/ui 2>/dev/null
    say "随装的测速插件 / 备份 / 安装包残留已清理"
fi

# 9. 本机授权凭据
if [ "$SC" = "full-auth" ]; then
    step "正在清除本机授权凭据"
    rm -rf /data/u60pro-nfauth 2>/dev/null
    say "授权凭据已删除（重装需新授权码）"
else
    # 【v0.3.8.27】保留凭据时，顺手把设备标识缓存补上（老版本装机没有这份缓存）。
    # 没有它，卸载后 qc-imei 随目录消失 → 重装验不出本机 → 旧码又已核销 ⇒ 锁死。
    if [ ! -s /data/u60pro-nfauth/device.imei ] && [ -x "$D/tools/qc-imei" ]; then
        _un_im=$("$D/tools/qc-imei" read 2>/dev/null | grep -E '^[0-9]{14,16}$' | head -1)
        [ -n "$_un_im" ] || _un_im=$("$D/tools/qc-imei" fingerprint 2>/dev/null | grep -E '^[0-9a-f]{32,}$' | head -1)
        if [ -n "$_un_im" ] && [ -d /data/u60pro-nfauth ]; then
            printf '%s\n' "$_un_im" > /data/u60pro-nfauth/device.imei 2>/dev/null \
                && chmod 600 /data/u60pro-nfauth/device.imei 2>/dev/null
            say "已补记设备标识缓存（卸载重装可继续免码）"
        fi
    fi
    step "保留本机授权凭据"
fi

# 10. 残留自检：把还剩下的东西明确列出来（有就是没清干净，别让用户猜）
say "== 残留自检 =="
_LEFT=""
[ -d "$D" ] && _LEFT="$_LEFT 程序目录 "
for _pd in /proc/[0-9]*; do
    [ -r "$_pd/cmdline" ] || continue
    _pc=$(tr '\\0' ' ' < "$_pd/cmdline" 2>/dev/null)
    case "$_pc" in
        *u60pro-devui*|*u60pro-nfupd*|*screen-update.sh*|*u60pro-adbridge*) _LEFT="$_LEFT 进程$(basename $_pd) " ;;
    esac
done
[ -f /tmp/u60pro-nfupd.pid ] && _LEFT="$_LEFT 桥pid文件 "
[ -f /tmp/u60pro-nfupd.sh ] && _LEFT="$_LEFT 桥临时副本 "
[ -f /tmp/u60pro-nfupd.log ] && _LEFT="$_LEFT 桥日志 "
[ -f /tmp/u60pro-adbridge.sh ] && _LEFT="$_LEFT 广告桥临时副本 "
[ -f /tmp/u60pro-booted ] && _LEFT="$_LEFT 启动标记 "
[ -f /tmp/u60-devui.sock ] && _LEFT="$_LEFT 后台socket "
[ -f /tmp/u60pro-devui.lock ] && _LEFT="$_LEFT 锁文件 "
for _nfz in /tmp/nf-*.log /tmp/nf[0-9].log; do
    [ -f "$_nfz" ] && _LEFT="$_LEFT 安装日志$(basename $_nfz) "
done
[ -d /tmp/nfupd ] && _LEFT="$_LEFT 安装工作目录 "
[ -d /data/plugins/cpu-scheduler ] && _LEFT="$_LEFT 温控服务目录 "
grep -q 'u60pro_devui' /etc/rc.local 2>/dev/null && _LEFT="$_LEFT rc.local钩子 "
grep -q 'cpu-scheduler' /etc/rc.local 2>/dev/null && _LEFT="$_LEFT rc.local温控钩子 "
if command -v sqlite3 >/dev/null 2>&1; then
    for _db in /data/ufi-tools/data/ufi-tools.db /data/u60-1688/data/ufi-tools.db; do
        [ -f "$_db" ] || continue
        sqlite3 "$_db" "select writefile('/tmp/_nfchk', value) from kv where key='custom_head';" >/dev/null 2>&1
        # 判定用「行首锚定」：本自检代码本身也被注入在 custom_head 里，
        # 用裸子串/行内匹配会命中自己这一行（自引用，卸载后误报"仍有残留"）。
        if [ -s /tmp/_nfchk ] && awk -v s='<!-- [KANO_PLUGIN_START] U60Pro新面孔 -->' 'index($0,s)==1{f=1} END{exit f?0:1}' /tmp/_nfchk 2>/dev/null; then
            _LEFT="$_LEFT 面板块($_db) "
        fi
        rm -f /tmp/_nfchk
    done
fi
if [ -n "$_LEFT" ]; then
    say "WARN 仍有残留:$_LEFT"
else
    say "OK 无残留"
fi
st done "已卸载，屏幕已恢复系统桌面"`

    const INSTALL_SH = `W=/tmp/u60-nf-install; D=${D}
st() { printf 'st=%s\\nmsg=%s\\n' "$1" "$2" > $W/state.n && mv $W/state.n $W/state; }
rm -rf $W; mkdir -p $W
st run "检查安装脚本"
if [ -x $D/devinstall.sh ]; then
  st run "正在重装，屏幕会重启"
  if sh $D/devinstall.sh --update > $W/log 2>&1; then
    st done "重装完成，屏幕已重启"
  else
    st fail "安装失败，日志 $W/log"
  fi
else
  st fail "未找到 devinstall.sh，请先 adb push 离线包到 /data/local/tmp/u60pro-newface.tar.gz"
fi`

    // ============ Wi-Fi 中继（移植 KANO「网络中继器」引擎） ============
    // 引擎：/data/plugins/u60-wifi-repeater/backend.sh + u60-repeater-net
    // 面板只做展示与调用；扫描、连接、删除、频段切换全部走同一后端，
    // 屏幕程序共用同一套脚本，两边状态一致（不再各写一套 wpa 逻辑）。
    const RP = '/data/plugins/u60-wifi-repeater'
    let rpScan = [], rpPick = null, rpBusy2 = false
    const rpShowPw = new Set()   // 已保存网络里点了「查看密码」的索引

    // 状态词表来自 backend.sh 的 phase（idle/stopped/.../no_service）
    const RP_PHASE = {
        idle: ['空闲 · 待连接', 'mut'], stopped: ['已停止', 'bad'],
        reconnecting: ['重连中', 'warn'], switching: ['切换频段', 'warn'],
        associating: ['关联中', 'warn'], dhcp: ['获取地址', 'warn'],
        checking: ['检测联网', 'warn'], online: ['已在线', 'ok'],
        wrong_password: ['密码错误', 'bad'], association_failed: ['关联失败', 'bad'],
        dhcp_failed: ['地址获取失败', 'bad'], subnet_conflict: ['网段冲突', 'bad'],
        fallback: ['已回落蜂窝', 'warn'], restoring: ['恢复原厂热点', 'warn'],
        restore_failed: ['恢复失败', 'bad'], preflight_failed: ['预检失败', 'bad'],
        wrong_band: ['频段不符', 'bad'], dhcp_hook_failed: ['DHCP 钩子失败', 'bad'],
        no_service: ['无服务', 'bad'], invalid_config: ['配置无效', 'bad']
        // 注：网页认证状态不进 phase（屏幕端二进制认不出新词），
        //     改用 status 里的 portal / portal_url 字段表达。
    }
    const rpPhase = p => RP_PHASE[p] || [p || '未知', 'mut']
    // 后端一律用 ssid 的 hex 存记录（中文 / 特殊字符不进文件名）
    const hexToText = h => {
        try {
            const m = String(h || '').match(/../g) || []
            const bytes = m.map(x => parseInt(x, 16))
            if (!bytes.length || bytes.some(v => !isFinite(v))) return ''
            return new TextDecoder('utf-8', { fatal: false }).decode(new Uint8Array(bytes))
        } catch (e) { return '' }
    }
    const textToHex = s => Array.from(new TextEncoder().encode(String(s)))
        .map(b => b.toString(16).padStart(2, '0')).join('')

    const LOAD_UPLINK = `R=${RP}
if [ -x $R/backend.sh ]; then
  echo inst=1
  echo "rp=$(sh $R/backend.sh status 2>/dev/null | tail -1)"
  echo "pr=$(sh $R/backend.sh profiles-json 2>/dev/null | tail -1)"
else
  echo inst=0
fi
true`

    const RP_ON = `sh ${RP}/backend.sh enable 2>&1 | tail -1`
    const RP_OFF = `sh ${RP}/backend.sh disable 2>&1 | tail -1`
    const rpBandCmd = b => `R=${RP}; echo ${b} > $R/band` + (b === 2 || b === 5 ? `; if [ -f $R/enabled ]; then sh $R/backend.sh band${b} 2>&1 | tail -1; else echo band_set; fi` : '')
    const RP_SCAN = `sh ${RP}/scanjson.sh 2>&1 | tail -1`
    const rpForgetCmd = key => `sh ${RP}/backend.sh forget '${key}' 2>&1 | tail -1`
    const rpUseCmd = key => `R=${RP}; cp -f "$R/profiles/${key}.conf" "$R/request.conf" && chmod 600 "$R/request.conf" || { echo bad_profile; exit 1; }; [ -f $R/enabled ] || sh $R/backend.sh enable >/dev/null 2>&1; sh $R/backend.sh start 2>&1 | tail -1`
    const rpConnectCmd = (hex, pw64, bssid, freq, open) => `R=${RP}; sh $R/mkrequest.sh '${hex}' '${pw64 || '-'}' '${bssid || ''}' '${freq || ''}' ${open ? 'open' : 'wpa2'} || exit 1; [ -f $R/enabled ] || sh $R/backend.sh enable >/dev/null 2>&1; sh $R/backend.sh start 2>&1 | tail -1`

    // 【2026-12-04】网页认证（Portal）相关
    // 酒店/商场 WiFi 连上后外网被劫持到认证页，必须在网页里登录一次。
    // 认证状态绑定在中继上行的源 IP 上，中继的所有下游设备共用该 IP，
    // 所以在任意一台设备上认证成功后，全屋设备都能上网。
    const RP_PORTAL_CHECK = `sh ${RP}/backend.sh portal-check 2>&1 | tail -1`
    const RP_PORTAL_URL   = `sh ${RP}/backend.sh portal-url 2>&1 | tail -1`
    const rpPortalPostCmd = (url, params) => `sh ${RP}/backend.sh portal-post '${url}' '${params}' 2>&1 | tail -1`

    const LOAD_SIG_WIFI = `g() { v=""; [ -n "$2" ] && v=$(uci -q get "$2" 2>/dev/null); echo "$1=\${v:-NA}"; }
for w in $(iw dev 2>/dev/null | awk '/Interface/{print $2}'); do
  ps=$(iw dev "$w" get power_save 2>/dev/null | awk -F: '/Power save:/{gsub(/ /,"",$2);print $2;exit}')
  echo "if=$w ps=\${ps:-NA}"
done
g d24 wireless.wifi0.disabled
g d5g wireless.wifi1.disabled
g m2g wireless.main_2g.disabled
g m5g wireless.main_5g.disabled
g p24 wireless.wifi0.txpowerpercent
g p5g wireless.wifi1.txpowerpercent
g cv wireless.wifi1.txpower
cat /data/plugins/u60pro-devui/wifi-power-save.conf 2>/dev/null
true`

    const WIFI_PS_SET = `V=$1
for w in $(iw dev 2>/dev/null | awk '/Interface/{print $2}'); do iw dev "$w" set power_save $V 2>/dev/null; done
mkdir -p /data/plugins/u60pro-devui
echo "power_save=$V" > /data/plugins/u60pro-devui/wifi-power-save.conf
sync
echo ok`

    const WIFI_BAND_SET = `B=$1; V=$2
uci set wireless.$B.disabled=$V 2>/dev/null
uci commit wireless 2>/dev/null
if [ "$B" = "wifi0" ]; then uci set wireless.main_2g.disabled=$V 2>/dev/null; uci commit wireless 2>/dev/null; fi
if [ "$B" = "wifi1" ]; then uci set wireless.main_5g.disabled=$V 2>/dev/null; uci commit wireless 2>/dev/null; fi
(wifi reload 2>/dev/null || /sbin/wifi reload 2>/dev/null || true)
sleep 2
echo ok`

    // 功率模式（学习自「网络信号监控7.09」覆盖模式：近距/标准/穿墙）
    const WIFI_COVERAGE_SET = `M=$1
IW=$(command -v iw || echo /usr/sbin/iw)
case "$M" in
  near)     pct=40;  tx2g=15; tx5g=14 ;;
  standard) pct=80;  tx2g=18; tx5g=17 ;;
  wall)     pct=100; tx2g=19; tx5g=18 ;;
  *) echo "badmode"; exit 1 ;;
esac
uci set wireless.wifi0.txpowerpercent=$pct 2>/dev/null
uci set wireless.wifi1.txpowerpercent=$pct 2>/dev/null
uci set wireless.wifi0.txpower=$tx2g 2>/dev/null
uci set wireless.wifi1.txpower=$tx5g 2>/dev/null
uci set wireless.main_2g.wifiSyncparasFlag=1 2>/dev/null
uci set wireless.main_5g.wifiSyncparasFlag=1 2>/dev/null
uci commit wireless 2>/dev/null
$IW dev wlan0 set txpower limit $((tx2g*100)) 2>/dev/null || true
$IW dev wlan2 set txpower limit $((tx5g*100)) 2>/dev/null || true
(wifi reload 2>/dev/null || /sbin/wifi reload 2>/dev/null || true)
sleep 2
echo "cv=$pct"`

    const AT_RUN = `atq() {
  C="$1"; T="$2"
  L=/tmp/u60-nf-at.lock
  exec 9>"$L" 2>/dev/null || { echo "noflock"; return; }
  # 本机 BusyBox 的 flock 不支持 -w（会直接 unrecognized option: w 整段失败），
  # 改成 -n + 重试；拿不到锁就明确报 busy，让上层提示稍后再试。
  n=0
  while ! flock -n 9; do n=$((n+1)); [ $n -ge 6 ] && { echo "busy"; exec 9>&-; return; }; sleep 1; done
  WAS=0
  if pidof port-bridge-at >/dev/null 2>&1; then
    WAS=1; /etc/init.d/port-bridge-atd stop >/dev/null 2>&1
    i=0; while pidof port-bridge-at >/dev/null 2>&1 && [ $i -lt 10 ]; do sleep 1; i=$((i+1)); done
  fi
  O=""
  for P in /dev/at_mdm1 /dev/at_mdm0; do
    [ -c "$P" ] || continue
    O=$( { dd if="$P" bs=1 count=2048 2>/dev/null & R=$!; sleep 1; printf '%s\\r' "$C" > "$P" 2>/dev/null; sleep "$T"; kill $R 2>/dev/null; wait $R 2>/dev/null; } 2>/dev/null )
    break
  done
  [ "$WAS" = 1 ] && /etc/init.d/port-bridge-atd start >/dev/null 2>&1
  exec 9>&-
  printf '%s\\n' "$O"
}
echo "==QCAINFO=="; atq 'AT+QCAINFO' 5
echo "==ZCAINFO=="; atq 'AT+ZCAINFO?' 5
echo "==CGEQOS=="; atq 'AT+CGEQOS?' 4
echo "==CONTRDP=="; atq 'AT+CGCONTRDP=1' 5
true`

    const LOAD_YAOWANG = `${MMDET}; D=${D}
echo "run=$(pidof mihomo >/dev/null 2>&1 && echo 1 || echo 0)"
echo "tun=$(ip link show utun >/dev/null 2>&1 && echo 1 || echo 0)"
grep -E '^mmauto=' $D/devui.conf 2>/dev/null
[ -f $D/mihomo.auto ] && echo flag=1
[ -f /sdcard/ufi_tools_boot.sh ] && grep -q 'mihomo' /sdcard/ufi_tools_boot.sh 2>/dev/null && echo boot=1
[ -x $D/mm-default.sh ] && echo restored=1
true`

    const SET_MMAUTO = `D=${D}; V=$1
setconf() { f=$D/devui.conf; [ -s $f ] || { [ -s $f.bak ] && cp -f $f.bak $f; }; touch $f; if grep -q "^$1=" $f; then sed -i "s/^$1=.*/$1=$2/" $f; else echo "$1=$2" >> $f; fi; cp -f $f $f.bak; }
setconf mmauto $V
if [ "$V" = "1" ]; then touch $D/mihomo.auto; else rm -f $D/mihomo.auto; fi
# 猫猫免流版的开机自启写在 /sdcard/ufi_tools_boot.sh 里，这里一并维护，两边不打架
B=/sdcard/ufi_tools_boot.sh
if [ -f $B ]; then
  sed -i '/ufi-tools\/mihomo/d' $B 2>/dev/null
  if [ "$V" = "1" ] && [ -x $MM/mm.sh ]; then echo "sh $MM/mm.sh start >/dev/null 2>&1" >> $B; fi
fi
sync
echo ok`

    // ============ 遥望（mihomo）API 本机代理层 ============
    // 从浏览器直连 :9090 改为经已鉴权的 run_shell 访问设备回环地址。
    // 2333 在 HTTPS/反向代理/不同 Host 名下会遇到 mixed-content、CORS 或
    // 客户端无法路由到设备 :9090；设备本机 curl 127.0.0.1:9090 不受这些影响。
    const MM_TIMEOUT = 8000

    async function mmFetch(path, opts) {
        opts = opts || {}
        const method = String(opts.method || 'GET').toUpperCase()
        if (!/^(GET|POST|PUT|PATCH|DELETE)$/.test(method)) throw new Error('不支持的 mihomo 请求方法：' + method)
        if (typeof path !== 'string' || path.charAt(0) !== '/' || /[\r\n]/.test(path)) throw new Error('mihomo API 路径无效')
        const timeout = Math.max(1000, Math.min(60000, Number(opts.timeout) || MM_TIMEOUT))
        const path64 = b64e(path), body64 = opts.body == null ? '' : b64e(String(opts.body))
        const hasBody = body64 ? '1' : '0'
        const cmd = `P=$(printf '%s' '${path64}' | base64 -d) || exit 20
U="http://127.0.0.1:9090$P"
if [ '${hasBody}' = 1 ]; then B=$(printf '%s' '${body64}' | base64 -d) || exit 21; else B=; fi
R=$(curl --noproxy '*' -sS -m ${Math.ceil(timeout / 1000)} -X '${method}' -H 'Accept: application/json' -H 'Content-Type: application/json' ${hasBody === '1' ? '--data-binary "$B"' : ''} -w '\n__NF_HTTP__%{http_code}' "$U") || { echo "mihomo loopback request failed: $R" >&2; exit 22; }
printf '%s' "$R"`
        const raw = await sh(cmd, timeout + 2500)
        // shell command substitution strips trailing newlines. For a 204 response
        // curl emits only "__NF_HTTP__204", so looking for the leading newline
        // incorrectly reported “response missing HTTP status”.
        const marker = raw.lastIndexOf('__NF_HTTP__')
        if (marker < 0) throw new Error('mihomo 回环代理响应缺少 HTTP 状态码：' + raw.slice(-240))
        const status = Number(raw.slice(marker + '__NF_HTTP__'.length).trim())
        const text = raw.slice(0, marker).trim()
        if (status < 200 || status >= 300) throw new Error('mihomo API HTTP ' + status + (text ? '：' + text.slice(0, 240) : ''))
        if (!text) return null
        try { return JSON.parse(text) } catch (e) { throw new Error('mihomo API JSON 解析失败：' + text.slice(0, 160)) }
    }

    // 遥望轻量探针：只做 run_shell 本地检查（进程/TUN/自启），不碰流式端点
    const MM_PROBE = `${MMDET}
echo "run=$(pidof mihomo >/dev/null 2>&1 && echo 1 || echo 0)"
echo "homedir=$MM"
if ip link show mihomo0 >/dev/null 2>&1 || ip link show utun >/dev/null 2>&1 || ip link show tun0 >/dev/null 2>&1; then echo "tun=1"; else echo "tun=0"; fi
grep -E '^mmauto=' ${D}/devui.conf 2>/dev/null
true`
    const MM_FILES = `${MMDET}; D=$MM
for f in mihomo GeoSite.dat geoip.metadb chnroute.txt chnroute6.txt; do
  if [ -f $D/$f ]; then echo "file=$f|size=$(stat -c %s $D/$f 2>/dev/null)|mt=$(stat -c %y $D/$f 2>/dev/null | cut -c1-10)"; else echo "file=$f|size=-|mt=-"; fi
done
echo "file=config.yaml|size=$(stat -c %s $D/config.yaml 2>/dev/null)|mt=$(stat -c %y $D/config.yaml 2>/dev/null | cut -c1-10)"
echo "file=config.yaml.default|size=$(stat -c %s $D/config.yaml.default 2>/dev/null)|mt=$(stat -c %y $D/config.yaml.default 2>/dev/null | cut -c1-10)"
echo "ver=$(cat $D/data_version.txt 2>/dev/null)"
echo "bin=$($D/mihomo -v 2>/dev/null | head -1)"
echo "ui=$([ -d $D/ui ] && echo 1 || echo 0)"
echo "mtlog=$(stat -c %y $D/logs/mihomo.log 2>/dev/null | cut -c1-19)"
true`
    const MM_CFG_GET = `${MMDET}; cat $MM/config.yaml 2>/dev/null
true`
    const MM_CFG_PUT = `${MMDET}; D=$MM
cp -a $D/config.yaml $D/config.yaml.bak.$(date +%s) 2>/dev/null
echo "$1" | base64 -d > $D/config.yaml.new 2>/dev/null && mv $D/config.yaml.new $D/config.yaml && chmod 600 $D/config.yaml
echo ok`
    const MM_CFG_TEST = `${MMDET}; D=$MM
$D/mihomo -t -d $D -f $D/config.yaml 2>&1 | tail -12
true`
    const MM_LOG_TAIL = `${MMDET}; tail -n ${'$'}{1:-60} $MM/logs/mihomo.log 2>/dev/null
true`

    // 字段经实采校准（ZTE U60 Pro / MU5250，5G SA）：
    //  · 5G 的字段名在 Z5g_ / Nr_ / nr5g_ / nr_ 四套命名上，lte_* 在 SA 模式整体为空
    //  · 设备用 snr 命名，没有 sinr / nr_sinr 字段
    //  · 通用 rssi 恒返回 0（无效占位），真实值在 nr_rssi
    //  · lte_band 返回的是「设备支持的频段清单」，不是当前驻留频段，当前频段用 Nr_bands
    // 保留 lte_* 作为 NSA / 4G 兜底，制式切换后无需再改代码。
    // 2026-10 实机校准：CA 不在 AT 层（AT+QCAINFO 直接 ERROR，AT+ZCAINFO? 回
    // "CA Info only available on LTE"），真正带聚合分量的是 goform 的 lteca/ltecasig。
    // 这里把所有厂商命名的 CA 字段一次要全，LTE/NSA 下总能命中一种。
    const SIG_GOFORM_CMD = 'network_type,net_select,network_signalbar,network_provider,network_provider_fullname,Z5g_rsrp,nr5g_rsrp,nr_rsrq,nr5g_rsrq,nr_rssi,nr5g_rssi,Nr_snr,nr5g_snr,Nr_bands,Nr_fcn,Nr_pci,Nr_bands_widths,lte_rsrp,lte_rsrq,lte_rssi,lte_snr,lte_earfcn,Lte_fcn,lte_pci,Lte_pci,Lte_bands_widths,lteca,ltecasig,LteCaSig,LTECA,lte_ca_state,wan_lte_ca,lte_ca,Lte_CA,lteca_info,ca_state,ca_info,lte_scell,lte_agg,realtime_rx_thrpt,realtime_tx_thrpt'
    // goform 免登录读：走页面包装后的 window.fetch（自动补 kano 三头），
    // 但 Authorization 只从 common_headers 取，缺失就直接跳过，绝不自己编造口令。
    // 原因：/api/* 鉴权中间件校验 Authorization = SHA256(后台身份口令).toLowerCase()，
    // 编造/回退成某个默认口令必然 401，且会污染整页后续请求。
    async function goformGet() {
        const ch = nfAuthHeaders()
        if (!nfHasCred(ch)) return ''
        const u = apiBase() + '/goform/goform_get_cmd_process?isTest=false&cmd=' + SIG_GOFORM_CMD + '&_=' + Date.now()
        try {
            const r = await window.fetch(u, { headers: { ...ch } })
            if (!r || !r.ok) return ''
            const txt = await r.text()
            if (txt && txt.length > 2) return txt
        } catch (e) {}
        return ''
    }
    function parseGo(txt) {
        const o = {}
        try {
            const j = JSON.parse(txt)
            if (j && typeof j === 'object') { for (const k in j) o[k] = String(j[k]); return o }
        } catch (e) {}
        String(txt).replace(/\r/g, '').split(/\n|&/).forEach(p => {
            const m = p.match(/^"?([A-Za-z0-9_]+)"?\s*[=:]\s*"?([^"]*)"?$/)
            if (m) o[m[1]] = m[2]
        })
        return o
    }
    const pick = (o, ...keys) => {
        for (const k of keys) { const v = o[k]; if (v !== undefined && v !== '' && v !== 'null') return v }
        return '--'
    }
    const parseAt = (raw, marker) => {
        const m = String(raw || '').split(marker + '==')
        return m.length > 1 ? m[1].trim() : ''
    }

    // 载波聚合分量解析 —— 移植「新网络信号监控 v7.08」的 parseCAState 四层兜底：
    //   1) (H: type,pci,?,band,arfcn,bw,?,rsrp,rsrq,sinr,rssi)
    //   2) 连续 10 个逗号数字
    //   3) 分号 / 竖线分块，每块 >= 8 个数字
    //   4) ZTE 简洁格式 "pci,band,type,arfcn,bw;" 重复，信号从 ltecasig 同下标取
    // 前三层是通用固件格式，第四层是 U60 Pro（ZTE）实际会吐的格式。
    function parseCaCells(stateStr, isNR, sigStr) {
        const cells = []
        const s = String(stateStr || '').trim()
        if (!s || s === '0' || s === 'false' || s === 'off') return cells
        const pre = isNR ? 'N' : 'B'
        let m
        const hRe = /\(H:\s*([^)]+)\)/gi
        while ((m = hRe.exec(s)) !== null) {
            const p = m[1].split(',').map(v => v.trim())
            if (p.length >= 8) cells.push({ type: parseInt(p[0]) || 0, pci: p[1] || '', band: pre + (p[3] || ''), arfcn: p[4] || '', bw: p[5] || '', rsrp: p[7] || null, rsrq: p[8] || null, sinr: p[9] || null, rssi: p[10] || null })
        }
        if (!cells.length) {
            const seq = /(\d+),(\d+),(\d+),(\d+),(\d+),(\d+),(-?\d+),(-?[\d.]+),(-?[\d.]+),(-?[\d.]+)/g
            while ((m = seq.exec(s)) !== null) {
                const after = s.substring(m.index + m[0].length)
                const rssi = after.match(/^,(-?[\d.]+)/)
                cells.push({ type: parseInt(m[1]) || 0, pci: m[2], band: pre + m[4], arfcn: m[5], bw: m[6], rsrp: m[8], rsrq: m[9], sinr: m[10], rssi: rssi ? rssi[1] : null })
            }
        }
        if (!cells.length) {
            for (const chunk of s.split(/[;|\n]/)) {
                const nums = chunk.match(/-?\d+\.?\d*/g)
                if (nums && nums.length >= 8) {
                    cells.push({ type: parseInt(nums[0]) || 0, pci: nums[1] || '', band: pre + (nums[3] || ''), arfcn: nums[4] || '', bw: nums[5] || '', rsrp: nums[7] || null, rsrq: nums[8] || null, sinr: nums[9] || null, rssi: nums[10] || null })
                }
            }
        }
        if (!cells.length) {
            const sigChunks = sigStr ? String(sigStr).trim().split(';').map(c => c.trim()).filter(Boolean) : []
            s.split(';').map(c => c.trim()).filter(Boolean).forEach((chunk, idx) => {
                const p = chunk.split(',').map(v => v.trim())
                if (p.length < 5) return
                const type = parseInt(p[2]) || 0
                if (type === 0) return                       // 主载波由主字段提供
                let rsrp = null, rsrq = null, sinr = null, rssi = null
                if (sigChunks[idx]) {
                    const sp = sigChunks[idx].split(',').map(v => v.trim())
                    rsrp = sp[0] || null; rsrq = sp[1] || null; sinr = sp[2] || null; rssi = sp[3] || null
                }
                cells.push({ type, pci: p[0] || '', band: pre + (p[1] || ''), arfcn: p[3] || '', bw: p[4] || '', rsrp, rsrq, sinr, rssi })
            })
        }
        return cells
    }

    function renderTabs() {
        ensureShell()
        tabsBox.innerHTML = TABS.map(([k, t]) => `<button data-a="tab:${k}" class="${tab === k ? 'on' : ''}">${esc(t)}</button>`).join('')
    }
    function chip(v, good) {
        if (v === '--' || v === '' || v == null) return '--'
        return `<span class="nf-chip ${good ? 'ok' : 'acc'}">${esc(v)}</span>`
    }
    // 覆盖模式推断：读 txpowerpercent / txpower
    function covName(wifi) {
        const p = wifi.cv
        if (p && /^(15|14)$/.test(p)) return '近距'
        if (p && /^(18|17)$/.test(p)) return '标准'
        if (p && /^(19|18)$/.test(p)) return '穿墙'
        const pct = wifi.p24 || wifi.p5g
        if (pct === '40') return '近距'
        if (pct === '100') return '穿墙'
        return '标准'
    }

    function htmlDev() {
        const run = S.run === '1', vend = S.vend === '1', noboot = S.noboot === '1'
        const ver = S.ver || '--', ed = S.ed || '--'
        const edChip = (ed && ed !== '--') ? ` <span class="nf-chip mut">${esc(ed)}</span>` : ''
        return `
<div class="nf-card nf-status-card">
  <h4>运行状态</h4>
  <div class="nf-kv"><span>屏幕程序版本</span><span><b>${esc(ver)}</b>${edChip}</span></div>
  <div class="nf-kv"><span>屏幕程序</span><span>${run ? '<span class="nf-chip ok">运行中</span>' : '<span class="nf-chip bad">未运行</span>'}</span></div>
  <div class="nf-kv"><span>开机自启</span><span>${noboot ? '<span class="nf-chip bad">已关闭</span>' : '<span class="nf-chip ok">已开启</span>'}</span></div>
  <div class="nf-kv"><span>当前显示</span><span>${vend ? '系统桌面' : '<span class="nf-chip acc">U60Pro新面孔</span>'}</span></div>
</div>
<div class="nf-card">
  <h4>屏幕显示</h4>
  <div class="nf-btns">
    <button class="pri" data-a="switch:ours" ${!vend ? 'disabled' : ''}>切换到 U60Pro新面孔</button>
    <button data-a="switch:vendor" ${vend ? 'disabled' : ''}>切换到系统桌面</button>
  </div>
</div>
<div class="nf-card">
  <h4>开机自启</h4>
  <div class="nf-row"><span>开机自动进入屏幕程序</span>
    <div class="nf-seg"><button data-a="boot:on" class="${!noboot ? 'on' : ''}">开启</button><button data-a="boot:off" class="${noboot ? 'on' : ''}">关闭</button></div>
  </div>
</div>
<div class="nf-card">
  <h4>维护</h4>
  <div class="nf-btns">
    <button class="pri" data-a="install" ${job ? 'disabled' : ''}>离线重装 / 更新</button>
    <button class="danger" data-a="uninstall" ${job ? 'disabled' : ''}>卸载</button>
  </div>
  <div class="nf-row" style="margin-top:10px"><span>卸载范围</span><div class="nf-seg">
    <button data-a="scope:lite" class="${uninstScope === 'lite' ? 'on' : ''}" ${job ? 'disabled' : ''}>仅新面孔</button>
    <button data-a="scope:full" class="${uninstScope === 'full' ? 'on' : ''}" ${job ? 'disabled' : ''}>彻底</button>
    <button data-a="scope:full-auth" class="${uninstScope === 'full-auth' ? 'on' : ''}" ${job ? 'disabled' : ''}>彻底+清授权</button>
  </div></div>
  ${job && job.kind !== 'pkg' ? `<div class="nf-bar"><i id="nf_jbar" style="width:0"></i></div><div class="nf-msg" id="nf_jmsg">${esc(job.msg)}</div>` : ''}
</div>
<div class="nf-card">
  <h4>本地上传更新</h4>
  <div class="nf-btns">
    <button class="pri" data-a="pkg:upload" ${job ? 'disabled' : ''}>选择压缩包并更新</button>
  </div>
  <input type="file" id="nf_pkg_file" accept=".tar.gz,.nfenc,application/gzip,application/octet-stream" style="display:none">
  ${pkgPanelOpen ? `
  <div class="nf-gate">
    <div class="nf-gate-hd">安装授权码</div>
    <input class="nf-input nf-gate-inp" id="nf_pkg_pass" type="password" autocomplete="off" spellcheck="false" placeholder="请输入安装授权码" value="" data-a="pkg:pass">
    <div class="nf-note" id="nf_pkg_gate_msg">已选择：<b>${esc(pkgPendingName)}</b>（${esc(pkgPendingSize)}）· 每台设备只需输入一次，之后同机更新自动跳过。</div>
    <div class="nf-btns">
      <button class="pri" data-a="pkg:go">上传并安装</button>
      <button data-a="pkg:cancel">取消</button>
    </div>
  </div>` : ''}
  ${job && job.kind === 'pkg' ? `<div class="nf-bar"><i id="nf_jbar" style="width:0"></i></div><div class="nf-msg" id="nf_jmsg">${esc(job.msg)}</div>` : ''}
  <div class="nf-note">需 <b>install.sh + plugin/ + SHA256SUMS</b> 结构的 .tar.gz 或 .nfenc 加密包；选包后输入授权码，三重校验通过才替换安装。</div>
</div>`
    }

    const rpNetName = n => n.ssid || hexToText(n.hex) || '(隐藏)'

    function htmlUplink() {
        const rp = S.rp || {}
        if (S.inst !== '1') return `
<div class="nf-card">
  <h4>Wi-Fi 中继</h4>
  <div class="nf-note bad">中继引擎未安装：缺少 ${esc(RP)}/backend.sh。重新安装本程序会自带引擎。</div>
</div>`
        const on = rp.enabled === true
        const band = +rp.band === 2 ? 2 : 5
        const [ptxt, pcls] = rpPhase(rp.phase)
        const cur = hexToText(rp.ssid_hex)
        // 参考版「网络中继器」UI 集成：
        // 1. 扫描列表按「已保存 / 附近其他」分组
        // 2. 已保存网络支持查看密码（profiles-json password 字段）
        // 3. 已连上的上游不出现在扫描列表里
        // 4. 保留手动连接卡片
        const savedHexes = new Set((rpProfiles || []).map(p => p.ssid_hex))
        const savedRows = (rpProfiles || []).map((p, idx) => {
            const name = hexToText(p.ssid_hex) || p.ssid_hex
            const key = p.band + '-' + p.ssid_hex
            const active = rp.ssid_hex && rp.ssid_hex === p.ssid_hex
            const shown = rpShowPw.has(idx)
            const passBtn = p.password ? `<button data-a="up:pw:${idx}" ${rpBusy2 ? 'disabled' : ''}>${shown ? '隐藏密码' : '查看密码'}</button>` : ''
            return `<div class="nf-item">
  <div><div class="t">${esc(name)} ${active ? '<span class="nf-chip ok">当前</span>' : ''}</div>
  <div class="s">${p.band === 2 ? '2.4G' : '5G'} · ${p.open ? '开放' : 'WPA2'}${p.password ? (shown ? ' · 密码：' + esc(p.password) : ' · 已存密码') : ''}</div></div>
  <div class="nf-btns">${passBtn}<button class="pri" data-a="up:use:${esc(key)}" ${rpBusy2 ? 'disabled' : ''}>连接</button><button class="danger" data-a="up:forget:${esc(key)}" ${rpBusy2 ? 'disabled' : ''}>删除</button></div>
</div>`
        }).join('')
        const currentHex = ['reconnecting', 'switching', 'associating', 'dhcp', 'checking', 'online', 'restoring'].includes(rp.phase || '') ? (rp.ssid_hex || '') : ''
        const scanVisible = (rpScan || []).filter(n => n.hex !== currentHex)
        const scanSaved = scanVisible.filter(n => savedHexes.has(n.hex))
        const scanOther = scanVisible.filter(n => !savedHexes.has(n.hex))
        const scanItem = n => {
            const bad = n.security === 'UNSUPPORTED'
            const saved = savedHexes.has(n.hex)
            const i = rpScan.indexOf(n)
            return `<div class="nf-item">
  <div><div class="t">${esc(rpNetName(n))} <span class="nf-chip mut">${n.band === 2 ? '2.4G' : '5G'}</span></div>
  <div class="s">${esc(n.security || 'OPEN')} · <span class="nf-num">${esc(n.signal)} dBm</span></div></div>
  <button class="${bad ? '' : 'pri'}" data-a="up:pick:${i}" ${bad ? 'disabled' : ''}>使用</button>
</div>`
        }
        const scanRows = scanSaved.length ? `<div class="nf-note">已保存的网络</div><div class="nf-list">${scanSaved.map(scanItem).join('')}</div>` : ''
        const scanRows2 = scanOther.length ? `<div class="nf-note">附近的其他网络</div><div class="nf-list">${scanOther.map(scanItem).join('')}</div>` : ''
        const pickLine = rpPick ? `<div class="nf-note">已选 <b>${esc(rpPick.ssid || hexToText(rpPick.hex) || rpPick.hex)}</b> · ${rpPick.band === 2 ? '2.4G' : '5G'}${rpPick.bssid ? ' · ' + esc(rpPick.bssid) : ''} <button data-a="up:unpick">取消</button></div>` : ''
        // 【2026-12-04】网页认证卡片：只在需要认证或用户手动展开时出现。
        // 后端不再使用 portal_auth 这个 phase（屏幕端二进制认不出会显示空白），
        // 改为由 $RUN/portal-needed 标记 + status 的 portal 字段对外表达。
        const portalOn = rp.portal === true
        const portalUrlRaw = String(rp.portal_url || '').trim()
        const portalUrl = portalUrlRaw ? esc(portalUrlRaw) : ''
        // 认证页地址在本机内网（网关/局域网 IP）时，可让浏览器直接打开；
        // 有些网关只允许通过原厂的 captive portal 探测跳转，这种情况给出提示让用户手动输入。
        const portalCard = `
<div class="nf-card" id="nf_portal">
  <h4>网页认证 ${portalOn ? '<span class="nf-chip warn">需要登录</span>' : ''}</h4>
  ${portalOn ? `
  <div class="nf-note">这个 Wi-Fi 需要先在网页里登录才能上网（酒店 / 商场 / 机场常见）。<b>登录一次即可，同一中继下的所有设备都能上网。</b></div>
  ${portalUrl ? `<div class="nf-field"><label>认证页地址</label>
    <input class="nf-input" id="nf_portalurl" readonly value="${portalUrl}"></div>
  <div class="nf-btns" style="margin-top:8px">
    <button class="pri" data-a="up:portalopen">复制地址并打开</button>
    <button data-a="up:portalcheck">重新检测</button>
  </div>
  <div class="nf-note">若上面的地址打不开，可以用手机连本机 Wi-Fi 后访问任意 http 网站，会自动跳到认证页。</div>` : `
  <div class="nf-note">正在获取认证页地址… 若长时间取不到，可点下方按钮重新检测。</div>
  <div class="nf-btns" style="margin-top:8px"><button class="pri" data-a="up:portalcheck">重新检测</button></div>`}
  ` : `
  <div class="nf-note">连上酒店 / 商场这类需要网页登录的 Wi-Fi 后，这里会出现认证入口。</div>
  <div class="nf-btns" style="margin-top:8px"><button data-a="up:portalcheck">检测是否需要认证</button></div>
  `}
</div>`
        return `
<div class="nf-card">
  <h4>中继状态</h4>
  <div class="nf-kv"><span>功能开关</span><span><span class="nf-chip ${on ? 'ok' : 'bad'}">${on ? '已启用' : '已停用'}</span></span></div>
  <div class="nf-kv"><span>运行状态</span><span><span class="nf-chip ${pcls}">${esc(ptxt)}</span></span></div>
  <div class="nf-kv"><span>当前上游</span><span>${cur ? esc(cur) : '--'}</span></div>
  <div class="nf-row" style="margin-top:6px"><span>工作频段</span><div class="nf-seg">
    <button data-a="up:band:2" class="${band === 2 ? 'on' : ''}" ${rpBusy2 ? 'disabled' : ''}>2.4G</button>
    <button data-a="up:band:5" class="${band === 5 ? 'on' : ''}" ${rpBusy2 ? 'disabled' : ''}>5G</button>
  </div></div>
  <div class="nf-btns" style="margin-top:10px">
    <button class="pri" data-a="up:on" ${on || rpBusy2 ? 'disabled' : ''}>开启中继</button>
    <button data-a="up:off" ${!on || rpBusy2 ? 'disabled' : ''}>停止中继</button>
    <button data-a="up:scan" ${rpBusy2 ? 'disabled' : ''}>扫描附近 Wi-Fi</button>
  </div>
</div>
${portalCard}
<div class="nf-card">
  <h4>已保存网络</h4>
  ${savedRows ? `<div class="nf-list">${savedRows}</div>` : '<div class="nf-note">尚未保存任何网络。连过一次的 Wi-Fi 会自动记住，可在这里直接重连或删除。</div>'}
</div>
<div class="nf-card">
  <h4>附近的 Wi-Fi</h4>
  ${scanRows || ''}${scanRows2 || ''}
  ${(scanSaved.length || scanOther.length) ? '' : '<div class="nf-note">点上方「扫描附近 Wi-Fi」，扫描会用当前频段接管一次热点（约 3 秒）。</div>'}
</div>
<div class="nf-card">
  <h4>手动连接</h4>
  ${pickLine}
  <div class="nf-field"><label>SSID</label><input class="nf-input" id="nf_rpssid" placeholder="Wi-Fi 名称" value="${esc(rpPick ? (rpPick.ssid || hexToText(rpPick.hex)) : '')}"></div>
  <div class="nf-field"><label>加密方式</label><select class="nf-input" id="nf_rpsec">
    <option value="wpa2">WPA2 / WPA3（PSK）</option>
    <option value="open">开放（无密码）</option>
  </select></div>
  <div class="nf-field"><label>密码</label><input class="nf-input" id="nf_rppw" type="password" placeholder="开放网络留空"></div>
  <button class="pri" data-a="up:add" ${rpBusy2 ? 'disabled' : ''}>保存并连接</button>
</div>`
    }

    function htmlSig() {
        const g = S.go || {}
        const r = (v, unit) => v === '--' ? '--' : `<span class="nf-num">${esc(v)}</span> ${unit}`
        // 取数优先级按实采校准：NR 优先，LTE 仅作 NSA/4G 兜底
        const gRsrp = pick(g, 'Z5g_rsrp', 'nr5g_rsrp', 'lte_rsrp')
        const gRsrq = pick(g, 'nr_rsrq', 'nr5g_rsrq', 'lte_rsrq')
        const gSinr = pick(g, 'Nr_snr', 'nr5g_snr', 'lte_snr')
        const gRssi = pick(g, 'nr_rssi', 'nr5g_rssi', 'lte_rssi')
        const gBand = pick(g, 'Nr_bands')
        const gBw   = pick(g, 'Nr_bands_widths', 'Lte_bands_widths')
        const gFcn  = pick(g, 'Nr_fcn', 'lte_earfcn', 'Lte_fcn')
        const gPci  = pick(g, 'Nr_pci', 'nr5g_pci', 'lte_pci', 'Lte_pci')
        const net   = pick(g, 'network_type', 'net_select')
        const gProv = pick(g, 'network_provider_fullname', 'network_provider')
        // RSRP 配色：>= -90 好 / -90 ~ -100 一般 / < -100 差（0 与空视为无效）
        const rsrpNum = parseFloat(gRsrp)
        const rsrpCls = (!isFinite(rsrpNum) || rsrpNum === 0) ? '' : (rsrpNum >= -90 ? ' ok' : (rsrpNum >= -100 ? ' warn' : ' bad'))
        const rsrpChip = (gRsrp === '--' || !isFinite(rsrpNum) || rsrpNum === 0)
            ? '--'
            : `<span class="nf-chip${rsrpCls}">${esc(gRsrp)} dBm</span>`
        const wifi = wifiInfo || {}
        const ifs = wifi.ifs || []
        const wifiRows = ifs.map(w => {
            const ps = w.ps === 'on'
            return `<div class="nf-row"><span>${esc(w.if)} · 节能</span><div class="nf-seg"><button data-a="ps:${esc(w.if)}:on" class="${ps ? 'on' : ''}">开</button><button data-a="ps:${esc(w.if)}:off" class="${ps ? '' : 'on'}">关</button></div></div>`
        }).join('')
        const d24 = (wifi.d24 === '1' || wifi.m2g === '1')
        const d5g = (wifi.d5g === '1' || wifi.m5g === '1')
        // CA：先走 goform 的 lteca/ltecasig（见 SIG_GOFORM_CMD 注释），AT 仅作兜底
        const isNrCa = /NR|NSA/i.test(String(net)) && !/SA/i.test(String(net))
        const caCells = parseCaCells(pick(g, 'lteca', 'Lte_CA', 'lte_ca', 'lteca_info', 'ca_state'), isNrCa, pick(g, 'ltecasig', 'LteCaSig', 'ca_info'))
        const caAll = caCells.length ? caCells : (atResult || [])
        const caRows = caAll.map(c => `<div class="nf-kv"><span>${esc(c.band || '--')}${c.pci ? ' · PCI ' + esc(c.pci) : ''}</span><span class="nf-num">${esc(c.bw || '--')} MHz · ${esc(c.arfcn || '--')}${c.rsrp ? ' · ' + esc(c.rsrp) + ' dBm' : ''}</span></div>`).join('')
        const caSrc = caCells.length ? 'goform 实测' : (atResult && atResult.length ? 'AT 兜底' : '')
        const saMode = /SA/i.test(String(net)) && !/NSA/i.test(String(net))
        const cov = covName(wifi)
        return `
<div class="nf-card">
  <h4>蜂窝信号</h4>
  <div class="nf-grid">
    <div class="nf-cell"><div class="nf-kv"><span>RSRP</span><span>${rsrpChip}</span></div></div>
    <div class="nf-cell"><div class="nf-kv"><span>RSRQ</span><span>${r(gRsrq, 'dB')}</span></div></div>
    <div class="nf-cell"><div class="nf-kv"><span>SINR</span><span>${r(gSinr, 'dB')}</span></div></div>
    <div class="nf-cell"><div class="nf-kv"><span>RSSI</span><span>${r(gRssi, 'dBm')}</span></div></div>
    <div class="nf-cell"><div class="nf-kv"><span>频段</span><span class="nf-num">${esc(gBand)}</span></div></div>
    <div class="nf-cell"><div class="nf-kv"><span>带宽</span><span class="nf-num">${gBw === '--' ? '--' : esc(gBw) + ' MHz'}</span></div></div>
    <div class="nf-cell"><div class="nf-kv"><span>频点</span><span class="nf-num">${esc(gFcn)}</span></div></div>
    <div class="nf-cell"><div class="nf-kv"><span>PCI</span><span class="nf-num">${esc(gPci)}</span></div></div>
    <div class="nf-cell"><div class="nf-kv"><span>网络制式</span><span>${esc(net)}</span></div></div>
    <div class="nf-cell"><div class="nf-kv"><span>运营商</span><span>${esc(gProv)}</span></div></div>
  </div>
</div>
<div class="nf-card">
  <h4>载波聚合${caSrc ? ' · ' + caSrc : ''}</h4>
  ${caRows ? `<div class="nf-list">${caRows}</div>` : `<div class="nf-note">${saMode
        ? '当前 5G SA 驻留：这款固件只在 LTE / NSA 下上报 CA 分量（AT+ZCAINFO? 也回「CA Info only available on LTE」），切到 LTE 后这里会自动出数。'
        : '未读到聚合分量（未发生聚合，或固件没有上报）。'}</div>`}
  <div class="nf-btns" style="margin-top:8px"><button data-a="at:ca" ${atBusy ? 'disabled' : ''}>${atBusy ? '读取中…' : 'AT 兜底读取'}</button></div>
  ${atNote ? `<div class="nf-note warn">${esc(atNote)}</div>` : ''}
</div>
<div class="nf-card">
  <h4>Wi-Fi 频段 · 功率 · 节能</h4>
  <div class="nf-row"><span>2.4G 频段</span><div class="nf-seg"><button data-a="band:wifi0:0" class="${d24 === false ? 'on' : ''}">开</button><button data-a="band:wifi0:1" class="${d24 === true ? 'on' : ''}">关</button></div></div>
  <div class="nf-row"><span>5G 频段</span><div class="nf-seg"><button data-a="band:wifi1:0" class="${d5g === false ? 'on' : ''}">开</button><button data-a="band:wifi1:1" class="${d5g === true ? 'on' : ''}">关</button></div></div>
  <div class="nf-row"><span>功率模式 · ${esc(cov)}</span>
    <div class="nf-seg"><button data-a="cov:near" class="${cov === '近距' ? 'on' : ''}">近距</button><button data-a="cov:standard" class="${cov === '标准' ? 'on' : ''}">标准</button><button data-a="cov:wall" class="${cov === '穿墙' ? 'on' : ''}">穿墙</button></div>
  </div>
  ${wifiRows || '<div class="nf-note">未发现 Wi-Fi 接口</div>'}
</div>`
    }

    // ==================================================================
    // 遥望（mihomo）二级菜单
    // 一级 tab：本机 / Wi-Fi 中继 / 信号监控 / 遥望 / 面板
    // 遥望下二级：总览 / 节点 / 分流 / 连接 / 订阅 / 配置 / 数据 / 日志 / 安装
    // 节点页下还有三级：选中某个代理组后展开该组节点列表
    // 功能面对齐「小海关增强版」+「猫猫 Mihomo 透明代理」两个参考插件
    // ==================================================================
    const YW_SUBS = [
        // 猫猫式主导航：配置、数据、规则、内核管理收进“高级”，避免页面拥挤。
        ['ov', '总览'], ['sub', '机场订阅'], ['node', '节点'], ['dev', '设备'],
        ['conn', '连接'], ['log', '日志'], ['adv', '高级']
    ]
    let ywTab = 'ov', ywAdvTab = 'cfg', ywGroup = '', ywBusy2 = false, ywShowHidden = false
    const ywOpenGroups = new Set()
    let YW = {}                                  // mihomo API 数据缓存
    const jparse = s => {
        const text = String(s || '').trim()
        try { return JSON.parse(text) } catch (e) {}
        // run_shell 的 stdout 在部分 UFI 固件上会被 wrapper 重复一遍；只取第一行完整 JSON，
        // 不能把重复 JSON 直接 JSON.parse，否则流量/节点页会退回空态。
        const line = text.split(/\r?\n/).map(x => x.trim()).find(x => /^\{.*\}$/.test(x))
        try { return line ? JSON.parse(line) : null } catch (e) { return null }
    }
    const fsz = n => { n = +n || 0; return n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : n > 1024 ? (n / 1024).toFixed(1) + ' KB' : n + ' B' }
    const fmts = n => { n = +n || 0; return n > 1073741824 ? (n / 1073741824).toFixed(2) + ' GB' : n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : n > 1024 ? (n / 1024).toFixed(1) + ' KB' : n + ' B' }
    const dclr = d => (!d || d <= 0) ? 'mut' : (d < 300 ? 'ok' : d < 800 ? 'warn' : 'bad')

    const YW_LABELS = Object.fromEntries(YW_SUBS)
    const ywSubBar = () => `<div class="nf-yw-tabs">${YW_SUBS.map(([k, t]) =>
        `<button data-a="yw:${k}" class="${ywTab === k ? 'on' : ''}" ${ywBusy2 && k !== ywTab ? 'disabled' : ''}>${esc(t)}</button>`).join('')}</div>`

    function ywPage(title, desc, body, status) {
        return `<div class="nf-yw-page"><div class="nf-yw-head"><div><div class="title">${esc(title)}</div><div class="sub">${esc(desc || '')}</div></div>${status || ''}</div>${body}</div>`
    }

    function ywContext() {
        const run = YW.run === '1', tun = YW.tun === '1'
        const mode = { rule: '规则', global: '全局', direct: '直连' }[YW.mode] || '--'
        return `<div class="nf-yw-context"><div class="nf-yw-context-top"><div><div class="nf-yw-context-title">遥望 · Mihomo</div><div class="nf-yw-context-meta">${run ? '内核运行中' : '内核未运行'} · ${tun ? 'TUN 已就绪' : 'TUN 未就绪'} · ${esc(mode)}</div></div><span class="nf-chip ${run && tun ? 'ok' : run ? 'warn' : 'bad'}">${run ? (tun ? '运行正常' : '需检查') : '已停止'}</span></div><div class="nf-yw-context-actions"><button class="pri" data-a="mm:start" ${run || mmBusy ? 'disabled' : ''}>启动</button><button data-a="mm:stop" ${!run || mmBusy ? 'disabled' : ''}>停止</button><button data-a="mm:restart" ${mmBusy ? 'disabled' : ''}>重启</button><button data-a="yw:reload" ${!run || mmBusy ? 'disabled' : ''}>重载配置</button><button data-a="mm:reload-ipset" ${!run || mmBusy ? 'disabled' : ''}>重载路由</button><button data-a="yw:refresh">刷新状态</button></div></div>`
    }

    function ywStatusChip() {
        const run = YW.run === '1', tun = YW.tun === '1'
        return `<span class="nf-chip ${run && tun ? 'ok' : run ? 'warn' : 'bad'}">${run ? (tun ? '运行中' : 'TUN 未就绪') : '已停止'}</span>`
    }

    // 子页只负责标题；全局上下文卡在 htmlYaowang 中统一渲染一次。
    function ywTopBar() {
        const desc = {
            ov: '运行状态、核心信息与透明代理概览', node: '按代理组选择节点并测速',
            dev: '查看接入设备的活动连接来源', conn: '查看和管理实时连接',
            sub: '机场订阅管理与节点更新', log: '查看 Mihomo 运行日志',
            adv: '配置、数据、规则与内核管理'
        }[ywTab] || 'Mihomo 透明代理控制台'
        // 状态只在公共上下文卡呈现；各子页头不再重复同一状态 Chip。
        return `<div class="nf-yw-head"><div><div class="title">${esc(YW_LABELS[ywTab] || '遥望')}</div><div class="sub">${desc}</div></div></div>${ywTab === 'adv' ? ywAdvancedBar() : ''}`
    }

    function ywOv() {
        const auto = S.mmauto === '1'
        const ports = YW.ports || {}
        const tun = YW.tun === '1'
        const pv = (YW.providers || {}).providers || {}, providerCount = Object.keys(pv).length
        const groupCount = Object.keys(YW.groups || {}).length
        const connCount = ((YW.conns || {}).connections || []).length
        const stats = `<div class="nf-yw-stats"><div class="nf-yw-stat"><div class="v">${esc(YW.ver || '--')}</div><div class="k">内核版本</div></div><div class="nf-yw-stat"><div class="v">${providerCount}</div><div class="k">订阅提供者</div></div><div class="nf-yw-stat"><div class="v">${groupCount}</div><div class="k">代理组</div></div><div class="nf-yw-stat"><div class="v">${connCount}</div><div class="k">活动连接</div></div></div>`
        const portsCard = `<div class="nf-yw-card"><div class="nf-yw-card-head"><div class="nf-yw-card-title">运行概览</div>${ywStatusChip()}</div>${stats}</div>`
        const endpoint = `<div class="nf-yw-card"><div class="nf-yw-card-head"><div class="nf-yw-card-title">端口与接口</div></div><div class="nf-yw-row"><div class="nf-yw-row-main"><div class="nf-yw-row-title">混合端口 <span class="nf-num">${esc(ports['mixed-port'] || '--')}</span></div><div class="nf-yw-row-meta">手动代理端口 · 允许局域网：${String(ports['allow-lan']) === 'true' ? '是' : '否'}</div></div></div><div class="nf-yw-row"><div class="nf-yw-row-main"><div class="nf-yw-row-title">透明代理端口</div><div class="nf-yw-row-meta">redir ${esc(ports['redir-port'] || '--')} · TProxy ${esc(ports['tproxy-port'] || '--')} · 控制 ${esc(ports['external-controller'] || '--')}</div></div></div></div>`
        const modeCard = `<div class="nf-yw-card"><div class="nf-yw-card-head"><div><div class="nf-yw-card-title">代理模式</div></div><span class="nf-chip acc">${esc(({ rule: '规则', global: '全局', direct: '直连' })[YW.mode] || '--')}</span></div><div class="nf-seg"><button data-a="ywmode:rule" class="${YW.mode === 'rule' ? 'on' : ''}">规则</button><button data-a="ywmode:global" class="${YW.mode === 'global' ? 'on' : ''}">全局</button><button data-a="ywmode:direct" class="${YW.mode === 'direct' ? 'on' : ''}">直连</button></div></div>`
        const settings = `<div class="nf-yw-card"><div class="nf-yw-card-head"><div class="nf-yw-card-title">运行设置</div></div><div class="nf-yw-row"><div class="nf-yw-row-main"><div><div class="nf-yw-row-title">开机自动启动</div><div class="nf-yw-row-meta">网络就绪后延迟拉起，状态保存在 devui.conf。</div></div><div class="nf-seg"><button data-a="mmauto:1" class="${auto ? 'on' : ''}">开启</button><button data-a="mmauto:0" class="${auto ? '' : 'on'}">关闭</button></div></div></div><div class="nf-yw-row"><div class="nf-yw-row-main"><div><div class="nf-yw-row-title">恢复默认配置</div><div class="nf-yw-row-meta">现网配置先备份，config.yaml.default 不会被修改。</div></div><button class="danger" data-a="mm:restore" ${mmBusy ? 'disabled' : ''}>恢复默认</button></div></div></div>`
        const detail = `<div class="nf-yw-card"><div class="nf-yw-card-head"><div class="nf-yw-card-title">遥望控制信息</div><span class="nf-chip mut">本机回环 API</span></div><div class="nf-kv"><span>内核目录</span><span class="nf-num">/data/plugins/mihomo</span></div><div class="nf-kv"><span>控制接口</span><span class="nf-num">${esc(ports['external-controller'] || '127.0.0.1:9090')}</span></div><div class="nf-kv"><span>透明代理</span><span>${tun ? '<span class="nf-chip ok">TUN 已就绪</span>' : '<span class="nf-chip warn">等待 TUN</span>'}</span></div></div>`
        return ywTopBar() + portsCard + modeCard + endpoint + detail + settings
    }

    // 节点：二级「节点」→ 分组卡片（猫猫/9090 风格：头部一屏显示组名+类型+当前节点，
    // 点当前节点展开整组节点网格，点测速跑全组；组按 Selector/自动 分两节展示）
    function ywNode() {
        const g = YW.groups || {}
        const hiddenNames = new Set(['DIRECT', 'REJECT', 'REJECT-DROP', 'PASS', 'PASS-RULE', 'COMPATIBLE', 'GLOBAL', '⛔️ 拒绝连接', '🇨🇳 大陆', '🎰 DNS_Hijack'])
        const allGroups = Object.keys(g).filter(n => {
            const p = g[n] || {}
            return Array.isArray(p.all) && p.all.length && !hiddenNames.has(n) && !['Direct', 'Reject', 'Dns', 'Pass', 'PassRule', 'Compatible'].includes(p.type)
        })
        const visible = allGroups.filter(n => ywShowHidden || !(g[n] || {}).hidden)
        const hiddenCount = allGroups.length - visible.length
        if (!visible.length) return ywTopBar() + '<div class="nf-yw-card"><div class="nf-yw-empty">遥望未运行或尚未读取到可选代理组。刷新后会重新读取节点。</div></div>'

        const TYPE_CN = { Selector: '手动选择', URLTest: '自动测速', Fallback: '故障转移', LoadBalance: '负载均衡', Relay: '链式' }
        const sortNodes = (names, now) => names.slice().sort((a, b) => (b === now ? 1 : 0) - (a === now ? 1 : 0))
        const cardOf = name => {
            const group = g[name] || {}, open = ywOpenGroups.has(name), current = group.now || '', nodes = sortNodes(group.all || [], current).slice(0, 120)
            const currentNode = g[current] || {}
            const currentDelay = (YW.delay && YW.delay[current]) || (currentNode.history && currentNode.history.length ? currentNode.history[currentNode.history.length - 1].delay : 0)
            const nodeGrid = nodes.map(nodeName => {
                const node = g[nodeName] || {}, chosen = nodeName === current
                const delay = (YW.delay && YW.delay[nodeName]) || (node.history && node.history.length ? node.history[node.history.length - 1].delay : 0)
                return `<div class="nf-yw-node ${group.type === 'Selector' ? 'selectable' : ''} ${chosen ? 'current' : ''}"><button class="nf-yw-node-info" data-a="ywsel:${b64e(name)}:${b64e(nodeName)}" ${group.type !== 'Selector' || chosen || mmBusy ? 'disabled' : ''}><span class="nf-yw-node-name">${esc(nodeName)}${chosen ? ' · 当前' : ''}</span><span class="nf-yw-node-meta">${esc(node.type || '节点')}${node.udp ? ' · UDP' : ''}</span></button><button class="nf-yw-node-test ${dclr(delay)}" data-a="ywdelaynode:${b64e(nodeName)}" ${mmBusy ? 'disabled' : ''}>${delay ? esc(delay + ' ms') : node.alive === false ? '超时' : '测速'}</button></div>`
            }).join('')
            return `<div class="nf-yw-group ${open ? 'is-open' : ''}"><div class="nf-yw-group-head"><button class="nf-yw-group-toggle" data-a="ywtog:${b64e(name)}"><span class="arrow">${open ? '▾' : '▸'}</span><span class="nf-yw-group-name">${esc(name)}</span><span class="nf-yw-group-type">${esc(TYPE_CN[group.type] || group.type || '代理组')} · ${(group.all || []).length} 项</span></button><button data-a="ywdelay:${b64e(name)}" ${mmBusy ? 'disabled' : ''}>${mmBusy ? '测速中…' : '测速全部'}</button></div><button class="nf-yw-group-current" data-a="ywtog:${b64e(name)}"><span class="name">${esc(current || '--')}</span><span class="nf-chip ${dclr(currentDelay)}">${currentDelay ? esc(currentDelay + ' ms') : '未测速'}</span></button>${open ? `<div class="nf-yw-node-grid">${nodeGrid}</div>${nodes.length < (group.all || []).length ? `<div class="nf-yw-group-foot">为保持流畅，仅显示前 120 个节点（共 ${(group.all || []).length} 个）。</div>` : ''}${group.type !== 'Selector' ? '<div class="nf-yw-group-foot">此组由内核自动选择节点，不能手动切换。</div>' : ''}` : ''}</div>`
        }
        const selectors = visible.filter(n => (g[n] || {}).type === 'Selector')
        const autos = visible.filter(n => (g[n] || {}).type !== 'Selector')
        const section = (title, list) => list.length ? `<div class="nf-yw-sec-title">${title}<span>${list.length} 组</span></div>` + list.map(cardOf).join('') : ''
        const hiddenToggle = hiddenCount ? `<button data-a="yw:hidden">${ywShowHidden ? '隐藏' : '显示'} ${hiddenCount} 个辅助分组</button>` : ''
        const mode = `<div class="nf-yw-card"><div class="nf-yw-card-head"><div class="nf-yw-card-title">代理模式</div><span class="nf-chip acc">${esc(({ rule: '规则', global: '全局', direct: '直连' })[YW.mode] || '--')}</span></div><div class="nf-seg"><button data-a="ywmode:rule" class="${YW.mode === 'rule' ? 'on' : ''}">规则</button><button data-a="ywmode:global" class="${YW.mode === 'global' ? 'on' : ''}">全局</button><button data-a="ywmode:direct" class="${YW.mode === 'direct' ? 'on' : ''}">直连</button></div></div>`
        return ywTopBar() + `<div class="nf-yw-card"><div class="nf-yw-card-head"><div><div class="nf-yw-card-title">代理组</div></div><span class="nf-chip mut">${visible.length} 组 · ${allGroups.reduce((n, x) => n + (g[x].all || []).length, 0)} 项</span></div><div class="nf-yw-groups">${section('手动选择', selectors)}${section('自动选择', autos)}</div><div class="nf-btns" style="margin-top:12px">${hiddenToggle}</div></div>${mode}`
    }

    // 分流：当前生效规则链（对齐小海关「当前生效分流」）
    function ywRule() {
        const rules = (YW.rules || {}).rules || []
        if (!rules.length) return ywTopBar() + '<div class="nf-yw-card"><div class="nf-yw-empty">未读取到规则。刷新后会重新获取当前生效分流。</div></div>'
        const rows = rules.slice(0, 120).map(r => {
            const hit = r.hitCount || 0
            return `<div class="nf-yw-row"><div class="nf-yw-row-main"><div><div class="nf-yw-row-title">${esc(r.type)} · ${esc(r.payload)}</div><div class="nf-yw-row-meta">→ ${esc(r.proxy)} · 命中 <span class="nf-num">${hit}</span>${r.extra && r.extra.disabled ? ' · <span class="nf-chip warn">已禁用</span>' : ''}</div></div></div></div>`
        }).join('')
        const m = YW.rules && YW.rules.mode
        return ywTopBar() + `<div class="nf-yw-card"><div class="nf-yw-card-head"><div class="nf-yw-card-title">当前生效分流</div><span class="nf-chip mut">${rules.length} 条</span></div><div class="nf-yw-card-desc">${m ? '匹配模式：' + esc(m) : ''}</div><div>${rows}</div>${rules.length > 120 ? '<div class="nf-yw-card-desc" style="margin-top:9px">为保持页面流畅，仅显示前 120 条。</div>' : ''}</div>`
    }

    // 连接：实时连接与进程（对齐小海关「接入设备」+ mihomo /connections）
    function ywConn() {
        const cs = (YW.conns || {}).connections || []
        const needle = String(YW.connFilter || '').trim().toLowerCase()
        const filtered = cs.filter(c => {
            if (!needle) return true
            const md = c.metadata || {}
            return [md.host, md.destinationIP, md.sourceIP, md.network, ...(c.chains || [])].some(v => String(v || '').toLowerCase().includes(needle))
        }).sort((a, b) => Date.parse(b.start || 0) - Date.parse(a.start || 0))
        const rows = filtered.slice(0, 100).map(c => {
            const md = c.metadata || {}
            const ch = (c.chains || []).slice(-1)[0] || ''
            return `<div class="nf-yw-row"><div class="nf-yw-row-main"><div><div class="nf-yw-row-title">${esc(md.host || md.destinationIP || '?')}</div><div class="nf-yw-row-meta">${esc(md.network || '')} · ${esc(md.sourceIP || '')} → ${esc(md.destinationIP || '')}:${esc(md.destinationPort || '')} · ${esc(ch)}</div></div><div class="nf-yw-row-actions"><button data-a="ywkill:${esc(c.id)}">断开</button></div></div></div>`
        }).join('') || '<div class="nf-note">没有匹配的活动连接</div>'
        const t = YW.conns || {}, pause = YW.connPaused === true
        return ywTopBar() + `<div class="nf-yw-card"><div class="nf-yw-card-head"><div><div class="nf-yw-card-title">活动连接</div><div class="nf-yw-card-desc">${cs.length} 条 · ↑ ${esc(fmts(t.uploadTotal))} · ↓ ${esc(fmts(t.downloadTotal))}</div></div><div class="nf-yw-row-actions"><button data-a="ywconn:pause">${pause ? '继续刷新' : '暂停刷新'}</button><button class="danger" data-a="ywkill:">全部断开</button></div></div><input id="nf_yw_conn_filter" class="nf-input" type="search" autocomplete="off" placeholder="按域名、IP、来源或代理筛选" value="${esc(YW.connFilter || '')}" data-a="ywconn:filter"><div>${rows}</div>${filtered.length > 100 ? `<div class="nf-yw-card-desc" style="margin-top:9px">当前匹配 ${filtered.length} 条，为保持页面流畅显示前 100 条。</div>` : ''}</div>`
    }

    // 设备：沿用猫猫插件的设备页节奏，但只展示 Mihomo 实际连接来源，绝不伪造 clients。
    // 拉黑 = iptables 自建 ywblock 链（挂在 forwarding_rule 首位）DROP 来源 IP；
    // 条目持久化到 mihomo 目录 blocked.txt，mm.sh start / 防火墙重启后自动恢复。
    const MM_BLOCK_LIST = `B=/data/plugins/mihomo
iptables -L ywblock -n 2>/dev/null | awk '/^DROP/{print $4}'
touch $B/blocked.txt
cat $B/blocked.txt
true`
    function ywDevices() {
        const cs = (YW.conns || {}).connections || [], groups = new Map()
        cs.forEach(c => {
            const m = c.metadata || {}, ip = m.sourceIP || m.source || '未知来源'
            const row = groups.get(ip) || { ip, count: 0, up: 0, down: 0, hosts:[] }
            row.count++; row.up += Number(c.upload || 0); row.down += Number(c.download || 0)
            const host = m.host || m.destinationIP || ''
            if (host && !row.hosts.includes(host) && row.hosts.length < 4) row.hosts.push(host)
            groups.set(ip, row)
        })
        const blocked = new Set(YW.blockList || [])
        const rows = [...groups.values()].sort((a, b) => b.count - a.count).map(d => {
            const isBlocked = blocked.has(d.ip)
            return '<div class="nf-yw-device"><div class="nf-yw-device-top"><div><div class="nf-yw-row-title">' + esc(d.ip) + '</div><div class="nf-yw-row-meta">' + d.count + ' 条活动连接 · ↓ ' + esc(fmts(d.down)) + ' · ↑ ' + esc(fmts(d.up)) + (isBlocked ? ' · <span class="nf-chip bad">已拉黑</span>' : '') + '</div></div><div class="nf-yw-row-actions"><button class="' + (isBlocked ? '' : 'danger') + '" data-a="ywblk:' + esc(d.ip) + '">' + (isBlocked ? '解禁' : '拉黑') + '</button></div></div>' + (d.hosts.length ? '<div class="nf-yw-device-hosts">' + d.hosts.map(esc).join(' · ') + '</div>' : '') + '</div>'
        }).join('')
        const blockedCount = blocked.size
        return ywTopBar() + '<div class="nf-yw-card"><div class="nf-yw-card-head"><div><div class="nf-yw-card-title">接入设备</div></div><span class="nf-chip mut">' + groups.size + ' 台' + (blockedCount ? ' · ' + blockedCount + ' 已拉黑' : '') + '</span></div>' + (rows || '<div class="nf-yw-empty">当前没有活动连接，设备会在产生代理流量后显示。</div>') + '</div>'
    }

    function ywAdvancedBar() {
        const tabs = [['cfg', '配置'], ['data', '数据'], ['rule', '分流规则'], ['inst', '内核与运行']]
        return '<div class="nf-yw-advanced">' + tabs.map(([k, t]) => '<button data-a="ywa:' + k + '" class="' + (ywAdvTab === k ? 'on' : '') + '">' + t + '</button>').join('') + '</div>'
    }
    function ywAdv() {
        // 子页本身含统一页头；ywTopBar 会在高级页头后插入高级分段导航。
        return ywAdvTab === 'data' ? ywData() : ywAdvTab === 'rule' ? ywRule() : ywAdvTab === 'inst' ? ywInst() : ywCfg()
    }

    // 订阅：编辑 config.yaml 中的机场订阅 provider（默认配置模板完全只读）
    function parseSubProviders(text) {
        const lines = String(text || '').replace(/\r/g, '').split('\n')
        const start = lines.findIndex(l => /^proxy-providers:\s*(?:#.*)?$/.test(l))
        if (start < 0) return[]
        let end = lines.findIndex((l, i) => i > start && /^[^\s#][^:]*:\s*(?:#.*)?$/.test(l))
        if (end < 0) end = lines.length
        const out =[]
        for (let i = start + 1; i < end; i++) {
            const m = lines[i].match(/^  ([^\s:#][^:]*):\s*(?:#.*)?$/)
            if (!m) continue
            const name = m[1].trim()
            if (!/^机场(?:订阅)?[123]$/.test(name)) continue
            let url = ''
            for (let j = i + 1; j < end && !/^  [^\s:#][^:]*:\s*(?:#.*)?$/.test(lines[j]); j++) {
                const u = lines[j].match(/^\s{4}url:\s*(.*?)\s*(?:#.*)?$/)
                if (u) {
                    const v = u[1].trim()
                    try { url = v.startsWith('"') ? JSON.parse(v) : v.startsWith("'") ? v.slice(1, -1).replace(/''/g, "'") : v } catch (e) { url = v.replace(/^['"]|['"]$/g, '') }
                    break
                }
            }
            out[+(name.match(/[123]$/)[0])] = { name, url }
        }
        return out
    }
    function updateSubConfig(text, slots) {
        const lines = String(text || '').replace(/\r/g, '').split('\n')
        const start = lines.findIndex(l => /^proxy-providers:\s*(?:#.*)?$/.test(l))
        if (start < 0) throw new Error('config.yaml 缺少 proxy-providers: 段，未修改配置')
        let end = lines.findIndex((l, i) => i > start && /^[^\s#][^:]*:\s*(?:#.*)?$/.test(l))
        if (end < 0) throw new Error('proxy-providers 段缺少后续顶层配置边界，未修改配置')
        const existing =[]
        for (let i = start + 1; i < end; i++) {
            const m = lines[i].match(/^  ([^\s:#][^:]*):\s*(?:#.*)?$/)
            if (m) existing.push({ name: m[1].trim(), start: i })
        }
        const oldBlocks = new Map()
        existing.forEach((item, idx) => oldBlocks.set(item.name, lines.slice(item.start, idx + 1 < existing.length ? existing[idx + 1].start : end)))
        const managed = existing.filter(x => /^机场(?:订阅)?[123]$/.test(x.name)).map(x => x.name)
        const chosen =[]
        for (let i = 1; i <= 3; i++) {
            const slot = slots[i] || {}, old = managed.find(n => +n.match(/[123]$/)[0] === i)
            if (!String(slot.url || '').trim()) continue
            const name = old || '机场' + i
            chosen.push({ name, url: String(slot.url).trim() })
        }
        const keepNames = existing.map(x => x.name).filter(n => !/^机场(?:订阅)?[123]$/.test(n))
        const allNames = keepNames.concat(chosen.map(x => x.name))
        const blocks = existing.filter(x => !/^机场(?:订阅)?[123]$/.test(x.name)).map(x => oldBlocks.get(x.name))
        chosen.forEach(x => {
            const prefix = JSON.stringify(x.name)
            blocks.push([`  ${x.name}:`, '    <<: *p', '    override:', `      additional-prefix: ${prefix}`, `    url: ${JSON.stringify(x.url)}`, `    path: ./proxy_providers/${x.name}.yaml`])
        })
        const providerLines = blocks.flat()
        const result = lines.slice(0, start + 1).concat(providerLines, lines.slice(end))
        const setAnchorUse = anchor => {
            const a = result.findIndex(l => new RegExp('^' + anchor + ':\\s*&' + anchor + '\\b').test(l))
            if (a < 0) return
            let b = result.findIndex((l, i) => i > a && /^[^\s#][^:]*:\s*(?:#.*)?$/.test(l))
            if (b < 0) b = result.length
            const u = result.findIndex((l, i) => i > a && i < b && /^  use:\s*$/.test(l))
            if (u < 0) return
            let ue = u + 1
            while (ue < b && /^\s+-\s+/.test(result[ue])) ue++
            result.splice(u + 1, ue - u - 1, ...allNames.map(n => '    - ' + n))
        }
        setAnchorUse('A'); setAnchorUse('All')
        return result.join('\n')
    }

    // 订阅：机场订阅地址管理；保存只改当前 config.yaml 的 proxy-providers 和对应共享锚点。
    function ywSub() {
        const pv = (YW.providers || {}).providers || {}
        const slots = YW.subDefs ||[]
        const rows = [1, 2, 3].map(i => {
            const s = slots[i] || {}, name = s.name || ('机场' + i), p = pv[name] || pv['机场订阅' + i] || {}
            const cnt = Number(p._count != null ? p._count : (p.proxies || []).length)
            const up = p.updatedAt ? String(p.updatedAt).replace('T', ' ').slice(0, 19) : '--'
            const info = p.subscriptionInfo, used = info && info.Total != null ? `${fmts((info.Upload || 0) + (info.Download || 0))} / ${fmts(info.Total)}` : '--'
            const exp = info && info.Expire ? new Date(info.Expire * 1000).toISOString().slice(0, 10) : '--'
            const configured = !!s.url, usage = info && info.Total > 0 ? Math.min(100, ((info.Upload || 0) + (info.Download || 0)) / info.Total * 100) : 0
            let host = ''
            try { host = new URL(s.url).host } catch (e) { host = configured ? '订阅地址已保存' : '' }
            return configured ? `<div class="nf-yw-card"><div class="nf-yw-row-main"><div><div class="nf-yw-row-title">机场订阅${i} <span class="nf-chip ${cnt ? 'ok' : 'warn'}">${cnt ? cnt + ' 个节点' : '未下载'}</span></div><div class="nf-yw-row-url">${esc(host)}</div><div class="nf-yw-row-meta">${esc(up)}${used !== '--' ? ' · 用量 ' + esc(used) : ''}${exp !== '--' ? ' · 到期 ' + esc(exp) : ''}</div></div><div class="nf-yw-row-actions"><button class="pri" data-a="ywsub:update:${i}" ${mmBusy ? 'disabled' : ''}>更新</button><button data-a="ywsub:edit:${i}" ${mmBusy ? 'disabled' : ''}>编辑</button><button class="danger" data-a="ywsub:clear:${i}" ${mmBusy ? 'disabled' : ''}>删除</button></div></div>${usage ? `<div class="nf-yw-meter"><i style="width:${usage.toFixed(1)}%"></i></div>` : ''}${YW.subEdit === i ? `<div class="nf-yw-editor"><div class="nf-yw-editor-title">编辑机场订阅${i}</div><div class="nf-field"><label for="nf_sub_url_${i}">订阅链接</label><input id="nf_sub_url_${i}" class="nf-input" type="url" autocomplete="off" spellcheck="false" placeholder="https://服务商提供的 Clash / Mihomo YAML 链接" value="${esc(s.url || '')}"></div><div class="nf-yw-row-actions" style="justify-content:flex-start"><button class="pri" data-a="ywsub:save:${i}" ${mmBusy ? 'disabled' : ''}>保存并检查配置</button><button data-a="ywsub:cancel">取消</button></div></div>` : ''}</div>` : `<div class="nf-yw-card"><div class="nf-yw-row-main"><div><div class="nf-yw-row-title">机场订阅${i}</div><div class="nf-yw-row-meta">空位置 · 添加服务商提供的 Clash / Mihomo YAML 链接。</div></div><div class="nf-yw-row-actions"><button data-a="ywsub:edit:${i}" ${mmBusy || YW.subEdit ? 'disabled' : ''}>添加订阅</button></div></div>${YW.subEdit === i ? `<div class="nf-yw-editor"><div class="nf-yw-editor-title">添加机场订阅${i}</div><div class="nf-field"><label for="nf_sub_url_${i}">订阅链接</label><input id="nf_sub_url_${i}" class="nf-input" type="url" autocomplete="off" spellcheck="false" placeholder="https://服务商提供的 Clash / Mihomo YAML 链接" value=""></div><div class="nf-yw-row-actions" style="justify-content:flex-start"><button class="pri" data-a="ywsub:save:${i}" ${mmBusy ? 'disabled' : ''}>保存并获取节点</button><button data-a="ywsub:cancel">取消</button></div></div>` : ''}</div>`
        }).join('')
        const count = slots.filter(s => s && s.url).length
        return ywTopBar() + `<div class="nf-yw-card"><div class="nf-yw-card-head"><div class="nf-yw-card-title">机场订阅</div><span class="nf-chip mut">${count} / 3</span></div><div class="nf-yw-card-desc">地址仅显示域名；保存前自动备份并校验。</div></div>${rows}`
    }

    // 配置：编辑 / 测试 / 保存 / 热重载（对齐猫猫 config 页）
    function ywCfg() {
        const cfg = YW.cfgText || ''
        return ywTopBar() + `<div class="nf-yw-card">
  <div class="nf-btns">
    <button data-a="ywcfg:load" ${ywBusy2 ? 'disabled' : ''}>读取</button>
    <button data-a="ywcfg:test" ${mmBusy ? 'disabled' : ''}>测试</button>
    <button class="pri" data-a="ywcfg:save" ${mmBusy ? 'disabled' : ''}>保存并热重载</button>
    <button data-a="yw:reload" ${mmBusy ? 'disabled' : ''}>仅热重载</button>
  </div>
  <textarea id="nf_cfg_e" class="nf-input" style="height:46vh;font-family:Consolas,Monaco,monospace;font-size:12px;line-height:1.55" spellcheck="false">${esc(cfg)}</textarea>
  ${YW.cfgMsg ? `<div class="nf-pre ${YW.cfgBad ? 'bad' : ''}">${esc(YW.cfgMsg)}</div>` : ''}
</div>`
    }

    // 数据：地理数据 / 内核版本 / 目录文件（对齐猫猫「数据更新」页）
    function ywData() {
        const files = YW.files || []
        const rows = files.map(f => {
            const ok = f.size !== '-' && +f.size > 0
            return `<div class="nf-item"><div><div class="t">${esc(f.name)}</div><div class="s">${ok ? fsz(f.size) : '缺失'} · ${esc(f.mt || '--')}</div></div>
              ${ok ? '<span class="nf-chip ok">就绪</span>' : '<span class="nf-chip bad">缺失</span>'}</div>`
        }).join('') || '<div class="nf-note">点「刷新」读取目录状态</div>'
        return ywTopBar() + `<div class="nf-yw-card">
  <div class="nf-yw-card-head"><div class="nf-yw-card-title">内核与数据</div><span class="nf-chip mut">${esc(YW.binVer || '未安装')}</span></div>
  <div class="nf-kv"><span>数据版本</span><span class="nf-num">${esc(YW.dataVer || '--')}</span></div>
  <div class="nf-kv"><span>控制面板 UI</span><span>${YW.ui ? '<span class="nf-chip ok">已安装</span>' : '<span class="nf-chip bad">未安装</span>'}</span></div>
  <div class="nf-list" style="max-height:none">${rows}</div>
</div>
<div class="nf-yw-card">
  <div class="nf-yw-card-head"><div class="nf-yw-card-title">安装目录</div></div>
  <div class="nf-kv"><span>遥望目录</span><span class="nf-num">/data/plugins/mihomo</span></div>
  <div class="nf-kv"><span>日志</span><span class="nf-num">${esc(YW.logMt || '--')}</span></div>
</div>`
    }

    // 日志：mihomo 运行日志（对齐猫猫「日志管理」+ 小海关日志页）
    function ywLog() {
        const lv = YW.logLevel || 'info'
        const levels = [['debug', 'DEBUG'], ['info', 'INFO'], ['warning', 'WARN'], ['error', 'ERROR'], ['silent', '静默']]
        return ywTopBar() + `<div class="nf-yw-card">
  <div class="nf-yw-card-head"><div class="nf-yw-card-title">运行日志</div><span class="nf-chip mut">mihomo</span></div>
  <div class="nf-yw-advanced">${levels.map(([v, t]) => `<button data-a="ywlog:${v}" class="${lv === v ? 'on' : ''}">${t}</button>`).join('')}</div>
  <div class="nf-btns">
    <button data-a="ywlog:api" ${ywBusy2 ? 'disabled' : ''}>实时日志（API）</button>
    <button data-a="ywlog:file" ${ywBusy2 ? 'disabled' : ''}>文件尾部（mm.sh）</button>
    <button data-a="ywlog:clear">清空显示</button>
  </div>
  ${YW.logText ? `<div class="nf-pre">${esc(YW.logText)}</div>` : '<div class="nf-yw-empty">选择日志来源后加载快照</div>'}
</div>`
    }

    // 安装：内核 / 自启 / 卸载（对齐猫猫 install 页）
    function ywInst() {
        const cloud = YW.cloudVer || ''
        const local = (YW.binVer.match(/v[0-9]+\.[0-9]+\.[0-9]+/) || [''])[0]
        const updateChip = !cloud ? '<span class="nf-chip mut">未检查</span>' : cloud === local ? '<span class="nf-chip ok">已是最新</span>' : `<span class="nf-chip warn">可更新 → ${esc(cloud)}</span>`
        return ywTopBar() + `<div class="nf-yw-card">
  <div class="nf-yw-card-head"><div class="nf-yw-card-title">内核管理</div>${updateChip}</div>
  <div class="nf-kv"><span>已装版本</span><span><b>${esc(YW.binVer || '未安装')}</b></span></div>
  <div class="nf-kv"><span>远端最新</span><span>${cloud ? esc(cloud) : '点「检查更新」获取'}</span></div>
  <div class="nf-kv"><span>安装目录</span><span class="nf-num">/data/plugins/mihomo</span></div>
  <div class="nf-btns" style="margin-top:8px">
    <button data-a="mm:install" ${mmBusy ? 'disabled' : ''}>安装 / 重装遥望</button>
    <button data-a="mm:check-update" ${mmBusy ? 'disabled' : ''}>检查更新</button>
    <button data-a="mm:update-kernel" ${mmBusy || !YW.binVer ? 'disabled' : ''}>在线更新内核</button>
    <button data-a="mm:upload-kernel" ${mmBusy ? 'disabled' : ''}>手动上传内核</button>
  </div>
</div>
<input type="file" id="nf_yw_kernel_file" accept=".gz,application/gzip,application/octet-stream" style="display:none">
<div class="nf-yw-card">
  <div class="nf-yw-card-head"><div class="nf-yw-card-title">数据文件在线更新</div><span class="nf-chip ${YW.dataUpToDate ? 'ok' : 'mut'}">${YW.dataUpToDate ? '已是最新' : '可检查'}</span></div>
  <div class="nf-kv"><span>数据版本</span><span class="nf-num">${esc(YW.dataVer || '--')}</span></div>
  <div class="nf-btns" style="margin-top:8px"><button data-a="mm:update-data" ${mmBusy ? 'disabled' : ''}>检查并更新数据文件</button></div>
</div>
<div class="nf-yw-card">
  <div class="nf-yw-card-head"><div class="nf-yw-card-title">运行偏好</div></div>
  <div class="nf-row"><span>开机自动拉起遥望</span>
    <div class="nf-seg"><button data-a="mmauto:1" class="${S.mmauto === '1' ? 'on' : ''}">开启</button><button data-a="mmauto:0" class="${S.mmauto === '1' ? '' : 'on'}">关闭</button></div>
  </div>
</div>
<div class="nf-yw-card">
  <div class="nf-yw-card-head"><div class="nf-yw-card-title">恢复默认</div>
  <div class="nf-btns"><button class="danger" data-a="mm:restore" ${mmBusy ? 'disabled' : ''}>恢复配置</button></div>
</div>`
    }

    function htmlYaowang() {
        let body = ''
        if (ywTab === 'ov') body = ywOv()
        else if (ywTab === 'node') body = ywNode()
        else if (ywTab === 'dev') body = ywDevices()
        else if (ywTab === 'conn') body = ywConn()
        else if (ywTab === 'sub') body = ywSub()
        else if (ywTab === 'adv') body = ywAdv()
        else if (ywTab === 'log') body = ywLog()
        return `<div class="nf-yw-page">${ywSubBar()}${ywContext()}${body}</div>`
    }

    // 遥望数据加载：基础探针常拉，重数据（节点/规则/连接/订阅）按子页按需拉
    async function loadYaowang() {
        const seq = refreshSeq
        const errors = YW.errors || (YW.errors = {})
        const updateError = () => {
            const common = ['探针', '版本']
            const pageKey = { node: '节点', dev: '连接', conn: '连接', sub: '订阅', adv: ywAdvTab === 'rule' ? '规则' : ywAdvTab === 'data' ? '数据文件' : ywAdvTab === 'cfg' ? '配置' : '安装' }[ywTab]
            YW.error = Object.keys(errors).filter(k => common.includes(k) || k === pageKey).map(k => k + '读取失败：' + errors[k]).join('；')
            YW.errorAt = ywTab
        }
        const clearError = key => { delete errors[key] }
        const setError = (key, e) => { errors[key] = String(e && e.message || e || '未知错误') }
        // 探针与 API 分开记录：单个接口失败不能清空其它已成功的数据。
        sh(MM_PROBE, 6000).then(raw => {
            if (seq !== refreshSeq) return
            const o = kv(raw || '')
            S = Object.assign({}, S, o); YW.run = o.run; YW.tun = o.tun
            clearError('探针'); updateError()
            if (tab === 'yaowang' && isOpen) render()
        }).catch(e => { if (seq === refreshSeq) { setError('探针', e); updateError(); if (tab === 'yaowang' && isOpen) render() } })
        const tasks =[]
        tasks.push(mmFetch('/version').then(v => {
            if (!v || typeof v !== 'object') throw new Error('响应格式错误')
            YW.ver = v.version ? String(v.version).replace(/^v/, '') : '--'; clearError('版本')
        }).catch(e => setError('版本', e)))
        tasks.push(mmFetch('/configs').then(c => {
            if (!c || typeof c !== 'object') throw new Error('响应格式错误')
            YW.ports = {
                'mixed-port': c['mixed-port'], 'redir-port': c['redir-port'],
                'tproxy-port': c['tproxy-port'], 'external-controller': '0.0.0.0:9090',
                'allow-lan': String(c['allow-lan'])
            }
            YW.mode = c.mode || YW.mode || 'rule'; clearError('配置')
        }).catch(e => setError('配置', e)))

        // 首页先读轻量状态和配置就立即落 UI；机场订阅读取本机完整 config，
        // 不能只在子页数据为空时缓存，否则之后跳订阅页会错过其按需加载。
        await Promise.all(tasks)
        if (seq !== refreshSeq) return

        const endpointRequests =[]
        if (ywTab === 'node' || ywTab === 'ov') endpointRequests.push(['节点', async () => {
            const g = await mmFetch('/proxies')
            if (!g || !g.proxies) throw new Error('响应缺少 proxies')
            YW.groups = g.proxies; clearError('节点')
        }])
        if (ywTab === 'dev') { sh(MM_BLOCK_LIST, 8000).then(raw => { const ips = String(raw).split(/\r?\n/).map(s => s.trim()).filter(s => /^\d+\.\d+\.\d+\.\d+$/.test(s)); YW.blockList = [...new Set(ips)]; if (ywTab === 'dev') render() }).catch(() => {}) }
        if (ywTab === 'dev' || ywTab === 'conn' || ywTab === 'ov') endpointRequests.push(['连接', async () => {
            const c = await mmFetch('/connections')
            if (!c || !Array.isArray(c.connections)) throw new Error('响应缺少 connections 数组')
            YW.conns = c; clearError(ywTab === 'dev' ? '设备' : '连接')
        }])
        if (ywTab === 'adv' && ywAdvTab === 'rule') endpointRequests.push(['规则', async () => {
            if (ywTab === 'adv' && ywAdvTab === 'rule') {
                const r = await mmFetch('/rules')
                if (!r || !Array.isArray(r.rules)) throw new Error('响应缺少 rules 数组')
                YW.rules = r; clearError('规则')
            }
        }])
        if (ywTab === 'node') {
            try { await endpointRequests[0][1]() } catch (e) { setError('节点', e) }
        } else if (ywTab === 'dev' || ywTab === 'conn' || (ywTab === 'adv' && ywAdvTab === 'rule')) {
            try {
                const req = endpointRequests.find(x => x[0] === (ywTab === 'adv' ? '规则' : '连接'))
                if (req) await req[1]()
            } catch (e) { setError(ywTab === 'adv' ? '规则' : ywTab === 'dev' ? '设备' : '连接', e) }
        } else if (ywTab === 'sub') {
            try {
                YW.cfgText = await sh(MM_CFG_GET, 12000)
                YW.subDefs = parseSubProviders(YW.cfgText)
                const p = await mmFetch('/providers/proxies', { timeout: 15000 })
                if (!p || !p.providers) throw new Error('响应缺少 providers 对象')
                const out = {}
                Object.keys(p.providers).forEach(k => {
                    const v = p.providers[k] || {}, proxies = Array.isArray(v.proxies) ? v.proxies :[]
                    out[k] = { name: v.name || k, type: v.type || '', vehicleType: v.vehicleType || '', updatedAt: v.updatedAt || '', subscriptionInfo: v.subscriptionInfo || null, proxies: proxies.slice(0, 200).map(x => ({ name: x.name, type: x.type, alive: x.alive, history:[] })), _count: proxies.length }
                })
                YW.providers = { providers: out }; clearError('订阅')
            } catch (e) { setError('订阅', e) }
        } else if (ywTab === 'adv' && (ywAdvTab === 'cfg' || ywAdvTab === 'data' || ywAdvTab === 'inst')) {
            try {
                if (ywAdvTab === 'cfg') {
                    if (!YW.cfgText) YW.cfgText = await sh(MM_CFG_GET, 12000)
                    YW.cfgSize = fsz(YW.cfgText.length); clearError('配置')
                } else {
                    const raw = await sh(MM_FILES, 10000), fo = {}, files =[]
                    String(raw).split(/\r?\n/).forEach(line => {
                        const m = line.match(/^file=([^|]+)\|size=([^|]*)\|mt=(.*)$/)
                        if (m) files.push({ name: m[1], size: m[2] || '-', mt: m[3] || '-' })
                        else { const i = line.indexOf('='); if (i > 0) fo[line.slice(0, i)] = line.slice(i + 1) }
                    })
                    YW.files = files; YW.dataVer = fo.ver; YW.binVer = fo.bin; YW.ui = fo.ui === '1'; YW.logMt = fo.mtlog; clearError('数据文件')
                }
            } catch (e) { setError(ywAdvTab === 'cfg' ? '配置' : '数据文件', e) }
        } else if (ywTab === 'data') {
            try {
                const raw = await sh(MM_FILES, 10000), fo = {}, files =[]
                String(raw).split(/\r?\n/).forEach(line => {
                    const m = line.match(/^file=([^|]+)\|size=([^|]*)\|mt=(.*)$/)
                    if (m) files.push({ name: m[1], size: m[2] || '-', mt: m[3] || '-' })
                    else { const i = line.indexOf('='); if (i > 0) fo[line.slice(0, i)] = line.slice(i + 1) }
                })
                YW.files = files; YW.dataVer = fo.ver; YW.binVer = fo.bin; YW.ui = fo.ui === '1'; YW.logMt = fo.mtlog; clearError('数据文件')
            } catch (e) { setError('数据文件', e) }
        }
        updateError()
        if (ywTab === 'ov' && endpointRequests.length) {
            // Overview hydrates its counters without holding the first paint.
            Promise.all(endpointRequests.map(async ([key, run]) => { try { await run() } catch (e) { setError(key, e) } }))
                .then(() => { if (seq === refreshSeq && tab === 'yaowang' && ywTab === 'ov') { updateError(); render() } })
        }
    }

    // ============ 「壁纸」页：字体颜色 / 彩环调色 / 壁纸槽位 ============
    // 一次 shell 读全部：主屏/锁屏选中的槽位、4 个槽位是否有图及大小、
    // style.css 里当前的彩环颜色与文字颜色（标记块内）。
    const LOAD_WP = `D='/data/plugins/u60pro-devui'; W=$D/wallpapers; F=$D/devui.conf; C=$D/ui/style.css
echo "cur=$(grep -E '^wallpaper=' "$F" 2>/dev/null | head -1 | cut -d= -f2)"
echo "curlock=$(grep -E '^lockwall=' "$F" 2>/dev/null | head -1 | cut -d= -f2)"
for s in deepsea dusk forest mist; do
  if [ -s "$W/$s.png" ]; then echo "s_$s=1"; echo "sz_$s=$(wc -c < "$W/$s.png" 2>/dev/null || echo 0)"; else echo "s_$s=0"; fi
done
FO=$(awk '/NF-FONT-COLOR-BEGIN/{p=1;next}/NF-FONT-COLOR-END/{p=0} p && /NF-FONT:/{print $3}' "$C" 2>/dev/null)
echo "font=$FO"
RG=$(awk '/NF-RING-COLOR-BEGIN/{p=1;next}/NF-RING-COLOR-END/{p=0} p && /NF-COLORS:/{print $3" "$4" "$5}' "$C" 2>/dev/null)
echo "ring=$RG"
echo got=1`
    async function loadWp() {
        wpInfo = kv(await sh(LOAD_WP))
        const fm = (wpInfo.font || '').match(/#[0-9a-fA-F]{6}/)
        if (fm) fontColor = fm[0]
        // 彩环：style.css 里 NF-COLORS 行可能有 1~3 个色（早期版本只写过部分），
        // 缺的位沿用对应默认色，保证三个输入框永远都有合法值。
        const rg = String(wpInfo.ring || '').match(/#[0-9a-fA-F]{6}/g) || []
        ringColors = RING_FALLBACK.map((d, i) => rg[i] || d)
    }
    // 重启屏幕程序（改了壁纸 / style.css 之后都要来一下，否则不生效）
    const restartScreen = () => sh(`killall u60pro-devui 2>/dev/null; sleep 2; nohup sh ${D}/start.sh >/dev/null 2>&1 & echo RESTART`, 20000)

    function htmlFontColor() {
        return '<div class="nf-card"><h4>全屏文字颜色</h4><div class="nf-note">统一屏幕各页面文字颜色，不影响彩环与壁纸。</div><input type="color" id="nf_font" value="' + fontColor + '"><div class="nf-btns"><button class="pri" data-a="font:save">保存并应用</button><button data-a="font:read">读取已保存颜色</button><button data-a="font:reset">恢复默认</button></div></div>'
    }
    // ============ 锁屏封面三环配色 ============
    // 屏幕结构（ui/cover.html，body 带 cv2 类）：
    //   <div id="cv-bat"  class="cvring"> 电量环
    //   <div id="cv-sig"  class="cvring"> 信号环
    //   <div id="cv-data" class="cvring"> 流量环
    // 样式由 style.css 末尾的 NF-RING-COLOR 块给出：
    //   /* NF-COLORS: #电量 #信号 #流量 */
    //   .cv2 #cv-bat  { border: 6px solid #电量; }
    //   ...
    // 写文件走 tools/ring-colors.sh（它做 hex 白名单校验、加 .appearance-lock
    // 互斥锁、先备份 style.css 再原子替换），面板只负责收集三个颜色。
    function htmlRingColor() {
        const items = [['bat', '电量环'], ['sig', '信号环'], ['data', '流量环']]
        const inputs = items.map(([k, label], i) =>
            '<div class="nf-ring"><label>' + label + '</label>'
            + '<input type="color" id="nf_ring_' + k + '" value="' + ringColors[i] + '"></div>'
        ).join('')
        return '<div class="nf-card"><h4>锁屏彩环颜色</h4>'
            + '<div class="nf-note">三个彩环颜色，保存后重启屏幕生效。</div>'
            + '<div class="nf-rings">' + inputs + '</div>'
            + '<div class="nf-btns">'
            + '<button class="pri" data-a="ring:save" ' + (ringBusy ? 'disabled' : '') + '>保存并应用</button>'
            + '<button data-a="ring:read" ' + (ringBusy ? 'disabled' : '') + '>读取已保存颜色</button>'
            + '<button data-a="ring:reset" ' + (ringBusy ? 'disabled' : '') + '>恢复默认</button>'
            + '</div></div>'
    }
    async function ringAction(action) {
        if (ringBusy) return
        ringBusy = true
        try {
            if (action === 'read') {
                await loadWp()
                ringBusy = false   // 先解锁，否则 render 出来的按钮全是 disabled
                await render()
                toast('已读取锁屏彩环颜色', 'green')
                return
            }
            // 三个颜色：reset 用默认三色，save 取三个取色器的值
            const cols = action === 'reset'
                ? RING_FALLBACK.slice()
                : [['bat', 0], ['sig', 1], ['data', 2]].map(function (it) {
                    const el = document.getElementById('nf_ring_' + it[0])
                    return el ? String(el.value || '').toLowerCase() : ''
                })
            for (let i = 0; i < 3; i++) {
                if (!/^#[0-9a-f]{6}$/.test(cols[i])) throw new Error('颜色格式非法（第 ' + (i + 1) + ' 个）')
            }
            if (!confirm(action === 'reset'
                ? '恢复默认彩环颜色并重启屏幕程序？\n（电量 #1fd1d6 / 信号 #f0b84a / 流量 #c66bff）'
                : '保存彩环颜色并重启屏幕程序？\n\n电量 ' + cols[0] + '\n信号 ' + cols[1] + '\n流量 ' + cols[2]))
                return
            const out = await sh(`sh '${D}/tools/ring-colors.sh' set '${cols[0]}' '${cols[1]}' '${cols[2]}'`, 25000)
            if (!String(out).includes('RING_SAVED')) throw new Error(out || '脚本未返回 RING_SAVED')
            ringColors = cols.slice()
            await restartScreen()
            toast('彩环颜色已保存，屏幕正在重启', 'green')
            await render()   // 让三个取色器与刚保存的颜色保持一致（reset 时尤其需要）
        } catch (e) { toast('操作失败：' + e.message, 'red') }
        finally { ringBusy = false }
    }
    async function fontAction(action) {
        if (fontBusy) return
        fontBusy = true
        try {
            if (action === 'read') {
                const out = await sh(`sh '${D}/tools/font-color.sh' read`, 20000)
                const m = out.match(/#[0-9a-fA-F]{6}\b/)
                if (m) fontColor = m[0]
                await render(); toast(m ? '已读取文字颜色' : '当前使用默认文字颜色', 'green'); return
            }
            const c = action === 'reset' ? '' : document.getElementById('nf_font').value
            if (action !== 'reset' && !/^#[0-9a-fA-F]{6}$/.test(c)) throw new Error('颜色格式非法')
            if (!confirm(action === 'reset' ? '恢复默认文字颜色并重启屏幕程序？' : '保存文字颜色并重启屏幕程序？')) return
            const out = await sh(`sh '${D}/tools/font-color.sh' ${action === 'reset' ? 'reset' : "set '" + c + "'"}`, 20000)
            if (!out.includes('FONT_SAVED')) throw new Error(out)
            if (action !== 'reset') fontColor = c
            await restartScreen()
            toast('文字颜色已保存，屏幕正在重启', 'green')
        } catch (e) { toast('操作失败：' + e.message, 'red') }
        finally { fontBusy = false }
    }

    function htmlWall() {
        const cur = (wpInfo && wpInfo.cur) || ''
        const curlock = (wpInfo && wpInfo.curlock) || ''
        const nameOf = k => { const it = WP_SLOTS.find(x => x[0] === k); return it ? it[1] : (k || '默认壁纸') }
        const rows = WP_SLOTS.map(([k, label]) => {
            const has = !!(wpInfo && wpInfo['s_' + k] === '1')
            const sz = +((wpInfo && wpInfo['sz_' + k]) || 0)
            const isMain = cur === k, isLock = curlock === k
            const tag = [isMain ? '主屏' : '', isLock ? '锁屏' : ''].filter(Boolean).join(' + ')
            return '<div class="nf-card"><h4>' + esc(label) + (tag ? ' — ' + esc(tag) + ' 正在使用' : '') + '</h4>'
                + '<div class="nf-note">' + (has ? '自定义图 · ' + Math.max(1, Math.round(sz / 1024)) + ' KB' : '内置图') + '</div>'
                + '<div class="nf-btns">'
                + '<button class="pri" data-a="wp:pick:' + k + '" ' + (wpBusy ? 'disabled' : '') + '>' + (has ? '上传替换' : '上传图片') + '</button>'
                + '<button data-a="wp:main:' + k + '" ' + (isMain ? 'disabled' : '') + '>设为主屏</button>'
                + '<button data-a="wp:lock:' + k + '" ' + (isLock ? 'disabled' : '') + '>设为锁屏</button>'
                + '</div></div>'
        }).join('')
        return htmlFontColor()
            + htmlRingColor()
            + '<div class="nf-card"><h4>壁纸槽位</h4><div class="nf-note">4 个内置槽位，传图后「设为主屏 / 设为锁屏」（建议 480×720 竖图）。<br>当前主屏：<b>' + esc(nameOf(cur)) + '</b> · 锁屏：<b>' + esc(nameOf(curlock)) + '</b></div></div>'
            + rows
    }
    // 把用户选的图压到屏幕合适尺寸再转 dataURL（最长边 <= 720，PNG 输出）
    function wpLoadCompressed(file) {
        return new Promise(function (resolve, reject) {
            const fr = new FileReader()
            fr.onerror = function () { reject(new Error('读取文件失败')) }
            fr.onload = function () {
                const img = new Image()
                img.onerror = function () { reject(new Error('图片解码失败')) }
                img.onload = function () {
                    try {
                        const MAXW = 720
                        let w = img.naturalWidth || img.width, h = img.naturalHeight || img.height
                        if (!w || !h) { resolve(String(fr.result)); return }
                        const scale = Math.min(1, MAXW / Math.max(w, h))
                        const tw = Math.max(1, Math.round(w * scale)), th = Math.max(1, Math.round(h * scale))
                        const cv = document.createElement('canvas')
                        cv.width = tw; cv.height = th
                        cv.getContext('2d').drawImage(img, 0, 0, tw, th)
                        resolve(cv.toDataURL('image/png'))
                    } catch (e) { resolve(String(fr.result)) }
                }
                img.src = String(fr.result)
            }
            fr.readAsDataURL(file)
        })
    }
    // 分块写 base64 再解码落盘。
    // 两个坑：Linux MAX_ARG_STRLEN=131072，单参数超长会 "Argument list too long"；
    // 块长取 4 的倍数（60000），否则 base64 四元组被切断会解出坏数据。
    async function wpWrite(slot, dataUrl) {
        if (!/^[a-z]+$/.test(slot)) throw new Error('槽位非法')
        const m = /^data:image\/(png|jpeg|jpg|bmp|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl || ''))
        if (!m) throw new Error('只支持 PNG / JPG / BMP / WEBP')
        const b64 = m[2]
        const target = WPDIR + '/' + slot + '.png'
        await sh(`W='${WPDIR}'; mkdir -p "$W"; rm -f /tmp/nf-wp.b64 /tmp/nf-wp.bin /tmp/nf-wp.err; echo OK`, 15000)
        const CHUNK = 60000, TMPB64 = '/tmp/nf-wp.b64'
        let first = true, done = 0
        const total = Math.ceil(b64.length / CHUNK)
        for (let i = 0; i < b64.length; i += CHUNK) {
            const part = b64.slice(i, i + CHUNK)
            const op = first ? '>' : '>>'
            const r = await sh(`printf '%s' '${part}' ${op} ${TMPB64} 2>/tmp/nf-wp.err; echo RC:$?`, 60000)
            if (String(r).indexOf('RC:0') < 0) {
                const e = await sh('head -c 200 /tmp/nf-wp.err 2>/dev/null', 10000).catch(() => '')
                throw new Error('写入第 ' + (done + 1) + '/' + total + ' 块失败：' + String(e).replace(/\n/g, ' ').slice(0, 120))
            }
            first = false; done++
            if (total > 1 && done % 3 === 0) { try { toast('上传中 ' + Math.round(done * 100 / total) + '%', '') } catch (e) {} }
        }
        const dec = await sh(`cat ${TMPB64} | base64 -d > /tmp/nf-wp.bin 2>/tmp/nf-wp.err; echo RC:$?`, 120000)
        if (String(dec).indexOf('RC:0') < 0) {
            const e = await sh('head -c 200 /tmp/nf-wp.err 2>/dev/null', 10000).catch(() => '')
            throw new Error('解码失败：' + String(e).replace(/\n/g, ' ').slice(0, 120))
        }
        // 落盘前先验图片魔数，别把坏文件覆盖到好壁纸上
        const out = await sh(`SZ=$(wc -c < /tmp/nf-wp.bin 2>/dev/null || echo 0)
[ "$SZ" -gt 200 ] || { echo TOOSMALL; exit 0; }
M=$(head -c 4 /tmp/nf-wp.bin | od -An -tx1 | tr -d ' \\n')
case "$M" in
  89504e47*) echo OK ;;
  ffd8ff*)   echo OK ;;
  424d*)     echo OK ;;
  52494646*) echo OK ;;
  *) echo BADMAGIC:$M ;;
esac
echo "SZ=$SZ"`, 60000)
        if (String(out).indexOf('OK') < 0) throw new Error('图片校验失败：' + String(out).replace(/\n/g, ' ').slice(0, 120))
        await sh(`cp -f /tmp/nf-wp.bin '${target}.tmp' && mv -f '${target}.tmp' '${target}'; chmod 644 '${target}'; rm -f /tmp/nf-wp.b64 /tmp/nf-wp.bin /tmp/nf-wp.err; echo DONE`, 30000)
    }
    // 打开系统文件选择框 -> 压缩 -> 写入槽位
    function wpPick(slot) {
        if (wpBusy) { toast('请等待当前上传完成', 'red'); return }
        const inp = document.createElement('input')
        inp.type = 'file'
        inp.accept = 'image/png,image/jpeg,image/bmp,image/webp'
        inp.style.display = 'none'
        document.body.appendChild(inp)
        inp.onchange = async () => {
            const f = inp.files && inp.files[0]
            try { document.body.removeChild(inp) } catch (e) {}
            if (!f) return
            if (f.size > 12 * 1024 * 1024) { toast('图片太大（超过 12MB），换一张', 'red'); return }
            wpBusy = true
            try { await render() } catch (e) {}
            try {
                const dataUrl = await wpLoadCompressed(f)
                toast('正在上传到「' + (WP_SLOTS.find(x => x[0] === slot) || [0, slot])[1] + '」...', '')
                await wpWrite(slot, dataUrl)
                await loadWp()
                toast('上传成功。点「设为主屏」或「设为锁屏」应用', 'green')
            } catch (e) {
                toast('上传失败：' + ((e && e.message) || e), 'red')
            } finally {
                wpBusy = false
                try { await render() } catch (e) {}
            }
        }
        inp.click()
    }
    // 把某个槽位设为主屏 / 锁屏：写 devui.conf 的 wallpaper= / lockwall= 再重启屏幕
    async function wpApply(slot, which) {
        const key = which === 'lock' ? 'lockwall' : 'wallpaper'
        const label = which === 'lock' ? '锁屏' : '主屏'
        if (!confirm('把「' + (WP_SLOTS.find(x => x[0] === slot) || [0, slot])[1] + '」设为' + label + '壁纸？屏幕会重启一次。')) return
        try {
            await sh(`F='${D}/devui.conf'; touch "$F"
if grep -q "^${key}=" "$F"; then sed -i "s/^${key}=.*/${key}=${slot}/" "$F"; else echo "${key}=${slot}" >> "$F"; fi
echo SETOK`, 20000)
            await restartScreen()
            await loadWp()
            toast('已设为' + label + '壁纸，屏幕正在重启', 'green')
            await render()
        } catch (e) { toast('设置失败：' + e.message, 'red') }
    }

    function htmlPanel() {
        const on = panelOn === true
        const icons = panelIcons === true
        return `
<div class="nf-card">
  <h4>面板去广告</h4>
  <div class="nf-row"><span>隐藏底部作者 / 打赏入口</span>
    <button class="nf-switch ${on ? 'on' : ''}" role="switch" aria-checked="${on ? 'true' : 'false'}" data-a="panel:toggle"><span class="nf-switch-track"><i></i></span><span>${on ? '开启' : '关闭'}</span></button>
  </div>
  <div class="nf-row"><span>后台功能图标</span><div class="nf-seg"><button data-a="icons:on" class="${icons ? 'on' : ''}">开启</button><button data-a="icons:off" class="${icons ? '' : 'on'}">关闭</button></div></div>
</div>`
    }

    async function render() {
        if (!ensureShell()) return
        renderTabs()
        const ph = PLUG_HOSTS[tab]
        const holder = ensureHolder()
        if (ph) {
            // 插件页签：面板自己的卡片区让位，插件节点整体搬进 holder（不克隆、不重排）
            box.style.display = 'none'
            box.innerHTML = ''
            holder.style.display = ''
            holder.querySelectorAll('.nf-plug-page').forEach(p => { p.style.display = p.dataset.plug === tab ? '' : 'none' })
            if (hostPlugin(tab)) hostTries[tab] = 0
            else {
                const page = plugPage(tab)
                if (!page.querySelector('.nf-host-msg')) {
                    const d = document.createElement('div')
                    d.className = 'nf-card nf-host-msg'
                    d.innerHTML = `<h4>${esc(ph.name)}</h4><div class="nf-note">插件还在初始化（脚本随页面注入，通常 1 秒内完成）…</div>`
                    page.appendChild(d)
                }
                hostTries[tab] = (hostTries[tab] || 0) + 1
                const want = tab
                setTimeout(() => { if (isOpen && tab === want) render() }, 1000)
            }
            try { if (panelIcons) Panel.gc(); if (typeof Panel.setIcons === 'function') Panel.setIcons(panelIcons) } catch (e) {}
            return
        }
        holder.style.display = 'none'
        box.style.display = ''
        if (tab === 'dev') box.innerHTML = htmlDev()
        else if (tab === 'uplink') box.innerHTML = htmlUplink()
        else if (tab === 'wall') box.innerHTML = htmlWall()
        else if (tab === 'panel') box.innerHTML = htmlPanel()
        try { if (panelIcons) Panel.gc(); if (typeof Panel.setIcons === 'function') Panel.setIcons(panelIcons) } catch (e) {}
    }

    async function load() {
        const out = kv(await sh(LOAD_DEV))
        S = Object.assign({}, S, out)
    }
    async function loadUplink() {
        const o = kv(await sh(LOAD_UPLINK))
        S.inst = o.inst
        try { S.rp = JSON.parse(o.rp || '{}') } catch (e) { S.rp = {} }
        try { rpProfiles = (JSON.parse(o.pr || '{}').profiles) || [] } catch (e) { rpProfiles = [] }
    }
    async function loadWifi() {
        const out = await sh(LOAD_SIG_WIFI)
        const ifs = []
        String(out).split('\n').forEach(l => {
            if (l.indexOf('if=') === 0) { const p = l.indexOf(' ps='); if (p > 0) ifs.push({ if: l.slice(3, p), ps: l.slice(p + 4) }) }
        })
        const o = kv(out)
        o.ifs = ifs
        wifiInfo = o
    }

    async function poll() {
        clearTimeout(timer)
        if (!job) return
        if (job.kind === 'pkg') { timer = setTimeout(poll, 1000); return }   /* progress is driven by the upload handler itself */
        try {
            const f = job.kind === 'install' ? '/tmp/u60-nf-install/state' : '/tmp/u60-nf-uninst/state'
            const s = kv(await sh(`cat ${f} 2>/dev/null; echo "got=1"`))
            job.msg = s.msg || job.msg
            const m = $('#nf_jmsg'), b = $('#nf_jbar')
            if (m) { m.textContent = job.msg; m.className = 'nf-msg' + (s.st === 'fail' ? ' bad' : '') }
            if (b) { const pn = s.pct ? (parseInt(s.pct, 10) || 0) : -1; b.style.width = (s.st === 'done' ? '100' : (pn >= 0 ? String(Math.max(8, Math.round(pn * 100 / 9))) : (s.st === 'install' || s.st === 'run' ? '70' : '15'))) + '%' }
            if (s.st === 'fail') { toast(s.msg || '操作未完成', 'red'); job = null; await refresh(); return }
            if (s.st === 'done') { toast(job.kind === 'install' ? '重装完成' : '已卸载', 'green'); job = null; setTimeout(refresh, 3000); return }
        } catch (e) { /* 安装时后台会重启，读不到下一轮再试 */ }
        timer = setTimeout(poll, 1000)
    }

    async function sigTick() {
        clearTimeout(sigTimer)
        if (!isOpen || tab !== 'sig') return
        try {
            const txt = await goformGet()
            if (txt) { S.go = parseGo(txt); await render() }
        } catch (e) { /* 下一轮 */ }
        sigTimer = setTimeout(sigTick, 3000)
    }

    // 中继页状态轮询：连接/断开/换频段都是异步状态机，页面要跟得上 phase。
    // 用户正在输入时不重绘，避免把 SSID/密码框里的内容刷掉。
    let rpTimer = 0, rpTicking = false
    async function rpTick() {
        clearTimeout(rpTimer)
        if (!isOpen || tab !== 'uplink') return
        const ae = document.activeElement
        const typing = ae && ae.closest && ae.closest('#nf_body') && /^(INPUT|SELECT|TEXTAREA)$/.test(ae.tagName)
        if (!rpBusy2 && !rpTicking && !typing) {
            rpTicking = true
            try {
                await loadUplink()
                if (tab === 'uplink') await render()
            } catch (e) { /* 下一轮 */ }
            rpTicking = false
        }
        rpTimer = setTimeout(rpTick, 4000)
    }

    // ============ 登录态跟随（关键修复） ============
    // 插件在 custom_head 里随页面一起注入，往往早于用户完成登录；
    // 旧版一旦首轮拿不到 Authorization 就把「未登录」写死在面板里，用户登完录
    // 仍然看到 401 提示，必须手动刷新页面。这里改成：检测不到就挂起等待，
    // 一检测到 common_headers.authorization 有值立刻自动加载。
    const hasAuth = () => {
        const ch = (typeof common_headers !== 'undefined' && common_headers) ? common_headers : null
        return !!(ch && (ch['authorization'] || ch['Authorization']))
    }
    const htmlWaitLogin = () => '<div class="nf-card"><div class="nf-note">等待后台登录…登录成功后本面板会自动加载。</div></div>'
    let authWatcher = null, lastAuth = ''
    function watchAuth() {
        clearTimeout(authWatcher)
        authWatcher = setTimeout(() => {
            const ch = (typeof common_headers !== 'undefined' && common_headers) ? common_headers : null
            const cur = ch ? String(ch['authorization'] || ch['Authorization'] || '') : ''
            if (cur && cur !== lastAuth) {
                lastAuth = cur
                LOG('检测到登录态，自动加载')
                refresh()
                return
            }
            if (!cur) { watchAuth(); return }   // 还没登录，继续等
            // 已登录且没变化：若面板还是等待态，补一次加载
            const b = document.getElementById('nf_body')
            if (b && /等待后台登录/.test(b.innerText)) refresh()
        }, 1500)
    }

    let ywConnTimer = null
    function stopYwConnPoll() { clearTimeout(ywConnTimer); ywConnTimer = null }
    function scheduleYwConnPoll() {
        stopYwConnPoll()
        if (!isOpen || tab !== 'yaowang' || ywTab !== 'conn' || YW.connPaused) return
        ywConnTimer = setTimeout(async () => {
            try {
                const c = await mmFetch('/connections')
                if (!c || !Array.isArray(c.connections)) throw new Error('响应缺少 connections 数组')
                YW.conns = c
                if (YW.errors) delete YW.errors['连接']
            } catch (e) {
                YW.errors = YW.errors || {}; YW.errors['连接'] = String(e && e.message || e)
            }
            if (tab === 'yaowang' && ywTab === 'conn') {
                const err = YW.errors && YW.errors['连接']
                YW.error = err ? '连接读取失败：' + err : ''
                YW.errorAt = ywTab
                await render()
            }
            scheduleYwConnPoll()
        }, 3000)
    }

    async function refresh() {
        const seq = ++refreshSeq
        try {
            await load()
            if (tab === 'uplink') await loadUplink()
            if (tab === 'wall') await loadWp()
            if (tab === 'sig') await loadWifi()
            if (seq !== refreshSeq) return
            await render()
            scheduleYwConnPoll()
        } catch (e) {
            // 未登录不是终态：页面登录成功后 common_headers.authorization 才有值，
            // 这里不能把错误写死，否则用户登完录还得手动刷新页面（旧版就是这个 bug）。
            if (!hasAuth()) { box.innerHTML = htmlWaitLogin(); watchAuth(); return }
            // ── v0.3.3 修复：安装包 / 离线重装会重启 ufi-tools，那个几秒窗口里
            //    run_shell 必然连不上。旧代码直接把红底错误卡片怼到面板上
            //    （用户看到的就是"获取数据失败"这类提示，且一直挂着不走）。
            //    现在对「连接类」错误做有限次退避重试，只有真正读不到才报错。
            if (/fetch|Failed to fetch|NetworkError|net::|超时|timed? ?out|load failed|502|503|504/i.test(String(e && e.message || e))) {
                if (seq === refreshSeq && refreshRetry < 6) {
                    refreshRetry++
                    clearTimeout(timer)
                    timer = setTimeout(() => { if (seq === refreshSeq) refresh() }, 1500 * refreshRetry)
                    return
                }
            }
            refreshRetry = 0
            box.innerHTML = `<div class="nf-card"><div class="nf-note bad">${esc(e.message)}</div></div>`
        }
        refreshRetry = 0
    }

    const rootEl = $('#KANO_NF')
    rootEl.addEventListener('input', ev => {
        // 安装密码输入框：只同步状态，不重渲染（重渲染会打断输入）
        const pEl = ev.target && ev.target.closest ? ev.target.closest('[data-a="pkg:pass"]') : null
        if (pEl) { pkgInput = pEl.value || ''; return }
        const nEl = ev.target && ev.target.closest ? ev.target.closest('[data-a="netup:pass"]') : null
        if (nEl) { netupAuth = nEl.value || ''; return }
        const el = ev.target && ev.target.closest ? ev.target.closest('[data-a="ywconn:filter"]') : null
        if (!el) return
        YW.connFilter = el.value || ''
        const pos = el.selectionStart == null ? YW.connFilter.length : el.selectionStart
        clearTimeout(YW.connFilterTimer)
        YW.connFilterTimer = setTimeout(() => render().then(() => {
            const next = $('#nf_yw_conn_filter')
            if (next) { next.focus(); try { next.setSelectionRange(pos, pos) } catch (e){} }
        }), 120)
    })
    rootEl.addEventListener('click', async ev => {
        const trigger = ev.target && ev.target.closest ? ev.target.closest('[data-a]') : ev.target
        const a = trigger && trigger.dataset && trigger.dataset.a
        if (!a) return
        if (a === 'ywconn:pause') { YW.connPaused = !YW.connPaused; await render(); scheduleYwConnPoll(); return }
        if (a.startsWith('tab:')) {
            tab = a.slice(4)
            stopYwConnPoll()
            clearTimeout(sigTimer); clearTimeout(timer); clearTimeout(rpTimer)
            await refresh()
            if (tab === 'sig') sigTick()
            if (tab === 'uplink') rpTick()
            return
        }
        if (a.startsWith('yw:')) {
            const page = a.slice(3)
            if (page === 'refresh') return refresh()
            if (page === 'hidden') { ywShowHidden = !ywShowHidden; return render() }
            if (page === 'reload') {
                if (!confirm('热重载当前遥望配置？mihomo 会重新读取 config.yaml。')) return
                mmBusy = true; await render()
                try { await sh(`${MMDET}; sh $MM/mm.sh restart >/tmp/u60-nf-mm-reload.log 2>&1; rc=$?; cat /tmp/u60-nf-mm-reload.log; exit $rc`, 65000); toast('遥望配置已重载', 'green') }
                catch (e) { toast(e.message, 'red') }
                mmBusy = false; return refresh()
            }
            if (YW_SUBS.some(([k]) => k === page) || ['cfg', 'data', 'rule', 'inst'].includes(page)) {
                stopYwConnPoll()
                if (['cfg', 'data', 'rule', 'inst'].includes(page)) { ywTab = 'adv'; ywAdvTab = page }
                else ywTab = page
                ywBusy2 = false
                return refresh()
            }
        }
        try {
            if (a === 'switch:ours' || a === 'switch:vendor') {
                trigger.disabled = true; trigger.textContent = '切换中…'
                const ok = (await sh(a === 'switch:vendor' ? SWITCH_VENDOR : SWITCH_OURS, 30000)).trim().endsWith('ok')
                toast(ok ? (a === 'switch:vendor' ? '已切到系统桌面' : '已切到 U60Pro新面孔') : '切换未完成，请重试', ok ? 'green' : 'red')
                return refresh()
            }
            if (a === 'boot:on' || a === 'boot:off') {
                await sh(a === 'boot:off' ? `touch ${D}/noboot` : `rm -f ${D}/noboot`)
                toast(a === 'boot:off' ? '已关闭开机自启' : '已开启开机自启', 'green')
                return refresh()
            }
            if (a === 'scope:lite' || a === 'scope:full' || a === 'scope:full-auth') {
                uninstScope = a.slice(6)
                return render()
            }
            if (a === 'install' || a === 'uninstall') {
                if (a === 'uninstall') {
                    const SCOPE_TXT = {
                        lite: '仅新面孔：删屏幕程序与后台注入，保留广告拦截、Wi-Fi 中继、云控/OTA 屏蔽、本机授权凭据',
                        full: '彻底：屏幕程序 + 广告拦截规则与数据 + Wi-Fi 中继引擎 + 注入插件 + 测速插件 + 云控/OTA 屏蔽 + 全部临时残留',
                        'full-auth': '彻底 + 清除本机授权凭据（重装需要一枚新的授权码）'
                    }[uninstScope]
                    if (!confirm('确认卸载 U60Pro新面孔？\n范围：' + SCOPE_TXT + '\n屏幕恢复系统桌面，操作不可撤销。')) return
                }
                if (a === 'install' && !confirm('用本机 devinstall.sh 离线重装？\n屏幕会重启一次。')) return
                await sh(`echo ${b64e(a === 'install' ? INSTALL_SH : uninstallScript())} | base64 -d > /tmp/u60-nf-job.sh && (nohup sh /tmp/u60-nf-job.sh >/dev/null 2>&1 </dev/null &)`)
                job = { kind: a === 'install' ? 'install' : 'uninstall', msg: '正在开始…', t: Date.now() }
                await render(); poll(); return
            }
            // ── 「壁纸」页：壁纸槽位 / 彩环调色 / 文字颜色 ──
            if (a.startsWith('wp:')) {
                const p = a.split(':')
                if (p[1] === 'pick') { wpPick(p[2]); return }
                if (p[1] === 'main') { await wpApply(p[2], 'main'); return }
                if (p[1] === 'lock') { await wpApply(p[2], 'lock'); return }
                return
            }
            if (a.startsWith('font:')) { await fontAction(a.slice(5)); return }
            if (a.startsWith('ring:')) { await ringAction(a.slice(5)); return }
            if (a === 'pkg:pass') return   // 密码框自身：点击/聚焦不做任何事，避免打断输入
            if (a === 'netup:pass') return  // 在线更新授权码输入框：不拦截
            if (a === 'netup:check') { await netupCheck(); return }
            if (a === 'netup:install') { await netupInstall(); return }

            if (a === 'pkg:cancel') {
                // 取消：清掉待上传文件与密码，不上传任何东西
                pkgPanelOpen = false; pkgPendingFile = null
                pkgPendingName = ''; pkgPendingSize = ''; pkgInput = ''
                const fi0 = document.getElementById('nf_pkg_file'); if (fi0) fi0.value = ''
                return render()
            }

            if (a === 'pkg:upload') {
                // 第一步：只选包，不做任何 shell 操作；选完才展开授权码输入区
                const fi = document.getElementById('nf_pkg_file')
                if (!fi) return
                fi.value = ''
                fi.onchange = async () => {
                    const f = fi.files && fi.files[0]
                    if (!f) return
                    if (!/\.(tar\.gz|nfenc)$/i.test(f.name)) return toast('请选择 .tar.gz 或 .nfenc 安装包', 'red')
                    if (f.size < 100000 || f.size > 120 * 1048576) return toast('包大小异常（' + fsz(f.size) + '），合法包约 5-30 MB', 'red')
                    // 只存起来，等用户填好授权码再上传
                    pkgPendingFile = f
                    pkgPendingName = f.name
                    pkgPendingSize = fsz(f.size)
                    // 先问一下本机是否已经授权过（一机一码 · 一次输入永久有效）。
                    // 已授权就直接进安装，不再弹授权码输入区。
                    pkgDevAuthorized = false
                    try {
                        const chk = await sh(DEVICE_AUTH_CHK, 20000)
                        pkgDevAuthorized = /DEVICE-AUTH=OK/.test(String(chk || ''))
                    } catch (e) { pkgDevAuthorized = false }
                    if (pkgDevAuthorized) {
                        // 【v0.3.8.22 修复】原代码先 pkgPanelOpen=false 再 render()，
                        // 而 pkg:go 按钮只在 ${pkgPanelOpen ? ...} 块里渲染 —— 此时按钮已不在 DOM，
                        // querySelector 返回 null，click() 静默失败，表现为「已授权设备选完包什么也没发生」。
                        // 改为直接调共享安装主体 installPkgFile（与源码版同一份逻辑），不再依赖按钮。
                        pkgPanelOpen = false
                        pkgInput = ''
                        const f0 = pkgPendingFile
                        pkgPendingFile = null
                        pkgPendingName = ''
                        pkgPendingSize = ''
                        await render()
                        toast('本机已授权，直接开始安装（无需再次输入授权码）', 'green')
                        return installPkgFile(f0, '', '本地上传更新')
                    }
                    pkgPanelOpen = true
                    pkgInput = ''
                    const inp = document.getElementById('nf_pkg_pass'); if (inp) inp.value = ''
                    await render()
                    const p2 = document.getElementById('nf_pkg_pass'); if (p2) { try { p2.focus() } catch (e) {} }
                }
                fi.click()
                return
            }

            if (a === 'pkg:go') {
                // 第二步：把授权码原样交给安装包（install.sh --auth=…）由它来判。
                // 面板这里不做任何本地派生/比对 —— 唯一的一层校验（码池 + 一码一次核销）在包里。
                const inp = document.getElementById('nf_pkg_pass')
                const typed = String((inp ? inp.value : pkgInput) || '').trim()
                if (!pkgPendingFile) return toast('请先选择安装包', 'red')
                if (!typed && !pkgDevAuthorized) {
                    toast('请输入安装授权码', 'red')
                    if (inp) { try { inp.focus() } catch (e) {} }
                    return
                }
                const f = pkgPendingFile
                pkgPanelOpen = false; pkgPendingFile = null
                pkgPendingName = ''; pkgPendingSize = ''; pkgInput = ''
                await sh('rm -rf /tmp/nf-up /tmp/nf-stage').catch(() => {})
                job = { kind: 'pkg', msg: '正在上传…', t: Date.now() }
                await render()
                try {
                    const b64 = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.onerror = () => rej(new Error('文件读取失败')); r.readAsDataURL(f) })
                    if (!b64) throw new Error('文件内容为空')
                    const CHUNK = 50000
                    for (let o = 0; o < b64.length; o += CHUNK) {
                        const part = b64.slice(o, o + CHUNK)
                        await sh(`mkdir -p /tmp/nf-up; printf '%s' '${part}' | base64 -d >> /tmp/nf-up/pkg.tar.gz || exit 1; echo OK`, 60000)
                        job.msg = '正在上传 ' + Math.min(100, Math.round(o * 100 / b64.length)) + '%'
                        if (o % (CHUNK * 4) === 0) await render()
                    }
                    job.msg = '正在校验…'
                    await render()
                    try {
                        await sh(`S=$(stat -c %s /tmp/nf-up/pkg.tar.gz 2>/dev/null || echo 0); [ "$S" -gt 100000 ] || { rm -rf /tmp/nf-up; echo rc=1; exit 1; }; NFH=$(head -c 6 /tmp/nf-up/pkg.tar.gz 2>/dev/null); case "$NFH" in NFENC1) PWS=$(cat /tmp/.nf-pkgpass 2>/dev/null); DEC=0; for K in "$PWS"; do [ -n "$K" ] || continue; tail -c +8 /tmp/nf-up/pkg.tar.gz | openssl enc -d -aes-256-cbc -pbkdf2 -iter 10000 -md sha256 -pass "pass:$K" > /tmp/nf-up/plain.tgz 2>/dev/null; gzip -t /tmp/nf-up/plain.tgz 2>/dev/null && { DEC=1; break; }; done; [ "$DEC" = 1 ] || { rm -rf /tmp/nf-up; echo rc=6; exit 6; }; mv -f /tmp/nf-up/plain.tgz /tmp/nf-up/pkg.tar.gz ;; esac; gzip -t /tmp/nf-up/pkg.tar.gz || { rm -rf /tmp/nf-up; echo rc=2; exit 2; }; rm -rf /tmp/nf-stage; mkdir -p /tmp/nf-stage; tar -xzf /tmp/nf-up/pkg.tar.gz -C /tmp/nf-stage || { rm -rf /tmp/nf-up /tmp/nf-stage; echo rc=3; exit 3; }; TOP=$(ls /tmp/nf-stage | head -1); [ -d /tmp/nf-stage/$TOP ] && { mv /tmp/nf-stage/$TOP/* /tmp/nf-stage/; rmdir /tmp/nf-stage/$TOP 2>/dev/null; }; [ -f /tmp/nf-stage/install.sh ] && [ -f /tmp/nf-stage/plugin/u60pro-devui ] || { rm -rf /tmp/nf-up /tmp/nf-stage; echo rc=4; exit 4; }; if [ -f /tmp/nf-stage/SHA256SUMS ]; then cd /tmp/nf-stage; BAD=0; while read -r H F; do [ -n "$H" ] || continue; FF=$(echo "$F" | sed 's/^\*//; s|^\./||'); [ -f "$FF" ] || continue; A=$(sha256sum "$FF" 2>/dev/null | cut -d' ' -f1); [ "$A" = "$H" ] || { BAD=1; break; }; done < SHA256SUMS; cd /; [ "$BAD" = 0 ] || { rm -rf /tmp/nf-up /tmp/nf-stage; echo rc=5; exit 5; }; fi; echo CHECK-OK`, 120000)
                    } catch (ve) {
                        const cm = ve.message.match(/rc=(\d+)/) || ve.message.match(/(\d+)\s*$/) || []
                        const code = cm ? +cm[1] : 0
                        const why = { 1: '包过小', 2: 'gzip 校验失败（包损坏）', 3: 'tar 解包失败', 4: '缺 install.sh / SHA256SUMS / plugin/u60pro-devui', 5: 'SHA256SUMS 校验失败（内容被改动）', 6: '加密包无法解开（本机安装器口令不可用或包损坏）' }[code] || ve.message
                        throw new Error('校验失败：' + why)
                    }
                    job.msg = '校验通过，正在安装…'
                    await render()
                    // ── v0.3.3 修复：install.sh 中途会重启 ufi-tools 两次，同步等待
                    //    必然被 HTTP 断连打断，旧代码把它当成"命令已发出、状态未知"
                    //    弹橘色提示。现在改成：后台 nohup 跑，日志落盘，
                    //    面板按 1 秒轮询读 install.log 的进度与最终结论。
                    //    这样既不再弹假告警，也能拿到真实的授权码判定与安装结果。
                    const authSafe = typed.replace(/['"\\`$;|&<>()*?!#~]/g, '')
                    const RUNDIR = '/tmp/nf-run'
                    /* 【2026-11-16 修复】同 installPkgFile：本机凭据有效时显式
                     * --allow-bound，否则面板说免码、install.sh 说必输（现场故障：
                     * 「安装包没有收到授权码」）。判据仍是 IMEI 签名 + 账本核销，
                     * 不是无条件放行。 */
                    let boundArg = ''
                    try {
                        const devOk2 = await sh(DEVICE_AUTH_CHK, 15000)
                        if (/DEVICE-AUTH=OK/.test(String(devOk2 || ''))) boundArg = ' --allow-bound'
                    } catch (e1) {}
                    await sh(`rm -rf ${RUNDIR}; mkdir -p ${RUNDIR}; : > ${RUNDIR}/install.log; ` +
                             `cd /tmp/nf-stage && nohup sh install.sh --update --auth='${authSafe}'${boundArg} ` +
                             `> ${RUNDIR}/install.log 2>&1 </dev/null & echo STARTED`, 30000)
                    job.msg = '安装已启动，正在等待设备完成…'
                    await render()
                    // 轮询日志：直到出现 INSTALL-OK / FATAL / AUTHGATE=非OK，或超时 5 分钟。
                    // 每次读都做断连兜底——服务重启时读不到属正常，下一轮继续。
                    let log = ''
                    const t0 = Date.now()
                    for (;;) {
                        await new Promise(r => setTimeout(r, 2000))
                        try {
                            // 【v0.3.8.39 修复 · 装完了秒数还在跳】
                            // 本地上传这条路径原来只读 /tmp/nf-run/install.log。
                            // 但 install.sh 中段会 `service.sh restart` 重启 ufi-tools，
                            // /tmp 一并被清 → 日志消失 → 面板永远读不到 INSTALL-OK，
                            // 于是「已等待 N 秒」一路数到 300 秒超时才停，用户看到的就是
                            // 明明装完了、屏幕也重启了，面板还在数秒。
                            // install.sh 每个终态都会额外写一份持久结果
                            // /data/plugins/u60pro-devui/.nf-install-result（不在 /tmp），
                            // 这里和另一条安装路径一样把它一起读回来，任一命中即结束。
                            const nfR = String(await sh(`cat /data/plugins/u60pro-devui/.nf-install-result 2>/dev/null`, 15000) || '').trim()
                            log = String(await sh(`cat ${RUNDIR}/install.log 2>/dev/null | tail -c 4000`, 15000) || '')
                            // 刚启动的 3 秒内不认持久结果：install.sh 是异步拉起的，
                            // 它跑起来后才清上一轮的 .nf-install-result，
                            // 这中间读到残留会把「上一轮的 INSTALL-OK」当成这一轮的结论。
                            if (nfR && Date.now() - t0 > 3000) log += '\n' + nfR
                        } catch (e1) {
                            // 服务正在重启，读不到日志；保持 job 继续等
                            if (Date.now() - t0 > 300000) break
                            job.msg = '服务正在重启，等待恢复…'
                            continue
                        }
                        // 只在「真正有结论」时跳出。注意 AUTHGATE 的合法值是 OK / DEVICE-OK / FAIL /
                        // NEED / USED / POOL-BROKEN，其中 OK 和 DEVICE-OK 都是通过 —— 旧写法
                        // /AUTHGATE=(?!OK)/ 会匹配到 DEVICE-OK（"D" 不是 "O"），安装才刚开始就被
                        // 判成被阻止，这是「安装被授权码阻止（DEVICE-OK）」的直接成因。
                        if (/INSTALL-OK|FATAL:|AUTH-BOUND|AUTH-CONSUMED/.test(log)) break
                        if (/AUTHGATE=(?!OK\b|DEVICE-OK\b)/.test(log)) break
                        if (/AUTH-(FAIL|NEED|USED|POOL-BROKEN)/.test(log)) break
                        const sec = Math.round((Date.now() - t0) / 1000)
                        job.msg = `安装中…已等待 ${sec} 秒（服务会重启一次，属正常）`
                        const mEl = $('#nf_jmsg'); if (mEl) mEl.textContent = job.msg
                        if (Date.now() - t0 > 300000) break
                    }
                    const out = log
                    // 安装包返回的授权码结论（唯一的一层校验就在那里，js 只翻译成人话）
                    const gateTxt = String(out || '')
                    // 闸门结论只有这几个是「通过」：OK（新码校验通过）、DEVICE-OK（本机已授权的
                    // 免码放行）。v0.3.3 修复：上一版只认 'OK'，把 DEVICE-OK 当成失败，
                    // 于是已授权设备每次更新都会弹「安装被授权码阻止（DEVICE-OK）」的假告警，
                    // 而实际上安装是完全成功跑完的。
                    const GATE_PASS = ['OK', 'DEVICE-OK']
                    const mGate = /AUTHGATE=([A-Z-]+)/.exec(gateTxt)
                    const mOld = /AUTH-(OK|FAIL|NEED|USED|POOL-BROKEN)/.exec(gateTxt)
                    const gateVerdict = mGate ? mGate[1] : (mOld ? mOld[1] : '')
                    if (gateVerdict && GATE_PASS.indexOf(gateVerdict) < 0) {
                        job = null
                        const whyGate = {
                            'FAIL': '安装授权码无效（不在本批发行码池内，或输入不完整）',
                            'USED': '该授权码已被使用过（一码一次），请换一枚未使用的',
                            'NEED': '安装包没有收到授权码，请重新输入后再上传',
                            'POOL-BROKEN': '安装包内的授权码池读不出来（包被改动或不完整），请重新下载正式包'
                        }
                        toast((whyGate[gateVerdict] || ('安装被授权码阻止（' + gateVerdict + '）')) + '，未产生任何文件改动', 'red')
                        await sh(`rm -rf ${RUNDIR} /tmp/nf-up /tmp/nf-stage`).catch(() => {})
                        await render(); return
                    }
                    job = null
                    await sh(`rm -rf ${RUNDIR} /tmp/nf-up /tmp/nf-stage`).catch(() => {})
                    if (/INSTALL-OK/.test(gateTxt)) {
                        toast('本地上传更新完成，屏幕程序已重启', 'green')
                    } else if (/FATAL:/.test(gateTxt)) {
                        const mf = /FATAL:\s*(.+)/.exec(gateTxt)
                        toast('安装失败：' + (mf ? mf[1] : '未知原因') + '（详见设备 /tmp/u60pro-panel-stage 日志）', 'red')
                    } else if (/WARN:/.test(gateTxt)) {
                        toast('安装已完成，但屏幕程序未起来。可在「离线重装」再试一次', 'orange')
                    } else {
                        toast('安装已提交，设备正在后台完成，请稍后刷新页面确认版本', 'orange')
                    }
                } catch (e) {
                    await sh('rm -rf /tmp/nf-run /tmp/nf-up /tmp/nf-stage').catch(() => {})
                    job = null
                    toast('上传更新失败：' + e.message, 'red')
                }
                await render(); return refresh()
            }
            /* ── 在线更新：检测 / 一键下载并安装（自建静态源）── */
            async function netupCheck() {
                netupBusy = '正在检测远端版本…'
                await render()
                try {
                    // 多源回退：依次尝试各源，取第一个返回有效 latest.json 的源作为活动源
                    let got = null
                    let gotRaw = ''
                    let lastErr = ''
                    for (const b of netupBases) {
                        try {
                            const raw = String(await sh(`curl -s -m 12 '${b}/latest.json?t='$(date +%s) | head -c 6000`, 16000) || '')
                            let jj = null
                            try { jj = netupParseJson(raw) } catch (e) {}
                            if (jj && jj.version) {
                                got = jj; gotRaw = raw
                                // 把可达的源提到活动源首位（下次下载直接用这个源）
                                const bi = netupBases.indexOf(b)
                                if (bi > 0) { netupBases.splice(bi, 1); netupBases.unshift(b) }
                                break
                            }
                            lastErr = '源无有效数据'
                        } catch (e) {
                            lastErr = e.message
                        }
                    }
                    if (!got) throw new Error('更新源暂时不可用，请稍后重试')
                    netupInfo = got
                    netupAuthorized = false
                    try { const chk = await sh(DEVICE_AUTH_CHK, 20000); netupAuthorized = /DEVICE-AUTH=OK/.test(String(chk || '')) } catch (e) {}
                    netupAuth = ''
                    toast('检测完成：远端 ' + got.version, 'green')
                } catch (e) {
                    netupInfo = null
                    toast('检测更新失败：' + e.message, 'red')
                }
                netupBusy = false
                await render()
            }
            async function netupInstall() {
                if (!netupInfo || !netupInfo.file) { toast('请先检测更新', 'red'); return }
                const curV = String(VERSION).replace(/^v/, '')
                const remV = String(netupInfo.version || '').replace(/^v/, '')
                if (remV && remV === curV) { toast('当前已是最新版本，将覆盖重装（同版本）', 'orange'); }
                const passEl = document.getElementById('nf_netup_pass')
                let auth = String((passEl ? passEl.value : netupAuth) || '').trim()
                if (!auth && !netupAuthorized) {
                    try { const chk = await sh(DEVICE_AUTH_CHK, 20000); netupAuthorized = /DEVICE-AUTH=OK/.test(String(chk || '')) } catch (e) {}
                    if (!netupAuthorized) {
                        toast('请输入安装授权码（本机未授权）', 'red')
                        const p = document.getElementById('nf_netup_pass'); if (p) { try { p.focus() } catch (e) {} }
                        return
                    }
                }
                const authSafe = String(auth || '').replace(/['"\\`$;|&<>()*?!#~]/g, '')
                const file = String(netupInfo.file).replace(/[^一-龥A-Za-z0-9._-]/g, '')
                const sha = String(netupInfo.sha256 || '').replace(/[^0-9a-f]/g, '').toLowerCase()
                if (!file) { toast('远端文件名无效', 'red'); return }
                netupBusy = '正在下载安装包…'
                await render()
                try {
                    // ── v0.3.8.3 CDN 多源回退下载：主源慢/失败自动切下一个镜像 ──
                    let dlOK = false
                    let dlMsg = ''
                    /* 【v0.3.8.53】分发站已启用下载签名鉴权：裸链接一律 403。
                       先凭授权码（用户输入的，或本机 device.auth 里存的上次所用码）
                       向 18900 换取 ?exp=&sig=，再带签名下载。 */
                    const fileForSig = String(netupInfo.file).replace(/[^\u4e00-\u9fa5A-Za-z0-9._-]/g, '')
                    let dlExp = '', dlSig = ''
                    try {
                        const sigOut = String(await sh(
                            `IM=$(cat /data/u60pro-nfauth/device.imei 2>/dev/null | head -1 | tr -d ' \r\n\t'); ` +
                            `[ -n "$IM" ] || IM=$(/data/plugins/u60pro-devui/tools/qc-imei read 2>/dev/null | grep -E '^[0-9]{14,16}$' | head -1); ` +
                            `CD='${authSafe}'; [ -n "$CD" ] || CD=$(sed -n 's/^code=//p' /data/u60pro-nfauth/device.auth 2>/dev/null | head -1); ` +
                            `if [ -n "$CD" ] && [ -n "$IM" ]; then ` +
                            `NB=$(date +%s)$$; ` +
                            `printf '{"code":"%s","imei":"%s","nonce":"%s","file":"%s"}' "$CD" "$IM" "$NB" '${fileForSig}' > /tmp/nf-dlsig.json; ` +
                            `RB=$(curl -sk -m 15 -H "Content-Type: application/json" --data-binary @/tmp/nf-dlsig.json "http://47.94.247.214:23116/nf/auth/dlsig" 2>/dev/null); ` +
                            `rm -f /tmp/nf-dlsig.json; ` +
                            `EX=$(printf %s "$RB" | tr -d ' ' | cut -d, -f2 | cut -d: -f2 | tr -cd '0-9'); ` +
                            `SG=$(printf %s "$RB" | tr -d ' ' | cut -d, -f3 | cut -d: -f2 | tr -cd '0-9a-f'); ` +
                            `[ -n "$EX" ] && [ -n "$SG" ] && echo "DLSIG-OK $EX $SG"; ` +
                            `fi; echo DLSIG-END`, 30000) || '')
                        const mm = /DLSIG-OK\s+(\d+)\s+([0-9a-f]+)/.exec(sigOut)
                        if (mm) { dlExp = mm[1]; dlSig = mm[2] }
                    } catch (eSig) {}
                    if (!dlExp || !dlSig) {
                        throw new Error('无法获取下载授权（请确认已输入有效授权码，或本机已完成绑定）')
                    }
                    for (const b of netupBases) {
                        netupBusy = '正在下载安装包…'
                        await render()
                        try {
                            // ── v0.3.8.5 下载改为「后台起 curl + 轮询进度」──
                            // 旧实现把整段下载塞进一次 run_shell（超时 320s），期间界面只用
                            // 静态文案「正在下载安装包…」，网速慢时用户会以为卡死。现在改为：
                            // 起一个后台 curl 写 pkg.tar.gz，主循环每 1.5s 读一次文件大小，
                            // 把「已下载 xx% · yy MB / zz MB」实时写回面板。
                            const wantSize = Number(netupInfo.size || 0) || 0
                            const sentinel = '/tmp/nf-net-up/dl.rc'
                            /* 【v0.3.8.12】联通/电信 4G 下「下载慢/下不完」的修复：
                               v1 是一次 curl -m 600 走到底，跨境明文 HTTP 长连接被中途掐断
                               （rc=28/18/56）后只能整包从 0 重来，表现就是反复卡在某个百分比。
                               现在改成「curl -C - 断点续传 + 最多 12 轮重试」：连接断了从已下载
                               字节处继续，既不重头传，也不额外开小分块连接（小分块在 200~600ms
                               RTT 的跨境链路上光握手就要多花十几秒）。 */
                            await sh(`rm -rf /tmp/nf-net-up; mkdir -p /tmp/nf-net-up; rm -f ${sentinel}; ( `
                                + `T=0; RC=0; SZ=0; `
                                + `while [ $T -lt 20 ]; do T=$((T+1)); `
                                + `curl -sSL --connect-timeout 10 -m 900 --speed-limit 1000 --speed-time 60 -C - -o /tmp/nf-net-up/pkg.tar.gz '${b}/${file}?exp=${dlExp}&sig=${dlSig}&t=$(date +%s)'; RC=$?; `
                                + `SZ=$(stat -c %s /tmp/nf-net-up/pkg.tar.gz 2>/dev/null || echo 0); `
                                + `if [ "$RC" = "0" ]; then break; fi; `
                                + `if [ "${wantSize}" -gt 0 ] && [ "$SZ" -ge "${wantSize}" ]; then RC=0; break; fi; `
                                + `case "$RC" in 33) break ;; esac; sleep 1; `
                                + `done; echo "$RC" > ${sentinel} `
                                + `) >/dev/null 2>&1 & echo STARTED`, 25000)
                            const dlT0 = Date.now()
                            let dlDone = false, dlRc = '', gotSize = 0
                            for (;;) {
                                await new Promise(r => setTimeout(r, 1500))
                                let st = ''
                                try { st = String(await sh(`S=$(stat -c %s /tmp/nf-net-up/pkg.tar.gz 2>/dev/null || echo 0); R=$(cat ${sentinel} 2>/dev/null || echo _); echo "$S $R"`, 12000) || '') } catch (e3) { st = '' }
                                const mp = /^(\d+)\s+(\S+)/.exec(st.trim())
                                if (mp) { gotSize = Number(mp[1]) || 0; dlRc = mp[2] }
                                const mb = (n) => (n / 1048576).toFixed(1) + 'MB'
                                const pct = wantSize > 0 ? Math.min(99, Math.floor(gotSize * 100 / wantSize)) : 0
                                netupBusy = wantSize > 0
                                    ? `正在下载安装包… ${pct}%（${mb(gotSize)} / ${mb(wantSize)}）`
                                    : `正在下载安装包… 已接收 ${mb(gotSize)}`
                                const jb = document.getElementById('nf_jbar'); if (jb) jb.style.width = (wantSize > 0 ? pct : 30) + '%'
                                const mEl2 = document.getElementById('nf_jmsg'); if (mEl2) mEl2.textContent = netupBusy
                                if (dlRc !== '_' && dlRc !== '') { dlDone = true; break }
                                if (Date.now() - dlT0 > 1800000) { dlRc = 'timeout'; dlDone = true; break }
                            }
                            if (dlDone && String(dlRc).trim() === '0' && gotSize > 100000) {
                                if (gotSize >= 120 * 1048576) { dlMsg = 'rc=big'; }
                                else {
                                    const bi = netupBases.indexOf(b)
                                    if (bi > 0) { netupBases.splice(bi, 1); netupBases.unshift(b) }
                                    dlOK = true
                                    break
                                }
                            } else {
                                dlMsg = 'rc=dl(' + String(dlRc).trim() + ')'
                                await sh('rm -rf /tmp/nf-net-up').catch(() => {})
                            }
                        } catch (e) {
                            dlMsg = e.message
                        }
                    }
                    if (!dlOK) throw new Error('安装包下载失败，请检查网络后重试')
                    netupBusy = '下载完成，正在校验…'
                    await render()
                    if (sha) {
                        const hs = await sh(`sha256sum /tmp/nf-net-up/pkg.tar.gz 2>/dev/null | cut -d' ' -f1`, 30000)
                        if (String(hs).trim().toLowerCase() !== sha) throw new Error('SHA256 校验失败（下载包与 latest.json 不符）')
                    }
                    await sh(`NFH=$(head -c 6 /tmp/nf-net-up/pkg.tar.gz 2>/dev/null); case "$NFH" in NFENC1) rm -f /tmp/.nf-pkgpass; PKAPI="http://47.94.247.214:23116/nf/auth/pkgkey"; IM=$(cat /data/u60pro-nfauth/device.imei 2>/dev/null | head -1 | tr -d ' \r\n\t'); [ -n "$IM" ] || IM=$(/data/plugins/u60pro-devui/tools/qc-imei read 2>/dev/null | grep -E "^[0-9]{14,16}$" | head -1); CD='${authSafe}'; [ -n "$CD" ] || CD=$(sed -n 's/^code=//p' /data/u60pro-nfauth/device.auth 2>/dev/null | head -1); if [ -n "$CD" ] && [ -n "$IM" ]; then NB=$(date +%s)$$; printf '{"code":"%s","imei":"%s","nonce":"%s"}' "$CD" "$IM" "$NB" > /tmp/nf-pkgkey.json; RB=$(curl -sk -m 12 -H "Content-Type: application/json" --data-binary @/tmp/nf-pkgkey.json "$PKAPI" 2>/dev/null); rm -f /tmp/nf-pkgkey.json; PP=$(printf %s "$RB" | sed -n 's/.*pkgpass[^A-Za-z0-9]*\([^"]*\)".*/\\1/p'); [ -n "$PP" ] && printf %s "$PP" > /tmp/.nf-pkgpass; fi; PWS=$(cat /tmp/.nf-pkgpass 2>/dev/null); [ -n "$PWS" ] || { echo rc=6; exit 6; }; DEC=0; for K in "$PWS"; do [ -n "$K" ] || continue; tail -c +8 /tmp/nf-net-up/pkg.tar.gz | openssl enc -d -aes-256-cbc -pbkdf2 -iter 10000 -md sha256 -pass "pass:$K" > /tmp/nf-net-up/plain.tgz 2>/dev/null; gzip -t /tmp/nf-net-up/plain.tgz 2>/dev/null && { DEC=1; break; }; done; [ "$DEC" = 1 ] || { rm -rf /tmp/nf-net-up; echo rc=6; exit 6; }; mv -f /tmp/nf-net-up/plain.tgz /tmp/nf-net-up/pkg.tar.gz ;; esac; gzip -t /tmp/nf-net-up/pkg.tar.gz || { rm -rf /tmp/nf-net-up; echo rc=gz; exit 1; }; rm -rf /tmp/nf-net-up/stage; mkdir -p /tmp/nf-net-up/stage; tar -xzf /tmp/nf-net-up/pkg.tar.gz -C /tmp/nf-net-up/stage || { rm -rf /tmp/nf-net-up; echo rc=tar; exit 1; }; TOP=$(ls /tmp/nf-net-up/stage | head -1); [ -d /tmp/nf-net-up/stage/$TOP ] && { mv /tmp/nf-net-up/stage/$TOP/* /tmp/nf-net-up/stage/; rmdir /tmp/nf-net-up/stage/$TOP 2>/dev/null; }; [ -f /tmp/nf-net-up/stage/install.sh ] && [ -f /tmp/nf-net-up/stage/plugin/u60pro-devui ] || { rm -rf /tmp/nf-net-up; echo rc=st; exit 1; }; if [ -f /tmp/nf-net-up/stage/SHA256SUMS ]; then cd /tmp/nf-net-up/stage; BAD=0; while read -r H F; do [ -n "$H" ] || continue; FF=$(echo "$F" | sed 's/^\*//; s|^\./||'); [ -f "$FF" ] || continue; A=$(sha256sum "$FF" 2>/dev/null | cut -d' ' -f1); [ "$A" = "$H" ] || { BAD=1; break; }; done < SHA256SUMS; cd /; [ "$BAD" = 0 ] || { rm -rf /tmp/nf-net-up; echo rc=sha; exit 1; }; fi; echo CHECK-OK`, 120000)
                    netupBusy = '校验通过，正在安装…'
                    await render()
                    const RUNDIR = '/tmp/nf-run'
                    /* 【2026-11-16 修复 · 现场故障就在这一行】
                     * 用户截图中的失败：面板写「本机已授权」，提示可留空；
                     * 一键在线安装却报「安装包没有收到授权码；本次未产生任何文件改动」。
                     * 根因是这里拼命令时只给了 --auth=''，没给 --allow-bound，
                     * 而 install.sh 的授权闸门只认 --allow-bound 才接受本机凭据。
                     * 现在按实测结果补上（DEVICE_AUTH_CHK 校验 IMEI 签名 + 账本核销，
                     * 与 install.sh 的 nf_device_authorized 等价）。 */
                    let boundArg = ''
                    try {
                        const chk2 = await sh(DEVICE_AUTH_CHK, 20000)
                        if (/DEVICE-AUTH=OK/.test(String(chk2 || ''))) { boundArg = ' --allow-bound'; netupAuthorized = true }
                    } catch (e2) {}
                    await sh(`rm -rf ${RUNDIR}; mkdir -p ${RUNDIR}; : > ${RUNDIR}/install.log; cd /tmp/nf-net-up/stage && nohup sh install.sh --update --auth='${authSafe}'${boundArg} > ${RUNDIR}/install.log 2>&1 </dev/null & echo STARTED`, 30000)
                    let log = ''
                    const t0 = Date.now()
                    for (;;) {
                        await new Promise(r => setTimeout(r, 2000))
                        try { log = String(await sh(`cat ${RUNDIR}/install.log 2>/dev/null | tail -c 4000`, 15000) || '') } catch (e1) { if (Date.now() - t0 > 300000) break; netupBusy = '服务正在重启，等待恢复…'; continue }
                        if (/INSTALL-OK|FATAL:|AUTH-BOUND|AUTH-CONSUMED/.test(log)) break
                        if (/AUTHGATE=(?!OK\b|DEVICE-OK\b)/.test(log)) break
                        if (/AUTH-(FAIL|NEED|USED|POOL-BROKEN)/.test(log)) break
                        // 安装进程已结束（install.sh 退出）即视为安装完成，避免 INSTALL-OK 因
                        // stdout/管道问题丢失时面板一直读秒。结果由下方 gateTxt 判定。
                        let alive = '?'
                        try { alive = String(await sh(`pgrep -f 'install.sh --update' >/dev/null 2>&1 && echo Y || echo N`, 10000) || '?').trim() } catch (e2) {}
                        if (alive === 'N') break
                        const sec = Math.round((Date.now() - t0) / 1000)
                        netupBusy = `安装中…已等待 ${sec} 秒（服务会重启一次，属正常）`
                        const mEl = $('#nf_jmsg'); if (mEl) mEl.textContent = netupBusy
                        if (Date.now() - t0 > 300000) break
                    }
                    const gateTxt = String(log || '')
                    const GATE_PASS = ['OK', 'DEVICE-OK']
                    const mGate = /AUTHGATE=([A-Z-]+)/.exec(gateTxt)
                    const mOld = /AUTH-(OK|FAIL|NEED|USED|POOL-BROKEN)/.exec(gateTxt)
                    const gateVerdict = mGate ? mGate[1] : (mOld ? mOld[1] : '')
                    if (gateVerdict && GATE_PASS.indexOf(gateVerdict) < 0) {
                        const whyGate = { 'FAIL': '安装授权码无效（不在本批发行码池内，或输入不完整）', 'USED': '该授权码已被使用过（一码一次）', 'NEED': '安装包没有收到授权码', 'POOL-BROKEN': '安装包内的授权码池读不出来' }
                        toast((whyGate[gateVerdict] || ('安装被授权码阻止（' + gateVerdict + '）')) + '，未产生任何文件改动', 'red')
                        await sh(`rm -rf ${RUNDIR} /tmp/nf-net-up`).catch(() => {})
                        netupBusy = false; await render(); return
                    }
                    await sh(`rm -rf ${RUNDIR} /tmp/nf-net-up`).catch(() => {})
                    if (/INSTALL-OK/.test(gateTxt)) toast('在线更新完成，屏幕程序已重启', 'green')
                    else if (/FATAL:/.test(gateTxt)) { const mf = /FATAL:\s*(.+)/.exec(gateTxt); toast('安装失败：' + (mf ? mf[1] : '未知原因') + '（详见设备日志）', 'red') }
                    else if (/WARN:/.test(gateTxt)) toast('安装已完成，但屏幕程序未起来', 'orange')
                    else toast('安装已提交，设备正在后台完成，请稍后刷新', 'orange')
                } catch (e) {
                    await sh('rm -rf /tmp/nf-net-up').catch(() => {})
                    toast('在线更新失败：' + e.message, 'red')
                }
                netupBusy = false
                await render(); return refresh()
            }
            if (a === 'up:on' || a === 'up:off') {
                rpBusy2 = true; await render()
                try {
                    const raw = await sh(a === 'up:on' ? RP_ON : RP_OFF, 60000)
                    const ph = (/\"phase\":\"([a-z_]+)\"/.exec(raw) || [])[1]
                    const info = rpPhase(ph)
                    toast((a === 'up:on' ? '中继已开启 · ' : '中继已停止 · ') + info[0], a === 'up:off' ? 'green' : (ph === 'preflight_failed' ? 'red' : 'green'))
                } catch (e) { toast(e.message, 'red') }
                rpBusy2 = false; return refresh()
            }
            if (a.startsWith('up:band:')) {
                const b = +a.slice(8) === 2 ? 2 : 5
                if (!confirm('切换工作频段会重启该频段的 Wi-Fi（当前连接会断开重连）。继续？')) return
                rpBusy2 = true; await render()
                try { await sh(rpBandCmd(b), 60000); toast('工作频段已切到 ' + b + 'G', 'green') }
                catch (e) { toast(e.message, 'red') }
                rpBusy2 = false; return refresh()
            }
            if (a === 'up:scan') {
                rpBusy2 = true; await render()
                try {
                    const raw = String(await sh(RP_SCAN, 60000)).trim()
                    let j = null
                    try { j = JSON.parse(raw.slice(raw.indexOf('{'))) } catch (e) {}
                    const why = { not_installed: '中继引擎未安装', preflight_failed: '预检失败：热点被占用或访客网络开着', scan_failed: '扫描失败：驱动忙，稍后再试', band_failed: '频段切换失败' }
                    if (!j || j.error) throw new Error(why[(j && j.error) || ''] || ('扫描无返回：' + raw.slice(0, 120)))
                    rpScan = (j.networks || []).slice().sort((x, y) => (Number(y.signal) || -999) - (Number(x.signal) || -999))
                    await loadUplink()          // 扫描会顺带把引擎打开，状态要一起刷新
                    toast(rpScan.length ? '扫描完成，共 ' + rpScan.length + ' 个网络' : '扫描完成，当前频段没有发现网络', 'green')
                } catch (e) { toast(e.message, 'red') }
                rpBusy2 = false; await render()
                return
            }
            if (a.startsWith('up:pick:')) {
                const n = rpScan[+a.slice(8)]
                if (!n) return
                rpPick = Object.assign({}, n, { ssid: rpNetName(n) })
                return render()
            }
            if (a === 'up:unpick') { rpPick = null; return render() }
            if (a.startsWith('up:pw:')) {
                const i = +a.slice(6)
                if (rpShowPw.has(i)) rpShowPw.delete(i); else rpShowPw.add(i)
                return render()
            }
            if (a.startsWith('up:forget:')) {
                const key = a.slice(10)
                const name = hexToText(key.replace(/^[25]-/, '')) || key
                if (!confirm('删除已保存的网络「' + name + '」？正在使用时会立刻断开。')) return
                rpBusy2 = true; await render()
                try { await sh(rpForgetCmd(key), 60000); toast('已删除 ' + name, 'green') }
                catch (e) { toast(e.message, 'red') }
                rpBusy2 = false; return refresh()
            }
            if (a.startsWith('up:use:')) {
                const key = a.slice(7)
                rpBusy2 = true; await render()
                try { const out = await sh(rpUseCmd(key), 60000); toast(/started/.test(out) ? '正在连接…' : ('连接未启动：' + out.slice(0, 80)), /started/.test(out) ? 'green' : 'red') }
                catch (e) { toast(e.message, 'red') }
                rpBusy2 = false; return refresh()
            }
            if (a === 'up:add') {
                const iS = $('#nf_rpssid'), iP = $('#nf_rppw'), iSec = $('#nf_rpsec')
                const ssid = (iS && iS.value || '').trim()
                const sec = (iSec && iSec.value) || 'wpa2'
                const pw = (iP && iP.value) || ''
                if (!ssid) return toast('请填写 SSID', 'red')
                if (sec !== 'open' && pw.length < 8) return toast('WPA2 密码至少 8 位', 'red')
                const same = rpPick && (rpPick.ssid || hexToText(rpPick.hex)) === ssid
                const hex = same ? rpPick.hex : textToHex(ssid)
                if (!hex) return toast('SSID 编码失败', 'red')
                const bssid = same && rpPick.bssid ? rpPick.bssid : ''
                const freq = same && rpPick.freq ? String(rpPick.freq) : ''
                rpBusy2 = true; await render()
                try {
                    const out = await sh(rpConnectCmd(hex, pw ? b64e(pw) : '', bssid, freq, sec === 'open'), 60000)
                    if (/started/.test(out)) toast('正在连接 ' + ssid + '…', 'green')
                    else throw new Error(out.slice(0, 140) || '启动失败')
                } catch (e) { toast(e.message, 'red') }
                rpBusy2 = false; return refresh()
            }
            if (a === 'up:portalcheck') {
                rpBusy2 = true; await render()
                try {
                    const raw = String(await sh(RP_PORTAL_CHECK, 40000)).trim()
                    // 返回形如 PORTAL|online / PORTAL|need_auth|<url> / PORTAL|offline
                    const parts = raw.split('|')
                    const kind = parts[1] || ''
                    if (kind === 'online') {
                        toast('当前已能正常上网，无需网页认证', 'green')
                    } else if (kind === 'need_auth') {
                        toast('检测到需要网页认证，已获取认证页地址', 'orange')
                    } else {
                        // offline：把后端原样透出，方便判断是没连上还是热点不可用
                        toast('未检测到认证页（' + (raw.slice(0, 60) || '无回应') + '）', 'red')
                    }
                } catch (e) { toast(e.message, 'red') }
                rpBusy2 = false; return refresh()
            }
            if (a === 'up:portalopen') {
                const el = $('#nf_portalurl')
                const url = (el && el.value || '').trim()
                if (!url) return toast('还没有取到认证页地址，请先点「重新检测」', 'red')
                // 认证页一般在运营商/酒店的内网，必须由用户自己的浏览器打开；
                // 后台运行在设备上，无法直接跳转宿主浏览器，所以这里复制到剪贴板并给出提示。
                let copied = false
                try {
                    if (navigator.clipboard && navigator.clipboard.writeText) {
                        await navigator.clipboard.writeText(url); copied = true
                    }
                } catch (e) { /* http 页面下 clipboard 可能不可用 */ }
                if (!copied) {
                    try {
                        const ta = document.createElement('textarea')
                        ta.value = url; ta.style.position = 'fixed'; ta.style.opacity = '0'
                        document.body.appendChild(ta); ta.select(); document.execCommand('copy')
                        document.body.removeChild(ta); copied = true
                    } catch (e) { /* 忽略 */ }
                }
                // 同时尝试直接打开（同一浏览器能访问到内网时有效）
                try { window.open(url, '_blank') } catch (e) { /* 忽略 */ }
                toast(copied ? '认证页地址已复制，请在新窗口/手机浏览器中打开完成登录' : '请手动复制地址到浏览器打开：' + url.slice(0, 60), 'green')
                return
            }
            if (a.startsWith('ps:')) {
                const parts = a.split(':')
                const iface = parts[1], v = parts[2]
                await sh(WIFI_PS_SET.replace('$1', v), 15000)
                toast(`${iface} 节能已${v === 'on' ? '开启' : '关闭'}`, 'green')
                await loadWifi(); return render()
            }
            if (a.startsWith('band:')) {
                const parts = a.split(':')
                const b = parts[1], v = parts[2]
                if (!confirm('切换频段会重载 Wi-Fi，可能短暂断网。继续？')) return
                await sh(WIFI_BAND_SET.replace('$1', b).replace('$2', v), 20000)
                toast('频段已切换', 'green')
                await loadWifi(); return render()
            }
            if (a.startsWith('cov:')) {
                const m = a.slice(4)
                if (!confirm('切换功率模式会重载 Wi-Fi，可能短暂断网。继续？')) return
                await sh(WIFI_COVERAGE_SET.replace('$1', m), 20000)
                toast('功率模式已切换', 'green')
                await loadWifi(); return render()
            }
            if (a === 'at:ca') {
                atBusy = true; await render()
                try {
                    const raw = await sh(AT_RUN, 50000)
                    const q = parseAt(raw, 'QCAINFO')
                    const z = parseAt(raw, 'ZCAINFO')
                    if (/^busy$/m.test(q) && /^busy$/m.test(z)) throw new Error('AT 通道被占用，几秒后再试')
                    const cells = []
                    String(q).split('\n').forEach(line => {
                        const m = line.match(/\+QCAINFO:\s*"SCC[^"]*",\s*(\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)/i)
                        if (m) cells.push({ pci: m[1], arfcn: m[2], band: 'B' + m[3], bw: m[4] })
                    })
                    atResult = cells.length ? cells : null
                    if (cells.length) atNote = ''
                    else if (/CA Info only available on LTE/i.test(z)) atNote = 'AT 层：' + z.split('\n').filter(l => /ZCAINFO|CA Info/i.test(l)).join(' ').trim()
                    else atNote = z ? 'AT 层无 CA 数据：' + z.split('\n').slice(0, 2).join(' ').slice(0, 120) : 'AT 层无响应'
                    toast(cells.length ? `读取到 ${cells.length} 个 CA 辅载波` : '未解析到 CA 载波', cells.length ? 'green' : 'red')
                } catch (e) { toast(e.message, 'red') }
                atBusy = false; return render()
            }
            if (a === 'mm:start' || a === 'mm:stop' || a === 'mm:restart') {
                mmBusy = true; await render()
                const op = a.slice(3)
                try { await sh(`${MMDET}; sh ${MIHOMO} ${op} >/dev/null 2>&1; echo ok`, 60000); toast('遥望已' + (op === 'start' ? '启动' : op === 'stop' ? '停止' : '重启'), 'green') }
                catch (e) { toast(e.message, 'red') }
                mmBusy = false; await loadYaowang(); return render()
            }
            if (a === 'mm:reload-ipset') {
                mmBusy = true; await render()
                try { await sh(`${MMDET}; sh ${MIHOMO} reload-ipset`, 30000); toast('路由数据已重载', 'green') }
                catch (e) { toast('路由重载失败：' + e.message, 'red') }
                mmBusy = false; await loadYaowang(); return render()
            }
            if (a === 'mmauto:1' || a === 'mmauto:0') {
                await sh(SET_MMAUTO.replace('$1', a.slice(7)))
                toast('自启已' + (a.slice(7) === '1' ? '开启' : '关闭'), 'green')
                await loadYaowang(); return render()
            }
            if (a === 'mm:restore') {
                if (!confirm('恢复遥望默认配置？\n将用随包保留的默认配置覆盖当前 config.yaml（现网配置会先备份成 config.yaml.bak.*），随后重启遥望。')) return
                mmBusy = true; await render()
                try { await sh(`sh ${D}/mm-default.sh restore >/dev/null 2>&1; echo ok`, 60000); toast('已恢复默认配置', 'green') }
                catch (e) { toast(e.message, 'red') }
                mmBusy = false; await loadYaowang(); return render()
            }
            if (a.startsWith('ywg:')) {
                try { ywGroup = decodeURIComponent(escape(atob(a.slice(4)))) } catch (e) { ywGroup = '' }
                await loadYaowang(); return render()
            }
            if (a.startsWith('ywtog:')) {
                let name = ''
                try { name = decodeURIComponent(escape(atob(a.slice(6)))) } catch (e) { return toast('代理组名称解析失败', 'red') }
                if (ywOpenGroups.has(name)) ywOpenGroups.delete(name); else ywOpenGroups.add(name)
                return render()
            }
            if (a.startsWith('ywdelaynode:')) {
                let name = ''
                try { name = decodeURIComponent(escape(atob(a.slice(12)))) } catch (e) { return toast('节点名称解析失败', 'red') }
                mmBusy = true; await render()
                try {
                    const data = await mmFetch('/proxies/' + encodeURIComponent(name) + '/delay?url=http%3A%2F%2Fwww.gstatic.com%2Fgenerate_204&timeout=5000', { timeout: 15000 })
                    YW.delay = Object.assign({}, YW.delay || {}, { [name]: Number(data && data.delay) || 0 })
                    toast(YW.delay[name] ? `测速完成：${YW.delay[name]} ms` : '节点连接超时', YW.delay[name] ? 'green' : 'red')
                } catch (e) { YW.delay = Object.assign({}, YW.delay || {}, { [name]: 0 }); toast('节点测速失败：' + e.message, 'red') }
                mmBusy = false; await loadYaowang(); return render()
            }
            if (a.startsWith('ywsel:')) {
                const p = a.split(':')
                let group = '', node = ''
                try { group = decodeURIComponent(escape(atob(p[1]))); node = decodeURIComponent(escape(atob(p[2]))) } catch (e) { return toast('节点名称解析失败', 'red') }
                mmBusy = true; await render()
                try {
                    await mmFetch('/proxies/' + encodeURIComponent(group), {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ name: node })
                    })
                    toast('已切换到 ' + node, 'green')
                } catch (e) { toast(e.message, 'red') }
                mmBusy = false; await loadYaowang(); return render()
            }
            if (a.startsWith('ywdelay:')) {
                let group = ''
                try { group = decodeURIComponent(escape(atob(a.slice(8)))) } catch (e) { return toast('代理组名称解析失败', 'red') }
                mmBusy = true; await render()
                try {
                    const path = encodeURIComponent(group)
                    const data = await mmFetch('/group/' + path + '/delay?url=http%3A%2F%2Fwww.gstatic.com%2Fgenerate_204&timeout=5000', { timeout: 60000 })
                    YW.delay = Object.assign({}, YW.delay || {}, data || {})
                    toast('测速完成：' + Object.keys(YW.delay).length + ' 个节点', 'green')
                } catch (e) { toast('测速失败：' + e.message, 'red') }
                mmBusy = false; await loadYaowang(); return render()
            }
            if (a.startsWith('ywmode:')) {
                const mode = a.slice(7)
                if (!['rule', 'global', 'direct'].includes(mode)) return
                mmBusy = true; await render()
                try {
                    await mmFetch('/configs', {
                        method: 'PATCH',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ mode })
                    })
                    YW.mode = mode; toast('模式已切换：' + ({ rule: '规则', global: '全局', direct: '直连' })[mode], 'green')
                } catch (e) { toast('模式切换失败：' + e.message, 'red') }
                mmBusy = false; await loadYaowang(); return render()
            }
            if (a.startsWith('ywblk:')) {
                const ip = a.slice(6)
                if (!/^(\d{1,3}\.){3}\d{1,3}$/.test(ip)) return toast('IP 地址无效', 'red')
                const blocked = new Set(YW.blockList || [])
                const willBlock = !blocked.has(ip)
                if (willBlock && !confirm('拉黑 ' + ip + '？该设备的全部转发流量将被丢弃。')) return
                if (!willBlock && !confirm('解禁 ' + ip + '？恢复该设备的转发流量。')) return
                mmBusy = true; await render()
                try {
                    const ensure = 'iptables -L ywblock -n >/dev/null 2>&1 || { iptables -N ywblock; iptables -I forwarding_rule 1 -j ywblock; }'
                    if (willBlock) await sh(ensure + '; iptables -I ywblock 1 -s ' + ip + ' -j DROP; grep -qx ' + ip + ' /data/plugins/mihomo/blocked.txt 2>/dev/null || echo ' + ip + ' >> /data/plugins/mihomo/blocked.txt', 10000)
                    else await sh('iptables -D ywblock -s ' + ip + ' -j DROP 2>/dev/null; sed -i /' + ip.replace(/\./g, '\\.') + '/d /data/plugins/mihomo/blocked.txt 2>/dev/null; true', 10000)
                    toast(willBlock ? '已拉黑 ' + ip : '已解禁 ' + ip, 'green')
                } catch (e) { toast('操作失败：' + e.message, 'red') }
                mmBusy = false; await loadYaowang(); return render()
            }
            if (a.startsWith('ywkill:')) {
                const id = a.slice(7)
                if (!confirm(id ? '断开这条连接？' : '断开当前全部活动连接？')) return
                try {
                    if (id) await mmFetch('/connections/' + encodeURIComponent(id), { method: 'DELETE' })
                    else await mmFetch('/connections', { method: 'DELETE' })
                    toast(id ? '连接已断开' : '全部连接已断开', 'green')
                } catch (e) { toast(e.message, 'red') }
                await loadYaowang(); return render()
            }
            if (a.startsWith('ywup:')) {
                let name = ''
                try { name = decodeURIComponent(escape(atob(a.slice(5)))) } catch (e) { return toast('订阅名称解析失败', 'red') }
                mmBusy = true; await render()
                try {
                    await mmFetch('/providers/proxies/' + encodeURIComponent(name), { method: 'PUT', timeout: 90000 })
                    toast('订阅更新已完成：' + name, 'green')
                } catch (e) { toast('订阅更新失败：' + e.message, 'red') }
                mmBusy = false; await loadYaowang(); return render()
            }
            if (a.startsWith('ywsub:')) {
                const q = a.split(':'), op = q[1], slotNo = Number(q[2])
                if (op === 'cancel') { YW.subEdit = 0; return render() }
                if (op === 'edit') { YW.subEdit = slotNo; return render() }
                if (![1, 2, 3].includes(slotNo)) return toast('订阅槽位无效', 'red')
                const input = $('#nf_sub_url_' + slotNo)
                const currentDef = (YW.subDefs || [])[slotNo] || {}
                const url = input ? input.value.trim() : String(currentDef.url || '').trim()
                if (op !== 'clear' && url && !/^https?:\/\//i.test(url)) return toast('订阅地址必须以 http:// 或 https:// 开头', 'red')
                const base = YW.cfgText || await sh(MM_CFG_GET, 12000)
                const defs = parseSubProviders(base)
                defs[slotNo] = { name: (defs[slotNo] && defs[slotNo].name) || ('机场' + slotNo), url: op === 'clear' ? '' : url }
                if (op === 'update') {
                    if (!url) return toast('请先添加订阅地址', 'red')
                    mmBusy = true; await render()
                    try {
                        await mmFetch('/providers/proxies/' + encodeURIComponent(defs[slotNo].name), { method: 'PUT', timeout: 90000 })
                        toast(`机场订阅${slotNo} 更新完成`, 'green')
                    } catch (e) { toast('订阅更新失败：' + e.message, 'red') }
                    mmBusy = false; await loadYaowang(); return render()
                }
                let text
                try { text = updateSubConfig(base, defs) } catch (e) { return toast(e.message, 'red') }
                mmBusy = true; await render()
                try {
                    const payload = b64e(text)
                    await sh(`${MMDET}; D=$MM; printf '%s' '${payload}' > /tmp/nf-sub-b64; base64 -d /tmp/nf-sub-b64 > $D/.config-sub-test.yaml; $D/mihomo -t -d $D -f $D/.config-sub-test.yaml >/tmp/nf-sub-test.log 2>&1 || { cat /tmp/nf-sub-test.log; rm -f $D/.config-sub-test.yaml /tmp/nf-sub-b64; exit 1; }; [ -f $D/config.yaml.default ] || { echo 'config.yaml.default 缺失，拒绝修改'; rm -f $D/.config-sub-test.yaml /tmp/nf-sub-b64; exit 1; }; cp -a $D/config.yaml $D/config.yaml.bak.$(date +%s) 2>/dev/null || true; mv $D/.config-sub-test.yaml $D/config.yaml; chmod 600 $D/config.yaml; rm -f /tmp/nf-sub-b64; sh $D/mm.sh restart >/tmp/nf-sub-restart.log 2>&1 || { cat /tmp/nf-sub-restart.log; exit 1; }; cat /tmp/nf-sub-restart.log; echo SUBSCRIPTION-SAVED`, 65000)
                    YW.cfgText = text; YW.cfgSize = fsz(text.length); YW.subDefs = parseSubProviders(text)
                    YW.subEdit = 0
                    toast(op === 'clear' ? `机场订阅${slotNo} 已清空` : `机场订阅${slotNo} 已保存并重启遥望`, 'green')
                } catch (e) { toast('订阅保存失败，原配置未替换：' + e.message, 'red') }
                mmBusy = false; await loadYaowang(); return render()
            }
            if (a.startsWith('ywa:')) {
                const page = a.slice(4)
                if (['cfg', 'data', 'rule', 'inst'].includes(page)) { ywTab = 'adv'; ywAdvTab = page; YW.error = ''; return refresh() }
            }
            if (a.startsWith('ywlog:')) {
                const op = a.slice(6)
                if (['debug', 'info', 'warning', 'error', 'silent'].includes(op)) { YW.logLevel = op; YW.logText = ''; return render() }
                if (op === 'clear') { YW.logText = ''; return render() }
                ywBusy2 = true; await render()
                try {
                    if (op === 'api') {
                        // /logs 也是流式端点，只取 5 秒快照
                        const txt = await mmFetch('/logs?level=' + (YW.logLevel || 'info'), { timeout: 5000 })
                        YW.logText = String(txt || '').slice(0, 12000)
                    } else {
                        YW.logText = await sh('tail -n 80 /data/plugins/mihomo/logs/mihomo.log 2>/dev/null || echo "日志文件不存在"', 10000)
                    }
                } catch (e) { YW.logText = '读取失败：' + e.message }
                ywBusy2 = false; return render()
            }
            if (a === 'ywcfg:load') {
                ywBusy2 = true; await render()
                try { YW.cfgText = await sh(MM_CFG_GET, 12000); YW.cfgSize = fsz(YW.cfgText.length); YW.cfgMsg = '已读取'; YW.cfgBad = false }
                catch (e) { YW.cfgMsg = e.message; YW.cfgBad = true }
                ywBusy2 = false; return render()
            }
            if (a === 'ywcfg:test') {
                const text = $('#nf_cfg_e') ? $('#nf_cfg_e').value : (YW.cfgText || '')
                if (!text.trim()) return toast('配置内容为空', 'red')
                ywBusy2 = true; YW.cfgMsg = '正在写入临时文件并检查…'; YW.cfgBad = false; await render()
                try {
                    const payload = b64e(text)
                    YW.cfgMsg = await sh(`${MMDET}; D=$MM; printf '%s' '${payload}' | base64 -d > $D/.config-test.yaml; $D/mihomo -t -d $D -f $D/.config-test.yaml 2>&1; rc=$?; rm -f $D/.config-test.yaml; exit $rc`, 30000)
                    YW.cfgBad = !/configuration file .* test is successful|test is successful|configuration test is successful/i.test(YW.cfgMsg)
                } catch (e) { YW.cfgMsg = e.message; YW.cfgBad = true }
                ywBusy2 = false; return render()
            }
            if (a === 'ywcfg:save') {
                const text = $('#nf_cfg_e') ? $('#nf_cfg_e').value : (YW.cfgText || '')
                if (!text.trim()) return toast('配置内容为空', 'red')
                const payload = b64e(text)
                mmBusy = true; await render()
                try {
                    await sh(`${MMDET}; D=$MM; printf '%s' '${payload}' > /tmp/nf-config-b64; base64 -d /tmp/nf-config-b64 > $D/.config-test.yaml; $D/mihomo -t -d $D -f $D/.config-test.yaml >/tmp/nf-config-test.log 2>&1 || { cat /tmp/nf-config-test.log; rm -f $D/.config-test.yaml /tmp/nf-config-b64; exit 1; }; cp -a $D/config.yaml $D/config.yaml.bak.$(date +%s) 2>/dev/null || true; mv $D/.config-test.yaml $D/config.yaml; chmod 600 $D/config.yaml; rm -f /tmp/nf-config-b64; sh $D/mm.sh restart >/tmp/nf-config-restart.log 2>&1 || { cat /tmp/nf-config-restart.log; exit 1; }; cat /tmp/nf-config-restart.log; echo CONFIG-SAVED`, 65000)
                    YW.cfgText = text; YW.cfgSize = fsz(text.length); YW.cfgMsg = '配置测试通过，备份已生成，保存并重启成功'; YW.cfgBad = false; toast('配置已保存并生效', 'green')
                } catch (e) { YW.cfgMsg = e.message; YW.cfgBad = true; toast('保存失败，已保留原配置：' + e.message, 'red') }
                mmBusy = false; await loadYaowang(); return render()
            }
            if (a === 'mm:check-update') {
                mmBusy = true; await render()
                try {
                    const raw = await sh(`curl -fsSL --connect-timeout 10 --max-time 20 -H 'Accept: application/vnd.github+json' https://api.github.com/repos/MetaCubeX/mihomo/releases/latest 2>/dev/null | tr ',' '\\n' | grep tag_name | cut -d: -f2 | tr -d ' "'`, 30000)
                    const ver = String(raw).trim()
                    if (!/^v[0-9]/.test(ver)) throw new Error('未获取到版本号：' + (ver || '空响应'))
                    YW.cloudVer = ver
                    const local = (YW.binVer.match(/v[0-9]+\.[0-9]+\.[0-9]+/) || [''])[0]
                    toast(ver === local ? '内核已是最新 ' + ver : '发现新版本 ' + ver + '（当前 ' + (local || '未知') + '）', ver === local ? 'green' : 'amber')
                } catch (e) { toast('检查更新失败：' + e.message, 'red') }
                mmBusy = false; return render()
            }
            if (a === 'mm:update-kernel') {
                if (!YW.cloudVer) { toast('请先「检查更新」获取远端版本', 'amber'); return }
                const local = (YW.binVer.match(/v[0-9]+\.[0-9]+\.[0-9]+/) || [''])[0]
                if (YW.cloudVer === local && !confirm('云端 ' + YW.cloudVer + ' 与本地相同，仍要强制重装内核？')) return
                if (!confirm('更新内核到 ' + YW.cloudVer + '？将停止遥望、备份旧内核，完成后自动重启。')) return
                mmBusy = true; await render()
                try {
                    const arch = (await sh('uname -m', 8000)).trim() === 'x86_64' ? 'amd64' : 'arm64'
                    const url = 'https://ghproxy.net/https://github.com/MetaCubeX/mihomo/releases/download/' + YW.cloudVer + '/mihomo-linux-' + arch + '-' + YW.cloudVer + '.gz'
                                        await sh(`${MMDET}; D=$MM; T=/tmp/nf-kernel.gz; rm -f $T; curl -fsSL --connect-timeout 15 --max-time 300 ${url} -o $T && [ $(stat -c %s $T) -gt 5000000 ] || { cat $T 2>/dev/null | head -c 200; rm -f $T; exit 1; }; gunzip -c $T > $D/mihomo.new && rm -f $T; [ $(stat -c %s $D/mihomo.new) -gt 5000000 ] || { rm -f $D/mihomo.new; exit 1; }; sh $D/mm.sh stop 2>/dev/null; [ -x $D/mihomo ] && cp -a $D/mihomo $D/mihomo.bak; mv $D/mihomo.new $D/mihomo; chmod 755 $D/mihomo; $D/mihomo -v 2>/dev/null | head -1`, 320000)
                    YW.cloudVer = ''; toast('内核已更新，正在重启遥望', 'green')
                    await sh(`${MMDET}; sh $MM/mm.sh start`, 60000).catch(() => {})
                } catch (e) {
                    toast('内核更新失败：' + e.message + '，正在恢复', 'red')
                    await sh(`${MMDET}; D=$MM; [ -x $D/mihomo.bak ] && { mv -f $D/mihomo.bak $D/mihomo; chmod 755 $D/mihomo; }; rm -f $D/mihomo.new /tmp/nf-kernel.gz; sh $D/mm.sh start 2>/dev/null`, 60000).catch(() => {})
                }
                mmBusy = false; await loadYaowang(); return render()
            }
            if (a === 'mm:upload-kernel') {
                const fi = document.getElementById('nf_yw_kernel_file')
                if (!fi) return
                fi.value = ''; fi.onchange = async () => {
                    const f = fi.files && fi.files[0]
                    if (!f) return
                    if (f.size < 1024) return toast('文件过小，请选择有效的内核文件', 'red')
                    if (!confirm('上传 ' + f.name + '（' + fsz(f.size) + '）替换 mihomo 内核？将停止遥望、备份旧内核，完成后自动重启。')) return
                    mmBusy = true; await render()
                    try {
                        const b64 = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.onerror = () => rej(new Error('文件读取失败')); r.readAsDataURL(f) })
                        if (!b64) throw new Error('文件内容为空')
                        const D = '/data/plugins/mihomo'
                        const wasRunning = YW.run === '1'
                        let cmd = `D=${D}; rm -f $D/mihomo.new; `
                        for (let o = 0; o < b64.length; o += 300000) cmd += `printf '%s' '${b64.slice(o, o + 300000)}' | base64 -d >> $D/mihomo.b64.new 2>/dev/null || exit 1; `
                        cmd += `base64 -d $D/mihomo.b64.new > $D/mihomo.up 2>/dev/null || { gunzip -c $D/mihomo.b64.new > $D/mihomo.up 2>/dev/null || exit 1; }; rm -f $D/mihomo.b64.new; [ $(stat -c %s $D/mihomo.up) -gt 1000000 ] || { rm -f $D/mihomo.up; exit 1; }; `
                        if (wasRunning) cmd += `sh $D/mm.sh stop 2>/dev/null; `
                        cmd += `[ -x $D/mihomo ] && cp -a $D/mihomo $D/mihomo.bak; mv $D/mihomo.up $D/mihomo; chmod 755 $D/mihomo; $D/mihomo -v 2>/dev/null | head -1 || exit 1; `
                        if (wasRunning) cmd += `sh $D/mm.sh start 2>/dev/null; `
                        cmd += 'echo KERNEL-UPLOADED'
                        const out = await sh(cmd, 300000)
                        if (!String(out).includes('KERNEL-UPLOADED')) throw new Error('内核替换校验未通过')
                        toast('内核上传成功：' + String(out).split('\n').filter(l => /version/i.test(l))[0]?.trim() || '完成', 'green')
                    } catch (e) {
                        toast('上传失败：' + e.message + '，正在恢复旧内核', 'red')
                        await sh(`${MMDET}; D=$MM; [ -x $D/mihomo.bak ] && { mv -f $D/mihomo.bak $D/mihomo; chmod 755 $D/mihomo; }; rm -f $D/mihomo.up $D/mihomo.b64.new; sh $D/mm.sh start 2>/dev/null`, 60000).catch(() => {})
                    }
                    mmBusy = false; await loadYaowang(); return render()
                }
                fi.click()
                return
            }
            if (a === 'mm:update-data') {
                mmBusy = true; await render()
                try {
                    const D = '/data/plugins/mihomo'
                    const rawBase = 'https://ghproxy.net/https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geoip/'
                    const relBase = 'https://ghproxy.net/https://github.com/MetaCubeX/meta-rules-dat/releases/download/latest/'
                    // chnroute.txt = 裸 CIDR 列表；chnroute6 从 classical/cn.list 提取 IPv6（剥掉 IP-CIDR, 前缀，mm.sh ipset 直接读）
                    const files = [
                        // cn.list 是 v4（裸 CIDR）+ v6（带冒号）混合：v4 文件滤掉冒号行，v6 文件只留冒号行
                        ['chnroute.txt', rawBase + 'cn.list', "grep -v ':'", 50000],
                        ['chnroute6.txt', rawBase + 'cn.list', "grep ':'", 50000],
                        ['GeoSite.dat', relBase + 'geosite.dat', '', 1000000],
                        ['geoip.metadb', relBase + 'geoip.metadb', '', 1000000]
                    ]
                    let ok = 0, fail = ''
                    for (const [fn, url, trans, minSize] of files) {
                        try {
                            let cmd = `D=${D}; T=$D/.${fn}.dl; N=$D/.${fn}.new; rm -f $T $N; curl -fsSL --connect-timeout 15 --max-time 180 '${url}' -o $T && [ -s $T ] || { rm -f $T; exit 1; }; `
                            cmd += trans ? `${trans} < $T > $N; ` : `cp -f $T $N; `
                            cmd += `if [ $(stat -c %s $N 2>/dev/null || echo 0) -gt ${minSize} ]; then mv -f $N $D/${fn}; rm -f $T; else rm -f $T $N; exit 1; fi`
                            if (fn === 'chnroute6.txt') cmd += ` && [ $(grep -c ':' $D/${fn}) -gt 500 ]`
                            await sh(cmd, 200000)
                            ok++
                        } catch (e) { fail += (fail ? '；' : '') + fn + '：' + e.message }
                    }
                    if (ok === files.length) {
                        await sh(`date +%Y%m%d > /data/plugins/mihomo/data_version.txt`, 8000).catch(() => {})
                        await sh(`${MMDET}; sh $MM/mm.sh reload-ipset`, 60000).catch(() => {})
                        YW.dataUpToDate = true
                        toast('数据文件更新完成（4/4），已重载路由', 'green')
                    } else {
                        toast('部分文件更新失败：' + fail, 'red')
                    }
                } catch (e) { toast('数据更新失败：' + e.message, 'red') }
                mmBusy = false; await loadYaowang(); return render()
            }
            if (a === 'mm:install') {
                if (!confirm('使用随屏幕程序安装包中的离线 Mihomo bundle 重装内核与地理数据？现有 config.yaml 和订阅会保留。')) return
                mmBusy = true; await render()
                try {
                    await sh(`${MMDET}; S=/tmp/nf-yw-install; D=$MM; P=/data/plugins/u60pro-devui; mkdir -p $S; tar -xzf $P/tools/mihomo-yaowang-bundle.tgz -C $S && [ -x $S/mihomo ] || exit 1; cp -f $S/mihomo $D/mihomo; chmod 755 $D/mihomo; for f in GeoSite.dat geoip.metadb chnroute.txt chnroute6.txt data_version.txt; do [ -f $S/$f ] && cp -f $S/$f $D/$f; done; [ -d $S/rules ] && { rm -rf $D/rules; cp -rf $S/rules $D/; }; [ -d $S/ui ] && { rm -rf $D/ui; cp -rf $S/ui $D/; }; if [ ! -f $D/config.yaml.default ] && [ -f $S/config.yaml ]; then cp -f $S/config.yaml $D/config.yaml.default; fi; [ -f $D/config.yaml ] || { [ -f $S/config.yaml ] && cp -f $S/config.yaml $D/config.yaml; }; rm -rf $S; sh $D/mm.sh restart`, 90000)
                    toast('遥望内核与数据安装完成', 'green')
                } catch (e) { toast('安装失败：' + e.message, 'red') }
                mmBusy = false; await loadYaowang(); return render()
            }
            if (a === 'panel:on' || a === 'panel:off' || a === 'panel:toggle') {
                const on = a === 'panel:toggle' ? !panelOn : a === 'panel:on'
                if (on) { panelOn = true; Panel.on() } else { panelOn = false; Panel.off() }
                try { window.localStorage && localStorage.setItem('nf_panel', on ? '1' : '0') } catch (e) {}
                return render()
            }
            if (a === 'icons:on' || a === 'icons:off') {
                panelIcons = a === 'icons:on'
                try { localStorage.setItem('nf_icons', panelIcons ? '1' : '0') } catch (e) {}
                Panel.setIcons(panelIcons)
                return render()
            }
        } catch (e) { toast(e.message, 'red') }
    })

    // ============ 面板去广告模块（taste：只去广告/去作者，不注入 emoji、不写渐变） ============
    const Panel = (() => {
        const STYLE_ID = 'nf-panel-style'
        const TITLE_ATTR = 'data-nf-bico'
        let observer = null, applying = false, queued = false
        let titles = [], removed = []
        let iconsOn = panelIcons
        const ICON_RULES = [
            [/登录|登出|注销/, ['🔑','👤']], [/更改口令|修改口令/, ['🔐','🔑']], [/密码/, ['🔒','🔑']],
            [/定时重启/, ['⏰','🔄']], [/重启|重起|reboot/i, ['🔄','♻️']], [/关闭电源|关机/, ['🛑','🔌']], [/停止刷新|暂停/, ['⏸️','⏹️']], [/刷新|重载/, ['🔃','🔄']],
            [/5g\s*\/\s*4g|组网|制式/i, ['📡','🛰️']], [/中文|简体中文/, ['🇨🇳','🌐']], [/english|英文/i, ['🇬🇧','🔤']],
            [/wifi|wi-fi|无线/i, ['🛜','📶']], [/网络|漫游/, ['🌐','🗺️']], [/内网/, ['🏠','🏡']], [/接入设备|设备列表|在线设备/, ['📱','👥']], [/设备|本机|状态/, ['📱','📋']], [/信号/, ['📊','📶']], [/载波|ca载波/i, ['📻','🎛️']], [/频段|band/i, ['🎚️','🎛️']],
            [/流量管理/, ['📈','📊']], [/流量历史/, ['📉','🗂️']], [/测速|speedtest/i, ['⚡','🚀']], [/流量/, ['📊','📈']],
            [/飞猫|sim|卡槽|卡片|运营商/i, ['💳','📇']], [/esim/i, ['🧩','💳']], [/pin/i, ['🔢','🔣']], [/短信转发/, ['📤','✉️']], [/短信/, ['💬','✉️']], [/电话|拨号/, ['📞','☎️']],
            [/usb调试|adb/i, ['🐞','🪲']], [/usb/i, ['🧲','🖇️']], [/基带/, ['🔬','🧪']], [/屏幕管理|屏幕/, ['🖥️','🖼️']], [/投屏/, ['📺','🖥️']], [/电池|充电/, ['🔋','🪫']], [/温度|温控/, ['🌡️','♨️']], [/cpu/i, ['🧠','🪫']], [/内存/, ['💾','🧮']], [/磁盘|存储/, ['💿','🗄️']],
            [/软件更新|系统更新|升级|ota/i, ['⬆️','🆙']], [/主题|背景|壁纸/, ['🎨','🖌️']], [/插件/, ['🧩','🔌']], [/定时任务|计划任务/, ['📅','⏱️']], [/不休眠|休眠|睡眠/, ['😴','🌙']], [/省电|节能/, ['🍃','🌿']], [/数据开关|移动数据/, ['📶','🔛']], [/飞行模式/, ['✈️','🛫']], [/日志|log/i, ['📋','📜']], [/配置|设置/, ['⚙️','🔧']], [/文件/, ['📁','📂']], [/终端|shell|命令行/i, ['⌨️','💻']], [/防火墙|安全/, ['🛡️','🔰']], [/dns/i, ['🌍','🌐']], [/时间|校时|ntp/i, ['🕐','⏱️']], [/恢复|重置|出厂/, ['♻️','🔄']], [/备份/, ['🗄️','💾']], [/帮助|说明|教程/, ['❓','💡']], [/关于|信息|详情/, ['ℹ️','📄']], [/退出|关闭/, ['✖️','🚪']], [/禁用|停用/, ['🚫','⛔']], [/下载/, ['⬇️','📥']], [/上传/, ['⬆️','📤']], [/分享/, ['🔗','📮']], [/复制/, ['📋','📑']], [/删除|清除/, ['🗑️','🧹']], [/添加|新增/, ['➕','🆕']], [/编辑|修改/, ['✏️','📝']], [/搜索|查找/, ['🔍','🔎']], [/锁定|锁/, ['🔒','🔐']], [/美化|界面/, ['✨','🌟']]
        ]
        const FALLBACK_ICONS = ['🔹','🔸','▪️','▫️','◆','●','■','▲','★','✦','🔺','🔻']
        const EMOJI_RE = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2300}-\u{23FF}\u{FE0F}\u{1F1E6}-\u{1F1FF}]/u
        function pickIcon(label, used) {
            const row = ICON_RULES.find(([re]) => re.test(label))
            const candidates = row ? row[1] :[]
            for (const icon of candidates) if (!used[icon]) return icon
            for (const icon of FALLBACK_ICONS) if (!used[icon]) return icon
            return candidates[0] || FALLBACK_ICONS[0]
        }
        function applyIcons() {
            const old = document.querySelectorAll('[data-nf-icon]')
            if (!iconsOn) { old.forEach(el => el.remove()); return }
            const used = Object.create(null)
            document.querySelectorAll('button,a,[role="button"],input[type="button"],input[type="submit"],.btn').forEach(el => {
                if (el.closest('#KANO_NF') || el.disabled || el.getAttribute('aria-hidden') === 'true') return
                // 宿主模态框的按钮容器也用 .btn class（内部包着「发送/关闭」等真实按钮），
                // 会被这里误当按钮插图标，在关闭按钮旁多出一个大叉。跳过一切内含可点元素的容器。
                if (el.tagName !== 'BUTTON' && el.tagName !== 'A' && el.querySelector('button,a,[role="button"],input[type="button"],input[type="submit"]')) return
                if (el.closest('.Switch') || el.tagName === 'LABEL') return
                if (el.querySelector('img,svg,picture,canvas,i[class*="icon"],i[class*="fa"]')) return
                const label = (el.getAttribute('aria-label') || el.value || el.textContent || '').replace(/\s+/g, ' ').trim()
                if (!label || label.length > 80 || EMOJI_RE.test(label)) return
                const existing = el.querySelector(':scope > [data-nf-icon]')
                let icon = existing && existing.textContent.trim()
                if (!icon || used[icon]) icon = pickIcon(label, used)
                used[icon] = 1
                if (!existing) {
                    const span = document.createElement('span')
                    span.dataset.nfIcon = '1'; span.textContent = icon + ' '; span.style.marginRight = '3px'
                    el.insertBefore(span, el.firstChild)
                } else if (existing.textContent.trim() !== icon) existing.textContent = icon + ' '
            })
            // select 本身不可稳定绘制伪元素；为选项文本追加图标并保留原值。
            document.querySelectorAll('select').forEach(sel => {
                if (sel.closest('#KANO_NF') || !sel.options || sel.selectedIndex < 0) return
                const opt = sel.options[sel.selectedIndex], raw = opt.getAttribute('data-nf-label') || opt.textContent
                if (!opt.hasAttribute('data-nf-label')) opt.setAttribute('data-nf-label', raw)
                if (EMOJI_RE.test(raw)) return
                const icon = pickIcon((sel.id || '') + ' ' + raw, used); used[icon] = 1
                const value = icon + ' ' + raw
                if (opt.textContent !== value) opt.textContent = value
            })
        }
        function styleCards() {
            let st = document.getElementById(STYLE_ID)
            if (st) return
            st = document.createElement('style')
            st.id = STYLE_ID
            // 全局改圆角只针对宿主页面里别的插件卡片；本面板自己必须留在青蓝玻璃系
            // （实测这条 !important 会把 #KANO_NF .nf-card 的 14px 压回 4px）。
            st.textContent = '[class*=card],[class*=Card]{border-radius:4px!important}'
                + '#KANO_NF [class*=card],#KANO_NF [class*=Card]{border-radius:14px!important}'
            document.head.appendChild(st)
        }
        function titlify() {
            // 只移除标题左侧光条，不注入 emoji
            document.querySelectorAll('h1,h2,h3,h4,h5,legend,[class*=title],[class*=Title]').forEach(el => {
                if (el.hasAttribute(TITLE_ATTR)) return
                const bd = el.style.borderLeft
                if (!bd || bd.indexOf('3px') < 0) return
                el.setAttribute(TITLE_ATTR, '1')
                el.setAttribute('data-nf-oldborder', bd)
                el.style.borderLeft = '0'
                el.style.paddingLeft = '0'
                titles.push(el)
            })
        }
        function hideDonate() {
            // 关键保护：本面板自己的 DOM 绝不能参与去广告清理。
            // v0.3.7 真机实测事故：面板页「隐藏底部作者 / 打赏入口」这句文案含「打赏」，
            // 命中下方 re；而那一瞬间 #nf_body 子节点数≤3、文本长度<80，于是整个
            // #nf_body 被当成打赏区摘除 —— 表现为「点面板页签后 #nf_body 从 DOM 消失」，
            // box 成为孤儿节点，之后所有页签都渲染不出来（render 读 box 为 null）。
            const hide = el => {
                if (!el || !el.parentNode) return
                try { if (el.id === 'KANO_NF' || (el.closest && el.closest('#KANO_NF'))) return } catch (e) { return }
                try { if (el.querySelector && el.querySelector('#nf_body,#nf_tabs,#nf_plug_host,#nf_collapse,#KANO_NF')) return } catch (e) { return }
                removed.push({ el, parent: el.parentNode, next: el.nextSibling }); el.parentNode.removeChild(el)
            }
            document.querySelectorAll('footer,[class*=footer],[class*=foot],[class*=donate],[class*=donation],[class*=pay]').forEach(hide)
            const re = /打赏|赞助|捐赠|投喂|赞赏|with\s*love|made\s*by|powered\s*by|designed\s*by/i
            document.querySelectorAll('div,span,p,section').forEach(el => {
                if (el.childNodes.length && el.childNodes.length <= 3 && re.test(el.textContent || '')) {
                    const t = (el.textContent || '').trim()
                    if (t.length < 80 && re.test(t)) hide(el)
                }
            })
        }
        function schedule() {
            if (queued || applying) return
            queued = true
            setTimeout(() => { queued = false; apply() }, 300)
        }
        function apply() {
            if (applying) return
            applying = true
            try { if (panelOn) { styleCards(); titlify(); hideDonate() }; applyIcons() } catch (e) {}
            applying = false
        }
        function ensureObserver() {
            if (typeof MutationObserver === 'function' && !observer) {
                observer = new MutationObserver(records => { if (records.some(r => !(r.target.nodeType === 1 && r.target.closest && r.target.closest('#KANO_NF')))) schedule() })
                observer.observe(document.documentElement, { childList: true, subtree: true })
            }
        }
        function on() { apply(); ensureObserver() }
        function off() {
            const st = document.getElementById(STYLE_ID); if (st) st.remove()
            titles.forEach(el => {
                try {
                    el.style.borderLeft = el.getAttribute('data-nf-oldborder') || ''
                    el.style.paddingLeft = ''
                    el.removeAttribute(TITLE_ATTR)
                } catch (e) {}
            })
            removed.slice().forEach(r => { try { if (r.parent && r.parent.parentNode) r.parent.insertBefore(r.el, r.next || null) } catch (e) {} })
            removed = []
            titles = []
        }
        function gc() {
            titles = titles.filter(el => el && document.contains(el))
        }
        return { on, off, gc, setIcons(v) { iconsOn = !!v; applyIcons(); if (iconsOn || panelOn) ensureObserver(); else if (observer) { observer.disconnect(); observer = null } } }
    })()

    // ============ collapseGen 兜底（插件宿主契约） ============
    // 官方 /script/utils.js 里 collapseGen 是顶层 const，只有主页面加载了它才存在。
    // 参考插件（电池监控等）在顶层直接调用 collapseGen(...)，一旦宿主没提供就会
    // 抛 ReferenceError 并中断该插件后面的初始化（表现为“插件只出来一半”）。
    // 这里补一个同签名兜底：data-name 开关 + localStorage 持久化 + 回调状态。
    // 真机上 utils.js 的 const 绑定优先于 window 属性，原逻辑不受影响。
    if (typeof window.collapseGen !== 'function') {
        window.collapseGen = function (btnSel, boxSel, storName, cb) {
            try {
                const boxEl = document.querySelector(boxSel)
                if (!boxEl) return
                const key = storName || ('nf_col_' + String(boxSel).replace(/[^\w-]/g, ''))
                const btnEl = document.querySelector(btnSel)
                let open = true
                try {
                    const v = localStorage.getItem(key)
                    if (v === 'open' || v === 'close') open = v === 'open'
                    else open = (boxEl.dataset.default || 'open') !== 'close'
                } catch (e) { open = (boxEl.dataset.default || 'open') !== 'close' }
                let input = null
                const notify = () => { if (typeof cb === 'function') { try { cb(boxEl.dataset.name) } catch (e) {} } }
                const sync = fire => {
                    boxEl.dataset.name = open ? 'open' : 'close'
                    boxEl.style.overflow = 'hidden'
                    boxEl.style.height = open ? '' : '0px'
                    if (input) input.checked = open
                    if (storName) { try { localStorage.setItem(key, boxEl.dataset.name) } catch (e) {} }
                    if (fire) notify()
                }
                if (btnEl && !btnEl.querySelector('.nf-col-switch')) {
                    const wrap = document.createElement('label')
                    wrap.className = 'nf-col-switch'
                    wrap.style.cssText = 'display:inline-flex;align-items:center;cursor:pointer;user-select:none;margin-left:4px'
                    input = document.createElement('input')
                    input.type = 'checkbox'
                    input.style.cssText = 'width:34px;height:18px;accent-color:#87ceeb;cursor:pointer;margin:0'
                    wrap.appendChild(input)
                    btnEl.appendChild(wrap)
                    input.addEventListener('change', () => { open = !!input.checked; sync(true) })
                }
                sync(false)
                notify()
            } catch (e) { console.warn('[collapseGen fallback]', e) }
        }
    }

    // ============ 折叠（fallback 自实现） ============
    const collapseBox = $('#nf_collapse')
    const collapseBtn = $('#nf_collapse_btn')
    const applyCollapse = open => {
        isOpen = open
        if (collapseBox) collapseBox.setAttribute('data-name', open ? 'open' : 'close')
        if (open) { clearTimeout(sigTimer); refresh().then(() => { if (tab === 'sig') sigTick() }) }
        else { clearTimeout(timer); clearTimeout(sigTimer) }
    }
    let usedCollapseGen = false
    if (typeof collapseGen === 'function') {
        try {
            collapseGen('#nf_collapse_btn', '#nf_collapse', 'kano_nf_collapse', st => {
                applyCollapse(st === 'open')
            })
            usedCollapseGen = true
            if (collapseBox && collapseBox.dataset.name === 'open') { isOpen = true; refresh().then(() => { if (tab === 'sig') sigTick() }) }
        } catch (e) { usedCollapseGen = false }
    }
    // 保险：折叠状态由 data-name 驱动，但 refresh 的可见性判断用的是 isOpen 变量。
    // 若两者不同步（例如别的插件重排 DOM、或 collapseGen 初始化时序晚于首次 refresh），
    // 会出现「面板已展开但内容不刷新」的假死。这里用观察器把 isOpen 钉死到 DOM 真值上。
    if (collapseBox && typeof MutationObserver === 'function') {
        try {
            new MutationObserver(() => {
                const open = collapseBox.dataset.name === 'open'
                if (open !== isOpen) { isOpen = open; if (open) refresh() }
            }).observe(collapseBox, { attributes: true, attributeFilter: ['data-name'] })
        } catch (e) {}
    }
    if (!usedCollapseGen) {
        collapseBtn.addEventListener('click', () => applyCollapse(!isOpen))
        if (collapseBox && collapseBox.dataset.name === 'open') { isOpen = true; refresh() }
        else { collapseBox.style.height = '0px' }
    }

    // ============ 单例标记与销毁 ============
    function dispose() {
        clearTimeout(timer); clearTimeout(sigTimer); clearTimeout(authWatcher)
        if (hostTimer) { clearInterval(hostTimer); hostTimer = 0 }
        try { if (window[INSTALL_KEY] && window[INSTALL_KEY].dispose === dispose) delete window[INSTALL_KEY] } catch (e) {}
        try { Panel.off(); Panel.gc() } catch (e) {}
        const root = document.getElementById('KANO_NF')
        // 插件节点被搬进了面板容器，直接删根节点会连带把插件一起干掉
        // （脚本已执行过、带单例判断，不会再重建）。先搬回页面再删面板。
        if (root) {
            try {
                const home = document.querySelector('#TTYD') || document.querySelector('.functions-container') || document.body
                root.querySelectorAll('.nf-plug-page').forEach(p => {
                    Array.from(p.children).forEach(n => {
                        try { if (n.nodeType === 1) n.style.marginTop = '14px'; home.appendChild(n) } catch (e) {}
                    })
                })
            } catch (e) {}
            root.remove()
        }
    }
    window[INSTALL_KEY] = { version: VERSION, dispose }
    Panel.setIcons(panelIcons)
    if (panelOn) Panel.on()
    setInterval(() => { try { Panel.gc() } catch (e) {} }, 60000)
    // 插件页签化：参考插件在页面底部各自 init（有的还带 200ms×40 的重试），
    // 这里持续把它们搬进页签容器，直到四个根节点都就位；之后再低速巡检防重插。
    hostAll()
    let hostTimer = setInterval(() => {
        try { hostAll() } catch (e) {}
        // 未就位的判定同样要算上 alt 兜底（与 hostPlugin 口径一致）
        const miss = Object.keys(PLUG_HOSTS).some(k => {
            const c = PLUG_HOSTS[k]
            if (!hostHolder) return true
            try { if (hostHolder.querySelector(c.sel)) return false } catch (e) {}
            if (c.alt) { try { if (hostHolder.querySelector(c.alt)) return false } catch (e) {} }
            return true
        })
        if (!miss) { clearInterval(hostTimer); hostTimer = setInterval(() => { try { hostAll() } catch (e) {} }, 5000) }
    }, 700)
    setInterval(() => { try { if (panelOn) hostAll() } catch (e) {} }, 15000)
    // 无论首轮是否拿到登录态，都挂上监听，保证登录后面板自己活过来
    watchAuth()
    }   // ← 结束 __nfBoot

    // ============ 启动调度器（唯一新增的执行入口） ============
    // 目标：把 __nfBoot 推迟到锚点真正出现之后。判定标准与 nfFindAnchor 一致，
    // 且必须把「已挂载」也算成功，避免重复 boot 导致单例守卫反复销毁重建。
    const __nfAnchorReady = () => {
        try {
            if (document.getElementById('KANO_NF')) return true
            return !!(document.querySelector('#TTYD')
                || document.querySelector('.status-container')
                || document.querySelector('.container'))
        } catch (e) { return false }
    }
    let __nfBooted = false
    const __nfTryBoot = () => {
        if (__nfBooted) return true
        if (!__nfAnchorReady()) return false
        __nfBooted = true
        try { __nfBoot() } catch (e) {
            __nfBooted = false
            try { console.error('[U60Pro新面孔] boot 失败', e) } catch (e2) {}
            return false
        }
        return true
    }
    if (!__nfTryBoot()) {
        // 三种时机都挂上，任一先到即可启动
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => { __nfTryBoot() }, { once: true })
        }
        window.addEventListener('load', () => { __nfTryBoot() }, { once: true })
        let __nfBootTries = 0
        const __nfBootTimer = setInterval(() => {
            if (__nfTryBoot() || ++__nfBootTries > 120) clearInterval(__nfBootTimer)
        }, 250)
    }
})()
</script>
<!-- [KANO_PLUGIN_END] U60Pro新面孔 -->


