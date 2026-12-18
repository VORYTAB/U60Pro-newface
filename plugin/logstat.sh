#!/bin/sh
# ============================================================
# U60 Pro 广告拦截 · 实时拦截活动统计
# 版本：v2.3（双源架构 / 可视化增强版 + APP 归类 + 国外 APP 支持）
#
# 用法：
#   logstat.sh             输出完整 JSON（供 Web 控制台调用）
#   logstat.sh text        输出可读文本（调试用）
#   logstat.sh json 5000   指定统计窗口行数（默认 20000）
#
# 数据源：/tmp/dnsmasq.log 的尾部窗口
#   dnsmasq 日志会无限增长，这里只取最后 N 行做「近期活动」
#   统计，兼顾实时性与设备性能（aarch64 + 1590MB RAM）。
#
# 输出 JSON 结构：
#   {
#     "ok":true,
#     "window":{"lines":N,"bytes":B,"from":"Oct 7 03:14:10","to":"..."},
#     "totals":{"blocked":1261,"blocked_domains":38,"queries":1731,
#               "queried_domains":155,"rate":42.1},
#     "vendors":[{"name":"...","hits":608,"domains":4},...],  -- 6 类
#     "domains":[{"name":"...","hits":492},...],              -- TOP 30
#     "clients":[{"ip":"...","hits":1186},...],               -- TOP 10，仅被拦来源
#     "cats":[{"name":"...","hits":1164},...],                -- 4 类
#     "apps":[{"name":"微信","hits":123,"domains":3,
#              "top":[{"name":"...","hits":88},...]},...]     -- 按 APP，带 TOP3 域名
#   }
#
# 【口径说明】
#   blocked  = config 行中 "is 0.0.0.0" 或 "is NXDOMAIN" 的条数
#              （旧版 address=/域名/# 写 0.0.0.0 与 ::，新版 server=/域名/
#                统一写 NXDOMAIN 且每域名只一行，两者都认，口径不漂移）
#   queries  = query[X] 行的总条数（含 A / AAAA）
#   rate     = blocked / (blocked + queries)
#   clients  = 只统计「确实被拦截」的请求来源，其合计 ≈ blocked，
#              而非 queries，避免与「拦截来源设备」标题矛盾
#   apps     = 由域名特征反推的 APP 归属，非真实进程信息。
#              DNS 层日志只有域名，没有包名/进程名，所以这是「推断」，
#              用于让用户看懂「是哪个 APP 在偷跑」。表在 appof() 里维护。
#              v2.3 起大幅扩充国外 APP / SDK 的识别（Google / Meta /
#              Amazon / Apple / Samsung / TikTok / Netflix / Spotify /
#              Discord / Slack / Adobe / Yandex / AppLovin / Unity 等），
#              并补充国内 WPS / 搜狗 / 爱奇艺 / 知乎 / B站 等。
# ============================================================
set -u

LOG=/tmp/dnsmasq.log
WINDOW=${2:-2000}           # 统计窗口：日志尾部行数
                            # v2.11: 20000 → 8000
                            # 2026-11-02 性能修复: 8000 → 2000
                            #   8000 行全量解析在 4 核 A53 上约 2 秒/次，
                            #   是「开拦截就卡」的主要开销之一。
                            #   2000 行约等于 10~20 分钟真实流量，
                            #   足够反映「最近在拦什么」，统计口径不变。
TMPD=/tmp/.logstat.$$
mkdir -p "$TMPD" 2>/dev/null

cleanup() { rm -rf "$TMPD" 2>/dev/null; }
trap cleanup EXIT

if [ ! -f "$LOG" ]; then
    echo '{"ok":false,"msg":"日志文件不存在"}'
    exit 0
fi

LINES=$(wc -l < "$LOG" 2>/dev/null | tr -dc '0-9')
[ -z "$LINES" ] && LINES=0
if [ "$LINES" -eq 0 ]; then
    echo '{"ok":false,"msg":"日志为空"}'
    exit 0
fi

# 取窗口起点：不足 WINDOW 行则从头
if [ "$LINES" -gt "$WINDOW" ]; then
    START=$((LINES - WINDOW + 1))
    tail -n "$WINDOW" "$LOG" > "$TMPD/win" 2>/dev/null
else
    START=1
    cp "$LOG" "$TMPD/win" 2>/dev/null
fi

# ---------- 预处理：统一去掉 \r，拆出「拦截记录」和「查询记录」 ----------
# 拦截记录格式：Oct  7 03:14:10 dnsmasq[123]: config DOMAIN is 0.0.0.0
# 查询记录格式：Oct  7 03:14:10 dnsmasq[123]: query[A] DOMAIN from CLIENT
tr -d '\r' < "$TMPD/win" > "$TMPD/clean" 2>/dev/null

# 过滤非「当前日」的历史行：
# 设备启动后 NTP 未同步时，dnsmasq 会以 "Jan  4" 之类的默认时间写日志；
# 窗口跨越重启点时会混入这些行，让「最近活动」失真。
# 因为日志尾部永远是当前真实时间，故直接只保留窗口最后一天的行即可，
# 既清掉脏时间戳，也顺带保证「最近 N 行」语义等价于「最近一段时间」。
LASTDAY=$(tail -1 "$TMPD/clean" 2>/dev/null | awk '{print $1" "$2}' | tr -s ' ')
FIRSTDAY=$(awk 'NR==1 {print $1" "$2; exit}' "$TMPD/clean" 2>/dev/null | tr -s ' ')
if [ -n "$LASTDAY" ] && [ -n "$FIRSTDAY" ] && [ "$FIRSTDAY" != "$LASTDAY" ]; then
    awk '{k=$1" "$2; gsub(/ +/," ",k); if(k=="'"$LASTDAY"'") print}' \
        "$TMPD/clean" > "$TMPD/clean2" 2>/dev/null
    if [ -s "$TMPD/clean2" ]; then
        mv "$TMPD/clean2" "$TMPD/clean"
    else
        rm -f "$TMPD/clean2"
    fi
fi

