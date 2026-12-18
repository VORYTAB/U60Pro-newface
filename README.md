# U60Pro 新面孔

中兴 **U60 Pro（MU5250）**随身 WiFi 的第三方屏幕界面与后台增强套件。

在保留官方屏幕程序的前提下，通过脚本、静态页面与增量补丁给设备加上一整套新界面和工具：
信号/流量监控、Wi-Fi 中继、广告拦截、内网穿透面板、Mihomo 控制、定时与能耗管理等等。

- 版本：`v0.4.2`（见 [VERSION](VERSION)；变更记录见 [VERSION-NOTE.txt](VERSION-NOTE.txt)）
- 许可证：MIT（见 [LICENSE](LICENSE)）
- 目标设备：中兴 U60 Pro（`MU5250`，Android 侧无关，设备端为 OpenWrt 风格嵌入式 Linux）

## 安装

安装器是单文件 shell 脚本，需在设备上以 root 身份执行（通常通过 `adb push` 上传后 `adb shell sh install.sh`，或在后台面板「本地上传更新」里选包）。

```sh
sh install.sh                              # 安全安装 / 自动修复
sh install.sh --status                     # 只打印诊断，不改动任何东西
sh install.sh --diag                       # 导出完整诊断报告到 /sdcard/Download/
sh install.sh --restore                    # 强制回滚到上次可用版本
sh install.sh --auth=XXXX-XXXX-XXXX-XXXX   # 附带安装授权码
sh install.sh --with-binary                # 同时替换屏幕二进制（默认不换，慎用）
```

> 安装授权码：安装器内置了发行码池与云端核销闸门（`AUTHGATE=OK/FAIL/NEED/USED`）。
> 未绑定的设备需要一枚未用过的授权码；已经绑定成功的设备后续更新自动免码。
> 授权码不随本仓库分发，请向项目维护者获取。

安装完成后，屏幕界面由 `plugin/start.sh` 拉起，`plugin/guard.sh` 负责看护：进程异常退出会重启，连续失败 3 次则交还厂商界面，避免黑屏。

## 功能

### 屏幕端（`plugin/ui/` 与 `plugin/ui/subpages/`）

- 首页：实时上下行、RSRP/SINR、运营商与频段汇总
- 信号：频段细节、邻区、锁频、载波聚合、带宽扫描
- Wi-Fi：热点设置、已连接设备、Wi-Fi 中继、功率控制
- 流量与套餐：用量统计、日/月走势图
- 设备管理：SIM 槽位、IMEI、工作模式、电源、屏幕与锁屏小组件
- 系统：关于本机、应用与插件、日志、AT 指令
- 广告拦截、Mihomo 免流、中兴云控解除、查找设备等扩展子页

界面是纯静态 HTML + CSS，模板占位符由屏幕程序渲染，不依赖浏览器引擎。

### 设备端脚本（`plugin/`）

| 脚本 | 作用 |
| --- | --- |
| `adblock.sh` / `adblock-bridge.sh` / `ad-hourly.sh` / `rc.sh` | 四源广告拦截（dnsmasq 规则）、屏幕端桥接与点击代执行、逐小时归档 |
| `uplink.sh` | Wi-Fi 中继守护：连上既有 Wi-Fi 作为上行链路，断网自动回落蜂窝 |
| `cloudctl.sh` | 阻断中兴云端上报/下发通道 |
| `bandscan.sh` | 频段扫描（不锁频版本） |
| `guard.sh` / `start.sh` / `install-autostart.sh` | 启动、看护与自启动（`rc.local` 整段重建 + 语法自检） |
| `screen-update.sh` / `srcupdate.sh` | 屏幕端一键更新与单源规则下载转换 |
| `finddevice.sh` / `findreport.sh` | 查找设备与定位上报 |
| `nf-auth.sh` | 本地授权状态自检（RSA 验签） |

### 工具与后台插件（`plugin/tools/`）

- `u60pro-newface-panel.js`：后台面板主插件（KANO 插件格式）
- `plugins/`：广告拦截、电池、文件、Mihomo、在线安装、信号等后台插件
- `u60-repeater/`：Wi-Fi 中继承载完整实现
- `cpu-scheduler/`、`memclean.sh`、`net-optimize.sh`、`net-watchdog.sh`：CPU 调度、内存清理、网络优化与看门狗
- `hsr-mode.sh` / `hsr-qos.sh`：高铁模式
- `qc-imei`、`u60loc`、`simslot.sh`、`font-color.sh`、`ring-colors.sh` 等小工具

## 目录结构

```
.
├── LICENSE
├── SHA256SUMS          # 各文件 sha256（可用 sha256sum -c 校验）
├── VERSION
├── VERSION-NOTE.txt    # 版本变更说明
├── install.sh          # 设备侧安装 / 修复器
└── plugin/             # 下发到设备的插件与界面
    ├── ui/             # 屏幕端静态页面
    ├── ui-extra/       # 增量 CSS 与子页模板
    ├── tools/          # 工具、后台面板插件
    └── wallpapers/     # 壁纸
```

## 已知限制

- 需要 root 权限与设备端 `adb` 通道，不适用于非 U60 Pro 机型。
- 安装需要授权码（云端核销），无码无法完成安装。
- 部分功能依赖设备固件里存在的节点与命令（`ubus`、`qc-imei`、`datad` 等），
  换固件版本后可能失效。
- 仓库中含预编译二进制（`plugin/u60pro-devui`、`plugin/datad/zwrt-datad` 等），
  体积约占仓库三分之一。

## 许可

MIT License，见 [LICENSE](LICENSE)。

部分创意与实现参考了开源社区项目，见 `VERSION-NOTE.txt` 及脚本头部注释
（例如 Wi-Fi 中继移植自 `acloudpeng/U60Pro-OpenUI` 的 `wifi_uplink.rs`）。
