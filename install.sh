#!/bin/sh
# U60Pro新面孔 — 设备侧安装 / 修复器 v0.3.6（统一发布号；历史版本号 v0.6.x 已并入 v0.3.x 号段）
#
# 本版重点：只装「官方屏幕程序 + 官方界面」这一套，杜绝再次黑屏。
#   0) 白名单：屏幕程序必须是官方 1.4.27 basic（sha 69dd001e…）；
#      我方自编译版（sha 236f1e87…）曾被误判为"本机型 DRM 权限被拒"而拉黑；
#      2026-10-30 查明真实原因是 zte_topsw_devui 占着 DRM master（非权限问题），
#      该黑名单已证伪，现仅作历史记录保留，不再拒绝安装/启动
#   1) 二进制与界面必须成套：我改过的 ui 用了官方程序不认识的 token（{{ADENTRY}} 等），
#      混搭会在界面上露出裸 token，所以修复时整棵官方树一起换
#   2) 自动救援：屏幕程序没在跑且存在「官方版」备份 → 自动回滚；
#      非官方备份一律拒绝（v0.6.2 救援失败的真正原因就是备份早已被污染的坏程序占住）
#   3) 安装器会把自己装到 $D/devinstall.sh，面板「离线重装 / 更新」按钮从此可用
#   4) 结束时输出 5 行诊断（上传器只显示日志末尾 5 行），第 5 行是诊断报告路径
#
# v0.6.4 新增（都不改动屏幕程序二进制，只做界面增量）：
#   · 锁屏排版加固：官方 .cv2 .cvw 是 height:128px + align-items:flex-end，三环
#     连同标签底边落在 304px，而速率卡片 top:294px ——「↑上行/↓下行/内存」这些
#     文字的最后 10px 被卡片盖住。收到 106px 后标签底边 282px，稳稳落在卡片上方。
#   · 屏幕端「广告拦截」：WiFi 页中继入口下面加一张入口卡片，点进
#     ui/subpages/adblock.html。官方程序没有广告拦截这套界面（二进制里连
#     adblock 字样都没有），所以那页不用任何令牌，改由 adblock-bridge.sh 把当前
#     状态「烙」成死文本；页面上的开启/关闭是自定义 act（act:adbt:on / off），
#     官方程序不认识、不会执行，但会把点击连 act 串写进 /tmp/u60pro-devui.log，
#     桥脚本盯日志去真调 /data/adblock/adblock.sh on|off 再重新烙页面。
#   · 上面这些做成「幂等增量补丁」（§5b），两种安装模式都会跑 —— 真机默认走
#     PANEL-ONLY（不换 ui），只靠整棵换 ui 的话这些新东西永远落不到设备上。
#
# v0.6.5 新增（同样不动屏幕程序二进制，只做界面增量）：
#   · 屏幕端「Mihomo 免流」：WiFi 页在「广告拦截」下面再加一张入口卡，点进
#     ui/subpages/mihomo.html —— 里面是「启动 / 停止 / 重启」三个按钮。
#     按钮是自定义 act（act:mhm:start|stop|restart），官方程序不认识、不会执行，
#     但会把点击连 act 串写进 /tmp/u60pro-devui.log；桥脚本盯着日志真去执行
#     sh <mihomo>/mm.sh start|stop|restart，再把最新状态重新烙回页面。
#     安装目录两套都认：/data/ufi-tools/mihomo（新版 KANO 插件「猫猫免流版」）、
#     /data/plugins/mihomo（旧一体包的遥望自启）；两套都没有时页面显示「未安装」。
#   · CSS 增量拆成 v0.6.4 / v0.6.5 两块，各自按自己的标记判断 —— 已装 v0.6.4 的
#     设备升级时只会补 v0.6.5 那段，不会重复追加。
#
# v0.3.5 新增：清理内存按钮重写 —— 从「扫十来个文件名」升级为三层分级清理
#   · 旧版实际捞不到什么垃圾
#     memclean.sh 只删一份写死的小清单（u60-new.bin、*.b64 之类十来个名字），
#     2026-11-02 全盘普查发现设备真正被吃掉的是另外一批，旧版一个都碰不到：
#       /data/dsh_swap          1,048,580KB  1GB 空 swap（未启用/无引用/全零）
#       /tmp/combo /tmp/combo2     42,240KB  规则构建中间产物
#       /tmp/other_*.txt 等        ~46MB     规则源预处理副本
#       u60pro-devui.bak2          22,788KB  与现版 diff 完全为 0 的冗余副本
#     合计约 1.14GB。
#   · 新结构：三层分级，越往下越保守
#       L1 固定清单   —— 明确的安装/升级中转产物，直接删
#       L2 模式匹配   —— /tmp 根层 *.b64/*.dump/*.tmp/*.old/*.new/*~ 等后缀
#       L3 分级核查   —— /data 垃圾需过校验才删：
#                        dsh_swap 要同时满足「未在 /proc/swaps」「无进程持有 fd」
#                        「前 16KB 全零」三条，任一不满足就跳过
#                        devui.bak2 要与现役目录 diff 为 0 才删
#   · 硬性保护表（删前逐条比对前缀，保护整棵子树）
#       /tmp/dnsmasq.d/（拦截规则，删了拦截直接失效）
#       /tmp/dnsmasq.log（活跃日志，只能截断不能删）
#       /tmp/run/（pid / fw3.state / config.md5 等运行时状态）
#       /tmp/.ufi_ns_overlay/（挂载点）、/tmp/nf-stage/（屏幕进程 cwd）
#       /tmp/adblock_live.json（面板实时统计缓存）
#       所有 *.pid / *.lock
#   · 性能：18380ms → 270ms（快 68 倍）
#     瓶颈是 du -sk /tmp 要 8.3 秒 —— /tmp 下挂着 overlay 与多套目录，
#     遍历时把同一批数据重复计入（du 报 449080KB，实际 tmpfs 只用了 20388KB）。
#     改用 df -k /tmp 取 tmpfs 真实占用，10ms 完成，数字反而更准。
#     另把结尾的固定 sleep 1 改成「最多等 1 秒、数据达标就返回」的轮询。
#   · install.sh 补漏：memclean.sh 以前不在下发列表里
#     屏幕按钮的调用路径硬编码在 u60pro-devui 二进制中
#     （/data/plugins/u60pro-devui/tools/memclean.sh），但 install.sh 的
#     PANEL-ONLY 分支只处理 ring-colors.sh / font-color.sh / qc-imei，
#     所以无论包里怎么改，设备上跑的都还是老版本。现已纳入并每次覆盖更新。
#   · 输出格式保持兼容
#     屏幕弹层模板是 "%d<br> %d /tmp %ldMB"，仍按 freed= / tmpfreed= 解析；
#     新增 diskfreed= 为磁盘回收量，旧版程序会忽略未知字段，不影响显示。
#
# v0.3.4 新增：广告拦截根因修复 —— 「开了拦截网络就卡」的真正原因
#   · 拦截应答从 0.0.0.0 改成 NXDOMAIN（本次核心）
#     实测设备 dnsmasq 2.90：
#       address=/域名/#  ->  dig 回 0.0.0.0，status: NOERROR
#       server=/域名/    ->  dig 回空，     status: NXDOMAIN
#     前者会让客户端真的去 connect 0.0.0.0 并等超时，每一条被拦请求都付一次
#     连接超时代价 —— 这才是「开了拦截就卡」的主因，而不是规则条数。
#     现在 adblock.sh 与 rc.sh 的合并管道都统一输出 server=/域名/，
#     并兼容 address=/域名/#、address=/域名/、server=/域名/ 三种历史写法。
#   · 规则集换成 AdGuard 系（苹果 App Store 上 AdGuard / 1Blocker 同源）
#     AdGuard DNS filter 185616 + AdGuard 中文过滤器 6370 + awa 国内补充 24445，
#     剔除 498 条白名单后 210456 条，比原四源 391772 条少 46%，
#     dnsmasq 内存 34736KB → 21164KB，中文与国内覆盖不降。
#   · 统计组件实例堆积根治
#     本设备 busybox 没有 pkill（实测返回 127 not found），旧写法
#     `pkill -f statsd.sh || killall statsd.sh` 两个都是空操作，
#     实测抓到过 10 个 statsd.sh 并存，直接把一个核吃满。
#     现统一改用 ps + kill，启动前全量清理、巡检按实际进程数收敛到 1 个。
#   · 统计开销二次削减
#     轮询 15s→60s，logstat 每 4 轮→每 5 轮（300s），窗口 8000→2000 行，
#     logstat 归类只处理 top80 域名 + 长尾一次性聚合（fork 从 N×3 降到 240）。
#     实测 logstat 单次 1500ms→1230ms，CPU 空闲率 63%→89%。
#   · 统计口径同步
#     拦截应答改 NXDOMAIN 后，stats.sh / logstat.sh 必须同时认
#     "is 0.0.0.0" 与 "is NXDOMAIN"，否则面板「今日拦截」会一直是 0。
#   · logstat.sh、stats.sh 补进下发列表
#     这两个脚本此前从未随包下发，导致设备上改过也一装包就被旧版覆盖，
#     是「改了但没生效」的根因，现已纳入 /data/adblock/ 下发。
#
# v0.6.14（发布号 v0.3.3）新增：广告拦截页重做 —— 先修「点不动」，再换版式
#   · 点不动（真机实测：日志里广告拦截页 0 次打开）
#     根因一：CSS 里 .card.adent 高 40px、上下内边距各 9px，而可点击的 <a class="adet">
#       只有 22px 行高 —— 卡片上下各 9px 是死区，手指落在那里完全没反应。
#     根因二：老版 adblock.html 依赖 {{ADSTATE}}/{{ADTOG}} 这些**自编译程序才有的令牌**，
#       设备上跑的是官方 basic 程序（不认识这些令牌），页面根本渲染不出可点的按钮。
#     修法：v0614.css 把内边距移到 <a> 上（铺满整张卡），并把子页改成"静态版"
#       （只留官方程序认识的 {{THEME}}/{{STATUSBAR}}/{{ADSOURCES}}/{{TOAST}}，
#        路由走 act:sub:、动作走自定义 act 由桥脚本代执行）。
#   · 版式（对照用户截图）：暂停拦截四档（10分钟 / 1小时 / 到明早 / 24小时）+ 恢复拦截、
#     拦截统计四项、拦截最多域名（带归属标签）、查询最多的设备、以及"手机电脑都生效"说明。
#     adblock.html 由 adblock-bridge.sh 的 bake_ad() 重新烙制（倒计时与统计都是死文本）。
#   · 顺带修好屏幕端按钮点了没反应的老问题（真因两条，都在 adblock-bridge.sh 的
#     日志匹配里）：①BusyBox grep 不支持 BRE 的 `\|` 交替，得改用多个 -e；
#     ②屏幕引擎把点击记成 "act=" + href 原值，而 href 自带 act: 前缀，日志里是
#     act=act:adp:600，匹配必须带上 "act:" 这一层。两条都错时 hit 恒空，按钮全哑。
#

# 用法：
#   sh install.sh              安全安装 / 自动修复
#   sh install.sh --update     同上（面板「离线重装」调用）
#   sh install.sh --restore    强制回滚到上次可用版本
#   sh install.sh --status     只打印诊断，什么都不改
#   sh install.sh --diag       导出一份完整诊断报告到 /sdcard/Download/
#   sh install.sh --with-binary  同时替换屏幕二进制（默认不换，慎用）
D=/data/plugins/u60pro-devui
SRC="$(cd "$(dirname "$0")" && pwd)"
BAK=/data/plugins/u60pro-devui.bak
BAK2=/data/plugins/u60pro-devui.bak2
ARG=""
WITH_BINARY=0
for _a in "$@"; do
    case "$_a" in
        --auth=*|--require-code|--check-auth|--allow-bound) : ;; # 旧版面板的授权参数：已移除，保留兼容忽略
        --with-binary)  WITH_BINARY=1 ;;
        --status|--diag|--restore|--update) [ -z "$ARG" ] && ARG="$_a" ;;
        *)              [ -z "$ARG" ] && ARG="$_a" ;;
    esac
done
unset _a

# ── 带修复的屏幕程序指纹登记表（决定是否必须替换设备上的旧二进制）──
# 背景：本 UI 依赖自编译屏幕程序（官方 basic 里没有 {{THSEG}} 等 token，
# 官方二进制的 strings 里连"温控阈值"都没有），因此设备上真正在跑的一直是
# 自编译版。而安装器默认 WITH_BINARY=0 + dev_bin_is_real ⇒ PANEL-ONLY，
# 会"保留设备现有二进制"，于是**只推 UI 永远修不了屏幕程序的 bug**：
# 用户看到的正是"装了新包、bug 照旧"。
# 这里把每次修好的二进制指纹登记进来：一旦设备当前二进制不在登记表中，
# 就强制走整装替换，保证修复真正生效。
BINARIES="a36ef6aaacf477a8f37af1fd8d6bac701c6283264c79b012001fc417f5489b60 5bb9f5852dd012acdb1f536aee5b00c4cf6013dc0f90ce147ae84b8dbc551b4f 67a29ddde92cfa7e803bbd023bcf913ec8e4ffeab17043a27acbfa93dfe32208 260c5e3c4b5bdf6e3c011e987fb42d49ea0efc15b2e08247f75db8e6599fd6d5 e4260468214bb6510ca874bdd6fb1ae0d3348f47a5efbb9e18c3ec2ea43501d4 b4bcbc42628e6384bb401c4072eca79341656aed4b04ec4880da71035d265830 fb267f6198cc7320a28602624ade6586dfc68f30d930447ee9c8202304413263 28d9844f5d6456a378630439927cfb957e30e7ee3c162ba26cb7c2c70cce6d3b 184ddfada8bfa7818a17c98c3802eb080ec87e6b7b73a2b2baa3f2289f6f8f49 d79d55e455396ae1dd2b8f49dc40506bfcc174f1eb932b457839ba8245ec77e3 0220016bd1fad649235c80f8cae0f8c9446758a1cefc64f6c1a922f63ba663b0 c03edc799b8cec8d06613bc32e5dfecc4bced807da6d743806b296679117db0b 5ede86ce1040a12b7e9fc221f379ae96c4c6477d664a31356ca6a4cf13b0977c a466d911e92d246dd3e3e58b7e9278e9fe360f1ace9fe8e89625b3c580d946f2 4ca68f4366c7cccb48fcf13fb6586129188a907e2b90fa58f08a85cf335c2b25 f81af815e25502db10bc782427eacdacb5200070a32c7c82613158b2213cc786 c3677c4e29d49bd9d3405fdcee23990d41ac8438c36401ba243acbc96d2aa671 83d14f730c13ba458329f32cb227dff0ac8264f0257f5f569f69a0bfd635470d 96c6c36ffa3cebfb48972341601d014ccd5dd6cd423615f7a10befc2da4f995e a4bd813e6bb93bb4a5e0bf68a46e3ec04d745c47716df876c179cb32889b3d6e 3ae7269648b623bf24a009ae7c8305c7de65c3ab154c708a77c35f6273f4c68e ba91d18a47e62eeb228d36ca698a915b646e9137025c7c279fd87fca2ac1c78e ec177627787ab45bdc6a92f82efcf250cc3a8f8d19ca6e77b17d47d29a69631e 8dd4b78e0facaf734f4a34d212cdc009e75bb5156236794707dfc0541bef25d2 a22d2a9fe3512b5ba26b357ca96a427566c0e2662d2c85574b59616adc47404c 1a1bb34ae29131115e1245e554e58f4868f466b42b7dbea80c14bc072fe8ec21 bd547a8df0c3f4a7b4acc58a4f2a6a6eb4a1f07d599895773b2257f5907493d8 f8386556064a124d5c6a58514215cd81cb144990d589526219be38bf9be4e499 4fd3dc45a3f2b457b8de078f81ecc92b409d39fce1a2598d210169d56e8c2361 9365f2c6545e238323a67e66247e36d9e8f32f4563139c176e8443b1fd886b67 92d90635d3fd4b6cb9895d46cc1b526d612f8f63fafac1c6cafb53577126bcd8 c7ad26f95b4ea6024b5150b51fe805cfc05e8d13835cf689940528a121639042 04eab11bbb23af4910017e322814cbea8a6b1999fdeb314e04768243f7d14643 0bf6b36894a70118a8d69285c5cb14aaae521610ec565425963d7ae0354efc2e 870662722e58d888a319f9db786cb32ca91f02a372cefd9033e0ce80e2e9b4a6 602370f097d46824cf6fdcefae5d3325926e3ed584329c0f631c039ef070eaf2"
# v0.3.8.52 登记（2026-11-24，Wi-Fi中继已保存网络三个按钮出框）：
#   9365f2c6…（rl_saved_html 行结构由 5 列表格改为 div + 绝对定位；
#   连配对 style.css 的 .rlsvrow height:60 / .rlsvb right:96|52|8）
# v0.3.8.25 登记（2026-11-16，亮屏闪出锁屏前页面）：
#   4ca68f4366c7cccb48fcf13fb6586129188a907e2b90fa58f08a85cf335c2b25
#   （亮屏/充电启动页改用阻塞 SETCRTC 同步发布：PAGE_FLIP 返回 0 只代表驱动
#    接受请求，命令模式面板一次 push ~32ms，背光曾在旧帧上点亮 → 闪回 PIN 页。
#    现改为 ioctl 同步锁存后再点亮背光，并顺带修正 wake 日志把微秒误标成 ms 的问题。）
# v0.3.8 修复登记（2026-11-06，WiFi 搜不到回归）：a466d911…（关键：把内嵌的
#   `sh "<scanjson 路径>"` 从【引号内含前后空格】修回干净路径——旧件执行的是
#   `sh " /data/.../scanjson.sh "`，BusyBox sh 把带空格的串当文件名，直接
#   `can't open ' /data/... ': No such file`、scan.json 恒空，WiFi 列表全空。
#   ★ 同一次修复把本包内附带的 scanjson.sh 也换成「backend.sh 优先、iw 兜底」
#     的融合版（旧版 `[ -x "iw" ]` 是相对路径判断，恒假 → 恒 iw_missing）。
#   ⚠ 已【移除】上一版误登记进来的 9c9ec522…（就是那条带空格的坏件）——
#     它留在登记表里会让 KEEP-BINARY 在真机「保留旧二进制」，等于修了不生效。
# v0.3.8 登记（中继二级页）：c03edc79…（nf_rl_page 门控扩展五页 + upscan 进入即扫 +
#                uplink 进菜单加载编辑器；屏显版本跟随 $D/VERSION）
# 历史登记：331b4f8f… (v0.6.x 自编译修复版)、28d9844f… (v0.3.6 期的上一版自编译)
# v0.3.2 登记：5bb9f585…（广告拦截 NXDOMAIN 根治 + statsd 轻量化 + 移动数据开关
#                乐观意图联动 + 弹层跨页泄漏修复 + 控制中心「清理内存」格 + 排版收紧）
# v0.3.9.3 登记：92d90635…（娱乐页小游戏 2 → 10 款：「飞机大战」按手机竖版弹幕射击重做——
#   手指任意位置拖动战机上下左右自由移动、自动连射 1/2/3 级火力、三种敌机
#   （侦察机/僚机/重甲带血条）、追踪弹、爆炸粒子、三层视差星空；
#   另新增俄罗斯方块/2048/陨石躲避/推箱子/华容道/五子棋/数字华容道。
#   本轮同时修掉三个致命 bug：
#   ① nfgames2.c 从不调用 drm_disp_dirty() —— 双缓冲下画面永不上屏，
#      症状就是「新 8 款游戏点了像没反应」；
#   ② 游戏期间禁用下拉通知栏时把 else-if 条件链写断，链尾消费 tap 的分支
#      永远进不去 → 所有游戏点击全部失效（重开/落子/翻块都没反应）；
#   ③ 飞机大战机翼多边形顶点左右不镜像，左翼下半截扫描线填充无交点 → 翅膀缺一块。
#   另：install.sh 补 04a-play.html 显式铺放（PANEL-ONLY 安装从不整棵换 ui，
#   旧版没有这条 → 装了新二进制娱乐页还是老 2 张卡，3~10 号入口点不开）。
#   注：051ea734… 已从 BINARIES 移除。它会把「设备现有=上一版」判成已登记并
#   保留旧件，导致本次新二进制装不上去 —— 与 v0.3.8.40 注释里记的坑同一个。
# v0.3.9.2 登记：051ea734…（历史）
#   首页首帧 22~36ms（旧包 130~200ms），parse 命中 0ms 占绝大多数。旧件 67a29ddd… 仍保留登记。）
# v0.3.9 登记：67a29ddd…（滑动流畅度二轮：litehtml 启用 CSS 缓存库 + 空闲预取修好命中
#                + 松手 450ms 落屏宽限期；真机实测 first frame 18~20ms、settle 301~359ms）
# v0.3.8 登记：260c5e3c…（滑动流畅度：文档缓存+逐帧发布+fb直取当前页）
# v0.3.7 登记：fb267f61… (自研封面进度弧 + 后台调色 + DRM 双缓冲，当前源码产物)
# v0.3.6 登记：d79d55e4…（= v0.3.3 那份的纯版本号重编译：源码逐字节未变，
#                构建可复现性已验证——同源码回编 v0.3.3 得 184ddf…/694e08…
#                与设备在用件完全一致；新件仅两处版本字符 3→6 共 2 字节差异，
#                修「屏幕·关于本机 显示 U60Pro新面孔 v0.3.3 与包号 v0.3.6 不符」）
# v0.3.7 补丁登记（固定屏幕版本号跟随）：…（自报版本改为跟随 $D/VERSION + NFVERSIONFILE 标记，
#                根治「包已升级、屏幕·关于本机仍显示旧版本」；版本号从此只需改
#                version.json，安装器每次写 VERSION，屏显自动跟随，不再需要重编）
# v0.3.3 补丁登记：184ddfad…（2026-11-02 真机：控制中心「清理内存」格不再塞状态文字，
#                明细改为清理完成后弹「清理完成」结果层；顺带修「安装被授权码阻止
#                (DEVICE-OK)」误判 —— AUTHGATE=DEVICE-OK 属通过）
# v0.3.8.36 登记（2026-11-17，下拉通知栏 + WiFi 功率返回修复）：
#   a4bd813e6bb93bb4a5e0bf68a46e3ec04d745c47716df876c179cb32889b3d6e
#   （新增 src/nbar_block.inc 下拉通知栏；新增 html_view_overlay_drop() 交还命中
#    文档；wpower.html / wdevices.html 返回改 act:backfunc。
#    ⚠ 同时【移除】上一版 d4f08530…：它留在登记表里会让设备判定为“已是修复版”
#      ⇒ PANEL-ONLY 保留旧二进制，通知栏永远上不了机。）
bin_registered() {
    [ -n "$1" ] && case "$BINARIES" in *"$1"*) return 0 ;; esac
    return 1
}

SELF_INSTALLED=0
if [ -f "$SRC/u60pro-devui" ] && [ ! -d "$SRC/plugin" ]; then SELF_INSTALLED=1; fi

