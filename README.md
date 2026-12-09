# 豆包额度与上下文看板 (Doubao Context Viewer v2.0.0)

GitHub 仓库：[https://github.com/z1251175960-cyber/doubao-context-viewer](https://github.com/z1251175960-cyber/doubao-context-viewer)

参考 **Magpie** 与 `antigravity-context-viewer` 设计的**零外部依赖**豆包增强工具，同时支持 **豆包桌面端免改包 CDP 伴侣模式（Doubao.exe）** 与 **浏览器扩展模式（网页版 `doubao.com`）**。

## 核心功能（v2.0.0）

- **异步任务 / PPT 工作流稳态引擎与账本自愈（`HOOK_VERSION = 8`）**：
  - 针对豆包工作模式 / Office Slides 长任务中频繁重连的 `/chat/async/chunk_stream` 异步子流，新增 `isAsyncPoll` 与 `msgId` 跟踪及全局 `turnHash` 幂等更新，彻底消除单轮长任务被重复记账、`waitStartMs` 残留导致假 `118s` 首字延迟以及空闲小窗（`doubao-launcher`）被背景流误触卡在「计算中」的问题。
  - 自动过滤重新生成废弃分支（`regen_active === false` / `status === 2, 3`），确保上下文统计与 Markdown / HTML / PDF 导出仅保留当前有效对话分支；内置跨窗 `repairRev` 账本自愈机制，自动清洗历史重复轮次与异常延迟。
- **自动上下文压缩检测（`自动压缩 ×N`）与逐轮官方遥测详情抽屉**：
  - 在「本会话增长」Sparkline 上自动检测并标注豆包服务端触发的上下文自动压缩节点（如 `206.1K → 60.5K`），汇总释放 Token 规模。
  - 「消息构成明细」支持点击 `详情` 原地展开逐轮官方遥测抽屉，直观查看该轮的官方上下文拆解（系统 / 消息 / 工具）、实际调用模型、首包延迟、工具步数、官方额度扣减及可一键复制的深度思考预览。
  - 新增全局快捷键 **`Alt+D`** 随时呼出/收起看板，并在分屏（如 Office Slides 侧栏）及 `400×600` 窄窗下自适应切换紧凑悬浮胶囊。
- **官方服务端精确上下文校准与 5 分类 200 格华夫图**：
  - 直接读取豆包官方 `m.ext.context_window_usage`（`system_prompt` / `messages` / `skills` / `tools` / `total_window_size`）、`commerce_model_data_v1`、`commerce_usage_data_v1` 与 `tea_tags_time_cost`，完整解析全 16 类消息块，200 格华夫图精确呈现「系统·技能 / 用户提问 / 助手回复 / 思考推理 / 工具·代码·附件」。
- **流光 Bento 多维统计看板与内存历史精确融合**：
  - `◈ 总览趋势` / `◎ 模型与价值`（含官方实扣额度与 API 等价折算）/ `≡ 实时明细` 三视图架构，融合内存 `useMessageStore` 真实逐条遥测与全量 `DoubaoPC_*` IndexedDB 匿名去重历史；支持跨窗认证同步（`/api/sync-state`）、工作模式底栏 `tier-slim` 内嵌及 GitHub 一键热更新。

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
