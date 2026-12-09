# 豆包额度与上下文看板 (Doubao Context Viewer v1.5.0)

GitHub 仓库：[https://github.com/z1251175960-cyber/doubao-context-viewer](https://github.com/z1251175960-cyber/doubao-context-viewer)

参考 **Magpie** 与 `antigravity-context-viewer` 设计的**零外部依赖**豆包增强工具，同时支持 **豆包桌面端免改包 CDP 伴侣模式（Doubao.exe）** 与 **浏览器扩展模式（网页版 `doubao.com`）**。

## 核心功能（v1.5.0）

- **内置 GitHub 检查更新与一键热更新**：
  - 看板顶栏与「设置」顶部内置 GitHub 同步更新卡片，自动对比 `z1251175960-cyber/doubao-context-viewer` 的最新 Release 与 `main` 分支提交。
  - 桌面端模式下通过本地环回守护服务（`127.0.0.1` + 随机令牌校验）支持**一键从 GitHub 拉取更新并热重载看板**，无需重启豆包客户端；命令行同样支持 `node cli.js check-update` / `node cli.js update`。
- **官方套餐、额度池与重置卡实时监控（只读脱敏）**：
  - 实时读取当前订阅套餐、5 小时 / 近 7 天 / 活动赠送额度各额度池的**剩余或已用比例**、具体积分余量、到期/重置倒计时、Magpie 线性节奏偏差（Pace）及重置卡余量；严格剥离账号 UID、`grant_id` 等敏感标识。
- **自动识别当前模型真实上下文窗口与消耗倍率**：
  - 自动从 `chatInputStore` 同步当前选中模型、推理强度、真实上下文上限（如 `300K` / `256K`）与消耗倍率标签（如 `限时优惠 0.01x`、`0.65x`）。
- **Magpie 同款 200 格上下文构成图与余量估算**：
  - 将当前对话拆分为「用户提问 / 助手回复 / 思考推理 / 代码·附件 / 空闲容量」5 类，以 25×8 共 200 格华夫图直观展示，附带会话增长曲线（Sparkline）与基于中位轮次增量的**预计还可对话轮数**。
- **底栏内嵌胶囊 + 零阻挡悬停快览 HUD**：
  - 支持底栏内嵌、框上方、右上角拖拽三种挂载位置；悬停胶囊 `0.26s` 弹出轻量状态卡（`pointer-events: none` 不拦截任何点击）。
- **完整工作模式异步流测速与 30 天用量账本**：
  - 支持普通对话 `/chat/completion` 与「本地电脑 / 工作任务」异步流 `/chat/async/chunk_stream`，区分正文与思考链测速。
  - 5 列统一 KPI 条、完整 7/30 天与 24 小时时段趋势图、5×7 活跃热力图、按模型汇总平均速率与占比，并支持一键导出 Markdown / 单文件 HTML / 排版打印 PDF。

---

## 使用方法

### 方式 A：豆包桌面客户端（`Doubao.exe`）

直接双击本目录下的：

- **[启动豆包看板.bat](启动豆包看板.bat)**

免修改豆包任何安装文件与账号配置，自动通过本地 CDP (`9229`) 启动后台静默守护进程并热挂载看板至豆包桌面端。

常用 CLI 命令：

```bash
node cli.js check          # 检测环境与 CDP 状态
node cli.js check-update   # 检查 GitHub 最新版本与提交状态
node cli.js update         # 一键拉取 GitHub 最新版并热更新豆包窗口
node cli.js stop           # 停止后台守护进程
```

### 方式 B：浏览器扩展模式（网页版 `doubao.com`）

1. 在浏览器地址栏打开 `chrome://extensions`（Edge 为 `edge://extensions`）。
2. 开启右上角 **「开发者模式」**。
3. 点击 **「加载已解压的扩展程序」**，选择本文件夹。
4. 打开或刷新 `https://www.doubao.com` 即可自动挂载看板；点击浏览器工具栏扩展图标可查看当前模型、额度摘要与检查更新。