say() { echo "$@"; }
# ── 安装结果持久化（修复「装完了面板还停在安装中」）──────────────────────────
# 面板只轮询 /tmp/nf-run/install.log 的 tail -c 4000。但 install.sh 中段会
# 重启 ufi-tools（service.sh restart），面板所在的 web 服务随之重启；若 /tmp
# 在新服务里被清空或日志被截断，面板就永远读不到 INSTALL-OK，一直显示
# 「安装中…已等待 N 秒」。这里把每个终态（INSTALL-OK / FATAL / AUTHGATE）额外
# 写进一个不在 /tmp 的持久文件，面板轮询时同时读它，二者任一命中即结束。
NF_RESULT=/data/plugins/u60pro-devui/.nf-install-result
nf_result_write() {
    mkdir -p "$(dirname "$NF_RESULT")" 2>/dev/null
    printf '%s\n' "$1" > "$NF_RESULT.next" 2>/dev/null && mv "$NF_RESULT.next" "$NF_RESULT" 2>/dev/null
}
# 每次安装开始先把上一轮的终态清掉，避免面板把历史结果误当成这次的结果。
rm -f "$NF_RESULT" "$NF_RESULT.next" 2>/dev/null || true
# ── 【v0.3.8.49 黑屏修复】屏幕「暂停/恢复」标记 ──
# guard.sh 的看门狗每 10 秒会把屏幕拉起来一次。安装期间要先停屏再换文件，
# 看门狗若在这中间把屏幕拉起来，安装器下一刀又把它杀掉 → 用户看到黑屏闪好几次。
# 这里挂一个标记，看门狗见到就跳过重启；安装结束（含失败）必须恢复。
# 标记内容写挂起时刻的 epoch 秒，供 guard.sh 判断标记是否已过期（防止安装器被
# 中途杀掉后标记永久残留，导致屏幕挂了再也不自动恢复）。
NF_UI_PAUSE=/tmp/u60pro-devui-pause
nf_ui_pause() { printf '%s\n' "$(date +%s 2>/dev/null)" > "$NF_UI_PAUSE" 2>/dev/null || true; }
nf_ui_resume() { rm -f "$NF_UI_PAUSE" 2>/dev/null || true; }
# 等屏幕进程真的退出（最多 $1 秒，默认 2 秒），就绪即返回，不再固定 sleep
nf_ui_wait_gone() {
    _wg_max="${1:-2}"
    _wg_n=0
    while [ "$_wg_n" -lt $((_wg_max * 10)) ]; do
        [ "$(screen_running)" = "0" ] && return 0
        sleep 0.1 2>/dev/null || sleep 1
        _wg_n=$((_wg_n + 1))
    done
    return 0
}
die() {
    echo "FATAL: $*"
    nf_ui_resume
    nf_result_write "FATAL: $*"
    exit 1
}
# ── 【v0.3.8.43 NF-QRBIND · 查找设备页必须真出二维码】────────────────────────
# 事故（2026-11-20）：「查找设备」页只有占位框，没有二维码（服务器包装到别的机器必现）。
# 链路：finddevice.html 里 <div id="qrbind"> 只是盒子，码由屏幕程序按 payload 画。
# payload 只认两个运行时文件，两个都没有就**整块不画**（绝不把绑定码写进包）：
#   1) $D/qrbind.url       整串扫码地址（优先，换域名不必重编）
#   2) $D/finddevice.key   绑定码，由二进制拼成 http://47.94.247.214:23115/nf/bind?key=…
# 而 finddevice.sh render() 一旦读不到 key 就 _bindk="未生成"、不写 qrbind.url，
# 所以全新机器 / 清过 /data / 旧版从没生成过 key 的机器 —— 永远没有二维码。
# 修法：安装期无条件保证 key 存在（已有则原样保留），再渲染一次写出 qrbind.url。
# 隐私边界：key 只在本机生成、权限 600，不进包、不上传、日志不打印明文。
nf_findd_ensure() {
    _qd="${1:-$D}"
    [ -d "$_qd" ] || return 0
    _keyf="$_qd/finddevice.key"
    if [ -s "$_keyf" ]; then
        : # 已有绑定码：原样保留，绝不覆盖
    else
        _k=""
        if [ -f "$_qd/tools/findreport.sh" ]; then
            _k=$( (cd "$_qd" && sh "$_qd/tools/findreport.sh" key) 2>/dev/null | tr -dc 'A-Za-z0-9' )
        fi
        if [ -z "$_k" ]; then
            _imei=""
            if [ -x "$_qd/tools/qc-imei" ]; then
                _imei=$("$_qd/tools/qc-imei" read 2>/dev/null | tr -dc '0-9')
            fi
            [ -n "$_imei" ] || _imei="$(date +%s)$$"
            _tail=$(printf '%s' "$_imei" | tail -c 9)
            _rnd=$(awk -v s="$$$(date +%s)" 'BEGIN{srand(s); printf "%04d", int(rand()*10000)}')
            _k="U${_tail}${_rnd}"
        fi
        if [ -n "$_k" ]; then
            mkdir -p "$_qd" 2>/dev/null
            printf '%s\n' "$_k" > "$_keyf" 2>/dev/null \
                && chmod 600 "$_keyf" 2>/dev/null \
                && say "QRBIND-OK 已生成本机绑定码（仅本机，未进包）"
        else
            say "QRBIND-WARN 绑定码生成失败，查找设备页可能没有二维码"
        fi
    fi
    if [ -f "$_qd/finddevice.sh" ]; then
        sh "$_qd/finddevice.sh" render >/dev/null 2>&1 || true
    fi
    _q="$_qd/qrbind.url"
    if [ ! -s "$_q" ] && [ -s "$_keyf" ]; then
        _k2=$(tr -dc 'A-Za-z0-9' < "$_keyf" 2>/dev/null)
        if [ -n "$_k2" ]; then
            printf 'http://47.94.247.214:23115/nf/bind?key=%s' "$_k2" > "$_q" 2>/dev/null \
                && chmod 644 "$_q" 2>/dev/null
        fi
    fi
    if [ -s "$_q" ]; then
        case "$(cat "$_q" 2>/dev/null)" in
            *"/nf/bind?key="*) say "QRBIND-OK 二维码地址已就绪（/nf/bind）" ;;
            *) say "QRBIND-WARN 二维码地址不是 /nf/bind：$(cat "$_q" 2>/dev/null)" ;;
        esac
    fi
    return 0
}

if [ "$SELF_INSTALLED" = "0" ] && [ ! -d "$SRC/plugin" ]; then
    for c in "$SRC"/*/; do
        if [ -d "${c}plugin" ]; then SRC="${c%/}"; say "NOTE: 以子目录 $SRC 作为包根"; break; fi
    done
fi
VER=v0.4.3

# 官方 1.4.27 basic 屏幕程序（白名单）：只有这个指纹的程序允许安装与启动
GOOD_SHA=69dd001e560b524ba002fbe8169adae3839826bdfb537a8542df2b8e962e5947
# 历史黑名单：曾有一个自编译的屏幕程序（sha 236f1e87…）被判定为"装了必黑屏"。
#
# 2026-10-30 更正：这个归因是错的。当时的错误信息
#   drm: open /dev/dri/card0 failed: Permission denied
# 并不是权限/SELinux 问题（/dev/dri/card0 是 666，SELinux 为 Permissive），
# 而是 DRM master 竞争：原厂界面 zte_topsw_devui 占着 master，别的进程
# SETCRTC / PAGE_FLIP 一律 EACCES。所以"自编译版必黑屏"不成立 ——
# v0.6.8 的双缓冲版正是在本机型上编译、安装并稳定运行的。
#
# 黑名单因此收窄为"仅提示、不拒绝"，避免把将来任何新构建都误杀。
BAD_SHA=236f1e87d9c6a19f2e7ae4274783ead4642869e3416ffc4896828c75bae45c6f
sha_of() { [ -f "$1" ] && sha256sum "$1" 2>/dev/null | awk '{print $1}'; }
short() { printf '%s' "$1" | cut -c1-8; }
is_good() { [ -n "$1" ] && [ "$1" = "$GOOD_SHA" ]; }
is_bad() { [ -n "$1" ] && [ "$1" = "$BAD_SHA" ]; }
# 设备上的界面资源是否官方那套：我方 ui 里有 ADENTRY（官方程序不认识的 token），
# 二进制与 ui 必须成套，否则界面会出现裸 token
ui_is_official() {
    [ -f "$D/ui/02-wifi.html" ] || return 1
    grep -q 'ADENTRY' "$D/ui/02-wifi.html" 2>/dev/null && return 1
    [ -f "$D/ui/lockscreen.html" ] || return 1
    return 0
}

# 界面增量补丁素材目录：优先用设备上那份（面板「离线重装」时 $SRC 就是 $D），
# 其次用包里的 payload；都没有就静默跳过。
# 判据用 v064.css：v0.6.4 那份先落地，v0.6.5 的素材由下面的拷贝循环一起补齐。
ui_patch_dir() {
    for c in "$D/ui-extra" "$SRC/plugin/ui-extra" "$SRC/ui-extra"; do
        [ -f "$c/v064.css" ] && { printf '%s' "$c"; return 0; }
    done
    return 1
}
# ── ui_page_guard：页面完整性守卫（v0.6.14 新增）───────────────────────────
# 背景（2026-10-31 真机事故）：屏幕 5 个主页靠 `scan_pages()` 按文件名排序载入，
# 一个文件只能有一个页面。曾出现 01-home.html 的内容被换成 02-wifi.html 的副本
# （第 1、2 页都成了 WiFi），以及入口卡 </div> 后多出字面字符「0」。
# 这类破坏不属于 CSS，任何样式补丁都治不了，必须在安装/热修时做内容级体检。
#   · 每个主页必须带自己的"指纹"：01-home→hero2、02-wifi→wfhero、
#     03-signal→act:gopage:signal、04-control→class="tiles"、05-settings→act:sub:appearance
#   · 缺指纹 = 内容被换掉 → 从 $SRC/plugin/ui 或 $D 备份里补回该页
#   · `</div>0` / `</a>0` 这类字面残渣 → 就地删除（它会被画成卡片左下角的「0」）
page_fingerprint() {
    case "$1" in
        01-home.html)     echo 'hero2' ;;
        02-wifi.html)     echo 'wfhero' ;;
        03-signal.html)   echo 'act:gopage:signal' ;;
        04-control.html)  echo 'class="tiles"' ;;
        05-settings.html) echo 'act:sub:appearance' ;;
        *)                echo '' ;;
    esac
}
ui_page_guard() {
    UI="$D/ui"
    [ -d "$UI" ] || return 0
    for f in 01-home.html 02-wifi.html 03-signal.html 04-control.html 05-settings.html; do
        [ -f "$UI/$f" ] || continue
        FP="$(page_fingerprint "$f")"
        [ -n "$FP" ] || continue
        grep -qF "$FP" "$UI/$f" 2>/dev/null && continue
        # 内容与文件名对不上 → 从源码载荷 / 设备备份里补回同一页
        for c in "$SRC/plugin/ui/$f" "$SRC/ui/$f" \
                 "$D/../u60pro-devui.bak/u60pro-devui/ui/$f" \
                 "/data/plugins/u60pro-devui.bak/u60pro-devui/ui/$f"; do
            [ -f "$c" ] || continue
            grep -qF "$FP" "$c" 2>/dev/null || continue
            cp -f "$UI/$f" "$UI/.$f.broken" 2>/dev/null
            cp -f "$c" "$UI/$f" 2>/dev/null \
                && say "PAGE-GUARD 页面内容被换掉已还原（$f ← $c，原文件存为 .$f.broken）"
            break
        done
    done
    ui_literal_guard
    return 0
}
# nf_lang_entry_guard：把设置页的「速率单位」那半格换成「语言」开关（v0.3.8.51）。
# 为什么必须单独成函数：ui_page_guard 是靠"指纹"判断页面是否被掉包的，而 05-settings.html
# 的指纹 act:sub:appearance 从很早就存在——用户的旧设备页面带着这个指纹，于是 page_guard
# 认为"页面完好、无需还原"，永远不会把新页面覆盖上去。结果：包里明明有 act:lang，
# 装完屏幕上还是「速率单位」。这里改用内容级判断：只要页面里没有 act:lang 就补一行，
# 补的时候只动「速率单位」那一格，紧挨着的「高级设置」必须原样保留
# （2026-11-23 事故：用 sed 整行替换把高级设置一起删了）。
nf_lang_entry_guard() {
    UI="$D/ui"
    _sl="$UI/05-settings.html"
    [ -f "$_sl" ] || return 0
    grep -qF 'act:lang' "$_sl" 2>/dev/null && return 0
    # 没有语言入口 → 把「速率单位」那格改写为语言格；高级设置若同行则保留
    # 注意：设备侧是 BusyBox sed，[^>] 这类字符类在部分版本上不可靠，所以这里
    # 只按字面串替换：先把整格（字节固定）换掉，再兜底单换 href。
    _tmp="$_sl.nflang.$(date '+%s')"
    sed -e 's|<a href="act:spunit" class="card tgc tgr"><span class="tv">{{SPUNITSHORT}}</span><span class="tl">速率单位</span></a>|<a href="act:lang" class="card tgc tgr"><span class="tv">{{LANGSHORT}}</span><span class="tl">{{LANGTL}}</span></a>|' \
        -e 's|<a href="act:spunit"| <a href="act:lang"|' \
        -e 's|{{SPUNITSHORT}}|{{LANGSHORT}}|' \
        -e 's|>速率单位<|>{{LANGTL}}<|' "$_sl" > "$_tmp" 2>/dev/null
    if [ -s "$_tmp" ] && grep -qF 'act:lang' "$_tmp" 2>/dev/null; then
        cp -f "$_sl" "$_sl.bak.prelang" 2>/dev/null
        mv -f "$_tmp" "$_sl"
        say "LANG-ENTRY 设置页「速率单位」已替换为「语言」开关（原文件存为 .bak.prelang）"
    else
        rm -f "$_tmp"
        say "LANG-WARN 设置页语言入口补写失败（未改动原文件）"
    fi
    return 0
}
# ui_literal_guard：清掉"闭合标签后多出来的字面数字"残渣（真机显示为左下角「0」）。
# 必须独立成函数、并在 ui_enhance 的开头与结尾各调用一次：
#   - 开头清掉历史遗留（用户设备上已经存在的两个 0）
#   - 结尾清掉本次插卡后新产生的（插卡在 ui_enhance 中段，见下方 awk）
# 历史教训：v0.6.14 只在 ui_page_guard 里清了一次，而 ui_page_guard 跑在插卡
# 之前，于是"清完又被写回来"，用户反复看到那两个 0。这次两头都清。
# 注意：设备侧是 BusyBox sed，不支持 BRE 的 `\|` 交替，必须拆成多条 -e。
ui_literal_guard() {
    UI="$D/ui"
    [ -d "$UI" ] || return 0
    for f in "$UI"/[0-9][0-9]-*.html; do
        [ -f "$f" ] || continue
        grep -qE '</(div|a|span|p|li)>[0-9]' "$f" 2>/dev/null || continue
        # 行尾闭合标签后跟的纯数字残渣：连同 CR 一起去掉
        sed -i -e 's|</div>[0-9][0-9]*\r*$|</div>|' \
               -e 's|</a>[0-9][0-9]*\r*$|</a>|' \
               -e 's|</span>[0-9][0-9]*\r*$|</span>|' \
               -e 's|</p>[0-9][0-9]*\r*$|</p>|' \
               -e 's|</li>[0-9][0-9]*\r*$|</li>|' "$f" 2>/dev/null \
            && say "PAGE-GUARD 卡片后的字面数字残渣已在 $(basename "$f") 中清除"
    done
    return 0
}

# ── 界面增量补丁：一串幂等的「加法」，绝不整棵覆盖 ui ──────────────────────
#   v0.6.4：锁屏三环排版加固 + 屏幕端「广告拦截」（入口卡 / 子页 / CSS）
#   v0.6.5：屏幕端「Mihomo 免流」入口卡 + 启动 / 停止 / 重启子页
# 为什么必须单独做而不能靠"整棵换 ui"：真机默认走 PANEL-ONLY（不换 ui），只靠
# 整棵换的话，用户在屏幕 WiFi 页永远看不到这两个入口，锁屏排版也修不掉；而且
# 用户自己调的彩环颜色/字色就是直接改 style.css 落地的，只能追加不能覆盖。
ui_enhance() {
    UI="$D/ui"
    [ -d "$UI" ] || return 0
    ui_page_guard
    nf_lang_entry_guard

    # 锁屏彩环默认色兜底（v0.6.18）：.cv2 #cv-bat/sig/data 基础规则是 border:0，
    # 颜色完全依赖末尾 NF-RING-COLOR 块（由面板「彩环调色」写入）。整棵换 ui 会把
    # 用户调过颜色的 style.css 换成包内空块 → 锁屏三环变透明消失（2026-11-01 真机
    # 事故）。这里只在全空时补默认三色（青绿/橙黄/紫粉）；用户调过色（NF-COLORS 行
    # 存在）绝不覆盖。
    if [ -f "$UI/style.css" ]; then
        if ! awk '/NF-COLORS:/ { f=1 } END { exit !f }' "$UI/style.css" 2>/dev/null; then
            _nfrt="$UI/style.css.ring-default.$(date '+%s')"
            # 只替换 BEGIN..END 之间（环块后面还有数百行其它 CSS，绝不能删到文件尾）；
            # 完全无标记时（seen 仍为 0）在 END 末尾追加一次。
            awk '/NF-RING-COLOR-BEGIN/ { seen=1; print "/* ==== NF-RING-COLOR-BEGIN ==== */"; print "/* NF-COLORS: #1fd1d6 #f0b84a #c66bff */"; print ".cv2 #cv-bat  { border: 6px solid #1fd1d6; }"; print ".cv2 #cv-sig  { border: 6px solid #f0b84a; }"; print ".cv2 #cv-data { border: 6px solid #c66bff; }"; print "/* ==== NF-RING-COLOR-END ==== */"; skip=1; next } /NF-RING-COLOR-END/ { skip=0; next } !skip { print } END { if (!seen) { print "/* ==== NF-RING-COLOR-BEGIN ==== */"; print "/* NF-COLORS: #1fd1d6 #f0b84a #c66bff */"; print ".cv2 #cv-bat  { border: 6px solid #1fd1d6; }"; print ".cv2 #cv-sig  { border: 6px solid #f0b84a; }"; print ".cv2 #cv-data { border: 6px solid #c66bff; }"; print "/* ==== NF-RING-COLOR-END ==== */" } }' "$UI/style.css" > "$_nfrt" 2>/dev/null
            if [ -s "$_nfrt" ]; then mv -f "$_nfrt" "$UI/style.css"; say "RING-DEFAULT 锁屏彩环默认色已补回（原 NF-RING-COLOR 块为空）"; else rm -f "$_nfrt"; say "RING-WARN 彩环默认色补写失败（style.css 未改动）"; fi
        fi
    fi

    # 把补丁素材留一份到设备目录：面板「离线重装」跑的是自持副本，那时 $SRC 就是
    # $D，只有 $D/ui-extra 找得到；而 PANEL-ONLY 不会整棵换 $D，所以必须自己拷。
    for c in "$SRC/plugin/ui-extra" "$SRC/ui-extra"; do
        [ -f "$c/v064.css" ] || continue
        mkdir -p "$D/ui-extra" 2>/dev/null
        # 【v0.3.8.40 修复】原来这份清单里没有 v-nbar.css / v-mband.css / v-nfupd.css，
        # 于是「把补丁素材留一份到设备 ui-extra」这一步从来没把它们铺过去；
        # 而后面按 _cf 找源文件时，PANEL-ONLY 路径下 $SRC 就是 $D（设备目录），
        # 设备 ui-extra 里没有 → [ -f ] 失败 → continue → style.css 永远补不上，
        # 通知栏就只能用旧定义（缺 .nbbflat/.nbqi → 亮度条压按钮、图标压文字）。
        # 这三个文件必须跟着一起铺，才能保证后续追加有源可用。
        for f in v-nbar.css v-mband.css v-nfupd.css v-nfx.css v-mmnode.css v064.css v065.css v068.css v069.css v0610.css v0611.css v0613.css v0614.css v0615.css v0616.css v0617.css v0618.css v0619.css v0620.css v0621.css adblock.html mihomo.html mmnode.html; do
            [ -f "$c/$f" ] || continue
            case "$f" in
                # 【v0.3.8.40 修复 · 状态栏样式源文件永远不刷新】
                # 事故：v-nbar.css 一直在「只补不覆盖」名单里，装机一次后就再也不更新。
                # 而 style.css 的通知栏段正是拿设备 ui-extra/v-nbar.css 当源追加的
                # （PANEL-ONLY 路径下 $SRC 就是 $D），于是包里写的是新样式、设备上
                # 追加的还是旧源文件，两边永远收敛不到一起——用户看到的「状态栏没同步」。
                # 修法：这三个「纯我方补丁」的源文件改成「内容不同就覆盖」，覆盖前
                # 留一份 .bak.pre3840 备份；它们只被安装器读取，不参与用户自定义，
                # 覆盖不会丢用户调过的彩环颜色（彩环颜色在 style.css 的 NF-RING-COLOR 块）。
                v-nbar.css|v-mband.css|v-nfupd.css|v0620.css|v0621.css|v-mmnode.css)
                    if ! cmp -s "$c/$f" "$D/ui-extra/$f" 2>/dev/null; then
                        [ -f "$D/ui-extra/$f" ] \
                            && cp -f "$D/ui-extra/$f" "$D/ui-extra/$f.bak.pre3840" 2>/dev/null
                        cp -f "$c/$f" "$D/ui-extra/$f" 2>/dev/null \
                            && say "UIEXTRA-UPD ui-extra/$f 已更新为包内版本（样式源文件同步）"
                    fi
                    # 权限必须是 644：包内源文件若带 600，装到设备后只有 root 读得到，
                    # 而屏幕程序/面板不一定都以 root 读它 —— 表现为补丁「装了没效果」。
                    chmod 644 "$D/ui-extra/$f" 2>/dev/null ;;
                # 其余历史增量块：仍然只补不覆盖（各版本块叠加生效，覆盖会丢旧改动）
                *.css) [ -f "$D/ui-extra/$f" ] || cp -f "$c/$f" "$D/ui-extra/$f" 2>/dev/null ;;
                # HTML 模板：内容不同就覆盖，否则设备会一直留着旧模板
                # （v0.3.3 真机踩过：adblock.html 写死「拦截中」，设备上那份永不更新）
                *) if ! cmp -s "$c/$f" "$D/ui-extra/$f" 2>/dev/null; then
                       cp -f "$c/$f" "$D/ui-extra/$f" 2>/dev/null \
                           && say "UIEXTRA-UPD ui-extra/$f 已更新为包内版本"
                   fi ;;
            esac
        done
        break
    done
    UE=""
    ui_patch_dir >/dev/null 2>&1 && UE="$(ui_patch_dir 2>/dev/null)"
    mkdir -p "$UI/subpages" 2>/dev/null
    # (1) 子页：屏幕端「广告拦截」/「Mihomo 免流」
    #     adblock.html 若还是用官方程序不认识的 {{ADSTATE}}/{{ADTOG}} 那版，要换掉，
    #     否则官方程序会把裸令牌原样显示在屏幕上。
    if [ -n "$UE" ] && [ -f "$UE/adblock.html" ]; then
        if [ ! -f "$UI/subpages/adblock.html" ]; then
            cp -f "$UE/adblock.html" "$UI/subpages/adblock.html" 2>/dev/null \
                && say "ADPAGE-ADD 已补屏幕端「广告拦截」页（WiFi 页可点入）"
        elif grep -q 'ADSTATE\|adtoggle\|adrepair' "$UI/subpages/adblock.html" 2>/dev/null; then
            cp -f "$UE/adblock.html" "$UI/subpages/adblock.html" 2>/dev/null \
                && say "ADPAGE-FIX 旧版广告拦截页依赖官方不支持的令牌，已换成静态版"
        elif ! grep -q 'act:adp:' "$UI/subpages/adblock.html" 2>/dev/null; then
            # v0.3.3：设备上还是"开启/关闭两按钮"的旧烙制页，换成新版式静态页。
            # 桥脚本 adbridge_restart 随后会再烙一次（带上真实统计），这里只是保底：
            # 万一桥没起来，用户至少能看到新版式、且四档按钮都是可点的静态链接。
            cp -f "$UE/adblock.html" "$UI/subpages/adblock.html" 2>/dev/null \
                && say "ADPAGE-FIX 广告拦截页已升级为 v0.3.3 版式（暂停四档 / 统计 / 排行）"
        fi
        # v0.3.3 修复：老版本静态兜底页把状态写死成 <span class="adbt on">拦截中</span>，
        # 桥一旦没起来（或烙制失败）就永远显示「拦截中」，与真实开关状态无关。
        # 这里把写死的状态替换成中性占位，真实值由桥的 bake_ad 写成死文本。
        if grep -q 'adbt on">拦截中' "$UI/subpages/adblock.html" 2>/dev/null; then
            sed -i 's|<span class="adbt on">拦截中</span>|<span class="adbt">--</span>|' \
                "$UI/subpages/adblock.html" 2>/dev/null \
                && say "ADPAGE-STATE 已清除页面里写死的「拦截中」，改由桥写入真实状态"
        fi
    fi
    if [ -n "$UE" ] && [ -f "$UE/mihomo.html" ]; then
        if [ ! -f "$UI/subpages/mihomo.html" ]; then
            cp -f "$UE/mihomo.html" "$UI/subpages/mihomo.html" 2>/dev/null \
                && say "MHMPAGE-ADD 已补屏幕端「Mihomo」页（启动/停止/重启三按钮）"
        fi
    fi
    # (1a2) 中继六页：uplink(菜单) / upsaved / upscan / upedit / upset / upmore
    #   这几页是本项目新增的（官方包没有），必须自己铺到 $UI/subpages/，否则
    #   WiFi 页点「Wi-Fi 中继」进不去、二级页全部 404。
    #   每次都覆盖：改版时设备上那份也要跟着换（PANEL-ONLY 安装不整棵换 ui）。
    for _nfrl in uplink upsaved upscan upedit upset upmore; do
        for _c in "$SRC/plugin/ui/subpages/$_nfrl.html" "$SRC/ui/subpages/$_nfrl.html" "$UE/$_nfrl.html"; do
            [ -f "$_c" ] || continue
            # 【2026-11-16 事故】uplink.html 有过两个世代：
            #   A 完整版（2.2KB，带 .rlbar 中继/断开/2.4G/5G + .rlkbd 虚拟键盘 +
            #     {{RLSAVED}}/{{RLNETS}}/手动设置，一页搞定全部操作）
            #   B 菜单版（1.0KB，只有「已存/扫描/设置/更多」四个入口，靠 4 个子页）
            # 包内一度是 B，装包把设备上的 A 无条件覆盖成 B，用户看到中继页变成
            # 一排菜单、原有的大卡和键盘全没了。这里加保护：设备上是 A 而包里是 B
            # 就不许降级覆盖；同代（都 A 或都 B）照常跟随包更新。
            if [ "$_nfrl" = "uplink" ] \
               && grep -q 'rlbar' "$UI/subpages/$_nfrl.html" 2>/dev/null \
               && ! grep -q 'rlbar' "$_c" 2>/dev/null; then
                say "RLPAGE-KEEP 设备上 uplink.html 是完整版（带中继/断开/频段/键盘），包里这份是菜单版 → 保留设备版，不降级"
                break
            fi
            if ! cmp -s "$_c" "$UI/subpages/$_nfrl.html" 2>/dev/null; then
                cp -f "$_c" "$UI/subpages/$_nfrl.html" 2>/dev/null \
                    && say "RLPAGE-UPD 中继页 subpages/$_nfrl.html 已更新"
            fi
            break
        done
    done
    # (1b) 云控解除子页：由桥脚本 bake_cc 生成，这里只在完全缺失时先铺一张静态骨架，
    #      保证「点了能打开」；桥起来后（adbridge_restart）会立刻重烙成带真实状态那版。
    #      骨架用与广告拦截页完全相同的 class 体系，视觉一致。
    # 判据不能看 /data/cloudctl/cloudctl.sh —— 它由 adbridge_restart 下发，而
    # adbridge_restart 在本函数之后才跑；首次安装时它还不存在，会导致子页与入口卡
    # 双双被跳过（真机表现：WiFi 页根本没有「云控解除」）。改看包内脚本。
    _nf_ccpkg=""
    if [ -f "$SRC/plugin/cloudctl.sh" ]; then _nf_ccpkg="$SRC/plugin/cloudctl.sh"
    elif [ -f "$SRC/cloudctl.sh" ]; then _nf_ccpkg="$SRC/cloudctl.sh"; fi
    if [ ! -f "$UI/subpages/cloudctl.html" ] && [ -n "$_nf_ccpkg" ]; then
        cat > "$UI/subpages/cloudctl.html" <<'CCPAGEEOF'