# 时间窗口起止（归一化空格，避免 "Jan  4" 这种对齐补空格影响前端显示）
FROM=$(head -1 "$TMPD/clean" 2>/dev/null | awk '{print $1" "$2" "$3}' | tr -s ' ')
TO=$(tail -1 "$TMPD/clean" 2>/dev/null | awk '{print $1" "$2" "$3}' | tr -s ' ')

# 只保留「确实被拦」的 config 行，每行输出一个域名。
# 【2026-11-02】拦截应答从 0.0.0.0 改为 NXDOMAIN（server=/域名/ 写法），
# 必须同时认 NXDOMAIN，否则 blocked 恒为 0、面板一片空白。
# 旧版的 "is ::"（AAAA 侧）不再单独匹配：server=/ 模式下 dnsmasq 对同一
# 域名只写一行 config，不会 A/AAAA 各写一份，所以无需去重处理。
awk '/: config / && (/ is 0\.0\.0\.0$/ || / is NXDOMAIN$/) {print $6}' "$TMPD/clean" \
    > "$TMPD/blocked" 2>/dev/null

# 查询记录：域名 + 客户端
awk '/: query\[/ {
        d=$6; c=$8;
        if (d != "") print d"\t"c
     }' "$TMPD/clean" > "$TMPD/queries" 2>/dev/null

