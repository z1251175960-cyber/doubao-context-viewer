# 豆包额度与上下文看板 (Doubao Context Viewer v2.1.0)

GitHub 仓库：[https://github.com/z1251175960-cyber/doubao-context-viewer](https://github.com/z1251175960-cyber/doubao-context-viewer)

参考 **Magpie** 与 `antigravity-context-viewer` 设计的**零外部依赖**豆包增强工具，同时支持 **豆包桌面端免改包 CDP 伴侣模式（Doubao.exe）** 与 **浏览器扩展模式（网页版 `doubao.com`）**。

## 核心功能（v2.1.0）

- **悬浮胶囊智能水平避让与额度日均预算（`HOOK_VERSION = 9`）**：
  - 修复分屏（如 Office Slides 侧栏）或回到底部按钮（`[data-testid="to-bottom-button"]`）出现时，上方悬浮胶囊无条件大幅上跳遮挡对话正文的问题；改为优先在输入框上方水平左移/右移避让，仅在极窄窗时才向上回退。
  - 官方额度引擎新增**活动/限时额度池日均可用预算**（如 `日均可用 620/天`）与基于 `start_time ~ end_time` 的通用线性消耗节奏（`偏快 / 宽裕 / 节奏均衡`），同步呈现在看板「当前会话」额度卡与胶囊悬停 Quick-HUD。
  - `main-world-hook.js` (`HOOK_VERSION = 9`) 升级历史会话模型归类：当早期或标准轮次缺少 `commerce_model_data_v1` 时，自动回溯 `model_item_key`、目录映射及同会话模型上下文，显著减少「豆包默认模型」兜底归类。
- **按范围导出（全部 / 仅 AI / 仅代码块）与结构化 JSON 对话归档**：
  - 「导出对话」页签新增内容范围筛选（`全部消息` / `仅 AI 回复` / `仅代码块`）与实时预估条数 / 代码块数 / Token 统计，并支持一键下载零隐私泄露（不导出任何会话/消息/账号 ID）的结构化 `.json` 对话文件。
- **Windows 开机静默守护管理（免管理员权限）**：
  - 新增 `node cli.js autostart [status|on|off]` 命令与守护进程 `/api/autostart` 本地认证接口，并在看板「设置」页签提供一键开关（写入当前用户 `HKCU\...\Run` -> 隐藏启动脚本 `.autostart.vbs`，默认保持系统原状态不主动开启）。
- **异步工作流稳态引擎、自动压缩检测与逐轮官方遥测（v2.0.0 延续增强）**：
  - 彻底消除 `/chat/async/chunk_stream` 重复记账、假首字延迟与小窗误触，自动过滤重新生成废弃分支并内置跨窗 `repairRev` 账本自愈；支持 Sparkline 自动上下文压缩标注、逐轮官方遥测详情抽屉、200 格官方精确华夫图、流光 Bento 三视图统计、全局快捷键 **`Alt+D`** 与 GitHub 一键热更新。

---

## 使用方法

### 方式 A：豆包桌面客户端（`Doubao.exe`）

直接双击本目录下的：

- **[启动豆包看板.bat](启动豆包看板.bat)**

免修改豆包任何安装文件与账号配置，自动通过本地 CDP (`9229`) 启动后台静默守护进程并热挂载看板至豆包桌面端。

常用 CLI 命令：

```bash
node cli.js check          # 检测环境、CDP 与开机自启状态
node cli.js inject         # 单次热注入/刷新运行中的豆包窗口
node cli.js autostart status # 查看/开关 Windows 开机静默自启 (status|on|off)
node cli.js check-update   # 检查 GitHub 最新版本与提交状态
node cli.js update         # 一键拉取 GitHub 最新版并热更新豆包窗口
node cli.js stop           # 停止后台守护进程
```

### 方式 B：浏览器扩展模式（网页版 `doubao.com`）

1. 在浏览器地址栏打开 `chrome://extensions`（Edge 为 `edge://extensions`）。
2. 开启右上角 **「开发者模式」**。
3. 点击 **「加载已解压的扩展程序」**，选择本文件夹。
4. 打开或刷新 `https://www.doubao.com` 即可自动挂载看板；点击浏览器工具栏扩展图标可查看当前模型、额度摘要与检查更新。