<!DOCTYPE html>
<html lang="zh-CN">
<head><meta charset="UTF-8"><link rel="stylesheet" href="style.css"></head>
<body class="{{THEME}} one">
  {{STATUSBAR}}
  <div class="ptitle"><a href="act:back" class="bak">‹</a><b>云控解除</b></div>
  <div class="card adsect">
    <div class="adtop"><span class="adtl">当前状态</span><span class="adbt" id="ccst">未知</span></div>
    <div class="adsr"><span class="adsl">阻断方式</span><span class="adsw">hosts + DNS + iptables + 端口 + 进程</span></div>
    <div class="adsr"><span class="adsl">域名</span><span class="adsw">14 个</span></div>
  </div>
  <div class="card adcfg">
    <div class="adbar">
      <a href="act:cc:toggle" class="blc wide"><b>开启阻断</b></a>
      <a href="act:cc:repair" class="blc narrow">重新应用</a>
    </div>
    <div class="adnote">开启后阻断中兴云控上报，五重生效。</div>
  </div>
  {{TOAST}}
  <div class="pgpad"></div>
</body>
</html>
CCPAGEEOF
        say "CCPAGE-ADD 已补屏幕端「云控解除」页（静态骨架，桥随后重烙）"
    fi
    # (2) WiFi 页入口卡片：把「广告拦截 / Mihomo 免流」两张卡一次摆好。
    #     做法是"先摘掉我方旧卡、再在 {{RLENTRY}}（中继入口）后面重插"：顺序永远
    #     固定、重复安装结果一致；子页不存在的卡不插（免得出现点了打不开的死链）。
    #     找不到 {{RLENTRY}} 时退回插在 {{TOAST}} 之前。
    W="$UI/02-wifi.html"
    # 【v0.3.8.29 修正】用户明确要求 WiFi 页必须与包内原版逐字节一致，
    # 不得在安装时往页面里插入任何卡片（历史上的 3 张 card adent
    # 就是这里插进去的，导致每次安装 WiFi 页都"被改动"）。
    # 广告拦截 / Mihomo / 云控 入口仍然在各自子页里，
    # 不依赖这张卡能被打开。如果以后要恢复插卡，
    # 把下面 NF_WIFI_ADENT 改成 1 即可，不用改其他代码。
    NF_WIFI_ADENT=1
    HA=0; HM=0; HC=0
    if [ "${NF_WIFI_ADENT:-0}" = "1" ]; then
    [ -f "$UI/subpages/adblock.html" ] && HA=1
    [ -f "$UI/subpages/mihomo.html" ] && HM=1
    [ -f "$UI/subpages/cloudctl.html" ] && HC=1
    fi
    if [ -f "$W" ] && { [ "$HA" = 1 ] || [ "$HM" = 1 ] || [ "$HC" = 1 ]; } \
       && grep -q '{{RLENTRY}}\|{{TOAST}}' "$W" 2>/dev/null; then
        cat > /tmp/u60-wifi-patch.awk <<'AWKEOF'
