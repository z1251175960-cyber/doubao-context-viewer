# 豆包额度与上下文看板 (Doubao Context Viewer v1.8.0)

GitHub 仓库：[https://github.com/z1251175960-cyber/doubao-context-viewer](https://github.com/z1251175960-cyber/doubao-context-viewer)

参考 **Magpie** 与 `antigravity-context-viewer` 设计的**零外部依赖**豆包增强工具，同时支持 **豆包桌面端免改包 CDP 伴侣模式（Doubao.exe）** 与 **浏览器扩展模式（网页版 `doubao.com`）**。

## 核心功能（v1.8.0）

- **原生 `useMessageStore` 全量会话穿透（突破虚拟列表与折叠工具上下文）**：
  - 直接从豆包前端原生 `useMessageStore`（`localMessageMap` + `messageMap`，兼容 `content_blocks_v2` / `content_block` / `content`）读取**完整会话消息**，彻底突破虚拟滚动卸载屏外消息的限制，并精确拆解工作模式 / Agent 折叠的工具与文件上下文（`block_type: 10019` 等）及深度思考文本。
  - 所有工具长文本在主世界内原地 Token 化，不跨事件序列化大块原文，200 格上下文华夫图、剩余可聊轮次与对话导出同步反映真实完整上下文占用；点击屏外消息支持按比例平滑滚动定位。
- **跨窗口同步（`doubao-chat` ↔ `doubao-launcher`）与窄窗响应式适配**：
  - 本地认证守护服务新增 `/api/sync-state`（受随机 `X-DBCV-Token` 保护，仅存脱敏数值账本与偏好设置），自动在豆包主窗口与小窗（`400×600` Launcher）之间双向同步统计账本与界面偏好。
  - 针对 `< 640px` 窄窗重排看板顶栏与 4 列标签导航，彻底消除横向溢出。
- **多库 IndexedDB 扫描、工具停顿测速过滤与精确「今日」逐时对账**：
  - 扫描本机全部 `DoubaoPC_*` 只读 IndexedDB 数据库，不再遗漏多实例历史库。
  - 工作模式工具执行停顿（帧间隔 `> 700ms`）不再计入 `1500ms` 有效生成耗时，避免流式生成速率被严重稀释；同时清理历史遗留的 `150 t/s` 固定上限峰值。
  - 精确按活跃时段比例归位旧版未分桶的今日 Token 与轮次，确保「今日」顶栏总计与 24 小时逐时曲线总和 100% 严格一致。
- **可选「深度思考与工具执行摘要」对话导出**：
  - 导出面板新增「包含深度思考与工具执行摘要」开关（默认关闭，保持正文纯净）及全量会话穿透状态徽章，开启后在 Markdown / 单文件 HTML / PDF 中自动以 `<details>` 折叠块附上思考与工具步数摘要。
- **流光 Bento 多维统计看板（全周期自适应 + 双向联动热力图）**：
  - **三视图架构**：`◈ 总览趋势` / `◎ 模型与价值` / `≡ 实时明细`，搭配 4 张流光 Bento 指标卡、官方 API 等价参考价值折算、脉冲波形 / 模型堆叠柱图 / 24H 极坐标时段刻盘、14 周 5 套配色热力图与交互式 SVG 模型环形图；支持 CSV / JSON 导出。
- **官方套餐、额度池、模型窗口实时监控与 GitHub 一键更新**：
  - 只读脱敏读取订阅套餐、5 小时 / 近 7 天 / 活动赠送额度池、Magpie 线性节奏偏差（Pace）、重置卡余量、当前模型真实上下文上限（如 `300K`）与消耗倍率标签；支持底栏内嵌 / 框上方 / 右上角浮动胶囊、悬停快览 HUD 与 GitHub 一键热更新。

---

## 使用方法

### 方式 A：豆包桌面客户端（`Doubao.exe`）

直接双击本目录下的：

- **[启动豆包看板.bat](启动豆包看板.bat)**

免修改豆包任何安装文件与账号配置，自动通过本地 CDP (`9229`) 启动后台静默守护进程并热挂载看板至豆包桌面端。

常用 CLI 命令：

```bash
node cli.js check          # 检测环境与 CDP 状态
node cli.js inject         # 单次热注入/刷新运行中的豆包窗口
node cli.js check-update   # 检查 GitHub 最新版本与提交状态
node cli.js update         # 一键拉取 GitHub 最新版并热更新豆包窗口
node cli.js stop           # 停止后台守护进程
```

### 方式 B：浏览器扩展模式（网页版 `doubao.com`）

1. 在浏览器地址栏打开 `chrome://extensions`（Edge 为 `edge://extensions`）。
2. 开启右上角 **「开发者模式」**。
3. 点击 **「加载已解压的扩展程序」**，选择本文件夹。
4. 打开或刷新 `https://www.doubao.com` 即可自动挂载看板；点击浏览器工具栏扩展图标可查看当前模型、额度摘要与检查更新。