# 被拦截请求的「客户端」归属
#
# 【为什么不能直接用 query 行的 $8】
# dnsmasq 对一次查询会连写两行，且严格紧邻成对：
#     query[A]  DOMAIN from CLIENT   <- 客户端在这里
#     config    DOMAIN is 0.0.0.0    <- 这一行才证明「确实被拦」
#     query[AAAA] DOMAIN from CLIENT <- IPv6 侧同一请求
#     config    DOMAIN is ::         <- 同一次请求的第二半
# 若拿 query 行统计客户端，会把「放行的正常请求」也算进来，
# 结果 clients 合计远大于 blocked，与「拦截来源设备」标题自相矛盾。
#
# 【做法】严格相邻配对：本行是 config 拦截行、且上一行是 query 行时，
# 把这次拦截记到上一行 query 里的客户端名下。
# 为避免 A/AAAA 各计一次（与 blocked 口径不一致），只认 "is 0.0.0.0"。
awk '
    /: query\[/ {
        prev_is_query = 1
        pc = $8
        next
    }
    /: config / && (/ is 0\.0\.0\.0$/ || / is NXDOMAIN$/) {
        if (prev_is_query && pc != "") print pc
        prev_is_query = 0
        next
    }
    { prev_is_query = 0 }
' "$TMPD/clean" > "$TMPD/blkcli" 2>/dev/null

BLC=$(wc -l < "$TMPD/blkcli" 2>/dev/null | tr -dc '0-9'); [ -z "$BLC" ] && BLC=0

awk '{ c[$0]++ } END { for (k in c) if (k != "") print c[k]"\t"k }' "$TMPD/blkcli" \
    | sort -rn > "$TMPD/cli_blk_sorted" 2>/dev/null

BLOCKED=$(wc -l < "$TMPD/blocked" 2>/dev/null | tr -dc '0-9'); [ -z "$BLOCKED" ] && BLOCKED=0
QUERIES=$(wc -l < "$TMPD/queries" 2>/dev/null | tr -dc '0-9'); [ -z "$QUERIES" ] && QUERIES=0

# ---------- 厂商归类 ----------
# 先按域名做一次映射，再聚合。规则顺序即优先级。
# v2.3：补充国外厂商大类，避免国外域名全落进「其他 / 未归类」
classify() {
    # $1 = 域名  -> 输出厂商名
    case "$1" in
        *.microsoft.com|microsoft.com|*.windows.com|*.msn.com|*.msn.cn|*.live.com|*.office.net|*.bing.com|*.skype.com)
            echo "微软遥测" ;;
        *.qq.com|qq.com|*.qq.com.cn|*.tencent.com|tencent.com|*.tencent-cloud.net|*.myapp.com|*.qpic.cn|*.gtimg.com|*.qqmail.com|*.weixin.qq.com|*.weixin.com|*.gdt.qq.com)
            echo "腾讯系" ;;
        # 注意：bdurl.net 是百度的统计域名，必须排在字节规则之前，
        # 否则会被下面字节规则里的 *.bdurl.net 抢走（这是 v2.2 的隐性 bug）。
        *.baidu.com|*.bdimg.com|*.bdstatic.com|*.bdurl.net|*.hao123.com|*.91.com|*.bcebos.com)
            echo "百度系" ;;
        *.zijieapi.com|*.pglstatp-toutiao.com|*.pangolin-sdk-toutiao.com|*.pangolin-sdk-toutiao1.com|*.pangolin-sdk-toutiao-b.com|*.pangolin-dsp-toutiao.com|*.toutiao.com|*.bytedance.com|*.snssdk.com|*.pstatp.com|*.byteoversea.com|*.byteimg.com)
            echo "字节 / 穿山甲" ;;
        # ---- 国外厂商（v2.3 新增）----
        # 顺序即优先级：先具体体系，后通用关键词
        *.google.com|*.googleapis.com|*.gstatic.com|*.googleusercontent.com|*.googlevideo.com|*.youtube.com|*.ytimg.com|*.google.co.*|*app-measurement.com|google.com|googleapis.com|gstatic.com|googleusercontent.com|googlevideo.com|youtube.com|ytimg.com)
            echo "Google" ;;
        *.facebook.com|*.facebook.net|*.fbcdn.net|*.fbsbx.com|*.instagram.com|*.cdninstagram.com|*.whatsapp.net|*.whatsapp.com|facebook.com|facebook.net|fbcdn.net|fbsbx.com|instagram.com|cdninstagram.com|whatsapp.net|whatsapp.com)
            echo "Meta" ;;
        *.apple.com|*.icloud.com|*.mzstatic.com|*.itunes.com|apple.com|icloud.com|mzstatic.com|itunes.com)
            echo "Apple" ;;
        *.amazon.com|*.amazonaws.com|*.media-amazon.com|*.amazontrust.com|*.amazon-adsystem.com|amazon.com|amazonaws.com|media-amazon.com|amazontrust.com|amazon-adsystem.com)
            echo "Amazon" ;;
        *.tiktok.com|*.tiktokv.com|*.tiktokcdn.com|*.ibytedtos.com|tiktok.com|tiktokv.com|tiktokcdn.com|ibytedtos.com)
            echo "TikTok" ;;
        *.twitter.com|*.x.com|*.t.co|*.twimg.com|twitter.com|x.com|t.co|twimg.com)
            echo "X / Twitter" ;;
        *.samsung.com|*.samsungapps.com|*.samsungcloud.com|*.samsungacr.com|samsung.com|samsungapps.com|samsungcloud.com|samsungacr.com)
            echo "Samsung" ;;
        *.netflix.com|*.nflxvideo.net|*.nflximg.net|netflix.com|nflxvideo.net|nflximg.net)
            echo "Netflix" ;;
        *.spotify.com|*.scdn.co|*.spotifycdn.com|spotify.com|scdn.co|spotifycdn.com)
            echo "Spotify" ;;
        *.yandex.ru|*.yandex.net|*.yandex.com|*.yastatic.net|yandex.ru|yandex.net|yandex.com|yastatic.net)
            echo "Yandex" ;;
        *.vk.com|*.vk.me|*.userapi.com|vk.com|vk.me|userapi.com)
            echo "VK" ;;
        *.mail.ru|*.imgsmail.ru|*.mycdn.me|mail.ru|imgsmail.ru|mycdn.me)
            echo "Mail.ru" ;;
        *.discord.com|*.discordapp.com|*.discord.gg|*.discordapp.net|discord.com|discordapp.com|discord.gg|discordapp.net)
            echo "Discord" ;;
        *.slack.com|*.slack-edge.com|slack.com|slack-edge.com)
            echo "Slack" ;;
        *.linkedin.com|*.licdn.com|linkedin.com|licdn.com)
            echo "LinkedIn" ;;
        *.adobe.com|*.adobedtm.com|*.omtrdc.net|*.demdex.net|*.2o7.net|adobe.com|adobedtm.com|omtrdc.net|demdex.net|2o7.net)
            echo "Adobe" ;;
        *.sentry.io|sentry.io)
            echo "Sentry" ;;
        *scorecardresearch.com|scorecardresearch.com|*comscore.com|comscore.com)
            echo "Comscore" ;;
        *google-analytics.com|*googletagmanager.com|*googletagservices.com|*app-measurement.com)
            echo "Google" ;;
        *crashlytics.com|*firebaseio.com|*firebase.com|*firebase-settings.com)
            echo "Firebase" ;;
        *newrelic.com|*nr-data.net|newrelic.com|nr-data.net)
            echo "New Relic" ;;
        *.bugsnag.com|*bugsnag.com.*|bugsnag.com)
            echo "Bugsnag" ;;
        *.github.com|*.githubusercontent.com|*.github.io|github.com|githubusercontent.com|github.io)
            echo "GitHub" ;;
        *.wikipedia.org|*.wikimedia.org|wikipedia.org|wikimedia.org)
            echo "Wikipedia" ;;
        *.mozilla.org|*.mozilla.com|*.mozaws.net|mozilla.org|mozilla.com|mozaws.net)
            echo "Mozilla" ;;
        *.doubleclick.net|*.googleadservices.com|*.googlesyndication.com|*.criteo.com|*.criteo.net|*.taboola.com|*.outbrain.com|*.adnxs.com|*.applovin.com|*.applvn.com|*.unityads.*|*.unity3d.com|*ironsrc*|*mintegral*|*.chartboost.com|*.vungle.com|*.liftoff.io|*.inmobi.com|*smaato*|*tapjoy*|*.moatads.com|*.doubleverify.com|*.adsafeprotected.com|doubleclick.net|googleadservices.com|googlesyndication.com|criteo.com|criteo.net|taboola.com|outbrain.com|adnxs.com|applovin.com|applvn.com|unity3d.com|chartboost.com|vungle.com|liftoff.io|inmobi.com|moatads.com|doubleverify.com|adsafeprotected.com)
            echo "国外广告 SDK" ;;
        *.cloudflare.com|*.cloudflareinsights.com|*.akamaihd.net|*.akamaized.net|*.fastly.net|*.fastlylb.net|cloudflare.com|cloudflareinsights.com|akamaihd.net|akamaized.net|fastly.net|fastlylb.net)
            echo "CDN 服务" ;;
        # ---- 其它国内 ----
        *.vivo.com.cn|*.vivo.com|*.oppo.com|*.oppomobile.com|*.miui.com|*.xiaomi.com|*.umeng.com|*.umengcloud.com|*.kuaishou.com|*.gifshow.com|*.douyin.com|*.taobao.com|*.alibaba.com|*.alipay.com|*.ksosoft.com|*.wps.com|*.sogou.com|*.qy.net|*.iqiyi.com|*.zhihu.com|*.zhimg.com|*.bilibili.com|*.hdslb.com|*.huawei.com|*.hicloud.com|*.hihonor.com)
            echo "其他广告 SDK" ;;
        *)
            echo "其他 / 未归类" ;;
    esac
}

# ---------- 性质归类 ----------
# v2.3：补齐国外常见的遥测 / 广告 / 推送关键词
categorize() {
    case "$1" in
        *telemetry*|*events.data*|*beacon*|*eve.*|*eve-*|*track*|*analytics*|*stat*|*metrics*|*monitor*|*.log.*|*logging*|*report*|*ingest*|*collect*|*insight*|*crashlytics*|*bugsnag*|*newrelic*|*datadog*|*amplitude*|*mixpanel*|*segment.io*|*sentry*|*hotjar*|*quantserve*|*scorecardresearch*|*quantcast*|*optimizely*|*tealium*)
            echo "遥测 / 埋点上报" ;;
        *pangolin*|*pglstatp*|*mobads*|*adservice*|*.ads.*|*adx*|*admob*|*adnxs*|*doubleclick*|*gdt.*|*admaster*|*pos.baidu*|*nadvideo*|*applovin*|*unityads*|*ironsrc*|*mintegral*|*chartboost*|*vungle*|*criteo*|*taboola*|*outbrain*|*pubmatic*|*rubiconproject*|*openx*|*smartadserver*|*amazon-adsystem*|*adcolony*|*inmobi*|*smaato*|*mopub*|*fyber*|*tapjoy*|*liftoff*|*moatads*|*doubleverify*|*adsafeprotected*)
            echo "广告 SDK / 归因" ;;
        *push*|*heartbeat*|*ping*|*keepalive*|*mcs.*|*tuisong*|*pushservice*|*fcm.googleapis*|*firebaseinstallations*|*ntp*|*time.*)
            echo "推送 / 心跳" ;;
        *)
            echo "其他" ;;
    esac
}