BEGIN {
    AD = "  <div class=\"card adent\"><a href=\"act:sub:adblock.html\" class=\"adet\"><span class=\"adt\">广告拦截</span><span class=\"ads\">四源防护</span><span class=\"adar\">›</span></a></div>"
    MH = "  <div class=\"card adent\"><a href=\"act:sub:mihomo.html\" class=\"adet\"><span class=\"adt\">Mihomo</span><span class=\"ads\">启动 / 停止 / 重启</span><span class=\"adar\">›</span></a></div>"
    CC = "  <div class=\"card adent\"><a href=\"act:sub:cloudctl.html\" class=\"adet\"><span class=\"adt\">云控解除</span><span class=\"ads\">五重阻断</span><span class=\"adar\">›</span></a></div>"
    # rl 必须是**跨行持久**的"本次已插入过"标记：官方页里 {{RLENTRY}}（中继入口）
    # 和 {{TOAST}} 往往同时存在，若把 rl 放在每行块里重置，两个 token 会各插一次，
    # 一次安装就往 WiFi 页插进 4 张卡（广告拦截 ×2、Mihomo ×2）——真机上表现为
    # 入口卡重复。历史代码把 `rl = 0` 写在了每行块里，正是这个毛病。
    rl = 0
}
# card adent 这个 class 官方界面里没有，只可能是我们自己加的 —— 整行摘掉
/class="card adent"/ { next }
{
    # 插入行的行尾要跟随当前文件：官方 ui 是 CRLF、我方是 LF。
    # 若这里写死不带 \r，装到设备的官方页面上就会"每次都判定成有变化"，
    # 于是每装一次都重写一遍 02-wifi.html —— 内容等价，但日志会一直刷，
    # 看着像在反复改配置。
    #
    # 真机 BusyBox awk 踩坑（已在设备上实测复现）：这个 build 的三目运算符
    # `cond ? A : B` 只返回条件的真假值（1/0），而不是 A/B 本身。于是
    #     cr = (…… last char == "\r") ? "\r" : ""
    # 会把 cr 变成数值 1 或 0，插入的卡片行尾就被写成了 `</div>1`
    # （下一次安装再变成 `</div>0`）—— 这正是用户屏幕上"左下角两个 0"
    # 反复出现的真因，也是上一次只清字面量、没改这里所以治标不治本的原因。
    # 因此这里必须用 if/else 赋值，不能用三目。
    # 同理不用 `print AD cr`（BusyBox awk 会把 cr 的数值当 NR 一起输出）。
    cr = ""
    if (length($0) > 0 && substr($0, length($0), 1) == "\r") cr = "\r"
    if (index($0, "{{TOAST}}") > 0 && rl == 0) {
        rl = 1
        if (ha == 1) printf "%s%s\n", AD, cr
        if (hm == 1) printf "%s%s\n", MH, cr
        if (hc == 1) printf "%s%s\n", CC, cr
    }
    print $0
    if (index($0, "{{RLENTRY}}") > 0 && rl == 0) {
        rl = 1
        if (ha == 1) printf "%s%s\n", AD, cr
        if (hm == 1) printf "%s%s\n", MH, cr
        if (hc == 1) printf "%s%s\n", CC, cr
    }
}
AWKEOF
        awk -v ha="$HA" -v hm="$HM" -v hc="$HC" -f /tmp/u60-wifi-patch.awk "$W" > "$UI/.02-wifi.new" 2>/dev/null
        if [ -s "$UI/.02-wifi.new" ] && ! cmp -s "$W" "$UI/.02-wifi.new" 2>/dev/null; then
            mv -f "$UI/.02-wifi.new" "$W" 2>/dev/null \
                && say "ADENTRY-ADD WiFi 页中继旁边已摆好「广告拦截 / Mihomo」入口"
        fi
        rm -f "$UI/.02-wifi.new" /tmp/u60-wifi-patch.awk 2>/dev/null
    fi
    # ===== 【v0.3.8.27 恢复】被 v0.3.8.27 整段弄丢的下发逻辑（切卡 + 屏幕一键更新）=====
    # 背景：PANEL-ONLY 安装不整棵替换 $D/ui，因此新页面/新脚本必须显式铺放，
    # 否则设备上永远是旧版：「网络 → 卡槽」点不开、「关于本机 → 一键更新」消失。
    # v0.3.8.27 打包时这段被整块删掉，导致真机丢功能，现原样装回。

    # (A) 网络页：底部四键右下角必须是「卡槽」（链 simslot.html）。
    #     v0.3.8.27 把它换成了「信令」（链 cell.html），切卡入口就此消失。
    for _sg in "$SRC/plugin/ui/03-signal.html" "$SRC/ui/03-signal.html"; do
        [ -f "$_sg" ] || continue
        if grep -q 'act:sub:simslot.html' "$_sg" 2>/dev/null; then
            if ! cmp -s "$_sg" "$D/ui/03-signal.html" 2>/dev/null; then
                [ -f "$D/ui/03-signal.html" ] && cp -f "$D/ui/03-signal.html" "$D/ui/03-signal.html.bak.presim" 2>/dev/null
                cp -f "$_sg" "$D/ui/03-signal.html" 2>/dev/null \
                    && say "SIMSIG-OK 网络页已同步为含「卡槽」入口的版本"
            fi
        fi
        break
    done

    # (B) start.sh 补卡槽监听自启钩子（不常驻就永远不会切卡）。
    for _st in "$SRC/plugin/start.sh" "$SRC/start.sh"; do
        [ -f "$_st" ] || continue
        grep -q 'start_simslot' "$_st" 2>/dev/null || break
        if [ -f "$D/start.sh" ] && ! grep -q 'start_simslot' "$D/start.sh" 2>/dev/null; then
            if sh -n "$_st" 2>/dev/null; then
                cp -f "$D/start.sh" "$D/start.sh.bak.presim" 2>/dev/null
                cp -f "$_st" "$D/start.sh" 2>/dev/null \
                    && chmod 755 "$D/start.sh" 2>/dev/null \
                    && say "SIMSTART start.sh 已更新（含卡槽监听自启钩子）"
            else
                say "SIMSTART-WARN 包内 start.sh 语法异常，未替换（原文件未动）"
            fi
        fi
        break
    done

    # (C) 卡槽页 / 流量套餐页 / 查找设备页：不显式铺就 404。
    # 【v0.3.8.45 修复 · 客户机「查找设备」没有二维码】
    # 事故（2026-11-20 客户真机反馈）：finddevice.html 从来只在注释里被提到，
    # 安装器从来没有真正铺放过这个页面。旧版升级上来的机器根本没有这个文件，
    # 点进去没有 id="qrbind" 盒子 → 屏幕程序拿不到 payload → 二维码整块不画，
    # 客户看到的就是「查找设备没有二维码」。这里把它列入必须铺放的清单。
    # finddevice.html 是 finddevice.sh render 的运行期产物（内含真实地名/坐标），
    # 因此只在缺失时补模板，绝不覆盖设备上已渲染的那份。
    #
    # 【v0.3.8.48 修复 · 监控页返回键点不动】
    # 事故（2026-11-22 客户真机反馈）：从网络页最下方「监控」进 charts.html 后，
    # 点左上角返回键毫无反应，只能等自动熄屏。
    # 根因：charts.html 从来不在任何一条增量铺放清单里 —— 真机默认走 PANEL-ONLY
    # （不整棵替换 $D/ui），而 (A)(B)(C) 三段清单分别只覆盖 uplink 系、dataplan/
    # simslot/finddevice、sys、wifiset 系。charts.html 于是从装机那天起就一直是
    # 第一次装进去的旧版，包内再怎么改也推不下设备。旧版返回按钮的盒子与现行
    # style.css 的 .subtop/.bk 圆钮布局对不上，热区落在空白处 ⇒ 点了没反应。
    # charts.html 是纯静态模板（4 张卡片 + 4 个 {{TOKEN}} 占位，无运行期渲染），
    # 所以和其它页不同：内容有差异就必须覆盖，不能"已存在就跳过"。
    for _sf in dataplan.html simslot.html finddevice.html charts.html; do
        _ssrc=""
        [ -f "$SRC/plugin/ui/subpages/$_sf" ] && _ssrc="$SRC/plugin/ui/subpages/$_sf"
        [ -z "$_ssrc" ] && [ -f "$SRC/ui/subpages/$_sf" ] && _ssrc="$SRC/ui/subpages/$_sf"
        [ -n "$_ssrc" ] || continue
        mkdir -p "$D/ui/subpages" 2>/dev/null
        # simslot.html 是 simslot.sh render 生成的运行期产物：只在缺失时补占位模板，
        # 已有就不覆盖，否则会把真机渲染好的卡槽信息抹掉。
        if [ "$_sf" = "simslot.html" ] && [ -f "$D/ui/subpages/simslot.html" ]; then continue; fi
        # finddevice.html 与 simslot.html 同理：设备上那份是 render 出来的真实数据，
        # 已有就绝不覆盖（覆盖会把客户的位置与绑定码抹成占位横线）。
        if [ "$_sf" = "finddevice.html" ] && [ -f "$D/ui/subpages/finddevice.html" ]; then continue; fi
        cmp -s "$_ssrc" "$D/ui/subpages/$_sf" 2>/dev/null && continue
        cp -f "$D/ui/subpages/$_sf" "$D/ui/subpages/$_sf.bak.presim" 2>/dev/null
        cp -f "$_ssrc" "$D/ui/subpages/$_sf" 2>/dev/null \
            && say "SIMPAGE-OK 已铺放 $_sf"

    done

    # (D) 卡槽脚本 + 立刻渲染一次（只铺模板不渲染会卡在「正在读取卡槽信息…」）。
    for _sn in "$SRC/plugin/tools/simslot.sh" "$SRC/tools/simslot.sh"; do
        [ -f "$_sn" ] || continue
        if ! cmp -s "$_sn" "$D/tools/simslot.sh" 2>/dev/null; then
            mkdir -p "$D/tools" 2>/dev/null
            cp -f "$_sn" "$D/tools/simslot.sh" 2>/dev/null \
                && say "SIMTOOL-OK 卡槽脚本已下发"
        fi
        chmod 755 "$D/tools/simslot.sh" 2>/dev/null
        sh "$D/tools/simslot.sh" render >/dev/null 2>&1 \
            && say "SIMRENDER-OK 卡槽页已渲染"
        break
    done

    # (E) 卡槽监听进程：先杀光所有旧 watch（旧进程内存里跑旧脚本），再拉新的。
    if [ -x "$D/tools/simslot.sh" ]; then
        for _op in $(ps w 2>/dev/null | grep 'simslot.sh watch' | grep -v grep | awk '{print $1}'); do
            kill "$_op" 2>/dev/null && say "SIMWATCH-KILL 已停止旧卡槽监听 pid=$_op"
        done
        rm -f /tmp/u60-simslot.pid
        nohup sh "$D/tools/simslot.sh" watch >/tmp/u60-simslot.log 2>&1 </dev/null &
        echo $! > /tmp/u60-simslot.pid 2>/dev/null
        sleep 2
        say "SIMWATCH-OK 卡槽监听已启动"
    fi

    # (F) 屏幕一键更新桥 screen-update.sh + 关于本机页 NFUPD 区块（v0.3.8.27 全丢）。
    for _su in "$SRC/plugin/screen-update.sh" "$SRC/screen-update.sh"; do
        [ -f "$_su" ] || continue
        if ! cmp -s "$_su" "$D/screen-update.sh" 2>/dev/null; then
            cp -f "$_su" "$D/screen-update.sh" 2>/dev/null \
                && say "SCREENUPD-OK 屏幕一键更新桥已下发"
        fi
        chmod 755 "$D/screen-update.sh" 2>/dev/null
        break
    done
    for _sy in "$SRC/plugin/ui/subpages/sys.html" "$SRC/ui/subpages/sys.html"; do
        [ -f "$_sy" ] || continue
        grep -q 'NFUPD-BEGIN' "$_sy" 2>/dev/null || break
        if ! cmp -s "$_sy" "$D/ui/subpages/sys.html" 2>/dev/null; then
            mkdir -p "$D/ui/subpages" 2>/dev/null
            [ -f "$D/ui/subpages/sys.html" ] && cp -f "$D/ui/subpages/sys.html" "$D/ui/subpages/sys.html.bak.presys" 2>/dev/null
            cp -f "$_sy" "$D/ui/subpages/sys.html" 2>/dev/null \
                && say "SYSPAGE-OK 关于本机页已恢复屏幕更新区块"
        fi
        break
    done
    # 网络质量探测脚本（延迟/丢包/抖动，详情页三格仪表用）
    for _q in "$SRC/plugin/tools/hsr-qos.sh" "$SRC/tools/hsr-qos.sh"; do
        [ -f "$_q" ] || continue
        if ! cmp -s "$_q" "$D/tools/hsr-qos.sh" 2>/dev/null; then
            mkdir -p "$D/tools" 2>/dev/null
            cp -f "$_q" "$D/tools/hsr-qos.sh" 2>/dev/null \
                && chmod 755 "$D/tools/hsr-qos.sh" 2>/dev/null \
                && say "HSRQOS-OK 网络质量探测脚本已铺放"
        fi
        break
    done
    # (G) WiFi 设置合集子页：wifiset / wdevices / wpower / hsrdetail（v0.3.8.27 全丢）。
    #     不铺的话「WiFi 设置」卡点进去白屏，频段/设备/功率/NFC 全丢；
    #     hsrdetail 缺了则高铁模式详情页 404。
    for _wf in wifiset.html wdevices.html wpower.html hsrdetail.html; do
        _wsrc=""
        [ -f "$SRC/plugin/ui/subpages/$_wf" ] && _wsrc="$SRC/plugin/ui/subpages/$_wf"
        [ -z "$_wsrc" ] && [ -f "$SRC/ui/subpages/$_wf" ] && _wsrc="$SRC/ui/subpages/$_wf"
        [ -n "$_wsrc" ] || continue
        mkdir -p "$D/ui/subpages" 2>/dev/null
        cmp -s "$_wsrc" "$D/ui/subpages/$_wf" 2>/dev/null && continue
        cp -f "$D/ui/subpages/$_wf" "$D/ui/subpages/$_wf.bak.pre3828" 2>/dev/null
        cp -f "$_wsrc" "$D/ui/subpages/$_wf" 2>/dev/null \
            && say "WIFIPAGE-OK 已铺放 $_wf"
    done
    # (G2) 【v0.3.9.3 新增】娱乐页 04a-play.html 显式铺放。
    #   背景：娱乐页从 2 张卡扩到 10 张（新增俄罗斯方块/太空射击/2048/陨石躲避/
    #   推箱子/华容道/五子棋/数字华容道），但 PANEL-ONLY 增量安装不整棵换 $D/ui，
    #   而旧版 install.sh 里从头到尾没有 04a-play.html 的铺放语句 ——
    #   结果就是「新二进制装了、娱乐页还是老的 2 张卡」，第 3~10 号入口点了没反应。
    #   判据用「卡数量」而不是整文件 cmp：设备上用户可能手工调过版式，
    #   只要已经有 10 个 act:play 入口就视为已是最新，不再覆盖。
    for _pl in "$SRC/plugin/ui/04a-play.html" "$SRC/ui/04a-play.html"; do
        [ -f "$_pl" ] || continue
        mkdir -p "$D/ui" 2>/dev/null
        _pcn=$(grep -o 'act:play:[0-9]*' "$_pl" 2>/dev/null | sort -u | wc -l)
        _dcn=$(grep -o 'act:play:[0-9]*' "$D/ui/04a-play.html" 2>/dev/null | sort -u | wc -l)
        if [ "$_pcn" -ge 10 ] && [ "$_dcn" -lt "$_pcn" ]; then
            cp -f "$D/ui/04a-play.html" "$D/ui/04a-play.html.bak.pregame" 2>/dev/null
            cp -f "$_pl" "$D/ui/04a-play.html" 2>/dev/null \
                && say "PLAYPAGE-OK 娱乐页已更新为 $_pcn 个游戏入口（原 $_dcn 个）"
        fi
        break
    done
    # (I) 【v0.3.8.27 回补】新页面的 CSS 必须追加到设备 style.css，否则排版塔。
    #   · wifiset.html / wdevices.html / wpower.html 用的 .card.wfband / .wfband-* / .wfrow
    #     在 ui-extra/v-mband.css；「关于本机」更新卡用的 .nfuprow/.nfupmsg
    #     在 ui-extra/v-nfupd.css。两份都是「缺即追加」，幂等。
    _NFCSS="$D/ui/style.css"
    if [ -f "$_NFCSS" ]; then
        # 【v0.3.8.45 新增】v-nfx.css：网络页（03-signal.html）NFX 整页版式。
        #   根因：install.sh 对 style.css 只做「缺即追加」，PANEL-ONLY 增量安装
        #   不整份替换 style.css。旧机器（如 v0.3.8.4g 之前）升级上来时，
        #   style.css 里没有 .nfxdring{width:110px;height:110px} 等 NFX 类 →
        #   圆环占位盒高度为 0 → 屏幕程序 html_view_rect("#nfxd-ring") 拿不到
        #   rw>40 && rh>40 → 环不画，环内上下行文字挤成一列。
        #   真机表现：网络页没有彩色圆环（与已装新版 CSS 的设备对比明显不同）。
        for _cf in v-mband.css v-nfupd.css v-nbar.css v-nfx.css v-mmnode.css v-hsrdetail.css; do
            _csrc=""
            [ -f "$SRC/plugin/ui-extra/$_cf" ] && _csrc="$SRC/plugin/ui-extra/$_cf"
            [ -z "$_csrc" ] && [ -f "$UE/$_cf" ] && _csrc="$UE/$_cf"
            [ -n "$_csrc" ] || continue
            case "$_cf" in
                v-mband.css) _mk='.wfband' ;;
                v-nfupd.css) _mk='.nfuprow' ;;
                # 【v0.3.8.40 修复 · 通知栏排版错乱】
                # 原来这里用 'NF-NBAR' 当标记，但设备 style.css 里本来就有一段
                # `/* ===== NF-NBAR v0.3.8.36 ... ===== */` 注释（旧版内联样式），
                # grep 永远命中 → v-nbar.css 一次都没被追加过，设备一直用旧定义。
                # 后果：.nbbflat（滑条占位 24px）和 .nbqi（图标占位 32px）缺失，
                #   ① 亮度条原生画在 y=96，快捷卡片上浮到 y≈92 → 滑条压在按钮上；
                #   ② 图标由原生按固定坐标 cy=141 画，卡片却只有 58 高 →
                #      图标落在文字上，把「移动数据/省电模式…」压住。
                # 改用只存在于 v-nbar.css 里的选择器当标记，且两者都在，才算已追加。
                # 【v0.3.8.40 修复（第二次）· 亮度新样式没落下去】
                # 第一次改成用 '.nbbflat' 当标记，但设备 style.css 里上一版
                # （v0.3.8.38 那次追加的）就已经含 .nbbflat 了 → grep 命中 →
                # 安装器判定「整份 v-nbar.css 已追加」直接跳过，「亮度」两个字
                # 的新缩进/字号/颜色永远上不了机（用户截图里仍然是旧的 20px/11px）。
                # 改用「版本签名」当标记：签名只写在 v-nbar.css 开头，随每次改版
                # 递增，旧机不带签名 → 必然重铺一次；铺之前先剥掉旧的 NF-NBAR 段，
                # 不会出现两份定义叠加。
                v-nbar.css)  _mk='NF-NBAR-CSS v0.3.8.40' ;;
                # 【v0.3.8.45】网络页 NFX 版式段：用版本签名当标记。
                # 不能拿 '.nfxdring' 当标记——设备 style.css 里若已有一段旧 NFX
                # （或部分缺失但残留某个类），grep 命中就会整份跳过。
                v-nfx.css)   _mk='NF-NFX-FULL v0.3.8.43' ;;
                # 【v0.3.9.4】节点页样式段。用版本签名当标记，理由同上：
                # 设备上若已残留某个 .mmrow 类，用类名当标记会整份跳过，
                # 新加的色块配色就永远上不了机。
                v-mmnode.css) _mk='NF-MMNODE v0.3.9.4' ;;
                # 【v0.4.1】高铁模式详情页样式段，标记用版本签名。
                v-hsrdetail.css) _mk='NF-HSRDET v0.4.1' ;;
                *) _mk='' ;;
            esac
            [ -n "$_mk" ] || continue
            if ! grep -q -- "$_mk" "$_NFCSS" 2>/dev/null; then
                # 【v0.3.8.40】v-nbar.css：设备 style.css 末尾可能留着一份
                # v0.3.8.36 时期的旧通知栏定义（缺 .nbbflat/.nbqi，且 .nbqt 只有
                # 58px 高、.nbqs 还带 margin-top:13px）。直接往后面追加新定义虽然能
                # 靠「后来居上」覆盖大部分属性，但两条规则混在一起以后很难维护，
                # 且 .nbqs 的旧 margin 会让状态文字整体下移继续压字。
                # 所以先把旧块整段剥掉（从 "NF-NBAR" 注释头到文件末尾 —— 当初这段
                # 就是追加在文件最后的），再追加干净的新版。
                # 【v0.3.9.4 修复 · 节点页样式重复堆积】
                # 症状：设备 style.css 末尾出现 2~3 份完全相同的 NF-MMNODE 段。
                # 根因：v-mmnode.css 的判据是「grep 到 NF-MMNODE v0.3.9.4 就跳过追加」，
                #   但历史上装载过程里这份样式被多次直接写进 style.css（每次手动铺一份），
                #   而安装器从不剥离，于是每重装一次就多叠一层。
                # 后果：style.css 从 275KB 膨胀到 286KB，litehtml 逐条匹配变慢，
                #   节点页首屏明显迟滞（用户实测「点进去要顿一下」）。
                # 处理：与 v-nbar 同策略 —— 只处理「该段落在文件末尾」这一种安全情形，
                #   整段剥掉后再追加干净的一份；若段后还有别的块则只追加不剥离。
                if [ "$_cf" = "v-mmnode.css" ]; then
                    if grep -q 'NF-MMNODE' "$_NFCSS" 2>/dev/null; then
                        # 段内只允许出现 NF-MMNODE 自己的注释头，若后面还跟着别的
                        # `/* ==== ... ==== */` 版本签名块，说明它不是末尾段，不剥离。
                        #
                        # 【v0.3.9.4 二次修复 · 必须循环剥离】
                        # 第一版只 awk 一次，只能切掉「最后一份」；而真机历史上叠了
                        # 2~3 份（实测 3 份 .mmnow），一次剥离后仍剩 2 份，
                        # 签名消失但重复样式还在 → 卡顿依旧。所以改成 while 循环，
                        # 每轮切掉末尾一段，直到文件里再无 NF-MMNODE 签名为止。
                        _strip_n = 0
                        while grep -q '===== NF-MMNODE v' "$_NFCSS" 2>/dev/null; do
                            if ! awk '
                                    /NF-MMNODE/ { base = 1; next }
                                    base && /^\/\* ====/ && !/NF-MMNODE/ { bad = 1 }
                                    END { exit(bad ? 1 : 0) }
                                ' "$_NFCSS" 2>/dev/null; then
                                say "NFCS-WARN 旧 NF-MMNODE 段之后仍有其它样式块，本次只追加不剥离"
                                break
                            fi
                            awk '/===== NF-MMNODE v/ { exit } { print }' "$_NFCSS" > "$_NFCSS.nfmm" 2>/dev/null
                            if [ -s "$_NFCSS.nfmm" ]; then
                                mv -f "$_NFCSS.nfmm" "$_NFCSS" 2>/dev/null || { rm -f "$_NFCSS.nfmm"; break; }
                                _strip_n=$((_strip_n + 1))
                                # 防死循环：最多剥 10 轮
                                [ "$_strip_n" -ge 10 ] && break
                            else
                                rm -f "$_NFCSS.nfmm"
                                say "NFCS-WARN 旧 NF-MMNODE 段位于文件首部，剥离后为空（保留原文件）"
                                break
                            fi
                        done
                        [ "$_strip_n" -gt 0 ] && say "NFCS-CSS 已剥离旧版 NF-MMNODE 节点页样式段 ×$_strip_n"

                        # 【v0.3.9.4 三次修复 · 清理无签名的历史重复块】
                        # 真机上除了带签名的段，还叠着 2 份「没有 NF-MMNODE 注释头」
                        # 的裸样式块（以 `/* 当前节点名：可能很长…` 起、到文件尾止）。
                        # 它们是早期直接把 v-mmnode.css 内容 cat 进 style.css 留下的，
                        # grep 'NF-MMNODE' 抓不到，上面的循环清不掉。
                        # 判据：找出所有 `/* 当前节点名` 起始行，保留【最后一份】（内容最完整，
                        #   含 .mmrt 地区标签栏），删掉前面所有不完整的重复块。
                        #   注意：不能保留第一份 —— 实测第一份只有 55 行、缺 .mmrt 整段，
                        #   保留它会切掉地区标签样式，节点页筛选器直接没样式。
                        _dup_n=$(grep -c '^/\* 当前节点名' "$_NFCSS" 2>/dev/null || echo 0)
                        if [ "$_dup_n" -gt 1 ]; then
                            _tailok=$(tail -40 "$_NFCSS" 2>/dev/null | grep -c '\.mmrt' || echo 0)
                            if [ "$_tailok" -gt 0 ]; then
                                # 取最后一份的起点，把「起点之前 → 文件尾」接回来
                                _last=$(grep -n '^/\* 当前节点名' "$_NFCSS" 2>/dev/null | tail -1 | cut -d: -f1)
                                # 找到最后一份之前、第一份的起点，保留 1..(第一份起点-1)
                                _first=$(grep -n '^/\* 当前节点名' "$_NFCSS" 2>/dev/null | head -1 | cut -d: -f1)
                                if [ -n "$_last" ] && [ -n "$_first" ] && [ "$_last" -gt "$_first" ]; then
                                    {
                                        sed -n "1,$((_first - 1))p" "$_NFCSS"
                                        sed -n "${_last}"'$p' "$_NFCSS"
                                    } > "$_NFCSS.nfdup" 2>/dev/null
                                    if [ -s "$_NFCSS.nfdup" ]; then
                                        mv -f "$_NFCSS.nfdup" "$_NFCSS" 2>/dev/null \
                                            && say "NFCS-CSS 已清理无签名的 NF-MMNODE 重复块（保留最完整 1 份，原 $_dup_n 份）"
                                    else
                                        rm -f "$_NFCSS.nfdup"
                                    fi
                                fi
                            fi
                        fi
                    fi
                fi
                if [ "$_cf" = "v-nbar.css" ]; then
                    if grep -q 'NF-NBAR' "$_NFCSS" 2>/dev/null; then
                        # 【v0.3.8.40 加固 · 只用「段落在文件末尾」这一种安全情形剥离】
                        # 历史事实：通知栏段一直是安装器最后一步追加的，所以它必然在
                        # 文件末尾。但如果哪天真机上它后面还跟着别的块（彩环/中继等），
                        # 「见到 NF-NBAR 就丢掉后面全部」会把那些块一起删掉，真机表现
                        # 就是「样式突然少一块」，这种事故不能靠猜。
                        #
                        # 所以先做一次「段后是否还有别的顶层块」的探测：从 NF-NBAR
                        # 首次出现之后开始找形如 `/* ==== ... ====` 的块头（通知栏段
                        # 自己的两个头都含 NF-NBAR，会被排除）。探测通过（段在末尾）
                        # 才剥到文件尾；探测不通过就只追加、不剥离，并打 WARN 留证据。
                        #
                        # 之所以不用「按选择器猜段尾」：通知栏段内部本身就有
                        # `body.mo .nbp {...}` 这种以 body 开头的合法规则，任何基于
                        # 选择器前缀的启发式都会把它误判成段外内容，导致剥离半途而废。
                        if awk '
                                /NF-NBAR/ { base = 1; next }
                                base && /^\/\* ====/ && !/NF-NBAR/ { bad = 1 }
                                END { exit(bad ? 1 : 0) }
                            ' "$_NFCSS" 2>/dev/null; then
                            awk '/NF-NBAR/ { exit } { print }' "$_NFCSS" > "$_NFCSS.nfnb" 2>/dev/null
                            if [ -s "$_NFCSS.nfnb" ]; then
                                mv -f "$_NFCSS.nfnb" "$_NFCSS" 2>/dev/null \
                                    && say "NFCS-CSS 已剥离旧版 NF-NBAR 通知栏样式段"
                            else
                                rm -f "$_NFCSS.nfnb"
                                say "NFCS-WARN 旧 NF-NBAR 段位于文件首部，剥离后为空（保留原文件）"
                            fi
                        else
                            say "NFCS-WARN 旧 NF-NBAR 段之后仍有其它样式块，本次只追加不剥离"
                        fi
                    fi
                fi
                { printf '\n'; cat "$_csrc"; } >> "$_NFCSS" 2>/dev/null \
                    && say "NFCS-CSS $_cf 已追加到 style.css（$_mk）"
            fi
        done
    fi

    # (H) WiFi 页入口卡：确保 wifi 页里有「WiFi 设置」入口指向 wifiset.html（已有则不动）。
    if [ -f "$UI/02-wifi.html" ] && ! grep -q 'act:sub:wifiset.html' "$UI/02-wifi.html" 2>/dev/null; then
        say "WIFI-ENTRY-WARN 02-wifi.html 缺少 WiFi 设置入口（需检查包内页面）"
    fi

    # (3) CSS 增量：只追加，不碰用户已调好的彩环颜色/文字颜色。
    #     v0.6.4 / v0.6.5 各按自己的标记判断 —— 已装 v0.6.4 的设备只会补 v0.6.5 那段。
    C="$UI/style.css"
    if [ -n "$UE" ] && [ -f "$C" ]; then
        if [ -f "$UE/v064.css" ] && ! grep -q 'v0.6.4 追加' "$C" 2>/dev/null; then
            { printf '\n'; cat "$UE/v064.css"; } >> "$C" 2>/dev/null \
                && say "UIPATCH-CSS 锁屏排版加固已追加到 ui/style.css"
        fi
        if [ -f "$UE/v065.css" ] && ! grep -q 'v0.6.5 追加' "$C" 2>/dev/null; then
            { printf '\n'; cat "$UE/v065.css"; } >> "$C" 2>/dev/null \
                && say "UIPATCH-CSS 屏幕端 Mihomo 按钮样式已追加到 ui/style.css"
        fi
        if [ -f "$UE/v068.css" ] && ! grep -q 'v0.6.8 追加' "$C" 2>/dev/null; then
            { printf '\n'; cat "$UE/v068.css"; } >> "$C" 2>/dev/null \
                && say "UIPATCH-CSS 温控阈值排版与入口卡结构已追加到 ui/style.css"
        fi
        # v0.6.9：入口卡片浮动改绝对定位。判据独立成 v069.css —— 不能并进 v068.css 的标记块，
        # 因为已装 v0.6.8 的设备带 0.6.8 标记，安装器会整块跳过 v068，新内容永远落不下去。
        if [ -f "$UE/v069.css" ] && ! grep -q 'v0.6.9 追加' "$C" 2>/dev/null; then
            { printf '\n'; cat "$UE/v069.css"; } >> "$C" 2>/dev/null \
                && say "UIPATCH-CSS 入口卡片浮动改绝对定位已追加到 ui/style.css"
        fi
        # v0.6.10：入口卡浮动残留源头根治 + 卡片固定高度裁切。同样必须独立标记 ——
        # 已装 v0.6.9 的设备带 0.6.9 标记，会整块跳过 v069.css。
        if [ -f "$UE/v0610.css" ] && ! grep -q 'v0.6.10 追加' "$C" 2>/dev/null; then
            { printf '\n'; cat "$UE/v0610.css"; } >> "$C" 2>/dev/null \
                && say "UIPATCH-CSS 入口卡片浮动残留已根治并固定卡片高度"
        fi
        # v0.6.11：改用「更高特异性」压过文件中部的旧规则。
        #   关键：真机走增量安装（PANEL-ONLY）不会整棵替换 style.css，中部的
        #   `.adent .adar{float:right;margin-top:-20px}` 与 `.card.adcfg .blc{padding:9px 14px}`
        #   一直留着；v0.6.9/v0.6.10 那种「同权重、末尾覆盖」一旦顺序被打乱就会复辟，
        #   左下角孤立字符与子页按钮错位反复出现。v0.6.11 用 .card.adent .adar（3 个类）
        #   和 box-sizing:content-box 钉死盒尺寸，必须独立成块（已装 v0.6.10 的设备带
        #   0.6.10 标记，会整块跳过 v0610.css）。
        if [ -f "$UE/v0611.css" ] && ! grep -q 'v0.6.11 追加' "$C" 2>/dev/null; then
            { printf '\n'; cat "$UE/v0611.css"; } >> "$C" 2>/dev/null \
                && say "UIPATCH-CSS 入口卡孤立字符与子页按钮错位已用高特异性规则根治"
        fi
        # v0.6.12：!important + 更高特异性双保险（入口卡 .card.adent 3 类压 .adent 2 类；
        #   子页按钮 .card.adcfg .adbar .blc 4 类压中部 .card.adcfg .blc 3 类），
        #   并把按钮盒钉死为 82px×30px（3×82+2×6=258 < 卡片内容宽 272px），
        #   从根上消除「第三个按钮换行、框伸出屏幕」与入口卡左下的匿名溢出行盒。
        # v0.6.13：真正根治——直接修正文件中部原始规则本身：
        #   入口卡 .adent .adar 去掉 float:right + margin-top:-20px（左下角「0」的根源，
        #   即 › 箭头被甩出卡片）；子页 .card.adcfg .blc 钉死 82px×30px
        #   （3×82+2×6=258 < 272，不再换行出屏）。已装旧版的设备靠这块兜底。
        # v0.6.13 根治（方式一：就地修正原始规则本身，不依赖优先级/书写顺序，
        #   兼容任何渲染器与任何增量安装路径——前几轮只追加覆盖，都被中段原规则压回）。
        if grep -q '\.adent \.adar { float: right;' "$C" 2>/dev/null; then
            sed -i 's|\.adent \.adar { float: right; font-size: 15px; opacity: \.55; margin-top: -20px; }|.adent .adar { float: none; display: inline-block; vertical-align: middle; font-size: 14px; opacity: .55; margin: 0 0 0 6px; line-height: 22px; }|' "$C" 2>/dev/null \
                && say "UIPATCH-CSS 入口卡 .adar 原始 float+负margin 已就地根治（左下角「0」）"
        fi
        if grep -q 'min-width: 96px' "$C" 2>/dev/null; then
            sed -i 's|min-width: 96px; text-align: center; padding: 9px 14px; margin-right: 8px|width: 82px; min-width: 0; height: 30px; line-height: 30px; text-align: center; padding: 0; margin-right: 6px|' "$C" 2>/dev/null \
                && say "UIPATCH-CSS 子页按钮 96px 已就地收窄为 82px（不再换行出屏）"
        fi
        # v0.6.13（方式二：!important 兜底，litehtml 支持）
        if [ -f "$UE/v0613.css" ] && ! grep -q 'v0.6.13 追加' "$C" 2>/dev/null; then
            { printf '\n'; cat "$UE/v0613.css"; } >> "$C" 2>/dev/null \
                && say "UIPATCH-CSS 入口卡左下「0」与子页按钮出屏已修正原始规则根治"
        fi
        # v0.6.14（v0.3.3）：入口卡片命中区 + 广告拦截页整套新样式。
        #   「点不动」= .card.adent 上下内边距各 9px、而可点 <a.adet> 只有 22px 高，
        #   卡片上下各 9px 成了死区，手指按在那里没反应（历史日志里该页 0 次打开）。
        #   这条修复必须独立成块：已在 v0.6.13 及更早版本落地的设备，靠它把死区补上。
        if [ -f "$UE/v0614.css" ] && ! grep -q 'v0.6.14 追加' "$C" 2>/dev/null; then
            { printf '\n'; cat "$UE/v0614.css"; } >> "$C" 2>/dev/null \
                && say "UIPATCH-CSS 广告拦截页新样式已追加（入口卡命中区 / 暂停四档 / 统计 / 排行）"
        fi
        # v0.6.15：广告拦截页「规则源开关（四源各自启停）」+「关闭拦截大按钮」。
        #   规则源数据与后台「广告拦截」共用 $AD src_status，此处只补样式；
        #   页面由 adblock-bridge.sh 重新烙（旧页面没有 adsrc/adsw 这些元素）。
        if [ -f "$UE/v0615.css" ] && ! grep -q 'v0.6.15 追加' "$C" 2>/dev/null; then
            { printf '\n'; cat "$UE/v0615.css"; } >> "$C" 2>/dev/null \
                && say "UIPATCH-CSS 规则源开关与关闭拦截大按钮样式已追加"
        fi
        # v0.6.16：广告拦截页「最近 24 小时曲线」+ 底部说明区块居中。
        #   必须与 v0615 分开判断：已装 v0.3.3 的设备 style.css 里已有 v0.6.15
        #   标记，若曲线样式混在 v0615.css 里，这些设备会整块跳过、永远拿不到。
        if [ -f "$UE/v0616.css" ] && ! grep -q 'v0.6.16 追加' "$C" 2>/dev/null; then
            { printf '\n'; cat "$UE/v0616.css"; } >> "$C" 2>/dev/null \
                && say "UIPATCH-CSS 24 小时曲线与底部居中样式已追加"
        fi
        # v0.6.17：广告拦截页按钮修复
        #   ①「防护规则」卡的主按钮（开启拦截/关闭拦截）由 width:100% 改为贴合文字并居中
        #   ②「暂停拦截」四档按钮间距 6->5px，4×64+3×5=271 ≤ 272，不再溢出卡片右缘
        #   ③ Mihomo 免流页 .bl3 补 font-size:0，两个按钮不再换行
        #   必须与 v0616 分开判断：已装 v0.3.4 的设备 style.css 里已有 v0.6.16 标记，
        #   若这次修复混在 v0616.css 里，这些设备会整块跳过、永远拿不到修复。
        if [ -f "$UE/v0617.css" ] && ! grep -q 'v0.6.17 追加' "$C" 2>/dev/null; then
            { printf '\n'; cat "$UE/v0617.css"; } >> "$C" 2>/dev/null \
                && say "UIPATCH-CSS 广告拦截页按钮（贴合文字/不溢出）已修复"
        fi
        # v0.6.18：大按钮文字垂直居中（字体站位）。
        #   广告拦截页「开启拦截/关闭拦截」与云控解除页「关闭解除」的文案包在 <b> 里，
        #   而 .blc b 被钉死 display:block + line-height:17px，块级元素不继承按钮的
        #   38px 行高 → 字贴在按钮上沿。同卡的「重新应用」是裸文本所以一直正常。
        #   修法：把 .adbar 内的 <b> 改 inline-block + line-height:inherit。
        #   必须独立成块：已装 v0.6.17 的设备带 0.6.17 标记，会整块跳过 v0617.css。
        if [ -f "$UE/v0618.css" ] && ! grep -q 'v0.6.18 追加' "$C" 2>/dev/null; then
            { printf '\n'; cat "$UE/v0618.css"; } >> "$C" 2>/dev/null \
                && say "UIPATCH-CSS 大按钮文字已垂直居中（开启拦截/关闭解除）"
        fi
        # v0.6.19：中继页「状态卡 + 平铺菜单 + 右侧开关」+ WiFi 页 2.4G/5G 双频二维码轮播。
        #   ① a.rltog 开关原来没有样式，<a class="rltog"> 裸渲染成文字“已关闭”，
        #      屏幕上于是出现两行“已关闭”（状态文字 + 裸链接）——这就是“看不到开关”的根因。
        #   ② .qrrow.pg0/pg1 轮播定位 + .mgbt 合并开关按钮。
        #   必须独立成块：已装 v0.6.18 的设备带 0.6.18 标记，会整块跳过 v0618.css。
        if [ -f "$UE/v0619.css" ] && ! grep -q 'v0.6.19 追加' "$C" 2>/dev/null; then
            { printf '\n'; cat "$UE/v0619.css"; } >> "$C" 2>/dev/null \
                && say "UIPATCH-CSS 中继开关样式与双频二维码轮播已追加"
        fi
        # v0.6.20（v0.3.8.45）：云控解除页两个主按钮 —— 并排一行、整体居中、尺寸紧凑。
        #   · 旧版把两个按钮写死在 <b> 里带整行内联样式（width:100%），真机上一行只放得下
        #     一个，视觉上「两个大按钮各占一行」；用户要求并排 + 居中 + 再小一点。
        #   · litehtml 不绘制 <a> 的背景/边框，所以可见背景改画在外层 div.ccbw 上，
        #     内部 <a> 只负责命中，<b> 只放文案。
        #   · 必须独立成块：已装旧版的设备 style.css 里已有 .ccrow/.ccbw（旧尺寸的是 132x42、
        #     未居中的版本），拿旧选择器当标记会整块跳过 → 尺寸永远降不下来。这里用版本
        #     签名当标记，并在追加前先把旧的 CCBTN 段剥掉，避免两份定义叠加。
        if [ -f "$UE/v0620.css" ]; then
            if grep -q 'CCBTN v0.3.8.45' "$C" 2>/dev/null; then :
            else
                if grep -q '^\.ccrow {' "$C" 2>/dev/null; then
                    _nfcc="$C.ccbtn.$(date '+%s')"
                    awk 'BEGIN{skip=0} /^\/\* 云控页两个主按钮/ {skip=1; next} skip && /^body\.light \.ccbw a b/ {skip=0; next} skip {next} {print}' "$C" > "$_nfcc" 2>/dev/null
                    if [ -s "$_nfcc" ]; then mv -f "$_nfcc" "$C"; else rm -f "$_nfcc"; fi
                fi
                { printf '\n'; cat "$UE/v0620.css"; } >> "$C" 2>/dev/null \
                    && say "UIPATCH-CSS 云控解除页主按钮已改为并排居中紧凑版（CCBTN v0.3.8.45）"
            fi
        fi

        # v0.3.8.48【监控页返回键点不动】—— 热区兜底。
        #   ① 真正根因：charts.html 从来不在任何一条增量下发清单里（已在本版补入），
        #      设备上那份一直是首次装机的旧版，包内怎么改都推不下去。
        #   ② 本块兜底：旧版返回标题只占文字宽度（~30px），手指按在左右空白处落不到
        #      <a> 上。这里把热区向左铺满整行，右侧留 200px 给状态栏。
        #   独立成块 + 独立标记，原因同前几轮：已装设备若不认新标记会整块跳过。
        if [ -f "$UE/v0621.css" ] && ! grep -q 'v0.3.8.48 追加' "$C" 2>/dev/null; then
            { printf '\n'; cat "$UE/v0621.css"; } >> "$C" 2>/dev/null \
                && say "UIPATCH-CSS 监控页返回键热区已加宽（tlx）"
        fi

        # NF-WIFI-FLAT4（2026-11-17）：WiFi/中继页去掉蓝色渐变底与白色实心卡。
        # 正式修复已写进 payload-official/ui/style.css 源文件，这里只做「已装旧 CSS
        # 的设备」就地纠正：把历史遗留的 transparent 背景改写为主题实色。
        # 注意必须写实色——litehtml 整帧重绘，body 透明会留下上一页像素，
        # 表现为新旧两页叠在一起（本轮 bug 的根因）。
        if grep -q 'body.wifi { background: transparent' "$C" 2>/dev/null; then
            sed -i 's|^body\.wifi { background: transparent; }|body.wifi { background: #15161a; }|' "$C" 2>/dev/null
            sed -i 's|^body\.light\.wifi, body\.dark\.wifi { background: transparent; }|body.dark.wifi { background: #15161a; }\nbody.light.wifi { background: #eceef1; }|' "$C" 2>/dev/null
            say "UIPATCH-CSS WiFi/uplink blue background and white cards removed"
        fi
        # 兜底：某些设备是从更早版本一路增量升上来的，v0614.css 里的 !important 已足够，
        # 但 litehtml 对 !important 支持不完整（且文件里残留 3 处更靠后的旧规则），
        # 所以这里把「入口卡内边距/可点区高度」的旧规则就地改掉，三条都改：
        #   2152 .card.adent{...padding:9px 14px}   → padding:0
        #   2226 .card.adent{display:block;padding:12px 14px 11px}  → padding:0
        #   2281 .card.adent{height:40px;padding:9px 14px}          → padding:0
        #   2153 .adent .adet{height:22px;line-height:22px}         → 40px（铺满整卡）
        if grep -q '\.card\.adent' "$C" 2>/dev/null; then
            FIXED=0
            for pat in 's|\.card\.adent { display: block; height: 40px; position: relative; padding: 9px 14px;|.card.adent { display: block; height: 40px; position: relative; padding: 0;|' \
                       's|\.card\.adent { display: block; padding: 12px 14px 11px; }|.card.adent { display: block; padding: 0; }|' \
                       's|\.card\.adent { height: 40px; padding: 9px 14px; }|.card.adent { height: 40px; padding: 0; }|' \
                       's|\.adent \.adet { display: block; height: 22px; line-height: 22px;|.adent .adet { display: block; height: 40px; line-height: 40px; box-sizing: border-box; padding: 0 14px;|'; do
                grep -qF "$(printf '%s' "$pat" | sed 's/^s|//; s/|.*$//')" "$C" 2>/dev/null && FIXED=1
                sed -i "$pat" "$C" 2>/dev/null
            done
            [ "$FIXED" = 1 ] && say "UIPATCH-CSS 入口卡片上下 9px 死区已就地消除（点不动根因）"
        fi
    fi
    # 收尾再清一次字面数字残渣：插卡（本函数中段的 awk）刚跑完，若那里因
    # 任何 awk 实现差异写下 `</div>0`，这一步是最后一道兜底。两头都清才闭环。
    ui_literal_guard
    return 0
}

