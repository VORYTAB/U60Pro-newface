<!-- [KANO_PLUGIN_START] 电池监控 -->
<script>
(() => {
    const bootBatteryMonitor = () => {
        if (!document.querySelector('.functions-container')) {
            setTimeout(bootBatteryMonitor, 500);
            return;
        }
        if (document.getElementById("BATTERY_DISPLAY")) return;

    // ====================== 全局统一配置区（三色渐变扩展 + 新增小米SU7车漆10套主题 + 统一插件目录/data/plugins） ======================
    const CONFIG = {
        // 设备名称长度限制
        MAX_LINE1: 10,
        MAX_LINE2: 15,
        // 充电保护默认值、恢复差值、数值限制
        DEFAULT_CHARGE_LIMIT: 80,
        CHARGE_RECOVER_OFFSET: 5,
        // 【5.69新增】充电限流：restrict_cur 上限值范围（mA），500~5000
        CHG_CUR_MIN: 500,
        CHG_CUR_MAX: 5000,
        CHG_CUR_DEFAULT: 2000,
        // 【5.56新增】恢复回差可调：停充后低于(上限-回差)%才恢复充电，范围1~20
        RECOVER_MIN: 1,
        RECOVER_MAX: 20,
        LIMIT_MIN: 10,
        LIMIT_MAX: 100,
        // 温度&低电量告警阈值
        TEMP_ALERT: 45,
        LOW_BAT_ALERT: 15,
        TEMP_COOL_DOWN: 38,
        // 数据轮询间隔 ms 【6.25】展开 1 秒 / 折叠 2 秒
        INTERVAL_BAT_FULL: 1000,
        INTERVAL_VOLT_CURR: 1000,
        INTERVAL_CPU_TEMP: 1000,
        INTERVAL_FOLDED: 2000,
        INTERVAL_BACKEND_HEARTBEAT: 30000,
        BACKEND_RESTART_COOLDOWN: 60000,
        // 电池额定容量（可自行修改mAh）
        DESIGN_CAPACITY: 10000,
        // 本地存储KEY（新增三色渐变存储）
        STORAGE_KEYS: {
            LINE1: "bat_device_line1",
            LINE2: "bat_device_line2",
            CHARGE_LIMIT_SW: "bat_charge_limit_switch",
            CHARGE_LIMIT_VAL: "bat_charge_limit_value",
            CHARGE_RECOVER_VAL: "bat_charge_recover_value",
            // 【5.69新增】充电限流开关与限流值（mA）
            CHG_CUR_SW: "bat_chg_cur_switch",
            CHG_CUR_VAL: "bat_chg_cur_value",
            PEAK_TEMP: "bat_peak_temp",
            PEAK_POWER: "bat_peak_power",
            PEAK_CURR: "bat_peak_curr",
            BYPASS_POWER_SW: "bat_bypass_power_switch",
            AUTO_BYPASS_SW: "bat_auto_bypass_switch",
            THEME_INDEX: "bat_theme_index",
            // 自定义三色渐变
            CUSTOM_MAIN_COLOR: "bat_custom_main_color",
            CUSTOM_MID_COLOR: "bat_custom_mid_color",
            CUSTOM_SUB_COLOR: "bat_custom_sub_color",
            CUSTOM_LOGO: "bat_custom_logo",
            BACKEND_DISABLED: "bat_backend_disabled",
            USE_CUSTOM_COLOR: "bat_use_custom_color"
        },
        // 预设主题：原5套双色渐变 + 新增10套小米SU7车漆主题（共15套）
        THEME_LIST: [
            // 0 紫粉
            {
                main: "#bd93f9",
                sub: "#FFAEB9",
                btnBg: "#bd93f9",
                gradient: "linear-gradient(90deg, #bd93f9, #FFAEB9)",
                name: "紫粉"
            },
            // 1 青蓝
            {
                main: "#8be9fd",
                sub: "#5cdbd3",
                btnBg: "#8be9fd",
                gradient: "linear-gradient(90deg, #8be9fd, #5cdbd3)",
                name: "青蓝"
            },
            // 2 橙红
            {
                main: "#ff8787",
                sub: "#ff5555",
                btnBg: "#ffb86c",
                gradient: "linear-gradient(90deg, #ffb86c, #ff5555)",
                name: "橙红"
            },
            // 3 翠绿
            {
                main: "#50fa7b",
                sub: "#9ACD32",
                btnBg: "#50fa7b",
                gradient: "linear-gradient(90deg, #50fa7b, #9ACD32)",
                name: "翠绿"
            },
            // 4 深空灰
            {
                main: "#6272a4",
                sub: "#44475a",
                btnBg: "#6272a4",
                gradient: "linear-gradient(90deg, #6272a4, #282840)",
                name: "深空灰"
            },
            // ========== 新增小米SU7车漆10套主题（5~14索引） ==========
            // 5 卡布里蓝
            {
                main: "#4298E8",
                sub: "#82C8F0",
                btnBg: "#4298E8",
                gradient: "linear-gradient(90deg, #2A68B8, #82C8F0)",
                name: "小米·卡布里蓝"
            },
            // 6 赤霞红
            {
                main: "#D82E2E",
                sub: "#FF9446",
                btnBg: "#D82E2E",
                gradient: "linear-gradient(90deg, #A81C1C, #FF9446)",
                name: "小米·赤霞红"
            },
            // 7 靛石绿
            {
                main: "#285948",
                sub: "#4E9985",
                btnBg: "#285948",
                gradient: "linear-gradient(90deg, #1A382E, #4E9985)",
                name: "小米·靛石绿"
            },
            // 8 雅灰
            {
                main: "#94989C",
                sub: "#C2C6CA",
                btnBg: "#94989C",
                gradient: "linear-gradient(90deg, #6E7276, #C2C6CA)",
                name: "小米·雅灰"
            },
            // 9 流金粉
            {
                main: "#D9B8B8",
                sub: "#F2D2D2",
                btnBg: "#D9B8B8",
                gradient: "linear-gradient(90deg, #C89A9A, #F2E0E0)",
                name: "小米·流金粉"
            },
            // 10 霞光紫
            {
                main: "#7A57A5",
                sub: "#C8A8E0",
                btnBg: "#7A57A5",
                gradient: "linear-gradient(90deg, #5A3A78, #C8A8E0)",
                name: "小米·霞光紫"
            },
            // 11 璀璨洋红
            {
                main: "#D03A8C",
                sub: "#FF88C2",
                btnBg: "#D03A8C",
                gradient: "linear-gradient(90deg, #A62A6E, #FF88C2)",
                name: "小米·璀璨洋红"
            },
            // 12 珍珠白
            {
                main: "#E8E8E8",
                sub: "#FFFFFF",
                btnBg: "#E8E8E8",
                gradient: "linear-gradient(90deg, #D0D0D0, #FFFFFF)",
                name: "小米·珍珠白"
            },
            // 13 曜石黑
            {
                main: "#1A1A1A",
                sub: "#404040",
                btnBg: "#303030",
                gradient: "linear-gradient(90deg, #0A0A0A, #404040)",
                name: "小米·曜石黑"
            },
            // 14 熔岩橙
            {
                main: "#E65C24",
                sub: "#FFB060",
                btnBg: "#E65C24",
                gradient: "linear-gradient(90deg, #C04818, #FFB060)",
                name: "小米·熔岩橙"
            }
        ],
        // 系统sysfs文件路径【混合版：ADSP 类原生 + 高负载 restrict-only 降级】
        SYS_PATHS: {
            BATTERY_CTRL: "/sys/class/power_supply/battery/charging_enabled",
            // 高通U60 Pro专用直供电控制节点（替换原单一路径bypass_enable）
            BYPASS_QCOM: {
                RESTRICT_CHG: "/sys/class/qcom-battery/restrict_chg",
                RESTRICT_CUR: "/sys/class/qcom-battery/restrict_cur",
                ZTE_ADSP_STATE: "/sys/class/qcom-battery/zte_adsp_chg_state_debug"
            },
            BATTERY: {
                CAPACITY: "/sys/class/power_supply/battery/capacity",
                STATUS: "/sys/class/power_supply/battery/status",
                TEMP: "/sys/class/power_supply/battery/temp",
                VOLTAGE: "/sys/class/power_supply/battery/voltage_now",
                CURRENT: "/sys/class/power_supply/battery/current_now",
                TECH: "/sys/class/power_supply/battery/technology",
                // 电池健康度相关节点（µAh）
                CHARGE_FULL: "/sys/class/power_supply/battery/charge_full",
                CHARGE_FULL_DESIGN: "/sys/class/power_supply/battery/charge_full_design",
                // 备用电量节点（Linux下不同固件路径不同，多路径自动探测）
                CAPACITY_ALT: [
                    "/sys/class/power_supply/bms/capacity",
                    "/sys/class/power_supply/main/capacity",
                    "/sys/class/power_supply/dc/capacity",
                    "/sys/class/power_supply/battery/fg_capacity",
                    "/sys/class/power_supply/battery/soc",
                    "/sys/class/qcom-battery/capacity"
                ]
            },
            // 充电器/USB输入信息：不同固件节点可能不同，所以多路径自动读取
            CHARGER: {
                VOLTAGE: [
                    "/sys/class/power_supply/usb/voltage_now",
                    "/sys/class/power_supply/usb/input_voltage_now",
                    "/sys/class/power_supply/usbpd/voltage_now",
                    "/sys/class/power_supply/dc/voltage_now",
                    "/sys/class/power_supply/main/voltage_now"
                ],
                CURRENT: [
                    "/sys/class/power_supply/usb/current_now",
                    "/sys/class/power_supply/usb/input_current_now",
                    "/sys/class/power_supply/usbpd/current_now",
                    "/sys/class/power_supply/dc/current_now",
                    "/sys/class/power_supply/main/current_now"
                ],
                POWER: [
                    "/sys/class/power_supply/usb/power_now",
                    "/sys/class/power_supply/usb/input_power_now",
                    "/sys/class/power_supply/usbpd/power_now",
                    "/sys/class/power_supply/dc/power_now",
                    "/sys/class/power_supply/main/power_now"
                ],
                ONLINE: [
                    "/sys/class/power_supply/usb/online",
                    "/sys/class/power_supply/usbpd/online",
                    "/sys/class/power_supply/dc/online",
                    "/sys/class/power_supply/main/online"
                ]
            },
            CPU_TEMP: [
                "/sys/class/thermal/thermal_zone0/temp",
                "/sys/class/thermal/thermal_zone1/temp",
                "/sys/class/thermal/thermal_zone2/temp",
                "/sys/class/thermal/thermal_zone3/temp",
                "/sys/class/thermal/thermal_zone4/temp",
                "/sys/devices/virtual/thermal/thermal_zone0/temp",
                "/sys/devices/virtual/thermal/thermal_zone1/temp",
                "/sys/class/thermal/thermal_zone5/temp",
                "/sys/class/hwmon/hwmon0/temp1_input",
                "/sys/class/hwmon/hwmon1/temp1_input",
                "/sys/class/hwmon/hwmon2/temp1_input",
                "/sys/class/thermal/thermal_zone7/temp",
                "/sys/devices/virtual/thermal/thermal_zone9/temp",
                "/sys/class/thermal/thermal_zone10/temp"
            ]
        },
        // 后台监控插件路径【统一标准目录 /data/plugins】
        PLUGIN: {
            // 【5.69新增·充电限流】自定义充电电流上限（restrict_cur），
            // conf 增 charge_cur 字段（µA）；500~5000mA 由前端 clamp；
            // 关闭时前端立即清节点并从 conf 删除字段，恢复原厂不限流行为
            // 【6.15】版本号随显示口径修复升级：v614→v615。本次仅改前端显示
            // 判定（充电器带载铁证），后台脚本无改动，但版本号统一管理
            // 【6.32】版本号随面板瘦身升级：v624→v625。维护按钮缩小 + 开关行压缩 + 数据标签跟主题
            // 【6.30】版本号随 UI 美化升级：v623→v624。胶囊卡片质感 + 标题跟主题 + 数值分色
            // 【6.16】版本号随折叠开关上移升级：v615→v616。折叠开关移至标题栏
            // 行内（🔋标题+⚙️工具栏 同行，紧凑胶囊样式），点标题栏即可直接
            // 展开/收起监控面板；工具栏面板尾部旧开关容器删除，交互逻辑不变
            // 【6.17修复】①去毛玻璃：折叠开关胶囊改纯色背景，修复6.16实机
            // backdrop-filter把同排标题/按钮文字渲染发虚的问题；②单行布局：
            // 标题行改nowrap，🔋标题+⚙️工具栏+折叠开关固定同一排不换行；
            // ③胶囊进一步压缩（gap5/padding3x9/纯箭头▾▴），文字更省宽度
            BACKEND_VERSION: "20261011-session-v626",
            ROOT: "/data/plugins",
            DIR: "/data/plugins/battery_monitor",
            BIN: "/data/plugins/battery_monitor/battery_monitor",
            CONF: "/data/plugins/battery_monitor/battery_monitor.conf",
            STATE: "/data/plugins/battery_monitor/bypass_latch.state",
            LOG: "/data/plugins/battery_monitor/monitor.log",
            PID: "/data/plugins/battery_monitor/monitor.pid",
            WATCHDOG_BIN: "/data/plugins/battery_monitor/battery_monitor_watchdog",
            WATCHDOG_PID: "/data/plugins/battery_monitor/watchdog.pid",
            WATCHDOG_LOG: "/data/plugins/battery_monitor/watchdog.log",
            WATCHDOG_START: "/data/plugins/battery_monitor/start_watchdog.sh",
            SERVICE_NAME: "battery_monitor",
            BOOT_SCRIPT: "/sdcard/ufi_tools_boot.sh"
        },
        // 电池状态文字&配色映射
        // 【6.21】模式图标表（圆环状态与标题栏徽章共用，保证两处图标完全一致）
        MODE_ICON: {
            "s-byp":  "🔌",   // 混合直供（直供电，插着电直接供电）
            "s-chg":  "⚡",   // 充电中（正在往电池里充电）
            "s-stop": "⛔",   // 已停充 / 停充保护
            "s-dis":  "🪫",   // 放电中
            "s-full": "✅",   // 已充满
            "s-load": "🔋",   // 电池供电中（退直供）
            "s-low":  "⚠️",   // 低电量
            "s-idle": "💤"    // 未充电
        },
        STATUS_MAP: {
            Charging: { text: "充电中", color: "#50fa7b", icon: "⚡", cls: "s-chg" },
            Discharging: { text: "放电中", color: "#ffb86c", icon: "🪫", cls: "s-dis" },
            Full: { text: "已充满", color: "#8be9fd", icon: "✅", cls: "s-full" },
            "Not charging": { text: "未充电", color: "#b4bad0", icon: "💤", cls: "s-idle" },
            Unknown: { text: "未知", color: "#bd93f9", icon: "❓", cls: "s-idle" }
        }
    };
    // ====================== 统一工具模块 ======================
    const StorageUtil = {
        get(key, def = "") {
            try {
                const val = localStorage.getItem(key);
                return val === null ? def : val;
            } catch {
                return def;
            }
        },
        set(key, val) {
            try {
                localStorage.setItem(key, val);
                return true;
            } catch {
                return false;
            }
        },
        remove(key) {
            try {
                localStorage.removeItem(key);
                return true;
            } catch {
                return false;
            }
        }
    };
    const DomUtil = {
        cache: new Map(),
        get(id) {
            if (this.cache.has(id)) return this.cache.get(id);
            const el = document.getElementById(id);
            if (el) this.cache.set(id, el);
            return el;
        },
        clearCache() { this.cache.clear(); }
    };
    const ColorUtil = {
        batteryLevel(lv) {
            if (lv <= 5) return "#ff5555";
            if (lv <= 20) return "#ff8787";
            if (lv <= 40) return "#ffb86c";
            if (lv <= 60) return "#e6e05e";
            if (lv <= 80) return "#8be9fd";
            return "#50fa7b";
        },
        batteryTemp(c) {
            if (c <= 25) return "#00C78C";
            if (c <= 35) return "#9ACD32";
            if (c <= 45) return "#FF8C00";
            return "#DC143C";
        },
        cpuTemp(c) {
            if (c <= 25) return "#50fa7b";
            if (c <= 35) return "#ffb86c";
            return "#ff5555";
        }
    };
    const NumUtil = {
        safeInt(val, fallback = 0) {
            const num = parseInt(String(val).trim(), 10);
            return isNaN(num) ? fallback : num;
        },
        safeFloat(val, fix = 2) {
            const num = parseFloat(String(val).trim());
            return isNaN(num) ? 0 : Number(num.toFixed(fix));
        },
        clamp(val, min, max) {
            return Math.max(min, Math.min(max, val));
        }
    };
    // 主题工具类（支持自定义三色渐变）
    const ThemeUtil = {
        // 获取当前生效主题配置
        getCurrentTheme() {
            const useCustom = StorageUtil.get(CONFIG.STORAGE_KEYS.USE_CUSTOM_COLOR, "0") === "1";
            const customMain = StorageUtil.get(CONFIG.STORAGE_KEYS.CUSTOM_MAIN_COLOR, "#bd93f9");
            const customMid = StorageUtil.get(CONFIG.STORAGE_KEYS.CUSTOM_MID_COLOR, "#ffffff");
            const customSub = StorageUtil.get(CONFIG.STORAGE_KEYS.CUSTOM_SUB_COLOR, "#FFAEB9");
            if (useCustom) {
                // 自定义三色渐变
                return {
                    main: customMain,
                    mid: customMid,
                    sub: customSub,
                    btnBg: `linear-gradient(90deg, ${customMain}, ${customMid}, ${customSub})`,
                    gradient: `linear-gradient(90deg, ${customMain}, ${customMid}, ${customSub})`,
                    name: "自定义三色"
                };
            }
            const idx = NumUtil.safeInt(StorageUtil.get(CONFIG.STORAGE_KEYS.THEME_INDEX, "0"), 0);
            const safeIdx = NumUtil.clamp(idx, 0, CONFIG.THEME_LIST.length - 1);
            const base = CONFIG.THEME_LIST[safeIdx];
            return {
                ...base,
                mid: "#ffffff"
            };
        },
        // 切换预设主题，关闭自定义三色
        nextThemeIndex() {
            const oldIdx = NumUtil.safeInt(StorageUtil.get(CONFIG.STORAGE_KEYS.THEME_INDEX, "0"), 0);
            const newIdx = (oldIdx + 1) % CONFIG.THEME_LIST.length;
            StorageUtil.set(CONFIG.STORAGE_KEYS.THEME_INDEX, newIdx);
            StorageUtil.set(CONFIG.STORAGE_KEYS.USE_CUSTOM_COLOR, "0");
            return newIdx;
        },
        // 保存三色自定义颜色
        setCustomThreeColor(mainHex, midHex, subHex) {
            StorageUtil.set(CONFIG.STORAGE_KEYS.CUSTOM_MAIN_COLOR, mainHex);
            StorageUtil.set(CONFIG.STORAGE_KEYS.CUSTOM_MID_COLOR, midHex);
            StorageUtil.set(CONFIG.STORAGE_KEYS.CUSTOM_SUB_COLOR, subHex);
            StorageUtil.set(CONFIG.STORAGE_KEYS.USE_CUSTOM_COLOR, "1");
        },
        // 颜色提亮辅助
        lightenColor(hex, percent) {
            hex = hex.replace("#", "");
            const r = parseInt(hex.substr(0,2),16);
            const g = parseInt(hex.substr(2,2),16);
            const b = parseInt(hex.substr(4,2),16);
            const newR = Math.min(255, Math.floor(r + (255 - r) * percent / 100));
            const newG = Math.min(255, Math.floor(g + (255 - g) * percent / 100));
            const newB = Math.min(255, Math.floor(b + (255 - b) * percent / 100));
            return `#${newR.toString(16).padStart(2,"0")}${newG.toString(16).padStart(2,"0")}${newB.toString(16).padStart(2,"0")}`;
        },
        // 全局应用渐变（【6.18】改为写 CSS 变量，整卡一键换肤）
        applyGlobalTheme() {
            const th = this.getCurrentTheme();
            const root = document.getElementById("BATTERY_DISPLAY");
            if (root) {
                root.style.setProperty("--th-main", th.main);
                root.style.setProperty("--th-mid", th.mid || "#ffffff");
                root.style.setProperty("--th-sub", th.sub);
                root.style.setProperty(
                    "--th-grad",
                    `linear-gradient(100deg,${th.main},${th.mid || "#ffffff"},${th.sub})`
                );
                // 发光色取主色 RGB
                const rgb = this.hexToRgb(th.main);
                if (rgb) root.style.setProperty("--th-glow", `${rgb.r},${rgb.g},${rgb.b}`);
                // 【6.30】分组标题专用色：跟随主题，但暗色主题（曜石黑/深空灰等）
                //   在深底上会看不见，按相对亮度自动提亮，保证始终可读
                const mainHex = String(th.main || "#bd93f9");
                const hh = mainHex.replace("#", "");
                let lum = 0.5;
                if (hh.length >= 6) {
                    const lr = parseInt(hh.substr(0, 2), 16) / 255;
                    const lg = parseInt(hh.substr(2, 2), 16) / 255;
                    const lb = parseInt(hh.substr(4, 2), 16) / 255;
                    lum = 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
                }
                root.style.setProperty(
                    "--th-title",
                    lum < 0.42 ? this.lightenColor(mainHex, 62) : mainHex
                );
            }
            // 同步环形SVG三色渐变
            const stop1 = DomUtil.get("ringStop1");
            const stop2 = DomUtil.get("ringStop2");
            const stop3 = DomUtil.get("ringStop3");
            if(stop1 && stop2 && stop3){
                stop1.setAttribute("stop-color", th.main);
                stop2.setAttribute("stop-color", th.mid || "#ffffff");
                stop3.setAttribute("stop-color", th.sub);
            }
            // SVG两行设备文字（SVG 内 <text> 不支持 CSS 变量渐变裁切，仍需直接设色）
            const line1 = DomUtil.get("device_line1");
            if(line1) line1.setAttribute("fill", th.main);
            const line2 = DomUtil.get("device_line2");
            if(line2) line2.setAttribute("fill", th.sub);
            // 环形中心百分比用 SVG 渐变，同步 stop 即可（无需额外处理）
        },
        // 【6.18新增】hex 转 rgb 分量，用于构造 rgba() 发光色
        hexToRgb(hex) {
            if (typeof hex !== "string") return null;
            let h = hex.replace("#", "").trim();
            if (h.length === 3) {
                h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
            }
            if (h.length !== 6) return null;
            const r = parseInt(h.slice(0, 2), 16);
            const g = parseInt(h.slice(2, 4), 16);
            const b = parseInt(h.slice(4, 6), 16);
            if ([r, g, b].some(v => isNaN(v))) return null;
            return { r, g, b };
        }
    };
    // ====================== 持久化本地数据读取 ======================
    let deviceLine1 = StorageUtil.get(CONFIG.STORAGE_KEYS.LINE1, "中 兴");
    let deviceLine2 = StorageUtil.get(CONFIG.STORAGE_KEYS.LINE2, "U60 PRO");
    let chargeLimitSwitch = StorageUtil.get(CONFIG.STORAGE_KEYS.CHARGE_LIMIT_SW, "1") === "1";
    let chargeLimitValue = NumUtil.safeInt(StorageUtil.get(CONFIG.STORAGE_KEYS.CHARGE_LIMIT_VAL, CONFIG.DEFAULT_CHARGE_LIMIT));
    chargeLimitValue = NumUtil.clamp(chargeLimitValue, CONFIG.LIMIT_MIN, CONFIG.LIMIT_MAX);
    // 【5.56新增】恢复回差可调值
    let chargeRecoverValue = NumUtil.safeInt(StorageUtil.get(CONFIG.STORAGE_KEYS.CHARGE_RECOVER_VAL, CONFIG.CHARGE_RECOVER_OFFSET));
    chargeRecoverValue = NumUtil.clamp(chargeRecoverValue, CONFIG.RECOVER_MIN, CONFIG.RECOVER_MAX);
    // 【5.69新增】充电限流：默认关闭；开启时恢复充电走 restrict_chg=1+restrict_cur=设定值
    let chgCurSwitch = StorageUtil.get(CONFIG.STORAGE_KEYS.CHG_CUR_SW, "0") === "1";
    let chgCurValue = NumUtil.safeInt(StorageUtil.get(CONFIG.STORAGE_KEYS.CHG_CUR_VAL, CONFIG.CHG_CUR_DEFAULT));
    chgCurValue = NumUtil.clamp(chgCurValue, CONFIG.CHG_CUR_MIN, CONFIG.CHG_CUR_MAX);
    let bypassPowerSwitch = StorageUtil.get(CONFIG.STORAGE_KEYS.BYPASS_POWER_SW, "0") === "1";
    let bypassPowerActive = bypassPowerSwitch;
    let autoBypassSwitch = StorageUtil.get(CONFIG.STORAGE_KEYS.AUTO_BYPASS_SW, "1") === "1";
    let backendDisabled =
        StorageUtil.get(
            CONFIG.STORAGE_KEYS.BACKEND_DISABLED,
            "0"
        ) === "1";

    let peakData = {
        temp: NumUtil.safeFloat(StorageUtil.get(CONFIG.STORAGE_KEYS.PEAK_TEMP, "30"), 1),
        power: NumUtil.safeFloat(StorageUtil.get(CONFIG.STORAGE_KEYS.PEAK_POWER, "0")),
        curr: NumUtil.safeInt(StorageUtil.get(CONFIG.STORAGE_KEYS.PEAK_CURR, "0"))
    };
    let alertLock = { temp: false, lowBat: false };
    let chargeCtrlLock = false;
    let bypassCtrlLock = false;
    let bypassDisplayActive = bypassPowerActive;
    let bypassDisplayText = "";
    let bypassEtaText = "";
    // 【6.09新增】单独充电保护停充状态标志：restrict生效但非直供
    let restrictOnlyActive = false;
    // 【5.68新增】后台高负载退出标志：直供开着但临时用电池扛负载，中央显示"电池供电中"
    let bypassLoadExit = false;
    // 充满预估/续航预估时间文本刷新节流（15秒），避免数字频繁跳动
    let lastEtaUpdateTime = 0;
    // 直供状态刷新计数器：降低 root 调用频率，每 2 轮（约 2s）刷新一次。
    let bypassRefreshCounter = 0;
    // 设备名称长度校验与HTML危险字符清理
    function checkText(str, max, label) {
        const cleaned = String(str == null ? "" : str)
            .replace(/[<>&"']/g, "")
            .trim();

        const chars = Array.from(cleaned);

        if (chars.length > max) {
            alert(`${label} 超出限制，最多 ${max} 字符`);
            return chars.slice(0, max).join("");
        }

        return cleaned;
    }

    // U60 5.2.2 initial device name sanitize
    deviceLine1 = checkText(
        deviceLine1,
        CONFIG.MAX_LINE1,
        "第一行设备名"
    );

    deviceLine2 = checkText(
        deviceLine2,
        CONFIG.MAX_LINE2,
        "第二行设备名"
    );

    StorageUtil.set(CONFIG.STORAGE_KEYS.LINE1, deviceLine1);
    StorageUtil.set(CONFIG.STORAGE_KEYS.LINE2, deviceLine2);

    // ====================== 【混合直供Shell命令封装】 ======================
    // 默认使用 ADSP + restrict；后台检测到高负载放电时自动降级为 restrict-only。
    const enableBypassShell = `
fail() {
  echo "ERR $*"
  exit 1
}

write_required() {
  path="$1"
  val="$2"
  name="$3"

  [ -e "$path" ] ||
    fail "$name missing: $path"

  echo "$val" > "$path" 2>/dev/null ||
    fail "$name write failed: $path"
}

write_optional() {
  path="$1"
  val="$2"
  name="$3"

  [ -e "$path" ] || return 0

  echo "$val" > "$path" 2>/dev/null ||
    echo "WARN $name write failed: $path"
}

get_input_online() {
  for path in \
    /sys/class/power_supply/usb/online \
    /sys/class/power_supply/usbpd/online \
    /sys/class/power_supply/dc/online \
    /sys/class/power_supply/main/online
  do
    [ -e "$path" ] || continue

    value="$(cat "$path" 2>/dev/null)"

    if [ "$value" = "1" ]; then
      echo 1
      return 0
    fi
  done

  echo 0
}

abs_current() {
  value="$1"

  case "$value" in
    ''|*[!0-9-]*)
      echo 999999999
      return
      ;;
  esac

  if [ "$value" -lt 0 ] 2>/dev/null; then
    echo $((0 - value))
  else
    echo "$value"
  fi
}

input_online="$(get_input_online)"
battery_status="$(cat ${CONFIG.SYS_PATHS.BATTERY.STATUS} 2>/dev/null)"
battery_current="$(cat ${CONFIG.SYS_PATHS.BATTERY.CURRENT} 2>/dev/null)"
battery_abs="$(abs_current "$battery_current")"

[ "$input_online" = "1" ] ||
  fail "input power offline"

if [ "$battery_status" = "Discharging" ] &&
   [ "$battery_abs" -ge 500000 ] 2>/dev/null; then
  fail "high load detected, bypass refused"
fi

write_optional ${CONFIG.SYS_PATHS.BYPASS_QCOM.ZTE_ADSP_STATE} 2 zte_adsp_state
write_required ${CONFIG.SYS_PATHS.BYPASS_QCOM.RESTRICT_CUR} 0 restrict_cur
write_required ${CONFIG.SYS_PATHS.BYPASS_QCOM.RESTRICT_CHG} 1 restrict_chg
    `;

    const autoEnableBypassShell = `
fail() {
  echo "ERR $*"
  exit 1
}

write_required() {
  path="$1"
  val="$2"
  name="$3"

  [ -e "$path" ] ||
    fail "$name missing: $path"

  echo "$val" > "$path" 2>/dev/null ||
    fail "$name write failed: $path"
}

write_optional() {
  path="$1"
  val="$2"
  name="$3"

  [ -e "$path" ] || return 0

  echo "$val" > "$path" 2>/dev/null ||
    echo "WARN $name write failed: $path"
}

get_input_online() {
  for path in \
    /sys/class/power_supply/usb/online \
    /sys/class/power_supply/usbpd/online \
    /sys/class/power_supply/dc/online \
    /sys/class/power_supply/main/online
  do
    [ -e "$path" ] || continue

    value="$(cat "$path" 2>/dev/null)"

    if [ "$value" = "1" ]; then
      echo 1
      return 0
    fi
  done

  echo 0
}

abs_current() {
  value="$1"

  case "$value" in
    ''|*[!0-9-]*)
      echo 999999999
      return
      ;;
  esac

  if [ "$value" -lt 0 ] 2>/dev/null; then
    echo $((0 - value))
  else
    echo "$value"
  fi
}

i=0

while [ "$i" -lt 15 ]; do
  input_online="$(get_input_online)"
  battery_status="$(cat ${CONFIG.SYS_PATHS.BATTERY.STATUS} 2>/dev/null)"
  battery_current="$(cat ${CONFIG.SYS_PATHS.BATTERY.CURRENT} 2>/dev/null)"
  battery_abs="$(abs_current "$battery_current")"

  [ "$input_online" = "1" ] ||
    fail "input power offline"

  if [ "$battery_status" = "Discharging" ] &&
     [ "$battery_abs" -ge 500000 ] 2>/dev/null; then
    fail "high load detected, bypass refused"
  fi

  write_optional ${CONFIG.SYS_PATHS.BYPASS_QCOM.ZTE_ADSP_STATE} 2 zte_adsp_state
  write_required ${CONFIG.SYS_PATHS.BYPASS_QCOM.RESTRICT_CUR} 0 restrict_cur
  write_required ${CONFIG.SYS_PATHS.BYPASS_QCOM.RESTRICT_CHG} 1 restrict_chg

  i=$((i + 1))
  sleep 1
done
    `;

    // 关闭直供电恢复普通充电参数
    // 【5.69改造】充电限流开启时恢复为 restrict_chg=1+restrict_cur=设定值（µA）；
    //             关闭时保持5.68原行为（restrict_chg=0+1000000，原厂不限流）
    const disableBypassShell = `
fail() { echo "ERR $*"; exit 1; }
write_required() {
    path="$1"; val="$2"; name="$3"
    [ -e "$path" ] || fail "$name missing: $path"
    echo "$val" > "$path" 2>/dev/null || fail "$name write failed: $path"
}
write_optional() {
    path="$1"; val="$2"; name="$3"
    [ -e "$path" ] || return 0
    echo "$val" > "$path" 2>/dev/null || echo "WARN $name write failed: $path"
}
write_required ${CONFIG.SYS_PATHS.BYPASS_QCOM.RESTRICT_CHG} ${chgCurSwitch ? "1" : "0"} restrict_chg
write_required ${CONFIG.SYS_PATHS.BYPASS_QCOM.RESTRICT_CUR} ${chgCurSwitch ? chgCurValue * 1000 : 1000000} restrict_cur
write_optional ${CONFIG.SYS_PATHS.BYPASS_QCOM.ZTE_ADSP_STATE} 0 zte_adsp_state
# 【5.60加固】关闭直供时同步恢复充电开关：不依赖后台进程补写，
# 消除"直供已关但充电开关仍为0"的空窗；若充电保护在生效，后台2秒内会按保护逻辑重新接管
write_optional /sys/class/power_supply/battery/charging_enabled 1 charging_enabled
write_optional /sys/class/power_supply/charger_zte/charge_enable 1 charge_enable
`;
    // 读取当前直供电状态，判断是否开启
    const readBypassStatusShell = `
readv() {
  key="$1"
  path="$2"

  if [ -e "$path" ]; then
    val="$(cat "$path" 2>/dev/null | tr -d '\\r\\n')"
    printf '%s=%s\\n' "$key" "$val"
  else
    printf '%s=NA\\n' "$key"
  fi
}

read_input_online() {
  for path in \
    /sys/class/power_supply/usb/online \
    /sys/class/power_supply/usbpd/online \
    /sys/class/power_supply/dc/online \
    /sys/class/power_supply/main/online
  do
    [ -e "$path" ] || continue

    val="$(cat "$path" 2>/dev/null | tr -d '\\r\\n')"

    if [ "$val" = "1" ]; then
      printf 'usb_online=1\\n'
      return 0
    fi
  done

  printf 'usb_online=0\\n'
}

readv rchg ${CONFIG.SYS_PATHS.BYPASS_QCOM.RESTRICT_CHG}
readv rcur ${CONFIG.SYS_PATHS.BYPASS_QCOM.RESTRICT_CUR}
readv adsp ${CONFIG.SYS_PATHS.BYPASS_QCOM.ZTE_ADSP_STATE}
readv bat_current ${CONFIG.SYS_PATHS.BATTERY.CURRENT}
readv bat_status ${CONFIG.SYS_PATHS.BATTERY.STATUS}
# 【6.14新增】断充铁证字段：与后台ses_bypass_on三铁证口径完全同源，
# 供前端把"半直供驻留"(充电器带载、电池休眠)显示为混合直供而非停充
readv chg_en ${CONFIG.SYS_PATHS.BATTERY_CTRL}
readv chg_en_zte /sys/class/power_supply/charger_zte/charge_enable
readv usb_current /sys/class/power_supply/usb/current_now
read_input_online
# 【5.68新增】后台高负载退出标志（state文件kv格式），供前端显示"电池供电中"
# 注：shell默认值写法（美元花括号）会与JS模板字符串插值冲突，故用 [ -n ] 判空替代
if [ -f ${CONFIG.PLUGIN.STATE} ]; then
  load_exit_val="$(grep '^load_exit=' ${CONFIG.PLUGIN.STATE} 2>/dev/null | tail -n1 | cut -d= -f2 | tr -d '[:space:]')"
  [ -n "$load_exit_val" ] || load_exit_val=0
  printf 'load_exit=%s\\n' "$load_exit_val"
else
  printf 'load_exit=0\\n'
fi
    `;

    // 解析shell返回的kv字符串
    function parseKv(text) {
        const out = {};
        String(text || '').split('\n').forEach(line => {
            const i = line.indexOf('=');
            if (i > 0) out[line.slice(0, i).trim()] = line.slice(i + 1).trim();
        });
        return out;
    }
    // 判断当前是否处于直供电模式
    async function getCurrentBypassState() {
        const detail = await getBypassStateDetail();
        return detail.strictActive;
    }
    async function getBypassStateDetail() {
        const res = await runShellWithRoot(readBypassStatusShell, 5000);
        if (!res.success) return { strictActive: false, qcomActive: false, reason: "read_failed" };
        const kv = parseKv(res.content);
        const rchg = kv.rchg;
        const rcur = kv.rcur;
        const adsp = kv.adsp;
        const batteryUA = Number(kv.bat_current);
        const usbOnline = Number(kv.usb_online);
        const batStatus = kv.bat_status || "";
        const usbOnlineOk = usbOnline === 1;
        const notDischarging = batStatus !== "Discharging";
        const currentLowParticipation = !isNaN(batteryUA) && Math.abs(batteryUA) <= 500000;
        const qcomActive = rchg === "1" && rcur === "0";
        const nativeLikeActive = adsp === "2";
        const adspAvailable = adsp !== "NA";
        const adspOk = !adspAvailable || adsp === "2";
        // 【6.15新增】充电器实际带载铁证：online读数在某些固件不可靠(内部路径
        // 恒1/残留)，直供的物理本质是充电器在输出电流；0输出(拔线/输入挂起)
        // 时无论节点标志如何都不存在直供——与后台积分的usb_i>0前提对齐
        // 【6.15修复】displayActive补充电器带载铁证：restrict持有+online误报/
        // 纯停充无输出(usbI=0)时原判定为true，会抢在ironBypass/restrictOnly
        // 之前把"停充保护中"或拔线状态显示成"混合直供"(模拟实测踩中)
        const usbI = Number(kv.usb_current);
        const chargerSupplying = usbOnlineOk && !isNaN(usbI) && usbI > 0;
        const displayActive = qcomActive && chargerSupplying && notDischarging;
        // 【5.68新增】后台高负载退出标志：直供因负载暂时退出、电池放电扛负载中
        const loadExit = kv.load_exit === "1" && usbOnlineOk;
        // 【6.14新增】断充铁证半直供：充电头有输出+充电路径被断，与后台
        // ses_bypass_on三铁证口径完全同源(chg_en=0/chg_en_zte=0/restrict持有)。
        // 该状态下充电头输出必全进设备=物理直供，显示为混合直供而非停充；
        // 覆盖qcom=false场景(限流落节点rcur=限流值+chg_en=0或反之)——6.13实测
        // 拔插线后半直供驻留被显示成"停充保护中"即此洞。正常充电(全=1)不命中。
        const ironBypass = !nativeLikeActive && chargerSupplying && notDischarging &&
            (kv.chg_en === "0" || kv.chg_en_zte === "0" || qcomActive);
        // 【6.09新增】单独充电保护停充状态：restrict生效但adsp≠2，非直供模式
        // 用于前端显示"停充保护中"而非"充电中"；【6.14】ironBypass优先排除防重叠
        // 【6.15】同步补充电器带载铁证：拔线后标志残留不显示"停充保护中"
        const restrictOnly = qcomActive && !nativeLikeActive && chargerSupplying && notDischarging && currentLowParticipation && !ironBypass;
        // 真实直供/低参与必须 USB 在线且电池没有进入放电；adsp 节点存在时还须为 2。
        // 【5.75修复】ADSP漂移兜底：restrict生效(rchg=1+rcur=0)且电池电流低参与
        // (≤500mA，与原strictActive同一标准)时，即便adsp≠2也判定为混合直供——
        // adsp被停充兜底踩回0的"半直供"状态若仍显示"restrict已写入"，
        // 用户会误以为直供没生效（5.75已在后台手动分支挂自愈，此处为显示兜底）
        // 【6.15修复】补充电器带载+非放电双重铁证：原判定只看restrict残留+电池
        // 低电流，拔线后标志残留窗口内电池轻载(<500mA)即误报"混合直供"、与
        // "放电中"来回跳(用户实测)；充电器0输出时物理上不存在直供
        const adspDrifted = qcomActive && !adspOk && currentLowParticipation && chargerSupplying && notDischarging;
        const strictActive = (displayActive && currentLowParticipation && adspOk && chargerSupplying) || adspDrifted;
        return {
            strictActive,
            qcomActive,
            nativeLikeActive,
            adsp,
            displayActive,
            loadExit,
            ironBypass,
            batteryUA,
            usbOnline,
            usbOnlineOk,
            batStatus,
            currentLowParticipation,
            restrictOnly
        };
    }

    // ====================== 渲染UI（新版双层渐变环形电量SVG + 容量条脉冲5s/流光3.8s动画） ======================
    const container = document.querySelector('.functions-container');
    const currentTh = ThemeUtil.getCurrentTheme();
    const customMainDef = StorageUtil.get(CONFIG.STORAGE_KEYS.CUSTOM_MAIN_COLOR, "#bd93f9");
    const customMidDef = StorageUtil.get(CONFIG.STORAGE_KEYS.CUSTOM_MID_COLOR, "#ffffff");
    const customSubDef = StorageUtil.get(CONFIG.STORAGE_KEYS.CUSTOM_SUB_COLOR, "#FFAEB9");
    container.insertAdjacentHTML("afterend", `
<style>
/* ================================================================
   【6.18 全新 UI】
   ① 全部图标改为内联 SVG，不再依赖 emoji 字体渲染
   ② 彻底移除 backdrop-filter（修 6.17 实机同排文字发虚问题）
   ③ 颜色全部走 CSS 变量，applyGlobalTheme 只改变量即可全局换肤
   ④ 折叠态由「当前模式」驱动配色：直供/停充/放电/充电 一眼可辨
   ================================================================ */
#BATTERY_DISPLAY{
    --th-main:#bd93f9;
    --th-mid:#ffffff;
    --th-sub:#FFAEB9;
    --th-grad:linear-gradient(100deg,#bd93f9,#ffffff,#FFAEB9);
    --th-glow:189,147,249;
    /* 模式色：默认中性灰，由 .s-xxx 类覆盖（见文件末尾状态色定义） */
    --bm-sc:#8b92ab;
    --bm-scr:139,146,171;
    --bm-ink:#eef0f8;
    --bm-ink2:#a8aec6;
    --bm-ink3:#b4bad0;   /* 【6.20】再提一档 */   /* 【6.19】原 #7a819d 对比度仅 3.93，实机看不清，提亮到 6.54 */
    --bm-ink4:#a8afc6;   /* 【6.20】再提一档 */   /* 【6.19】原 #585f7a 对比度仅 2.40，实机几乎看不见，提亮到 5.6~4.3 */
    --bm-line:rgba(255,255,255,.075);
    --bm-line2:rgba(255,255,255,.075);
    --bm-fill:rgba(10,13,22,.55);   /* 【6.20】原为几乎透明的白，背景一亮文字就被吃；改深色暗底后文字稳定清晰 */
    /* 【6.25】小卡片/胶囊统一主题色：底色与描边都取 --th-glow，
       换主题时整屏所有小卡片一起变色，不再有"灰黑孤岛" */
    --bm-card-bg:linear-gradient(158deg,rgba(var(--th-glow),.105),rgba(var(--th-glow),.032) 46%,rgba(10,13,22,.30) 100%),var(--bm-fill);
    --bm-card-line:rgba(var(--th-glow),.20);
    width:100%;margin-top:12px;
    font-family:-apple-system,"SF Pro Text","Noto Sans SC","PingFang SC",system-ui,sans-serif;
    -webkit-font-smoothing:antialiased;
    color:var(--bm-ink);
}
#BATTERY_DISPLAY *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
#BATTERY_DISPLAY .bm-card{
    position:relative;overflow:hidden;border-radius:18px;
    /* 【6.18】方案B：薄遮罩底，让宿主主题背景能透出来（原版同样是半透明）。
       注意：不能用实色渐变，否则会把背景完全遮住。 */
    background:
        radial-gradient(75% 46% at 102% -4%,rgba(var(--th-glow),.08),rgba(var(--th-glow),0) 62%),
        rgba(30,30,46,.55);
    border:1px solid var(--bm-line);
    box-shadow:0 16px 34px -22px rgba(0,0,0,.96),inset 0 1px 0 rgba(255,255,255,.06);
}
#BATTERY_DISPLAY .bm-card::before{
    content:"";position:absolute;top:0;left:18%;right:18%;height:1px;
    background:linear-gradient(90deg,transparent,rgba(var(--bm-scr),.75),rgba(var(--bm-scr),.2),transparent);
}

/* ============ 标题栏（常驻，折叠/展开都在） ============ */
#BATTERY_DISPLAY .bm-head{
    display:flex;align-items:center;gap:7px;
    padding:11px 12px 9px;position:relative;
}
#BATTERY_DISPLAY .bm-bar{
    width:3px;height:16px;border-radius:2px;flex-shrink:0;
    background:linear-gradient(180deg,var(--bm-sc),rgba(var(--bm-scr),.4));
    box-shadow:0 0 9px rgba(var(--bm-scr),.85);
    animation:bmBarPulse 2.4s ease-in-out infinite;
}
@keyframes bmBarPulse{
    0%,100%{opacity:.72;box-shadow:0 0 7px rgba(var(--bm-scr),.5)}
    50%{opacity:1;box-shadow:0 0 13px rgba(var(--bm-scr),1)}
}
#BATTERY_DISPLAY .bm-title{
    flex:1;min-width:0;font-size:12.5px;font-weight:800;letter-spacing:.4px;
    white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
    background:var(--th-grad);-webkit-background-clip:text;background-clip:text;color:transparent;
}
#BATTERY_DISPLAY .bm-badge{
    display:inline-flex;align-items:center;gap:4px;flex-shrink:0;
    font-size:9.5px;font-weight:800;letter-spacing:.3px;
    padding:3px 8px 3px 6px;border-radius:20px;
    color:var(--bm-sc);background:rgba(var(--bm-scr),.11);
    border:1px solid rgba(var(--bm-scr),.30);
    box-shadow:0 0 12px -5px rgba(var(--bm-scr),.9);
    white-space:nowrap;
}
#BATTERY_DISPLAY .bm-badge i{
    width:12px;height:12px;flex-shrink:0;
    display:inline-flex;align-items:center;justify-content:center;
    font-style:normal;font-size:11px;line-height:1;
    background:none;box-shadow:none;
}
#BATTERY_DISPLAY .bm-badge em{font-style:normal}
@keyframes bmBlink{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.3;transform:scale(.75)}}
#BATTERY_DISPLAY .bm-pct{
    flex-shrink:0;font-size:15px;font-weight:800;line-height:1;letter-spacing:-.7px;
    font-variant-numeric:tabular-nums;color:var(--bm-sc);
    text-shadow:0 0 12px rgba(var(--bm-scr),.55);
}
#BATTERY_DISPLAY .bm-pct i{font-style:normal;font-size:9.5px;font-weight:700;opacity:.85;margin-left:.5px}
#BATTERY_DISPLAY .bm-ico{
    width:25px;height:25px;flex-shrink:0;border-radius:8px;
    border:1px solid rgba(255,255,255,.11);background:rgba(8,10,18,.5);
    color:#a0a7c0;display:inline-flex;align-items:center;justify-content:center;
    cursor:pointer;transition:.18s;padding:0;margin:0;
}
#BATTERY_DISPLAY .bm-ico svg{width:12px;height:12px;display:block}
#BATTERY_DISPLAY .bm-ico:active{transform:scale(.93)}
#BATTERY_DISPLAY #toolbar_toggle{
    user-select:none;
}
#BATTERY_DISPLAY #toolbar_toggle[data-open="1"]{
    border-color:rgba(var(--bm-scr),.42);color:var(--bm-sc);
    background:rgba(var(--bm-scr),.13);
    box-shadow:0 0 11px -3px rgba(var(--bm-scr),.6);
}
/* 折叠按钮：collapseGen 注入的控件全部隐藏，只留自绘箭头 */
#BATTERY_DISPLAY #collapse_battery_btn{
    width:25px;height:25px;flex-shrink:0;border-radius:8px;
    border:1px solid rgba(255,255,255,.11);background:rgba(8,10,18,.5);
    display:inline-flex;align-items:center;justify-content:center;
    cursor:pointer;position:relative;margin:0;padding:0;
    transition:.18s;overflow:hidden;
}
/* 关键：注入的 label/span/input 全部塌陷成 0 尺寸并绝对定位，
   既保留真实 checkbox（点击转发依赖它），又完全不占布局 */
#BATTERY_DISPLAY #collapse_battery_btn > *{
    position:absolute !important;
    top:0 !important;left:0 !important;
    width:100% !important;height:100% !important;
    margin:0 !important;padding:0 !important;
    opacity:0 !important;
    font-size:0 !important;
    pointer-events:none !important;
}
#BATTERY_DISPLAY #collapse_battery_btn > input[type="checkbox"]{
    display:block !important;
}
#BATTERY_DISPLAY #collapse_battery_btn > label{
    display:block !important;
}
#BATTERY_DISPLAY #collapse_battery_btn::after{
    content:"";width:7px;height:7px;
    border-right:1.8px solid #a0a7c0;border-bottom:1.8px solid #a0a7c0;
    transform:translateY(-2px) rotate(45deg);
    transition:transform .22s;
}
#BATTERY_DISPLAY #collapse_battery_btn[data-state="open"]::after{
    transform:translateY(2px) rotate(-135deg);
    border-color:var(--bm-sc);
}
#BATTERY_DISPLAY #collapse_battery_btn:active{transform:scale(.93)}

/* ============ 顶部进度线（折叠时=电量条） ============ */
#BATTERY_DISPLAY .bm-prog{
    position:relative;height:2px;margin:0 12px;
    background:rgba(255,255,255,.05);border-radius:2px;overflow:hidden;
}
#BATTERY_DISPLAY .bm-prog b{
    display:block;height:100%;width:0%;border-radius:2px;
    background:linear-gradient(90deg,rgba(var(--bm-scr),.22),rgba(var(--bm-scr),.92));
    box-shadow:0 0 9px rgba(var(--bm-scr),.85);
    transition:width .5s cubic-bezier(.4,0,.2,1);
}

/* ============ 工具栏面板 ============ */
#BATTERY_DISPLAY #toolbar_panel{width:100%;padding:0 12px 2px;}
/* 【6.31】分区标题：间距收紧，字号微调 */
#BATTERY_DISPLAY .bm-tb-h{
    display:flex;align-items:center;gap:4px;margin:5px 0 4px;
    font-size:8.5px;font-weight:800;letter-spacing:.8px;color:var(--bm-ink3);
}
#BATTERY_DISPLAY .bm-tb-h b{
    width:3px;height:3px;border-radius:1px;background:var(--th-grad);
    box-shadow:0 0 5px rgba(var(--th-glow),.8);
}
#BATTERY_DISPLAY .bm-tb-h.dgr b{background:#ff8f8f;box-shadow:0 0 5px rgba(255,143,143,.8)}
/* 【6.31】按钮区：改 5 列等宽网格，图标上文字下，一行排完（原来换行成两行） */
#BATTERY_DISPLAY .bm-chips{
    display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px;
}
/* 【6.31】维护区：标题与按钮同排，省掉一整行标题高度 */
#BATTERY_DISPLAY .bm-maint{
    display:flex;align-items:center;gap:7px;margin-top:5px;
}
#BATTERY_DISPLAY .bm-maint .bm-tb-h{margin:0;flex-shrink:0;}
#BATTERY_DISPLAY .bm-maint .bm-chips{
    flex:1;grid-template-columns:repeat(2,minmax(0,1fr));
}
#BATTERY_DISPLAY #toolbar_panel button{
    display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2.5px;
    font-size:9.5px;font-weight:700;letter-spacing:0;line-height:1.1;
    padding:5px 1px 4px;border-radius:9px;cursor:pointer;
    border:1px solid rgba(var(--th-glow),.26);
    background:linear-gradient(165deg,rgba(var(--th-glow),.13),rgba(var(--th-glow),.045));
    color:#d3bdff;transition:.16s;font-family:inherit;
    box-shadow:inset 0 1px 0 rgba(255,255,255,.06);
    -webkit-appearance:none;appearance:none;
    min-width:0;overflow:hidden;white-space:nowrap;
}
#BATTERY_DISPLAY #toolbar_panel button svg{width:12px;height:12px;opacity:.95;flex-shrink:0}
#BATTERY_DISPLAY #toolbar_panel button:active{transform:scale(.94)}
/* 【6.32】维护按钮：从大胶囊改成小号胶囊（原来和常用操作一样大，太占位） */
#BATTERY_DISPLAY .bm-maint button{
    flex-direction:row;gap:3.5px;
    padding:3px 7px;font-size:9px;line-height:1.15;
    border-radius:7px;
    background:transparent;
    box-shadow:none;
}
#BATTERY_DISPLAY .bm-maint button svg{width:9px;height:9px;opacity:.88}
/* 维护按钮不再平分宽度，按内容自适应 */
#BATTERY_DISPLAY .bm-maint .bm-chips{
    flex:0 0 auto;display:flex;gap:5px;margin-left:auto;
}
#BATTERY_DISPLAY #clean_install_btn{
    border-color:rgba(255,201,140,.28) !important;
    background:linear-gradient(165deg,rgba(255,201,140,.13),rgba(255,201,140,.05)) !important;
    color:#ffd3a0 !important;
}
#BATTERY_DISPLAY #uninstall_backend_btn{
    border-color:rgba(255,143,143,.30) !important;
    background:linear-gradient(165deg,rgba(255,143,143,.14),rgba(255,143,143,.05)) !important;
    color:#ffa5a5 !important;
}
#BATTERY_DISPLAY #calibrate_battery_btn,
#BATTERY_DISPLAY #session_stats_btn{
    border-color:rgba(127,216,255,.28) !important;
    background:linear-gradient(165deg,rgba(127,216,255,.13),rgba(127,216,255,.05)) !important;
    color:#a5e6ff !important;
}

/* 取色器 */
/* 【6.31】取色器：行高压缩，色板做成圆形小圆点 */
#BATTERY_DISPLAY .bm-crow{
    /* 【6.26】主题色行文字跟主题色 */
    display:flex;align-items:center;gap:8px;padding:3.5px 0;min-height:23px;
    border-top:1px solid rgba(255,255,255,.032);
    font-size:9.5px;color:var(--th-title,var(--th-main));font-weight:600;opacity:.92;
}
#BATTERY_DISPLAY .bm-swatches{display:flex;gap:7px;align-items:center;margin-left:auto}
#BATTERY_DISPLAY .bm-swatches input[type="color"]{
    width:17px;height:17px;padding:0;border:1px solid rgba(255,255,255,.20);
    border-radius:50%;background:transparent;cursor:pointer;
    box-shadow:inset 0 0 0 1px rgba(0,0,0,.30),0 1px 4px rgba(0,0,0,.5);
    -webkit-appearance:none;appearance:none;flex-shrink:0;
}
#BATTERY_DISPLAY .bm-swatches input[type="color"]::-webkit-color-swatch-wrapper{padding:0}
#BATTERY_DISPLAY .bm-swatches input[type="color"]::-webkit-color-swatch{border:none;border-radius:50%}

/* 开关行（保留 capsule-toggle / capsule-track 结构） */
/* 【6.31】开关行：padding 8→5.5，最小高 28 */
/* 【6.32】开关行：padding 5.5→3.5，最小高 28→24，四行合计再省 16px */
#BATTERY_DISPLAY .capsule-toggle{
    display:flex;align-items:center;justify-content:space-between;gap:8px;
    width:100%;padding:3.5px 0;margin:0;min-height:24px;
    border-top:1px solid transparent;
    background-image:linear-gradient(90deg,transparent,rgba(255,255,255,.075) 12%,rgba(255,255,255,.075) 88%,transparent);
    background-size:100% 1px;background-repeat:no-repeat;background-position:top;
    /* 【6.26】开关行文字跟随主题色（--th-title 暗主题自动提亮保证可读） */
    font-size:9.5px;color:var(--th-title,var(--th-main));font-weight:600;cursor:pointer;
    position:relative;
}
#BATTERY_DISPLAY .capsule-toggle input[type="checkbox"]{
    position:absolute;opacity:0;width:0;height:0;pointer-events:none;
}
#BATTERY_DISPLAY .capsule-toggle .capsule-track{
    /* 【6.26】关闭态轨道带一层主题色，与开启态呼应 */
    width:28px;height:16px;border-radius:8px;flex-shrink:0;position:relative;
    background:rgba(var(--th-glow),.10);order:2;margin-left:auto;
    box-shadow:inset 0 1px 2px rgba(0,0,0,.55),inset 0 0 0 1px rgba(var(--th-glow),.14);
    transition:.24s;
}
#BATTERY_DISPLAY .capsule-toggle .capsule-track::after{
    content:"";position:absolute;top:2px;left:2px;width:12px;height:12px;border-radius:50%;
    background:linear-gradient(180deg,#fff,#dde0e9);
    box-shadow:0 1px 2.5px rgba(0,0,0,.55);transition:.24s;
}
#BATTERY_DISPLAY .capsule-toggle input:checked ~ .capsule-track{
    background:var(--th-grad);
    box-shadow:0 0 12px -2px rgba(var(--th-glow),.7),inset 0 1px 0 rgba(255,255,255,.28);
}
#BATTERY_DISPLAY .capsule-toggle input:checked ~ .capsule-track::after{
    transform:translateX(12px);
    box-shadow:0 1px 2.5px rgba(0,0,0,.55),0 0 6px rgba(var(--th-glow),.55);
}
/* 【6.31】开启时文字点亮，状态一眼可见 */
/* 【6.26】开启态改为主题色满亮（opacity 1），关闭态 .92，形成明确对比 */
#BATTERY_DISPLAY .capsule-toggle input:checked ~ .bm-lbl{
    color:var(--th-title,var(--th-main));opacity:1;
    text-shadow:0 0 8px rgba(var(--th-glow),.35);
}
#BATTERY_DISPLAY .bm-lbl{
    /* 【6.26】透明度放在 .bm-lbl 自身，才能与开启态形成真实对比 */
    display:flex;align-items:center;gap:4px;flex-wrap:wrap;min-width:0;
    line-height:1.5;transition:color .2s,opacity .2s;
    opacity:.88;
}
#BATTERY_DISPLAY .bm-lbl em{
    /* 【6.26】开关说明文字跟主题色，透明度更低以区分主次 */
    font-style:normal;font-size:9px;font-weight:700;
    color:var(--th-title,var(--th-main));opacity:.60;
}
#BATTERY_DISPLAY .bm-num{
    /* 【6.26】数字框描边与文字跟主题色 */
    width:33px;background:rgba(0,0,0,.38);border:1px solid rgba(var(--th-glow),.22);
    border-radius:5px;color:var(--th-title,var(--th-main));font-size:9.5px;font-weight:800;text-align:center;
    padding:1.5px 1px;font-variant-numeric:tabular-nums;font-family:inherit;
    -webkit-appearance:none;appearance:none;transition:border-color .16s;
}
#BATTERY_DISPLAY .bm-num:focus{
    outline:none;border-color:rgba(var(--th-glow),.65);
    box-shadow:0 0 0 2px rgba(var(--th-glow),.14);
}
#BATTERY_DISPLAY .bm-num::-webkit-outer-spin-button,
#BATTERY_DISPLAY .bm-num::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}

/* 后台状态行 */
/* 【6.31】后台状态行：压缩 */
#BATTERY_DISPLAY .bm-srow{
    /* 【6.26】后台状态行文字跟主题色 */
    display:flex;align-items:center;justify-content:space-between;gap:10px;
    padding:3.5px 0 1px;border-top:1px solid rgba(255,255,255,.032);
    font-size:9.5px;color:var(--th-title,var(--th-main));font-weight:600;opacity:.92;
}
#BATTERY_DISPLAY #backend_version_tip{
    display:inline-flex;align-items:center;
    font-size:9px;font-weight:800;letter-spacing:.3px;
    padding:3.5px 9px;border-radius:20px;
    background:rgba(94,240,138,.10);color:#5ef08a;
    border:1px solid rgba(94,240,138,.24);
}

/* ============ 数据主体 ============ */
#BATTERY_DISPLAY .bm-body{padding:0 12px 12px;}
#BATTERY_DISPLAY .bm-hero{display:flex;gap:13px;align-items:center;padding:10px 0 8px;}
#BATTERY_DISPLAY .bm-ring{position:relative;width:116px;height:116px;flex-shrink:0;}
#BATTERY_DISPLAY .bm-ring svg{display:block;width:100%;height:100%;}
#BATTERY_DISPLAY #battery_ring{filter:drop-shadow(0 0 5px rgba(var(--th-glow),.5));}
#BATTERY_DISPLAY #battery_ring.charging-animate{animation:bmRingPulse 1.8s ease-in-out infinite;}
@keyframes bmRingPulse{
    0%,100%{filter:drop-shadow(0 0 4px rgba(var(--th-glow),.35))}
    50%{filter:drop-shadow(0 0 10px rgba(var(--th-glow),.85))}
}
/* 【6.18】右侧信息区改两列网格：设备名与分割线横跳全宽，
   「健康度」「设计容量」各占一格，形成两个小卡片，避免两行平铺看着散。 */
#BATTERY_DISPLAY .bm-side{
    flex:1;min-width:0;
    display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px;align-content:start;
}
#BATTERY_DISPLAY .bm-dev{grid-column:1/-1;}
#BATTERY_DISPLAY .bm-hr{grid-column:1/-1;}
#BATTERY_DISPLAY .bm-dev{
    display:flex;align-items:center;gap:4px;min-width:0;justify-content:flex-start;
    font-size:12px;font-weight:800;letter-spacing:1.2px;white-space:nowrap;
    overflow:hidden;
}
#BATTERY_DISPLAY .bm-dev span{
    background:var(--th-grad);-webkit-background-clip:text;background-clip:text;
    color:transparent;overflow:hidden;text-overflow:ellipsis;
    min-width:0;flex-shrink:1;
}
#BATTERY_DISPLAY .bm-dev s{
    text-decoration:none;font-size:9px;color:var(--bm-ink3);flex-shrink:0;
}
#BATTERY_DISPLAY .bm-hr{
    height:1px;
    background:linear-gradient(90deg,rgba(255,255,255,.09),rgba(255,255,255,.015));
}
#BATTERY_DISPLAY .bm-kv{
    display:flex;flex-direction:column;align-items:flex-start;gap:1px;
    /* 【6.25】健康度/设计容量小卡片改跟主题色 */
    background:var(--bm-card-bg);border:1px solid var(--bm-card-line);
    border-radius:8px;padding:5px 7px;min-width:0;
    position:relative;overflow:hidden;
}
#BATTERY_DISPLAY .bm-kv::before{
    content:"";position:absolute;top:0;left:0;width:100%;height:1px;
    background:linear-gradient(90deg,rgba(var(--th-glow),.55),rgba(var(--th-glow),.10) 60%,transparent 90%);
}
#BATTERY_DISPLAY .bm-kv .k{font-size:9.5px;color:var(--th-title,var(--th-main));opacity:.92;font-weight:700;white-space:nowrap;letter-spacing:.2px;}
#BATTERY_DISPLAY .bm-kv .v{
    font-size:12px;font-weight:800;color:var(--bm-ink);
    font-variant-numeric:tabular-nums;white-space:nowrap;
}
#BATTERY_DISPLAY .bm-kv .v i{
    /* 【6.25】单位跟主题色 */
    font-style:normal;font-size:9.5px;font-weight:700;
    color:var(--th-title,var(--th-main));opacity:.60;margin-left:2px;
}
#BATTERY_DISPLAY #battery_health_show{font-size:12px;font-weight:800;}

/* 数据分组 */
#BATTERY_DISPLAY .bm-cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px;}
#BATTERY_DISPLAY .bm-grp{
    background:
        linear-gradient(158deg,rgba(var(--th-glow),.11),rgba(var(--th-glow),.035) 46%,rgba(10,13,22,.30) 100%),
        var(--bm-fill);
    border:1px solid rgba(var(--th-glow),.22);
    border-radius:15px;padding:9px 11px 6px;
    position:relative;overflow:hidden;
    box-shadow:
        inset 0 1px 0 rgba(255,255,255,.11),
        inset 0 -1px 0 rgba(0,0,0,.30),
        0 4px 12px -5px rgba(0,0,0,.60);
}
/* 【6.30】顶部主题色高光线 */
#BATTERY_DISPLAY .bm-grp::before{
    content:"";position:absolute;top:0;left:0;width:100%;height:1px;
    background:linear-gradient(90deg,rgba(var(--th-glow),.62),rgba(var(--th-glow),.14) 58%,transparent 88%);
}
/* 【6.30】右上角主题色柔光，做出胶囊的立体感 */
#BATTERY_DISPLAY .bm-grp::after{
    content:"";position:absolute;right:-20px;top:-22px;width:56px;height:56px;
    border-radius:50%;pointer-events:none;
    background:radial-gradient(circle,rgba(var(--th-glow),.17),rgba(var(--th-glow),0) 70%);
}
/* 【6.30】标题跟随主题色（--th-title 由 JS 计算，暗主题自动提亮保证可见） */
#BATTERY_DISPLAY .bm-grp-t{
    display:flex;align-items:center;gap:5px;margin-bottom:5px;
    font-size:9.5px;font-weight:800;letter-spacing:1px;
    color:var(--th-title,var(--th-main));
    text-shadow:0 0 9px rgba(var(--th-glow),.50);
    position:relative;z-index:1;
}
#BATTERY_DISPLAY .bm-grp-t b{
    width:4px;height:4px;border-radius:1.5px;flex-shrink:0;
    background:var(--th-grad);box-shadow:0 0 7px rgba(var(--th-glow),.95);
}
/* 【6.27】电池/充电器标题：胶囊内居中 + emoji 图标，一眼分辨两张卡 */
#BATTERY_DISPLAY .bm-grp-t-c{
    justify-content:center;
    /* letter-spacing 会在末字后多出 1px，居中有 0.5px 右偏，这里补回来 */
    padding-right:1px;
}
#BATTERY_DISPLAY .bm-grp-t .ico{
    font-size:11.5px;line-height:1;flex-shrink:0;
    font-family:"Apple Color Emoji","Noto Color Emoji","Segoe UI Emoji",sans-serif;
    text-shadow:none;   /* 彩色字形不吃主题色阴影，避免发糊 */
    filter:drop-shadow(0 0 5px rgba(var(--th-glow),.45));
}
#BATTERY_DISPLAY .bm-row{
    display:flex;align-items:baseline;justify-content:space-between;gap:6px;
    padding:4.5px 0;border-bottom:1px solid rgba(255,255,255,.032);
}
#BATTERY_DISPLAY .bm-row:last-child{border-bottom:0;}
/* 【6.32】数据行标签跟随主题色（原来固定灰蓝，不跟主题） */
#BATTERY_DISPLAY .bm-row .k{
    font-size:10px;color:var(--th-title,var(--th-main));
    white-space:nowrap;font-weight:700;opacity:.92;
}
#BATTERY_DISPLAY .bm-row .k i{
    font-style:normal;font-size:9px;font-weight:700;
    color:var(--th-title,var(--th-main));opacity:.58;margin-left:1.5px;
}
#BATTERY_DISPLAY .bm-row .v{
    font-size:12px;font-weight:800;color:var(--bm-ink);letter-spacing:-.1px;
    font-variant-numeric:tabular-nums;white-space:nowrap;
}
#BATTERY_DISPLAY .bm-row .v.dim{font-size:10.5px;color:var(--bm-ink2);letter-spacing:.3px;}
/* 【6.30】数值按物理量分色：电压青 / 电流橙 / 功率绿 / 系统总功率紫，一眼分辨 */
#BATTERY_DISPLAY .bm-row .v.c-volt{color:#7fd8ff;}
#BATTERY_DISPLAY .bm-row .v.c-curr{color:#ffc98c;}
#BATTERY_DISPLAY .bm-row .v.c-pow {color:#a8e6a1;}
#BATTERY_DISPLAY .bm-row .v.c-spow{color:#d3a8ff;}
#BATTERY_DISPLAY .bm-row .v.c-na  {color:var(--bm-ink3);}
/* 高负载时轻发光提示，不再改颜色 */
#BATTERY_DISPLAY .bm-row .v.hot{text-shadow:0 0 10px currentColor;}

/* 容量条 */
#BATTERY_DISPLAY .bm-cap{
    /* 【6.25】容量条改跟主题色 */
    margin-top:8px;padding:8px 11px 9px;border-radius:13px;
    background:var(--bm-card-bg);border:1px solid var(--bm-card-line);
    position:relative;overflow:hidden;
}
#BATTERY_DISPLAY .bm-cap::before{
    content:"";position:absolute;top:0;left:0;width:100%;height:1px;
    background:linear-gradient(90deg,rgba(var(--th-glow),.35),transparent 70%);
}
#BATTERY_DISPLAY .bm-cap-top{
    display:flex;align-items:baseline;justify-content:space-between;
    margin-bottom:6px;gap:8px;
}
#BATTERY_DISPLAY .bm-cap-top .r{
    font-size:11.5px;font-weight:800;color:var(--bm-ink);
    font-variant-numeric:tabular-nums;letter-spacing:-.1px;white-space:nowrap;
}
#BATTERY_DISPLAY .bm-u{
    font-style:normal;font-size:9.5px;font-weight:700;
    color:var(--bm-ink3);margin-left:1.5px;
}
#BATTERY_DISPLAY #battery_capacity_wrap{
    position:relative;height:7px;border-radius:5px;overflow:hidden;
    background:rgba(0,0,0,.42);
    box-shadow:inset 0 1px 2px rgba(0,0,0,.7);
}
#BATTERY_DISPLAY #battery_capacity_bar{
    height:100%;width:0%;border-radius:5px;
    background:var(--th-grad);
    box-shadow:0 0 14px rgba(var(--th-glow),.6),inset 0 1px 0 rgba(255,255,255,.35);
    transition:width .4s ease;position:relative;
}
#BATTERY_DISPLAY #battery_capacity_bar::after{
    content:"";position:absolute;top:0;left:0;width:44px;height:100%;
    background:linear-gradient(90deg,transparent,rgba(255,255,255,.9),transparent);
    animation:bmShine 3.6s linear infinite;opacity:0;
}
#BATTERY_DISPLAY #battery_capacity_wrap.charge-animate #battery_capacity_bar::after{opacity:1;}
#BATTERY_DISPLAY #battery_capacity_wrap.charge-animate #battery_capacity_bar{
    animation:bmCapPulse 5s ease-in-out infinite;
}
@keyframes bmShine{0%{transform:translateX(-50px)}100%{transform:translateX(320px)}}
@keyframes bmCapPulse{
    0%,100%{box-shadow:0 0 6px rgba(var(--th-glow),.4),inset 0 1px 0 rgba(255,255,255,.35)}
    50%{box-shadow:0 0 18px rgba(var(--th-glow),.95),inset 0 1px 0 rgba(255,255,255,.5)}
}

/* 三宫格 */
#BATTERY_DISPLAY .bm-trio{
    display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin-top:8px;
}
#BATTERY_DISPLAY .bm-cell{
    /* 【6.25】温度/功率卡片改跟主题色 */
    background:var(--bm-card-bg);border:1px solid var(--bm-card-line);
    border-radius:11px;padding:7px 5px 6px;text-align:center;
    position:relative;overflow:hidden;
    box-shadow:inset 0 1px 0 rgba(255,255,255,.07);
}
#BATTERY_DISPLAY .bm-cell::before{
    content:"";position:absolute;top:0;left:0;width:100%;height:1px;
    background:linear-gradient(90deg,transparent,rgba(var(--th-glow),.55) 20%,rgba(var(--th-glow),.55) 80%,transparent);
}
#BATTERY_DISPLAY .bm-cell .l{
    font-size:10px;font-weight:800;letter-spacing:.3px;
    color:var(--th-title,var(--th-main));opacity:.92;margin-bottom:3px;
}
#BATTERY_DISPLAY .bm-cell .n{
    font-size:15px;font-weight:800;line-height:1.05;letter-spacing:-.5px;
    font-variant-numeric:tabular-nums;
}
#BATTERY_DISPLAY .bm-cell .p{
    /* 【6.25】副标签跟主题色，透明度更低以保持主次层级 */
    font-size:9.5px;color:var(--th-title,var(--th-main));opacity:.62;margin-top:3px;
    font-variant-numeric:tabular-nums;font-weight:700;
}
#BATTERY_DISPLAY #battery_temp span,
#BATTERY_DISPLAY #cpu_temp span{
    font-size:9.5px !important;font-weight:700;
    color:inherit !important;opacity:.85;
}
/* JS 写入的 mAh 单位色覆盖为中性灰，避免旧青色描边串色 */
#BATTERY_DISPLAY #battery_capacity span{color:var(--bm-ink3) !important;font-size:9.5px !important;font-weight:700;}
#BATTERY_DISPLAY #battery_capacity{font-size:11.5px;font-weight:800;font-variant-numeric:tabular-nums;}
/* 健康度 JS 写入的 span 保持数值字号 */
#BATTERY_DISPLAY #battery_health_show span{font-size:12px;font-weight:800;}

/* 峰值行 */
#BATTERY_DISPLAY .bm-peaks{
    /* 【6.25】峰值行改跟主题色，与其它小卡片保持一致 */
    display:flex;align-items:center;justify-content:space-between;gap:6px;
    margin-top:7px;padding:6px 10px;border-radius:10px;
    background:var(--bm-card-bg);border:1px solid var(--bm-card-line);
    font-size:10px;color:var(--th-title,var(--th-main));opacity:.95;
    font-weight:700;letter-spacing:.2px;
    position:relative;overflow:hidden;
}
#BATTERY_DISPLAY .bm-peaks b{
    color:var(--bm-ink);font-weight:800;font-variant-numeric:tabular-nums;
    font-size:10.5px;margin:0 1px;
}

/* 预估 */
#BATTERY_DISPLAY .bm-eta{display:flex;gap:7px;margin-top:8px;}
#BATTERY_DISPLAY .bm-eta .it{
    /* 【6.25】底部"充满/续航"胶囊改跟主题色 */
    flex:1;display:flex;align-items:center;justify-content:center;gap:5px;
    padding:6px 4px;border-radius:10px;min-width:0;
    font-size:9.5px;font-weight:700;letter-spacing:.2px;
    color:var(--th-title,var(--th-main));opacity:.95;
    background:var(--bm-card-bg);border:1px solid var(--bm-card-line);
    position:relative;overflow:hidden;
    box-shadow:inset 0 1px 0 rgba(255,255,255,.07);
}
#BATTERY_DISPLAY .bm-eta .it::before{
    content:"";position:absolute;top:0;left:0;width:100%;height:1px;
    background:linear-gradient(90deg,transparent,rgba(var(--th-glow),.55) 20%,rgba(var(--th-glow),.55) 80%,transparent);
}
#BATTERY_DISPLAY .bm-eta .it svg{width:10px;height:10px;opacity:.85;flex-shrink:0;}
#BATTERY_DISPLAY .bm-eta .it b{
    font-size:11px;font-weight:800;font-variant-numeric:tabular-nums;
    letter-spacing:-.2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;
}
#BATTERY_DISPLAY .bm-eta .it.c b{color:#5ef08a;}
#BATTERY_DISPLAY .bm-eta .it.d b{color:#ff8f8f;}

/* 直供提示 */
#BATTERY_DISPLAY #bypass_status_tip{
    margin:7px 0 0;padding:7px 10px;border-radius:10px;
    font-size:9px;line-height:1.6;font-weight:600;letter-spacing:.1px;
    color:#ffb3b3;
    background:rgba(255,143,143,.08);
    border:1px solid rgba(255,143,143,.20);
}

/* 自定义 Logo */
#BATTERY_DISPLAY #custom_logo_wrap{
    /* 【6.25】尺寸对齐用户圈注的红色正方形（34px 方角），非圆形
       【6.26】位置落在用户红框内：按钮在框内偏中左，右侧留 42px 呼吸空间 */
    position:relative;flex:0 0 auto;margin-left:auto;margin-right:42px;
    width:34px;height:34px;
    display:flex;align-items:center;justify-content:center;
    overflow:hidden;cursor:pointer;border-radius:9px;
    border:1px dashed rgba(var(--th-glow),.28);
    background:radial-gradient(70% 130% at 50% 0%,rgba(var(--th-glow),.085),rgba(255,255,255,.008));
}
#BATTERY_DISPLAY #custom_logo_image{
    display:none;max-width:30px;max-height:30px;width:auto;height:auto;border-radius:9px;
    object-fit:contain;
}
#BATTERY_DISPLAY #custom_logo_placeholder{
    width:21px;height:21px;display:flex;align-items:center;justify-content:center;
    border:1px solid rgba(var(--th-glow),.40);border-radius:50%;
    color:#c4abff;font-size:15px;line-height:1;background:transparent;
}
#BATTERY_DISPLAY #custom_logo_placeholder svg{width:9px;height:9px;}
#BATTERY_DISPLAY #custom_logo_remove{
    position:absolute;top:-6px;right:-6px;z-index:10;
    width:16px;height:16px;padding:0;margin:0;
    display:none;align-items:center;justify-content:center;
    border:1px solid rgba(255,255,255,.18);border-radius:6px;
    background:rgba(20,24,34,.82);color:rgba(255,255,255,.85);
    font-family:Arial,sans-serif;font-size:14px;font-weight:400;
    line-height:18px;text-align:center;cursor:pointer;
    -webkit-appearance:none;appearance:none;
}
#BATTERY_DISPLAY #custom_logo_remove:active{
    background:rgba(255,85,85,.9);color:#fff;
}

/* 【6.22】小表情电量条已恢复显示（放在圆环内百分比下方），旧图标仍隐藏 */
#BATTERY_DISPLAY #battery_icon{display:none !important;}
/* ===== 【6.22】圆环内小表情电量条 =====
   位置：放在百分比大字下方、模式文字上方的空当处，不挡任何文字。
   尺寸针对 116px 圆环重新调过（原版是给更大圆环用的）*/
@keyframes bmMemeFloat{
    0%,100%{transform:translateX(-50%) translateY(0) scale(1);}
    50%{transform:translateX(-50%) translateY(-2px) scale(1.04);}
}
@keyframes bmMemeCharge{
    0%{opacity:.45;transform:translateY(1px) scale(.9);}
    50%{opacity:1;transform:translateY(-1px) scale(1.12);}
    100%{opacity:.45;transform:translateY(1px) scale(.9);}
}
/* 【6.24】角标慢速呼吸：幅度小、周期长，不刺眼 */
@keyframes bmMemeBadgeSlow{
    0%,100%{opacity:.72;transform:scale(1);}
    50%{opacity:1;transform:scale(1.08);}
}
@keyframes bmMemeShake{
    0%,100%{transform:translateX(-50%) rotate(0deg);}
    25%{transform:translateX(-50%) rotate(-4deg);}
    75%{transform:translateX(-50%) rotate(4deg);}
}
@keyframes bmMemeGlow{
    0%,100%{filter:drop-shadow(0 0 2px rgba(139,233,253,.45));}
    50%{filter:drop-shadow(0 0 7px rgba(139,233,253,.9));}
}
#BATTERY_DISPLAY #battery_meme{
    position:absolute;left:50%;top:62px;
    width:38px;height:20px;
    transform:translateX(-50%);z-index:8;pointer-events:none;
    animation:bmMemeFloat 2.4s ease-in-out infinite;
    filter:drop-shadow(0 0 3px rgba(255,255,255,.3));
}
#BATTERY_DISPLAY #battery_meme .meme-shell{
    position:relative;width:34px;height:18px;margin:0 auto;
    border:1.5px solid rgba(248,248,242,.92);border-radius:6px;
    background:rgba(30,30,46,.72);
    box-shadow:inset 0 0 4px rgba(255,255,255,.16),0 0 6px rgba(255,255,255,.2);
    overflow:visible;
}
#BATTERY_DISPLAY #battery_meme .meme-head{
    position:absolute;right:-4px;top:5px;width:3px;height:8px;
    border-radius:0 3px 3px 0;background:rgba(248,248,242,.92);
}
#BATTERY_DISPLAY #battery_meme .meme-fill{
    position:absolute;left:2px;top:2px;height:14px;
    width:var(--meme-level,50%);max-width:28px;border-radius:4px;
    background:linear-gradient(90deg,#50fa7b,#8be9fd);
    box-shadow:0 0 6px var(--meme-color,#50fa7b);
    transition:width .35s ease,background .35s ease;
}
#BATTERY_DISPLAY #battery_meme .meme-face{position:absolute;inset:0;z-index:3;}
#BATTERY_DISPLAY #battery_meme .eye{
    position:absolute;top:5px;width:3px;height:3px;border-radius:50%;background:#1e1e2e;
}
#BATTERY_DISPLAY #battery_meme .eye.left{left:10px;}
#BATTERY_DISPLAY #battery_meme .eye.right{right:10px;}
#BATTERY_DISPLAY #battery_meme .mouth{
    position:absolute;left:50%;top:11px;width:8px;height:3px;
    transform:translateX(-50%);border-bottom:1.5px solid #1e1e2e;
    border-radius:0 0 8px 8px;
}
/* 【6.24】emoji 小角标挑回电池满意图标右上角（图二要求），
   尺寸跟着表情电池定位；动画放慢到 2.6s，不再快速跳动 */
#BATTERY_DISPLAY .meme-badge{
    position:absolute;right:-8px;top:-10px;
    font-size:12px;line-height:1;white-space:nowrap;
    z-index:9;pointer-events:none;
    opacity:.95;transition:opacity .25s ease;
    text-shadow:0 0 4px rgba(255,255,255,.75);
}
#BATTERY_DISPLAY #battery_meme.charging .meme-badge,
#BATTERY_DISPLAY #battery_meme.bypass .meme-badge{
    animation:bmMemeBadgeSlow 2.6s ease-in-out infinite;
}
/* 【6.24】圆环内独立模式图标：放在圆环左上方外侧（图二左上箭头指向处），
   跟着模式变图标和颜色，与标题栏徽章同源 */
#BATTERY_DISPLAY .ring-mode-icon{
    position:absolute;left:92px;top:16px;
    font-size:15px;line-height:1;
    z-index:9;pointer-events:none;
    opacity:.95;
    text-shadow:0 0 6px currentColor,0 0 12px rgba(0,0,0,.6);
    animation:bmRingIconSlow 3s ease-in-out infinite;
}
@keyframes bmRingIconSlow{
    0%,100%{opacity:.7;transform:scale(1);}
    50%{opacity:1;transform:scale(1.1);}
}
#BATTERY_DISPLAY #battery_meme.low{animation:bmMemeShake .55s ease-in-out infinite;}
#BATTERY_DISPLAY #battery_meme.bypass{animation:bmMemeFloat 2.4s ease-in-out infinite,bmMemeGlow 1.8s ease-in-out infinite;}
#BATTERY_DISPLAY #battery_meme.low .meme-fill{background:linear-gradient(90deg,#ff5555,#ff8787);}
#BATTERY_DISPLAY #battery_meme.mid .meme-fill{background:linear-gradient(90deg,#ffb86c,#f1fa8c);}
#BATTERY_DISPLAY #battery_meme.high .meme-fill{background:linear-gradient(90deg,#50fa7b,#8be9fd);}
#BATTERY_DISPLAY #battery_meme.full .meme-fill{background:linear-gradient(90deg,#8be9fd,#bd93f9,#FFAEB9);}
#BATTERY_DISPLAY #battery_meme.bypass .meme-fill{background:linear-gradient(90deg,#8be9fd,#5cdbd3);}
#BATTERY_DISPLAY #battery_meme.low .mouth{top:11px;border-bottom:none;border-top:1.5px solid #1e1e2e;border-radius:8px 8px 0 0;}
#BATTERY_DISPLAY #battery_meme.full .mouth,
#BATTERY_DISPLAY #battery_meme.charging .mouth,
#BATTERY_DISPLAY #battery_meme.bypass .mouth{height:4px;border-bottom-width:1.5px;}

/* 折叠容器 */
#BATTERY_DISPLAY #collapse_battery{
    height:0;overflow:hidden;transition:height .3s ease;
}
#BATTERY_DISPLAY .collapse_box{
    background:transparent !important;border-radius:0 !important;padding:0 !important;
}
#BATTERY_DISPLAY .deviceList{margin:0;padding:0;list-style:none;}
#BATTERY_DISPLAY .deviceList > li{
    padding:0 !important;margin:0 !important;
    background:transparent !important;border-radius:0 !important;
}

/* ================================================================
   模式配色（由 JS 给 #BATTERY_DISPLAY 挂 .s-xxx 类切换）
   一处定义，竖条/徽章/电量/进度线/齿轮 全部自动跟随
   ================================================================ */
#BATTERY_DISPLAY.s-chg  {--bm-sc:#5ef08a;--bm-scr:94,240,138;}   /* 充电中 */
#BATTERY_DISPLAY.s-byp  {--bm-sc:#7fd8ff;--bm-scr:127,216,255;}  /* 混合直供 */
#BATTERY_DISPLAY.s-stop {--bm-sc:#ff8f8f;--bm-scr:255,143,143;}  /* 停充保护中 */
#BATTERY_DISPLAY.s-dis  {--bm-sc:#ffc98c;--bm-scr:255,201,140;}  /* 放电中 */
#BATTERY_DISPLAY.s-full {--bm-sc:#5cdbd3;--bm-scr:92,219,211;}   /* 已充满 */
#BATTERY_DISPLAY.s-load {--bm-sc:#e6e05e;--bm-scr:230,224,94;}   /* 电池供电中 */
#BATTERY_DISPLAY.s-low  {--bm-sc:#ff6b6b;--bm-scr:255,107,107;}  /* 低电量 */
#BATTERY_DISPLAY.s-idle {--bm-sc:#8b92ab;--bm-scr:139,146,171;}  /* 未充电 */
</style>
<div id="BATTERY_DISPLAY" style="width:100%;margin-top:12px;">
  <div class="bm-card">

    <!-- ================= 标题栏（常驻） ================= -->
    <div class="bm-head">
      <span class="bm-bar"></span>
      <span class="bm-title">U60PRO电池监控Max</span>
      <span class="bm-badge" id="fold_mode_badge"><i></i><em>读取中</em></span>
      <span class="bm-pct" id="fold_pct">--<i>%</i></span>
      <span class="bm-ico" id="toolbar_toggle" title="工具栏">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
          <circle cx="12" cy="12" r="3.1"/>
          <path d="M12 2.6v2.5M12 18.9v2.5M2.6 12h2.5M18.9 12h2.5M5.4 5.4l1.8 1.8M16.8 16.8l1.8 1.8M18.6 5.4l-1.8 1.8M7.2 16.8l-1.8 1.8"/>
        </svg>
      </span>
      <div id="collapse_battery_btn"></div>
    </div>
    <div class="bm-prog"><b id="fold_prog_bar"></b></div>

    <!-- ================= 工具栏面板 ================= -->
    <div id="toolbar_panel" style="display:none;width:100%;">
      <div class="bm-tb-h"><b></b>常用操作</div>
      <div class="bm-chips">
        <button id="edit_device_name" style="cursor:pointer;">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 20l4-1 9-9-3-3-9 9-1 4z"/></svg>
          设备名
        </button>
        <button id="reset_peak_data" style="cursor:pointer;">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v4h-4"/></svg>
          重置峰值
        </button>
        <button id="switch_theme_btn" style="cursor:pointer;">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><circle cx="9.4" cy="9.6" r="1.3" fill="currentColor" stroke="none"/><circle cx="14.6" cy="9.6" r="1.3" fill="currentColor" stroke="none"/><circle cx="12" cy="14.4" r="1.3" fill="currentColor" stroke="none"/></svg>
          主题
        </button>
        <button id="session_stats_btn" style="cursor:pointer;">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2.5L5 13.5h6l-1 8 8-11h-6l1-8z"/></svg>
          充电统计
        </button>
        <button id="calibrate_battery_btn" style="cursor:pointer;">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="2.4"/></svg>
          电量校准
        </button>
      </div>

      <div class="bm-maint">
        <div class="bm-tb-h dgr"><b></b>维护</div>
        <div class="bm-chips">
          <button id="clean_install_btn" style="cursor:pointer;">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l3.5-3.5M9 15l7.5-7.5 2 2L11 17z"/><path d="M17 4.5l2.5 2.5"/></svg>
            清理重装
          </button>
          <button id="uninstall_backend_btn" style="cursor:pointer;">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4.6h6V7M6.5 7l1 13h9l1-13"/></svg>
            卸载后台
          </button>
        </div>
      </div>

      <div class="bm-crow">
        <span>主题色</span>
        <span class="bm-swatches">
          <input type="color" id="cust_color_1" value="${customMainDef}" title="渐变1">
          <input type="color" id="cust_color_2" value="${customMidDef}" title="渐变2">
          <input type="color" id="cust_color_3" value="${customSubDef}" title="渐变3">
        </span>
      </div>

      <label class="capsule-toggle">
        <input type="checkbox" id="bypass_power_toggle" ${bypassPowerSwitch ? "checked" : ""}>
        <span class="capsule-track"></span>
        <span class="bm-lbl">🔌 混合直供 <em>高负载自动退出</em></span>
      </label>

      <label class="capsule-toggle">
        <input type="checkbox" id="charge_limit_toggle" ${chargeLimitSwitch ? "checked" : ""}>
        <span class="capsule-track"></span>
        <span class="bm-lbl">⚡ 充电保护
          <input id="charge_limit_input" class="bm-num" type="number" min="${CONFIG.LIMIT_MIN}" max="${CONFIG.LIMIT_MAX}" value="${chargeLimitValue}"> %
          <em>回差</em>
          <input id="charge_recover_input" class="bm-num" type="number" min="${CONFIG.RECOVER_MIN}" max="${CONFIG.RECOVER_MAX}" value="${chargeRecoverValue}" title="停充后低于(上限-回差)%恢复充电，建议3~5"> %
        </span>
      </label>

      <label class="capsule-toggle">
        <input type="checkbox" id="auto_bypass_toggle" ${autoBypassSwitch ? "checked" : ""}>
        <span class="capsule-track"></span>
        <span class="bm-lbl">🔋 到上限自动直供</span>
      </label>

      <label class="capsule-toggle" title="开启后恢复充电时以该电流上限充电（直供模式不受影响）；关闭则恢复原厂默认充电电流">
        <input type="checkbox" id="chg_cur_toggle" ${chgCurSwitch ? "checked" : ""}>
        <span class="capsule-track"></span>
        <span class="bm-lbl">⚡ 充电限流
          <input id="chg_cur_input" class="bm-num" type="number" min="${CONFIG.CHG_CUR_MIN}" max="${CONFIG.CHG_CUR_MAX}" step="100" value="${chgCurValue}" style="width:44px;"> mA
        </span>
      </label>

      <div class="bm-srow">
        <span>后台服务</span>
        <span id="backend_version_tip">检查中</span>
      </div>
    </div>

    <!-- ================= 折叠内容 ================= -->
    <div class="collapse" id="collapse_battery" style="height:0;overflow:hidden;transition:height 0.3s ease;">
      <div class="collapse_box">
        <ul class="deviceList">
          <li>
            <div class="bm-body">

              <!-- 主视觉 -->
              <div class="bm-hero">
                <div class="bm-ring">
                  <svg width="100%" height="100%" viewBox="0 0 160 160" preserveAspectRatio="xMidYMid meet">
                    <defs>
                      <linearGradient id="ringGradient" x1="6%" y1="0%" x2="94%" y2="100%">
                        <stop id="ringStop1" offset="0%" stop-color="${currentTh.main}"/>
                        <stop id="ringStop2" offset="50%" stop-color="${currentTh.mid}"/>
                        <stop id="ringStop3" offset="100%" stop-color="${currentTh.sub}"/>
                      </linearGradient>
                      <linearGradient id="chargeShine" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stop-color="#fff" stop-opacity="0"/>
                        <stop offset="50%" stop-color="#fff" stop-opacity="0.6"/>
                        <stop offset="100%" stop-color="#fff" stop-opacity="0"/>
                        <animate attributeName="x1" from="-100%" to="100%" dur="2s" repeatCount="indefinite"/>
                        <animate attributeName="x2" from="0%" to="200%" dur="2s" repeatCount="indefinite"/>
                      </linearGradient>
                    </defs>
                    <!-- 外圈点状刻度 -->
                    <circle cx="80" cy="80" r="78" fill="none" stroke="rgba(255,255,255,.10)"
                            stroke-width="3.2" stroke-dasharray="1.2 8.4" stroke-linecap="round"/>
                    <!-- 轨道 -->
                    <circle cx="80" cy="80" r="70" fill="none" stroke="rgba(255,255,255,.055)" stroke-width="10"/>
                    <!-- 电量进度环（dasharray 439.6 = 2πr，r=70，JS 无需改动） -->
                    <circle id="battery_ring" cx="80" cy="80" r="70" fill="none"
                            stroke="url(#ringGradient)" stroke-width="10" stroke-linecap="round"
                            stroke-dasharray="439.6" stroke-dashoffset="0" transform="rotate(-90 80 80)"/>
                    <!-- 充电流光 -->
                    <circle id="shineRing" cx="80" cy="80" r="70" fill="none"
                            stroke="url(#chargeShine)" stroke-width="10" stroke-linecap="round"
                            stroke-dasharray="439.6" stroke-dashoffset="0" transform="rotate(-90 80 80)" style="display:none"/>
                    <!-- 中心文字 -->
                    <text id="battery_percent" x="80" y="64" text-anchor="middle" font-size="38"
                          font-weight="800" fill="url(#ringGradient)" letter-spacing="-1.5">--%</text>
                    <text id="battery_status" x="80" y="131" text-anchor="middle" font-size="14"
                          font-weight="700" fill="#b4bad0">状态</text>
                    <!-- 【6.21】已移除「系统 x%」行（与中心大字重复，且实机看不清）；
                         保留隐藏占位元素，避免 JS 取空报错 -->
                    <text id="real_level_show" style="display:none">--%</text>
                  </svg>
                  <div id="battery_meme" class="mid"><div class="meme-shell"><div class="meme-fill"></div><div class="meme-face"><span class="eye left"></span><span class="eye right"></span><span class="mouth"></span></div><div class="meme-head"></div></div><div class="meme-badge" id="meme_mode_badge">⚡</div></div>
                  <div class="ring-mode-icon" id="ring_mode_icon">⚡</div>
                  <div id="battery_icon">🔋</div>
                </div>

                <div class="bm-side">
                  <div class="bm-dev">
                    <span id="device_line1">${deviceLine1}</span>
                    <s>·</s>
                    <span id="device_line2">${deviceLine2}</span>
                    <div id="custom_logo_wrap" title="点击选择自定义Logo">
                      <img id="custom_logo_image" alt="自定义Logo">
                      <span id="custom_logo_placeholder">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>
                      </span>
                      <button id="custom_logo_remove" type="button" title="清除Logo">×</button>
                      <input id="custom_logo_input" type="file" accept="image/*" style="display:none">
                    </div>
                  </div>
                  <div class="bm-hr"></div>
                  <div class="bm-kv"><span class="k">健康度</span><b class="v" id="battery_health_show">--</b></div>
                  <div class="bm-kv"><span class="k">设计容量</span><b class="v">${CONFIG.DESIGN_CAPACITY}<i>mAh</i></b></div>
                </div>
              </div>

              <!-- 电池 / 充电器 -->
              <div class="bm-cols">
                <div class="bm-grp">
                  <div class="bm-grp-t bm-grp-t-c"><span class="ico">🔋</span>电池</div>
                  <div class="bm-row"><span class="k">电压<i>V</i></span><b class="v c-volt c-na" id="battery_voltage">--</b></div>
                  <div class="bm-row"><span class="k">电流<i>mA</i></span><b class="v c-curr c-na" id="battery_current">--</b></div>
                  <div class="bm-row"><span class="k">功率<i>W</i></span><b class="v c-pow c-na" id="battery_power">--</b></div>
                  <div class="bm-row"><span class="k">技术</span><b class="v dim" id="battery_tech">--</b></div>
                </div>
                <div class="bm-grp">
                  <div class="bm-grp-t bm-grp-t-c"><span class="ico">🔌</span>充电器</div>
                  <div class="bm-row"><span class="k">电压<i>V</i></span><b class="v c-volt c-na" id="charger_voltage">--</b></div>
                  <div class="bm-row"><span class="k">电流<i>mA</i></span><b class="v c-curr c-na" id="charger_current">--</b></div>
                  <div class="bm-row"><span class="k">功率<i>W</i></span><b class="v c-pow c-na" id="charger_power">--</b></div>
                  <div class="bm-row"><span class="k">系统总功率<i>W</i></span><b class="v c-spow c-na" id="system_power">--</b></div>
                </div>
              </div>


              <!-- 峰值行 -->
              <div class="bm-peaks">
                <span>峰值温度 <b id="peak_temp_show">${peakData.temp}</b>℃</span>
                <span>最大充电电流 <b id="peak_curr_show">${peakData.curr}</b>mA</span>
              </div>
              <!-- 温度 / 峰值功率 -->
              <div class="bm-trio">
                <div class="bm-cell">
                  <div class="l">电池温度</div>
                  <div class="n" id="battery_temp">--<span class="bm-u">°C</span></div>
                  <div class="p">正常</div>
                </div>
                <div class="bm-cell">
                  <div class="l">CPU 温度</div>
                  <div class="n" id="cpu_temp">--<span class="bm-u">°C</span></div>
                  <div class="p">实时</div>
                </div>
                <div class="bm-cell">
                  <div class="l">峰值功率</div>
                  <div class="n c-pow"><span id="peak_power_show">${peakData.power}</span><span class="bm-u">W</span></div>
                  <div class="p">历史最高</div>
                </div>
              </div>

              <!-- 容量 -->
              <div class="bm-cap">
                <div class="bm-cap-top">
                  <span class="bm-grp-t" style="margin:0;"><b></b>容量</span>
                  <span class="r" id="battery_capacity">0/0 <span class="bm-u">mAh</span></span>
                </div>
                <div id="battery_capacity_wrap"><div id="battery_capacity_bar"></div></div>
              </div>

              <!-- 预估 -->
              <div class="bm-eta">
                <div class="it c">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
                    <circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3 2"/>
                  </svg>
                  充满 <b id="charge_eta">--</b>
                </div>
                <div class="it d">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
                    <path d="M4 14.5h5l3-9 3 13 2.5-4H20"/>
                  </svg>
                  续航 <b id="usage_eta">--</b>
                </div>
              </div>

              <div id="bypass_status_tip" style="display:none;">⚠️ 混合直供开启：低负载直供，高负载自动退出（状态栏电量可能比真实电量高1~2%属正常）</div>


            </div>
          </li>
        </ul>
      </div>
    </div>

  </div>
</div>

`);
    // ====================== UI三色取色器绑定事件 ======================
    const color1 = DomUtil.get("cust_color_1");
    const color2 = DomUtil.get("cust_color_2");
    const color3 = DomUtil.get("cust_color_3");
    function updateThreeGradient() {
        const c1 = color1.value;
        const c2 = color2.value;
        const c3 = color3.value;
        ThemeUtil.setCustomThreeColor(c1, c2, c3);
        ThemeUtil.applyGlobalTheme();
    }
    color1.addEventListener("input", updateThreeGradient);
    color2.addEventListener("input", updateThreeGradient);
    color3.addEventListener("input", updateThreeGradient);

    // 自定义 Logo，仅影响前端显示。
    const customLogoWrap = DomUtil.get("custom_logo_wrap");
    const customLogoImage = DomUtil.get("custom_logo_image");
    const customLogoInput = DomUtil.get("custom_logo_input");
    const customLogoPlaceholder = DomUtil.get("custom_logo_placeholder");
    const customLogoRemove = DomUtil.get("custom_logo_remove");

    function renderCustomLogo(src) {
        // 【6.24】元素可能不存在（旧版本导入/结构变动），全部做空值保护，避免整脚本崩掉
        if (!customLogoImage || !customLogoPlaceholder || !customLogoRemove) return;
        const valid = typeof src === "string" && src.startsWith("data:image/");
        customLogoImage.style.display = valid ? "block" : "none";
        customLogoPlaceholder.style.display = valid ? "none" : "flex";
        customLogoRemove.style.display = valid ? "block" : "none";
        if (valid) customLogoImage.src = src;
        else customLogoImage.removeAttribute("src");
    }

    function compressCustomLogo(file) {
        return new Promise((resolve, reject) => {
            if (!file || !String(file.type).startsWith("image/")) {
                reject(new Error("请选择图片文件"));
                return;
            }
            if (file.size > 15 * 1024 * 1024) {
                reject(new Error("图片不能超过15MB"));
                return;
            }
            const reader = new FileReader();
            reader.onerror = () => reject(new Error("图片读取失败"));
            reader.onload = () => {
                const img = new Image();
                img.onerror = () => reject(new Error("无法识别图片"));
                img.onload = () => {
                    const maxSide = 512;
                    const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
                    const canvas = document.createElement("canvas");
                    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
                    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
                    const ctx = canvas.getContext("2d");
                    if (!ctx) {
                        reject(new Error("浏览器不支持图片处理"));
                        return;
                    }
                    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                    let data = canvas.toDataURL("image/webp", 0.86);
                    if (!data || data === "data:,") data = canvas.toDataURL("image/png");
                    resolve(data);
                };
                img.src = String(reader.result || "");
            };
            reader.readAsDataURL(file);
        });
    }

    renderCustomLogo(StorageUtil.get(CONFIG.STORAGE_KEYS.CUSTOM_LOGO, ""));
    // 【6.24】元素缺失时全部跳过绑定，不再抛错（Logo 已移到设备名右侧，旧版可能无此结构）
    if (customLogoWrap && customLogoInput) {
        customLogoWrap.addEventListener("click", event => {
            if (event.target === customLogoRemove) return;
            customLogoInput.value = "";
            customLogoInput.click();
        });
        customLogoInput.addEventListener("click", event => event.stopPropagation());
    }
    if (customLogoInput) {
        customLogoInput.addEventListener("change", async event => {
            const file = event.target.files && event.target.files[0];
            if (!file) return;
            try {
                const data = await compressCustomLogo(file);
                if (!StorageUtil.set(CONFIG.STORAGE_KEYS.CUSTOM_LOGO, data)) throw new Error("浏览器存储空间不足，请清理站点数据后重试");
                renderCustomLogo(data);
                createToast("自定义Logo已保存", "green");
            } catch (error) {
                createToast(`Logo设置失败：${error.message}`, "red");
            }
            customLogoInput.value = "";
        });
    }
    if (customLogoRemove) {
        customLogoRemove.addEventListener("click", event => {
            event.stopPropagation();
            if (!confirm("是否清除自定义Logo？")) return;
            StorageUtil.remove(CONFIG.STORAGE_KEYS.CUSTOM_LOGO);
            renderCustomLogo("");
            createToast("自定义Logo已清除", "blue");
        });
    }

    // 工具栏展开/收起（带状态记忆：上次展开/收起下次保持）
    // 【6.18】按钮改为 SVG 图标，不再改写 innerHTML，只切换 data-open 控制高亮
    (function() {
        const toggleBtn = document.getElementById("toolbar_toggle");
        const panel = document.getElementById("toolbar_panel");
        if (toggleBtn && panel) {
            const syncState = () => {
                const open = panel.style.display !== "none";
                toggleBtn.setAttribute("data-open", open ? "1" : "0");
            };
            // 恢复上次状态
            const saved = localStorage.getItem("u60_toolbar_expanded");
            if (saved === "1") {
                panel.style.display = "block";
            }
            syncState();
            toggleBtn.addEventListener("click", () => {
                if (panel.style.display === "none") {
                    panel.style.display = "block";
                    localStorage.setItem("u60_toolbar_expanded", "1");
                } else {
                    panel.style.display = "none";
                    localStorage.setItem("u60_toolbar_expanded", "0");
                }
                syncState();
            });
        }
    })();
    // 切换主题按钮
    DomUtil.get("switch_theme_btn").addEventListener("click", ()=>{
        ThemeUtil.nextThemeIndex();
        ThemeUtil.applyGlobalTheme();
        const th = ThemeUtil.getCurrentTheme();
        // 切换预设主题时重置三色取色器显示
        color1.value = th.main;
        color2.value = th.mid;
        color3.value = th.sub;
        createToast(`已切换主题：${th.name}`, "green");
    });
    // 修改设备名
    DomUtil.get("edit_device_name").addEventListener("click", () => {
        const n1 = prompt("修改第一行设备名（最多10字）", deviceLine1);
        if (n1 !== null) {
            deviceLine1 = checkText(n1, CONFIG.MAX_LINE1, "第一行设备名");
            StorageUtil.set(CONFIG.STORAGE_KEYS.LINE1, deviceLine1);
            DomUtil.get("device_line1").textContent = deviceLine1;
        }
        const n2 = prompt("修改第二行设备名（最多15字）", deviceLine2);
        if (n2 !== null) {
            deviceLine2 = checkText(n2, CONFIG.MAX_LINE2, "第二行设备名");
            StorageUtil.set(CONFIG.STORAGE_KEYS.LINE2, deviceLine2);
            DomUtil.get("device_line2").textContent = deviceLine2;
        }
        createToast("设备名称已保存", "green");
    });
    // 重置峰值
    DomUtil.get("reset_peak_data").addEventListener("click", () => {
        peakData = { temp: 0, power: 0, curr: 0 };
        StorageUtil.set(CONFIG.STORAGE_KEYS.PEAK_TEMP, "0");
        StorageUtil.set(CONFIG.STORAGE_KEYS.PEAK_POWER, "0");
        StorageUtil.set(CONFIG.STORAGE_KEYS.PEAK_CURR, "0");
        DomUtil.get("peak_temp_show").textContent = "0";
        DomUtil.get("peak_power_show").textContent = "0";
        DomUtil.get("peak_curr_show").textContent = "0";
        createToast("峰值数据已重置", "blue");
    });
    // ====================== 电量校准：点击弹出诊断面板，面板内点击校准执行 ======================
    // 执行电量校准（从诊断面板调用）
    async function executeCalibration() {
        const btn = DomUtil.get("calibrate_battery_btn");
        const ok = confirm("电量校准将短暂断开充电再恢复，让电池重新计算电量。期间充电会暂停约10秒，充电保护暂停约20秒，是否继续？");
        if (!ok) return;
        // 关闭诊断面板
        const diag = document.getElementById("diag_overlay");
        if (diag) diag.remove();
        btn.disabled = true;
        btn.textContent = "校准中...";
        // 【5.65改造】不再杀后台：改用 SIGSTOP 冻结。
        // 旧版杀后台后靠前端 startService 拉回，实测该路径在本机必被宿主清理，
        // 导致"校准一次、后台永久死亡、保护失效需重启设备"。
        // SIGSTOP 冻结后进程原地暂停（内存/状态全保留），2秒循环不再覆盖校准
        // 的节点翻转；完成后 SIGCONT 唤醒，从暂停点继续，无需任何重启。
        try {
            await runShellWithRoot(`
pid_is_script() {
    check_pid="$1"; expected_script="$2"
    [ -n "$check_pid" ] || return 1
    [ -r "/proc/$check_pid/cmdline" ] || return 1
    tr '\\000' '\\n' < "/proc/$check_pid/cmdline" 2>/dev/null | grep -Fxq "$expected_script"
}
for cmdline_file in /proc/[0-9]*/cmdline; do
    [ -r "$cmdline_file" ] || continue
    scan_pid="$(echo "$cmdline_file" | cut -d/ -f3)"
    if pid_is_script "$scan_pid" ${CONFIG.PLUGIN.WATCHDOG_BIN} || pid_is_script "$scan_pid" ${CONFIG.PLUGIN.BIN}; then
        kill -STOP "$scan_pid" 2>/dev/null
    fi
done
echo frozen
            `, 10000).catch(() => {});
            runtimeState.running = false;

            // 直供模式下先关闭直供，避免与 restrict_chg 冲突
            // 【5.3.1修复】使用实际直供状态判断，覆盖手动直供与自动直供两种场景
            await refreshBypassDisplayState().catch(() => {});
            if (bypassDisplayActive) {
                await runShellWithRoot(disableBypassShell, 6000);
                // 等待内核退出直供，最多6秒
                for (let i = 0; i < 6; i++) {
                    await sleep(1000);
                    await refreshBypassDisplayState().catch(() => {});
                    if (!bypassDisplayActive) break;
                }
            }
            // 断充 → 翻转 charging_enabled 触发重采样 → 触发 uevent 强制系统刷新电量 → 恢复
            // 拆成多次短调用，避免长时间阻塞 shell 触发 abort
            const CHG = CONFIG.SYS_PATHS.BATTERY_CTRL;
            const refreshShell = `for u in /sys/class/power_supply/battery/uevent /sys/class/power_supply/bms/uevent /sys/class/power_supply/usb/uevent /sys/class/power_supply/dc/uevent; do [ -e "$u" ] && echo change > "$u" 2>/dev/null; done; udevadm trigger --action=change --subsystem-match=power_supply 2>/dev/null; echo OK`;

            // 1. 断开充电
            await runShellWithRoot(`echo 0 > ${CHG} 2>/dev/null; echo OK`, 5000).catch(() => {});
            await sleep(3000);

            // 2. 短暂恢复充电，翻转 charging_enabled 触发电量计重新采样
            await runShellWithRoot(`echo 1 > ${CHG} 2>/dev/null; echo OK`, 5000).catch(() => {});
            await sleep(1500);

            // 3. 再次断充，status 变化强制系统重新评估电量
            await runShellWithRoot(`echo 0 > ${CHG} 2>/dev/null; echo OK`, 5000).catch(() => {});
            await sleep(2000);

            // 4. 触发 uevent + udevadm 刷新
            await runShellWithRoot(refreshShell, 5000).catch(() => {});
            await sleep(2000);

            // 5. 恢复充电（同时恢复restrict，防止单独充电保护停充状态残留）
            const res = await runShellWithRoot(`echo 1 > ${CHG} 2>/dev/null; echo 0 > ${CONFIG.SYS_PATHS.BYPASS_QCOM.RESTRICT_CHG} 2>/dev/null; echo 1000000 > ${CONFIG.SYS_PATHS.BYPASS_QCOM.RESTRICT_CUR} 2>/dev/null; ${refreshShell}`, 8000).catch(() => ({ success: false, content: "" }));
            await sleep(2000);

            // 6. 再次触发刷新
            await runShellWithRoot(refreshShell, 5000).catch(() => {});
            await sleep(3000);

            if (res.success) {
                createToast("校准完成，已触发电量计重新采样刷新", "green");
                await fetchAllBatteryData();
            } else {
                createToast("电量校准未完全成功，请重试", "orange");
            }
        } catch (error) {
            createToast(`电量校准失败：${error.message}`, "red");
        } finally {
            btn.disabled = false;
            btn.textContent = "电量校准";
            // 【5.65改造】SIGCONT 唤醒被冻结的后台，从暂停点继续，不重启进程。
            // finally 保证无论校准成功/失败/中途异常，后台都会被唤醒。
            await runShellWithRoot(`
pid_is_script() {
    check_pid="$1"; expected_script="$2"
    [ -n "$check_pid" ] || return 1
    [ -r "/proc/$check_pid/cmdline" ] || return 1
    tr '\\000' '\\n' < "/proc/$check_pid/cmdline" 2>/dev/null | grep -Fxq "$expected_script"
}
for cmdline_file in /proc/[0-9]*/cmdline; do
    [ -r "$cmdline_file" ] || continue
    scan_pid="$(echo "$cmdline_file" | cut -d/ -f3)"
    if pid_is_script "$scan_pid" ${CONFIG.PLUGIN.WATCHDOG_BIN} || pid_is_script "$scan_pid" ${CONFIG.PLUGIN.BIN}; then
        kill -CONT "$scan_pid" 2>/dev/null
    fi
done
echo resumed
            `, 10000).catch(err => console.warn("校准后唤醒后台失败:", err));
            // 唤醒后如实刷新运行状态
            runtimeState.running = await isBackendRunning().catch(() => true);
        }
    }
    // 点击"电量校准"按钮 → 弹出诊断面板
    DomUtil.get("calibrate_battery_btn").addEventListener("click", async () => {
        const btn = DomUtil.get("calibrate_battery_btn");
        if (btn.disabled) return;
        btn.disabled = true;
        btn.textContent = "读取数据...";
        try {
            const r = await runShellWithRoot(`
echo 'CAPACITY='$(cat /sys/class/power_supply/battery/capacity 2>/dev/null | tr -d '\\r\\n\\t ')
echo 'CHARGE_COUNTER='$(cat /sys/class/power_supply/battery/charge_counter 2>/dev/null | tr -d '\\r\\n\\t ')
echo 'CHARGE_FULL='$(cat /sys/class/power_supply/battery/charge_full 2>/dev/null | tr -d '\\r\\n\\t ')
echo 'CHARGE_FULL_DESIGN='$(cat /sys/class/power_supply/battery/charge_full_design 2>/dev/null | tr -d '\\r\\n\\t ')
echo 'VOLTAGE='$(cat /sys/class/power_supply/battery/voltage_now 2>/dev/null | tr -d '\\r\\n\\t ')
echo 'FAKE_SOC='$(cat /sys/class/qcom-battery/fake_soc 2>/dev/null | tr -d '\\r\\n\\t ')
echo 'TEMP='$(cat /sys/class/power_supply/battery/temp 2>/dev/null | tr -d '\\r\\n\\t ')
echo 'STATUS='$(cat /sys/class/power_supply/battery/status 2>/dev/null | tr -d '\\r\\n\\t ')
            `, 5000);
            if (r.success) {
                showDiagPanel(r.content);
            } else {
                createToast("读取电池数据失败", "red");
            }
        } catch (err) {
            createToast(`读取数据失败：${err.message}`, "red");
        } finally {
            btn.disabled = false;
            btn.textContent = "电量校准";
        }
    });

    // 美化诊断弹窗
    function showDiagPanel(rawText) {
            // 移除已有弹窗
            const old = document.getElementById("diag_overlay");
            if (old) old.remove();

            const kv = {};
            rawText.split('\n').forEach(line => {
                const i = line.indexOf('=');
                if (i > 0) kv[line.slice(0, i).trim()] = line.slice(i + 1).trim();
            });

            const capacity = parseInt(kv.CAPACITY) || 0;
            const cc = parseInt(kv.CHARGE_COUNTER) || 0;
            const cf = parseInt(kv.CHARGE_FULL) || 0;
            const cfd = parseInt(kv.CHARGE_FULL_DESIGN) || 0;
            const voltage = parseInt(kv.VOLTAGE) || 0;
            const fakeSoc = parseInt(kv.FAKE_SOC) || 0;
            const temp = parseInt(kv.TEMP) || 0;
            const status = kv.STATUS || "未知";

            // 计算浮点SOC
            let floatSOC = "—";
            let sysDisplay = capacity;
            if (cc > 0 && cf > 0) {
                const f = (cc / cf) * 100;
                floatSOC = f.toFixed(2) + "%";
                const rounded = Math.round(f);
                if (rounded > capacity) sysDisplay = rounded;
                else if (rounded === capacity && f > capacity) sysDisplay = capacity + 1;
                else sysDisplay = capacity;
            }

            // 健康度
            let health = "—";
            if (cf > 0 && cfd > 0) {
                health = Math.min(Math.round((cf / cfd) * 100), 100) + "%";
            }

            // 电压转换 µV→V
            const voltStr = voltage > 0 ? (voltage / 1000000).toFixed(3) + "V" : "—";
            // 温度转换 0.1°C→°C
            const tempStr = temp > 0 ? (temp / 10).toFixed(1) + "°C" : "—";

            // 状态翻译
            const statusMap = { Charging: "充电中", Discharging: "放电中", Full: "已充满", "Not charging": "未充电" };
            const statusCn = statusMap[status] || status;

            const overlay = document.createElement("div");
            overlay.id = "diag_overlay";
            overlay.style.cssText = "position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.6);backdrop-filter:blur(6px);";
            overlay.innerHTML = `
                <div style="width:90%;max-width:380px;max-height:85vh;overflow-y:auto;background:linear-gradient(145deg,#1a1a2e,#16213e);border:1px solid rgba(189,147,249,0.2);border-radius:16px;padding:0;font-family:-apple-system,'PingFang SC','Noto Sans CJK SC',sans-serif;color:#f8f8f2;box-shadow:0 8px 32px rgba(0,0,0,0.4);">
                    <!-- 标题栏 -->
                    <div style="display:flex;align-items:center;justify-content:space-between;padding:14px 18px;border-bottom:1px solid rgba(255,255,255,0.06);">
                        <span style="font-size:15px;font-weight:600;color:#bd93f9;">📊 电量诊断报告</span>
                        <span id="diag_close_btn" style="width:28px;height:28px;display:flex;align-items:center;justify-content:center;border-radius:50%;background:rgba(255,255,255,0.08);cursor:pointer;font-size:16px;color:#6272a4;">✕</span>
                    </div>
                    <!-- 内容区 -->
                    <div style="padding:14px 18px;">
                        <!-- 真实电量 -->
                        <div style="background:rgba(139,233,253,0.08);border:1px solid rgba(139,233,253,0.15);border-radius:12px;padding:14px;text-align:center;margin-bottom:14px;">
                            <div style="font-size:11px;color:#8be9fd;margin-bottom:4px;">真实电量</div>
                            <div style="font-size:32px;font-weight:700;color:#f8f8f2;">${capacity}<span style="font-size:16px;">%</span></div>
                            <div style="font-size:10px;color:#6272a4;margin-top:2px;">浮点SOC: ${floatSOC}</div>
                        </div>

                        <!-- 详细数据 -->
                        <div style="font-size:11px;color:#6272a4;margin-bottom:8px;font-weight:600;">详细数据</div>
                        <div style="display:flex;flex-direction:column;gap:7px;">
                            <div style="display:flex;justify-content:space-between;align-items:center;padding:7px 10px;background:rgba(255,255,255,0.03);border-radius:8px;">
                                <span style="font-size:12px;color:#8be9fd;">电池电压</span>
                                <span style="font-size:13px;font-weight:600;color:#f8f8f2;font-family:monospace;">${voltStr}</span>
                            </div>
                            <div style="display:flex;justify-content:space-between;align-items:center;padding:7px 10px;background:rgba(255,255,255,0.03);border-radius:8px;">
                                <span style="font-size:12px;color:#8be9fd;">电池温度</span>
                                <span style="font-size:13px;font-weight:600;color:#f8f8f2;font-family:monospace;">${tempStr}</span>
                            </div>
                            <div style="display:flex;justify-content:space-between;align-items:center;padding:7px 10px;background:rgba(255,255,255,0.03);border-radius:8px;">
                                <span style="font-size:12px;color:#8be9fd;">充电状态</span>
                                <span style="font-size:13px;font-weight:600;color:#f8f8f2;">${statusCn}</span>
                            </div>
                            <div style="display:flex;justify-content:space-between;align-items:center;padding:7px 10px;background:rgba(255,255,255,0.03);border-radius:8px;">
                                <span style="font-size:12px;color:#8be9fd;">健康度</span>
                                <span style="font-size:13px;font-weight:600;color:#50fa7b;font-family:monospace;">${health}</span>
                            </div>
                            <div style="display:flex;justify-content:space-between;align-items:center;padding:7px 10px;background:rgba(255,255,255,0.03);border-radius:8px;">
                                <span style="font-size:12px;color:#8be9fd;">高通电量补偿值</span>
                                <span style="font-size:13px;font-weight:600;color:#ffb86c;font-family:monospace;">${fakeSoc}${fakeSoc < 0 ? " (负向修正)" : ""}</span>
                            </div>
                        </div>

                        <!-- 库仑计原始数据 -->
                        <div style="font-size:11px;color:#6272a4;margin:12px 0 8px;font-weight:600;">库仑计原始数据</div>
                        <div style="background:rgba(0,0,0,0.2);border-radius:8px;padding:10px;font-family:monospace;font-size:11px;line-height:1.8;color:#6272a4;">
                            <div>charge_counter = <span style="color:#f8f8f2;">${cc > 0 ? cc.toLocaleString() + " µAh" : "不存在"}</span></div>
                            <div>charge_full = <span style="color:#f8f8f2;">${cf > 0 ? cf.toLocaleString() + " µAh" : "不存在"}</span></div>
                            <div>charge_full_design = <span style="color:#f8f8f2;">${cfd > 0 ? cfd.toLocaleString() + " µAh" : "不存在"}</span></div>
                        </div>

                        <!-- 说明 -->
                        <div style="margin-top:12px;padding:10px 12px;background:rgba(139,233,253,0.05);border-radius:8px;font-size:11px;color:#6272a4;line-height:1.6;">
                            💡 电量补偿值为负数表示高通驱动在做负向修正，属正常现象，不影响使用。
                        </div>
                    </div>
                    <!-- 底部按钮 -->
                    <div style="padding:10px 18px 14px;border-top:1px solid rgba(255,255,255,0.06);display:flex;gap:8px;">
                        <button id="diag_calib_btn" style="flex:1;padding:10px;border:none;border-radius:10px;background:linear-gradient(90deg,#ff8787,#ffb86c);color:#1e1e2e;font-size:14px;font-weight:600;cursor:pointer;">🔋 开始校准</button>
                        <button id="diag_ok_btn" style="flex:1;padding:10px;border:none;border-radius:10px;background:linear-gradient(90deg,#bd93f9,#8be9fd);color:#1e1e2e;font-size:14px;font-weight:600;cursor:pointer;">关闭</button>
                    </div>
                </div>
            `;
            document.body.appendChild(overlay);

            // 关闭事件
            const close = () => overlay.remove();
            overlay.querySelector("#diag_close_btn").addEventListener("click", close);
            overlay.querySelector("#diag_ok_btn").addEventListener("click", close);
            overlay.querySelector("#diag_calib_btn").addEventListener("click", () => {
                close();
                executeCalibration();
            });
            overlay.addEventListener("click", (e) => { if (e.target === overlay) close(); });
        }

    // ====================== 【5.70新增】充电统计面板 ======================
    function fmtSesDuration(sec) {
        sec = Math.max(0, NumUtil.safeInt(sec, 0));
        if (sec < 60) return `${sec}秒`;
        const h = Math.floor(sec / 3600);
        const m = Math.round((sec % 3600) / 60);
        return h > 0 ? `${h}小时${m}分` : `${m}分钟`;
    }
    function fmtSesTime(epoch) {
        const d = new Date(NumUtil.safeInt(epoch, 0) * 1000);
        if (isNaN(d.getTime())) return "--";
        const pad = n => String(n).padStart(2, "0");
        return `${d.getMonth() + 1}/${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
    }
    // 【5.73新增】日期标签：今天/昨天/M月D日（历史卡片时间轴直觉化）
    function fmtSesDayLabel(epoch) {
        const d = new Date(NumUtil.safeInt(epoch, 0) * 1000);
        if (isNaN(d.getTime())) return "";
        const now = new Date();
        const sameDay = (a, b) => a.getFullYear() === b.getFullYear() &&
            a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
        const yest = new Date(now.getTime() - 86400000);
        if (sameDay(d, now)) return "今天";
        if (sameDay(d, yest)) return "昨天";
        return `${d.getMonth() + 1}月${d.getDate()}日`;
    }
    let sesPanelTimer = null;
    let sesPanelClosed = false;
    async function renderSessionStatsPanel(containerEl) {
        const plg = CONFIG.PLUGIN;
        const res = await runShellWithRoot(`
echo "SESLOG_BEGIN"
cat ${plg.DIR}/sessions.log 2>/dev/null || true
echo "SESLOG_END"
echo "SNAP_BEGIN"
cat /tmp/battery_session.state 2>/dev/null || true
echo "SNAP_END"
echo "MON_BEGIN"
cat ${plg.DIR}/monthly.state 2>/dev/null || true
echo "MON_END"
echo "LIVE_CAP=$(cat /sys/class/power_supply/battery/capacity 2>/dev/null | tr -d '\r\n\t ')"
echo "LIVE_USB=$(cat /sys/class/power_supply/usb/current_now 2>/dev/null | tr -d '\r\n\t ')"
        `, 6000);

        const kv = {};
        (String(res.content || "").match(/^LIVE_[A-Z]+=.*$/gm) || []).forEach(line => {
            const i = line.indexOf("=");
            kv[line.slice(0, i)] = line.slice(i + 1).trim();
        });
        const snap = {};
        const snapMatch = String(res.content || "").match(/SNAP_BEGIN\r?\n([\s\S]*?)\r?\nSNAP_END/);
        if (snapMatch) snapMatch[1].split("\n").forEach(line => {
            const i = line.indexOf("=");
            if (i > 0) snap[line.slice(0, i).trim()] = line.slice(i + 1).trim();
        });
        // 【5.73新增】月度累计：mon=YYYYMM out_mah/byp_mah（后台ses_mon_*维护）
        const mon = {};
        const monMatch = String(res.content || "").match(/MON_BEGIN\r?\n([\s\S]*?)\r?\nMON_END/);
        if (monMatch) monMatch[1].split("\n").forEach(line => {
            const i = line.indexOf("=");
            if (i > 0) mon[line.slice(0, i).trim()] = line.slice(i + 1).trim();
        });
        const histLines = [];
        const logMatch = String(res.content || "").match(/SESLOG_BEGIN\r?\n([\s\S]*?)\r?\nSESLOG_END/);
        if (logMatch) logMatch[1].split("\n").forEach(l => {
            if (l.startsWith("S|")) histLines.push(l.split("|"));
        });

        const active = snap.active === "1";
        const nowSec = Math.floor(Date.now() / 1000);
        const liveCap = NumUtil.safeInt(kv.LIVE_CAP, 0);

        // ---- 当前会话区 ----
        let currentHtml;
        if (active) {
            const outMwh = NumUtil.safeInt(snap.out_mwh, 0);
            const chgMwh = NumUtil.safeInt(snap.chg_mwh, 0);
            const bypMwh = NumUtil.safeInt(snap.byp_mwh, 0);
            // 【6.11修复】等效mAh换算电压固定3.85V锂电池标称：5.80的动态平均电压
            // (chg_mwh/chg_mah)随充电进程漂移(3.9→4.1V)，直供↔充电交替时已累积的
            // 直供/输出mAh被反复重算出现回跳(实测3400→3300锯齿)；固定标称后数值
            // 单调递增，四项同口径严格闭合，mAh原口径降为小字(Wh为准)
            const avgV = 3.85;
            const outEq = Math.round(outMwh / avgV);
            const chgEq = Math.round(chgMwh / avgV);
            const bypEq = Math.round(bypMwh / avgV);
            // 【5.97改造】设备耗损=充电头输出-充入+电池放电(三项同窗从插电0秒积分对齐)。
            // 5.96用库仑计30s基准差值，实测暴露窗口错位：输出从0秒累计而净变化从30秒起算，
            // 插电头30秒的快充补电计入输出却不在净变化窗口→短会话耗损虚高(2分钟场虚增60%)。
            // 5.97改放电方向独立积分(此前放电电流被丢弃)：垫付/尖峰放电全部入账，
            // 输出/充入/放电同一时钟窗口严格闭合，无基准、无等待、无模式判断
            const disMwh = NumUtil.safeInt(snap.dis_mwh, 0);
            const disEq = Math.round(disMwh / avgV);
            // 【6.12修复】账本三段闭合口径：充入+直供+损耗=输出(电池等效)。
            // 5.97的"耗损=输出−充入+放电"是设备总消耗口径，与直供卡大量重叠
            // (直供场景两者近似相等)，三卡加和>100%且与进度条(旧代码已做byp
            // 扣减)自相矛盾。损耗改为纯未归类损耗=输出−充入−直供(转换/线损
            // 为主)；电池净变化(放电−充入)降级为公式行附注，信息不丢失。
            const lossMwh = Math.max(0, outMwh - chgMwh - bypMwh);
            const lossEq = Math.round(lossMwh / avgV);
            // 带符号净变化(mAh，正=净亏/负=净充)：公式行附注展示电池净变化
            const netLossMah = disEq - chgEq;
            const wpct = v => outEq > 0 ? Math.min(100, Math.round(v / outEq * 100)) : 0;
            const peakMa = Math.round(NumUtil.safeInt(snap.peak_ua, 0) / 1000);
            const startCap = NumUtil.safeInt(snap.start_cap, 0);
            const liveUsbMa = NumUtil.safeInt(kv.LIVE_USB, 0);
            const liveUsbMaAbs = Math.abs(liveUsbMa) > 0 ? Math.round(Math.abs(liveUsbMa) / 1000) : 0;
            const elapsed = Math.max(0, nowSec - NumUtil.safeInt(snap.start, nowSec));
            // 【5.84新增】能量账本合计行直观化：mWh÷小时=平均功率，
            // 把抽象的mWh总量翻译成"平均X W × 时长"，普通用户可读；须置于
            // elapsed定义之后（const暂时性死区：先取用即抛ReferenceError）
            const avgW = (outMwh > 0 && elapsed > 60) ? (outMwh / (elapsed / 3600) / 1000).toFixed(2) : null;
            currentHtml = `
                <div style="background:rgba(80,250,123,0.08);border:1px solid rgba(80,250,123,0.2);border-radius:12px;padding:14px;margin-bottom:14px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
                        <span style="font-size:13px;font-weight:600;color:#50fa7b;">● 当前会话（进行中）</span>
                        <span style="font-size:11px;color:#6272a4;">始于 ${fmtSesTime(snap.start)} · 已插电 ${fmtSesDuration(elapsed)}</span>
                    </div>
                    <div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:7px;">
                        <div style="background:rgba(255,255,255,0.03);border-radius:8px;padding:8px 10px;">
                            <div style="font-size:10px;color:#6272a4;">电量</div>
                            <div style="font-size:15px;font-weight:700;color:#f8f8f2;">${startCap}% → ${liveCap}%</div>
                        </div>
                        <div style="background:rgba(255,255,255,0.03);border-radius:8px;padding:8px 10px;">
                            <div style="font-size:10px;color:#6272a4;">充入电池</div>
                            <div style="font-size:15px;font-weight:700;color:#8be9fd;">${chgEq} mAh</div>
                        </div>
                        <div style="background:rgba(255,255,255,0.03);border-radius:8px;padding:8px 10px;">
                            <div style="font-size:10px;color:#6272a4;">充电头累计输出 <span style="font-size:8px;background:rgba(139,233,253,0.2);color:#8be9fd;border-radius:3px;padding:0px 4px;">电池等效</span></div>
                            <div style="font-size:15px;font-weight:700;color:#ffb86c;">${outEq} mAh</div>
                        </div>
                        <div style="background:rgba(255,255,255,0.03);border-radius:8px;padding:8px 10px;">
                            <div style="font-size:10px;color:#6272a4;">其中直供输出 <span style="font-size:8px;background:rgba(139,233,253,0.2);color:#8be9fd;border-radius:3px;padding:0px 4px;">电池等效</span></div>
                            <div style="font-size:15px;font-weight:700;color:#bd93f9;">${bypEq} mAh</div>
                        </div>
                        <div style="background:rgba(255,255,255,0.03);border-radius:8px;padding:8px 10px;">
                            <div style="font-size:10px;color:#6272a4;">本次峰值电流</div>
                            <div style="font-size:15px;font-weight:700;color:#f8f8f2;">${peakMa} mA</div>
                        </div>
                        <div style="background:rgba(255,255,255,0.03);border-radius:8px;padding:8px 10px;">
                            <div style="font-size:10px;color:#6272a4;">当前充电头电流</div>
                            <div style="font-size:15px;font-weight:700;color:#f8f8f2;">${liveUsbMaAbs} mA</div>
                        </div>
                    </div>
                    <div style="margin-top:10px;background:rgba(139,233,253,0.05);border:1px solid rgba(139,233,253,0.15);border-radius:10px;padding:10px 12px;">
                        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                            <span style="font-size:12px;font-weight:600;color:#8be9fd;">⚡ 能量账本</span>
                            <span style="font-size:12px;font-weight:700;color:#ffb86c;">合计 ${outEq} <span style="font-size:9px;font-weight:400;color:#ffb86c;">mAh</span><span style="font-size:8px;background:rgba(139,233,253,0.2);color:#8be9fd;border-radius:4px;padding:1px 5px;margin-left:4px;">电池等效</span></span>
                        </div>
                        <div style="display:flex;height:12px;border-radius:6px;overflow:hidden;background:rgba(255,255,255,0.05);box-shadow:inset 0 1px 3px rgba(0,0,0,0.25);">
                            <div style="width:${wpct(chgEq)}%;background:linear-gradient(180deg,#a8e9fd,#7bd6f2);"></div>
                            <div style="width:${wpct(bypEq)}%;background:linear-gradient(180deg,#d4b6fa,#b589f5);"></div>
                            <div style="width:${wpct(lossEq)}%;background:linear-gradient(90deg,#b589f5,#ff79c6);"></div>
                        </div>
                        <div style="display:flex;justify-content:center;align-items:center;gap:8px;margin-top:6px;">
                            <span style="display:inline-flex;align-items:center;gap:5px;background:rgba(139,233,253,0.08);border:1px solid rgba(139,233,253,0.15);border-radius:12px;padding:3px 12px;font-size:10px;white-space:nowrap;">
                                <span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:#8be9fd;"></span>
                                <span style="color:#8be9fd;">充入</span>
                                <span style="font-weight:700;color:#8be9fd;">${wpct(chgEq)}%</span>
                            </span>
                            <span style="display:inline-flex;align-items:center;gap:5px;background:linear-gradient(90deg,rgba(189,147,249,0.12),rgba(255,121,198,0.12));border:1px solid rgba(255,121,198,0.18);border-radius:12px;padding:3px 12px;font-size:10px;white-space:nowrap;">
                                <span style="display:inline-block;width:12px;height:7px;border-radius:3px;background:linear-gradient(90deg,#bd93f9,#ff79c6);"></span>
                                <span style="color:#ff79c6;">耗损</span>
                                <span style="font-weight:700;color:#ff79c6;">${wpct(lossEq)}%</span>
                            </span>
                        </div>
                        <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;font-size:11px;margin-top:6px;">
                            <div style="background:rgba(139,233,253,0.06);border-radius:8px;padding:7px 8px;"><div style="font-size:10px;color:#8be9fd;">● 充入电池</div><div style="font-size:14px;font-weight:700;color:#f8f8f2;">${chgEq} mAh</div><div style="font-size:9px;color:#6272a4;">${(chgMwh / 1000).toFixed(2)} Wh · ${wpct(chgEq)}%</div></div>
                            <div style="background:rgba(189,147,249,0.06);border-radius:8px;padding:7px 8px;"><div style="font-size:10px;color:#bd93f9;">● 直供设备</div><div style="font-size:14px;font-weight:700;color:#f8f8f2;">${bypEq} mAh</div><div style="font-size:9px;color:#6272a4;">${(bypMwh / 1000).toFixed(2)} Wh · ${wpct(bypEq)}%</div></div>
                            <div style="background:rgba(255,121,198,0.06);border-radius:8px;padding:7px 8px;"><div style="font-size:10px;color:#ff79c6;">● 其他损耗</div><div style="font-size:14px;font-weight:700;color:#f8f8f2;">${lossEq} mAh</div><div style="font-size:9px;color:#6272a4;">${(lossMwh / 1000).toFixed(2)} Wh · ${wpct(lossEq)}%</div></div>
                        </div>
                        <div style="margin-top:6px;font-size:10px;color:#6272a4;text-align:center;line-height:1.8;background:rgba(255,255,255,0.03);border-radius:6px;padding:5px 8px;"><span style="color:#ff79c6;font-weight:700;">其他损耗 ${lossEq}</span> = <span style="color:#f8f8f2;font-weight:700;">充电头输出 ${outEq}</span> − <span style="color:#8be9fd;">充入 ${chgEq}</span> − <span style="color:#bd93f9;">直供 ${bypEq}</span> <span style="color:#6272a4;">mAh</span>${netLossMah > 0 ? ` <span style="color:#ff79c6;">（电池净亏 ${netLossMah} mAh）</span>` : netLossMah < 0 ? ` <span style="color:#8be9fd;">（电池净充 ${Math.abs(netLossMah)} mAh）</span>` : ` <span style="color:#6272a4;">（电池零净变化）</span>`}</div>
                        <div style="margin-top:6px;background:rgba(139,233,253,0.05);border:1px solid rgba(139,233,253,0.12);border-radius:6px;padding:5px 8px;text-align:center;font-size:10px;color:#6272a4;">⚡ 总能量 <span style="color:#8be9fd;font-weight:700;">${(outMwh / 1000).toFixed(2)} Wh</span>${avgW ? ` · ≈ 平均功率 <span style="color:#8be9fd;font-weight:700;">${avgW} W</span> × ${fmtSesDuration(elapsed)}` : ""}</div>
                    </div>
                    <div style="margin-top:8px;font-size:10px;color:#6272a4;">注：数据每1秒自动刷新（面板已开启自动更新）</div>
                </div>`;
        } else {
            currentHtml = `
                <div style="background:rgba(98,114,164,0.08);border:1px solid rgba(98,114,164,0.2);border-radius:12px;padding:14px;margin-bottom:14px;text-align:center;">
                    <span style="font-size:12px;color:#6272a4;">当前未插电，无进行中会话</span>
                </div>`;
        }

        // ---- 历史区 ----
        // 【5.73改造】最新记录置顶（文件追加序倒序渲染），日结条目显示完整时间区间
        let histHtml;
        if (histLines.length === 0) {
            histHtml = `<div style="text-align:center;padding:18px 0;font-size:12px;color:#6272a4;">暂无历史记录</div>`;
        } else {
            histHtml = [...histLines].reverse().map(f => {
                const flag = f[1] === "1";
                const start = NumUtil.safeInt(f[2], 0);
                const dur = NumUtil.safeInt(f[3], 0);
                const outMah = NumUtil.safeInt(f[4], 0);
                const bypMah = NumUtil.safeInt(f[5], 0);
                const chgMah = Math.round(NumUtil.safeInt(f[6], 0) / 1000);
                const sCap = NumUtil.safeInt(f[7], 0);
                const eCap = NumUtil.safeInt(f[8], 0);
                const peakMa = NumUtil.safeInt(f[9], 0);
                // 【5.80改造】能量账本三段式（闭合，电池等效mAh）：输出=充入+直供+耗损；
                // 旧格式记录(f[10]~f[12]缺失)兜底0，不显示能量段
                const outMwh = NumUtil.safeInt(f[10], 0);
                const chgMwh = NumUtil.safeInt(f[11], 0);
                const bypMwh = NumUtil.safeInt(f[12], 0);
                const lossMwh = Math.max(0, outMwh - chgMwh - bypMwh);
                // 【6.11修复】换算电压固定3.85V标称（与当前会话面板同口径），
                // 消除充电平均电压漂移导致的mAh跨渲染回跳；旧记录（无能量字段）保持原值
                const hAvgV = 3.85;
                const hOutEq = outMwh > 0 ? Math.round(outMwh / hAvgV) : outMah;
                const hBypEq = outMwh > 0 ? Math.round(bypMwh / hAvgV) : bypMah;
                const hChgEq = outMwh > 0 ? Math.round(chgMwh / hAvgV) : chgMah;
                // 【6.12修复】历史耗损口径统一为闭合式：输出−充入−直供(与当前会话面板一致)。
                // 5.97的mWh分支(输出−充入+放电)是设备总消耗口径，与本处mAh兜底分支
                // (输出−直供−充入+放电)口径不一致，且与直供卡大量重叠导致加和>输出；
                // 旧口径会话的直供偏低部分自动落入损耗，加和仍=输出，自洽不回跳。
                // f[13]/f[14]放电字段不再进耗损公式；5.96测试期记录可在面板清空历史
                const hLossEq = outMwh > 0
                    ? Math.max(0, Math.round((outMwh - chgMwh - bypMwh) / hAvgV))
                    : Math.max(0, outMah - bypMah - chgMah);
                // 【5.92新增】能量格加平均功率解释（能量÷时长÷1000），让用户看懂mWh
                const hAvgW = (outMwh > 0 && dur > 60) ? (outMwh / (dur / 3600) / 1000).toFixed(2) : null;
                const timeRange = flag
                    ? `${fmtSesTime(start)} → ${fmtSesTime(start + dur)}`
                    : fmtSesTime(start);
                return `
                    <div style="background:rgba(255,255,255,0.03);border-radius:10px;padding:10px 12px;margin-bottom:8px;">
                        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                            <span style="font-size:12px;font-weight:600;color:#f8f8f2;">
                                <span style="background:${flag ? "rgba(189,147,249,0.2)" : "rgba(139,233,253,0.2)"};color:${flag ? "#bd93f9" : "#8be9fd"};border-radius:4px;padding:1px 6px;font-size:10px;">${flag ? "24h日结" : "拔线结算"}</span>
                                ${timeRange}
                            </span>
                            <span style="font-size:11px;color:#6272a4;">${fmtSesDayLabel(start)} · ${fmtSesDuration(dur)}</span>
                        </div>
                        <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;font-size:11px;">
                            <div style="background:rgba(255,255,255,0.04);border-radius:6px;padding:6px 4px;text-align:center;"><div style="font-size:9px;color:#ffb86c;">充电头输出</div><div style="font-size:11px;font-weight:700;color:#f8f8f2;">${hOutEq} <span style="font-size:9px;font-weight:400;">mAh</span></div></div>
                            <div style="background:rgba(255,255,255,0.04);border-radius:6px;padding:6px 4px;text-align:center;"><div style="font-size:9px;color:#bd93f9;">直供输出</div><div style="font-size:11px;font-weight:700;color:#f8f8f2;">${hBypEq} <span style="font-size:9px;font-weight:400;">mAh</span></div></div>
                            <div style="background:rgba(255,255,255,0.04);border-radius:6px;padding:6px 4px;text-align:center;"><div style="font-size:9px;color:#8be9fd;">充入电池</div><div style="font-size:11px;font-weight:700;color:#f8f8f2;">${hChgEq} <span style="font-size:9px;font-weight:400;">mAh</span></div></div>
                            <div style="background:rgba(255,255,255,0.04);border-radius:6px;padding:6px 4px;text-align:center;"><div style="font-size:9px;color:#ff79c6;">其他损耗</div><div style="font-size:11px;font-weight:700;color:#f8f8f2;">${hLossEq} <span style="font-size:9px;font-weight:400;">mAh</span></div></div>
                        </div>
                        <div style="margin-top:6px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;">
                            <div style="background:rgba(255,255,255,0.04);border-radius:6px;padding:6px;text-align:center;">
                                <div style="font-size:9px;color:#6272a4;">电量</div>
                                <div style="font-size:11px;font-weight:700;color:#f8f8f2;">${sCap}% → ${eCap}%</div>
                            </div>
                            <div style="background:rgba(255,255,255,0.04);border-radius:6px;padding:6px;text-align:center;">
                                <div style="font-size:9px;color:#6272a4;">峰值</div>
                                <div style="font-size:11px;font-weight:700;color:#f8f8f2;">${peakMa} mA</div>
                            </div>
                            <div style="background:rgba(255,255,255,0.04);border-radius:6px;padding:6px;text-align:center;">
                                <div style="font-size:9px;color:#6272a4;">能量</div>
                                <div style="font-size:11px;font-weight:700;color:#f8f8f2;">${outMwh > 0 ? (outMwh / 1000).toFixed(2) + " Wh" : "—"}</div>
                                ${hAvgW ? `<div style="font-size:8px;color:#6272a4;margin-top:2px;">≈ 平均 ${hAvgW} W</div>` : ""}
                            </div>
                        </div>
                    </div>`;
            }).join("");
        }

        // ---- 当月累计区（5.73新增：跨会话累计，每月1日自动清零）----
        const monOut = NumUtil.safeInt(mon.out_mah, 0);
        const monByp = NumUtil.safeInt(mon.byp_mah, 0);
        const monChg = NumUtil.safeInt(mon.chg_mah, 0);
        // 【5.82新增】月度能量累计(等效mAh换算)
        // 【6.11修复】换算电压固定3.85V标称（与当前会话/历史面板同口径），
        // 消除月度充电平均电压漂移导致的mAh回跳；旧格式无能量字段兜底原mAh
        const monOutMwh = NumUtil.safeInt(mon.out_mwh, 0);
        const monBypMwh = NumUtil.safeInt(mon.byp_mwh, 0);
        const monChgMwh = NumUtil.safeInt(mon.chg_mwh, 0);
        const monAvgV = 3.85;
        const monOutEq = monOutMwh > 0 ? Math.round(monOutMwh / monAvgV) : monOut;
        const monBypEq = monOutMwh > 0 ? Math.round(monBypMwh / monAvgV) : monByp;
        const monChgEq = monOutMwh > 0 ? Math.round(monChgMwh / monAvgV) : monChg;
        // 【6.12修复】月度耗损口径统一为闭合式：输出−充入−直供(与当前会话/历史一致)。
        // 旧口径(输出−充入+放电)与直供卡大量重叠，且mAh兜底分支本就扣减直供，
        // 两分支口径不一致；口径切换前的旧累计直供偏低部分自动落入损耗，
        // 加和仍=输出，自洽不回跳
        const monLossEq = monOutMwh > 0
            ? Math.max(0, monOutEq - monChgEq - monBypEq)
            : Math.max(0, monOut - monByp - monChg);
        // 【5.93新增】月度总能量累积(Wh)+月均功率(W)：mWh数值太长不便阅读，
        // 总能量用Wh一位小数展示、平均功率用W展示(=月度输出mWh÷月度插电秒数÷1000)；
        // 时长取后台月度累计插电秒数mon.sec(旧格式monthly.state无sec键兜底0，
        // 此时仅显示Wh不显示功率)；功率显示门槛1小时，避免月初短时数据虚高
        const monSec = NumUtil.safeInt(mon.sec, 0);
        const monWh = monOutMwh > 0 ? (monOutMwh / 1000).toFixed(2) : null;
        const monAvgW = (monOutMwh > 0 && monSec >= 3600) ? (monOutMwh / (monSec / 3600) / 1000).toFixed(2) : null;
        // 【5.95新增】月度mAh改Ah一位小数：月度累计是跨会话叠加值，4~5位数mAh
        // 在窄卡片里单位频繁换行(实测"h"掉行)；升Ah后与总能量条"27.8 Wh"同为
        // 小数+大单位风格，排版稳定不换行；会话/历史区数值小仍用mAh不动
        const monOutAh = (monOutEq / 1000).toFixed(2);
        const monBypAh = (monBypEq / 1000).toFixed(2);
        const monChgAh = (monChgEq / 1000).toFixed(2);
        const monLossAh = (monLossEq / 1000).toFixed(2);
        const monLabel = mon.mon && /^\d{6}$/.test(mon.mon)
            ? `${mon.mon.slice(0, 4)}年${parseInt(mon.mon.slice(4), 10)}月`
            : "本月";
        const monHtml = `
            <div style="background:linear-gradient(145deg,rgba(189,147,249,0.10),rgba(139,233,253,0.06));border:1px solid rgba(189,147,249,0.25);border-radius:12px;padding:12px 14px;margin-bottom:14px;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                    <span style="font-size:12px;font-weight:600;color:#bd93f9;">📅 ${monLabel}累计 <span style="font-size:8px;background:rgba(139,233,253,0.2);color:#8be9fd;border-radius:3px;padding:0px 4px;margin-left:2px;">电池等效</span></span>
                    <span style="font-size:10px;color:#6272a4;">每月1日自动清零</span>
                </div>
                <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;">
                    <div style="background:rgba(255,255,255,0.03);border-radius:8px;padding:8px;">
                        <div style="font-size:10px;color:#6272a4;">充电头输出</div>
                        <div style="font-size:14px;font-weight:700;color:#ffb86c;">${monOutAh}<span style="font-size:10px;font-weight:400;"> Ah</span></div>
                    </div>
                    <div style="background:rgba(255,255,255,0.03);border-radius:8px;padding:8px;">
                        <div style="font-size:10px;color:#6272a4;">直供输出</div>
                        <div style="font-size:14px;font-weight:700;color:#bd93f9;">${monBypAh}<span style="font-size:10px;font-weight:400;"> Ah</span></div>
                    </div>
                    <div style="background:rgba(255,255,255,0.03);border-radius:8px;padding:8px;">
                        <div style="font-size:10px;color:#6272a4;">充入电池</div>
                        <div style="font-size:14px;font-weight:700;color:#8be9fd;">${monChgAh}<span style="font-size:10px;font-weight:400;"> Ah</span></div>
                    </div>
                    <div style="background:rgba(255,255,255,0.03);border-radius:8px;padding:8px;">
                        <div style="font-size:10px;color:#6272a4;">其他损耗</div>
                        <div style="font-size:14px;font-weight:700;color:#ff79c6;">${monLossAh}<span style="font-size:10px;font-weight:400;"> Ah</span></div>
                    </div>
                </div>
                ${monWh ? `
                <div style="margin-top:8px;background:rgba(139,233,253,0.05);border:1px solid rgba(139,233,253,0.15);border-radius:8px;padding:8px 10px;text-align:center;">
                    <span style="font-size:11px;font-weight:600;color:#8be9fd;">⚡ 总能量累积</span> <span style="font-size:13px;font-weight:700;color:#f8f8f2;">${monWh}<span style="font-size:9px;font-weight:400;"> Wh</span></span>${monAvgW ? ` <span style="font-size:9px;font-weight:400;color:#6272a4;">（≈ 平均功率 ${monAvgW} W × ${fmtSesDuration(monSec)}）</span>` : ""}
                </div>` : ""}
                <div style="margin-top:8px;font-size:10px;color:#6272a4;">注：${monLabel}所有插电会话的累计值，跨拔线/重启持续累计；当前进行中的会话数据会在结算时并入</div>
            </div>`;

        const overlay = document.createElement("div");
        overlay.id = "session_overlay";
        overlay.style.cssText = "position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.6);backdrop-filter:blur(6px);";
        overlay.innerHTML = `
            <div style="width:92%;max-width:400px;max-height:85vh;overflow-y:auto;background:linear-gradient(145deg,#1a1a2e,#16213e);border:1px solid rgba(189,147,249,0.2);border-radius:16px;font-family:-apple-system,'PingFang SC','Noto Sans CJK SC',sans-serif;color:#f8f8f2;box-shadow:0 8px 32px rgba(0,0,0,0.4);">
                <div style="display:flex;align-items:center;justify-content:space-between;padding:14px 18px;border-bottom:1px solid rgba(255,255,255,0.06);">
                    <span style="font-size:15px;font-weight:600;color:#bd93f9;">⚡ 充电统计<span id="ses_live_dot" style="display:inline-block;width:6px;height:6px;border-radius:50%;background:#50fa7b;margin-left:6px;animation:pulse 1.5s infinite alternate;"></span></span>
                    <span id="ses_close_btn" style="width:28px;height:28px;display:flex;align-items:center;justify-content:center;border-radius:50%;background:rgba(255,255,255,0.08);cursor:pointer;font-size:16px;color:#6272a4;">✕</span>
                </div>
                <div id="ses_body" style="padding:14px 18px;"></div>
                <div style="padding:10px 18px 14px;border-top:1px solid rgba(255,255,255,0.06);display:flex;gap:8px;">
                    <button id="ses_clear_btn" style="flex:1;padding:10px;border:none;border-radius:10px;background:linear-gradient(90deg,#ff8787,#ff5555);color:#fff;font-size:13px;font-weight:600;cursor:pointer;">🗑 清空历史</button>
                    <button id="ses_ok_btn" style="flex:1;padding:10px;border:none;border-radius:10px;background:linear-gradient(90deg,#bd93f9,#8be9fd);color:#1e1e2e;font-size:13px;font-weight:600;cursor:pointer;">关闭</button>
                </div>
            </div>
        `;
        const bodyEl = overlay.querySelector("#ses_body");
        bodyEl.innerHTML = currentHtml + monHtml + `<div style="font-size:11px;color:#6272a4;margin:2px 0 8px;font-weight:600;">历史会话（保留最近10条） <span style="font-size:8px;background:rgba(139,233,253,0.2);color:#8be9fd;border-radius:3px;padding:0px 4px;">电池等效</span></div>` + histHtml + `
                    <div style="margin-top:10px;padding:10px 12px;background:rgba(139,233,253,0.05);border-radius:8px;font-size:10px;color:#6272a4;line-height:1.6;">
                        💡 直供输出 = restrict断充期间充电头为负载供出的电量（mAh），即帮电池挡掉的吞吐（含直供、充电保护停充、ADSP漂移半直供时段）；其他损耗 = 输出−充入−直供，以转换/线损为主。换充电头对比"充电头输出/峰值电流"最直观。
                    </div>`;

        return overlay;
    }
    async function showSessionStatsPanel() {
        // 移除已有面板（含旧定时器）
        const old = document.getElementById("session_overlay");
        if (old) old.remove();
        if (sesPanelTimer) { clearInterval(sesPanelTimer); sesPanelTimer = null; }
        sesPanelClosed = false;

        const overlay = await renderSessionStatsPanel();
        document.body.appendChild(overlay);

        const close = () => {
            sesPanelClosed = true;
            if (sesPanelTimer) { clearInterval(sesPanelTimer); sesPanelTimer = null; }
            overlay.remove();
        };
        overlay.querySelector("#ses_close_btn").addEventListener("click", close);
        overlay.querySelector("#ses_ok_btn").addEventListener("click", close);
        overlay.addEventListener("click", e => { if (e.target === overlay) close(); });

        // 每1秒自动刷新：只更新数据区，不重建弹窗（无闪烁、滚动位置保留）
        const refresh = async () => {
            if (sesPanelClosed || !document.getElementById("session_overlay")) {
                if (sesPanelTimer) { clearInterval(sesPanelTimer); sesPanelTimer = null; }
                return;
            }
            try {
                const fresh = await renderSessionStatsPanel();
                const body = overlay.querySelector("#ses_body");
                if (body) body.innerHTML = fresh.querySelector("#ses_body").innerHTML;
            } catch (err) {
                // 刷新失败静默，下轮重试
            }
        };
        sesPanelTimer = setInterval(refresh, 1000);

        const plg = CONFIG.PLUGIN;
        overlay.querySelector("#ses_clear_btn").addEventListener("click", async e => {
            if (!confirm("确定清空全部历史会话记录？当前进行中的会话不受影响。")) return;
            const btn = e.target;
            btn.disabled = true;
            btn.textContent = "清理中...";
            try {
                const r = await runShellWithRoot(`rm -f ${plg.DIR}/sessions.log 2>/dev/null; echo cleaned`, 5000);
                if (r.success) {
                    createToast("历史记录已清空", "green");
                    close();
                } else {
                    createToast("清空失败", "red");
                }
            } finally {
                btn.disabled = false;
                btn.textContent = "🗑 清空历史";
            }
        });
    }
    DomUtil.get("session_stats_btn").addEventListener("click", async () => {
        const btn = DomUtil.get("session_stats_btn");
        if (btn.disabled) return;
        btn.disabled = true;
        btn.textContent = "读取中...";
        try {
            await showSessionStatsPanel();
        } catch (err) {
            createToast(`读取充电统计失败：${err.message}`, "red");
        } finally {
            btn.disabled = false;
            btn.textContent = "⚡充电统计";
        }
    });

    DomUtil.get("clean_install_btn").addEventListener("click", async () => {
        const btn = DomUtil.get("clean_install_btn");
        const ok = confirm("将清理旧后台目录、旧启动项、旧日志和残留 pid，然后重装后台。前端配置会保留。是否继续？");
        if (!ok) return;
        btn.disabled = true;
        btn.textContent = "清理中...";
        try {
            const result = await cleanInstallPlugin();
            const synced = await refreshBackendVersionTip();
            if (!synced) throw new Error("后台版本未同步");
            if (result.started) {
                createToast("已清理旧版本并重装后台", "green");
            } else {
                createToast(`后台已重写并同步，但启动校验失败：${result.startError || "未知原因"}，前端保活会继续尝试`, "orange");
            }
        } catch (err) {
            await restoreOrdinaryCharging().catch(restoreErr => console.warn("清理重装失败后恢复普通充电失败:", restoreErr));
            createToast(`清理重装失败：${err.message}`, "red");
        } finally {
            btn.disabled = false;
            btn.textContent = "清理重装";
        }
    });
    DomUtil.get("uninstall_backend_btn").addEventListener("click", async () => {
        const btn = DomUtil.get("uninstall_backend_btn");
        const ok = confirm("将停止并删除电池监控后台、watchdog、启动项、旧目录和日志，并恢复普通充电参数。页面插件入口会保留，可之后用“清理重装”重新部署。\n注意：部分设备上重装后后台需重启一次设备才会运行（开机启动项已就绪）。是否继续？");
        if (!ok) return;
        btn.disabled = true;
        btn.textContent = "卸载中...";
        try {
            await uninstallPlugin();
            await refreshBackendVersionTip().catch(() => {});
        } finally {
            btn.disabled = false;
            btn.textContent = "卸载后台";
        }
    });
    // ====================== 【混合直供开关：后台优先、安全降级】 ======================
    DomUtil.get("bypass_power_toggle").addEventListener(
        "change",
        async event => {
            const toggle = event.target;

            if (bypassCtrlLock) {
                toggle.checked = bypassPowerSwitch;
                return;
            }

            bypassCtrlLock = true;
            toggle.disabled = true;

            const targetState = toggle.checked;
            const oldManual = bypassPowerSwitch;
            const oldAuto = autoBypassSwitch;

            try {
                bypassPowerSwitch = targetState;

                if (targetState) {
                    autoBypassSwitch = false;

                    const autoToggle =
                        DomUtil.get("auto_bypass_toggle");

                    if (autoToggle) {
                        autoToggle.checked = false;
                    }
                }

                StorageUtil.set(
                    CONFIG.STORAGE_KEYS.BYPASS_POWER_SW,
                    bypassPowerSwitch ? "1" : "0"
                );

                StorageUtil.set(
                    CONFIG.STORAGE_KEYS.AUTO_BYPASS_SW,
                    autoBypassSwitch ? "1" : "0"
                );

                await syncPluginConfig();

                const backendReady =
                    await ensureBackendRunning();

                if (!backendReady) {
                    await applyBypassPower(
                        targetState,
                        "",
                        targetState ? "orange" : "green",
                        false
                    );
                }

                let detail =
                    await refreshBypassDisplayState();

                if (!targetState) {
                    for (let i = 0; i < 8; i++) {
                        detail =
                            await refreshBypassDisplayState();

                        if (
                            !detail.strictActive &&
                            !detail.qcomActive &&
                            !detail.nativeLikeActive
                        ) {
                            break;
                        }

                        await sleep(750);
                    }

                    if (
                        detail.strictActive ||
                        detail.qcomActive ||
                        detail.nativeLikeActive
                    ) {
                        throw new Error(
                            "直供控制节点尚未完全恢复"
                        );
                    }
                }

                if (!targetState) {
                    createToast(
                        "混合直供已关闭，已恢复普通充放电",
                        "green"
                    );
                } else if (detail.strictActive) {
                    createToast(
                        "混合直供已开启，当前为低参与直供",
                        "green"
                    );
                } else if (
                    detail.displayActive ||
                    detail.qcomActive
                ) {
                    createToast(
                        "混合直供已开启，正在等待电流稳定",
                        "orange"
                    );
                } else {
                    createToast(
                        "混合直供策略已开启；输入离线或高负载时会临时退出",
                        "orange"
                    );
                }
            } catch (error) {
                bypassPowerSwitch = oldManual;
                autoBypassSwitch = oldAuto;

                StorageUtil.set(
                    CONFIG.STORAGE_KEYS.BYPASS_POWER_SW,
                    oldManual ? "1" : "0"
                );

                StorageUtil.set(
                    CONFIG.STORAGE_KEYS.AUTO_BYPASS_SW,
                    oldAuto ? "1" : "0"
                );

                toggle.checked = oldManual;

                const autoToggle =
                    DomUtil.get("auto_bypass_toggle");

                if (autoToggle) {
                    autoToggle.checked = oldAuto;
                }

                await syncPluginConfig().catch(
                    syncError => console.warn(
                        "恢复直供配置失败:",
                        syncError
                    )
                );

                await refreshBypassDisplayState()
                    .catch(() => {});

                createToast(
                    `直供切换失败：${error.message}`,
                    "red"
                );
            } finally {
                toggle.disabled = false;
                bypassCtrlLock = false;
            }
        }
    );
    // 充电保护开关
    DomUtil.get("charge_limit_toggle").addEventListener("change", async e => {
        chargeLimitSwitch = e.target.checked;
        StorageUtil.set(CONFIG.STORAGE_KEYS.CHARGE_LIMIT_SW, chargeLimitSwitch ? "1" : "0");
        if (!chargeLimitSwitch) {
            autoBypassSwitch = false;
            StorageUtil.set(CONFIG.STORAGE_KEYS.AUTO_BYPASS_SW, "0");
            const autoToggle = DomUtil.get("auto_bypass_toggle");
            if (autoToggle) autoToggle.checked = false;
            // 【6.09修复】关闭充电保护时恢复充电的正确顺序：
            // 1. 先恢复charging_enabled（标准节点，快速生效）
            // 2. 同步配置到后台，让后台知道保护已关闭
            // 3. 等待后台至少一轮循环（2.5秒），后台会按"未开保护"分支恢复restrict
            // 4. 最后兜底再写一次restrict，确保恢复（防止后台循环间隙残留）
            // 注意：如果先写restrict再同步配置，后台可能在下一轮重新停充
            runShellWithRoot(`echo 1 > ${CONFIG.SYS_PATHS.BATTERY_CTRL} 2>/dev/null`);
            await syncPluginConfig();
            await sleep(2500);
            runShellWithRoot(`echo 0 > ${CONFIG.SYS_PATHS.BYPASS_QCOM.RESTRICT_CHG} 2>/dev/null`);
            runShellWithRoot(`echo 1000000 > ${CONFIG.SYS_PATHS.BYPASS_QCOM.RESTRICT_CUR} 2>/dev/null`);
        }
        // 【5.65新增】联动提示：让"关保护→关直供"的绑定可见
        if (!chargeLimitSwitch) {
            createToast("已关闭充电限制，达标自动直供已联动关闭", "blue");
        } else if (autoBypassSwitch) {
            createToast(`已开启充电上限${chargeLimitValue}%保护，达标${chargeLimitValue}%自动直供生效中`, "blue");
        } else {
            createToast(`已开启充电上限${chargeLimitValue}%保护`, "blue");
        }
        await syncPluginConfig();
        await ensureBackendRunning();
    });
    DomUtil.get(
        "auto_bypass_toggle"
    ).addEventListener(
        "change",
        async event => {
            const toggle = event.target;

            if (toggle.disabled) {
                return;
            }

            toggle.disabled = true;

            const oldAuto = autoBypassSwitch;
            const oldManual = bypassPowerSwitch;
            const oldLimit = chargeLimitSwitch;

            try {
                autoBypassSwitch = toggle.checked;

                if (autoBypassSwitch) {
                    bypassPowerSwitch = false;

                    const bypassToggle =
                        DomUtil.get("bypass_power_toggle");

                    if (bypassToggle) {
                        bypassToggle.checked = false;
                    }

                    if (!chargeLimitSwitch) {
                        chargeLimitSwitch = true;

                        const limitToggle =
                            DomUtil.get("charge_limit_toggle");

                        if (limitToggle) {
                            limitToggle.checked = true;
                        }
                    }
                }

                StorageUtil.set(
                    CONFIG.STORAGE_KEYS.AUTO_BYPASS_SW,
                    autoBypassSwitch ? "1" : "0"
                );

                StorageUtil.set(
                    CONFIG.STORAGE_KEYS.BYPASS_POWER_SW,
                    bypassPowerSwitch ? "1" : "0"
                );

                StorageUtil.set(
                    CONFIG.STORAGE_KEYS.CHARGE_LIMIT_SW,
                    chargeLimitSwitch ? "1" : "0"
                );

                await syncPluginConfig();

                if (
                    autoBypassSwitch &&
                    !(await ensureBackendRunning())
                ) {
                    throw new Error(
                        "后台服务不可用，自动直供未启用"
                    );
                }

                createToast(
                    autoBypassSwitch
                        ? `自动直供已开启：达到${chargeLimitValue}%进入直供，低于${Math.max(1, chargeLimitValue - chargeRecoverValue)}%恢复充电`
                        : "自动直供已关闭",
                    "blue"
                );

                await handleChargeLimit();
            } catch (error) {
                autoBypassSwitch = oldAuto;
                bypassPowerSwitch = oldManual;
                chargeLimitSwitch = oldLimit;

                StorageUtil.set(
                    CONFIG.STORAGE_KEYS.AUTO_BYPASS_SW,
                    oldAuto ? "1" : "0"
                );

                StorageUtil.set(
                    CONFIG.STORAGE_KEYS.BYPASS_POWER_SW,
                    oldManual ? "1" : "0"
                );

                StorageUtil.set(
                    CONFIG.STORAGE_KEYS.CHARGE_LIMIT_SW,
                    oldLimit ? "1" : "0"
                );

                toggle.checked = oldAuto;

                const bypassToggle =
                    DomUtil.get("bypass_power_toggle");

                if (bypassToggle) {
                    bypassToggle.checked = oldManual;
                }

                const limitToggle =
                    DomUtil.get("charge_limit_toggle");

                if (limitToggle) {
                    limitToggle.checked = oldLimit;
                }

                await syncPluginConfig()
                    .catch(() => {});

                createToast(
                    `自动直供切换失败：${error.message}`,
                    "red"
                );
            } finally {
                toggle.disabled = false;
            }
        }
    );

    // 充电上限输入框
    const limitInput = DomUtil.get("charge_limit_input");
    async function saveChargeLimitValue() {
        let val = NumUtil.safeInt(limitInput.value, CONFIG.DEFAULT_CHARGE_LIMIT);
        val = NumUtil.clamp(val, CONFIG.LIMIT_MIN, CONFIG.LIMIT_MAX);
        limitInput.value = val;
        chargeLimitValue = val;
        StorageUtil.set(CONFIG.STORAGE_KEYS.CHARGE_LIMIT_VAL, val);
        createToast(`充电上限已修改为${val}%`, "green");
        await syncPluginConfig();
        await ensureBackendRunning();
    }
    limitInput.addEventListener("blur", saveChargeLimitValue);
    limitInput.addEventListener("keydown", e => {
        if (e.key === "Enter") saveChargeLimitValue();
    });
    // 【5.56新增】充电恢复回差输入框
    const recoverInput = DomUtil.get("charge_recover_input");
    async function saveChargeRecoverValue() {
        let val = NumUtil.safeInt(recoverInput.value, CONFIG.CHARGE_RECOVER_OFFSET);
        val = NumUtil.clamp(val, CONFIG.RECOVER_MIN, CONFIG.RECOVER_MAX);
        recoverInput.value = val;
        chargeRecoverValue = val;
        StorageUtil.set(CONFIG.STORAGE_KEYS.CHARGE_RECOVER_VAL, val);
        createToast(`恢复回差已修改为${val}%（低于${Math.max(1, chargeLimitValue - val)}%恢复充电）`, "green");
        await syncPluginConfig();
        await ensureBackendRunning();
    }
    recoverInput.addEventListener("blur", saveChargeRecoverValue);
    recoverInput.addEventListener("keydown", e => {
        if (e.key === "Enter") saveChargeRecoverValue();
    });
    // ====================== 【5.69新增】充电限流开关与输入框 ======================
    const chgCurToggle = DomUtil.get("chg_cur_toggle");
    const chgCurInput = DomUtil.get("chg_cur_input");
    // 【5.69新增】立即清节点限制：关开关时马上把 restrict 恢复不限流，
    // 不等后台下一轮，杜绝"已关开关但电流仍被旧值压着"的空窗
    async function clearChgCurNodeNow() {
        // 直供/半直供生效中（rchg=1且rcur=0）节点由直供持有：不抢写，
        // 退出直供时后台 write_charge_cur 会按新配置落不限流态
        if (await chgCurNodeHeldByBypass()) return;
        await runShellWithRoot(`
write_optional() {
    path="$1"; val="$2"; name="$3"
    [ -e "$path" ] || return 0
    echo "$val" > "$path" 2>/dev/null || echo "WARN $name write failed: $path"
}
write_optional ${CONFIG.SYS_PATHS.BYPASS_QCOM.RESTRICT_CHG} 0 restrict_chg
write_optional ${CONFIG.SYS_PATHS.BYPASS_QCOM.RESTRICT_CUR} 1000000 restrict_cur
        `, 5000).catch(err => console.warn("清除限流节点失败:", err));
    }
    // 立即应用限流到节点（开开关/改值时马上生效，不等后台）
    async function applyChgCurNodeNow() {
        // 直供生效中不抢写节点（会把直供踢掉）；限流配置已在 conf 里，
        // 退出直供时后台 write_charge_cur 自然落限流态
        if (await chgCurNodeHeldByBypass()) return;
        await runShellWithRoot(`
write_optional() {
    path="$1"; val="$2"; name="$3"
    [ -e "$path" ] || return 0
    echo "$val" > "$path" 2>/dev/null || echo "WARN $name write failed: $path"
}
write_optional ${CONFIG.SYS_PATHS.BYPASS_QCOM.RESTRICT_CHG} 1 restrict_chg
write_optional ${CONFIG.SYS_PATHS.BYPASS_QCOM.RESTRICT_CUR} ${chgCurValue * 1000} restrict_cur
        `, 5000).catch(err => console.warn("写入限流节点失败:", err));
    }
    // 【5.69新增】检测 restrict 节点是否正被直供/半直供持有（rchg=1且rcur=0）。
    // 检测失败时保守返回 true（不写），交由后台循环收敛，宁可晚生效也不误踢直供
    async function chgCurNodeHeldByBypass() {
        try {
            const res = await runShellWithRoot(`
rchg_val="$(cat ${CONFIG.SYS_PATHS.BYPASS_QCOM.RESTRICT_CHG} 2>/dev/null | tr -d '\\r\\n')"
rcur_val="$(cat ${CONFIG.SYS_PATHS.BYPASS_QCOM.RESTRICT_CUR} 2>/dev/null | tr -d '\\r\\n')"
if [ "$rchg_val" = "1" ] && [ "$rcur_val" = "0" ]; then echo held; else echo free; fi
            `, 5000);
            if (!res.success) return true;
            return String(res.content || "").trim() === "held";
        } catch {
            return true;
        }
    }
    chgCurToggle.addEventListener("change", async e => {
        const oldSwitch = chgCurSwitch;
        chgCurSwitch = e.target.checked;
        // 开启前置：值越界直接纠正
        if (chgCurSwitch) {
            let val = NumUtil.safeInt(chgCurInput.value, CONFIG.CHG_CUR_DEFAULT);
            if (val < CONFIG.CHG_CUR_MIN || val > CONFIG.CHG_CUR_MAX) {
                val = NumUtil.clamp(val, CONFIG.CHG_CUR_MIN, CONFIG.CHG_CUR_MAX);
                chgCurInput.value = val;
                chgCurValue = val;
                StorageUtil.set(CONFIG.STORAGE_KEYS.CHG_CUR_VAL, val);
                createToast(`限流值已修正为${val}mA（允许范围${CONFIG.CHG_CUR_MIN}~${CONFIG.CHG_CUR_MAX}）`, "orange");
            }
        }
        StorageUtil.set(CONFIG.STORAGE_KEYS.CHG_CUR_SW, chgCurSwitch ? "1" : "0");
        try {
            await syncPluginConfig();
            // 开=立即写节点；关=立即清节点（都只写 restrict 两个节点，不碰直供状态与充电开关）
            if (chgCurSwitch) {
                await applyChgCurNodeNow();
                createToast(`充电限流已开启：上限${chgCurValue}mA，直供模式不受影响`, "green");
            } else {
                await clearChgCurNodeNow();
                createToast("充电限流已关闭，恢复原厂默认充电电流", "green");
            }
        } catch (err) {
            chgCurSwitch = oldSwitch;
            StorageUtil.set(CONFIG.STORAGE_KEYS.CHG_CUR_SW, oldSwitch ? "1" : "0");
            e.target.checked = oldSwitch;
            createToast(`充电限流切换失败：${err.message}`, "red");
        }
    });
    async function saveChgCurValue() {
        let val = NumUtil.safeInt(chgCurInput.value, CONFIG.CHG_CUR_DEFAULT);
        val = NumUtil.clamp(val, CONFIG.CHG_CUR_MIN, CONFIG.CHG_CUR_MAX);
        if (String(val) !== chgCurInput.value.trim()) {
            chgCurInput.value = val;
            createToast(`限流值已修正为${val}mA（允许范围${CONFIG.CHG_CUR_MIN}~${CONFIG.CHG_CUR_MAX}）`, "orange");
        }
        chgCurValue = val;
        StorageUtil.set(CONFIG.STORAGE_KEYS.CHG_CUR_VAL, val);
        if (chgCurSwitch) {
            // 开启状态下改值：立即生效并同步后台
            try {
                await syncPluginConfig();
                await applyChgCurNodeNow();
                createToast(`充电电流上限已修改为${val}mA`, "green");
            } catch (err) {
                createToast(`限流值同步失败：${err.message}`, "red");
            }
        } else {
            createToast(`限流值已保存为${val}mA（开关未开启，暂不生效）`, "blue");
        }
    }
    chgCurInput.addEventListener("blur", saveChgCurValue);
    chgCurInput.addEventListener("keydown", e => {
        if (e.key === "Enter") saveChgCurValue();
    });
    async function syncPluginConfig() {
        if (backendDisabled) {
            return;
        }

        const plg = CONFIG.PLUGIN;

        const configText = JSON.stringify({
            charge_limit: chargeLimitSwitch,
            charge_val: chargeLimitValue,
            charge_recover: chargeRecoverValue,
            bypass_power: bypassPowerSwitch,
            auto_bypass: autoBypassSwitch,
            // 【5.69新增】充电限流：null=关闭（后台走原厂不限流），数值=限流值（mA）
            charge_cur: chgCurSwitch ? chgCurValue : null
        });

        // 使用 base64 编码写入，避免 JSON 中潜在特殊字符破坏 shell 引号。
        const b64 = utf8ToBase64(configText + "\n");

        const res = await runShellWithRoot(`
            mkdir -p ${plg.DIR} 2>/dev/null || exit 1
            tmp="${plg.CONF}.tmp.$$"
            {
                if command -v base64 >/dev/null 2>&1; then
                    printf '%s' '${b64}' | base64 -d
                elif command -v busybox >/dev/null 2>&1; then
                    printf '%s' '${b64}' | busybox base64 -d
                else
                    printf '%s\\n' '${configText}'
                fi
            } > "$tmp" 2>/dev/null
            [ -s "$tmp" ] || { rm -f "$tmp" 2>/dev/null; exit 2; }
            chmod 600 "$tmp" 2>/dev/null || true
            mv "$tmp" ${plg.CONF} || exit 3
        `, 5000);

        if (!res.success) {
            throw new Error(
                `后台配置写入失败：${String(res.content || "").trim()}`
            );
        }
    }

    // 【5.67拆分】配置解析逻辑独立：既供 loadPluginConfigFromBackend 用，
    // 也供 autoBoot 直接消费超级探测带回的 conf 文本，省一次独立shell
    async function applyBackendConfig(rawContent) {
        if (!rawContent) return;
        try {
            const cfg = JSON.parse(String(rawContent).trim());
            if (typeof cfg.charge_limit === "boolean") {
                chargeLimitSwitch = cfg.charge_limit;
                StorageUtil.set(CONFIG.STORAGE_KEYS.CHARGE_LIMIT_SW, chargeLimitSwitch ? "1" : "0");
                const limitToggle = DomUtil.get("charge_limit_toggle");
                if (limitToggle) limitToggle.checked = chargeLimitSwitch;
            }
            const backendLimit = NumUtil.safeInt(cfg.charge_val, chargeLimitValue);
            if (backendLimit >= CONFIG.LIMIT_MIN && backendLimit <= CONFIG.LIMIT_MAX) {
                chargeLimitValue = backendLimit;
                StorageUtil.set(CONFIG.STORAGE_KEYS.CHARGE_LIMIT_VAL, chargeLimitValue);
                const limitInputEl = DomUtil.get("charge_limit_input");
                if (limitInputEl) limitInputEl.value = chargeLimitValue;
            }
            const backendRecover = NumUtil.safeInt(cfg.charge_recover, chargeRecoverValue);
            if (backendRecover >= CONFIG.RECOVER_MIN && backendRecover <= CONFIG.RECOVER_MAX) {
                chargeRecoverValue = backendRecover;
                StorageUtil.set(CONFIG.STORAGE_KEYS.CHARGE_RECOVER_VAL, chargeRecoverValue);
                const recoverInputEl = DomUtil.get("charge_recover_input");
                if (recoverInputEl) recoverInputEl.value = chargeRecoverValue;
            }
            if (typeof cfg.bypass_power === "boolean") {
                bypassPowerSwitch = cfg.bypass_power;
                StorageUtil.set(CONFIG.STORAGE_KEYS.BYPASS_POWER_SW, bypassPowerSwitch ? "1" : "0");
                const bypassToggle = DomUtil.get("bypass_power_toggle");
                if (bypassToggle) bypassToggle.checked = bypassPowerSwitch;
            }
            if (typeof cfg.auto_bypass === "boolean") {
                autoBypassSwitch = cfg.auto_bypass;
                StorageUtil.set(CONFIG.STORAGE_KEYS.AUTO_BYPASS_SW, autoBypassSwitch ? "1" : "0");
                const autoToggle = DomUtil.get("auto_bypass_toggle");
                if (autoToggle) autoToggle.checked = autoBypassSwitch;
            }
            // 【5.69新增】充电限流回读：后台 conf 的 charge_cur
            // 数值=开启（含值），null=明确关闭；undefined（旧版conf无此字段）=不动前端，
            // 升级场景下前端 localStorage 默认关，回写 null 后即与后台一致
            if (cfg.charge_cur === null) {
                chgCurSwitch = false;
                StorageUtil.set(CONFIG.STORAGE_KEYS.CHG_CUR_SW, "0");
                const chgCurToggleEl = DomUtil.get("chg_cur_toggle");
                if (chgCurToggleEl) chgCurToggleEl.checked = false;
            } else if (cfg.charge_cur !== undefined) {
                const backendChgCur = NumUtil.safeInt(String(cfg.charge_cur), NaN);
                if (backendChgCur >= CONFIG.CHG_CUR_MIN && backendChgCur <= CONFIG.CHG_CUR_MAX) {
                    chgCurSwitch = true;
                    chgCurValue = backendChgCur;
                    StorageUtil.set(CONFIG.STORAGE_KEYS.CHG_CUR_SW, "1");
                    StorageUtil.set(CONFIG.STORAGE_KEYS.CHG_CUR_VAL, chgCurValue);
                    const chgCurToggleEl = DomUtil.get("chg_cur_toggle");
                    if (chgCurToggleEl) chgCurToggleEl.checked = true;
                    const chgCurInputEl = DomUtil.get("chg_cur_input");
                    if (chgCurInputEl) chgCurInputEl.value = chgCurValue;
                }
            }
            // 【5.65新增】开关绑定归一：充电保护关闭时，达标自动直供不允许单独存活。
            // 与前端交互规则一致（关保护必关直供；开直供必开保护；关直供不动保护），
            // 修复历史配置/异常写入造成"直供ON但保护OFF"的UI与行为脱节。
            if (autoBypassSwitch && !chargeLimitSwitch) {
                autoBypassSwitch = false;
                StorageUtil.set(CONFIG.STORAGE_KEYS.AUTO_BYPASS_SW, "0");
                const autoToggle = DomUtil.get("auto_bypass_toggle");
                if (autoToggle) autoToggle.checked = false;
                await syncPluginConfig().catch(() => {});
                console.warn("已归一矛盾配置: 自动直供因充电保护关闭而联动关闭");
            }
        } catch (err) {
            console.warn("读取后台充电配置失败:", err);
        }
    }
    // 【5.67保留】独立读配置入口（需要强制重新拉取时使用；autoBoot 已用超级探测带回的 conf）
    async function loadPluginConfigFromBackend() {
        const plg = CONFIG.PLUGIN;
        const res = await runShellWithRoot(`[ -f ${plg.CONF} ] && cat ${plg.CONF} 2>/dev/null || true`, 5000);
        if (!res.success || !res.content) return;
        await applyBackendConfig(res.content);
    }
    // 【5.67提速】接受缓存探测结果，autoBoot 传入时不再重复发shell
    async function refreshBackendVersionTip(cachedCheck) {
        const el = DomUtil.get("backend_version_tip");

        if (!el) {
            return false;
        }

        if (backendDisabled) {
            el.textContent = "后台状态: 已卸载";
            el.style.color = "#6272a4";
            return false;
        }

        try {
            // 【5.67提速】有缓存结果直接用；无参调用（安装/卸载后刷新）才重新探测
            const installed =
                cachedCheck ||
                await checkBackendInstalled();

            if (installed.ok) {
                // 【5.62修复】区分"文件已同步"与"进程在运行"：
                // 进程死亡时不再绿灯装正常（心跳会自动拉起，此处如实告警）
                if (installed.running) {
                    el.textContent = "后台状态: 已同步·运行中";
                    el.style.color = "#50fa7b";
                } else {
                    el.textContent = "后台状态: 已同步·未运行·重启设备可恢复";
                    el.style.color = "#ffb86c";
                }
                return true;
            }

            el.textContent =
                "后台状态: 文件不完整，请点清理重装";

            el.style.color = "#ffb86c";

            console.warn(
                "后台完整性检查未通过:",
                installed.detail
            );

            return false;
        } catch (error) {
            el.textContent = "后台状态: 检查失败";
            el.style.color = "#ff5555";
            return false;
        }
    }

    function setBypassActiveState(enabled) {
        bypassPowerActive = enabled;
        bypassDisplayActive = enabled;
        bypassDisplayText = enabled ? "混合直供" : "";
        bypassEtaText = enabled ? "高负载自动退出直供" : "";
        // 【6.09新增】切换直供状态时重置restrictOnly标志
        if (enabled) restrictOnlyActive = false;
        const tipEl = DomUtil.get("bypass_status_tip");
        if (tipEl) tipEl.style.display = enabled ? "block" : "none";
        if (DomUtil.get("battery_status")) renderBatteryMain();
        if (DomUtil.get("charge_eta")) renderVoltCurr();
    }
    async function refreshBypassDisplayState() {
        try {
            const detail = await getBypassStateDetail();
            bypassPowerActive = detail.strictActive;
            bypassDisplayActive = detail.displayActive || detail.strictActive || detail.ironBypass;
            // 【5.68新增】高负载退出标志：USB在线且后台state标记load_exit=1（拔线不算）
            bypassLoadExit = !!detail.loadExit;
            // 【6.09新增】单独充电保护停充状态：restrict生效但非直供
            const restrictOnly = detail.restrictOnly || false;
            restrictOnlyActive = restrictOnly;
            if (detail.strictActive) {
                bypassDisplayText = "混合直供";
                bypassEtaText = detail.nativeLikeActive ? "低负载直供保护" : "高负载保护恢复中";
            } else if (detail.displayActive) {
                bypassDisplayText = detail.nativeLikeActive ? "混合ADSP已写入" : "restrict已写入";
                bypassEtaText = detail.nativeLikeActive ? "等待电流接近0确认" : "高负载保护中";
            } else if (detail.ironBypass) {
                // 【6.14新增】断充铁证半直供：物理上是充电器直接带载，显示为直供
                // 而非"停充保护中"，与统计口径完全一致(6.13实测用户困惑点)
                bypassDisplayText = "混合直供";
                bypassEtaText = "充电器直供带载中";
            } else if (restrictOnly) {
                // 【6.09新增】单独充电保护停充：显示"停充保护中"而非"restrict已写入"
                bypassDisplayText = "停充保护中";
                bypassEtaText = "到达上限自动恢复";
            } else {
                bypassDisplayText = "";
                bypassEtaText = "";
            }
            const tipEl = DomUtil.get("bypass_status_tip");
            if (tipEl) {
                // 【6.09修改】restrictOnly时也显示提示，但内容不同
                const showTip = bypassDisplayActive || restrictOnly;
                tipEl.style.display = showTip ? "block" : "none";
                if (detail.strictActive) {
                    tipEl.textContent = "⚠️ 混合直供开启：低负载直供，高负载自动退出直供";
                } else if (detail.displayActive) {
                    tipEl.textContent = "⚠️ restrict已写入，等待负载/电流稳定";
                } else if (detail.ironBypass) {
                    tipEl.textContent = "⚠️ 半直供带载中：充电器直接供电，电池休眠";
                } else if (restrictOnly) {
                    tipEl.textContent = "⚠️ 充电保护停充中：已到达设定上限，电量下降后自动恢复";
                } else {
                    tipEl.textContent = "⚠️ 未检测到有效USB输入，直供显示已隐藏";
                }
            }
            return detail;
        } catch (err) {
            console.warn("刷新直供显示状态失败:", err);
            return { strictActive: bypassPowerActive, qcomActive: bypassDisplayActive, displayActive: bypassDisplayActive };
        }
    }
    function setManualBypassState(enabled) {
        bypassPowerSwitch = enabled;
        StorageUtil.set(CONFIG.STORAGE_KEYS.BYPASS_POWER_SW, enabled ? "1" : "0");
        const toggle = DomUtil.get("bypass_power_toggle");
        if (toggle) toggle.checked = enabled;
        setBypassActiveState(enabled);
    }
    function sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
    async function waitForBypassState(expected, attempts = 10, intervalMs = 1000) {
        let actual = false;
        for (let i = 0; i < attempts; i++) {
            actual = await getCurrentBypassState();
            if (actual === expected) return { matched: true, actual };
            await sleep(intervalMs);
        }
        return { matched: false, actual };
    }
    async function applyBypassPower(enabled, toastText = "", toastColor = "blue", persistManualState = true) {
        const res = await runShellWithRoot(enabled ? enableBypassShell : disableBypassShell, 6000);
        const shellOutput = String(res.content || "").trim();
        if (!res.success || /\bERR\b/.test(shellOutput)) throw new Error(shellOutput || "写入sys节点失败");
        const verify = await waitForBypassState(enabled);
        if (!verify.matched) {
            setBypassActiveState(verify.actual);
            throw new Error(enabled ? "写入后内核仍未进入直供电" : "写入后内核仍未退出直供电");
        }
        if (persistManualState) setManualBypassState(enabled);
        else setBypassActiveState(enabled);
        await syncPluginConfig();
        if (toastText) createToast(toastText, toastColor);
    }
    async function applyAutoBypassPower(
        toastText = "",
        toastColor = "orange"
    ) {
        if (!(runtimeState.installed && runtimeState.running)) {
            throw new Error(
                "后台服务未运行，已阻止前端强制进入自动直供"
            );
        }

        const res = await runShellWithRoot(
            autoEnableBypassShell,
            25000
        );

        const shellOutput =
            String(res.content || "").trim();

        if (
            !res.success ||
            /\bERR\b/.test(shellOutput)
        ) {
            throw new Error(
                shellOutput || "自动直供持续写入失败"
            );
        }

        const verify = await waitForBypassState(
            true,
            15,
            1000
        );

        if (!verify.matched) {
            setBypassActiveState(verify.actual);

            throw new Error(
                "连续写入15秒后内核仍未进入直供电"
            );
        }

        setBypassActiveState(true);
        await syncPluginConfig();

        if (toastText) {
            createToast(
                `${toastText}（连续写入15秒）`,
                toastColor
            );
        }
    }

    // ====================== 运行时状态管理 ======================
    const runtimeState = {
        installed: false,
        running: false,
        monitoring: false,
        heartbeatLock: false,
        lastBackendRestartAt: 0,
        timers: { full: null, voltCurr: null, cpuTemp: null, backendHeartbeat: null },
        battery: {
            level: 0,
            status: "Unknown",
            temperature: 0,
            voltage: 0,
            current: 0,
            tech: "Unknown",
            cpuTemp: 0,
            chargerVoltage: 0,
            chargerCurrent: 0,
            chargerPowerRaw: 0,
            chargerOnline: 0,
            chargerPower: 0,
            systemPower: 0,
            // 备用电源节点上报的电量（Linux下不同驱动路径），用于和主源对比
            systemLevel: -1,
            // 电池健康度
            chargeFull: 0,
            chargeFullDesign: 0,
            health: 0,
            // 【6.28】停充判定迟滞状态：防止电流在阈值附近抖动导致状态文字反复跳
            noCurLowCount: 0,      // 连续"低电流"次数
            noCurHighCount: 0,     // 连续"有电流"次数
            noCurStable: false     // 当前稳定判定结果（true=已停充）
        }
    };
    // 旧目录自动迁移函数 /data/battery_monitor → /data/plugins/battery_monitor
    // 【5.68提速】目录探测已并入 checkBackendInstalled 超级shell（olddir/newdir标记），
    //             本函数只负责执行真正的迁移动作；常态启动（旧目录不存在）零shell开销
    async function migrateOldDirNow() {
        const oldDir = "/data/battery_monitor";
        const newDir = CONFIG.PLUGIN.DIR;
        await runShellWithRoot(`mkdir -p ${newDir} && cp -a ${oldDir}/. ${newDir}/ 2>/dev/null && rm -rf ${oldDir}`);
        createToast("已自动迁移旧插件目录至 /data/plugins/battery_monitor", "blue");
    }
    async function readSysFile(path) {
        try {
            const res = await runShellWithRoot(`cat ${path} 2>/dev/null`);
            return res.success ? res.content.trim() : "";
        } catch { return ""; }
    }
    async function readFirstSysFile(paths) {
        for (const p of paths) {
            const val = await readSysFile(p);
            if (val !== "" && val !== "NA") return val;
        }
        return "";
    }
    async function readCpuTemp() {
        const fallbackPaths = CONFIG.SYS_PATHS.CPU_TEMP.join(" ");

        try {
            const res = await runShellWithRoot(`
normalize_temp() {
    raw="$1"

    case "$raw" in
        ''|*[!0-9]*) return 1 ;;
    esac

    [ "$raw" -gt 0 ] 2>/dev/null || return 1

    if [ "$raw" -le 200 ] 2>/dev/null; then
        echo $((raw * 1000))
    elif [ "$raw" -le 2000 ] 2>/dev/null; then
        echo $((raw * 100))
    elif [ "$raw" -le 200000 ] 2>/dev/null; then
        echo "$raw"
    else
        return 1
    fi
}

for z in /sys/class/thermal/thermal_zone*; do
    [ -d "$z" ] || continue

    type="$(cat "$z/type" 2>/dev/null | tr '[:upper:]' '[:lower:]')"

    case "$type" in
        *cpu*|*tsens*|*big*|*little*|*cluster*)
            raw="$(cat "$z/temp" 2>/dev/null)"
            normalized="$(normalize_temp "$raw")"

            if [ -n "$normalized" ]; then
                echo "$normalized"
                exit 0
            fi
            ;;
    esac
done

for p in ${fallbackPaths}; do
    [ -e "$p" ] || continue

    raw="$(cat "$p" 2>/dev/null)"
    normalized="$(normalize_temp "$raw")"

    if [ -n "$normalized" ]; then
        echo "$normalized"
        exit 0
    fi
done

echo 0
            `, 5000);

            if (!res.success) return 0;

            const lines = String(res.content || "")
                .trim()
                .split("\n")
                .filter(Boolean);

            return NumUtil.safeInt(lines[lines.length - 1] || "0", 0);
        } catch {
            return 0;
        }
    }

    async function refreshCpuTemp() {
        const raw = await readCpuTemp();
        runtimeState.battery.cpuTemp = raw;
        const c = raw > 0 ? NumUtil.safeFloat(raw / 1000, 1) : 0;
        const el = DomUtil.get("cpu_temp");
        el.innerHTML = `${c}<span style="color: #5cdbd3;">°C</span>`;
        el.style.color = ColorUtil.cpuTemp(c);
    }
    async function handleChargeLimit() {
        if (!chargeLimitSwitch || chargeCtrlLock) {
            return;
        }

        if (
            runtimeState.installed &&
            runtimeState.running
        ) {
            return;
        }

        chargeCtrlLock = true;

        const battery = runtimeState.battery;
        const level = battery.level;
        const stopValue = chargeLimitValue;
        const resumeValue =
            Math.max(1, stopValue - chargeRecoverValue);

        try {
            // 【5.3.1修复】使用实际直供状态判断，覆盖手动直供与自动直供两种场景
            if (bypassPowerSwitch || bypassDisplayActive) {
                return;
            }

            // 后台不可用时，自动直供降级为普通充电保护。
            if (autoBypassSwitch) {
                if (level >= stopValue) {
                    // 【5.3.1修复】降级断充前先恢复restrict节点，避免"既不充电也不直供"的灰色状态
                    await runShellWithRoot(disableBypassShell, 6000).catch(() => {});
                    await runShellWithRoot(
                        `echo 0 > ${CONFIG.SYS_PATHS.BATTERY_CTRL} 2>/dev/null`
                    );
                } else if (level <= resumeValue) {
                    await runShellWithRoot(
                        `echo 1 > ${CONFIG.SYS_PATHS.BATTERY_CTRL} 2>/dev/null`
                    );
                }

                return;
            }

            if (
                battery.status === "Charging" &&
                level >= stopValue
            ) {
                await runShellWithRoot(
                    `echo 0 > ${CONFIG.SYS_PATHS.BATTERY_CTRL} 2>/dev/null`
                );

                createToast(
                    `电量${level}%，达到上限${stopValue}%自动停止充电`,
                    "orange"
                );
            } else if (level <= resumeValue) {
                await runShellWithRoot(
                    `echo 1 > ${CONFIG.SYS_PATHS.BATTERY_CTRL} 2>/dev/null`
                );
            }
        } catch (error) {
            console.error(
                "充电保护执行失败:",
                error
            );
        } finally {
            chargeCtrlLock = false;
        }
    }

    // 【6.30】数值分色：有值挂语义色类，无值（--）退回中性灰，高负载加轻发光
    function paintVal(el, hasVal, hot) {
        if (!el) return;
        const base = el.dataset.cbase || "";
        el.classList.toggle("c-na", !hasVal);
        if (hasVal && hot) el.classList.add("hot");
        else el.classList.remove("hot");
    }
    function renderVoltCurr() {
        const bat = runtimeState.battery;

        // ====================== 电池电压/电流/功率 ======================
        const voltEl = DomUtil.get("battery_voltage");
        const batVoltV = bat.voltage > 100000 ? NumUtil.safeFloat(bat.voltage / 1e6, 3) : 0;
        voltEl.textContent = batVoltV > 0 ? batVoltV : "--";
        paintVal(voltEl, batVoltV > 0, false);

        const currAbs = Math.abs(bat.current);
        const currMA = Math.round(currAbs / 1000);
        const batCurrEl = DomUtil.get("battery_current");
        batCurrEl.textContent = bat.current !== 0 ? currMA : "0";
        paintVal(batCurrEl, true, currMA >= 3000);

        if (bat.status === "Charging" && !bypassDisplayActive && currMA > peakData.curr) {
            peakData.curr = currMA;
            StorageUtil.set(CONFIG.STORAGE_KEYS.PEAK_CURR, currMA);
            DomUtil.get("peak_curr_show").textContent = currMA;
        }

        let batteryPower = 0;
        if (bat.voltage > 100000 && bat.current !== 0) {
            const v = bat.voltage / 1e6;
            const a = currAbs / 1e6;
            batteryPower = NumUtil.safeFloat(v * a, 2);
        }

        const batPowEl = DomUtil.get("battery_power");
        batPowEl.textContent = batteryPower;
        paintVal(batPowEl, batteryPower > 0, batteryPower >= 15);

        if (batteryPower > peakData.power) {
            peakData.power = batteryPower;
            StorageUtil.set(CONFIG.STORAGE_KEYS.PEAK_POWER, batteryPower);
            DomUtil.get("peak_power_show").textContent = batteryPower;
        }

        // ====================== 充电器电压/电流/功率 ======================
        const chargerVoltV = bat.chargerVoltage > 100000 ? NumUtil.safeFloat(bat.chargerVoltage / 1e6, 3) : 0;
        const chargerCurrMA = bat.chargerCurrent !== 0 ? Math.round(Math.abs(bat.chargerCurrent) / 1000) : 0;

        const chargerVoltEl = DomUtil.get("charger_voltage");
        const chargerCurrEl = DomUtil.get("charger_current");
        const chargerPowerEl = DomUtil.get("charger_power");
        const systemPowerEl = DomUtil.get("system_power");

        if (chargerVoltEl) {
            chargerVoltEl.textContent = chargerVoltV > 0 ? chargerVoltV : "--";
            paintVal(chargerVoltEl, chargerVoltV > 0, false);
        }
        if (chargerCurrEl) {
            chargerCurrEl.textContent = chargerCurrMA > 0 ? chargerCurrMA : "--";
            paintVal(chargerCurrEl, chargerCurrMA > 0, chargerCurrMA >= 3000);
        }

        let chargerPower = 0;

        // power_now 通常是微瓦 uW，除以 1e6 得到 W
        if (bat.chargerPowerRaw > 100000) {
            chargerPower = NumUtil.safeFloat(Math.abs(bat.chargerPowerRaw) / 1e6, 2);
        } else if (chargerVoltV > 0 && chargerCurrMA > 0) {
            chargerPower = NumUtil.safeFloat(chargerVoltV * chargerCurrMA / 1000, 2);
        }

        // USB在线时显示；如果online节点读不到但功率大于0，也照样显示
        if (bat.chargerOnline !== 1 && chargerPower <= 0) {
            chargerPower = 0;
        }

        bat.chargerPower = chargerPower;

        if (chargerPowerEl) {
            chargerPowerEl.textContent = chargerPower > 0 ? chargerPower : "--";
            paintVal(chargerPowerEl, chargerPower > 0, chargerPower >= 15);
        }

        // ====================== 系统总功率估算 ======================
        // 充电中：系统功率≈充电器功率-电池充电功率
        // 直供/未充电：系统功率≈充电器功率
        // 放电时：系统功率≈电池放电功率
        let systemPower = 0;

        if (chargerPower > 0) {
            if (bat.status === "Charging" && !bypassDisplayActive) {
                systemPower = chargerPower - batteryPower;
                if (systemPower < 0) systemPower = 0;
            } else {
                systemPower = chargerPower;
            }
        } else if (bat.status === "Discharging") {
            systemPower = batteryPower;
        }

        systemPower = NumUtil.safeFloat(systemPower, 2);
        bat.systemPower = systemPower;

        if (systemPowerEl) {
            systemPowerEl.textContent = systemPower > 0 ? systemPower : "--";
            paintVal(systemPowerEl, systemPower > 0, systemPower >= 10);
        }

        // ====================== 充满预估 / 续航预估（15秒刷新节流，避免数字频繁跳动）======================
        const nowMs = Date.now();
        if (nowMs - lastEtaUpdateTime >= 15000) {
            lastEtaUpdateTime = nowMs;

            // ----- 充满预估 -----
            const etaEl = DomUtil.get("charge_eta");
            if (bypassDisplayActive) {
                etaEl.textContent = bypassEtaText || "直供电模式，电池休眠";
            } else if (bat.status === "Charging" && !bat.noCurStable) {
                // 【6.29】与圆环同源：noCurStable=true 表示已判停充，不再算充满时间
                const remainPct = 100 - bat.level;
                const remainMah = CONFIG.DESIGN_CAPACITY * remainPct / 100;
                const totalMin = Math.round(remainMah / currMA * 60);
                if (totalMin < 60) etaEl.textContent = `${totalMin} 分钟`;
                else {
                    const h = Math.floor(totalMin / 60);
                    const m = totalMin % 60;
                    etaEl.textContent = `${h}小时${m}分`;
                }
            } else {
                etaEl.textContent = "无充电";
            }

            // ----- 续航预估（放电剩余使用时间）-----
            const usageEtaEl = DomUtil.get("usage_eta");
            if (usageEtaEl) {
                if (bypassDisplayActive) {
                    usageEtaEl.textContent = "直供电模式";
                } else if (bat.status === "Discharging" && currMA > 50) {
                    // 优先使用实际容量（库仑计 charge_full），无则回退设计容量
                    const actualCap = (bat.chargeFull && bat.chargeFull > 0)
                        ? bat.chargeFull / 1000 : CONFIG.DESIGN_CAPACITY;
                    const remainMah = actualCap * bat.level / 100;
                    const totalMin = Math.round(remainMah / currMA * 60);
                    if (totalMin < 60) {
                        usageEtaEl.textContent = `${totalMin} 分钟`;
                    } else if (totalMin <= 9999) {
                        const h = Math.floor(totalMin / 60);
                        const m = totalMin % 60;
                        usageEtaEl.textContent = `${h}小时${m}分`;
                    } else {
                        usageEtaEl.textContent = ">166小时";
                    }
                } else if (bat.status === "Discharging") {
                    usageEtaEl.textContent = "低功耗";
                } else if (bat.status === "Charging" && bat.noCurStable) {
                    // 【5.61修复】无流充电：如实提示停充/满电，不再显示"充电中"
                    // 【6.29】改用 noCurStable（双阈值+连续确认），与圆环状态同源
                    usageEtaEl.textContent = bat.level >= 98 ? "已充满" : "停充保护中";
                    usageEtaEl.style.color = "#8be9fd";
                } else if (bat.status === "Charging") {
                    usageEtaEl.textContent = "充电中";
                    usageEtaEl.style.color = "";
                } else {
                    usageEtaEl.textContent = "--";
                }
            }
        }
    }
    function renderBatteryMain() {
        const bat = runtimeState.battery;
        let statusInfo = CONFIG.STATUS_MAP[bat.status] || CONFIG.STATUS_MAP.Unknown;
        // 【5.61修复】无流充电判定：内核status=Charging但电流很低，实为停充保护或满电维持
        // 【6.28】加入迟滞（hysteresis）：内核 current_now 是瞬时值，会在 0 附近抖动，
        //         单阈值 50mA 会让状态文字在「充电中/已停充」之间每秒反复跳。
        //         改为双阈值 + 连续确认：连续 2 次 <40mA 才判停充，连续 2 次 >80mA 才判充电中。
        const curMa = Math.abs(bat.current) / 1000;
        const LOW_MA = 40;    // 低于此值 → 倾向"已停充"
        const HIGH_MA = 80;   // 高于此值 → 倾向"充电中"
        // 【6.29修复】直供/停充保护优先：直供电时电池不参与供电，current_now
        //   天然 <40mA，若仍用低电流判停充，会把「混合直供」误显示成「已停充」
        //   （用户实测指出）。且 bypassDisplayActive 为异步刷新，某一帧瞬时
        //   false 时若计数器已有值，就会闪一下「已停充」——这是状态跳动的另一根源。
        //   故：直供/停充保护期间直接重置迟滞计数，让退出直供后从 0 重新判定。
        const bypassNow = bypassDisplayActive || restrictOnlyActive;
        if (bat.status === "Charging" && !bypassNow) {
            if (curMa <= LOW_MA) {
                bat.noCurLowCount++;
                bat.noCurHighCount = 0;
            } else if (curMa >= HIGH_MA) {
                bat.noCurHighCount++;
                bat.noCurLowCount = 0;
            } else {
                // 处于 40~80mA 死区：保持上一次稳定判定，不累加
                bat.noCurLowCount = 0;
                bat.noCurHighCount = 0;
            }
            if (bat.noCurLowCount >= 2) bat.noCurStable = true;
            if (bat.noCurHighCount >= 2) bat.noCurStable = false;
        } else {
            // 非 Charging 状态 或 直供/停充保护中：重置迟滞计数
            bat.noCurLowCount = 0;
            bat.noCurHighCount = 0;
            bat.noCurStable = false;
        }
        const noCurrentCharge =
            bat.status === "Charging" && !bypassNow && bat.noCurStable;
        if (noCurrentCharge) {
            // 【6.21】补 cls 字段，否则圆环会回退到 s-idle，与徽章不一致
            statusInfo = bat.level >= 98
                ? { text: "已充满·维持", color: "#8be9fd", icon: "✅", cls: "s-full" }
                : { text: "已停充", color: "#b4bad0", icon: "⛔", cls: "s-stop" };
        }
        const ring = DomUtil.get("battery_ring");
        const shineRing = DomUtil.get("shineRing");
        const wrapBar = DomUtil.get("battery_capacity_wrap");
        const offset = 439.6 * (1 - NumUtil.clamp(bat.level, 0, 100) / 100);
        ring.style.strokeDashoffset = offset;
        const th = ThemeUtil.getCurrentTheme();
        const isCharge = bat.status === "Charging" && !bypassDisplayActive && !noCurrentCharge;
        // 环形动画
        ring.classList.toggle("charging-animate", isCharge);
        if(shineRing){
            shineRing.style.display = isCharge ? "block" : "none";
        }
        // 容量条脉冲+流光开关
        wrapBar.classList.toggle("charge-animate", isCharge);
        DomUtil.get("battery_percent").textContent = `${bat.level}%`;
        const memeEl = DomUtil.get("battery_meme");
        if (memeEl) {
            const lv = NumUtil.clamp(bat.level, 0, 100);
            const fillWidth = Math.max(4, Math.min(28, Math.round(lv * 0.26)));
            let memeClass = "mid";
            let memeColor = "#ffb86c";
            let badge = "";

            if (bypassDisplayActive) {
                memeClass = "bypass";
                memeColor = "#8be9fd";
                badge = "⚡";
            } else if (noCurrentCharge) {
                // 【5.61修复】无流充电：按停充/满电维持展示
                memeClass = "full";
                memeColor = "#8be9fd";
                badge = bat.level >= 98 ? "✅" : "⛔";
            } else if (bat.status === "Charging") {
                memeClass = lv >= 95 ? "full charging" : "charging";
                memeColor = lv >= 80 ? "#50fa7b" : "#8be9fd";
                badge = "🔌";
            } else if (lv <= 15) {
                memeClass = "low";
                memeColor = "#ff5555";
                badge = "⚠️";
            } else if (lv <= 55) {
                memeClass = "mid";
                memeColor = "#ffb86c";
                badge = "🪫";
            } else if (lv <= 90) {
                memeClass = "high";
                memeColor = "#50fa7b";
                badge = "🔋";
            } else {
                memeClass = "full";
                memeColor = "#bd93f9";
                badge = "✅";
            }

            memeEl.className = memeClass;
            memeEl.style.setProperty("--meme-level", `${fillWidth}px`);
            memeEl.style.setProperty("--meme-color", memeColor);

            // 【6.24】角标不再用独立 badge 变量，统一在后面跟 ringCls 同源写入
        }
        // 【6.09修改】四分支中央状态：混合直供 > 停充保护 > 高负载退出(电池供电中) > 普通状态。
        // 新增restrictOnly分支：单独充电保护停充时显示"停充保护中"而非普通状态
        const restrictOnlyShowing = !bypassDisplayActive && restrictOnlyActive;
        const loadExitShowing =
            !bypassDisplayActive &&
            !restrictOnlyShowing &&
            bypassLoadExit &&
            (bypassPowerSwitch || autoBypassSwitch);
        // 【6.21】圆环状态加 emoji 图标。严格复用 syncFoldMode() 的优先级与图标，保证两处永远一致：
        // 混合直供 > 停充保护 > 高负载退直供 > 低电量 > 普通状态
        let ringCls, ringText;
        if (bypassDisplayActive) {
            ringCls = "s-byp";
            ringText = bypassDisplayText || "混合直供";
        } else if (restrictOnlyShowing) {
            ringCls = "s-stop";
            ringText = "停充保护中";
        } else if (loadExitShowing) {
            ringCls = "s-load";
            ringText = "电池供电中";
        } else if (bat.level <= CONFIG.LOW_BAT_ALERT && bat.status !== "Charging") {
            ringCls = "s-low";
            ringText = "低电量";
        } else {
            ringCls = statusInfo.cls || "s-idle";
            ringText = statusInfo.text;
        }
        // 【6.24】圆环内的 emoji 从“充电中”字左侧拆出来，改成独立元素，
        // 位置由 CSS 控制（挪到圆环指定位置），字只保留文字本身
        const RING_COLOR = {
            "s-byp":  "#7fd8ff",  // 混合直供（青）
            "s-chg":  "#5ef08a",  // 充电中（绿）
            "s-stop": "#b4bad0",  // 已停充（亮灰蓝，原 #6272a4 实机看不清）
            "s-dis":  "#ffc98c",  // 放电中（橙）
            "s-full": "#5cdbd3",  // 已充满（青绿）
            "s-load": "#e6e05e",  // 电池供电中（黄）
            "s-low":  "#ff6b6b",  // 低电量（亮红）
            "s-idle": "#b4bad0"   // 未充电（灰蓝）
        };
        const ringIcon = CONFIG.MODE_ICON[ringCls] || statusInfo.icon || "";
        DomUtil.get("battery_status").textContent = ringText;
        // 【6.24】三处图标（标题栏徽章 / 圆环图标 / 电池角标）全部取自 MODE_ICON[ringCls]，永远同步
        const ringIconEl = DomUtil.get("ring_mode_icon");
        if (ringIconEl) {
            ringIconEl.textContent = ringIcon;
            ringIconEl.style.color = RING_COLOR[ringCls] || "#b4bad0";
        }
        const memeBadgeEl = DomUtil.get("meme_mode_badge");
        if (memeBadgeEl) memeBadgeEl.textContent = ringIcon;
        // 【6.21】圆环状态颜色直接跟随当前模式配色（与徽章、图标同源）
        DomUtil.get("battery_status").style.fill = RING_COLOR[ringCls] || statusInfo.color;
        DomUtil.get("battery_icon").textContent = ringIcon;
        DomUtil.get("bypass_status_tip").style.display = (bypassDisplayActive || restrictOnlyShowing) ? "block" : "none";
        const tempC = NumUtil.safeFloat(bat.temperature / 10, 1);
        const tempEl = DomUtil.get("battery_temp");
        tempEl.innerHTML = `${tempC}<span style="color: #5cdbd3;">°C</span>`;
        tempEl.style.color = ColorUtil.batteryTemp(tempC);
        if (tempC > peakData.temp) {
            peakData.temp = tempC;
            StorageUtil.set(CONFIG.STORAGE_KEYS.PEAK_TEMP, tempC);
            DomUtil.get("peak_temp_show").textContent = tempC;
        }
        if (tempC >= CONFIG.TEMP_ALERT && !alertLock.temp) {
            alertLock.temp = true;
            createToast(`电池高温警告：${tempC}℃`, "red");
        }
        if (tempC <= CONFIG.TEMP_COOL_DOWN) alertLock.temp = false;
        if (!bypassPowerActive && bat.status === "Discharging" && bat.level <= CONFIG.LOW_BAT_ALERT && !alertLock.lowBat) {
            alertLock.lowBat = true;
            createToast(`低电量预警：${bat.level}%`, "orange");
        }
        if (bat.level > CONFIG.LOW_BAT_ALERT) alertLock.lowBat = false;
        DomUtil.get("battery_tech").textContent = bat.tech;
        const currCap = Math.round(CONFIG.DESIGN_CAPACITY * bat.level / 100);
        DomUtil.get("battery_capacity_bar").style.width = `${bat.level}%`;
        DomUtil.get("battery_capacity").innerHTML = `${currCap}/${CONFIG.DESIGN_CAPACITY} <span style="color: #5cdbd3;">mAh</span>`;

        // ====================== 真实电量显示 ======================
        const realShow = DomUtil.get("real_level_show");
        // 【6.18】这行改为显示系统状态栏口径的电量（capacity 是截断值，系统是四舍五入，常差 1%）。
        //        之前两处都用 bat.level，永远重复；systemLevel 原本算了但没人用。
        if (realShow) realShow.textContent = `${bat.systemLevel >= 0 ? bat.systemLevel : bat.level}%`;

        // ====================== 电池健康度 ======================
        const healthShow = DomUtil.get("battery_health_show");
        if (healthShow) {
            if (bat.health > 0) {
                let healthColor = "#50fa7b";
                if (bat.health < 80) healthColor = "#ff8787";
                else if (bat.health < 90) healthColor = "#ffb86c";
                healthShow.innerHTML = `<span style="color:${healthColor}">${bat.health}%</span>`;
            } else {
                healthShow.textContent = "不支持";
            }
        }

        // ====================== 【6.18】折叠态模式同步 ======================
        syncFoldMode();
    }

    // 【6.18新增】把当前工作模式映射成卡片配色类 + 标题栏徽章 + 电量进度线。
    // 判定优先级与 renderBatteryMain 中央状态文字完全一致，不引入新逻辑。
    function syncFoldMode() {
        const root = DomUtil.get("BATTERY_DISPLAY") || document.getElementById("BATTERY_DISPLAY");
        if (!root) return;
        const bat = runtimeState.battery;
        const lv = NumUtil.clamp(bat.level, 0, 100);

        // 与中央状态四分支同源：混合直供 > 停充保护 > 高负载退直供 > 普通状态
        const restrictOnlyShowing = !bypassDisplayActive && restrictOnlyActive;
        const loadExitShowing =
            !bypassDisplayActive &&
            !restrictOnlyShowing &&
            bypassLoadExit &&
            (bypassPowerSwitch || autoBypassSwitch);

        let cls = "s-idle";
        let label = "未充电";

        if (bypassDisplayActive) {
            cls = "s-byp";
            label = bypassDisplayText || "混合直供";
        } else if (restrictOnlyShowing) {
            cls = "s-stop";
            label = "停充保护中";
        } else if (loadExitShowing) {
            cls = "s-load";
            label = "电池供电中";
        } else if (lv <= CONFIG.LOW_BAT_ALERT && bat.status !== "Charging") {
            cls = "s-low";
            label = "低电量";
        } else if (bat.status === "Charging") {
            // 【6.28】复用 renderBatteryMain 的迟滞判定结果，避免两处标准不一致导致跳动/不同步
            const noCurrent = bat.status === "Charging" && bat.noCurStable === true;
            if (noCurrent) {
                if (lv >= 98) {
                    cls = "s-full";
                    label = "已充满";
                } else {
                    cls = "s-stop";
                    label = "已停充";
                }
            } else {
                cls = "s-chg";
                label = "充电中";
            }
        } else if (bat.status === "Full") {
            cls = "s-full";
            label = "已充满";
        } else if (bat.status === "Discharging") {
            cls = "s-dis";
            label = "放电中";
        } else if (bat.status === "Not charging") {
            cls = "s-idle";
            label = "未充电";
        }

        // 换色：先摘旧类再挂新类，避免叠加
        ["s-chg","s-byp","s-stop","s-dis","s-full","s-load","s-low","s-idle"].forEach(c => {
            if (c !== cls) root.classList.remove(c);
        });
        root.classList.add(cls);
        // 【6.21】徽章 emoji 图标：直接用 CONFIG.MODE_ICON，与圆环状态图标同源
        const badgeIcon = root.querySelector("#fold_mode_badge i");
        if (badgeIcon) badgeIcon.textContent = CONFIG.MODE_ICON[cls] || "⚪";

        // 标题栏徽章文字
        const badgeTxt = root.querySelector("#fold_mode_badge em");
        if (badgeTxt) badgeTxt.textContent = label;

        // 标题栏电量
        const pctEl = root.querySelector("#fold_pct");
        if (pctEl) pctEl.innerHTML = `${lv}<i>%</i>`;

        // 顶部进度线 = 电量
        const progEl = root.querySelector("#fold_prog_bar");
        if (progEl) progEl.style.width = `${lv}%`;
    }
    async function fetchAllBatteryData() {
        const p = CONFIG.SYS_PATHS.BATTERY;
        // 【5.68提速】电压电流并入本函数后，充电器节点路径常量也在此声明
        const c = CONFIG.SYS_PATHS.CHARGER;

        const res = await runShellWithRoot(`
read_value() {
    key="$1"
    path="$2"

    if [ -e "$path" ]; then
        value="$(cat "$path" 2>/dev/null | tr -d '\\r\\n')"
        printf '%s=%s\\n' "$key" "$value"
    else
        printf '%s=\\n' "$key"
    fi
}

read_value capacity ${p.CAPACITY}
read_value zte_capacity /sys/class/power_supply/battery_zte/capacity_mbb
read_value status ${p.STATUS}
read_value temp ${p.TEMP}
read_value tech ${p.TECH}
read_value charge_full ${p.CHARGE_FULL}
read_value charge_full_design ${p.CHARGE_FULL_DESIGN}
read_value charge_counter /sys/class/power_supply/battery/charge_counter
read_value energy_now /sys/class/power_supply/battery/energy_now
read_value energy_full /sys/class/power_supply/battery/energy_full

# 读取系统电量：扫描所有 power_supply 下的 capacity 类节点，取与主capacity不同的最大值
# Linux 系统状态栏电量可能来自任意一个 power_supply 子节点，全扫描确保不遗漏。
# U60 上 battery/capacity 是原始库仑计，battery_zte/capacity_mbb 才是屏幕状态栏口径；
# 两者同时存在时不再把原始值当“系统电量”回填。
get_alt_level() {
  main_val="$(cat ${p.CAPACITY} 2>/dev/null | tr -d '\\r\\n\\t ')"
  case "$main_val" in ''|*[!0-9]*) main_val="";; esac

  # 全量扫描：/sys/class/power_supply/*/capacity 及 qcom-battery 下所有容量相关节点
  best_alt=""
  for alt_path in \
    /sys/class/power_supply/*/capacity \
    /sys/class/power_supply/*/fg_capacity \
    /sys/class/power_supply/*/soc \
    /sys/class/qcom-battery/capacity \
    /sys/class/qcom-battery/real_capacity \
    /sys/class/qcom-battery/system_soc \
    /sys/class/qcom-battery/ui_soc \
    /sys/class/qcom-battery/soh \
    /sys/class/qcom-battery/cc_soc \
    /sys/class/qcom-battery/rc_soc
  do
    [ -e "$alt_path" ] || continue
    # 跳过主capacity节点本身
    [ "$alt_path" = "${p.CAPACITY}" ] && continue
    alt_val="$(cat "$alt_path" 2>/dev/null | tr -d '\\r\\n\\t ')"
    case "$alt_val" in
      ''|*[!0-9]*) continue ;;
    esac
    [ "$alt_val" -ge 0 ] && [ "$alt_val" -le 100 ] 2>/dev/null || continue
    # 找到了与主源不同的值，优先返回
    if [ "$alt_val" != "$main_val" ]; then
      echo "$alt_val"
      return 0
    fi
    # 记录第一个有效值作为备选
    [ -z "$best_alt" ] && best_alt="$alt_val"
  done
  # 没有找到不同的值，返回主capacity
  echo "$main_val"
}
printf 'system_level=%s\\n' "$(get_alt_level)"

# --- 5.68提速：电压/电流/充电器节点并入本次调用 ---
# 原独立 fetchVoltCurrData 循环（首采错峰900ms）取消，首屏0ms即有电压电流；
# 每秒root调用从2次降为1次，主数据与电压电流同源同步刷新
read_first() {
    key="$1"
    shift
    fallback=""

    for path in "$@"; do
        [ -e "$path" ] || continue

        value="$(cat "$path" 2>/dev/null | tr -d '\\r\\n')"
        [ -n "$value" ] || continue

        [ -n "$fallback" ] || fallback="$value"

        if [ "$value" != "0" ] && [ "$value" != "-0" ]; then
            printf '%s=%s\\n' "$key" "$value"
            return 0
        fi
    done

    printf '%s=%s\\n' "$key" "$fallback"
}

read_value voltage ${p.VOLTAGE}
read_value current ${p.CURRENT}

read_first charger_voltage ${c.VOLTAGE.join(" ")}
read_first charger_current ${c.CURRENT.join(" ")}
read_first charger_power ${c.POWER.join(" ")}
read_first charger_online ${c.ONLINE.join(" ")}
        `, 5000);

        if (!res.success) return;

        const kv = parseKv(res.content);

        // 屏幕程序 / 出厂界面使用 ZTE 电量计校准值（battery_zte/capacity_mbb），
        // battery/capacity 只是原始库仑计，同一时刻可差 8~10%。这里优先同口径。
        const zteLevel = NumUtil.safeInt(kv.zte_capacity, -1);
        const rawLevel = NumUtil.safeInt(kv.capacity, runtimeState.battery.level);
        const gaugeLevel = zteLevel >= 0 && zteLevel <= 100 ? zteLevel : rawLevel;
        runtimeState.battery.level = NumUtil.clamp(gaugeLevel, 0, 100);

        runtimeState.battery.status =
            Object.keys(CONFIG.STATUS_MAP).includes(kv.status)
                ? kv.status
                : "Unknown";

        runtimeState.battery.temperature = NumUtil.safeInt(
            kv.temp,
            runtimeState.battery.temperature
        );

        runtimeState.battery.tech = kv.tech || "未知";

        // 系统电量计算：用 charge_counter/charge_full 计算浮点SOC
        // 系统UI状态栏的电量是基于库仑计的浮点值四舍五入，sysfs capacity是截断值
        // 系统UI可能用电压补偿或库仑积分平滑，导致与capacity有1%偏差
        const cf = NumUtil.safeInt(kv.charge_full, 0);
        const cfd = NumUtil.safeInt(kv.charge_full_design, 0);
        runtimeState.battery.chargeFull = cf;
        runtimeState.battery.chargeFullDesign = cfd;
        if (cf > 0 && cfd > 0) {
            runtimeState.battery.health = NumUtil.clamp(
                Math.round((cf / cfd) * 100),
                0,
                100
            );
        }
        const cc = NumUtil.safeInt(kv.charge_counter, 0);
        const mainLevel = runtimeState.battery.level;
        let calcSysLevel = -1;
        if (zteLevel >= 0 && zteLevel <= 100) {
            // 主口径已经是电量计显示值，不要再让库仑计把它顶回去。
            calcSysLevel = zteLevel;
        } else if (cc > 0 && cf > 0) {
            // 浮点SOC
            const floatSOC = (cc / cf) * 100;
            // 系统UI用四舍五入显示电量，capacity节点用截断
            // 当浮点SOC有非零小数部分时，系统UI可能显示比capacity高1%
            // 只要浮点值不是整数，就用 Math.ceil 模拟系统UI的向上取整倾向
            const rounded = Math.round(floatSOC);
            if (rounded > mainLevel) {
                // 四舍五入已经比capacity高，直接用
                calcSysLevel = rounded;
            } else if (rounded === mainLevel && floatSOC > mainLevel) {
                // 四舍五入和capacity相同，但浮点值略高于capacity
                // 系统UI的平滑算法可能在充电状态下显示+1
                calcSysLevel = mainLevel + 1;
            } else {
                calcSysLevel = mainLevel;
            }
        }
        if (calcSysLevel >= 0 && calcSysLevel <= 100) {
            runtimeState.battery.systemLevel = calcSysLevel;
        } else {
            // 回退：sysfs 备用节点
            const sysLv = NumUtil.safeInt(kv.system_level, -1);
            if (sysLv >= 0) {
                runtimeState.battery.systemLevel = sysLv;
            }
        }

        // 【5.3.1优化】每 3 轮刷新一次直供状态（原为2轮），减少 root 调用开销
        if (++bypassRefreshCounter >= 3) {
            bypassRefreshCounter = 0;
            await refreshBypassDisplayState();
        }
        renderBatteryMain();

        // 【5.68提速】电压电流数据（已并入本次shell）就地消费：
        // 原 fetchVoltCurrData 的状态更新/渲染/充电保护逻辑原样迁移，频率仍为1s不变
        runtimeState.battery.voltage = NumUtil.safeInt(
            kv.voltage,
            runtimeState.battery.voltage
        );

        runtimeState.battery.current = NumUtil.safeInt(
            kv.current,
            runtimeState.battery.current
        );

        runtimeState.battery.chargerVoltage = NumUtil.safeInt(
            kv.charger_voltage,
            0
        );

        runtimeState.battery.chargerCurrent = NumUtil.safeInt(
            kv.charger_current,
            0
        );

        runtimeState.battery.chargerPowerRaw = NumUtil.safeInt(
            kv.charger_power,
            0
        );

        runtimeState.battery.chargerOnline = NumUtil.safeInt(
            kv.charger_online,
            0
        );

        renderVoltCurr();
        await handleChargeLimit();
    }

    async function backendHeartbeat() {
        if (runtimeState.heartbeatLock) return;
        if (!runtimeState.installed) return;
        runtimeState.heartbeatLock = true;
        try {
            if (await isBackendRunning()) {
                runtimeState.running = true;
                return;
            }
            runtimeState.running = false;
            const now = Date.now();
            if (now - runtimeState.lastBackendRestartAt < CONFIG.BACKEND_RESTART_COOLDOWN) return;
            runtimeState.lastBackendRestartAt = now;
            console.warn("battery_monitor backend heartbeat lost, restarting");
            await startService();
        } catch (err) {
            console.warn("后台心跳检测失败:", err);
        } finally {
            runtimeState.heartbeatLock = false;
        }
    }
    // 【6.18新增】折叠态降频：面板收起时 3 秒一次，展开时保持 1 秒一次。
    // 目的是折叠态仍能显示模式/电量，又不至于像展开时那样高频读取节点。
    function isPanelFolded() {
        const panel = document.querySelector("#collapse_battery");
        if (!panel) return false;
        return panel.getAttribute("data-name") === "close";
    }
    // 心跳任务保持原间隔，不参与折叠降频（它只查后台进程，开销与电量无关）
    function resolveTickInterval(key, baseMs) {
        if (key === "backendHeartbeat") return baseMs;
        return isPanelFolded() ? CONFIG.INTERVAL_FOLDED : baseMs;
    }
    function scheduleMonitorTask(
        key,
        task,
        intervalMs,
        initialDelayMs,
        generation
    ) {
        const tick = async () => {
            if (
                !runtimeState.monitoring ||
                runtimeState.monitorGeneration !== generation
            ) {
                return;
            }

            try {
                await task();
            } catch (err) {
                console.warn(`监控任务${key}执行失败:`, err);
            } finally {
                if (
                    runtimeState.monitoring &&
                    runtimeState.monitorGeneration === generation
                ) {
                    runtimeState.timers[key] = setTimeout(
                        tick,
                        resolveTickInterval(key, intervalMs)
                    );
                }
            }
        };

        runtimeState.timers[key] = setTimeout(
            tick,
            Math.max(0, initialDelayMs || 0)
        );
    }

    function startMonitor() {
        if (runtimeState.monitoring) return;

        runtimeState.monitoring = true;
        runtimeState.monitorGeneration =
            (runtimeState.monitorGeneration || 0) + 1;

        const generation = runtimeState.monitorGeneration;

        // 错峰启动，避免同一时刻发起多个Root请求。
        // 【5.68提速】电压电流已并入full任务（0ms同批出数），voltCurr独立任务取消；
        //             cpuTemp 错峰 1800->900（接替原voltCurr槽位，保持与full错开）
        scheduleMonitorTask(
            "full",
            fetchAllBatteryData,
            CONFIG.INTERVAL_BAT_FULL,
            0,
            generation
        );

        scheduleMonitorTask(
            "cpuTemp",
            refreshCpuTemp,
            CONFIG.INTERVAL_CPU_TEMP,
            900,
            generation
        );

        scheduleMonitorTask(
            "backendHeartbeat",
            backendHeartbeat,
            CONFIG.INTERVAL_BACKEND_HEARTBEAT,
            2700,
            generation
        );
    }

    function stopMonitor() {
        runtimeState.monitoring = false;
        runtimeState.monitorGeneration =
            (runtimeState.monitorGeneration || 0) + 1;

        const timers = runtimeState.timers;

        Object.keys(timers).forEach(key => {
            clearTimeout(timers[key]);
            clearInterval(timers[key]);
            timers[key] = null;
        });
    }

    async function cleanLegacyInstall() {
        const plg = CONFIG.PLUGIN;

        // 【5.4.6修复】拆分为多个小脚本，避免大脚本被 UFI shell 环境中止

        // 步骤1：停止后台进程（精简版，不遍历 /proc）
        const killShell = `
kill "$(cat ${plg.WATCHDOG_PID} 2>/dev/null)" 2>/dev/null
kill "$(cat ${plg.PID} 2>/dev/null)" 2>/dev/null
sleep 1
kill -9 "$(cat ${plg.WATCHDOG_PID} 2>/dev/null)" 2>/dev/null
kill -9 "$(cat ${plg.PID} 2>/dev/null)" 2>/dev/null
pkill -f "${plg.WATCHDOG_BIN}" 2>/dev/null
pkill -f "${plg.BIN}" 2>/dev/null
rm -f ${plg.PID} ${plg.WATCHDOG_PID} 2>/dev/null
rm -rf ${plg.DIR}/.watchdog_start.lock 2>/dev/null
echo killed
        `;
        const killRes = await runShellWithRoot(killShell, 10000);
        if (!killRes.success) throw new Error("旧版本停止后台进程失败");

        // 步骤2：恢复充电默认参数
        const restoreShell = `
i=0
while [ "$i" -lt 3 ]; do
    echo 0 > ${CONFIG.SYS_PATHS.BYPASS_QCOM.ZTE_ADSP_STATE} 2>/dev/null || true
    echo 0 > ${CONFIG.SYS_PATHS.BYPASS_QCOM.RESTRICT_CHG} 2>/dev/null || true
    echo 1000000 > ${CONFIG.SYS_PATHS.BYPASS_QCOM.RESTRICT_CUR} 2>/dev/null || true
    echo 1 > ${CONFIG.SYS_PATHS.BATTERY_CTRL} 2>/dev/null || true
    i=$((i + 1))
    sleep 0.5
done
echo restored
        `;
        const restoreRes = await runShellWithRoot(restoreShell, 10000);
        if (!restoreRes.success) throw new Error("旧版本恢复充电参数失败");

        // 步骤3：清理旧文件和日志
        const cleanFilesShell = `
rm -rf /data/battery_monitor 2>/dev/null
mkdir -p ${plg.DIR} 2>/dev/null
rm -f /sdcard/battery_monitor.conf ${plg.PID} ${plg.WATCHDOG_PID} ${plg.STATE} ${plg.LOG} ${plg.WATCHDOG_LOG} ${plg.DIR}/monitor.lastlog ${plg.BIN}.new ${plg.WATCHDOG_BIN}.new ${plg.WATCHDOG_START}.new /tmp/battery-monitor-boot.log /tmp/battery_monitor_boot_clean /tmp/rc.local.battery_monitor.clean 2>/dev/null
echo cleaned
        `;
        const cleanFilesRes = await runShellWithRoot(cleanFilesShell, 10000);
        if (!cleanFilesRes.success) throw new Error("旧版本清理文件失败");

        // 步骤4：清理启动项
        const cleanBootShell = `
clean_boot_file() {
    f="$1"
    [ -f "$f" ] || return 0
    tmp="/tmp/bm_boot_clean.$$"
    awk '/# battery_monitor start/ {skip=1; next} /# battery_monitor end/ {skip=0; next} skip {next} /battery_monitor/ {next} /U60 Direct Power Control/ {next} /u60-direct-power/ {next} {print}' "$f" > "$tmp" 2>/dev/null || return 0
    cat "$tmp" > "$f" 2>/dev/null
    rm -f "$tmp"
    chmod 755 "$f" 2>/dev/null
}
clean_boot_file ${plg.BOOT_SCRIPT}
clean_boot_file /data/ufi-tools/sdcard/ufi_tools_boot.sh

clean_rc_local() {
    f="$1"
    [ -f "$f" ] || return 0
    tmp="/tmp/rc_local_clean.$$"
    awk '/# U60 battery monitor fallback/ {skip=1; next} /# Codex battery monitor fallback/ {skip=1; next} skip && /# U60 battery monitor fallback end/ {skip=0; next} skip && /^exit 0[[:space:]]*$/ {skip=0; next} skip {next} /battery_monitor/ {next} /u60-direct-power/ {next} /battery-monitor-boot/ {next} /^exit 0[[:space:]]*$/ {next} {print}' "$f" > "$tmp" 2>/dev/null || true
    grep -q '^exit 0' "$tmp" 2>/dev/null || echo 'exit 0' >> "$tmp"
    cat "$tmp" > "$f" 2>/dev/null
    rm -f "$tmp"
    chmod 755 "$f" 2>/dev/null
}
clean_rc_local /etc/rc.local
mkdir -p ${plg.ROOT} ${plg.DIR} 2>/dev/null
chmod 755 ${plg.ROOT} ${plg.DIR} 2>/dev/null
echo cleaned
        `;
        const cleanBootRes = await runShellWithRoot(cleanBootShell, 10000);
        if (!cleanBootRes.success) throw new Error("旧版本清理启动项失败");
    }
    async function cleanInstallPlugin() {
        // U60 5.2.3 enable backend
        backendDisabled = false;

        StorageUtil.set(
            CONFIG.STORAGE_KEYS.BACKEND_DISABLED,
            "0"
        );

        createToast("开始清理旧版本后台...");
        stopMonitor();
        await cleanLegacyInstall();
        runtimeState.installed = false;
        runtimeState.running = false;
        await installPlugin();
        await syncPluginConfig();
        const installedCheck = await checkBackendInstalled();
        if (!installedCheck.ok) {
            runtimeState.installed = false;
            throw new Error(`重装后后台文件不完整：${installedCheck.detail || "unknown"}`);
        }
        runtimeState.installed = true;
        let started = true;
        let startError = "";
        try {
            await startService(false, true);
        } catch (err) {
            started = false;
            startError = err.message || String(err);
            runtimeState.running = await isBackendRunning().catch(() => false);
            if (runtimeState.running) started = true;
        }
        return { started, startError };
    }
    async function restoreOrdinaryCharging() {
        return runShellWithRoot(`
            i=0
            while [ "$i" -lt 3 ]; do
                echo 0 > ${CONFIG.SYS_PATHS.BYPASS_QCOM.ZTE_ADSP_STATE} 2>/dev/null || true
                echo 0 > ${CONFIG.SYS_PATHS.BYPASS_QCOM.RESTRICT_CHG} 2>/dev/null || true
                echo 1000000 > ${CONFIG.SYS_PATHS.BYPASS_QCOM.RESTRICT_CUR} 2>/dev/null || true
                [ -e ${CONFIG.SYS_PATHS.BATTERY_CTRL} ] && echo 1 > ${CONFIG.SYS_PATHS.BATTERY_CTRL} 2>/dev/null || true
                i=$((i + 1))
                sleep 0.5
            done
            echo restored
        `, 15000);
    }
    function utf8ToBase64(text) {
        if (window.TextEncoder) {
            const bytes = new TextEncoder().encode(text);
            let bin = "";
            for (let i = 0; i < bytes.length; i += 0x8000) {
                const chunk = bytes.subarray(i, i + 0x8000);
                bin += String.fromCharCode(...chunk);
            }
            return btoa(bin);
        }
        return btoa(unescape(encodeURIComponent(text)));
    }
    async function writeRemoteFileBase64(path, content, mode = "755", label = "file") {
        const safeLabel = String(label).replace(/[^a-zA-Z0-9_]/g, "_");
        const stamp = `${Date.now()}_${Math.random().toString(16).slice(2)}`;
        const tmpB64 = `/tmp/${CONFIG.PLUGIN.SERVICE_NAME}_${safeLabel}_${stamp}.b64`;
        const tmpOut = `${path}.new`;
        const b64 = utf8ToBase64(content.endsWith("\n") ? content : `${content}\n`);
        const init = await runShellWithRoot(`mkdir -p ${CONFIG.PLUGIN.DIR} 2>/dev/null; rm -f ${tmpB64} ${tmpOut}; : > ${tmpB64}`, 8000);
        if (!init.success) throw new Error(`${label} 初始化临时文件失败`);
        // UFI run_shell is sensitive to long commands and heredocs. Keep chunks small
        // and append with printf, matching the reliable Win-side deploy path.
        const chunkSize = 3000;
        for (let i = 0; i < b64.length; i += chunkSize) {
            const chunk = b64.slice(i, i + chunkSize);
            const append = await runShellWithRoot(`printf '%s' '${chunk}' >> ${tmpB64}`, 10000);
            if (!append.success) throw new Error(`${label} 分块写入失败 offset=${i}`);
        }
        const finish = await runShellWithRoot(`
            status=0
            if command -v base64 >/dev/null 2>&1; then
                base64 -d ${tmpB64} > ${tmpOut} 2>/tmp/${safeLabel}.decode.err || status=1
            elif command -v busybox >/dev/null 2>&1; then
                busybox base64 -d ${tmpB64} > ${tmpOut} 2>/tmp/${safeLabel}.decode.err || status=1
            else
                echo "base64_missing"
                status=2
            fi
            if [ "$status" = "0" ]; then
                /bin/sh -n ${tmpOut} 2>/tmp/${safeLabel}.syntax.err || status=3
            fi
            if [ "$status" = "0" ]; then
                mv ${tmpOut} ${path} 2>/tmp/${safeLabel}.mv.err || status=4
            fi
            if [ "$status" = "0" ]; then
                chmod ${mode} ${path} 2>/dev/null || true
            fi
            echo "WRITE_${safeLabel}_STATUS=$status"
            cat /tmp/${safeLabel}.decode.err /tmp/${safeLabel}.syntax.err /tmp/${safeLabel}.mv.err 2>/dev/null || true
            rm -f ${tmpB64} ${tmpOut} /tmp/${safeLabel}.decode.err /tmp/${safeLabel}.syntax.err /tmp/${safeLabel}.mv.err
            exit "$status"
        `, 15000);
        if (!finish.success) throw new Error(`${label} 写入校验失败：${String(finish.content || "").trim()}`);
        return finish;
    }
    async function checkBackendInstalled() {
        const plg = CONFIG.PLUGIN;

        // 【5.56新增】同时校验已装后台版本，版本不一致时视为需要重装（启动时自动升级）
        // 【5.62新增】追加进程存活探测：文件/版本OK但进程死亡时返回 running=false，
        // 供"后台状态"提示区分"已同步"与"运行中"——之前只看文件，进程死了UI仍绿灯
        // 【5.67提速】合并原"CONT兜底"与"读配置"两次独立shell调用为本次一次完成；
        //             CONT 兜底改用 pgrep 定位（C级速度）替代逐进程 /proc 循环
        // 【5.68提速】旧/新目录探测也并入本次调用（放在所有exit分支之前），
        //             常态启动省掉 migrateOldDir 的整次独立shell往返
        const res = await runShellWithRoot(`
# --- 5.68提速：目录标记先行输出（后续任何exit分支都能带上） ---
echo "olddir:$([ -d /data/battery_monitor ] && echo exist || echo none)"
echo "newdir:$([ -d ${plg.DIR} ] && echo exist || echo none)"
# --- 5.65 兜底(5.67合并进来)：唤醒可能残留的冻结后台 ---
# CONT 对非STOP进程是空操作，无副作用；放在PID检测前，救活后再判定存活
if command -v pgrep >/dev/null 2>&1; then
    for cp in $(pgrep -f 'plugins/battery_monitor' 2>/dev/null); do
        kill -CONT "$cp" 2>/dev/null
    done
else
    pid_is_script() {
        check_pid="$1"; expected_script="$2"
        [ -n "$check_pid" ] || return 1
        [ -r "/proc/$check_pid/cmdline" ] || return 1
        tr '\\000' '\\n' < "/proc/$check_pid/cmdline" 2>/dev/null | grep -Fxq "$expected_script"
    }
    for cmdline_file in /proc/[0-9]*/cmdline; do
        [ -r "$cmdline_file" ] || continue
        scan_pid="$(echo "$cmdline_file" | cut -d/ -f3)"
        if pid_is_script "$scan_pid" ${plg.WATCHDOG_BIN} || pid_is_script "$scan_pid" ${plg.BIN}; then
            kill -CONT "$scan_pid" 2>/dev/null
        fi
    done
fi
# --- 完整性/版本/进程检测（原逻辑不变） ---
[ -d ${plg.DIR} ] || { echo "missing:dir"; exit 0; }
[ -x ${plg.BIN} ] || { echo "missing:bin"; exit 0; }
[ -x ${plg.WATCHDOG_BIN} ] || { echo "missing:watchdog"; exit 0; }
[ -x ${plg.WATCHDOG_START} ] || { echo "missing:starter"; exit 0; }
inst_ver="$(grep -m1 '^BACKEND_VERSION=' ${plg.BIN} 2>/dev/null | cut -d= -f2 | tr -d '"')"
if [ "$inst_ver" != "${plg.BACKEND_VERSION}" ]; then
    echo "version-mismatch:$inst_ver"
    exit 0
fi
wpid="$(cat ${plg.WATCHDOG_PID} 2>/dev/null)"
mpid="$(cat ${plg.PID} 2>/dev/null)"
if [ -n "$wpid" ] && kill -0 "$wpid" 2>/dev/null && [ -n "$mpid" ] && kill -0 "$mpid" 2>/dev/null; then
    echo "ok"
    echo "running=1"
else
    echo "ok"
    echo "running=0"
fi
# --- 5.67提速：配置文件随本次调用一并带回，省一次独立shell ---
if [ -f ${plg.CONF} ]; then
    echo "CONF_BEGIN"
    cat ${plg.CONF} 2>/dev/null
    echo ""
    echo "CONF_END"
fi
        `, 8000);

        const detail =
            String(res.content || "").trim();

        // 提取配置段（不存在时为空串）
        const confMatch = detail.match(/CONF_BEGIN\r?\n([\s\S]*?)\r?\nCONF_END/);
        const conf = confMatch ? confMatch[1].trim() : "";

        // 【5.68提速】提取目录标记（超级探测已带回，供autoBoot判断是否需要迁移）
        const olddirExist = /olddir:exist/.test(detail);
        const newdirExist = /newdir:exist/.test(detail);

        return {
            ok:
                res.success &&
                /(^|\s)ok(\s|$)/.test(detail),
            running: /running=1/.test(detail),
            conf,
            olddirExist,
            newdirExist,
            detail
        };
    }

    async function installPlugin() {
        createToast("开始安装电池监控Pro插件...");
        const plg = CONFIG.PLUGIN;
        try {
            // 先创建全局插件根目录 /data/plugins
            const mkDir = await runShellWithRoot(`mkdir -p ${plg.ROOT} && mkdir -p ${plg.DIR} && chmod 755 ${plg.DIR}`);
            if (!mkDir.success) throw new Error("创建插件目录失败");
            await runShellWithRoot(`
kill "$(cat ${plg.WATCHDOG_PID} 2>/dev/null)" 2>/dev/null
kill "$(cat ${plg.PID} 2>/dev/null)" 2>/dev/null
sleep 1
kill -9 "$(cat ${plg.WATCHDOG_PID} 2>/dev/null)" 2>/dev/null
kill -9 "$(cat ${plg.PID} 2>/dev/null)" 2>/dev/null
pkill -f "${plg.WATCHDOG_BIN}" 2>/dev/null
pkill -f "${plg.BIN}" 2>/dev/null
rm -f ${plg.PID} ${plg.WATCHDOG_PID} 2>/dev/null
rm -rf ${plg.DIR}/.watchdog_start.lock 2>/dev/null
echo killed
            `, 10000);
            // 后台守护脚本同步为混合策略：低负载直供，重负载完整退出直供。
            const binScript = await writeRemoteFileBase64(plg.BIN, `
#!/bin/sh
BACKEND_VERSION="${CONFIG.PLUGIN.BACKEND_VERSION}"
CHARGE_CTRL="${CONFIG.SYS_PATHS.BATTERY_CTRL}"
# 【5.58新增】ZTE部分固件实际充电开关节点名是 charge_enable（charging_enabled 可能不存在）
CHARGE_CTRL_ZTE="/sys/class/power_supply/charger_zte/charge_enable"
# 混合直供节点
RCHG="${CONFIG.SYS_PATHS.BYPASS_QCOM.RESTRICT_CHG}"
RCUR="${CONFIG.SYS_PATHS.BYPASS_QCOM.RESTRICT_CUR}"
ZTE_ADSP_STATE="${CONFIG.SYS_PATHS.BYPASS_QCOM.ZTE_ADSP_STATE}"
CAP_PATH="${CONFIG.SYS_PATHS.BATTERY.CAPACITY}"
STA_PATH="${CONFIG.SYS_PATHS.BATTERY.STATUS}"
# 【5.62新增】电压节点：电压下限熔断用（capacity失同步时的最后防线）
VOLT_PATH="/sys/class/power_supply/battery/voltage_now"
CUR_PATH="${CONFIG.SYS_PATHS.BATTERY.CURRENT}"
CONF_PATH="${plg.CONF}"
STATE_PATH="${plg.STATE}"
LOG_PATH="${plg.LOG}"
LOG_LAST_PATH="${plg.DIR}/monitor.lastlog"
# 【5.70新增】充电会话统计：一次插电=一个会话，记录充电头输出mAh/直供输出mAh/充入量/峰值
SESSION_LOG="${plg.DIR}/sessions.log"
SESSION_STATE="${plg.DIR}/session.state"
CC_PATH="/sys/class/power_supply/battery/charge_counter"
USB_CUR_PATH="/sys/class/power_supply/usb/current_now"

json_get() {
    key="$1"
    echo "$LIMIT_CFG" | tr -d '"' | grep -o "$key:[^,}]*" | head -n1 | cut -d: -f2 | tr -d ' "'
}
state_get() {
    key="$1"
    [ -f "$STATE_PATH" ] && grep "^$key=" "$STATE_PATH" 2>/dev/null | tail -n1 | cut -d= -f2 | tr -d ' '
}
write_latch() {
    latch_value="$1"

    [ -n "$LOAD_EXIT" ] || LOAD_EXIT=0
    [ -n "$HEAVY_COUNT" ] || HEAVY_COUNT=0
    [ -n "$QUIET_COUNT" ] || QUIET_COUNT=0

    new_state="$(
        {
            echo "latch=$latch_value"
            echo "limit=$LIMIT_VAL"
            echo "load_exit=$LOAD_EXIT"
            echo "heavy_count=$HEAVY_COUNT"
            echo "quiet_count=$QUIET_COUNT"
        }
    )"

    old_state="$(cat "$STATE_PATH" 2>/dev/null)"

    # 内容没变化时不写/data。
    [ "$new_state" = "$old_state" ] &&
        return 0

    state_tmp="$STATE_PATH.tmp.$$"

    printf '%s\n' "$new_state" > "$state_tmp" 2>/dev/null &&
        mv "$state_tmp" "$STATE_PATH" 2>/dev/null
}

log_msg() {
    msg="$*"
    now="$(date '+%s' 2>/dev/null)"
    [ -n "$now" ] || now=0
    last_key="$(echo "$msg" | sed 's/[0-9][0-9]*/N/g' 2>/dev/null)"
    last_line="$(grep -F "$last_key|" "$LOG_LAST_PATH" 2>/dev/null | tail -n1)"
    last_ts="$(echo "$last_line" | cut -d'|' -f2 2>/dev/null)"
    case "$last_ts" in ''|*[!0-9]*) last_ts=0;; esac
    if [ "$last_key" != "bypass lock worker started" ] && [ "$last_key" != "bypass lock worker exited" ] && [ $((now - last_ts)) -lt 30 ] 2>/dev/null; then
        return 0
    fi
    grep -Fv "$last_key|" "$LOG_LAST_PATH" 2>/dev/null > "$LOG_LAST_PATH.tmp" || true
    echo "$last_key|$now" >> "$LOG_LAST_PATH.tmp" 2>/dev/null
    mv "$LOG_LAST_PATH.tmp" "$LOG_LAST_PATH" 2>/dev/null
    size="$(wc -c < "$LOG_PATH" 2>/dev/null)"
    case "$size" in ''|*[!0-9]*) size=0;; esac
    if [ "$size" -gt 262144 ] 2>/dev/null; then
        tail -n 120 "$LOG_PATH" > "$LOG_PATH.tmp" 2>/dev/null && mv "$LOG_PATH.tmp" "$LOG_PATH" 2>/dev/null
    fi
    echo "$(date '+%F %T' 2>/dev/null) $msg" >> "$LOG_PATH" 2>/dev/null
}
write_required() {
    path="$1"
    val="$2"
    name="$3"
    if [ ! -e "$path" ]; then
        log_msg "$name missing: $path"
        return 1
    fi
    if ! echo "$val" > "$path" 2>/dev/null; then
        log_msg "$name write failed: $path"
        return 1
    fi
    return 0
}
write_optional() {
    path="$1"
    val="$2"
    name="$3"
    [ -e "$path" ] || return 0
    if ! echo "$val" > "$path" 2>/dev/null; then
        log_msg "$name write failed: $path"
    fi
}
abs_uA() {
    v="$1"
    case "$v" in ''|*[!0-9-]*) echo 999999999; return;; esac
    [ "$v" -lt 0 ] 2>/dev/null && echo $((0 - v)) || echo "$v"
}
get_input_online() {
    for input_path in \
        /sys/class/power_supply/usb/online \
        /sys/class/power_supply/usbpd/online \
        /sys/class/power_supply/dc/online \
        /sys/class/power_supply/main/online \
        /sys/class/power_supply/charger_zte/online
    do
        # 【5.62新增】charger_zte/online 反映充电器物理插入，
        # 不随 input_suspend=1(软件挂起输入)拉低——停充保护生效期间
        # 仍能正确识别"插着线"，避免主循环误判拔线后 write_charge 1 横跳
        [ -e "$input_path" ] || continue

        input_value="$(cat "$input_path" 2>/dev/null)"

        if [ "$input_value" = "1" ]; then
            echo 1
            return 0
        fi
    done

    # 【5.62新增】vbus物理电压兜底：所有online节点均不可用或被挂起拉低时，
    # 读USB口实际电压判断充电器是否物理插入。软件挂起(input_suspend=1)不会
    # 改变物理电压，可彻底区分"拔线"与"保护性停充"
    vbus_path="/sys/class/power_supply/usb/voltage_now"
    if [ -e "$vbus_path" ]; then
        vbus_mv="$(cat "$vbus_path" 2>/dev/null)"
        case "$vbus_mv" in
            ''|*[!0-9]*) ;;
            *)
                # 兼容µV/mV两种单位：µV>1V 或 mV在4~100V之间视为在线；
                # 拔线残压(µV数百/mV个位数)不会误判
                if [ "$vbus_mv" -gt 1000000 ] 2>/dev/null ||
                   { [ "$vbus_mv" -gt 4000 ] 2>/dev/null && [ "$vbus_mv" -lt 100000 ]; }; then
                    echo 1
                    return 0
                fi
                ;;
        esac
    fi

    echo 0
}

is_bypass_active() {
    rchg="$(cat "$RCHG" 2>/dev/null)"
    rcur="$(cat "$RCUR" 2>/dev/null)"
    adsp="$(cat "$ZTE_ADSP_STATE" 2>/dev/null)"
    usb_online="$(get_input_online)"
    sta="$(cat "$STA_PATH" 2>/dev/null)"
    bcurr="$(cat "$CUR_PATH" 2>/dev/null)"
    babs="$(abs_uA "$bcurr")"

    {
        [ ! -e "$ZTE_ADSP_STATE" ] ||
        [ "$adsp" = "2" ]
    } &&
    [ "$usb_online" = "1" ] &&
    [ "$sta" != "Discharging" ] &&
    [ "$rchg" = "1" ] &&
    [ "$rcur" = "0" ] &&
    [ "$babs" -le 500000 ] 2>/dev/null
}

is_restrict_active() {
    rchg="$(cat "$RCHG" 2>/dev/null)"
    rcur="$(cat "$RCUR" 2>/dev/null)"
    usb_online="$(get_input_online)"

    [ "$usb_online" = "1" ] &&
    [ "$rchg" = "1" ] &&
    [ "$rcur" = "0" ] 2>/dev/null
}

# 【5.68修复·ADSP漂移】restrict半状态死锁自愈：
# write_charge 0（停充兜底）会把ADSP节点踩回0，但不碰rchg/rcur，
# 留下"rchg=1+rcur=0+adsp=0"的半直供状态：
#   - is_restrict_active 仍判定直供活着 → AUTO_LATCH锁住不再重进直供
#   - 前端strictActive要求adsp=2 → 永远卡在"restrict已写入，等待负载/电流稳定"
# 本函数检测该失配，供主循环决定是否重新force_enable_bypass把adsp写回2
restrict_adsp_drift() {
    [ -e "$ZTE_ADSP_STATE" ] || return 1
    rchg_d="$(cat "$RCHG" 2>/dev/null)"
    rcur_d="$(cat "$RCUR" 2>/dev/null)"
    adsp_d="$(cat "$ZTE_ADSP_STATE" 2>/dev/null)"
    [ "$rchg_d" = "1" ] &&
    [ "$rcur_d" = "0" ] 2>/dev/null &&
    [ "$adsp_d" != "2" ]
}

# 【5.69新增】限流恢复充电：charge_cur>0 时写 restrict_chg=1+restrict_cur=设定值，
# 否则保持原厂不限流（restrict_chg=0+1000000）。专用于"恢复充电"场景，
# 不与直供冲突：直供有效期间节点由直供持有，退出直供时经此函数落限流态。
# 幂等设计：节点已是目标值时不写，避免主循环2秒一次的无效sysfs写入
write_charge_cur() {
    if [ "$CHG_CUR_UA" -gt 0 ] 2>/dev/null; then
        tgt_chg_cur=1
        tgt_cur_val="$CHG_CUR_UA"
    else
        tgt_chg_cur=0
        tgt_cur_val=1000000
    fi
    rchg_cur="$(cat "$RCHG" 2>/dev/null)"
    rcur_cur="$(cat "$RCUR" 2>/dev/null)"
    [ "$rchg_cur" = "$tgt_chg_cur" ] && [ "$rcur_cur" = "$tgt_cur_val" ] &&
        return 0
    write_required "$RCHG" "$tgt_chg_cur" restrict_chg
    write_required "$RCUR" "$tgt_cur_val" restrict_cur
}

usb_power_present() {
    usb_online="$(get_input_online)"
    [ "$usb_online" = "1" ] 2>/dev/null
}

bypass_entry_allowed() {
    usb_online="$(get_input_online)"
    sta_now="$(cat "$STA_PATH" 2>/dev/null)"
    current_now="$(cat "$CUR_PATH" 2>/dev/null)"
    current_abs="$(abs_uA "$current_now")"

    [ "$usb_online" = "1" ] || return 1

    if [ "$sta_now" = "Discharging" ] &&
       [ "$current_abs" -ge 500000 ] 2>/dev/null; then
        return 1
    fi

    return 0
}

enter_bypass() {
    if ! bypass_entry_allowed; then
        exit_bypass_for_load
        log_msg "skip enter_bypass: input offline or high load"
        return 1
    fi

    write_optional "$ZTE_ADSP_STATE" 2 zte_adsp_state
    write_required "$RCUR" 0 restrict_cur
    write_required "$RCHG" 1 restrict_chg
}

exit_bypass_for_load() {
    write_optional "$ZTE_ADSP_STATE" 0 zte_adsp_state
    # 【5.69改造】退出直供恢复充电时按限流配置：限流开启则限流充电，否则原厂不限流
    write_charge_cur
}
sync_load_guard() {
    bcurr="$(cat "$CUR_PATH" 2>/dev/null)"
    babs="$(abs_uA "$bcurr")"
    sta_guard="$(cat "$STA_PATH" 2>/dev/null)"

    case "$HEAVY_COUNT" in
        ''|*[!0-9]*) HEAVY_COUNT=0 ;;
    esac

    case "$QUIET_COUNT" in
        ''|*[!0-9]*) QUIET_COUNT=0 ;;
    esac

    case "$sta_guard" in
        Discharging)
            is_discharge=1
            ;;
        Charging|Full|"Not charging")
            is_discharge=0
            ;;
        *)
            case "$bcurr" in
                -*) is_discharge=1 ;;
                *)  is_discharge=0 ;;
            esac
            ;;
    esac

    if [ "$LOAD_EXIT" != "1" ]; then
        QUIET_COUNT=0

        # 【5.66调整】高负载退出阈值 3->5 个循环（2s/循环）：
        # 判定窗口 6s->10s，过滤 8s 内的突发负载（测速/突发传输），
        # 减少直供无谓退出；真高负载仅晚 4s 退出，代价可忽略。
        if [ "$is_discharge" = "1" ] &&
           [ "$babs" -ge 500000 ] 2>/dev/null; then
            [ "$HEAVY_COUNT" -lt 5 ] &&
                HEAVY_COUNT=$((HEAVY_COUNT + 1))
        else
            HEAVY_COUNT=0
        fi

        if [ "$HEAVY_COUNT" -ge 5 ] 2>/dev/null; then
            exit_bypass_for_load
            LOAD_EXIT=1
            HEAVY_COUNT=0
            QUIET_COUNT=0

            log_msg "load guard exited bypass, status=$sta_guard current=$bcurr uA"
        fi
    else
        HEAVY_COUNT=0

        if [ "$is_discharge" = "0" ] ||
           [ "$babs" -le 100000 ] 2>/dev/null; then
            [ "$QUIET_COUNT" -lt 6 ] &&
                QUIET_COUNT=$((QUIET_COUNT + 1))
        else
            QUIET_COUNT=0
        fi

        if [ "$QUIET_COUNT" -ge 6 ] 2>/dev/null; then
            if enter_bypass; then
                LOAD_EXIT=0
                HEAVY_COUNT=0
                QUIET_COUNT=0

                log_msg "load guard resumed bypass, status=$sta_guard current=$bcurr uA"
            else
                QUIET_COUNT=5
            fi
        fi
    fi
}

enable_bypass() {
    if ! usb_power_present; then
        disable_bypass
        log_msg "enable_bypass skipped: input power offline"
        return 1
    fi
    if [ "$LOAD_EXIT" = "1" ]; then
        exit_bypass_for_load
    else
        enter_bypass
    fi
    [ "$LOAD_EXIT" = "1" ] || is_bypass_active || is_restrict_active || log_msg "enable_bypass not verified"
}
force_enable_bypass() {
    if ! usb_power_present; then
        disable_bypass
        log_msg "force_enable_bypass skipped: input offline"
        return 1
    fi

    attempt=1
    stable_count=0
    heavy_count=0

    while [ "$attempt" -le 15 ]; do
        if ! usb_power_present; then
            disable_bypass
            log_msg "force_enable_bypass aborted: input offline"
            return 1
        fi

        if ! enter_bypass; then
            exit_bypass_for_load
            LOAD_EXIT=1
            HEAVY_COUNT=0
            QUIET_COUNT=0

            log_msg "force enable refused by load guard"
            return 0
        fi

        now_current="$(cat "$CUR_PATH" 2>/dev/null)"
        now_abs="$(abs_uA "$now_current")"
        now_status="$(cat "$STA_PATH" 2>/dev/null)"

        if [ "$now_status" = "Discharging" ] &&
           [ "$now_abs" -ge 500000 ] 2>/dev/null; then
            heavy_count=$((heavy_count + 1))
        else
            heavy_count=0
        fi

        if [ "$heavy_count" -ge 3 ] 2>/dev/null; then
            exit_bypass_for_load
            LOAD_EXIT=1
            HEAVY_COUNT=0
            QUIET_COUNT=0

            log_msg "force enable stopped by load guard, current=$now_current uA"
            return 0
        fi

        if is_bypass_active; then
            stable_count=$((stable_count + 1))
        else
            stable_count=0
        fi

        if [ "$stable_count" -ge 3 ] 2>/dev/null; then
            LOAD_EXIT=0
            HEAVY_COUNT=0
            QUIET_COUNT=0

            log_msg "force_enable_bypass verified in $attempt seconds"
            return 0
        fi

        attempt=$((attempt + 1))
        sleep 1
    done

    if is_restrict_active; then
        LOAD_EXIT=0
        HEAVY_COUNT=0
        QUIET_COUNT=0

        log_msg "force_enable_bypass restrict state accepted"
        return 0
    fi

    exit_bypass_for_load
    LOAD_EXIT=1
    HEAVY_COUNT=0
    QUIET_COUNT=0

    log_msg "force_enable_bypass failed"
    return 1
}

disable_bypass() {
    rchg_now="$(cat "$RCHG" 2>/dev/null)"
    rcur_now="$(cat "$RCUR" 2>/dev/null)"
    adsp_now="$(cat "$ZTE_ADSP_STATE" 2>/dev/null)"

    # 【5.69改造】目标态判定：限流开启时恢复目标为 (1, CHG_CUR_UA)，
    # 否则原厂不限流 (0, 1000000)；直供态本身 (rchg=1,rcur=0) 恒需恢复
    if [ "$CHG_CUR_UA" -gt 0 ] 2>/dev/null; then
        tgt_chg=1
        tgt_cur="$CHG_CUR_UA"
    else
        tgt_chg=0
        tgt_cur=1000000
    fi

    need_restore=0

    [ "$rchg_now" != "$tgt_chg" ] &&
        need_restore=1

    [ "$rcur_now" != "$tgt_cur" ] &&
        need_restore=1

    if [ -e "$ZTE_ADSP_STATE" ] &&
       [ "$adsp_now" != "0" ]; then
        need_restore=1
    fi

    if [ "$need_restore" = "1" ]; then
        restore_try=0

        while [ "$restore_try" -lt 2 ]; do
            write_optional "$ZTE_ADSP_STATE" 0 zte_adsp_state
            write_required "$RCHG" "$tgt_chg" restrict_chg
            write_required "$RCUR" "$tgt_cur" restrict_cur
            write_optional "$ZTE_ADSP_STATE" 0 zte_adsp_state

            rchg_now="$(cat "$RCHG" 2>/dev/null)"
            rcur_now="$(cat "$RCUR" 2>/dev/null)"
            adsp_now="$(cat "$ZTE_ADSP_STATE" 2>/dev/null)"

            if [ "$rchg_now" = "$tgt_chg" ] &&
               [ "$rcur_now" = "$tgt_cur" ] &&
               {
                   [ ! -e "$ZTE_ADSP_STATE" ] ||
                   [ "$adsp_now" = "0" ]
               }; then
                break
            fi

            restore_try=$((restore_try + 1))

            [ "$restore_try" -lt 2 ] &&
                sleep 1
        done
    fi

    LOAD_EXIT=0
    HEAVY_COUNT=0
    QUIET_COUNT=0
}

write_charge() {
    target_value="$1"

    # 【5.62修复】停充/恢复升级为物理有效的节点组合。
    # 5.58的双节点(charging_enabled/charge_enable)在部分ZTE固件上实测无效：
    # 保护循环持续写0但充电电流纹丝不动(1500mA)；而完整的五层物理断充组合能停住。
    # 差异在 input_suspend(挂起充电器输入)与ADSP状态节点。故对齐该
    # 物理节点集(不含dumpsys，避免污染系统电量语义)：
    #   停充(0): input_suspend=1 + charge_enable=0 + charging_enabled=0 + adsp=0
    #   恢复(1): input_suspend=0 + charge_enable=1 + charging_enabled=1 + adsp=1
    # 注：adsp与直供(adsp=2)互斥，本函数仅在直供未生效的停充兜底/恢复场景被调用
    if [ "$target_value" = "0" ]; then
        susp_val=1
        adsp_val=0
    else
        susp_val=0
        adsp_val=1
    fi

    # 第1层：挂起/恢复充电器输入（高通PMIC六路，存在才写）
    for susp_path in \
        /sys/class/power_supply/usb/input_suspend \
        /sys/class/power_supply/battery/input_suspend \
        /sys/class/power_supply/dc/input_suspend \
        /sys/class/power_supply/main/input_suspend \
        /sys/class/power_supply/charger/input_suspend \
        /sys/class/power_supply/charger_zte/input_suspend
    do
        [ -e "$susp_path" ] || continue
        susp_cur="$(cat "$susp_path" 2>/dev/null)"
        [ "$susp_cur" = "$susp_val" ] ||
            echo "$susp_val" > "$susp_path" 2>/dev/null ||
            log_msg "input_suspend write failed: $susp_path"
    done

    # 第2层：ZTE ADSP充电状态
    if [ -e "$ZTE_ADSP_STATE" ]; then
        adsp_cur="$(cat "$ZTE_ADSP_STATE" 2>/dev/null)"
        [ "$adsp_cur" = "$adsp_val" ] ||
            echo "$adsp_val" > "$ZTE_ADSP_STATE" 2>/dev/null ||
            log_msg "adsp write failed"
    fi

    # 第3层：标准节点
    if [ -e "$CHARGE_CTRL" ]; then
        current_value="$(cat "$CHARGE_CTRL" 2>/dev/null)"

        [ "$current_value" = "$target_value" ] ||
            echo "$target_value" > "$CHARGE_CTRL" 2>/dev/null ||
            log_msg "charging_enabled write failed"
    fi

    # 第4层：ZTE节点双写：部分固件上 charging_enabled 不存在，
    # 实际生效节点是 charger_zte/charge_enable，两处都写才能保证停充落地
    if [ -e "$CHARGE_CTRL_ZTE" ]; then
        zte_current="$(cat "$CHARGE_CTRL_ZTE" 2>/dev/null)"

        [ "$zte_current" = "$target_value" ] ||
            echo "$target_value" > "$CHARGE_CTRL_ZTE" 2>/dev/null ||
            log_msg "charge_enable write failed"
    fi

    # 第5层：【修复】停充时同时启用硬件级restrict断充
    # 原理：restrict_chg=1 + restrict_cur=0 是高通PMIC硬件级充电切断，
    #       不依赖软件节点，对ZTE U60 Pro等固件不响应charging_enabled的设备有效
    # 注意：adsp保持0不写成2，不进入直供模式，仅借用restrict硬件断充能力
    # 恢复充电(1)时不写restrict，由主循环write_charge_cur统一处理限流/不限流
    if [ "$target_value" = "0" ]; then
        write_optional "$RCHG" 1 restrict_chg
        write_optional "$RCUR" 0 restrict_cur
    fi
}

# ====================== 【5.70新增】充电会话统计 ======================
# 一次插电=一个会话；跨天(凌晨0点)自动日结重开；拔线即结算；瞬时插拔(<30s)不落历史
# 数据流：动态数据常驻内存 -> 每轮快照/tmp(内存盘,不磨闪存) -> 会话结束才落/data历史
# 【5.73新增】当月累计(充电头输出/直供输出mAh)：跨会话跨插拔累计，每月1日自动清零；
# 快照驻/tmp + 结算时落/data/monthly.state(低频)，设备重启不丢当月数据
# 历史sessions.log只保留最近10条：写入后立即截断 + 启动兜底清理（双重防膨胀）
# 直供输出mAh=直供生效期间充电头电流积分，与电池容量同量纲，直观展示直供挡掉的电池吞吐

SESSION_SNAP="/tmp/battery_session.state"
SESSION_KEEP=10
# 【5.73新增】当月累计持久化：会话结算时顺带落盘（低频，一月几十次），设备重启后恢复当月累计
MONTHLY_STATE="${plg.DIR}/monthly.state"

# 【5.78新增】能量口径(mWh整数累加)：mAh口径下快充期"充入>输出"是电压转换的
# 正常物理现象(8.92V→4.0V降压充电，功率守恒电流放大)，mAh口径不可比。
# 能量积分：输出Wh=∫usb_v×usb_i dt，充入Wh=∫bat_v×chg_i dt，严格满足
# 输出≥充入(电池不可能凭空获得能量)，任何时刻两数字可直接比较。
# 降尺度防32位溢出：mV×mA(≤20000×5000=1e8安全)再/1000=mW；FRAC累积mW·s，
# 3600mW·s=1mWh进位；单轮≤28.8W×60s=1.7e6 mW·s，全程32位安全
# 【5.79新增】直供能量：直供生效期间充电头输出的能量，与充入能量同为能量账本分项
SES_OUT_WH_FRAC=0
SES_OUT_MWH=0
SES_CHG_WH_FRAC=0
SES_CHG_MWH=0
SES_BYP_WH_FRAC=0
SES_BYP_MWH=0
ses_init() {
    SES_ACTIVE=0
    SES_START=0
    SES_START_DAY=0
    SES_START_CAP=0
    SES_CC_START=0
    SES_OUT_UAH=0
    SES_BYP_UAH=0
    SES_CHG_UAH=0
    SES_FRAC_OUT=0
    SES_FRAC_BYP=0
    SES_FRAC_CHG=0
    SES_CHG_SIGN=0
    # 【5.78新增】能量口径复位
    SES_OUT_WH_FRAC=0
    SES_OUT_MWH=0
    SES_CHG_WH_FRAC=0
    SES_CHG_MWH=0
    SES_BYP_WH_FRAC=0
    SES_BYP_MWH=0
    SES_PEAK_UA=0
    # 【5.97改造】放电方向积分(设备耗损口径)：耗损=输出-充入+放电，
    # 三项从插电0秒同窗积分严格对齐；5.96库仑计基准差值因30s窗口错位废除
    SES_DIS_UAH=0
    SES_FRAC_DIS=0
    SES_DIS_MWH=0
    SES_DIS_WH_FRAC=0
    SES_LAST_TS=0
    SES_LAST_SNAP=0
}

ses_now_epoch() {
    t="$(date '+%s' 2>/dev/null)"
    case "$t" in ''|*[!0-9]*) echo 0 ;; *) echo "$t" ;; esac
}

# 【5.72新增】当前自然日(本地时区YYYYMMDD)：跨天日结判定用，
# date +%Y%m%d 为busybox/toybox通用基础格式，不依赖 -d @epoch 高级语法
ses_now_day() {
    d="$(date '+%Y%m%d' 2>/dev/null)"
    case "$d" in ''|*[!0-9]*) echo 0 ;; *) echo "$d" ;; esac
}

# 【5.73新增】当前自然月(YYYYMM)：月度累计跨月清零判定用
ses_now_mon() {
    m="$(date '+%Y%m' 2>/dev/null)"
    case "$m" in ''|*[!0-9]*) echo 0 ;; *) echo "$m" ;; esac
}

# 【5.73新增】月度累计初始化：优先/tmp快照(monitor重启，值最新)，
# 兜底/data/monthly.state(设备重启)，都无则从0开始；跨月残值由tick检测清零
ses_mon_init() {
    SES_MON=0
    SES_MON_OUT_MAH=0
    SES_MON_BYP_MAH=0
    SES_MON_CHG_MAH=0
    SES_MON_DIS_MAH=0
    SES_MON_FRAC_OUT=0
    SES_MON_FRAC_BYP=0
    SES_MON_FRAC_CHG=0
    SES_MON_FRAC_DIS=0
    # 【5.82新增】月度能量累计变量(mWh整数+进位余数)
    SES_MON_OUT_MWH=0
    SES_MON_BYP_MWH=0
    SES_MON_CHG_MWH=0
    SES_MON_DIS_MWH=0
    SES_MON_OUT_WH_FRAC=0
    SES_MON_BYP_WH_FRAC=0
    SES_MON_CHG_WH_FRAC=0
    SES_MON_DIS_WH_FRAC=0
    # 【5.93新增】月度累计插电秒数(月度总能量平均功率的分母)
    SES_MON_SEC=0
    if [ -f "$SESSION_SNAP" ]; then
        m="$(grep '^mon=' "$SESSION_SNAP" 2>/dev/null | tail -n1 | cut -d= -f2)"
        mo="$(grep '^mon_out_mah=' "$SESSION_SNAP" 2>/dev/null | tail -n1 | cut -d= -f2)"
        mb="$(grep '^mon_byp_mah=' "$SESSION_SNAP" 2>/dev/null | tail -n1 | cut -d= -f2)"
        mc="$(grep '^mon_chg_mah=' "$SESSION_SNAP" 2>/dev/null | tail -n1 | cut -d= -f2)"
        # 【5.82新增】月度能量恢复(快照路径)
        mmwo="$(grep '^mon_out_mwh=' "$SESSION_SNAP" 2>/dev/null | tail -n1 | cut -d= -f2)"
        mmwb="$(grep '^mon_byp_mwh=' "$SESSION_SNAP" 2>/dev/null | tail -n1 | cut -d= -f2)"
        mmwc="$(grep '^mon_chg_mwh=' "$SESSION_SNAP" 2>/dev/null | tail -n1 | cut -d= -f2)"
        # 【5.93新增】月度累计插电秒数恢复(快照路径)
        msec="$(grep '^mon_sec=' "$SESSION_SNAP" 2>/dev/null | tail -n1 | cut -d= -f2)"
        case "$m" in [0-9]*) SES_MON="$m" ;; esac
        case "$mo" in [0-9]*) SES_MON_OUT_MAH="$mo" ;; esac
        case "$mb" in [0-9]*) SES_MON_BYP_MAH="$mb" ;; esac
        case "$mc" in [0-9]*) SES_MON_CHG_MAH="$mc" ;; esac
        case "$mmwo" in [0-9]*) SES_MON_OUT_MWH="$mmwo" ;; esac
        case "$mmwb" in [0-9]*) SES_MON_BYP_MWH="$mmwb" ;; esac
        case "$mmwc" in [0-9]*) SES_MON_CHG_MWH="$mmwc" ;; esac
        case "$msec" in [0-9]*) SES_MON_SEC="$msec" ;; esac
        # 【5.97新增】月度放电恢复(快照路径)
        mmd="$(grep '^mon_dis_mah=' "$SESSION_SNAP" 2>/dev/null | tail -n1 | cut -d= -f2)"
        mmwd="$(grep '^mon_dis_mwh=' "$SESSION_SNAP" 2>/dev/null | tail -n1 | cut -d= -f2)"
        case "$mmd" in [0-9]*) SES_MON_DIS_MAH="$mmd" ;; esac
        case "$mmwd" in [0-9]*) SES_MON_DIS_MWH="$mmwd" ;; esac
    fi
    if [ "$SES_MON" = "0" ] && [ -f "$MONTHLY_STATE" ]; then
        m="$(grep '^mon=' "$MONTHLY_STATE" 2>/dev/null | tail -n1 | cut -d= -f2)"
        mo="$(grep '^out_mah=' "$MONTHLY_STATE" 2>/dev/null | tail -n1 | cut -d= -f2)"
        mb="$(grep '^byp_mah=' "$MONTHLY_STATE" 2>/dev/null | tail -n1 | cut -d= -f2)"
        mc="$(grep '^chg_mah=' "$MONTHLY_STATE" 2>/dev/null | tail -n1 | cut -d= -f2)"
        # 【5.82新增】月度能量恢复(monthly.state路径，旧格式无此3键兜底0)
        mmwo="$(grep '^out_mwh=' "$MONTHLY_STATE" 2>/dev/null | tail -n1 | cut -d= -f2)"
        mmwb="$(grep '^byp_mwh=' "$MONTHLY_STATE" 2>/dev/null | tail -n1 | cut -d= -f2)"
        mmwc="$(grep '^chg_mwh=' "$MONTHLY_STATE" 2>/dev/null | tail -n1 | cut -d= -f2)"
        # 【5.93新增】月度累计插电秒数恢复(monthly.state路径，旧格式无sec键兜底0)
        msec="$(grep '^sec=' "$MONTHLY_STATE" 2>/dev/null | tail -n1 | cut -d= -f2)"
        case "$m" in [0-9]*) SES_MON="$m" ;; esac
        case "$mo" in [0-9]*) SES_MON_OUT_MAH="$mo" ;; esac
        case "$mb" in [0-9]*) SES_MON_BYP_MAH="$mb" ;; esac
        case "$mc" in [0-9]*) SES_MON_CHG_MAH="$mc" ;; esac
        case "$mmwo" in [0-9]*) SES_MON_OUT_MWH="$mmwo" ;; esac
        case "$mmwb" in [0-9]*) SES_MON_BYP_MWH="$mmwb" ;; esac
        case "$mmwc" in [0-9]*) SES_MON_CHG_MWH="$mmwc" ;; esac
        case "$msec" in [0-9]*) SES_MON_SEC="$msec" ;; esac
        # 【5.97新增】月度放电恢复(monthly.state路径，旧格式无键兜底0)
        mmd="$(grep '^dis_mah=' "$MONTHLY_STATE" 2>/dev/null | tail -n1 | cut -d= -f2)"
        mmwd="$(grep '^dis_mwh=' "$MONTHLY_STATE" 2>/dev/null | tail -n1 | cut -d= -f2)"
        case "$mmd" in [0-9]*) SES_MON_DIS_MAH="$mmd" ;; esac
        case "$mmwd" in [0-9]*) SES_MON_DIS_MWH="$mmwd" ;; esac
    fi
    [ "$SES_MON" = "0" ] && SES_MON="$(ses_now_mon)"
}

ses_read_num() {
    p="$1"
    v="$(cat "$p" 2>/dev/null)"
    case "$v" in ''|*[!0-9]*) v=0 ;; esac
    echo "$v"
}

# 【5.78新增】USB侧电压(µV)：多路径探测，与前端CHARGER.VOLTAGE清单一致；
# 全部缺失/非法时返回0，能量积分自动跳过(mAh口径不受影响)
ses_read_usb_volt() {
    for v_path in \
        /sys/class/power_supply/usb/voltage_now \
        /sys/class/power_supply/usb/input_voltage_now \
        /sys/class/power_supply/usbpd/voltage_now \
        /sys/class/power_supply/dc/voltage_now
    do
        [ -e "$v_path" ] || continue
        v_val="$(cat "$v_path" 2>/dev/null)"
        case "$v_val" in
            ''|*[!0-9]*) continue ;;
            0) echo 0; return 0 ;;
            *) echo "$v_val"; return 0 ;;
        esac
    done
    echo 0
}

ses_bypass_on() {
    # 【6.13修复】直供统计口径：充电路径被断(charging_enabled/charge_enable=0)
    # 期间，充电头有实际输出即是物理直供(输出必全进设备)。
    # 6.12兜底要求rchg=1+rcur=0，但清理重装/限流开启场景下停充态rcur=限流值
    # (如2000000)而非0，实测直供整段冻结漏进"其他损耗"。改用断充铁证：
    # adsp=0且charging_enabled=0(或ZTE charge_enable=0)时电池必不在充，
    # 此时usb输出全为设备消耗；正常充电(=1)不受影响，天然无需chg互斥。
    # 【6.12保留】adsp=2为完整直供铁证；无adsp节点的老平台退回restrict
    # 断充持有口径(rchg=1+rcur=0)。安全性：积分调用点均在usb_i>0分支内，
    # 直供桶是输出桶的子集重分类，账本恒满足 输出≥充入+直供。
    # 附带收益：停充+充电器带负载窗口禁止符号学习/纠错(该窗口status恒报
    # Charging而电池没在充，学习了必反)。
    [ "$(cat "$ZTE_ADSP_STATE" 2>/dev/null)" = "2" ] && return 0
    if [ ! -e "$ZTE_ADSP_STATE" ]; then
        # 无adsp节点老平台：无断充铁证可用，保持restrict持有口径
        [ "$(cat "$RCHG" 2>/dev/null)" = "1" ] &&
        [ "$(cat "$RCUR" 2>/dev/null)" = "0" ] &&
        {
            i_chk="$(cat "$USB_CUR_PATH" 2>/dev/null)"
            case "$i_chk" in ''|*[!0-9-]*) return 1 ;; esac
            case "$i_chk" in -*) i_chk=$((0 - i_chk)) ;; esac
            [ "$i_chk" -gt 0 ] 2>/dev/null
        }
        return
    fi
    # adsp≠2：断充三铁证任一成立，充电头输出即全为设备消耗=直供——
    # ①charging_enabled=0 / ②ZTE charge_enable=0：覆盖限流场景停充(rcur=限流值)
    # ③restrict持有(rchg=1+rcur=0)：覆盖插电后内核自恢复chg_en=1、仅restrict
    #   断充的半直供驻留(6.13实测踩中：拔插线后直供又冻结，三卡加和不闭合)。
    # 三者并集数学上完备：断充必经chg_en或restrict之一；正常充电(全部=1/
    # 限流值)三者皆不命中，天然不会把充电误算成直供。
    [ "$(cat "$CHARGE_CTRL" 2>/dev/null)" = "0" ] ||
    [ "$(cat "$CHARGE_CTRL_ZTE" 2>/dev/null)" = "0" ] ||
    { [ "$(cat "$RCHG" 2>/dev/null)" = "1" ] && [ "$(cat "$RCUR" 2>/dev/null)" = "0" ]; } || return 1
    i_chk="$(cat "$USB_CUR_PATH" 2>/dev/null)"
    case "$i_chk" in ''|*[!0-9-]*) return 1 ;; esac
    case "$i_chk" in -*) i_chk=$((0 - i_chk)) ;; esac
    [ "$i_chk" -gt 0 ] 2>/dev/null
}

# 【5.71修复】会话专用在线判定：只认硬证据——任一online节点=1（物理插入）
# 或USB实际电流>=50mA（直供/停充期间负载电流仍在，是真实供电铁证）。
# 不用get_input_online的vbus电压兜底：部分平台拔线后voltage_now滞留不清零，
# 导致拔线被误判"在线"→会话永不结算→历史永远为空（用户实测踩中）
ses_online() {
    for o_path in \
        /sys/class/power_supply/usb/online \
        /sys/class/power_supply/usbpd/online \
        /sys/class/power_supply/dc/online \
        /sys/class/power_supply/main/online \
        /sys/class/power_supply/charger_zte/online
    do
        [ -e "$o_path" ] || continue
        [ "$(cat "$o_path" 2>/dev/null)" = "1" ] && { echo 1; return 0; }
    done
    i_val="$(cat "$USB_CUR_PATH" 2>/dev/null)"
    case "$i_val" in ''|*[!0-9-]*) i_val=0 ;; esac
    case "$i_val" in -*) i_val=$((0 - i_val)) ;; esac
    [ "$i_val" -ge 50000 ] 2>/dev/null && { echo 1; return 0; }
    echo 0
}

ses_snapshot() {
    tmp_snap="$SESSION_SNAP.tmp.$$"
    {
        printf 'active=%s\\n' "$SES_ACTIVE"
        printf 'start=%s\\n' "$SES_START"
        printf 'start_day=%s\\n' "$SES_START_DAY"
        printf 'start_cap=%s\\n' "$SES_START_CAP"
        printf 'cc_start=%s\n' "$SES_CC_START"
        printf 'dis_uah=%s\n' "$SES_DIS_UAH"
        printf 'dis_mwh=%s\n' "$SES_DIS_MWH"
        printf 'out_uah=%s\\n' "$SES_OUT_UAH"
        printf 'byp_uah=%s\\n' "$SES_BYP_UAH"
        printf 'chg_uah=%s\\n' "$SES_CHG_UAH"
        printf 'chg_sign=%s\\n' "$SES_CHG_SIGN"
        printf 'out_mwh=%s\\n' "$SES_OUT_MWH"
        printf 'out_wh_frac=%s\\n' "$SES_OUT_WH_FRAC"
        printf 'chg_mwh=%s\\n' "$SES_CHG_MWH"
        printf 'chg_wh_frac=%s\\n' "$SES_CHG_WH_FRAC"
        printf 'byp_mwh=%s\\n' "$SES_BYP_MWH"
        printf 'byp_wh_frac=%s\\n' "$SES_BYP_WH_FRAC"
        printf 'peak_ua=%s\\n' "$SES_PEAK_UA"
        printf 'last_ts=%s\\n' "$SES_LAST_TS"
        printf 'last_snap=%s\\n' "$SES_LAST_SNAP"
        printf 'mon=%s\\n' "$SES_MON"
        printf 'mon_out_mah=%s\\n' "$SES_MON_OUT_MAH"
        printf 'mon_byp_mah=%s\\n' "$SES_MON_BYP_MAH"
        printf 'mon_chg_mah=%s\\n' "$SES_MON_CHG_MAH"
        # 【5.82新增】月度能量快照(mWh整数；FRAC不持久化，重启丢<1mWh精度可接受)
        printf 'mon_out_mwh=%s\\n' "$SES_MON_OUT_MWH"
        printf 'mon_byp_mwh=%s\\n' "$SES_MON_BYP_MWH"
        printf 'mon_chg_mwh=%s\\n' "$SES_MON_CHG_MWH"
        # 【5.97新增】月度放电累计快照
        printf 'mon_dis_mah=%s\\n' "$SES_MON_DIS_MAH"
        printf 'mon_dis_mwh=%s\\n' "$SES_MON_DIS_MWH"
        # 【5.93新增】月度累计插电秒数快照(月度总能量平均功率的分母)
        printf 'mon_sec=%s\n' "$SES_MON_SEC"
    } > "$tmp_snap" 2>/dev/null
    mv "$tmp_snap" "$SESSION_SNAP" 2>/dev/null
}

ses_restore() {
    [ -f "$SESSION_SNAP" ] || return 1
    r_active="$(grep '^active=' "$SESSION_SNAP" 2>/dev/null | tail -n1 | cut -d= -f2)"
    [ "$r_active" = "1" ] || return 1
    SES_START="$(grep '^start=' "$SESSION_SNAP" 2>/dev/null | tail -n1 | cut -d= -f2)"
    case "$SES_START" in ''|*[!0-9]*) return 1 ;; esac
    SES_START_DAY="$(grep '^start_day=' "$SESSION_SNAP" 2>/dev/null | tail -n1 | cut -d= -f2)"
    case "$SES_START_DAY" in ''|*[!0-9]*) SES_START_DAY=0 ;; esac
    SES_START_CAP="$(grep '^start_cap=' "$SESSION_SNAP" 2>/dev/null | tail -n1 | cut -d= -f2)"
    SES_CC_START="$(grep '^cc_start=' "$SESSION_SNAP" 2>/dev/null | tail -n1 | cut -d= -f2)"
    SES_OUT_UAH="$(grep '^out_uah=' "$SESSION_SNAP" 2>/dev/null | tail -n1 | cut -d= -f2)"
    SES_BYP_UAH="$(grep '^byp_uah=' "$SESSION_SNAP" 2>/dev/null | tail -n1 | cut -d= -f2)"
    SES_CHG_UAH="$(grep '^chg_uah=' "$SESSION_SNAP" 2>/dev/null | tail -n1 | cut -d= -f2)"
    SES_CHG_SIGN="$(grep '^chg_sign=' "$SESSION_SNAP" 2>/dev/null | tail -n1 | cut -d= -f2)"
    SES_OUT_MWH="$(grep '^out_mwh=' "$SESSION_SNAP" 2>/dev/null | tail -n1 | cut -d= -f2)"
    SES_OUT_WH_FRAC="$(grep '^out_wh_frac=' "$SESSION_SNAP" 2>/dev/null | tail -n1 | cut -d= -f2)"
    SES_CHG_MWH="$(grep '^chg_mwh=' "$SESSION_SNAP" 2>/dev/null | tail -n1 | cut -d= -f2)"
    SES_CHG_WH_FRAC="$(grep '^chg_wh_frac=' "$SESSION_SNAP" 2>/dev/null | tail -n1 | cut -d= -f2)"
    SES_BYP_MWH="$(grep '^byp_mwh=' "$SESSION_SNAP" 2>/dev/null | tail -n1 | cut -d= -f2)"
    SES_BYP_WH_FRAC="$(grep '^byp_wh_frac=' "$SESSION_SNAP" 2>/dev/null | tail -n1 | cut -d= -f2)"
    SES_PEAK_UA="$(grep '^peak_ua=' "$SESSION_SNAP" 2>/dev/null | tail -n1 | cut -d= -f2)"
    SES_LAST_TS="$(grep '^last_ts=' "$SESSION_SNAP" 2>/dev/null | tail -n1 | cut -d= -f2)"
    SES_LAST_SNAP="$(grep '^last_snap=' "$SESSION_SNAP" 2>/dev/null | tail -n1 | cut -d= -f2)"
    # 【5.97改造】放电积分恢复(原cc_base/cc_uah位)：兼容5.96快照(无dis_uah兜底0)
    SES_DIS_UAH="$(grep '^dis_uah=' "$SESSION_SNAP" 2>/dev/null | tail -n1 | cut -d= -f2)"
    case "$SES_DIS_UAH" in ''|*[!0-9]*) SES_DIS_UAH=0 ;; esac
    [ "$SES_DIS_UAH" -gt 0 ] 2>/dev/null && [ "$SES_DIS_UAH" -le 30000000 ] 2>/dev/null || SES_DIS_UAH=0
    SES_DIS_MWH="$(grep '^dis_mwh=' "$SESSION_SNAP" 2>/dev/null | tail -n1 | cut -d= -f2)"
    case "$SES_DIS_MWH" in ''|*[!0-9]*) SES_DIS_MWH=0 ;; esac
    [ "$SES_DIS_MWH" -gt 0 ] 2>/dev/null && [ "$SES_DIS_MWH" -le 300000 ] 2>/dev/null || SES_DIS_MWH=0
    SES_DIS_WH_FRAC=0
    SES_FRAC_DIS=0
    case "$SES_OUT_UAH" in ''|*[!0-9]*) SES_OUT_UAH=0 ;; esac
    case "$SES_BYP_UAH" in ''|*[!0-9]*) SES_BYP_UAH=0 ;; esac
    case "$SES_CHG_UAH" in ''|*[!0-9]*) SES_CHG_UAH=0 ;; esac
    case "$SES_CHG_SIGN" in
        1|-1) : ;;
        *) SES_CHG_SIGN=0 ;;
    esac
    case "$SES_PEAK_UA" in ''|*[!0-9]*) SES_PEAK_UA=0 ;; esac
    case "$SES_OUT_MWH" in ''|*[!0-9]*) SES_OUT_MWH=0 ;; esac
    case "$SES_OUT_WH_FRAC" in ''|*[!0-9]*) SES_OUT_WH_FRAC=0 ;; esac
    case "$SES_CHG_MWH" in ''|*[!0-9]*) SES_CHG_MWH=0 ;; esac
    case "$SES_CHG_WH_FRAC" in ''|*[!0-9]*) SES_CHG_WH_FRAC=0 ;; esac
    case "$SES_BYP_MWH" in ''|*[!0-9]*) SES_BYP_MWH=0 ;; esac
    case "$SES_BYP_WH_FRAC" in ''|*[!0-9]*) SES_BYP_WH_FRAC=0 ;; esac
    case "$SES_START_CAP" in ''|*[!0-9]*) SES_START_CAP=0 ;; esac
    case "$SES_CC_START" in ''|*[!0-9]*) SES_CC_START=0 ;; esac
    case "$SES_LAST_TS" in ''|*[!0-9]*) SES_LAST_TS=0 ;; esac
    case "$SES_LAST_SNAP" in ''|*[!0-9]*) SES_LAST_SNAP=0 ;; esac
    # 【5.71修复】死会话/断档校验：
    # 1)当前已离线：monitor停摆期间拔过线，按快照结算落历史后重置，
    #   避免重新插电时旧会话复活、数据不归零
    # 2)快照断档>180s：采样长时间中断，期间状态不可信，同样结算重开
    r_now="$(ses_now_epoch)"
    if [ "$(ses_online)" != "1" ] ||
       [ $((r_now - SES_LAST_TS)) -gt 180 ] 2>/dev/null; then
        log_msg "stale session settled (offline/gap) start=$SES_START out_uah=$SES_OUT_UAH"
        SES_ACTIVE=1
        ses_flush 0
        ses_init
        return 1
    fi
    SES_ACTIVE=1
    SES_FRAC_OUT=0
    SES_FRAC_BYP=0
    SES_FRAC_CHG=0
    log_msg "session restored from snapshot start=$SES_START out_uah=$SES_OUT_UAH"
    return 0
}

ses_begin() {
    ses_init
    SES_ACTIVE=1
    SES_START="$(ses_now_epoch)"
    SES_START_DAY="$(ses_now_day)"
    SES_START_CAP="$(ses_read_num "$CAP_PATH")"
    SES_CC_START="$(ses_read_num "$CC_PATH")"
    SES_LAST_TS="$SES_START"
    SES_LAST_SNAP="$SES_START"
    ses_snapshot
    log_msg "session begin cap=$SES_START_CAP"
}

ses_flush() {
    [ "$SES_ACTIVE" = "1" ] || return 0
    flush_flag="$1"
    now_e="$(ses_now_epoch)"
    [ "$now_e" -gt "$SES_START" ] 2>/dev/null || now_e=$((SES_START + 1))
    flush_dur=$((now_e - SES_START))
    # 【5.70修复】充入量改用电流积分值 SES_CHG_UAH：库仑计插电瞬间重估跳变会导致
    # "充入>输出"的物理倒挂；积分口径与输出/直供一致，三者永远保持
    # 输出 ≥ 充入 ≥ 0 的自洽关系
    flush_chg="$SES_CHG_UAH"
    # 【5.73新增】瞬时插拔过滤：<30s且充入<100mAh的空会话不落历史，
    # 防手滑插拔产生垃圾记录占用10条名额（静默关会话+快照同步置非活动）
    if [ "$flush_dur" -lt 30 ] && [ "$flush_chg" -lt 100000 ] 2>/dev/null; then
        log_msg "session transient skipped dur=$flush_dur sec chg_uah=$flush_chg uAh"
        SES_ACTIVE=0
        ses_snapshot
        return 0
    fi
    flush_cap="$(ses_read_num "$CAP_PATH")"
    out_mah=$((SES_OUT_UAH / 1000))
    byp_mah=$((SES_BYP_UAH / 1000))
    peak_ma=$((SES_PEAK_UA / 1000))
    # 【5.97改造】结算新增放电积分字段：f[13]=dis_uah、f[14]=dis_mwh；
    # 耗损=输出-充入+放电，三窗口同一时钟严格对齐（废除5.96库仑计差值口径）
    printf 'S|%s|%s|%s|%s|%s|%s|%s|%s|%s|%s|%s|%s|%s|%s\\n' "$flush_flag" "$SES_START" "$flush_dur" "$out_mah" "$byp_mah" "$flush_chg" "$SES_START_CAP" "$flush_cap" "$peak_ma" "$SES_OUT_MWH" "$SES_CHG_MWH" "$SES_BYP_MWH" "$SES_DIS_UAH" "$SES_DIS_MWH" >> "$SESSION_LOG" 2>/dev/null
    tail -n "$SESSION_KEEP" "$SESSION_LOG" > "$SESSION_LOG.tmp" 2>/dev/null &&
        mv "$SESSION_LOG.tmp" "$SESSION_LOG" 2>/dev/null
    # 【5.73新增】月度累计随结算落盘：设备重启后可从monthly.state恢复当月累计
    printf 'mon=%s\\nout_mah=%s\\nbyp_mah=%s\\nchg_mah=%s\\nout_mwh=%s\\nbyp_mwh=%s\\nchg_mwh=%s\\ndis_mah=%s\\ndis_mwh=%s\\nsec=%s\\n' "$SES_MON" "$SES_MON_OUT_MAH" "$SES_MON_BYP_MAH" "$SES_MON_CHG_MAH" "$SES_MON_OUT_MWH" "$SES_MON_BYP_MWH" "$SES_MON_CHG_MWH" "$SES_MON_DIS_MAH" "$SES_MON_DIS_MWH" "$SES_MON_SEC" > "$MONTHLY_STATE.tmp" 2>/dev/null &&
        mv "$MONTHLY_STATE.tmp" "$MONTHLY_STATE" 2>/dev/null
    log_msg "session flushed flag=$flush_flag out_mah=$out_mah byp_mah=$byp_mah chg_uah=$flush_chg"
    # 结算即关闭会话：防拔线期间每轮重复落盘；快照同步置非活动，
    # 防monitor重启后restore出一条已结算的死会话造成重复统计
    SES_ACTIVE=0
    ses_snapshot
}

ses_tick() {
    [ "$SES_ACTIVE" = "1" ] || return 0
    tick_now="$(ses_now_epoch)"
    [ "$SES_LAST_TS" -gt 0 ] 2>/dev/null || SES_LAST_TS="$tick_now"
    tick_el=$((tick_now - SES_LAST_TS))
    [ "$tick_el" -ge 1 ] 2>/dev/null || tick_el=2
    [ "$tick_el" -le 60 ] 2>/dev/null || tick_el=2
    SES_LAST_TS="$tick_now"
    # 【5.93新增】月度累计插电秒数：每轮tick累加在线秒数(=月度总能量平均功率的分母；
    # 会话tick被调用的前提是ses_online=1，故此处累加的就是纯插电时长)
    SES_MON_SEC=$((SES_MON_SEC + tick_el))

    usb_i="$(cat "$USB_CUR_PATH" 2>/dev/null)"
    case "$usb_i" in ''|*[!0-9-]*) usb_i=0 ;; esac
    case "$usb_i" in -*) usb_i=$((0 - usb_i)) ;; esac

    # 【5.77修复】充入电池积分符号自适应：5.70按"充电为负"硬编码，实测本机固件
    # 电池充电电流为正——快充期bat_i>0被当高负载放电丢弃，充入恒为0。
    # 改为会话内自适应学习：插电且sta=Charging且|电流|>150mA时锚定充电符号
    # (Charging状态+大电流是方向的铁证)，学到后随快照持久化跨会话/重启复用；
    # 放电方向电流(高负载直供退出扛负载)不计入；正向充电>3A视为异常丢弃防飞数据
    bat_i="$(cat "$CUR_PATH" 2>/dev/null)"
    case "$bat_i" in ''|*[!0-9-]*) bat_i=0 ;; esac
    chg_ua=0
    if [ "$SES_CHG_SIGN" = "0" ] && ! ses_bypass_on; then
        # 【6.00修复】直供时段禁止学习:USB在线时status恒报Charging,而直供高负载
        # 电池真实放电>150mA恰好凑齐旧学习条件,会把符号学反(充电记入放电桶),
        # 学反后快照持久化越跑越歪——实测4:31快充场dis虚增118mAh即此污染
        case "$bat_i" in
            [1-9]*)
                [ "$bat_i" -ge 150000 ] 2>/dev/null && [ "$sta" = "Charging" ] && { SES_CHG_SIGN=1; log_msg "chg sign learned: positive"; } ;;
            -*)
                [ "$bat_i" -le -150000 ] 2>/dev/null && [ "$sta" = "Charging" ] && { SES_CHG_SIGN=-1; log_msg "chg sign learned: negative"; } ;;
        esac
    fi
    # 【6.00新增】符号纠错:非直供+快充窗口(usb>500mA铁证充电),电流方向与已学符号
    # 矛盾时重置重学——覆盖两类污染:直供误学成-1后真充电为正/固件快充报负而sign=1
    if [ "$SES_CHG_SIGN" != "0" ] && ! ses_bypass_on && [ "$usb_i" -ge 500000 ] 2>/dev/null && [ "$sta" = "Charging" ]; then
        case "$SES_CHG_SIGN" in
            1) [ "$bat_i" -le -150000 ] 2>/dev/null && { SES_CHG_SIGN=0; log_msg "chg sign reset: contradiction (fastcharge negative)"; } ;;
            -1) [ "$bat_i" -ge 150000 ] 2>/dev/null && { SES_CHG_SIGN=0; log_msg "chg sign reset: contradiction (fastcharge positive)"; } ;;
        esac
    fi
    case "$SES_CHG_SIGN" in
        -1) case "$bat_i" in -*) chg_ua=$((0 - bat_i)) ;; esac ;;
        1) case "$bat_i" in [1-9]*) [ "$bat_i" -le 3000000 ] 2>/dev/null && chg_ua="$bat_i" ;; esac ;;
    esac

    # 【5.97新增】放电方向电流(与chg_ua符号互斥)：高负载直供退出扛负载、
    # 瞬时负载尖峰时电池垫付的电流，此前被丢弃导致耗损漏算；与充电同规格3A钳位防飞数据
    dis_ua=0
    case "$SES_CHG_SIGN" in
        1) case "$bat_i" in -*) [ "$bat_i" -ge -3000000 ] 2>/dev/null && dis_ua=$((0 - bat_i)) ;; esac ;;
        -1) case "$bat_i" in [1-9]*) [ "$bat_i" -le 3000000 ] 2>/dev/null && dis_ua="$bat_i" ;; esac ;;
    esac

    if [ "$usb_i" -gt 0 ] 2>/dev/null; then
        SES_FRAC_OUT=$((SES_FRAC_OUT + usb_i * tick_el))
        SES_OUT_UAH=$((SES_OUT_UAH + SES_FRAC_OUT / 3600))
        SES_FRAC_OUT=$((SES_FRAC_OUT % 3600))
        # 【5.73新增】当月累计(mAh级存储，32位安全；µA·s进位：3600000=1mAh)
        SES_MON_FRAC_OUT=$((SES_MON_FRAC_OUT + usb_i * tick_el))
        SES_MON_OUT_MAH=$((SES_MON_OUT_MAH + SES_MON_FRAC_OUT / 3600000))
        SES_MON_FRAC_OUT=$((SES_MON_FRAC_OUT % 3600000))
        [ "$usb_i" -gt "$SES_PEAK_UA" ] 2>/dev/null && SES_PEAK_UA="$usb_i"
        # 【6.12新增】电池确认在充时(chg_ua>0)输出优先归充电桶：防restrict
        # 失效边充边供的异常态下充入/直供双重记账；符号未学时chg_ua恒0不拦截
        if ses_bypass_on && [ "$chg_ua" -eq 0 ]; then
            SES_FRAC_BYP=$((SES_FRAC_BYP + usb_i * tick_el))
            SES_BYP_UAH=$((SES_BYP_UAH + SES_FRAC_BYP / 3600))
            SES_FRAC_BYP=$((SES_FRAC_BYP % 3600))
            SES_MON_FRAC_BYP=$((SES_MON_FRAC_BYP + usb_i * tick_el))
            SES_MON_BYP_MAH=$((SES_MON_BYP_MAH + SES_MON_FRAC_BYP / 3600000))
            SES_MON_FRAC_BYP=$((SES_MON_FRAC_BYP % 3600000))
        fi
    fi

    if [ "$chg_ua" -gt 0 ] 2>/dev/null; then
        SES_FRAC_CHG=$((SES_FRAC_CHG + chg_ua * tick_el))
        SES_CHG_UAH=$((SES_CHG_UAH + SES_FRAC_CHG / 3600))
        SES_FRAC_CHG=$((SES_FRAC_CHG % 3600))
        # 【5.74新增】当月充入电池累计(mAh级存储，3600000进位)
        SES_MON_FRAC_CHG=$((SES_MON_FRAC_CHG + chg_ua * tick_el))
        SES_MON_CHG_MAH=$((SES_MON_CHG_MAH + SES_MON_FRAC_CHG / 3600000))
        SES_MON_FRAC_CHG=$((SES_MON_FRAC_CHG % 3600000))
    fi

    # 【5.97新增】放电积分：与充入/输出同时刻起算、同一窗口，三者严格对齐；
    # 耗损=输出-充入+放电 的"放电"项来源，消除5.96库仑计30s基准窗口错位
    if [ "$dis_ua" -gt 0 ] 2>/dev/null; then
        SES_FRAC_DIS=$((SES_FRAC_DIS + dis_ua * tick_el))
        SES_DIS_UAH=$((SES_DIS_UAH + SES_FRAC_DIS / 3600))
        SES_FRAC_DIS=$((SES_FRAC_DIS % 3600))
        # 当月放电累计(mAh级)
        SES_MON_FRAC_DIS=$((SES_MON_FRAC_DIS + dis_ua * tick_el))
        SES_MON_DIS_MAH=$((SES_MON_DIS_MAH + SES_MON_FRAC_DIS / 3600000))
        SES_MON_FRAC_DIS=$((SES_MON_FRAC_DIS % 3600000))
    fi

    # 【5.78新增】能量积分(与mAh口径并行独立累计，互不影响)：
    # 输出mWh=∫usb_v×usb_i dt，充入mWh=∫bat_v×chg_i dt
    # 单位换算：µV→mV、µA→mA各除1000(截断误差<0.03%)，mV×mA=µW再/1000=mW，
    # mW×s累积进FRAC，3600mW·s=1mWh；乘积峰值20000×5000=1e8、单轮FRAC增量
    # ≤3.4e6，全程32位安全
    usb_v="$(ses_read_usb_volt)"
    bat_v="$(cat "$VOLT_PATH" 2>/dev/null)"
    case "$bat_v" in ''|*[!0-9]*) bat_v=0 ;; esac
    if [ "$usb_i" -gt 0 ] 2>/dev/null && [ "$usb_v" -gt 0 ] 2>/dev/null; then
        SES_OUT_WH_FRAC=$((SES_OUT_WH_FRAC + (usb_v / 1000) * (usb_i / 1000) / 1000 * tick_el))
        SES_OUT_MWH=$((SES_OUT_MWH + SES_OUT_WH_FRAC / 3600))
        SES_OUT_WH_FRAC=$((SES_OUT_WH_FRAC % 3600))
        # 【5.82新增】月度输出能量累计(与月度mAh同构，mWh级存储)
        SES_MON_OUT_WH_FRAC=$((SES_MON_OUT_WH_FRAC + (usb_v / 1000) * (usb_i / 1000) / 1000 * tick_el))
        SES_MON_OUT_MWH=$((SES_MON_OUT_MWH + SES_MON_OUT_WH_FRAC / 3600))
        SES_MON_OUT_WH_FRAC=$((SES_MON_OUT_WH_FRAC % 3600))
        # 【5.79新增】直供能量：与mAh的byp积分同构，ses_bypass_on期间充电头输出能量
        # 【6.12新增】chg_ua互斥条件与mAh口径同步，防双重记账
        if ses_bypass_on && [ "$chg_ua" -eq 0 ]; then
            SES_BYP_WH_FRAC=$((SES_BYP_WH_FRAC + (usb_v / 1000) * (usb_i / 1000) / 1000 * tick_el))
            SES_BYP_MWH=$((SES_BYP_MWH + SES_BYP_WH_FRAC / 3600))
            SES_BYP_WH_FRAC=$((SES_BYP_WH_FRAC % 3600))
            # 【5.82新增】月度直供能量累计
            SES_MON_BYP_WH_FRAC=$((SES_MON_BYP_WH_FRAC + (usb_v / 1000) * (usb_i / 1000) / 1000 * tick_el))
            SES_MON_BYP_MWH=$((SES_MON_BYP_MWH + SES_MON_BYP_WH_FRAC / 3600))
            SES_MON_BYP_WH_FRAC=$((SES_MON_BYP_WH_FRAC % 3600))
        fi
    fi
    if [ "$chg_ua" -gt 0 ] 2>/dev/null && [ "$bat_v" -gt 0 ] 2>/dev/null; then
        SES_CHG_WH_FRAC=$((SES_CHG_WH_FRAC + (bat_v / 1000) * (chg_ua / 1000) / 1000 * tick_el))
        SES_CHG_MWH=$((SES_CHG_MWH + SES_CHG_WH_FRAC / 3600))
        SES_CHG_WH_FRAC=$((SES_CHG_WH_FRAC % 3600))
        # 【5.82新增】月度充入能量累计
        SES_MON_CHG_WH_FRAC=$((SES_MON_CHG_WH_FRAC + (bat_v / 1000) * (chg_ua / 1000) / 1000 * tick_el))
        SES_MON_CHG_MWH=$((SES_MON_CHG_MWH + SES_MON_CHG_WH_FRAC / 3600))
        SES_MON_CHG_WH_FRAC=$((SES_MON_CHG_WH_FRAC % 3600))
    fi
    # 【5.97新增】放电能量(mWh口径)：耗损能量公式=输出mWh-充入mWh+放电mWh
    if [ "$dis_ua" -gt 0 ] 2>/dev/null && [ "$bat_v" -gt 0 ] 2>/dev/null; then
        SES_DIS_WH_FRAC=$((SES_DIS_WH_FRAC + (bat_v / 1000) * (dis_ua / 1000) / 1000 * tick_el))
        SES_DIS_MWH=$((SES_DIS_MWH + SES_DIS_WH_FRAC / 3600))
        SES_DIS_WH_FRAC=$((SES_DIS_WH_FRAC % 3600))
        # 月度放电能量累计
        SES_MON_DIS_WH_FRAC=$((SES_MON_DIS_WH_FRAC + (bat_v / 1000) * (dis_ua / 1000) / 1000 * tick_el))
        SES_MON_DIS_MWH=$((SES_MON_DIS_MWH + SES_MON_DIS_WH_FRAC / 3600))
        SES_MON_DIS_WH_FRAC=$((SES_MON_DIS_WH_FRAC % 3600))
    fi

    # 【5.72改造】日结从"累计满24h"改为自然日切分：凌晨0点后第一轮即
    # 结算昨日会话(flag=1)并重开新会话，符合"按天统计"的直觉口径；
    # 旧格式快照无start_day时先补为当天(不误触发)，之后每轮正常参与判断
    if [ "$SES_START_DAY" = "0" ]; then
        SES_START_DAY="$(ses_now_day)"
    fi
    tick_day="$(ses_now_day)"
    if [ "$tick_day" != "0" ] && [ "$tick_day" != "$SES_START_DAY" ]; then
        ses_flush 1
        ses_begin
        return 0
    fi

    # 【5.73新增】月度累计跨月清零：每月1日0点后首检测轮归零重算
    # （顺序在跨天日结之后：先flush上月终值落盘monthly.state，再清零；
    #   跨天return 0跳过的轮次顺延到下一轮，最多延迟2秒）
    tick_mon="$(ses_now_mon)"
    if [ "$tick_mon" != "0" ] && [ "$tick_mon" != "$SES_MON" ]; then
        SES_MON="$tick_mon"
        SES_MON_OUT_MAH=0
        SES_MON_BYP_MAH=0
        SES_MON_CHG_MAH=0
        # 【5.82新增】月度能量累计同步清零
        SES_MON_OUT_MWH=0
        SES_MON_BYP_MWH=0
        SES_MON_CHG_MWH=0
        SES_MON_OUT_WH_FRAC=0
        SES_MON_BYP_WH_FRAC=0
        SES_MON_CHG_WH_FRAC=0
        # 【5.97新增】月度放电累计同步清零
        SES_MON_DIS_MAH=0
        SES_MON_FRAC_DIS=0
        SES_MON_DIS_MWH=0
        SES_MON_DIS_WH_FRAC=0
        # 【5.93新增】月度累计插电秒数同步清零
        SES_MON_SEC=0
        log_msg "monthly counters reset mon=$SES_MON"
    fi

    if [ $((tick_now - SES_LAST_SNAP)) -ge 1 ]; then
        SES_LAST_SNAP="$tick_now"
        ses_snapshot
    fi
}

# 启动初始化：恢复monitor重启前的进行中会话（设备重启时/tmp已清空则自动重开）
ses_init
# 【5.73新增】月度累计初始化：优先/tmp快照（monitor重启），兜底/data落盘值（设备重启）
ses_mon_init
ses_restore || true

# 【修复】启动时恢复restrict节点，防止上次异常退出导致的停充状态残留
# 场景：脚本崩溃/设备重启后，restrict_chg=1+restrict_cur=0可能仍然生效，导致无法充电
if [ -e "$RCHG" ] && [ -e "$RCUR" ]; then
    rchg_boot="$(cat "$RCHG" 2>/dev/null)"
    rcur_boot="$(cat "$RCUR" 2>/dev/null)"
    if [ "$rchg_boot" = "1" ] && [ "$rcur_boot" = "0" ]; then
        log_msg "boot: restrict residual detected, restoring"
        echo 0 > "$RCHG" 2>/dev/null
        echo 1000000 > "$RCUR" 2>/dev/null
    fi
fi

# 兜底清理：启动时把历史压回10条（防外部写入/异常膨胀）
if [ -f "$SESSION_LOG" ]; then
    ses_lines="$(wc -l < "$SESSION_LOG" 2>/dev/null)"
    case "$ses_lines" in ''|*[!0-9]*) ses_lines=0 ;; esac
    if [ "$ses_lines" -gt "$SESSION_KEEP" ]; then
        tail -n "$SESSION_KEEP" "$SESSION_LOG" > "$SESSION_LOG.tmp" 2>/dev/null &&
            mv "$SESSION_LOG.tmp" "$SESSION_LOG" 2>/dev/null
    fi
fi

while true; do
    cap=$(cat "$CAP_PATH" 2>/dev/null)
    sta=$(cat "$STA_PATH" 2>/dev/null)
    # 【5.70新增】会话状态机：插线开始 / 拔线结算 / 在线积分 / 跨天(凌晨)日结
    # 注：停充保护期间online仍为1(物理插入)，会话持续但电流为0不积分，符合"插着线=一个会话"语义
    # 【5.71修复】会话判定改用ses_online硬证据（online节点/USB电流），
    # get_input_online的vbus电压兜底在部分平台拔线后滞留误判在线
    ses_usb_now="$(ses_online)"
    if [ "$ses_usb_now" = "1" ]; then
        if [ "$SES_ACTIVE" = "1" ]; then
            ses_tick
        else
            ses_begin
        fi
    else
        if [ "$SES_ACTIVE" = "1" ]; then
            ses_flush 0
        fi
    fi
    LIMIT_CFG=$(cat "$CONF_PATH" 2>/dev/null)
    LIMIT_SW=$(json_get charge_limit)
    LIMIT_VAL=$(json_get charge_val)
    RECOVER_VAL=$(json_get charge_recover)
    BYPASS_SW=$(json_get bypass_power)
    AUTO_BYPASS_SW=$(json_get auto_bypass)
    # 【5.69新增】充电限流：charge_cur 为 mA（500~5000），null/缺失/非法 = 0（不限流）
    CHG_CUR_CFG=$(json_get charge_cur)
    CHG_CUR_UA=0
    case "$CHG_CUR_CFG" in
        [0-9]*)
            CHG_CUR_UA=$((CHG_CUR_CFG * 1000))
            [ "$CHG_CUR_UA" -lt 500000 ] 2>/dev/null && CHG_CUR_UA=500000
            [ "$CHG_CUR_UA" -gt 5000000 ] 2>/dev/null && CHG_CUR_UA=5000000
            ;;
    esac
    [ -z "$LIMIT_VAL" ] && LIMIT_VAL=${CONFIG.DEFAULT_CHARGE_LIMIT}
    case "$LIMIT_VAL" in
        ''|*[!0-9]*)
            LIMIT_VAL=${CONFIG.DEFAULT_CHARGE_LIMIT}
            ;;
    esac

    if [ "$LIMIT_VAL" -lt ${CONFIG.LIMIT_MIN} ] 2>/dev/null; then
        LIMIT_VAL=${CONFIG.LIMIT_MIN}
    fi

    if [ "$LIMIT_VAL" -gt ${CONFIG.LIMIT_MAX} ] 2>/dev/null; then
        LIMIT_VAL=${CONFIG.LIMIT_MAX}
    fi

    # 【5.56新增】恢复回差可调，默认5，范围1~20
    [ -z "$RECOVER_VAL" ] && RECOVER_VAL=${CONFIG.CHARGE_RECOVER_OFFSET}
    case "$RECOVER_VAL" in
        ''|*[!0-9]*)
            RECOVER_VAL=${CONFIG.CHARGE_RECOVER_OFFSET}
            ;;
    esac

    if [ "$RECOVER_VAL" -lt ${CONFIG.RECOVER_MIN} ] 2>/dev/null; then
        RECOVER_VAL=${CONFIG.RECOVER_MIN}
    fi

    if [ "$RECOVER_VAL" -gt ${CONFIG.RECOVER_MAX} ] 2>/dev/null; then
        RECOVER_VAL=${CONFIG.RECOVER_MAX}
    fi

    RESUME=$((LIMIT_VAL - RECOVER_VAL))
    [ "$RESUME" -lt 1 ] && RESUME=1

    # 【5.58新增·5.61修正】物理实充判定：插电且大电流即实充，不依赖status节点。
    # 5.58版本要求sta=Charging才置位，status失同步(报Not charging但物理狂充)时兜底失效。
    # 修正：sta=Charging时按abs判定(兼容符号报反的设备)；sta异常时按电流方向判定
    # （本机约定充电方向为负，放电为正），并要求输入电源在线，避免把大负载放电误判为充电
    guard_curr="$(cat "$CUR_PATH" 2>/dev/null)"
    guard_abs="$(abs_uA "$guard_curr")"
    phys_charging=0
    if [ "$guard_abs" -gt 500000 ] 2>/dev/null; then
        if [ "$sta" = "Charging" ]; then
            phys_charging=1
        else
            case "$guard_curr" in
                -*)
                    [ "$(get_input_online)" = "1" ] &&
                        phys_charging=1
                    ;;
            esac
        fi
    fi
    AUTO_LATCH="$(state_get latch)"
    LAST_LIMIT="$(state_get limit)"
    LOAD_EXIT="$(state_get load_exit)"
    HEAVY_COUNT="$(state_get heavy_count)"
    QUIET_COUNT="$(state_get quiet_count)"
    [ "$LOAD_EXIT" = "1" ] || LOAD_EXIT=0
    if [ -z "$AUTO_LATCH" ]; then
        if is_bypass_active || is_restrict_active; then AUTO_LATCH=1; else AUTO_LATCH=0; fi
    fi
    if [ -n "$LAST_LIMIT" ] && [ "$LAST_LIMIT" != "$LIMIT_VAL" ]; then
        AUTO_LATCH=0
        LOAD_EXIT=0
        HEAVY_COUNT=0
        QUIET_COUNT=0
    fi
    if ! usb_power_present; then
        disable_bypass
        write_charge 1
        write_latch 0
        sleep 2
        continue
    fi

    # 【5.62新增】电压下限熔断：优先级高于一切保护。
    # 通用安全兜底：若capacity节点异常/电量计失同步、或任何保护逻辑误判导致
    # 持续放电，电压是骗不了人的物理信号——低于3.55V(真见底)无条件恢复充电，
    # 防止"保护状态放电放到没电"的极端后果
    volt_raw="$(cat "$VOLT_PATH" 2>/dev/null)"
    case "$volt_raw" in
        ''|*[!0-9]*) volt_raw=0 ;;
    esac
    volt_low=0
    if [ "$volt_raw" -gt 1000000 ] 2>/dev/null; then
        # µV单位
        [ "$volt_raw" -lt 3550000 ] && volt_low=1
    elif [ "$volt_raw" -gt 3000 ] 2>/dev/null; then
        # mV单位
        [ "$volt_raw" -lt 3550 ] && volt_low=1
    fi
    if [ "$volt_low" = "1" ]; then
        disable_bypass
        write_charge 1
        write_latch 0
        log_msg "voltage low ($volt_raw), force charge, all guards bypassed"
        sleep 2
        continue
    fi

    if [ "$BYPASS_SW" = "true" ]; then
        # 【5.75修复】手动直供同样挂ADSP漂移自愈：restrict活着(rchg=1+rcur=0)但
        # adsp被停充兜底踩回0的半直供状态，此前自愈仅挂在自动直供分支，
        # 手动分支会永远卡在"restrict已写入，等待负载/电流稳定"的显示（用户实测）
        if restrict_adsp_drift && [ "$phys_charging" != "1" ]; then
            log_msg "manual bypass adsp drift, re-entering"
            force_enable_bypass
        fi
        enable_bypass
        # 【5.57修复】手动直供停充兜底：开启充电保护且电量在恢复点以上时，
        # 直供被负载踢出/验证失败则停充，防止失控充满；低于恢复点则正常充电回补
        # 【5.58修复】追加物理条件：节点失同步时（restrict显示生效但实为狂充）同样刹车
        if [ "$LIMIT_SW" = "true" ] &&
           [ "$cap" -ge "$RESUME" ] 2>/dev/null; then
            if { ! is_restrict_active && ! is_bypass_active; } ||
               [ "$phys_charging" = "1" ]; then
                write_charge 0
                log_msg "manual bypass inactive, stop-charge guard applied, cap=$cap phys=$phys_charging"
            fi
        fi
        sync_load_guard
        write_latch 1
    elif [ "$AUTO_BYPASS_SW" = "true" ] && [ "$LIMIT_SW" = "true" ]; then
        if [ "$cap" -ge "$LIMIT_VAL" ] 2>/dev/null; then
            # 【5.68修复】ADSP漂移也触发重进：restrict活着但adsp被write_charge
            # 踩掉时不再误判"直供仍在"（物理狂充时除外，让停充兜底先刹车）
            if [ "$LOAD_EXIT" != "1" ] && { [ "$AUTO_LATCH" != "1" ] || ! is_restrict_active || { restrict_adsp_drift && [ "$phys_charging" != "1" ]; }; }; then
                force_enable_bypass
            fi
            # 【5.56修复】停充保护兜底：直供未生效（被负载踢出/验证失败/锁死）时禁止继续充电
            # 【5.58修复】追加物理条件：节点失同步时（restrict显示生效但实为狂充）同样刹车
            if { ! is_restrict_active && ! is_bypass_active; } ||
               [ "$phys_charging" = "1" ]; then
                write_charge 0
                log_msg "auto bypass inactive, stop-charge guard applied, cap=$cap phys=$phys_charging"
            fi
            sync_load_guard
            write_latch 1
        elif [ "$cap" -le "$RESUME" ] 2>/dev/null; then
            disable_bypass
            # 【5.69改造】恢复充电时按限流配置落 restrict 节点
            write_charge 1
            write_charge_cur
            write_latch 0
        elif [ "$AUTO_LATCH" = "1" ]; then
            # 【5.68修复】滞回锁死等待期同样检测ADSP漂移，避免半直供永久驻留
            if [ "$LOAD_EXIT" != "1" ] && { ! is_restrict_active || { restrict_adsp_drift && [ "$phys_charging" != "1" ]; }; }; then
                force_enable_bypass
            fi
            # 【5.56修复】滞回区间同样兜底：锁死等待期间不允许失控充电
            # 【5.58修复】追加物理条件：节点失同步时同样刹车
            if { ! is_restrict_active && ! is_bypass_active; } ||
               [ "$phys_charging" = "1" ]; then
                write_charge 0
            fi
            sync_load_guard
            write_latch 1
        fi
    else
        write_latch 0
        if [ "$LIMIT_SW" = "true" ]; then
            # 【5.61加固】超上限时补物理兜底：sta非Charging但物理狂充（节点失同步）也停充。
            # 注意：滞回区间(RESUME~LIMIT)不介入，保持"掉到恢复点才回充"的滞回语义
            if [ "$cap" -ge "$LIMIT_VAL" ] 2>/dev/null &&
               { [ "$sta" = "Charging" ] || [ "$phys_charging" = "1" ]; }; then
                # 停充状态：保持restrict=1/0硬件断充，不调用disable_bypass避免抖动
                write_charge 0
            elif [ "$cap" -le "$RESUME" ] 2>/dev/null; then
                # 恢复充电：先解除restrict硬件断充，再恢复软件充电节点
                disable_bypass
                write_charge 1
                write_charge_cur
            fi
        else
            # 未开保护时：正常恢复充电，按限流配置落restrict节点
            disable_bypass
            write_charge 1
            write_charge_cur
        fi
    fi
    sleep 2
done
`, "755", "backend");
            if (!binScript.success) throw new Error("生成后台脚本失败");
            const watchdogScript = await writeRemoteFileBase64(plg.WATCHDOG_BIN, `
#!/bin/sh
WATCHDOG_VERSION="${CONFIG.PLUGIN.BACKEND_VERSION}"

BIN="/data/plugins/battery_monitor/battery_monitor"
PID="/data/plugins/battery_monitor/monitor.pid"
LOG="/data/plugins/battery_monitor/monitor.log"
WLOG="/data/plugins/battery_monitor/watchdog.log"

rotate_watchdog_log() {
    size="$(wc -c < "$WLOG" 2>/dev/null)"

    case "$size" in
        ''|*[!0-9]*) size=0 ;;
    esac

    if [ "$size" -gt 131072 ] 2>/dev/null; then
        tail -n 80 "$WLOG" > "$WLOG.tmp" 2>/dev/null &&
            mv "$WLOG.tmp" "$WLOG" 2>/dev/null
    fi
}

log_watchdog() {
    rotate_watchdog_log
    echo "$(date '+%F %T' 2>/dev/null) $*" >> "$WLOG" 2>/dev/null
}

pid_is_script() {
    check_pid="$1"
    expected_script="$2"

    [ -n "$check_pid" ] || return 1
    [ -r "/proc/$check_pid/cmdline" ] || return 1

    tr '\\000' '\\n' < "/proc/$check_pid/cmdline" 2>/dev/null |
        grep -Fxq "$expected_script"
}

find_script_pid() {
    expected_script="$1"

    for cmdline_file in /proc/[0-9]*/cmdline; do
        [ -r "$cmdline_file" ] || continue

        scan_pid="$(echo "$cmdline_file" | cut -d/ -f3)"

        if pid_is_script "$scan_pid" "$expected_script"; then
            echo "$scan_pid"
            return 0
        fi
    done

    return 1
}

is_monitor_running() {
    monitor_pid="$(cat "$PID" 2>/dev/null)"

    if pid_is_script "$monitor_pid" "$BIN"; then
        return 0
    fi

    rm -f "$PID" 2>/dev/null

    monitor_pid="$(find_script_pid "$BIN")"

    if pid_is_script "$monitor_pid" "$BIN"; then
        echo "$monitor_pid" > "$PID" 2>/dev/null
        return 0
    fi

    return 1
}

start_monitor() {
    [ -x "$BIN" ] || return 1

    rm -f "$PID" 2>/dev/null

    if command -v start-stop-daemon >/dev/null 2>&1; then
        start-stop-daemon \
            -S -b -m \
            -p "$PID" \
            -x /bin/sh \
            -- "$BIN" \
            >> "$LOG" 2>&1
    else
        nohup /bin/sh "$BIN" >> "$LOG" 2>&1 &
        echo $! > "$PID" 2>/dev/null
    fi
}

log_watchdog "watchdog started"

while true; do
    if ! is_monitor_running; then
        log_watchdog "monitor missing, restarting"

        start_monitor
        sleep 2

        if is_monitor_running; then
            log_watchdog "monitor restarted pid=$(cat "$PID" 2>/dev/null)"
        else
            log_watchdog "monitor restart failed"
        fi
    fi

    sleep 10
done
`, "755", "watchdog");

            if (!watchdogScript.success) throw new Error("生成后台守护脚本失败");

            const starterScript = await writeRemoteFileBase64(plg.WATCHDOG_START, `
#!/bin/sh
STARTER_VERSION="${CONFIG.PLUGIN.BACKEND_VERSION}"

BASE="/data/plugins/battery_monitor"
WATCHDOG="$BASE/battery_monitor_watchdog"
PIDFILE="$BASE/watchdog.pid"
LOGFILE="$BASE/watchdog.log"
LOCKDIR="$BASE/.watchdog_start.lock"

rotate_log() {
    size="$(wc -c < "$LOGFILE" 2>/dev/null)"

    case "$size" in
        ''|*[!0-9]*) size=0 ;;
    esac

    if [ "$size" -gt 131072 ] 2>/dev/null; then
        tail -n 80 "$LOGFILE" > "$LOGFILE.tmp" 2>/dev/null &&
            mv "$LOGFILE.tmp" "$LOGFILE" 2>/dev/null
    fi
}

log_msg() {
    rotate_log
    echo "$(date '+%F %T' 2>/dev/null) $*" >> "$LOGFILE" 2>/dev/null
}

pid_is_script() {
    check_pid="$1"
    expected_script="$2"

    [ -n "$check_pid" ] || return 1
    [ -r "/proc/$check_pid/cmdline" ] || return 1

    tr '\\000' '\\n' < "/proc/$check_pid/cmdline" 2>/dev/null |
        grep -Fxq "$expected_script"
}

find_script_pid() {
    expected_script="$1"

    for cmdline_file in /proc/[0-9]*/cmdline; do
        [ -r "$cmdline_file" ] || continue

        scan_pid="$(echo "$cmdline_file" | cut -d/ -f3)"

        if pid_is_script "$scan_pid" "$expected_script"; then
            echo "$scan_pid"
            return 0
        fi
    done

    return 1
}

mkdir -p "$BASE" 2>/dev/null

if [ ! -x "$WATCHDOG" ]; then
    log_msg "watchdog not found: $WATCHDOG"
    exit 1
fi

case "$1" in
    --delay)
        delay_value="$2"
        ;;
    --delay=*)
        delay_value="$(echo "$1" | sed 's/^--delay=//')"
        ;;
    *)
        delay_value=0
        ;;
esac

case "$delay_value" in
    ''|*[!0-9]*)
        delay_value=25
        ;;
esac

if [ "$delay_value" -gt 0 ] 2>/dev/null; then
    sleep "$delay_value"
fi

if ! mkdir "$LOCKDIR" 2>/dev/null; then
    lock_pid="$(cat "$LOCKDIR/pid" 2>/dev/null)"

    if pid_is_script "$lock_pid" "$BASE/start_watchdog.sh"; then
        log_msg "starter already running pid=$lock_pid"
        exit 0
    fi

    rm -rf "$LOCKDIR" 2>/dev/null

    if ! mkdir "$LOCKDIR" 2>/dev/null; then
        log_msg "unable to recover stale starter lock"
        exit 1
    fi
fi

echo "$$" > "$LOCKDIR/pid" 2>/dev/null

trap 'rm -rf "$LOCKDIR" 2>/dev/null' EXIT INT TERM

watchdog_pid="$(cat "$PIDFILE" 2>/dev/null)"

if pid_is_script "$watchdog_pid" "$WATCHDOG"; then
    log_msg "watchdog already running pid=$watchdog_pid"
    exit 0
fi

rm -f "$PIDFILE" 2>/dev/null

watchdog_pid="$(find_script_pid "$WATCHDOG")"

if pid_is_script "$watchdog_pid" "$WATCHDOG"; then
    echo "$watchdog_pid" > "$PIDFILE" 2>/dev/null
    log_msg "watchdog found pid=$watchdog_pid"
    exit 0
fi

if command -v start-stop-daemon >/dev/null 2>&1; then
    start-stop-daemon \
        -S -b -m \
        -p "$PIDFILE" \
        -x /bin/sh \
        -- "$WATCHDOG" \
        >> "$LOGFILE" 2>&1
else
    nohup /bin/sh "$WATCHDOG" >> "$LOGFILE" 2>&1 &
    echo $! > "$PIDFILE" 2>/dev/null
fi

sleep 1

watchdog_pid="$(cat "$PIDFILE" 2>/dev/null)"

if pid_is_script "$watchdog_pid" "$WATCHDOG"; then
    log_msg "watchdog started pid=$watchdog_pid"
    exit 0
fi

watchdog_pid="$(find_script_pid "$WATCHDOG")"

if pid_is_script "$watchdog_pid" "$WATCHDOG"; then
    echo "$watchdog_pid" > "$PIDFILE" 2>/dev/null
    log_msg "watchdog started pid=$watchdog_pid"
    exit 0
fi

log_msg "watchdog start failed"
exit 1
`, "755", "watchdog_starter");

            if (!starterScript.success) throw new Error("生成watchdog启动封装脚本失败");
            await syncPluginConfig();

            // 【5.4.6修复】安装启动项脚本拆分为两步，避免大脚本被 UFI shell 环境中止

            // 步骤1：安装 boot 脚本启动项
            const installBootShell = `
install_boot_entry() {
    boot="$1"
    dir="$(dirname "$boot")"
    [ -d "$dir" ] || mkdir -p "$dir" 2>/dev/null
    [ -d "$dir" ] || return 0
    tmp="/tmp/ufi_boot.$$"
    if [ -f "$boot" ]; then
        awk '/# battery_monitor start/ {skip=1; next} /# battery_monitor end/ {skip=0; next} skip {next} /\\/data\\/plugins\\/battery_monitor\\/start_watchdog.sh/ {next} {print}' "$boot" > "$tmp" 2>/dev/null
    else
        : > "$tmp"
    fi
    if ! head -n1 "$tmp" 2>/dev/null | grep -q '^#!'; then
        { printf '#!/bin/sh\\n'; cat "$tmp" 2>/dev/null; } > "$tmp.head"
        mv "$tmp.head" "$tmp" 2>/dev/null
    fi
    printf '\\n' >> "$tmp"
    cat >> "$tmp" <<'BOOT_ENTRY_EOF'
# battery_monitor start
if [ -x /data/plugins/battery_monitor/start_watchdog.sh ]; then
    /data/plugins/battery_monitor/start_watchdog.sh >/tmp/battery-monitor-boot.log 2>&1 &
fi
# battery_monitor end
BOOT_ENTRY_EOF
    cat "$tmp" > "$boot" 2>/dev/null
    rm -f "$tmp" "$tmp.head"
    chmod 755 "$boot" 2>/dev/null
}
install_boot_entry "${plg.BOOT_SCRIPT}"
install_boot_entry "/data/ufi-tools/sdcard/ufi_tools_boot.sh"
echo boot_done
            `;
            const bootRes = await runShellWithRoot(installBootShell, 12000);
            if (!bootRes.success) throw new Error(`安装启动项失败：${String(bootRes.content || "").trim()}`);

            // 步骤2：安装 rc.local 回退启动项
            const installRcLocalShell = `
if [ -f /etc/rc.local ]; then
    awk '/# U60 battery monitor fallback/ {skip=1; next} /# Codex battery monitor fallback/ {skip=1; next} skip && /# U60 battery monitor fallback end/ {skip=0; next} skip && /^exit 0[[:space:]]*$/ {skip=0; next} skip {next} /battery_monitor/ {next} /u60-direct-power/ {next} /battery-monitor-boot/ {next} /^exit 0[[:space:]]*$/ {next} {print}' /etc/rc.local > /tmp/rc.local.${plg.SERVICE_NAME} 2>/dev/null
    cat >> /tmp/rc.local.${plg.SERVICE_NAME} <<'RCLOCAL_EOF'

# U60 battery monitor fallback start: keep backend alive after reboot.
if [ -x /data/plugins/battery_monitor/start_watchdog.sh ]; then
    /data/plugins/battery_monitor/start_watchdog.sh --delay 25 >/tmp/battery-monitor-boot.log 2>&1 &
fi
# U60 battery monitor fallback end

exit 0
RCLOCAL_EOF
    cat /tmp/rc.local.${plg.SERVICE_NAME} > /etc/rc.local 2>/dev/null
    rm -f /tmp/rc.local.${plg.SERVICE_NAME}
    chmod 755 /etc/rc.local 2>/dev/null
fi
echo rclocal_done
            `;
            const rcRes = await runShellWithRoot(installRcLocalShell, 10000);
            if (!rcRes.success) throw new Error(`安装rc.local启动项失败：${String(rcRes.content || "").trim()}`);
            const installedCheck = await checkBackendInstalled();
            if (!installedCheck.ok) throw new Error(`后台文件校验失败：${installedCheck.detail || "unknown"}`);
            runtimeState.installed = true;
            createToast("插件安装成功", "green");
        } catch (e) {
            createToast(`安装失败: ${e.message}`, "red");
            throw e;
        }
    }
    async function uninstallPlugin() {
        createToast("卸载插件中...");
        const plg = CONFIG.PLUGIN;
        try {
            stopMonitor();
            chargeLimitSwitch = false;
            bypassPowerSwitch = false;
            autoBypassSwitch = false;
            StorageUtil.set(CONFIG.STORAGE_KEYS.CHARGE_LIMIT_SW, "0");
            StorageUtil.set(CONFIG.STORAGE_KEYS.BYPASS_POWER_SW, "0");
            StorageUtil.set(CONFIG.STORAGE_KEYS.AUTO_BYPASS_SW, "0");
            if (DomUtil.get("charge_limit_toggle")) DomUtil.get("charge_limit_toggle").checked = false;
            if (DomUtil.get("bypass_power_toggle")) DomUtil.get("bypass_power_toggle").checked = false;
            if (DomUtil.get("auto_bypass_toggle")) DomUtil.get("auto_bypass_toggle").checked = false;
            setBypassActiveState(false);
            // 【5.4.6修复】拆分为多个小脚本，避免大脚本被 UFI shell 环境中止

            // 步骤1：停止后台进程（精简版，不遍历 /proc）
            const killShell = `
kill "$(cat ${plg.WATCHDOG_PID} 2>/dev/null)" 2>/dev/null
kill "$(cat ${plg.PID} 2>/dev/null)" 2>/dev/null
sleep 1
kill -9 "$(cat ${plg.WATCHDOG_PID} 2>/dev/null)" 2>/dev/null
kill -9 "$(cat ${plg.PID} 2>/dev/null)" 2>/dev/null
pkill -f "${plg.WATCHDOG_BIN}" 2>/dev/null
pkill -f "${plg.BIN}" 2>/dev/null
rm -f ${plg.PID} ${plg.WATCHDOG_PID} 2>/dev/null
rm -rf ${plg.DIR}/.watchdog_start.lock 2>/dev/null
echo killed
            `;
            const killRes = await runShellWithRoot(killShell, 10000);
            if (!killRes.success) throw new Error(`停止后台进程失败：${String(killRes.content || "").trim()}`);

            // 步骤2：恢复充电默认参数
            const restoreShell = `
i=0
while [ "$i" -lt 3 ]; do
    echo 0 > ${CONFIG.SYS_PATHS.BYPASS_QCOM.ZTE_ADSP_STATE} 2>/dev/null || true
    echo 0 > ${CONFIG.SYS_PATHS.BYPASS_QCOM.RESTRICT_CHG} 2>/dev/null || true
    echo 1000000 > ${CONFIG.SYS_PATHS.BYPASS_QCOM.RESTRICT_CUR} 2>/dev/null || true
    echo 1 > ${CONFIG.SYS_PATHS.BATTERY_CTRL} 2>/dev/null || true
    i=$((i + 1))
    sleep 0.5
done
echo restored
            `;
            const restoreRes = await runShellWithRoot(restoreShell, 10000);
            if (!restoreRes.success) throw new Error(`恢复充电参数失败：${String(restoreRes.content || "").trim()}`);

            // 步骤3：清理启动项
            const cleanBootShell = `
clean_boot_file() {
    f="$1"
    [ -f "$f" ] || return 0
    tmp="/tmp/bm_boot_clean.$$"
    awk '/# battery_monitor start/ {skip=1; next} /# battery_monitor end/ {skip=0; next} skip {next} /battery_monitor/ {next} /U60 Direct Power Control/ {next} /u60-direct-power/ {next} {print}' "$f" > "$tmp" 2>/dev/null || return 0
    cat "$tmp" > "$f" 2>/dev/null
    rm -f "$tmp"
    chmod 755 "$f" 2>/dev/null
}
clean_boot_file ${plg.BOOT_SCRIPT}
clean_boot_file /data/ufi-tools/sdcard/ufi_tools_boot.sh

clean_rc_local() {
    f="$1"
    [ -f "$f" ] || return 0
    tmp="/tmp/rc_local_clean.$$"
    awk '/# U60 battery monitor fallback/ {skip=1; next} /# Codex battery monitor fallback/ {skip=1; next} skip && /# U60 battery monitor fallback end/ {skip=0; next} skip && /^exit 0[[:space:]]*$/ {skip=0; next} skip {next} /battery_monitor/ {next} /u60-direct-power/ {next} /battery-monitor-boot/ {next} /^exit 0[[:space:]]*$/ {next} {print}' "$f" > "$tmp" 2>/dev/null || true
    grep -q '^exit 0' "$tmp" 2>/dev/null || echo 'exit 0' >> "$tmp"
    cat "$tmp" > "$f" 2>/dev/null
    rm -f "$tmp"
    chmod 755 "$f" 2>/dev/null
}
clean_rc_local /etc/rc.local
echo cleaned
            `;
            const cleanBootRes = await runShellWithRoot(cleanBootShell, 10000);
            if (!cleanBootRes.success) throw new Error(`清理启动项失败：${String(cleanBootRes.content || "").trim()}`);

            // 步骤4：删除文件并检查残留
            const rmShell = `
rm -rf ${plg.DIR} /data/battery_monitor 2>/dev/null
rm -f /sdcard/battery_monitor.conf /tmp/battery-monitor-boot.log /tmp/battery_monitor_boot_clean /tmp/rc.local.${plg.SERVICE_NAME}.clean /tmp/${plg.SERVICE_NAME}_*.b64 /tmp/battery_session.state 2>/dev/null
leftovers=0
[ -e ${plg.DIR} ] && { echo "leftover_dir=${plg.DIR}"; leftovers=1; }
[ -e /data/battery_monitor ] && { echo "leftover_dir=/data/battery_monitor"; leftovers=1; }
[ -e /sdcard/battery_monitor.conf ] && { echo "leftover_file=/sdcard/battery_monitor.conf"; leftovers=1; }
for f in ${plg.BOOT_SCRIPT} /data/ufi-tools/sdcard/ufi_tools_boot.sh /etc/rc.local; do
    [ -f "$f" ] && grep -Eq 'battery_monitor|u60-direct-power|battery-monitor-boot' "$f" 2>/dev/null && { echo "leftover_ref=$f"; leftovers=1; }
done
exit "$leftovers"
            `;
            const cleanup = await runShellWithRoot(rmShell, 10000);
            if (!cleanup.success) throw new Error(`后台清理不完整：${String(cleanup.content || "").trim()}`);
            // U60 5.2.3 disable backend
            backendDisabled = true;

            StorageUtil.set(
                CONFIG.STORAGE_KEYS.BACKEND_DISABLED,
                "1"
            );

            runtimeState.installed = false;
            runtimeState.running = false;
            createToast("后台已完整清理，已关闭直供电并恢复默认充电", "green");

            const uninstallPanel =
                document.querySelector("#collapse_battery");

            if (
                uninstallPanel &&
                uninstallPanel.getAttribute("data-name") !== "close"
            ) {
                startMonitor();
            }
        } catch (e) {
            createToast(`卸载失败: ${e.message}`, "red");
        }
    }
    async function isBackendRunning() {
        if (backendDisabled) {
            return false;
        }

        const plg = CONFIG.PLUGIN;

        const res = await runShellWithRoot(`
mpid="$(cat ${plg.PID} 2>/dev/null)"
if [ -n "$mpid" ] && kill -0 "$mpid" 2>/dev/null; then
    echo running
    exit 0
fi
# pgrep 快速查找，不遍历 /proc
pgrep -f "${plg.BIN}" >/dev/null 2>&1 && echo running || echo stopped
        `, 5000);

        return (
            res.success &&
            String(res.content || "").includes("running")
        );
    }

    async function ensureBackendRunning(showSuccess = false) {
        if (backendDisabled) {
            runtimeState.installed = false;
            runtimeState.running = false;
            return false;
        }

        const plg = CONFIG.PLUGIN;
        try {
            const installed = await checkBackendInstalled();
            runtimeState.installed = installed.ok;
            if (!runtimeState.installed) {
                console.warn("后台文件不完整:", installed.detail);
                return false;
            }
            if (await isBackendRunning()) {
                runtimeState.running = true;
                return true;
            }
            await startService(showSuccess, true);
            return true;
        } catch (err) {
            runtimeState.running = false;
            console.warn("后台保活失败:", err);
            createToast("后台服务未运行，重启设备后将自动恢复", "red");
            return false;
        }
    }
    async function startService(
        showSuccess = false,
        suppressErrorToast = false
    ) {
        const plg = CONFIG.PLUGIN;

        if (backendDisabled) {
            throw new Error("后台已卸载");
        }

        try {
            if (!runtimeState.installed) {
                const installed =
                    await checkBackendInstalled();

                runtimeState.installed =
                    installed.ok;

                if (!runtimeState.installed) {
                    throw new Error(
                        `后台文件不完整：${installed.detail || "unknown"}`
                    );
                }
            }

            await syncPluginConfig();

            const launch = await runShellWithRoot(`
[ -x ${plg.WATCHDOG_START} ] || {
    echo "start_failed missing_starter"
    exit 1
}

# 快速检查 PID 文件是否有效
wpid="$(cat ${plg.WATCHDOG_PID} 2>/dev/null)"
mpid="$(cat ${plg.PID} 2>/dev/null)"
if [ -n "$wpid" ] && [ -n "$mpid" ] && kill -0 "$wpid" 2>/dev/null && kill -0 "$mpid" 2>/dev/null; then
    echo "start_ok already_running"
    exit 0
fi

rm -f ${plg.WATCHDOG_PID} ${plg.PID} 2>/dev/null
${plg.WATCHDOG_START} >> /tmp/battery-monitor-boot.log 2>&1 &

i=0
while [ "$i" -lt 8 ]; do
    wpid="$(cat ${plg.WATCHDOG_PID} 2>/dev/null)"
    mpid="$(cat ${plg.PID} 2>/dev/null)"
    if [ -n "$wpid" ] && [ -n "$mpid" ] && kill -0 "$wpid" 2>/dev/null && kill -0 "$mpid" 2>/dev/null; then
        echo "start_ok watchdog=$wpid monitor=$mpid"
        exit 0
    fi
    i=$((i + 1))
    sleep 1
done

echo "start_failed"
tail -5 ${plg.WATCHDOG_LOG} 2>/dev/null || true
exit 1
            `, 15000);

            if (!launch.success) {
                throw new Error(
                    `进程启动失败：${String(launch.content || "").trim()}`
                );
            }

            runtimeState.running = true;
            startMonitor();

            if (showSuccess) {
                createToast(
                    "后台服务已启动",
                    "green"
                );
            }
        } catch (error) {
            if (!suppressErrorToast) {
                createToast(
                    `启动失败: ${error.message}`,
                    "red"
                );
            }

            throw error;
        }
    }

    async function stopService() {
        const plg = CONFIG.PLUGIN;
        try {
            // 停止服务强制恢复充电参数
            await runShellWithRoot(disableBypassShell);
            await runShellWithRoot(`echo 1 > ${CONFIG.SYS_PATHS.BATTERY_CTRL} 2>/dev/null`);
            // 【5.3.1修复】补全杀进程逻辑，否则后台watchdog会2秒后重新拉起monitor并重入直供
            await runShellWithRoot(`
pid_is_script() {
    check_pid="$1"
    expected_script="$2"
    [ -n "$check_pid" ] || return 1
    [ -r "/proc/$check_pid/cmdline" ] || return 1
    tr '\\000' '\\n' < "/proc/$check_pid/cmdline" 2>/dev/null |
        grep -Fxq "$expected_script"
}
stop_pid_file() {
    pid_file="$1"
    expected_script="$2"
    signal_mode="$3"
    target_pid="$(cat "$pid_file" 2>/dev/null)"
    if ! pid_is_script "$target_pid" "$expected_script"; then
        rm -f "$pid_file" 2>/dev/null
        return 0
    fi
    if [ "$signal_mode" = "KILL" ]; then
        kill -9 "$target_pid" 2>/dev/null
    else
        kill "$target_pid" 2>/dev/null
    fi
}
stop_pid_file ${plg.WATCHDOG_PID} ${plg.WATCHDOG_BIN} TERM
stop_pid_file ${plg.PID} ${plg.BIN} TERM
sleep 1
stop_pid_file ${plg.WATCHDOG_PID} ${plg.WATCHDOG_BIN} KILL
stop_pid_file ${plg.PID} ${plg.BIN} KILL
for cmdline_file in /proc/[0-9]*/cmdline; do
    [ -r "$cmdline_file" ] || continue
    scan_pid="$(echo "$cmdline_file" | cut -d/ -f3)"
    if pid_is_script "$scan_pid" ${plg.WATCHDOG_BIN}; then
        kill -9 "$scan_pid" 2>/dev/null
    elif pid_is_script "$scan_pid" ${plg.BIN}; then
        kill -9 "$scan_pid" 2>/dev/null
    fi
done
rm -f ${plg.PID} ${plg.WATCHDOG_PID} 2>/dev/null
echo stopped
            `, 15000);
            runtimeState.running = false;
            stopMonitor();
            createToast("监控服务已停止，后台进程已终止，直供电已关闭", "green");
        } catch (e) {
            createToast(`停止失败: ${e.message}`, "red");
        }
    }
    collapseGen("#collapse_battery_btn", "#collapse_battery", "#collapse_battery", () => {
        // 【6.18修改】折叠态标题栏需要常显「模式 + 电量 + 进度线」，
        //             因此收起面板时不再 stopMonitor()，保持轮询让标题栏
        //             实时刷新。仅在"停止监控服务"等用户主动操作时才停。
        //             前端电池数据读取不依赖后台进程，折叠时降频到 3 秒一次省电。
        // 【6.18】切换折叠/展开后立即重启轮询：一是让新间隔马上生效，
        //             二是立刻刷新一次数据，不用等下一个周期。
        stopMonitor();
        startMonitor();
    });
    // 折叠按钮文字同步，并让整个胶囊区域（开关、右侧文字）都可切换。
    // 只接管 collapse_battery_btn，不改动其他控件。
    (function() {
        const panel = document.querySelector("#collapse_battery");
        const btnContainer = document.getElementById("collapse_battery_btn");
        if (!panel || !btnContainer) return;

        function syncCollapseLabel() {
            const isClosed = panel.getAttribute("data-name") === "close";
            btnContainer.setAttribute("data-state", isClosed ? "closed" : "open");
        }

        syncCollapseLabel();
        const observer = new MutationObserver(syncCollapseLabel);
        observer.observe(panel, { attributes: true, attributeFilter: ["data-name"] });

        // createSwitch 的真实点击入口是隐藏 checkbox；点击文字/胶囊空白处时转发到它。
        // 事件使用捕获阶段，避免宿主页面的父级点击处理抢先拦截。
        btnContainer.addEventListener("click", (e) => {
            const input = btnContainer.querySelector('input[type="checkbox"]');
            if (!input || e.target === input || input.contains(e.target)) {
                setTimeout(syncCollapseLabel, 0);
                return;
            }
            e.preventDefault();
            e.stopPropagation();
            input.click();
            setTimeout(syncCollapseLabel, 0);
        }, true);
    })();

    async function autoBoot() {
        if (backendDisabled) {
            runtimeState.installed = false;
            runtimeState.running = false;

            const tip =
                DomUtil.get("backend_version_tip");

            if (tip) {
                tip.textContent =
                    "后台状态: 已卸载";

                tip.style.color =
                    "#6272a4";
            }

            const panel =
                document.querySelector("#collapse_battery");

            if (
                panel &&
                panel.getAttribute("data-name") !== "close"
            ) {
                startMonitor();
            }

            await refreshBypassDisplayState()
                .catch(() => {});

            ThemeUtil.applyGlobalTheme();
            return;
        }

        // 【5.67提速】数据先行：电池数据读取不依赖后台检查，
        // 监控任务立即启动先出数，后台检查并行进行
        // 【6.18修复】折叠态标题栏要常显模式+电量，数据轮询必须无条件启动。
        //             旧逻辑仅在"面板已展开"时启动，默认折叠状态下标题栏
        //             会一直停在"读取中"，折叠态美化也就失去意义。
        //             startMonitor 自带 monitoring 去重，重复调用无副作用。
        startMonitor();

        let checkInstall =
            await checkBackendInstalled();

        // 【5.68提速】旧目录迁移判断改用超级探测带回的olddir/newdir标记，
        //             常态（旧目录早已不存在）不再发独立探测shell；
        //             仅"旧目录在且新目录缺"时才真正迁移（与原5.67逻辑等价）
        if (checkInstall.olddirExist && !checkInstall.newdirExist) {
            await migrateOldDirNow().catch(
                error => console.warn(
                    "旧目录迁移失败:",
                    error
                )
            );

            checkInstall =
                await checkBackendInstalled();
        }

        runtimeState.installed =
            checkInstall.ok;

        if (!runtimeState.installed) {
            createToast(
                "后台文件缺失或版本不完整，自动重装",
                "blue"
            );

            await installPlugin().catch(
                error => console.warn(
                    "自动安装后台失败:",
                    error
                )
            );

            checkInstall =
                await checkBackendInstalled();

            runtimeState.installed =
                checkInstall.ok;
        }

        if (runtimeState.installed) {
            // 【5.65兜底·5.67合并】CONT唤醒已并入 checkBackendInstalled 的同一次shell
            // 【5.67提速】配置直接消费探测带回的conf，不再单独发shell读取
            await applyBackendConfig(checkInstall.conf);

            // 【5.56新增】启动时无条件回写配置，确保 charge_recover 新字段下发到后台
            // 【5.67提速】回写转为后台任务，不阻塞启动链
            syncPluginConfig().catch(
                error => console.warn(
                    "启动同步充电配置失败:",
                    error
                )
            );

            if (
                bypassPowerSwitch &&
                autoBypassSwitch
            ) {
                // 历史配置同时开启时，手动直供优先。
                autoBypassSwitch = false;

                StorageUtil.set(
                    CONFIG.STORAGE_KEYS.AUTO_BYPASS_SW,
                    "0"
                );

                const autoToggle =
                    DomUtil.get("auto_bypass_toggle");

                if (autoToggle) {
                    autoToggle.checked = false;
                }

                await syncPluginConfig().catch(
                    error => console.warn(
                        "修复双直供配置失败:",
                        error
                    )
                );
            }
        }

        // 【5.67提速】复用本次探测结果渲染状态提示，不再重复发shell
        await refreshBackendVersionTip(checkInstall);

        // 【5.67提速】running直接采用探测结果，省去isBackendRunning重复探测
        runtimeState.running =
            runtimeState.installed &&
            !!checkInstall.running;

        if (
            runtimeState.installed &&
            !runtimeState.running
        ) {
            await startService().catch(
                error => console.warn(
                    "自动启动后台失败:",
                    error
                )
            );
        }

        const panel =
            document.querySelector("#collapse_battery");

        if (
            panel &&
            panel.getAttribute("data-name") !== "close"
        ) {
            startMonitor();
        }

        // 【5.67提速】直供显示状态刷新不阻塞启动
        refreshBypassDisplayState().catch(() => {});

        const bypassToggle =
            DomUtil.get("bypass_power_toggle");

        if (bypassToggle) {
            bypassToggle.checked =
                bypassPowerSwitch;
        }

        ThemeUtil.applyGlobalTheme();
    }

    window.addEventListener("beforeunload", async () => {
        stopMonitor();
        DomUtil.clearCache();
    });
    // 【5.67提速】1秒死等改为立即启动；startMonitor 自带 0/900/1800/2700ms 错峰
    setTimeout(autoBoot, 50);
    };
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", bootBatteryMonitor, { once: true });
    } else {
        bootBatteryMonitor();
    }
})();
</script>

<!-- [KANO_PLUGIN_END] 电池监控 -->