# ---------- APP 归属 ----------
# 【为什么需要这张表】
#   DNS 层只能看到域名，看不到 APP 名（dnsmasq 日志格式固定为
#   "config 域名 is 0.0.0.0"，不含任何进程/包名信息）。
#   所以「按 APP 归类」只能靠域名特征反推，即维护一张
#   域名关键词 -> APP 名 的映射表。规则顺序即优先级，越具体的越靠前。
#
# 【覆盖策略】
#   · 第一梯队：本设备日志里真实出现过的域名（腾讯/微软/字节等），保证 100% 命中
#   · 第二梯队：国内常见 APP 的统计/广告域名特征
#   · 第三梯队：**国外常见 APP / SDK 的遥测与广告域名**（v2.3 新增）
#     Google / Meta / Amazon / Apple / Samsung / X / TikTok / Netflix /
#     Spotify / Discord / Slack / Adobe / Yandex / Unity / AppLovin 等。
#     国外域名的识别比国内更依赖「关键词特征」而非完整域名，因为
#     同一家公司的统计域名往往有几十个变体（如 *.google-analytics.com、
#     *.googletagmanager.com、*.doubleclick.net 都属 Google 体系）。
#   · 都不命中 -> 归到「其他应用」，并保留域名本身可供查看
#
# 【命名约定】
#   用「APP 名」而非公司名，因为用户关心的是「哪个 APP 在偷跑」。
#   同一公司的不同 APP 尽量区分（如 微信 / QQ / 腾讯视频）。
appof() {
    # $1 = 域名  -> 输出 APP 名
    case "$1" in
        # ================= 腾讯系 =================
        # 注意：galileotelemetry / tpstelemetry 是腾讯所有 APP 共用的遥测通道，
        # 无法判定具体来自哪个 APP，如实命名为「腾讯通用遥测」而不是硬套某个 APP。
        *galileotelemetry.tencent.com|*tpstelemetry.tencent.com)
            echo "腾讯通用遥测" ;;
        *apd-pcdnwxstat*|*apd-pcdnwxnat*|*apd-pcdnwxlogin*|*dns.weixin.qq.com.cn|*weixin.qq.com|*weixin.com)
            echo "微信" ;;
        *tencent-cloud.net)
            echo "微信" ;;
        *oth.eve.mdt.qq.com|*otheve.beacon.qq.com|*h.trace.qq.com|*rmonitor.qq.com|*mazu.m.qq.com|*android.rqd.qq.com|*oth.str.mdt.qq.com)
            echo "QQ" ;;
        *tdid.m.qq.com)
            echo "腾讯广告 ID" ;;
        *gdt.qq.com|*e.qq.com|*ad.qq.com)
            echo "腾讯广告" ;;
        *.qq.com)
            echo "QQ / 腾讯系" ;;
        *qpic.cn|*gtimg.cn|*qpic.com)
            echo "腾讯 CDN" ;;

        # ================= 微软 =================
        *self.events.data.microsoft.com|*mobile.events.data.microsoft.com|*functional.events.data.microsoft.com|*v10.events.data.microsoft.com|*v20.events.data.microsoft.com|*events.data.microsoft.com)
            echo "Windows 遥测" ;;
        *browser.events.data.msn.cn|*.msn.com|*c.bing.com|*.bing.com)
            echo "Edge / Bing" ;;
        *vortex.data.microsoft.com|*watson.telemetry.microsoft.com|*.telemetry.microsoft.com)
            echo "Windows 遥测" ;;
        *.microsoft.com|*.windows.com|*.live.com|*.office.net|*.skype.com|*.msn.cn)
            echo "微软其他服务" ;;

        # ================= 字节系 =================
        *mcs.zijieapi.com|*mon.zijieapi.com|*log.zijieapi.com|*applog.zijieapi.com|*.zijieapi.com)
            echo "抖音 / 头条" ;;
        *pangolin*|*pglstatp*)
            echo "穿山甲广告 SDK" ;;
        *p3-ad-sign.byteimg.com|*byteimg.com|*bytecdn.cn)
            echo "字节 CDN" ;;
        # 注意：tiktokv / tiktokcdn / ibytedtos 虽然归属字节，但用户看到
        # 「TikTok」比「字节通用组件」更直观，所以这两条放在字节通用规则之前。
        *tiktok.com|*tiktokv.com|*tiktokcdn.com|*musical.ly|*ibytedtos.com)
            echo "TikTok" ;;
        *snssdk.com|*toutiao.com|*bytedance.com|*pstatp.com|*byteoversea.com)
            echo "字节通用组件" ;;

        # ================= 百度 =================
        *dig.bdurl.net|*.bdurl.net)
            echo "百度统计" ;;
        *pos.baidu.com|*mobads.baidu.com|*cpro.baidu.com|*.baidu.com|*.bdimg.com|*.bdstatic.com)
            echo "百度系" ;;

        # ================= 其他常见国内 APP =================
        *umeng.com|*umengcloud.com)
            echo "友盟统计 SDK" ;;
        *tracking.miui.com|*.miui.com|*.xiaomi.com|*xiaomi.net)
            echo "小米 / MIUI" ;;
        *adjust.com)
            echo "Adjust 归因 SDK" ;;
        *kuaishou.com|*gifshow.com)
            echo "快手" ;;
        *douyin.com|*douyinvod.com)
            echo "抖音" ;;
        *taobao.com|*alibaba.com|*alipay.com|*alicdn.com|*aliyun.com)
            echo "淘宝 / 支付宝" ;;
        *vivo.com*|*vivo.com.cn)
            echo "vivo" ;;
        *oppo.com|*oppomobile.com|*heytap.com)
            echo "OPPO" ;;
        *huawei.com|*hicloud.com|*hihonor.com)
            echo "华为 / 荣耀" ;;
        *ksosoft.com|*wps.com|*wpscdn.cn)
            echo "WPS / 金山办公" ;;
        *sogou.com|*sogoucdn.com)
            echo "搜狗输入法" ;;
        *qy.net|*iqiyi.com)
            echo "爱奇艺" ;;
        *zhihu.com|*zhimg.com)
            echo "知乎" ;;
        *bilibili.com|*hdslb.com|*bilivideo.com)
            echo "哔哩哔哩" ;;

        # ================= 国外：广告 / 归因 SDK =================
        # 这些是跨国通用 SDK，很多国内 APP 也在用，所以优先于「按国家归类」
        *applovin.com|*applvn.com)
            echo "AppLovin SDK" ;;
        *unityads*|*unity3d.com|*unity.com)
            echo "Unity Ads SDK" ;;
        *vungle.com|*liftoff.io)
            echo "Vungle / Liftoff" ;;
        *ironsrc*|*ironsource*)
            echo "ironSource SDK" ;;
        *chartboost.com)
            echo "Chartboost SDK" ;;
        *mintegral*|*mobvista.com)
            echo "Mintegral SDK" ;;
        *bytedance*|*穿山甲*)
            echo "穿山甲广告 SDK" ;;
        *facebook.net|*fbcdn.net|*facebook.com|*fbsbx.com)
            echo "Meta / Facebook" ;;
        *graph.facebook.com|*an.facebook.com)
            echo "Meta / Facebook" ;;
        *moatads.com|*moat.com)
            echo "Moat 广告验证" ;;
        *adsafeprotected.com|*doubleverify.com)
            echo "广告验证" ;;
        *scorecardresearch.com|*comscore.com)
            echo "Comscore 统计" ;;
        *adnxs.com|*appnexus.com)
            echo "AppNexus 广告" ;;
        *criteo.com|*criteo.net)
            echo "Criteo 广告" ;;
        *taboola.com|*outbrain.com)
            echo "Taboola / Outbrain" ;;
        *pubmatic.com|*rubiconproject.com|*magnite.com)
            echo "程序化广告" ;;
        *openx.net|*openx.com)
            echo "OpenX 广告" ;;
        *smartadserver.com|*smartclip.net)
            echo "Smart 广告" ;;
        *amazon-adsystem.com)
            echo "Amazon 广告" ;;

        # ================= 国外：Google 体系 =================
        # 注意 app-measurement.com 是 Google Analytics for Firebase 的旧域名，
        # 很多 APP 仍在用，必须单独列出（不含 google 字样，靠通用规则匹配不到）。
        *app-measurement.com|*google-analytics.com|*analytics.google.com|*googletagmanager.com|*googletagservices.com)
            echo "Google Analytics" ;;
        *doubleclick.net|*googleadservices.com|*googlesyndication.com|*googleads.g.doubleclick.net)
            echo "Google 广告" ;;
        *crashlytics.com|*firebase-settings.com|*firebaseio.com|*firebase.com)
            echo "Firebase / Crashlytics" ;;
        *gstatic.com|*googleapis.com|*googleusercontent.com|*ggpht.com)
            echo "Google 服务" ;;
        *google.com|*google.co.*|*youtube.com|*ytimg.com|*googlevideo.com)
            echo "Google / YouTube" ;;
        *withgoogle.com|*google.cn)
            echo "Google 服务" ;;

        # ================= 国外：Apple =================
        *apple.com|*icloud.com|*mzstatic.com|*itunes.com|*apple-cloudkit.com)
            echo "Apple" ;;

        # ================= 国外：Amazon =================
        *amazonaws.com|*amazon.com|*media-amazon.com|*amazontrust.com)
            echo "Amazon / AWS" ;;

        # ================= 国外：社交 / 内容 =================
        *twitter.com|*x.com|*t.co|*twimg.com)
            echo "X / Twitter" ;;
        *linkedin.com|*licdn.com)
            echo "LinkedIn" ;;
        *reddit.com|*redd.it|*redditstatic.com)
            echo "Reddit" ;;
        *pinterest.com|*pinimg.com)
            echo "Pinterest" ;;
        *snapchat.com|*sc-cdn.net|*snap.com)
            echo "Snapchat" ;;
        *whatsapp.net|*whatsapp.com)
            echo "WhatsApp" ;;
        *telegram.org|*t.me|*telegram.me)
            echo "Telegram" ;;
        *discord.com|*discordapp.com|*discord.gg|*discordapp.net)
            echo "Discord" ;;
        *slack.com|*slack-edge.com|*slack-msgs.com)
            echo "Slack" ;;
        *quora.com|*quoracdn.net)
            echo "Quora" ;;
        *tumblr.com|*tumblr.co)
            echo "Tumblr" ;;

        # ================= 国外：影音 / 订阅 =================
        *netflix.com|*nflxvideo.net|*nflximg.net|*nflxso.net)
            echo "Netflix" ;;
        *spotify.com|*scdn.co|*spotifycdn.com)
            echo "Spotify" ;;
        *soundcloud.com|*sndcdn.com)
            echo "SoundCloud" ;;
        *twitch.tv|*ttvnw.net|*jtvnw.net)
            echo "Twitch" ;;
        *hulu.com|*hulustream.com)
            echo "Hulu" ;;
        *disneyplus.com|*disney-plus.net|*bamgrid.com|*dssott.com)
            echo "Disney+" ;;
        *primevideo.com|*aiv-cdn.net)
            echo "Prime Video" ;;
        *hbomax.com|*hbo.com)
            echo "HBO" ;;
        *vimeo.com|*vimeocdn.com)
            echo "Vimeo" ;;

        # ================= 国外：桌面/移动 OS 厂商 =================
        *samsung.com|*samsungapps.com|*samsungcloud.com|*samsungqbe.com|*samsungacr.com|*samsungadhub.com)
            echo "Samsung" ;;
        *sony.com|*sonymobile.com|*sony.net)
            echo "Sony" ;;
        *lg.com|*lge.com|*lge.co.kr)
            echo "LG" ;;
        *nokia.com|*nokia.ms)
            echo "Nokia" ;;

        # ================= 国外：开发 / 办公 / 云 =================
        *sentry.io|*sentry-cdn.com)
            echo "Sentry 崩溃上报" ;;
        *bugsnag.com|*bugsnag.com.*)
            echo "Bugsnag 崩溃上报" ;;
        *newrelic.com|*nr-data.net)
            echo "New Relic 监控" ;;
        *datadoghq.com|*ddogapi.com)
            echo "Datadog 监控" ;;
        *amplitude.com|*mixpanel.com|*segment.io|*segment.com)
            echo "行为分析 SDK" ;;
        *branch.io|*branchmetrics.io)
            echo "Branch 归因 SDK" ;;
        *kochava.com|*kochavacdn.com)
            echo "Kochava 归因 SDK" ;;
        *singular.net)
            echo "Singular 归因 SDK" ;;
        *appsflyer.com|*appsflyer-*.com)
            echo "AppsFlyer 归因 SDK" ;;
        *firebaseinstallations*|*fcm.googleapis.com)
            echo "Firebase / Crashlytics" ;;
        *onetrust.com|*cookielaw.org)
            echo "OneTrust 合规" ;;
        *cloudflare.com|*cloudflareinsights.com|*cf-data.net)
            echo "Cloudflare" ;;
        *akamaihd.net|*akamai.net|*akamaized.net)
            echo "Akamai CDN" ;;
        *fastly.net|*fastlylb.net)
            echo "Fastly CDN" ;;
        *github.com|*githubusercontent.com|*github.io|*ghcr.io)
            echo "GitHub" ;;
        *gitlab.com|*gitlab.io)
            echo "GitLab" ;;
        *adobe.com|*adobedtm.com|*omtrdc.net|*demdex.net|*2o7.net)
            echo "Adobe / Omniture" ;;
        *dropbox.com|*dropboxapi.com|*dropboxstatic.com)
            echo "Dropbox" ;;
        *box.com|*boxcdn.net)
            echo "Box" ;;
        *zoom.us|*zoomgov.com)
            echo "Zoom" ;;
        *atlassian.com|*atlassian.net|*jira.com|*trello.com)
            echo "Atlassian" ;;
        *salesforce.com|*force.com|*salesforceliveagent.com)
            echo "Salesforce" ;;
        *oracle.com|*oraclecloud.com)
            echo "Oracle" ;;
        *ibm.com|*ibmcloud.com)
            echo "IBM" ;;
        *mozilla.org|*mozilla.com|*mozaws.net)
            echo "Mozilla / Firefox" ;;

        # ================= 国外：俄语区 / 欧洲 =================
        *yandex.ru|*yandex.net|*yandex.com|*yastatic.net|*mc.yandex.ru)
            echo "Yandex" ;;
        *vk.com|*vk.me|*userapi.com|*vk-cdn.net)
            echo "VK" ;;
        *mail.ru|*imgsmail.ru|*mycdn.me)
            echo "Mail.ru" ;;
        *avast.com|*avcdn.net|*avg.com)
            echo "Avast / AVG" ;;
        *kaspersky.com|*kaspersky-labs.com)
            echo "Kaspersky" ;;
        *opera.com|*operacdn.com)
            echo "Opera" ;;

        # ================= 国外：其它常见 =================
        *brave.com|*bravecdn.com)
            echo "Brave" ;;
        *duckduckgo.com)
            echo "DuckDuckGo" ;;
        *wikipedia.org|*wikimedia.org)
            echo "Wikipedia" ;;
        *paypal.com|*paypalobjects.com)
            echo "PayPal" ;;
        *stripe.com|*stripe.network)
            echo "Stripe" ;;
        *shopify.com|*shopifycdn.com|*myshopify.com)
            echo "Shopify" ;;
        *ebay.com|*ebaystatic.com|*ebayimg.com)
            echo "eBay" ;;
        *booking.com|*bstatic.com)
            echo "Booking" ;;
        *airbnb.com|*airbnb-*.com|*muscache.com)
            echo "Airbnb" ;;
        *uber.com|*uberinternal.com)
            echo "Uber" ;;
        *nvidia.com|*nvidia.com.*|*geforce.com)
            echo "NVIDIA" ;;
        *intel.com|*intel.*)
            echo "Intel" ;;
        *amd.com|*radeon.com)
            echo "AMD" ;;
        *steampowered.com|*steamstatic.com|*steamcommunity.com)
            echo "Steam" ;;
        *epicgames.com|*epicgames.dev|*unrealengine.com)
            echo "Epic Games" ;;
        *roblox.com|*rbxcdn.com)
            echo "Roblox" ;;
        *ea.com|*origin.com)
            echo "EA" ;;
        *playstation.com|*playstation.net|*sonyentertainmentnetwork.com)
            echo "PlayStation" ;;
        *xbox.com|*xboxlive.com)
            echo "Xbox" ;;
        *nintendo.com|*nintendo.net)
            echo "Nintendo" ;;
        *wizards.com|*blizzard.com|*battle.net)
            echo "Blizzard" ;;

        # ================= 其它通用统计 =================
        *scorecardresearch.com)
            echo "第三方统计" ;;
        *quantserve.com|*quantcast.com)
            echo "Quantcast 统计" ;;
        *hotjar.com|*hotjar.io)
            echo "Hotjar 分析" ;;
        *crazyegg.com)
            echo "CrazyEgg 分析" ;;
        *optimizely.com)
            echo "Optimizely A/B" ;;
        *tealium.com|*tealiumiq.com)
            echo "Tealium 标签管理" ;;
        *criteo.*)
            echo "Criteo 广告" ;;
        *aliyuncs.com)
            echo "阿里云日志" ;;

        *)
            echo "其他应用" ;;
    esac
}