# 屏幕端「广告拦截 / Mihomo 免流」桥：装好 + 重启到新逻辑（先 stop 再 start，
# 保证跑的不是旧副本）
# 注意 must-install：start.sh 是靠 [ -x $D/adblock-bridge.sh ] 决定"开机要不要把它
# 拉起来"的，而真机默认走 PANEL-ONLY（$D 不会被整棵替换）—— 所以这里必须显式把
# 桥拷进 $D，否则装完当场能点，一重启功能就没了。
adbridge_restart() {
    BR="$D/adblock-bridge.sh"
    SRCBR=""
    if [ -f "$SRC/plugin/adblock-bridge.sh" ]; then SRCBR="$SRC/plugin/adblock-bridge.sh"
    elif [ -f "$SRC/adblock-bridge.sh" ]; then SRCBR="$SRC/adblock-bridge.sh"; fi
    if [ -n "$SRCBR" ] && [ "$SRCBR" != "$BR" ]; then
        cp -f "$SRCBR" "$BR" 2>/dev/null && chmod 755 "$BR" 2>/dev/null
    fi
    [ -f "$BR" ] || return 0
    chmod 755 "$BR" 2>/dev/null || true
    # v0.3.4：24 小时曲线的数据采集器。桥每 60 秒调它做一次增量归档，
    # 必须在桥启动前就位，否则桥里 [ -f "$AH" ] 判断失败、曲线永远空的。
    # 装在 /data/adblock/ 下（与 adblock.sh 同目录，属于广告拦截自己的数据目录）。
    SRC_AH=""
    if [ -f "$SRC/plugin/ad-hourly.sh" ]; then SRC_AH="$SRC/plugin/ad-hourly.sh"
    elif [ -f "$SRC/ad-hourly.sh" ]; then SRC_AH="$SRC/ad-hourly.sh"; fi
    if [ -n "$SRC_AH" ]; then
        mkdir -p /data/adblock 2>/dev/null
        cp -f "$SRC_AH" /data/adblock/ad-hourly.sh 2>/dev/null
        chmod 755 /data/adblock/ad-hourly.sh 2>/dev/null
        # 先跑一次，让刚装的设备立刻有历史数据（增量，不重复计）
        sh /data/adblock/ad-hourly.sh bump >/dev/null 2>&1 || true
    fi
    # v0.3.5：广告拦截性能修复脚本 + 云控解除脚本。
    # 真机默认走 PANEL-ONLY，$D 不会被整棵替换，
    # 所以必须在这里显式下发到 /data/adblock/ 与 /data/cloudctl/，
    # 否则装了新包但设备上跑的还是旧脚本（=修复不生效）。
    #
    # 【2026-11-02 补漏】此前列表里只有 adblock.sh / statsd.sh / rc.sh 三个，
    # logstat.sh 与 stats.sh 从来没下发过 —— 这就是「在设备上改过、一装包就
    # 被旧版覆盖回去」的根因。现在五个都下发。
    mkdir -p /data/adblock /data/cloudctl 2>/dev/null
    # 【2026-11-17 修复】原列表只有 5 个脚本，漏了 srcupdate.sh（一键更新的执行体）、
    # cnad-parent.conf（国内广告父域补齐）和 whitelist.conf（白名单，防误拦卡顿）。
    # 这三个都是本轮广告拦截修复的必需件，缺一个就会出现「装了新包又变回没数据/
    # 一键更新点了没反应/微信 DNS 被拦导致 App 卡」的老问题，所以一并纳入下发。
    for _nf_s in adblock.sh statsd.sh rc.sh logstat.sh stats.sh srcupdate.sh \
                 ad-hourly.sh \
                 cnad-parent.conf whitelist.conf extra-block.conf; do
        _nf_src=""
        if [ -f "$SRC/plugin/$_nf_s" ]; then _nf_src="$SRC/plugin/$_nf_s"
        elif [ -f "$SRC/$_nf_s" ]; then _nf_src="$SRC/$_nf_s"; fi
        if [ -n "$_nf_src" ] && [ -f "$_nf_src" ]; then
            # 【2026-11-16 事故】adblock.sh 曾经被包内 11-02 的旧版（12.6KB，不认识
            # steven/antiad/hagezi/awa 多源订阅）无条件覆盖设备上的 16.5KB 多源版，
            # 结果装完包 4 个规则源全被置 off、rules 变 0，屏幕显示「生效规则 0 条」。
            # 这里加一道降级保护：设备上那份若带多源能力（src_on 子命令）而包内那份
            # 没有，就不许覆盖，只告警。真升级（包内也是多源版）照常覆盖。
            if [ "$_nf_s" = "adblock.sh" ] \
               && grep -q 'src_on' "/data/adblock/$_nf_s" 2>/dev/null \
               && ! grep -q 'src_on' "$_nf_src" 2>/dev/null; then
                say "ADBLOCK-KEEP 设备上 adblock.sh 支持多源订阅，包里这份是旧版 → 保留设备版，不降级"
            else
                cp -f "$_nf_src" "/data/adblock/$_nf_s" 2>/dev/null
                # 规则/白名单是 dnsmasq 与 adblock.sh 的只读数据，必须 644：
                # 之前 cnad-parent.conf 曾被打成 600，dnsmasq 以 nobody 运行读不到，
                # 结果广告域名全部答成 ADDR（等于没拦）。
                case "$_nf_s" in
                    *.conf) chmod 644 "/data/adblock/$_nf_s" 2>/dev/null ;;
                    *)      chmod 755 "/data/adblock/$_nf_s" 2>/dev/null ;;
                esac
            fi
            # 【2026-11-17 修复 · 广告拦截"装上又回滚成没数据"】
            # 根因链条（三个脚本各管一半，谁都没管全）：
            #   · 本函数只把脚本铺到 /data/adblock/（运行时目录）；
            #   · 但 nf-selfheal.sh 的 SRC 是 $D（/data/plugins/u60pro-devui），
            #     它会拿 $D/$f 去比对并【覆盖】/data/adblock/$f；
            #   · 于是 $D 里那份残留旧版（真机实测 11-16 的 logstat 43678B /
            #     stats 3260B / rc 16703B / statsd 2605B）会在 selfheal 跑起来时
            #     把刚装好的新版（38260/2849/10738/5961）覆盖回去，
            #     表现为"刚装完数据是好的，过一会儿广告拦截全变 0"。
            # 修法：铺运行时目录的同时，把同一份也写回 $D，让 selfheal 的源与
            # 运行时保持一致 —— 两边同源同版本，它再怎么比对都不会"回滚"。
            # 注意 adblock.sh 走上面的降级保护分支时不能写回（设备版更好），
            # 所以只在本分支（确实用包内版本覆盖了运行时）同步。
            case "$_nf_s" in
                adblock.sh|logstat.sh|stats.sh|statsd.sh|rc.sh|srcupdate.sh|ad-hourly.sh)
                    if [ -f "/data/adblock/$_nf_s" ] && [ -d "$D" ]; then
                        cp -f "/data/adblock/$_nf_s" "$D/$_nf_s" 2>/dev/null \
                            && chmod 755 "$D/$_nf_s" 2>/dev/null
                    fi
                    ;;
                cnad-parent.conf|whitelist.conf|extra-block.conf)
                    # 规则/白名单也要回写 $D，理由同上：selfheal 会拿 $D 的副本
                    # 覆盖运行时，若 $D 里没有或版本更旧，白名单就会失效 →
                    # 微信调度域名被 NXDOMAIN → App 反复重试卡顿（本轮已修的老问题）。
                    if [ -f "/data/adblock/$_nf_s" ] && [ -d "$D" ]; then
                        cp -f "/data/adblock/$_nf_s" "$D/$_nf_s" 2>/dev/null \
                            && chmod 644 "$D/$_nf_s" 2>/dev/null
                    fi
                    ;;
            esac
        fi
    done
    # 组合规则（AdGuard DNS filter + 中文过滤器 + awa 国内补充）。
    # 已在打包时算好，且已是 server=/域名/ 格式（NXDOMAIN），
    # 设备上只需拷贝，不必再自己 sort 21 万行。
    # 仅当设备上还没有时才铺底，避免覆盖用户后来自己加的规则。
    _nf_cb=""
    if [ -f "$SRC/plugin/nf-combo.conf" ]; then _nf_cb="$SRC/plugin/nf-combo.conf"
    elif [ -f "$SRC/nf-combo.conf" ]; then _nf_cb="$SRC/nf-combo.conf"; fi
    if [ -n "$_nf_cb" ] && [ -s "$_nf_cb" ] && [ ! -s /data/adblock/nf-combo.conf ]; then
        cp -f "$_nf_cb" /data/adblock/nf-combo.conf 2>/dev/null \
            && chmod 644 /data/adblock/nf-combo.conf 2>/dev/null \
            && say "NFCOMBO-OK 组合拦截规则已铺底（$(wc -l < /data/adblock/nf-combo.conf 2>/dev/null | tr -dc '0-9') 条）"
    fi
    _nf_cc=""
    if [ -f "$SRC/plugin/cloudctl.sh" ]; then _nf_cc="$SRC/plugin/cloudctl.sh"
    elif [ -f "$SRC/cloudctl.sh" ]; then _nf_cc="$SRC/cloudctl.sh"; fi
    if [ -n "$_nf_cc" ] && [ -f "$_nf_cc" ]; then
        cp -f "$_nf_cc" /data/cloudctl/cloudctl.sh 2>/dev/null \
            && chmod 755 /data/cloudctl/cloudctl.sh 2>/dev/null
        # 已在解除状态的设备：升级后按当前状态重新应用一次（hosts/iptables 可能被清）
        [ "$(sh /data/cloudctl/cloudctl.sh status 2>/dev/null | sed -n 's/^state:[[:space:]]*//p')" = on ] \
            && sh /data/cloudctl/cloudctl.sh repair >/dev/null 2>&1 || true
    fi
    say "ADBLOCK-OK 广告拦截性能脚本已下发（adblock.sh / statsd.sh / rc.sh / logstat.sh / stats.sh）"
    [ -n "$_nf_cc" ] && say "CLOUDCTL-OK 云控解除脚本已下发（/data/cloudctl/cloudctl.sh）"
    # 统计守护按新节奏重启（旧进程还在空转的话，CPU 会一直占满）。
    # 注意：本设备 busybox 没有 pkill（返回 127 not found），也没有 killall，
    # 旧写法 `pkill -f statsd.sh || killall statsd.sh` 两个都是空操作，
    # 所以实例才越积越多（实测抓到过 10 个并存）。改用 ps + kill。
    if [ -f /data/adblock/statsd.sh ]; then
        for _sp in $(ps w 2>/dev/null | grep "[s]tatsd.sh" | awk '{print $1}'); do
            kill -9 "$_sp" 2>/dev/null || true
        done
        rm -f /tmp/statsd.pid /tmp/.logstat_running 2>/dev/null
        sleep 1
        nohup sh /data/adblock/statsd.sh >/dev/null 2>&1 </dev/null &
        echo $! > /tmp/statsd.pid 2>/dev/null
        say "STATSD-OK 统计守护已按新节奏重启（单实例）"
    fi
    sh "$BR" stop >/dev/null 2>&1 || true
    sh "$BR" start >/dev/null 2>&1 || true
    say "ADBRIDGE-OK 屏幕端控制桥已就位并启动（WiFi 页入口 ↔ 点击日志 ↔ 广告拦截 / Mihomo / 云控）"
    return 0
}

# 安装器自持副本：回滚会把 $D 整个换成备份，而面板「离线重装 / 更新」按钮
# 恰恰依赖 $D/devinstall.sh。若不先把自己快照到 /tmp，一次回滚就可能让
# 用户永久失去自助修复入口（备份里通常没有修复器）。
SELF_SRC="$SRC/install.sh"
SELF_COPY=/tmp/u60pro-devinstall-self.sh
if [ -f "$0" ] && cp -f "$0" "$SELF_COPY" 2>/dev/null; then
    chmod 755 "$SELF_COPY" 2>/dev/null || true
    SELF_SRC="$SELF_COPY"
fi

install_self() {
    [ -f "$SELF_SRC" ] || SELF_SRC="$SRC/install.sh"
    [ -f "$SELF_SRC" ] || return 1
    mkdir -p "$D" 2>/dev/null || true
    cp -f "$SELF_SRC" "$D/devinstall.sh" 2>/dev/null && chmod 755 "$D/devinstall.sh" 2>/dev/null
    cp -f "$SELF_SRC" "$D/install.sh" 2>/dev/null && chmod 755 "$D/install.sh" 2>/dev/null
    [ -x "$D/devinstall.sh" ] || return 1
    say "SELF-OK  设备侧修复器就位（$D/devinstall.sh）"
    return 0
}

# 开机日志末尾必须先抓下来：回滚/重启后会被新进程的输出覆盖，之后就拿不到崩溃原因了
EARLY_LOG="$(tail -n 3 /tmp/u60pro-devui.log 2>/dev/null | tr '\n' '|' | cut -c1-260)"

screen_running() { pidof u60pro-devui >/dev/null 2>&1 && echo 1 || echo 0; }

print_diag() {
    echo "----- 诊断（截这 5 行给 AI 即可）-----"
    echo "running=$(screen_running) screen=$(short "$(sha_of "$D/u60pro-devui")")$([ "$(sha_of "$D/u60pro-devui")" = "$GOOD_SHA" ] && echo '(官方)' || echo '(非官方)') bak=$([ -d "$BAK" ] && echo Y || echo N)$([ -d "$BAK2" ] && echo Y || echo N) bin=$([ -x "$D/u60pro-devui" ] && echo Y || echo N)"
    echo "prev_log=${EARLY_LOG:-（无日志）}"
    echo "now_log=$(tail -n 1 /tmp/u60pro-devui.log 2>/dev/null | cut -c1-150)"
    echo "report=$([ -s /sdcard/Download/U60Pro-诊断报告.txt ] && echo /sdcard/Download/U60Pro-诊断报告.txt || echo '未生成(执行 sh install.sh --diag)')"
    echo "----- diag-end -----"
}

# 一键取证：把根因相关的系统信息全导出（只读，不改任何东西）
write_report() {
    R=/sdcard/Download/U60Pro-诊断报告.txt
    {
        echo "=== U60Pro 屏幕程序诊断报告  $(date '+%F %T') ==="
        echo "安装器=$VER  ARG=$ARG  PWD=$PWD"
        echo "--- id ---"; id 2>&1
        echo "--- 屏幕程序 ---"
        echo "path=$D/u60pro-devui"
        echo "sha=$(sha_of "$D/u60pro-devui")"
        echo "good=$GOOD_SHA (官方 1.4.27 basic)"
        echo "bad =$BAD_SHA (历史黑名单，已证伪：实为 DRM master 竞争)"
        echo "VERSION=$(cat "$D/VERSION" 2>/dev/null)"
        echo "Z=$(ls -lZ "$D/u60pro-devui" 2>&1)"
        echo "--- SELinux ---"
        echo "getenforce=$(getenforce 2>&1)"
        echo "self_ctx=$(cat /proc/self/attr/current 2>&1)"
        echo "--- /dev/dri ---"; ls -l /dev/dri 2>&1; echo "Z:"; ls -lZ /dev/dri 2>&1
        echo "--- 相关进程 ---"; ps -w 2>/dev/null | grep -E 'devui|datad|guard|mihomo' | head -20
        echo "--- 原厂界面服务脚本 ---"; cat /etc/init.d/zte_topsw_devui 2>&1 | head -40
        echo "--- 原厂界面进程 ---"
        for p in $(pidof zte_topsw_devui 2>/dev/null); do
            echo "pid=$p exe=$(readlink /proc/$p/exe 2>/dev/null) ctx=$(cat /proc/$p/attr/current 2>/dev/null)"
            echo "  Z=$(ls -lZ "$(readlink /proc/$p/exe 2>/dev/null)" 2>/dev/null)"
        done
        echo "--- 屏幕程序日志（末 80 行）---"; tail -n 80 /tmp/u60pro-devui.log 2>&1
        echo "--- 看门狗日志（末 40 行）---"; tail -n 40 /tmp/u60pro-guard.log 2>&1
        echo "--- 内核拒绝记录 AVC ---"; dmesg 2>/dev/null | grep -iE 'avc|denied' | tail -30
        echo "--- logcat 拒绝记录 ---"; logcat -d 2>/dev/null | grep -iE 'avc:|denied|u60pro-devui' | tail -30
        echo "--- 可用工具 ---"
        for t in chcon restorecon runcon getenforce setenforce sha256sum tar sqlite3; do
            printf '%s=%s\n' "$t" "$(command -v $t 2>/dev/null || echo none)"
        done
        echo "=== 报告结束 ==="
    } > "$R" 2>&1
    if [ ! -s "$R" ]; then
        # /sdcard 不可写时退到 /tmp，保证"取证"这件事一定做得成
        R=/tmp/U60Pro-诊断报告.txt
        {
            echo "=== U60Pro 屏幕程序诊断报告（/sdcard 不可写，改存 /tmp）$(date '+%F %T') ==="
            echo "安装器=$VER ARG=$ARG"; id 2>&1
            echo "--- 屏幕程序 ---"; echo "sha=$(sha_of "$D/u60pro-devui")"; ls -lZ "$D/u60pro-devui" 2>&1
            echo "--- SELinux ---"; getenforce 2>&1; cat /proc/self/attr/current 2>&1
            echo "--- /dev/dri ---"; ls -l /dev/dri 2>&1
            echo "--- 日志 ---"; tail -n 60 /tmp/u60pro-devui.log 2>&1; tail -n 30 /tmp/u60pro-guard.log 2>&1
        } > "$R" 2>&1
    fi
    say "REPORT-OK  $R  ($(wc -c < "$R" 2>/dev/null) 字节) —— 请把这个文件发给 AI"
}

# 允许启动的屏幕程序：官方 1.4.27 或"已登记为当前修复版"的自编译二进制。
# 历史问题：这里原本只认官方指纹，导致本 UI 装完屏幕程序**永远不启动**
# （本 UI 依赖自编译版才有的 {{THSEG}} 等 token，官方 basic 没有），
# 安装日志里就是 SKIP-START + "屏幕程序仍未运行"，用户看到"装了没效果"。
# 自编译版"必黑屏"的旧结论早已被证伪（真因是 DRM master 竞争），
# 所以救活做法是：把修好的自编译指纹登记进 BINARIES 后允许启动，
# 未登记的（来路不明的）自编译版仍拒绝，保持原有的保护意图。
start_ui() {
    s="$(sha_of "$D/u60pro-devui")"
    if ! is_good "$s" && ! bin_registered "$s"; then
        say "SKIP-START 屏幕程序既非官方、也不在修复登记表中（sha=$(short "$s")），不启动，以免再次黑屏循环"
        return 1
    fi
    if bin_registered "$s" && ! is_good "$s"; then
        say "START 已登记的自编译修复版（sha=$(short "$s")），正常启动"
    fi
    # 【v0.3.8.49 黑屏修复】屏幕已经在跑就直接算成功，不再无谓杀一次再等它起来。
    # 原来这里无条件 killall+sleep 1，与上面切换前的停屏、下面第 11 步的停屏
    # 叠加起来，一次安装会把屏幕强杀三回，表现就是「黑屏闪三次」。
    if [ "$(screen_running)" = "1" ]; then
        say "START-OK 屏幕程序已在运行（无需重启）"
        return 0
    fi
    killall u60pro-devui 2>/dev/null || true
    nf_ui_wait_gone 2
    [ -x "$D/start.sh" ] && ( nohup sh "$D/start.sh" legacy >/dev/null 2>&1 </dev/null & )
    # 【2026-11-17 修复 · 误判"安装失败"】原来固定 sleep 5 后判一次，太短：
    #   真机上 start.sh legacy 要先 stop_vendor_ui（原厂 procd respawn 会拖住）、
    #   起 datad、再 exec 屏幕程序，冷启动常要 8~15 秒；5 秒判死就报
    #   "屏幕程序仍未运行" → 面板显示安装失败、用户以为包坏了。
    #   改成轮询最多 25 秒（1s 一档），一旦真的起来立刻返回，不额外拖慢成功路径。
    _wait_pid=0
    _wait_n=0
    while [ "$_wait_n" -lt 25 ]; do
        sleep 1
        _wait_n=$((_wait_n + 1))
        if [ "$(screen_running)" = "1" ]; then _wait_pid=1; break; fi
    done
    [ "$_wait_pid" = "1" ] && say "START-OK 屏幕程序已启动（等待 ${_wait_n}s）"
    [ "$_wait_pid" = "1" ]
}