# 用 awk 聚合（BusyBox awk 支持关联数组）
awk '{ cnt[$0]++ } END { for (k in cnt) print cnt[k]"\t"k }' "$TMPD/blocked" \
    | sort -rn > "$TMPD/dom_sorted" 2>/dev/null

awk -F'\t' '{ c[$2]++ } END { for (k in c) print c[k]"\t"k }' "$TMPD/queries" \
    | sort -rn > "$TMPD/cli_sorted" 2>/dev/null

# ---------- 逐域名映射厂商 / 性质 / APP ----------
# 【性能修复 2026-11-02】原实现对每个域名 fork 3 次子 shell
# （classify / categorize / appof 各一次）。窗口里几百个不同域名
# → 上千次 fork，在 4 核 A53 上这是整条流水线最贵的一步
# （实测 logstat 单次约 2 秒，停掉后设备吞吐提升 30~40%）。
#
# 改法：只对 top TOPN 个域名做精细归类，其余合并成一行「其他应用」。
# 为什么只做 top 80：面板「拦截最多」只展示前 6 名，
# 厂商/分类饼图也是按 hits 排序取头部，"第 200 名域名属于哪个厂商"
# 对用户完全不可见，但每一个都要付 3 次 fork 的代价。
# top 80 覆盖了窗口内绝大多数 hits（长尾域名单个 hits 极低），
# fork 次数从 N*3 降到 240，且统计结果的 Top 榜单与饼图不变。
TOPN=80
head -n "$TOPN" "$TMPD/dom_sorted" > "$TMPD/dom_top" 2>/dev/null
tail -n +$((TOPN + 1)) "$TMPD/dom_sorted" > "$TMPD/dom_rest" 2>/dev/null

: > "$TMPD/vendor_raw"
: > "$TMPD/cat_raw"
: > "$TMPD/app_raw"
while IFS="$(printf '\t')" read -r hits dom; do
    [ -z "$dom" ] && continue
    v=$(classify "$dom")
    c=$(categorize "$dom")
    a=$(appof "$dom")
    printf '%s\t%s\t%s\n' "$hits" "$v" "$dom" >> "$TMPD/vendor_raw"
    printf '%s\t%s\t%s\n' "$hits" "$c" "$dom" >> "$TMPD/cat_raw"
    printf '%s\t%s\t%s\n' "$hits" "$a" "$dom" >> "$TMPD/app_raw"
done < "$TMPD/dom_top"

# 长尾域名：一次性聚合，不 fork。上游 awk 把 hits 求和，
# 分别以「其他应用 / 其他 / 其他应用」三条记录并入三份 raw，
# 保持下游聚合逻辑与字段数完全不变。
if [ -s "$TMPD/dom_rest" ]; then
    REST_LINE=$(awk -F'\t' '{s += $1; n++} END {if (n > 0) print s"\t"n}' "$TMPD/dom_rest" 2>/dev/null)
    if [ -n "${REST_LINE:-}" ]; then
        REST_H=$(echo "$REST_LINE" | cut -f1)
        REST_N=$(echo "$REST_LINE" | cut -f2)
        # vendor_raw: hits \t 厂商 \t 域名（域名用占位，仅用于显示计数）
        printf '%s\t%s\t%s\n' "$REST_H" "其他应用" "（其余 $REST_N 个域名）" >> "$TMPD/vendor_raw"
        printf '%s\t%s\t%s\n' "$REST_H" "其他" "（其余 $REST_N 个域名）" >> "$TMPD/cat_raw"
        printf '%s\t%s\t%s\n' "$REST_H" "其他应用" "（其余 $REST_N 个域名）" >> "$TMPD/app_raw"
    fi