# 若是 SELinux 上下文问题：照抄原厂界面程序的标签再试一次（可逆，只动这一个文件）
try_label_fix() {
    command -v chcon >/dev/null 2>&1 || { say "LABEL-FIX skip（设备上没有 chcon）"; return 1; }
    vp=""
    for p in $(pidof zte_topsw_devui 2>/dev/null); do
        e="$(readlink "/proc/$p/exe" 2>/dev/null)"
        [ -n "$e" ] && [ -f "$e" ] && { vp="$e"; break; }
    done
    [ -n "$vp" ] || { say "LABEL-FIX skip（原厂界面没在跑，拿不到参照标签）"; return 1; }
    old="$(ls -Z "$D/u60pro-devui" 2>/dev/null | awk '{print $1}')"
    chcon --reference="$vp" "$D/u60pro-devui" >/dev/null 2>&1
    new="$(ls -Z "$D/u60pro-devui" 2>/dev/null | awk '{print $1}')"
    say "LABEL-FIX 参照 $vp ；标签 $old → $new"
    [ -n "$new" ] && [ "$new" != "$old" ]
}

do_restore() {
    R=""
    [ -d "$BAK" ] && R="$BAK"
    [ -z "$R" ] && [ -d "$BAK2" ] && R="$BAK2"
    [ -n "$R" ] || return 1
    # 备份里的屏幕程序也必须官方版，否则回滚等于把坏程序装回去（上次救援失败的原因）
    rs="$(sha_of "$R/u60pro-devui")"
    if [ -n "$rs" ] && ! is_good "$rs"; then
        say "RESTORE-REFUSED 备份里的屏幕程序非官方版（sha=$(short "$rs")）→ 拒绝回滚；请直接安装本包（会把官方程序装回去）"
        return 1
    fi
    # 先把当前安装里的"用户数据"另存，回滚后贴回：避免故障期间用户在面板里
    # 做的选择（壁纸槽位/自定义壁纸/流量历史）被回滚一起抹掉
    SV=/tmp/u60pro-rescue-save
    rm -rf "$SV"; mkdir -p "$SV"
    [ -f "$D/devui.conf" ] && cp -f "$D/devui.conf" "$SV/devui.conf" 2>/dev/null
    [ -f "$D/usb-traffic.state" ] && cp -f "$D/usb-traffic.state" "$SV/usb-traffic.state" 2>/dev/null
    [ -d "$D/datad/data" ] && cp -a "$D/datad/data" "$SV/datad-data" 2>/dev/null
    [ -d "$D/wallpapers" ] && cp -a "$D/wallpapers" "$SV/wallpapers" 2>/dev/null
    killall u60pro-devui 2>/dev/null || true
    sleep 1
    rm -rf "$D"
    cp -a "$R" "$D" || return 1
    mkdir -p /data/plugins
    [ -f "$SV/devui.conf" ] && cp -f "$SV/devui.conf" "$D/devui.conf" 2>/dev/null
    [ -f "$SV/usb-traffic.state" ] && cp -f "$SV/usb-traffic.state" "$D/usb-traffic.state" 2>/dev/null
    if [ -d "$SV/datad-data" ]; then mkdir -p "$D/datad/data"; cp -a "$SV/datad-data/." "$D/datad/data/" 2>/dev/null || true; fi
    if [ -d "$SV/wallpapers" ]; then
        mkdir -p "$D/wallpapers"
        for w in "$SV"/wallpapers/*.png; do
            [ -f "$w" ] || continue
            bn="$(basename "$w")"
            tc="$SRC/plugin/wallpapers/$bn"
            # 判定"是否该保留用户这张"：
            #   包内有同名且内容一致 → 是包内内置图，回滚版本里已经有了，不必保留
            #   包内无同名（用户自己命名的新图）→ 一定是用户的，保留
            #   包内有同名但内容不同（用户覆盖了内置槽位）→ 是用户的，保留
            keep=1
            if command -v cmp >/dev/null 2>&1 && [ -f "$tc" ] && cmp -s "$w" "$tc"; then keep=0; fi
            if [ "$keep" = "1" ]; then
                cp -f "$w" "$D/wallpapers/$bn"
                echo "KEEP-USER-WALLPAPER $bn"
            fi
        done
    fi
    rm -rf "$SV"
    install_self
    [ -x "$D/start.sh" ] && { ( nohup sh "$D/start.sh" legacy >/dev/null 2>&1 </dev/null & ); }
    echo "RESTORED from $R（版本 $(cat "$D/VERSION" 2>/dev/null || echo --)）"
    return 0
}


# ── 情况一：我自己就是被装进设备的那份（面板「离线重装」调用我）──
if [ "$SELF_INSTALLED" = "1" ]; then
    say "== U60Pro新面孔 设备侧修复器 ($ARG) =="
    case "$ARG" in
        --restore)
            do_restore || die "没有可用备份（$BAK / $BAK2）"
            print_diag; exit 0 ;;
        --status)
            print_diag; exit 0 ;;
        --diag)
            write_report; print_diag; exit 0 ;;
        *)
            if [ "$(screen_running)" = "1" ]; then
                say "屏幕程序正在运行，无需修复"
            else
                say "屏幕程序未运行，尝试启动"
                if start_ui; then
                    say "启动成功"
                elif ! is_good "$(sha_of "$D/u60pro-devui")" && ! bin_registered "$(sha_of "$D/u60pro-devui")"; then
                    say "SKIP-START 设备上装的是非官方且未登记的屏幕程序（sha=$(short "$(sha_of "$D/u60pro-devui")")），本机型起不来，不再重试"
                    say "→ 请重新安装 U60Pro新面孔 v0.6.5 包（内含屏幕程序），一次修好"
                    write_report
                else
                    say "启动失败 → 回滚到上次可用版本"
                    do_restore || say "WARN: 没有可用备份可回滚"
                    sleep 4
                fi
            fi
            ui_enhance
            adbridge_restart
            install_self
            print_diag; exit 0 ;;
    esac
fi

# ── 情况二：包模式（上传安装）──
say "== U60Pro新面孔 $VER install (with_binary=$WITH_BINARY) =="
print_diag

if [ "$ARG" = "--status" ]; then exit 0; fi
if [ "$ARG" = "--diag" ]; then write_report; print_diag; exit 0; fi

if [ "$ARG" = "--restore" ]; then
    do_restore || die "没有可用备份（$BAK / $BAK2）"
    print_diag; exit 0
fi

# ── 1. 自动救援：屏幕程序没在跑，而我们有上次可用备份 ──
RESCUED=0
if [ "$(screen_running)" = "0" ] && [ -f "$D/u60pro-devui" ] && [ -f "$BAK/u60pro-devui" ]; then
    say "RESCUE: 检测到屏幕程序未运行且存在可用备份 → 回滚到上次可用版本"
    if do_restore; then
        RESCUED=1
        say "RESCUE-OK 已回滚（二进制与界面文件一并回到上次可用状态）"
    else
        say "RESCUE-FAIL 没有可用的官方备份（备份已被旧版坏程序占住）→ 继续安装本包来修"
    fi
fi

# 是否"只更新面板与工具、绝不碰屏幕程序与界面"：
#   · 刚回滚过（RESCUED=1）
#   · 或未指定 --with-binary 且设备上已有屏幕程序
# 但下面这种情况必须整体替换：
#   · 设备上的界面资源不是官方那套（与官方程序混搭会露出裸 token）
#
# 注意（2026-10-30）：以前还有一条"设备上是自编译版就必须整体换成官方版"，
# 依据是"自编译版本机型 DRM 权限被拒、永远起不来"。该依据已被证伪
# （真正原因是 zte_topsw_devui 占着 DRM master，见文件头注释），
# 所以这条强制替换已删除 —— 否则会把本机型上正常工作的自编译版
# （如 v0.6.8 双缓冲版）无谓地降级回官方版。
PANEL_ONLY=0
FORCE_FULL=0
DEV_SHA="$(sha_of "$D/u60pro-devui")"
if is_bad "$DEV_SHA"; then
    say "NOTE 设备上现有屏幕程序是历史黑名单里的自编译版（sha=$(short "$DEV_SHA")）；"\
"该黑名单已证伪，保持现状不强制替换"
fi
# 设备上那个「屏幕程序」未必真是屏幕程序：测试/调试流程可能在 $D 留下桩文件或写坏的
# 副本（实测遇到过 29 字节的 NOT-A-REAL-BINARY 桩，且带可执行位）。
# 下面判 PANEL-ONLY 时若只看 [ -x ]，就会把这种文件当「设备已有屏幕程序」：
#   → 既不换二进制，也不整棵换 ui，屏幕永远起不来，而安装日志仍显示成功。
# 这类「装了等于没装」的坑就是 v0.6.9 反馈的根因之一，故按 ELF 魔数 + 最小体积判真伪。
dev_bin_is_real() {
    [ -f "$D/u60pro-devui" ] || return 1
    sz=$(wc -c < "$D/u60pro-devui" 2>/dev/null || echo 0)
    [ "${sz:-0}" -ge 100000 ] || return 1
    [ "$(head -c 4 "$D/u60pro-devui" 2>/dev/null | od -An -tx1 | tr -d ' \n')" = "7f454c46" ] || return 1
    return 0
}
# 某个二进制是否支持「自报版本跟随安装目录 VERSION」。
# 支持的在编译时打进了 NFVERSIONFILE 标记（见 src/delta-1427/misc_1427.c）。
# 用 -a 走二进制安全匹配；BusyBox grep 的 -q 也能配合 -a 用。
bin_has_verfile() {
    [ -f "$1" ] || return 1
    grep -aq 'NFVERSIONFILE' "$1" 2>/dev/null
}
dev_bin_has_verfile() { bin_has_verfile "$D/u60pro-devui"; }
if [ -f "$D/ui/02-wifi.html" ] && ! ui_is_official; then
    FORCE_FULL=1
    say "MIXED-UI 设备上界面资源不是官方那套（与官方屏幕程序不配套）→ 整体换成官方成套"
fi
if [ "$FORCE_FULL" = "0" ]; then
    [ "$RESCUED" = "1" ] && PANEL_ONLY=1
    if [ "$WITH_BINARY" = "0" ] && dev_bin_is_real; then
        if [ "$PANEL_ONLY" = "0" ] && ! bin_registered "$(sha_of "$D/u60pro-devui")"; then
            # 设备上的二进制不是本次带修复的那版 ⇒ 不能 PANEL-ONLY，否则
            # 只推 UI、屏幕程序 bug 依旧（历史"装了没效果"的根因）。
            say "BIN-UPGRADE 设备屏幕程序不在修复登记表中 → 本次替换为包内修复版"
        else
            PANEL_ONLY=1
        fi
    fi
fi
if [ "$PANEL_ONLY" = "0" ] && [ "$WITH_BINARY" = "0" ] && [ -e "$D/u60pro-devui" ] \
   && ! dev_bin_is_real; then
    say "STUB-BINARY 设备上的屏幕程序不是有效 ELF（桩文件/写坏的副本）→ 改走整装，替成包内真二进制"
fi

if [ "$PANEL_ONLY" = "1" ]; then
    say "PANEL-ONLY 保留设备现有屏幕程序与界面（只补工具/壁纸，不换二进制）"
    # ── 【2026-11-05】版本号跟随：只换二进制，不换界面 ──
    # 用户反馈"包升到 v0.3.7，屏幕程序仍显示 v0.3.6"。根因是版本号编译期写死在
    # 二进制里，而增量安装不换二进制 ⇒ 屏显永远停在旧号。
    # 新版二进制改为运行时读 $D/VERSION（安装器每条路径都写它），并带能力标记
    # NFVERSIONFILE。这里做一次「最小手术」：包内二进制带标记、设备上那份没有，
    # 就只把二进制换掉（原地改名写入，不动 ui/style.css，不碰用户自定义）。
    # 之后每次升级只需 $D/VERSION 变化，屏显自动跟随，无需再换二进制。
    #
    # 【v0.3.8.48 修复 · 二进制改动推不下设备】
    # 原条件只认「包内有标记 && 设备上没有标记」。而带标记的版本一旦装过，
    # 设备上那份就永远有标记了 ⇒ 之后再怎么编译新二进制都不会被推上去。
    # 症状：本轮改的是多载波频段汇总 / 锁屏隐藏速率 / 锁屏显示运营商，
    # 三样全在二进制里，装完包真机毫无变化（历史多次「装了没效果」的根因就是这个）。
    # 现在的条件：包内二进制与设备那份 **内容不同**（sha256 不一致）就替换，
    # 这样既能把新修复版推上机，又不碰 ui/style.css 与用户的彩环自定义。
    # 只在设备那份是有效 ELF 时才动，桩文件交给后面的整装路径处理。
    _src_bsha="$(sha_of "$SRC/plugin/u60pro-devui")"
    _dev_bsha="$(sha_of "$D/u60pro-devui")"
    if dev_bin_is_real && [ -n "$_src_bsha" ] && [ "$_src_bsha" != "$_dev_bsha" ]; then
        cp -f "$D/u60pro-devui" "$D/u60pro-devui.bak-bin" 2>/dev/null || true
        # 先拷成临时名再 mv：直接覆盖正在运行的 ELF 会 ETXTBSY（文本忙）。
        # mv/rename 只换目录项，正在跑的老进程仍握着旧 inode，安全。
        if cp -f "$SRC/plugin/u60pro-devui" "$D/.u60pro-devui.new" 2>/dev/null \
           && chmod 755 "$D/.u60pro-devui.new" \
           && mv -f "$D/.u60pro-devui.new" "$D/u60pro-devui"; then
            say "BIN-REFRESH 屏幕程序已换成包内新版（$(short "$_dev_bsha") → $(short "$_src_bsha")，旧件存 u60pro-devui.bak-bin）"
        else
            rm -f "$D/.u60pro-devui.new" 2>/dev/null || true
            say "WARN: 屏幕程序替换失败（$D 不可写？），本轮二进制修复可能未生效"
        fi
    fi
    mkdir -p "$D/wallpapers" "$D/tools"
    for w in "$SRC/plugin"/wallpapers/*.png; do
        [ -f "$w" ] || continue
        bn="$(basename "$w")"
        if [ ! -f "$D/wallpapers/$bn" ]; then cp -f "$w" "$D/wallpapers/$bn"; say "ADD-WALLPAPER $bn"; fi
    done
    # 【2026-11-02 补漏】memclean.sh 此前从未进过下发列表。
    # 它是屏幕「控制中心 · 清理内存」按钮实际执行的脚本（路径硬编码在
    # u60pro-devui 二进制里：/data/plugins/u60pro-devui/tools/memclean.sh），
    # 但 install.sh 只处理 ring-colors.sh / font-color.sh / qc-imei，
    # 于是无论包里改多少次 memclean.sh，设备上跑的都是最初那个旧版本。
    # 这里改成「每次都覆盖更新」，确保清理规则随包生效。
    # 【v0.4.1】hsr-mode.sh 同理必须每次覆盖：高铁模式开关依赖它，
    #   若只在「设备上不存在」时铺放，改过的参数永远上不了机。
    for t in ring-colors.sh font-color.sh memclean.sh hsr-mode.sh; do
        if [ -f "$SRC/plugin/tools/$t" ]; then
            if [ ! -f "$D/tools/$t" ] || [ "$t" = "memclean.sh" ] || [ "$t" = "hsr-mode.sh" ]; then
                cp -f "$SRC/plugin/tools/$t" "$D/tools/$t" && say "ADD-TOOL $t"
            fi
        fi
        [ -f "$D/tools/$t" ] && chmod 755 "$D/tools/$t"
    done
    if [ ! -f "$D/tools/qc-imei" ] && [ -f "$SRC/plugin/tools/qc-imei" ]; then
        cp -f "$SRC/plugin/tools/qc-imei" "$D/tools/qc-imei"
        chmod 755 "$D/tools/qc-imei"
    fi
    # 【2026-11-07】CPU 温控调度后台（v0.3.10）：控制中心「锁屏」格改为「CPU 温控」，
    # 点开进 subpages/cpusched.html，二进制读 /data/plugins/cpu-scheduler/cpu-scheduler.sh。
    # 这里把插件包里的后台脚本铺到设备 /data/plugins/cpu-scheduler/（仅当包里带了）。
    # 脚本每次覆盖更新（同 memclean.sh 的道理：设备上可能留着旧版）。
    if [ -d "$SRC/plugin/tools/cpu-scheduler" ]; then
        mkdir -p /data/plugins/cpu-scheduler 2>/dev/null
        for _csc in cpu-scheduler.sh install.sh uninstall.sh; do
            [ -f "$SRC/plugin/tools/cpu-scheduler/$_csc" ] || continue
            cp -f "$SRC/plugin/tools/cpu-scheduler/$_csc" "/data/plugins/cpu-scheduler/$_csc" 2>/dev/null \
                && say "CPU-SCHED 已部署 $_csc"
        done
        chmod 755 /data/plugins/cpu-scheduler/*.sh 2>/dev/null || true
        # 安装后不自动启动，由用户在 cpusched.html 里点「启动」（或装包后 rc.local 自启）。
        # 这里只在后台脚本首次部署时启动一次，便于开箱即用。
        if [ -x /data/plugins/cpu-scheduler/cpu-scheduler.sh ] && [ ! -f /var/run/u60-cpu-scheduler.pid ]; then
            sh /data/plugins/cpu-scheduler/cpu-scheduler.sh start >/tmp/u60-cpu-scheduler.log 2>&1 &
            say "CPU-SCHED 已启动后台守护进程"
        fi
    fi
    # 【2026-11-07】PANEL-ONLY 不整棵换 ui，cpusched.html 子页必须显式铺到
    # $D/ui/subpages/，否则控制中心「CPU 温控」点开 404（完整安装靠 cp -a 带入）。
    # 与 adblock/mihomo/中继六页同策略：内容不同就覆盖，保证设备那份跟着包走。
    if [ -f "$SRC/plugin/ui/subpages/cpusched.html" ] || [ -f "$SRC/ui/subpages/cpusched.html" ]; then
        mkdir -p "$D/ui/subpages" 2>/dev/null
        _csrc=""
        [ -f "$SRC/plugin/ui/subpages/cpusched.html" ] && _csrc="$SRC/plugin/ui/subpages/cpusched.html"
        [ -z "$_csrc" ] && [ -f "$SRC/ui/subpages/cpusched.html" ] && _csrc="$SRC/ui/subpages/cpusched.html"
        if [ -n "$_csrc" ] && ! cmp -s "$_csrc" "$D/ui/subpages/cpusched.html" 2>/dev/null; then
            cp -f "$_csrc" "$D/ui/subpages/cpusched.html" 2>/dev/null \
                && say "CPUSCHED-PAGE 已铺放控制中心「CPU 温控」子页"
        fi
    fi
    # 【2026-11-04 补漏·纯增量】PANEL-ONLY 也必须刷新面板 js 本体。
    # 否则整装过一次之后再升级，$D/tools 里留着的是上一版面板，
    # 面板「离线重装」会把旧面板再注回后台库（功能倒退）。
    if [ -f "$SRC/plugin/tools/u60pro-newface-panel.js" ] \
       && ! cmp -s "$SRC/plugin/tools/u60pro-newface-panel.js" "$D/tools/u60pro-newface-panel.js" 2>/dev/null; then
        cp -f "$SRC/plugin/tools/u60pro-newface-panel.js" "$D/tools/u60pro-newface-panel.js" \
            && chmod 755 "$D/tools/u60pro-newface-panel.js" \
            && say "ADD-PANEL-JS 已刷新设备自持面板（离线重装将使用本版）"
    fi
    # ── 【v0.3.8.34 真机事故修复】PANEL-ONLY 必须刷新「自启/守护脚本」本体 ──
    # 事故：v0.3.8.33 安装日志是 AUTHGATE=DEVICE-OK + PANEL-ONLY，
    # 该分支不整棵替换 $D，于是设备上跑的还是 7426 字节的旧 install-autostart.sh
    # （其第 39 行 `grep -v "$DEVUI_DIR/start.sh" ... | grep -v u60pro_devui` 逐行删），
    # 把 rc.local 自启段里 `if [ -x .../start.sh ]; then`、`( sh .../start.sh ...; \`
    # 这两行删掉却留下 `echo "rc=$?" >> $_RCLOG ) &` 和配对 `fi`，
    # → `sh -n /etc/rc.local` 报 line 42 `unexpected ")"`，整段自启失效，
    #   用户看到的就是"开机不启动"。包内 11395 字节新版整段剥离逻辑根本没上机。
    # 修法：这些 .sh 一律按内容比对覆盖，且覆盖前先 sh -n 自检，坏的绝不铺上去。
    # 【v0.3.8.45】把 cloudctl.sh 纳入刷新列表。事故：v0.3.8.45 及更早的包内
    # cloudctl.sh 的 boot_off() 用 `sed -i 's|...cloudctl.sh boot|: # cloudctl boot
    # disabled|'` 改写 /etc/rc.local，行内 `#` 会把同一行的 `) &` 一起注释掉，
    # 整份 rc.local 语法出错（unexpected "fi"），屏幕 UI 与广告自启整段不执行，
    # 用户看到的就是「装完卡屏/死机」。而且这里原本没列 cloudctl.sh，导致装包
    # 时设备上已验证正常的脚本会被 1428 行的显式下发覆盖回坏版本。
    for _bs in install-autostart.sh cloudctl.sh guard.sh rc.sh start.sh ota-block.sh \
               bandscan.sh uplink.sh mm-default.sh; do
        [ -f "$SRC/plugin/$_bs" ] || continue
        cmp -s "$SRC/plugin/$_bs" "$D/$_bs" 2>/dev/null && continue
        if ! sh -n "$SRC/plugin/$_bs" 2>/dev/null; then
            say "BASESCRIPT-SKIP $_bs（包内脚本语法异常，未覆盖）"
            continue
        fi
        cp -f "$SRC/plugin/$_bs" "$D/$_bs" 2>/dev/null \
            && chmod 755 "$D/$_bs" 2>/dev/null \
            && say "BASESCRIPT-UPDATE $_bs（已刷新为包内版本）"
    done
    # 【v0.3.9.5 DTAP】双击点亮屏幕小程序：独立二进制，PANEL-ONLY 也要下发，
    # 否则从旧版本一路升上来的设备永远拿不到它，双击亮屏看起来"没做"。
    # 只补二进制本体；rc.local 自启段由 install-autostart.sh 负责。
    if [ -f "$SRC/plugin/dtap" ]; then
        if cmp -s "$SRC/plugin/dtap" "$D/dtap" 2>/dev/null; then
            :
        else
            cp -f "$SRC/plugin/dtap" "$D/dtap" 2>/dev/null \
                && chmod 755 "$D/dtap" 2>/dev/null \
                && say "DTAP-OK 已安装双击点亮屏幕程序"
        fi
        chmod 755 "$D/dtap" 2>/dev/null
    fi
    # PANEL-ONLY 也要落版本号：否则面板/诊断里永远显示上一次整装留下的旧版本
    # （真机实测：装了 v0.6.16，$D/VERSION 还停在 v0.6.11，看起来像"没装进去"）。
    [ -w "$D" ] && echo "$VER" > "$D/VERSION" 2>/dev/null \
        && say "VERSION-OK 已记录安装版本 $VER（PANEL-ONLY 路径）"

    # ── 【v0.3.8.43 NF-FINDD · PANEL-ONLY 也要补齐查找设备脚本】──
    # 事故（2026-11-20）：真机默认走 PANEL-ONLY，而旧包从未带 finddevice.sh。
    # 用户从旧版本一路升级上来，脚本一直是缺的 → 那页永远停在「位置同步后显示」。
    # 这里只补脚本本体 + 自愈脚本，绝不写/覆盖 finddevice.key 与 finddevice.loc：
    # 那是本机绑定码和真实位置，只能由用户在本机产生，也绝不允许进公开包。
    if [ "$D" != "$SRC/plugin" ]; then
        for _fdp in finddevice.sh finddevice-autorender.sh; do
            _fsrc="$SRC/plugin/$_fdp"
            [ -f "$_fsrc" ] || continue
            cmp -s "$_fsrc" "$D/$_fdp" 2>/dev/null && continue
            cp -f "$_fsrc" "$D/$_fdp" 2>/dev/null \
                && chmod 755 "$D/$_fdp" 2>/dev/null \
                && say "FINDD-OK 已补 $_fdp（PANEL-ONLY）"
        done
        # ── 【v0.3.8.43 NF-FINDRPT · PANEL-ONLY 必须补 tools/ 上报三件套】──
        # 事故（2026-11-20）：只补了 $D/finddevice.sh，而 findreport.sh / u60loc /
        # tools/finddevice.sh 三个文件仍然缺失 → 装完设备再没上报过位置，
        # 手机扫码看到的位置停在 9 小时前（服务端 /nf/locate/json 的 ts 不再前进），
        # 实时页里的导航按钮指向的是旧点。PANEL-ONLY 不整棵换目录，必须显式铺。
        mkdir -p "$D/tools" 2>/dev/null
        for _frp in findreport.sh u60loc finddevice.sh; do
            _rsrc="$SRC/plugin/tools/$_frp"
            [ -f "$_rsrc" ] || continue
            cmp -s "$_rsrc" "$D/tools/$_frp" 2>/dev/null && continue
            cp -f "$_rsrc" "$D/tools/$_frp" 2>/dev/null \
                && chmod 755 "$D/tools/$_frp" 2>/dev/null \
                && say "FINDRPT-OK 已补 tools/$_frp（PANEL-ONLY）"
        done
        # 立刻自愈+渲染一次：装完打开那页就能看到位置，不必等开机
        if [ -x "$D/finddevice-autorender.sh" ]; then
            sh "$D/finddevice-autorender.sh" >/dev/null 2>&1 \
                && say "FINDD-OK 查找设备已自愈并渲染（PANEL-ONLY）"
        fi
        # 【v0.3.8.43 NF-QRBIND】PANEL-ONLY 也必须真出二维码：
        # 全新机器/旧版从没生成过 finddevice.key → render 不写 qrbind.url →
        # 屏幕程序没 payload 就整块不画。这里无条件补齐（已有 key 则原样保留）。
        nf_findd_ensure "$D"
        # 立刻把上报守护拉起来（pid 幂等，已有单例就不重复起）
        if [ -x "$D/tools/findreport.sh" ]; then
            # 单例判定必须看脚本真正写的那份 pid 文件：findreport.sh 写的是
            # /tmp/u60-findreport.pid（早期版本曾写过 $D/findreport.pid，已废）。
            # 事故（2026-11-20）：这里原来读 $D/findreport.pid，永远读不到，
            # 于是每次安装/每次自启都再拉一个 loop —— 真机上出现 2 个上报进程。
            _fp=""
            for _pf in /tmp/u60-findreport.pid "$D/findreport.pid"; do
                [ -s "$_pf" ] || continue
                _cand="$(cat "$_pf" 2>/dev/null)"
                case "$_cand" in ''|*[!0-9]*) continue;; esac
                [ -d "/proc/$_cand" ] || continue
                grep -qa 'findreport' "/proc/$_cand/cmdline" 2>/dev/null || continue
                _fp="$_cand"; break
            done
            if [ -n "$_fp" ]; then
                say "FINDRPT-OK 上报守护已在运行（pid=$_fp）"
            else
                ( cd "$D" && nohup sh "$D/tools/findreport.sh" loop \
                    >/dev/null 2>&1 & ) && sleep 1 \
                    && say "FINDRPT-OK 上报守护已启动（PANEL-ONLY）"
            fi
        fi
    fi

else
    # ── 2. 预检 ──
    [ -d "$SRC/plugin" ] || die "包结构异常：找不到 $SRC/plugin"
    [ -f "$SRC/plugin/u60pro-devui" ] || die "package broken: no binary"
    [ -f "$SRC/plugin/tools/qc-imei" ] || die "package broken: missing tools/qc-imei"
    # 屏幕程序指纹校验。官方 1.4.27 basic 是常见路径，但自编译版同样是合法安装源
    # （见文件头注释：所谓"自编译版必黑屏"已被证伪）。因此这里不再要求指纹必须
    # 等于官方值，仅提示；要严格只装官方版时用 U60_STRICT=1。
    PKG_SHA="$(sha_of "$SRC/plugin/u60pro-devui")"
    if is_bad "$PKG_SHA"; then
        say "NOTE 包内是历史黑名单里的自编译版（sha=$(short "$PKG_SHA")）；"\
"该黑名单已证伪（实为 DRM master 竞争），继续安装"
    fi
    if is_good "$PKG_SHA"; then
        say "PKG-BINARY-OK sha=$(short "$PKG_SHA") (官方 1.4.27 basic)"
    elif [ "${U60_STRICT:-0}" = "1" ]; then
        die "包内屏幕程序非官方指纹（sha=$(short "$PKG_SHA")，期望 $(short "$GOOD_SHA")），U60_STRICT=1 已拒绝"
    else
        say "PKG-BINARY-OK sha=$(short "$PKG_SHA") (自编译版，已允许安装)"
    fi

    # ── 3. 双份备份轮转 ──
    mkdir -p /data/plugins
    HAVE_OLD=0
    if [ -d "$D" ]; then
        HAVE_OLD=1
        # 【v0.3.8.49 黑屏修复】备份阶段不再停屏。
        # 备份是 cp -a 读文件，正在运行的 ELF 由进程持有 inode，复制它完全安全，
        # 不会损坏也不会影响正在显示的画面。原来这里 killall+sleep 1 ⇒ 屏幕提前
        # 进入黑屏，而且要黑着等完整份 12MB 目录拷完，是三次黑屏里最长的一段。
        # 改成只挂暂停标记：看门狗在这期间不抢着重启，画面保持旧界面不闪。
        nf_ui_pause
        rm -rf "$BAK2"
        [ -d "$BAK" ] && mv "$BAK" "$BAK2"
        if cp -a "$D" "$BAK"; then say "BACKUP-OK  $BAK"; else rm -rf "$BAK"; die "备份失败（磁盘空间不足？）已中止，原安装未改动"; fi
    fi

    # ── 4. 组装 $D.new ──
    N="$D.new"
    rm -rf "$N"
    cp -a "$SRC/plugin" "$N" || { rm -rf "$N"; die "组装失败（磁盘空间不足？）已中止，原安装未改动"; }
    [ -f "$N/u60pro-devui" ] || { rm -rf "$N"; die "新版本缺少 u60pro-devui"; }
    [ -f "$N/tools/qc-imei" ] || { rm -rf "$N"; die "新版本缺少 tools/qc-imei"; }
    chmod 755 "$N/u60pro-devui" "$N"/*.sh 2>/dev/null || true
    [ -d "$N/tools" ] && chmod 755 "$N/tools/"* 2>/dev/null || true
    # 保留设备上现成的二进制（默认行为）。同样用 dev_bin_is_real 判真伪：
    # 桩文件/写坏的副本一律不保留，否则会把坏文件搬进新安装。
    # 【v0.3.8.40 重要提醒】判断条件是「设备现有二进制在登记表里」。
    #   这带来一个反直觉的坑：如果把「上一版」的指纹也留在 BINARIES 里，
    #   装新版时设备现有件（=上一版）命中登记表 → 这里直接把旧件覆盖到新包，
    #   新编译的修复版永远装不上去（症状：样式/图形改了、真机一点变化没有）。
    #   规则：BINARIES 只登记「当前这一版」要用的指纹，发新版时把上一版删掉。
    if [ "$WITH_BINARY" = "0" ] && dev_bin_is_real && bin_registered "$(sha_of "$D/u60pro-devui")" \
       && { ! bin_has_verfile "$SRC/plugin/u60pro-devui" || bin_has_verfile "$D/u60pro-devui"; }; then
        cp -f "$D/u60pro-devui" "$N/u60pro-devui"
        chmod 755 "$N/u60pro-devui"
        say "KEEP-BINARY 已用设备现有二进制覆盖包内二进制（该指纹已登记为当前修复版）"
    fi
    if [ "$HAVE_OLD" = "1" ]; then
        [ -f "$BAK/devui.conf" ] && cp -f "$BAK/devui.conf" "$N/devui.conf"
        [ -f "$BAK/usb-traffic.state" ] && cp -f "$BAK/usb-traffic.state" "$N/usb-traffic.state"
        [ -d "$BAK/datad/data" ] && { mkdir -p "$N/datad/data"; cp -a "$BAK/datad/data/." "$N/datad/data/" 2>/dev/null || true; }
        if [ -d "$BAK/wallpapers" ] && [ -d "$N/wallpapers" ]; then
            # (1) 用户覆盖了内置槽位（同名但内容不同）→ 保留用户的
            if command -v cmp >/dev/null 2>&1; then
                for w in "$N"/wallpapers/*.png; do
                    [ -f "$w" ] || continue
                    bn="$(basename "$w")"; b="$BAK/wallpapers/$bn"
                    [ -f "$b" ] && ! cmp -s "$w" "$b" && { cp -f "$b" "$w"; say "KEEP-WALLPAPER $bn（用户自定义已保留）"; }
                done
            fi
            # (2) 用户自己命名的新图（包内没有同名）→ 一律搬过来，别丢
            #     这是 v0.6.2 事故踩过的坑：只有走回滚路径才会保用户壁纸，
            #     走正常安装路径时"整目录替换"会把用户自己加的图一起抹掉
            for b in "$BAK"/wallpapers/*.png; do
                [ -f "$b" ] || continue
                bn="$(basename "$b")"
                [ -f "$N/wallpapers/$bn" ] || { cp -f "$b" "$N/wallpapers/$bn"; say "KEEP-USER-WALLPAPER $bn"; }
            done
        fi
    fi

    # ── 5. 原子切换（不停屏）──
    # 【v0.3.8.49 黑屏修复·第二轮】原来这里必须先 killall 再 rm -rf $D：
    #   · 停屏 → 屏幕黑一次；
    #   · rm -rf 一个 12MB 目录要几百毫秒到数秒，这段时间屏幕必须黑着等；
    #   · 这构成用户看到的「第一次黑屏」。
    # 现在改成两次 rename（同一文件系统内，纯目录项替换，微秒级）：
    #   mv $D $D.old  →  mv $N $D
    #   屏幕进程一直持有旧目录的 inode，画面完全不中断；新目录就位后，
    #   等第 11 步重启屏幕时才真正换一次（那才是唯一一次黑屏）。
    # 旧目录不在这里删，留到最后统一清理（此时旧进程已退出，删它安全）。
    nf_ui_pause
    rm -rf "$D.old" 2>/dev/null || true
    if mv "$D" "$D.old" 2>/dev/null; then
        mv "$N" "$D" || die "切换失败（备份仍在 $BAK，可 --restore 回滚）"
        say "SWITCH-INPLACE 已用 rename 完成目录切换（旧目录暂存 $D.old，稍后清理）"
    else
        # 极少数情况 rename 失败（跨设备/权限/同名占位）→ 退回停屏替换
        say "SWITCH-FALLBACK rename 不可用，退回停屏替换"
        killall u60pro-devui 2>/dev/null || true
        nf_ui_wait_gone 2
        rm -rf "$D" || die "无法删除旧目录 $D"
        mv "$N" "$D" || die "切换失败（备份仍在 $BAK，可 --restore 回滚）"
    fi
    echo "$VER" > "$D/VERSION"

    # ── 【v0.3.8.43 NF-FINDD · 查找设备位置同步离线】──
    # 真机事故（2026-11-20）：装完 v0.3.8.43 后「查找设备」页变成纯占位
    # （位置同步后显示 / 坐标与基站全 — / 绑定码空），日志里再无 rendered 记录。
    # 根因：本安装器用 `cp -a "$SRC/plugin" "$N"` 整棵组装新目录再原子切换，
    # 而 finddevice.sh 一直没被打进包 —— 每装一次就把脚本连同 finddevice.key
    # （绑定码）与 finddevice.loc（已定位结果）一起抹掉，那页只剩占位模板。
    # 修法（必须在第 5 步原子切换之后执行，否则又会被切换抹掉）：
    #   (1) 把包内 finddevice.sh / finddevice-autorender.sh 铺回新目录；
    #   (2) 从安装前的备份 $BAK/BAK2 里把用户的 finddevice.key / finddevice.loc
    #       搬回来 —— 这是用户绑定码和真实位置，绝不能覆盖、更绝不能进包；
    #   (3) 立刻渲染一次，装完打开那页就能看到位置，不用等开机。
    for _c in "$SRC/plugin/finddevice.sh" "$SRC/finddevice.sh"; do
        [ -f "$_c" ] || continue
        cp -f "$_c" "$D/finddevice.sh" 2>/dev/null \
            && chmod 755 "$D/finddevice.sh" 2>/dev/null \
            && say "FINDD-OK finddevice.sh 已铺放（查找设备位置同步可用）"
        break
    done
    [ -f "$D/finddevice.sh" ] || say "FINDD-WARN 包内缺 finddevice.sh，查找设备将无法位置同步"
    for _c in "$SRC/plugin/finddevice-autorender.sh" "$SRC/finddevice-autorender.sh"; do
        [ -f "$_c" ] || continue
        cp -f "$_c" "$D/finddevice-autorender.sh" 2>/dev/null \
            && chmod 755 "$D/finddevice-autorender.sh" 2>/dev/null \
            && say "FINDD-OK 自愈脚本已铺放"
        break
    done
    # 用户隐私运行时文件：只从旧目录搬，缺了就让自愈脚本去历史备份里找
    for _f in finddevice.key finddevice.loc; do
        [ -f "$D/$_f" ] && continue
        for _b in "$BAK/BAK2"; do
            [ -f "$_b/$_f" ] || continue
            cp -f "$_b/$_f" "$D/$_f" 2>/dev/null \
                && chmod 600 "$D/$_f" 2>/dev/null \
                && say "FINDD-OK 已保留用户 $_f（未进包，仅本机）"
            break
        done
    done
    if [ -x "$D/finddevice-autorender.sh" ]; then
        sh "$D/finddevice-autorender.sh" >/dev/null 2>&1 \
            && say "FINDD-OK 查找设备已自愈并渲染"
    elif [ -f "$D/finddevice.sh" ]; then
        sh "$D/finddevice.sh" render >/dev/null 2>&1 \
            && say "FINDD-OK 已重新渲染查找设备页"
    fi
    # 【v0.3.8.43 NF-QRBIND】完整安装同样保证二维码 payload 就绪：
    # 全新机器 finddevice.key 不存在 → render 不写 qrbind.url → #qrbind 整块不画。
    nf_findd_ensure "$D"

    # 【2026-11-07】CPU 温控调度后台（v0.3.10）：完整安装后把 plugin/tools/cpu-scheduler
    # 铺到固定路径 /data/plugins/cpu-scheduler/（二进制读的是这个固定路径）。
    if [ -d "$D/tools/cpu-scheduler" ]; then
        mkdir -p /data/plugins/cpu-scheduler 2>/dev/null
        for _csc in cpu-scheduler.sh install.sh uninstall.sh; do
            [ -f "$D/tools/cpu-scheduler/$_csc" ] || continue
            cp -f "$D/tools/cpu-scheduler/$_csc" "/data/plugins/cpu-scheduler/$_csc" 2>/dev/null \
                && say "CPU-SCHED 已部署 $_csc"
        done
        chmod 755 /data/plugins/cpu-scheduler/*.sh 2>/dev/null || true
        if [ -x /data/plugins/cpu-scheduler/cpu-scheduler.sh ] && [ ! -f /var/run/u60-cpu-scheduler.pid ]; then
            sh /data/plugins/cpu-scheduler/cpu-scheduler.sh start >/tmp/u60-cpu-scheduler.log 2>&1 &
            say "CPU-SCHED 已启动后台守护进程"
        fi
    fi
    FIN_SHA="$(sha_of "$D/u60pro-devui")"
    # 自编译修复版走 BINARIES 登记表，不算"异常"；只有既非官方、也未登记才告警
    if ! is_good "$FIN_SHA" && ! bin_registered "$FIN_SHA"; then
        say "WARN: 落地后指纹异常（sha=$(short "$FIN_SHA")，既非官方也未登记）"
    fi
    say "SCREEN-OK  $D/u60pro-devui  sha=$(short "$FIN_SHA")"
    # 备份里若是非官方版（前几次事故留下的黑屏程序），留着只会把黑屏再装回去 → 丢弃
    for b in "$BAK" "$BAK2"; do
        bs="$(sha_of "$b/u60pro-devui")"
        # 【2026-11-20】判定要连「已登记的自编译修复版」一起放行：只认官方的话，
        # 会把刚登记过的本机修复版备份当垃圾删掉 —— 那份备份里还带着用户的
        # finddevice.key / finddevice.loc，删了就再也回滚不了、也补不回位置。
        if [ -n "$bs" ] && ! is_good "$bs" && ! bin_registered "$bs"; then
            rm -rf "$b"
            say "CLEANUP 丢弃无用备份 $b（内含非官方屏幕程序 sha=$(short "$bs")）"
        fi
    done
    # 清理后若一个可用备份都不剩，就用刚装好的这套建一份新备份，
    # 免得下次再出问题时设备上没有任何能回滚的东西
    if is_good "$(sha_of "$D/u60pro-devui")" && ! is_good "$(sha_of "$BAK/u60pro-devui")" && ! is_good "$(sha_of "$BAK2/u60pro-devui")"; then
        if cp -a "$D" "$BAK" 2>/dev/null; then
            say "BACKUP-FRESH 已用当前官方版建立新备份 $BAK"
        fi
    fi
fi

# ── 5b. 界面增量补丁（v0.6.4 / v0.6.5）──
# 两种模式都要跑：真机默认走 PANEL-ONLY（不换 ui），而 WiFi 页入口与锁屏排版
# 加固都必须落到设备上。全部幂等，重复执行只会打一行 skip 或不打。
ui_enhance
# ── 5c. 屏幕端广告拦截桥：就位并（重）启动 ──
adbridge_restart

# ── 6. 把安装器装进设备（面板「离线重装 / 更新」依赖它）──
if install_self; then
    say "TOOLS-OK  已安装 $D/devinstall.sh（面板可一键修复/回滚）"
fi

# ── 7. 测速离线包（已装则跳过）──
PKG_ST="$SRC/tools/better-speedtest.tar.gz"
[ -f "$PKG_ST" ] || PKG_ST="$SRC/plugin/tools/better-speedtest.tar.gz"
if [ -f "$PKG_ST" ] && [ ! -x /data/plugins/better-speedtest/better-speedtest ]; then
    TN=/data/plugins/better-speedtest.new; rm -rf "$TN"; mkdir -p "$TN"
    if tar -xzf "$PKG_ST" -C "$TN" && chmod 755 "$TN/better-speedtest"; then
        rm -rf /data/plugins/better-speedtest && mv "$TN" /data/plugins/better-speedtest
        echo "SPEEDTEST-OK"
    fi
    rm -rf "$TN"
fi

# 【v0.3.8.34】不再丢弃自启脚本输出：rc.local 改写是否成功必须能从日志看到，
# 否则"装完了但开机不启动"只能靠事后猜。日志落 /tmp/nfinst/autostart.log。
_AUTOLOG=/tmp/nfinst/autostart.log
[ -d /tmp/nfinst ] || _AUTOLOG=/tmp/autostart.log
sh "$D/install-autostart.sh" >"$_AUTOLOG" 2>&1 || true
if [ -f /etc/rc.local ] && sh -n /etc/rc.local 2>/dev/null; then
    say "RCLOCAL-OK /etc/rc.local 语法通过（自启段已重建，详见 $_AUTOLOG）"
else
    say "RCLOCAL-WARN /etc/rc.local 语法仍异常，详见 $_AUTOLOG（请反馈该文件）"
fi

# ── 8. Wi-Fi 中继引擎 ──
RP_SRC="$SRC/tools/u60-repeater"
[ -d "$RP_SRC" ] || RP_SRC="$SRC/plugin/tools/u60-repeater"
RP=/data/plugins/u60-wifi-repeater
if [ -d "$RP_SRC" ]; then
    mkdir -p "$RP"
    for f in backend.sh dhcp-hook.sh boot.sh boot.init install-boot.sh mkrequest.sh scanjson.sh use-profile.sh; do
        [ -f "$RP_SRC/$f" ] && cp -f "$RP_SRC/$f" "$RP/$f"
    done
    [ -f "$RP_SRC/u60-repeater-net" ] && cp -f "$RP_SRC/u60-repeater-net" "$RP/u60-repeater-net"
    chmod 700 "$RP"/*.sh "$RP/u60-repeater-net" 2>/dev/null || true
    echo "0.3.2" > "$RP/version"
    # ── 中继引擎守卫（v0.6.15 新增）───────────────────────────────────────
    # 事故（2026-10-31 真机）：仓库脱敏脚本把 backend.sh 里功能代码的本机 LAN
    # 网段一起改成了 `192.168.x.x`。非法 IP 让中继「开关能打开、就是不工作」：
    #   · check() 里 grep '192.168.x.x/24' 匹不上真 br-lan → 直接 preflight_failed
    #   · ip route add 192.168.x.x/24 → any valid prefix is expected
    #   · iptables -s/-d 192.168.x.x  → host/network not found
    # 这里做三道体检：残留 x.x、LAN 探测段存在、awk 网段判定用网络号。
    rp_guard() {
        f="$RP/backend.sh"
        [ -f "$f" ] || return 0
        bad=0
        # 1) 代码行（非注释）里不允许出现丧失语义的占位 IP
        grep '192\.168\.x\.x' "$f" 2>/dev/null | grep -v '^[[:space:]]*#' >/dev/null 2>&1 && bad=1
        # 2) 必须有动态 LAN 探测，硬编码会再次踩到脱敏的坑
        grep -q 'uci -q get network.lan.ipaddr' "$f" 2>/dev/null || bad=2
        # 3) 网段重叠判定必须用网络号 LAN_NET（用主机地址会把相邻段误判成冲突）
        grep -q 'ENVIRON\["LAN_NET"\]' "$f" 2>/dev/null || bad=3
        [ "$bad" = 0 ] && return 0
        case "$bad" in
            1) why='代码含 192.168.x.x 占位 IP' ;;
            2) why='缺少 UCI 动态 LAN 探测' ;;
            3) why='网段判定未用网络号 LAN_NET' ;;
            *) why='未知' ;;
        esac
        # 从载荷/备份里找一份健康的 backend.sh 补回
        for c in "$RP_SRC/backend.sh" "$SRC/tools/u60-repeater/backend.sh" \
                 "$SRC/plugin/tools/u60-repeater/backend.sh" \
                 "/data/plugins/u60pro-devui.bak/u60pro-devui/tools/u60-repeater/backend.sh"; do
            [ -f "$c" ] || continue
            grep '192\.168\.x\.x' "$c" 2>/dev/null | grep -v '^[[:space:]]*#' >/dev/null 2>&1 && continue
            grep -q 'uci -q get network.lan.ipaddr' "$c" 2>/dev/null || continue
            cp -f "$f" "$RP/.backend.sh.broken" 2>/dev/null
            cp -f "$c" "$f" 2>/dev/null && chmod 700 "$f" 2>/dev/null
            say "REPEATER-GUARD 中继引擎已还原（$why ← $c，坏件存 .backend.sh.broken）"
            bad=0
            break
        done
        [ "$bad" = 0 ] || say "REPEATER-GUARD 警告：中继引擎体检未通过（$why），但未找到可用副本"
        return 0
    }
    rp_guard
    sh "$RP/install-boot.sh" >/dev/null 2>&1 && echo "REPEATER-OK"
fi

# ── 9. 2333 面板：替换或追加（绝不删除其它插件块）──
PANEL_SRC="$SRC/tools/u60pro-newface-panel.js"
[ -f "$PANEL_SRC" ] || PANEL_SRC="$SRC/plugin/tools/u60pro-newface-panel.js"
PANEL_NAME="U60Pro新面孔"

# ── 后台版本自适应：高级后台有多套并存，数据库路径随之不同 ──
#   经典后台 2333 : /data/ufi-tools/data/ufi-tools.db   （web_dir 由 /data/ufi-tools/config.json 指定）
#   高级后台 1.0.19: <data_dir>/data/ufi-tools.db       （/data/u60-1688/config.json，http_addr 0.0.0.0:1688）
# 两套后台可以同时存在于同一台机器上（用户装上 1.0.19 后若未卸旧版，两套并存）。
# 因此不再"二选一"，而是【收集全部候选库】并逐个注入，保证面板落到哪套后台都能生效。
# 路径一律从各套自己的 config.json 里读 data_dir，不写死。
nf_scan_dbs() {
    for cfg in /data/ufi-tools/config.json /data/u60-1688/config.json /data/ufi-tools/config.json.bak; do
        [ -f "$cfg" ] || continue
        dd=$(sed -n 's/.*"data_dir"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' "$cfg" 2>/dev/null | head -1)
        [ -n "$dd" ] || continue
        [ -f "$dd/data/ufi-tools.db" ] && echo "$dd/data/ufi-tools.db"
    done
    # 兜底：已知固定路径（去重由调用方负责）
    for d in /data/u60-1688/data/ufi-tools.db /data/ufi-tools/data/ufi-tools.db; do
        [ -f "$d" ] && echo "$d"
    done
}
DBS=$(nf_scan_dbs 2>/dev/null | awk '!seen[$0]++')
[ -n "$DBS" ] || DBS=/data/ufi-tools/data/ufi-tools.db
DB=$(echo "$DBS" | head -1)   # 兼容后续旧逻辑引用
PLATFORM=""
for d in $DBS; do
    case "$d" in
        *u60-1688*) PLATFORM="$PLATFORM 高级后台1.0.19(1688)" ;;
        *)          PLATFORM="$PLATFORM 经典后台(2333)" ;;
    esac
done
say "PANEL-TARGET$PLATFORM  dbs=[$(echo $DBS | tr '\n' ' ')]"
say "PANEL-TARGET $PLATFORM  db=$DB"
W=/tmp/u60pro-panel-stage
if [ -f "$PANEL_SRC" ] && command -v sqlite3 >/dev/null 2>&1; then
  for DB in $DBS; do
    say "PANEL-DB  注入目标 $DB"
    rm -rf "$W"; mkdir -p "$W" /data/backup
    # 高级后台 1.0.19 是全新空库，kv 里可能根本没有 custom_head 行。
    # 这时 writefile 不会产生文件，后续 CURSIZE 判空会误判成"写库异常"。
    # 因此先确保该行存在（空串也算存在），再导出。
    HASK=$(sqlite3 "$DB" "select count(*) from kv where key='custom_head';" 2>/dev/null)
    case "$HASK" in ''|*[!0-9]*) HASK=0 ;; esac
    [ "$HASK" = "0" ] && sqlite3 "$DB" "insert into kv(key,value) values('custom_head','');" >/dev/null 2>&1
    sqlite3 "$DB" "select writefile('$W/head.cur', value) from kv where key='custom_head';" >/dev/null 2>&1
    [ -f "$W/head.cur" ] || : > "$W/head.cur"
    CURSIZE=$(wc -c < "$W/head.cur" 2>/dev/null || echo 0)
    if [ "$CURSIZE" -gt 100 ]; then
        cp -f "$W/head.cur" "$W/head.bak"
        cp -f "$W/head.cur" "/data/backup/custom_head_before_${VER}.txt" 2>/dev/null || true
        say "PANEL-BACKUP  custom_head $CURSIZE 字节已备份"
    fi
    MODE=""
    if [ "$CURSIZE" -gt 100 ] && grep -q "KANO_PLUGIN_START] $PANEL_NAME" "$W/head.cur" 2>/dev/null; then
        awk -v name="$PANEL_NAME" -v src="$PANEL_SRC" '
            BEGIN { start="KANO_PLUGIN_START] " name; end="KANO_PLUGIN_END] " name }
            index($0,start) { inblk=1; while ((getline line < src) > 0) print line; close(src); next }
            inblk && index($0,end) { inblk=0; next }
            !inblk { print }
        ' "$W/head.cur" > "$W/head.new"
        MODE=REPLACE
    elif [ "$CURSIZE" -gt 100 ]; then
        { cat "$W/head.cur"; echo; cat "$PANEL_SRC"; } > "$W/head.new"
        MODE=APPEND
    else
        cp "$PANEL_SRC" "$W/head.new"; MODE=SEED
    fi
    NEWSIZE=$(wc -c < "$W/head.new" 2>/dev/null || echo 0)
    if [ "$NEWSIZE" -gt 100 ] && grep -q "KANO_PLUGIN_START] $PANEL_NAME" "$W/head.new" 2>/dev/null; then
        sqlite3 "$DB" "update kv set value=readfile('$W/head.new') where key='custom_head';" >/dev/null 2>&1
        CHK=$(sqlite3 "$DB" "select length(value) from kv where key='custom_head';" 2>/dev/null || echo 0)
        case "$CHK" in ''|*[!0-9]*) CHK=0 ;; esac
        if [ "$CHK" -gt 100 ]; then
            say "PANEL-OK  $PANEL_NAME ($VER) mode=$MODE size=$CHK"
        else
            say "WARN: 写库后长度异常($CHK)，回滚"
            [ -f "$W/head.bak" ] && sqlite3 "$DB" "update kv set value=readfile('$W/head.bak') where key='custom_head';" >/dev/null 2>&1
        fi
    else
        say "WARN: 面板内容自检未通过，已放弃写入（custom_head 未改动）"
    fi
    rm -rf "$W"
  done
else
    [ -f "$PANEL_SRC" ] || echo "WARN: panel source missing"
    [ -n "$DBS" ] || echo "WARN: 未找到任何 ufi-tools.db"
fi

# ── 10a. 一键在线安装插件（nf-install.js）：每次安装都以包内版本为准 ──
# 历史（2026-11-17 真机定位后修订）：
#   ① 该插件早期被装成 custom_head 里的「新面孔UI一键在线安装」块；
#   ② 旧逻辑的判定是「块里出现 --allow-bound 就保留不动」，本意是保护修复版，
#      结果反而让设备上的旧插件永久钉死在 custom_head 里 —— 用户在后台反复
#      重装/换包，插件始终是那一份旧的，只能手工替换，就是「每次老是换」的根源；
#   ③ 同时安装包内虽然有 plugin/tools/plugins/nf-install.js，但 install.sh 从来没把它
#      铺到设备上，包带的新插件实际上永远下发不到设备。
# 现在的策略（永久下发）：
#   包内有 tools/plugins/nf-install.js 就以它为唯一权威版本，
#   把 custom_head 里同名块整段替换成包内内容（缺失则追加），并同步铺一份到
#   $D/tools/plugins/nf-install.js 作为独立文件形态的备份入口。
#   这样做的好处：升级包 = 升级插件，不需要任何手工操作；插件版本随包版本走。
NFPLUG="$SRC/tools/plugins/nf-install.js"
[ -f "$NFPLUG" ] || NFPLUG="$SRC/plugin/tools/plugins/nf-install.js"
if [ -f "$NFPLUG" ] && command -v sqlite3 >/dev/null 2>&1; then
  NFPLUG_V=$(sed -n 's/.*@plugin-ver:\([0-9A-Za-z._-]*\).*/\1/p' "$NFPLUG" 2>/dev/null | head -1)
  say "NFPLUG-INSTALL 包内插件版本 ${NFPLUG_V:-unknown}（$(wc -c < "$NFPLUG") 字节）"
  for DB in $DBS; do
    W4=/tmp/u60pro-nfplug; rm -rf "$W4"; mkdir -p "$W4"
    sqlite3 "$DB" "select writefile('$W4/cur.txt', value) from kv where key='custom_head';" >/dev/null 2>&1
    if [ -s "$W4/cur.txt" ]; then
        cp -f "$W4/cur.txt" "$W4/head.bak" 2>/dev/null
        PN4="新面孔UI一键在线安装"
        if grep -q "KANO_PLUGIN_START] $PN4" "$W4/cur.txt" 2>/dev/null; then
            # REPLACE：整块换成包内版本，其它插件块一字不动
            awk -v name="$PN4" -v src="$NFPLUG" '
                BEGIN { start="KANO_PLUGIN_START] " name; end="KANO_PLUGIN_END] " name }
                index($0,start) { inblk=1; while ((getline line < src) > 0) print line; close(src); next }
                inblk && index($0,end) { inblk=0; next }
                !inblk { print }
            ' "$W4/cur.txt" > "$W4/new.txt"
            MODE4=REPLACE
        else
            { cat "$W4/cur.txt"; echo; cat "$NFPLUG"; } > "$W4/new.txt"
            MODE4=APPEND
        fi
        OLD4=$(wc -c < "$W4/cur.txt" 2>/dev/null || echo 0)
        NEW4=$(wc -c < "$W4/new.txt" 2>/dev/null || echo 0)
        # 自检：必须恰好一份起止标记，且总长不小于一半（防误删整块 custom_head）
        # 注意 busybox 的 grep -c 无匹配时输出 0 但退出码为 1，
        # 所以不能写 `|| echo 0`（会拼出两行 "0\n0"），这里单独判空。
        SC4=$(grep -c "KANO_PLUGIN_START] $PN4" "$W4/new.txt" 2>/dev/null); [ -n "$SC4" ] || SC4=0
        EC4=$(grep -c "KANO_PLUGIN_END] $PN4" "$W4/new.txt" 2>/dev/null); [ -n "$EC4" ] || EC4=0
        if [ "$SC4" = "1" ] && [ "$EC4" = "1" ] && [ "$NEW4" -gt $((OLD4 / 2)) ]; then
            sqlite3 "$DB" "update kv set value=readfile('$W4/new.txt') where key='custom_head';" >/dev/null 2>&1
            say "NFPLUG-OK  $PN4 ($MODE4, $OLD4 -> $NEW4)"
        else
            say "WARN: 一键安装插件写入自检未通过（start=$SC4 end=$EC4 old=$OLD4 new=$NEW4），已放弃写入"
        fi
    fi
    rm -rf "$W4"
  done
  # 同步一份独立文件形态（部分后台版本会从 tools/plugins 直接加载）
  if [ -d "$D/tools/plugins" ] || mkdir -p "$D/tools/plugins" 2>/dev/null; then
      if ! cmp -s "$NFPLUG" "$D/tools/plugins/nf-install.js" 2>/dev/null; then
          cp -f "$NFPLUG" "$D/tools/plugins/nf-install.js" 2>/dev/null \
            && chmod 644 "$D/tools/plugins/nf-install.js" 2>/dev/null \
            && say "NFPLUG-FILE 已更新 $D/tools/plugins/nf-install.js"
      else
          chmod 644 "$D/tools/plugins/nf-install.js" 2>/dev/null
          say "NFPLUG-FILE 已是最新（跳过）"
      fi
  fi
else
  [ -f "$NFPLUG" ] || say "NFPLUG-SKIP 包内没有 tools/plugins/nf-install.js"
fi

# ── 10. 广告拦截插件：已存在则整块替换，缺失则追加 ──
# 旧逻辑只在「缺失时追加」，导致设备上已有的旧版 adblock.js 永远不会被包内新版覆盖
# （和 logstat.sh 当年一样：本机改了能生效，一装包又被打回旧版）。这里改成 REPLACE：
# 用起止标记定位本插件块，整块换成包内版本，其它插件块原样保留。
#
# 【v0.3.9.4+】抽成函数，供广告拦截与 Mihomo 两个插件共用（逻辑一字不改，只是参数化）。
# 这样以后再加插件只要调一次，不用复制粘贴一大段 awk。
#   参数1 = 插件源文件（首行必须是 <!-- [KANO_PLUGIN_START] 名字 -->）
#   参数2 = 日志前缀（ADPLUG / MHPLUG）
nf_plugin_inject() {
    _psrc="$1"; _ptag="$2"
    [ -f "$_psrc" ] || return 0
    command -v sqlite3 >/dev/null 2>&1 || return 0
    for DB in $DBS; do
        PN=$(head -n1 "$_psrc" | sed -n 's/.*KANO_PLUGIN_START] \(.*\) -->.*/\1/p')
        [ -n "$PN" ] || continue
        W2=/tmp/u60pro-plg-stage; rm -rf "$W2"; mkdir -p "$W2"
        sqlite3 "$DB" "select writefile('$W2/head.cur', value) from kv where key='custom_head';" >/dev/null 2>&1
        [ -s "$W2/head.cur" ] || { rm -rf "$W2"; continue; }
        cp -f "$W2/head.cur" "$W2/head.bak" 2>/dev/null
        if grep -q "KANO_PLUGIN_START] $PN" "$W2/head.cur" 2>/dev/null; then
            awk -v name="$PN" -v src="$_psrc" '
                BEGIN { start="KANO_PLUGIN_START] " name; end="KANO_PLUGIN_END] " name }
                index($0,start) { inblk=1; while ((getline line < src) > 0) print line; close(src); next }
                inblk && index($0,end) { inblk=0; next }
                !inblk { print }
            ' "$W2/head.cur" > "$W2/head.new"
            MODE=REPLACE
        else
            { cat "$W2/head.cur"; echo; cat "$_psrc"; } > "$W2/head.new"
            MODE=APPEND
        fi
        # 自检：新内容必须仍带本插件的起止标记，且长度不能比原来短太多
        OLD=$(wc -c < "$W2/head.cur" 2>/dev/null || echo 0)
        NEW=$(wc -c < "$W2/head.new" 2>/dev/null || echo 0)
        if grep -q "KANO_PLUGIN_START] $PN" "$W2/head.new" 2>/dev/null && grep -q "KANO_PLUGIN_END] $PN" "$W2/head.new" 2>/dev/null && [ "$NEW" -gt $((OLD / 2)) ]; then
            sqlite3 "$DB" "update kv set value=readfile('$W2/head.new') where key='custom_head';" >/dev/null 2>&1
            say "$_ptag-OK  $PN ($MODE, $OLD -> $NEW)  [$DB]"
        else
            say "WARN: $PN 插件替换自检未通过（old=$OLD new=$NEW），已放弃写入 [$DB]"
        fi
        rm -rf "$W2"
    done
    return 0
}

ADS="$SRC/tools/plugins/adblock.js"
[ -f "$ADS" ] || ADS="$SRC/plugin/tools/plugins/adblock.js"
nf_plugin_inject "$ADS" ADPLUG

# ── 10a. Mihomo 面板插件：随安装包一起装进后台 ──
# 【需求】用户要求「安装屏幕界面就把这个插件一并装上，跟广告拦截一样」。
# 这个插件原本是手动贴进 custom_head 的第三方脚本（Mihomo 免流版），
# 现在纳入安装包，装屏即装插件，不用再单独操作一次。
#
# 【v0.3.9.5 变更】块名已从「U60pro-猫猫免流版.js」改为「Mihomo」。
# 原因：用户要求插件列表显示「Mihomo」而不是「猫猫免流版」，并去掉版本号。
# 做法：
#   ① mihomo.js 首尾两行块名标记改为 Mihomo，第2行 KANO_META 只留 sid=Mihomo（无 v=）；
#   ② 因为块名变了，nf_plugin_inject 找不到旧块会追加新的 →
#      所以前面加了 CATCLEAN 段，注入前先把旧块名那一整段删掉，避免出现两张卡片。
# 注意：文件内 const P='Mihomo免流版' 这个变量名不能改（其它插件靠 #Mihomo免流版_BOX 定位），
#      但卡片标题由面板 JS 单独改成「Mihomo」显示，不影响界面。
MHS="$SRC/tools/plugins/mihomo.js"
[ -f "$MHS" ] || MHS="$SRC/plugin/tools/plugins/mihomo.js"
# 【v0.3.9.5 · 插件改名配套】旧块名清理
# 插件原块名是「U60pro-猫猫免流版.js」，现改名为「Mihomo」。
# nf_plugin_inject 按「块名」定位替换：块名变了 → 找不到旧块 → 会追加一份新的，
# 设备上就会出现两张 Mihomo 卡片（旧卡片标题仍是「猫猫免流版」）。
# 因此注入前先把旧块整段删掉。只删这一个块，其它插件块一字不动。
if command -v sqlite3 >/dev/null 2>&1; then
  for DB in $DBS; do
    WCM=/tmp/u60pro-catclean; rm -rf "$WCM"; mkdir -p "$WCM"
    sqlite3 "$DB" "select writefile('$WCM/cur.txt', value) from kv where key='custom_head';" >/dev/null 2>&1
    [ -s "$WCM/cur.txt" ] || { rm -rf "$WCM"; continue; }
    if grep -q 'KANO_PLUGIN_START] U60pro-猫猫免流版.js' "$WCM/cur.txt" 2>/dev/null; then
        cp -f "$WCM/cur.txt" "/data/backup/custom_head_before_catclean_${VER}.txt" 2>/dev/null || true
        awk '
            BEGIN { start="KANO_PLUGIN_START] U60pro-猫猫免流版.js"; end="KANO_PLUGIN_END] U60pro-猫猫免流版.js" }
            index($0,start) { inblk=1; next }
            inblk && index($0,end) { inblk=0; next }
            !inblk { print }
        ' "$WCM/cur.txt" > "$WCM/new.txt"
        OLDCM=$(wc -c < "$WCM/cur.txt" 2>/dev/null || echo 0)
        NEWCM=$(wc -c < "$WCM/new.txt" 2>/dev/null || echo 0)
        # 自检：旧块必须已消失，且剩余内容不能塌掉（防止误删整表）
        SCM=$(grep -c 'KANO_PLUGIN_START] U60pro-猫猫免流版.js' "$WCM/new.txt" 2>/dev/null); [ -n "$SCM" ] || SCM=0
        if [ "$SCM" = "0" ] && [ "$NEWCM" -gt $((OLDCM * 8 / 10)) ]; then
            sqlite3 "$DB" "update kv set value=readfile('$WCM/new.txt') where key='custom_head';" >/dev/null 2>&1
            say "CATCLEAN-OK 已移除旧块「U60pro-猫猫免流版.js」($OLDCM -> $NEWCM)  [$DB]"
        else
            say "WARN: 旧块清理自检未通过（残余=$SCM old=$OLDCM new=$NEWCM），已跳过 [$DB]"
        fi
    fi
    rm -rf "$WCM"
  done
fi
nf_plugin_inject "$MHS" MHPLUG

# ── 10b. custom_head 破块修复 ──
# 第三方插件（如「u60投屏」）的块若写成 //<script> 开头却漏了结尾的 //</script>，
# 浏览器会把后面所有插件块（含本插件）都当成同一个 <script> 的内容，整段 JS 解析失败
# （控制台：Unexpected token '<'），表现为「广告拦截页一直显示插件还在初始化」。
# 这里按浏览器规则（出现 <script 即开、</script 即关）扫描，只在「行首 HTML 注释块
# 标记」处补闭合，避免命中部块脚本内部的同名字符串把面板脚本截断。
if command -v sqlite3 >/dev/null 2>&1; then
  for DB in $DBS; do
    W3=/tmp/u60pro-scriptfix; rm -rf "$W3"; mkdir -p "$W3"
    sqlite3 "$DB" "select writefile('$W3/cur.txt', value) from kv where key='custom_head';" >/dev/null 2>&1
    if [ -s "$W3/cur.txt" ]; then
        cat > "$W3/fix.awk" <<'NF_AWK'
BEGIN { inS=0; fixed=0 }
{
    isStart = ($0 ~ /^[ \t]*<!--[ \t]*\[KANO_PLUGIN_START\]/)
    if (inS==1 && isStart) { print "//</script>"; inS=0; fixed++ }
    print $0
    if (index($0,"<script")>0) inS=1
    if (index($0,"</script")>0) inS=0
}
END { if (inS==1) { print "//</script>"; fixed++ } }
NF_AWK
        awk -f "$W3/fix.awk" "$W3/cur.txt" > "$W3/new.txt"
        OPENEND=$(awk 'BEGIN{s=0} { if (index($0,"<script")>0) s=1; if (index($0,"</script")>0) s=0 } END{print s}' "$W3/new.txt")
        if [ "$OPENEND" = "0" ] && ! cmp -s "$W3/cur.txt" "$W3/new.txt"; then
            sqlite3 "$DB" "update kv set value=readfile('$W3/new.txt') where key='custom_head';" >/dev/null 2>&1
            say "SCRIPTCUT-FIX 已补齐 custom_head 中未闭合的 <script>（$(wc -c < "$W3/cur.txt") -> $(wc -c < "$W3/new.txt")）"
        fi
    fi
    rm -rf "$W3"
  done
fi

# ── 11. 重启服务与屏幕 ──
if [ -f "$DB" ] && command -v sqlite3 >/dev/null 2>&1; then
    # 重启：按后台版本走各自的启动器（新版 1.0.19 用 u60-1688-ctl.sh）
    if [ -x /data/u60-1688/u60-1688-ctl.sh ]; then
        sh /data/u60-1688/u60-1688-ctl.sh restart >/dev/null 2>&1 || true
    fi
    sh /data/ufi-tools/service.sh restart >/dev/null 2>&1 || true
fi

# 【v0.3.8.49 黑屏修复】这里原来无条件 killall+sleep 2，而紧接着的 start_ui
# 内部又 killall 一次；加上备份前那一次，一次安装共强杀三次 = 黑屏闪三次。
# 现在只在「屏幕确实还在跑」时才停，并且用轮询代替固定 sleep 2。
# 【v0.3.8.49 第二轮】start_ui 内部已经处理「正在跑就直返 / 不在跑就启动」，
# 这里不再额外 killall —— 否则多停一次，白多一段黑屏。
# 唯一要保证的是：若切换后屏幕仍在跑旧进程（rename 方案下会这样），
# 必须重启它才能让新二进制与新界面生效，这个判断交给 start_ui 前面的显式重启。
nf_ui_pause
# 目录已换过 ⇒ 必须让屏幕重新 exec 新二进制。只在确实在跑时停一次。
if [ "$(screen_running)" = "1" ]; then
    killall u60pro-devui 2>/dev/null || true
    nf_ui_wait_gone 2
fi
OK=0
if start_ui; then OK=1; fi
if [ "$OK" = "0" ] && is_good "$(sha_of "$D/u60pro-devui")" && try_label_fix; then
    say "LABEL-FIX 已改 SELinux 标签，重试启动"
    if start_ui; then OK=1; fi
fi
if [ "$OK" = "1" ]; then
    # 【v0.3.8.49 第二轮】切换时暂存的旧目录现在清理：此时旧屏幕进程已被
    # 第 11 步的重启杀掉，删它不会再影响任何正在运行的进程。
    if [ -d "$D.old" ]; then
        rm -rf "$D.old" 2>/dev/null \
            && say "SWITCH-CLEAN 旧目录已清理（$D.old）" \
            || say "SWITCH-CLEAN-WARN 旧目录清理失败，可稍后手动 rm -rf $D.old"
    fi
    # 【v0.3.9.8】安装后立即生效网络优化（不需重启）。
    # 关 IPv6 / TCP 调优 / dnsmasq 缓存 10000；脚本幂等，失败不阻断安装。
    if [ -x "$D/tools/net-optimize.sh" ]; then
        sh "$D/tools/net-optimize.sh" >/dev/null 2>&1
        say "NETOPT-OK 网络优化已生效（IPv6开|TCP调优|dns缓存10000）"
    fi
    echo "INSTALL-OK  $VER (回滚: sh $D/devinstall.sh --restore)"
    nf_result_write "INSTALL-OK $VER"
else
    echo "WARN: 屏幕程序仍未运行（sha=$(short "$(sha_of "$D/u60pro-devui")") 官方=$(short "$GOOD_SHA")）"
    echo "→ 面板「离线重装 / 更新」，或执行 sh $D/devinstall.sh --restore"
    # 【v0.3.8.55 补丁】WARN 分支必须也落一个终态，否则「一键在线安装」永远等不到结果。
    # 现场：文件全部装好了（VERSION 已是新版、面板/插件/广告拦截都 OK），但屏幕程序
    # sha 不在官方/修复登记表里 → 走这个 else → 只 echo WARN、不写 .nf-install-result。
    # 插件按 INSTALL-OK/FATAL/AUTHGATE 三个终态判断，一个都不命中，只能干等到 420 秒超时，
    # 用户看到的就是「安装中…已等待 N 秒」卡死。
    # 这里补写 WARN 终态：内容以 INSTALL-WARN 开头，语义是「文件已装好，但屏幕没起来」，
    # 插件据此提示用户「装完了，屏幕需重启/修复」而不是报失败。
    nf_result_write "INSTALL-WARN $VER screen=$(short "$(sha_of "$D/u60pro-devui")")"
    write_report
fi
# 【v0.3.8.49 黑屏修复】安装结束（无论成功失败）必须摘掉暂停标记，
# 让 guard.sh 恢复正常守护：屏幕若崩了要能自动拉起来。
nf_ui_resume

print_diag
exit 0