fi

# 厂商聚合：hits 求和 + 域名数计数
awk -F'\t' '{ h[$2]+=$1; n[$2]++ } END { for (k in h) print h[k]"\t"n[k]"\t"k }' \
    "$TMPD/vendor_raw" | sort -rn > "$TMPD/vendor_agg" 2>/dev/null

awk -F'\t' '{ h[$2]+=$1 } END { for (k in h) print h[k]"\t"k }' \
    "$TMPD/cat_raw" | sort -rn > "$TMPD/cat_agg" 2>/dev/null

# APP 聚合：hits 求和 + 域名数 + 该 APP 命中的 TOP 域名（用于前端展开看明细）
awk -F'\t' '{ h[$2]+=$1; n[$2]++ } END { for (k in h) print h[k]"\t"n[k]"\t"k }' \
    "$TMPD/app_raw" | sort -rn > "$TMPD/app_agg" 2>/dev/null

# ---------- 独立域名数 ----------
BDOM=$(sort -u "$TMPD/blocked" 2>/dev/null | wc -l | tr -dc '0-9'); [ -z "$BDOM" ] && BDOM=0
QDOM=$(cut -f1 "$TMPD/queries" 2>/dev/null | sort -u | wc -l | tr -dc '0-9'); [ -z "$QDOM" ] && QDOM=0

# 拦截率 = 拦截次数 / (拦截次数 + 查询次数)
TOT=$((BLOCKED + QUERIES))
if [ "$TOT" -gt 0 ]; then
    RATE=$(awk -v b="$BLOCKED" -v t="$TOT" 'BEGIN{printf "%.1f", b*100/t}')
else
    RATE="0.0"
fi

FSIZE=$(wc -c < "$TMPD/win" 2>/dev/null | tr -dc '0-9'); [ -z "$FSIZE" ] && FSIZE=0

# ---------- UI 模式（屏幕端小屏专用）----------
# 输出极简的 "|" 分隔数据行，HTML 由 C 侧拼（屏幕端只有 litehtml，
# 不适合在这里拼 HTML）。窗口默认取 3000 行，兼顾信息量与响应速度。
if [ "${1:-json}" = "ui" ]; then
    # 今日累计：必须与 stats.sh 用同一个「今天」取文件。
    # 【2026-11-02 修复】旧版写死 TZ=CST-8，本设备系统时钟本就是本地时间，
    # 再叠 CST-8 会变成 UTC+16、日期跳到次日，于是这里去找一个还不存在的
    # 「明天」文件，读不到就把今日累计显示成 0。与 stats.sh 用同一探测。
_SYS_T="$(date '+%Y%m%d%H')"
_UTC_T="$(date -u '+%Y%m%d%H')"
if [ "$_SYS_T" != "$_UTC_T" ]; then
    TODAY=$(TZ=CST-8 date +%Y-%m-%d)
else
    TODAY=$(date +%Y-%m-%d)
fi
unset _SYS_T _UTC_T
    TOD=$(cat "/data/adblock/daily/$TODAY" 2>/dev/null | tr -dc '0-9')
    [ -z "$TOD" ] && TOD=0
    printf 'SUM|%s|%s|%s|%s|%s|%s\n' "$BLOCKED" "$QUERIES" "$BDOM" "$QDOM" "$RATE" "$TOD"

    # 拦截最多的域名（带厂商归属标签）
    head -n 6 "$TMPD/dom_sorted" | while IFS="$(printf '\t')" read -r h d; do
        [ -z "$d" ] && continue
        printf 'DOM|%s|%s|%s\n' "$d" "$h" "$(classify "$d")"
    done

    # 查询最多的设备（IP + DHCP 主机名）
    head -n 6 "$TMPD/cli_blk_sorted" | while IFS="$(printf '\t')" read -r h ip; do
        [ -z "$ip" ] && continue
        hn=$(awk -v i="$ip" '$3==i {print $4; exit}' /tmp/dhcp.leases 2>/dev/null)
        [ -z "$hn" ] && hn="未知设备"
        case "$hn" in *"*"*) hn="未知设备" ;; esac
        printf 'CLI|%s|%s|%s\n' "$ip" "$h" "$hn"
    done
    printf 'END|\n'
    exit 0
fi

# ---------- 文本模式（调试） ----------
if [ "${1:-json}" = "text" ]; then
    echo "窗口: $FROM -> $TO  ($LINES 行日志，统计 $((LINES - START + 1)) 行，$FSIZE 字节)"
    echo "拦截 $BLOCKED 次 / $BDOM 域名　查询 $QUERIES 次 / $QDOM 域名　拦截率 $RATE%"
    echo "--- 厂商 ---";  cat "$TMPD/vendor_agg"
    echo "--- 性质 ---";  cat "$TMPD/cat_agg"
    echo "--- APP（按 APP 归类）---"; cat "$TMPD/app_agg"
    echo "--- 客户端（被拦来源）---"; head -10 "$TMPD/cli_blk_sorted"
    echo "--- TOP 域名 ---"; head -20 "$TMPD/dom_sorted"
    exit 0
fi

# ---------- JSON 输出 ----------
jstr() { printf '%s' "$1" | sed 's/\\/\\\\/g; s/"/\\"/g'; }

# 取前 N 行
head_n() { head -n "${2:-10}" "$1" 2>/dev/null; }

printf '{"ok":true,'
printf '"window":{"lines":%s,"bytes":%s,"from":"%s","to":"%s"},' \
    "$LINES" "$FSIZE" "$(jstr "$FROM")" "$(jstr "$TO")"
printf '"totals":{"blocked":%s,"blocked_domains":%s,"queries":%s,"queried_domains":%s,"rate":%s},' \
    "$BLOCKED" "$BDOM" "$QUERIES" "$QDOM" "$RATE"

# vendors
printf '"vendors":['
FIRST=1
while IFS="$(printf '\t')" read -r hits ndoms name; do
    [ -z "$name" ] && continue
    [ $FIRST -eq 0 ] && printf ','
    printf '{"name":"%s","hits":%s,"domains":%s}' "$(jstr "$name")" "$hits" "$ndoms"
    FIRST=0
done < "$TMPD/vendor_agg"
printf '],'

# cats
printf '"cats":['
FIRST=1
while IFS="$(printf '\t')" read -r hits name; do
    [ -z "$name" ] && continue
    [ $FIRST -eq 0 ] && printf ','
    printf '{"name":"%s","hits":%s}' "$(jstr "$name")" "$hits"
    FIRST=0
done < "$TMPD/cat_agg"
printf '],'

# apps：按 APP 归类（域名特征反推，DNS 层拿不到真实 APP 名）
#   每项带 domains 计数与该 APP 的 TOP 3 域名，供前端展开明细
printf '"apps":['
FIRST=1
while IFS="$(printf '\t')" read -r hits ndoms name; do
    [ -z "$name" ] && continue
    [ $FIRST -eq 0 ] && printf ','
    printf '{"name":"%s","hits":%s,"domains":%s,"top":[' "$(jstr "$name")" "$hits" "$ndoms"
    # 从 app_raw 里挑出属于该 APP 的域名，按 hits 倒序取前 3
    awk -F'\t' -v a="$name" '$2==a {print $1"\t"$3}' "$TMPD/app_raw" \
        | sort -rn | head -3 > "$TMPD/.t3"
    SF=1
    while IFS="$(printf '\t')" read -r dh dn; do
        [ -z "$dn" ] && continue
        [ $SF -eq 0 ] && printf ','
        printf '{"name":"%s","hits":%s}' "$(jstr "$dn")" "$dh"
        SF=0
    done < "$TMPD/.t3"
    printf ']}'
    FIRST=0
done < "$TMPD/app_agg"
printf '],'

# domains TOP30
printf '"domains":['
FIRST=1
head_n "$TMPD/dom_sorted" 30 | while IFS="$(printf '\t')" read -r hits name; do
    [ -z "$name" ] && continue
    [ $FIRST -eq 0 ] && printf ','
    printf '{"name":"%s","hits":%s}' "$(jstr "$name")" "$hits"
    FIRST=0
done
printf '],'

# clients TOP10（仅统计「被拦截请求」的来源设备）
printf '"clients":['
FIRST=1
head_n "$TMPD/cli_blk_sorted" 10 | while IFS="$(printf '\t')" read -r hits ip; do
    [ -z "$ip" ] && continue
    [ $FIRST -eq 0 ] && printf ','
    printf '{"ip":"%s","hits":%s}' "$(jstr "$ip")" "$hits"
    FIRST=0
done
printf ']'

printf '}'

