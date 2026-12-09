# 豆包额度与上下文看板 (Doubao Context Viewer v1.9.0)

GitHub 仓库：[https://github.com/z1251175960-cyber/doubao-context-viewer](https://github.com/z1251175960-cyber/doubao-context-viewer)

参考 **Magpie** 与 `antigravity-context-viewer` 设计的**零外部依赖**豆包增强工具，同时支持 **豆包桌面端免改包 CDP 伴侣模式（Doubao.exe）** 与 **浏览器扩展模式（网页版 `doubao.com`）**。

## 核心功能（v1.9.0）

- **官方服务端精确上下文校准与逐轮额度消耗（`m.ext` 深度对接）**：
  - 直接读取豆包官方下发的 `context_window_usage`（`system_prompt` / `messages` / `skills` / `tools` / `total_window_size`），200 格华夫图升级为 **5 分类精确构成（系统·技能 / 用户提问 / 助手回复 / 思考推理 / 工具·代码·附件）**，各分项总和与服务端精确 Token 100% 严格吻合，并基于服务端真实每轮增量重新校准「预计还可对话轮数」。
  - 完整解析豆包全 16 类原生消息块（补齐 `10025` 联网搜索结果、`10083` CUA 代码执行、`10052` 附件、`10063` 本地文件、`10082` 澄清提问与 `2074` 创作产物），并在消息列表与悬停 HUD 直观呈现官方逐轮模型与额度扣减标签（`免费` / `-xx 额度`）。
- **连续片段流式测速与工作模式工具执行心跳**：
  - 流式测速升级为仅对连续 Token 区间（帧间隔 `≤ 700ms`）采样，彻底消除工作模式工具执行停顿后的批量恢复帧引发的瞬时 `180 t/s` 虚假毛刺，同时准确区分折叠思考块与正文并在工具块到达时即时点亮 `执行中` 状态。
- **内存历史精确融合（`useMessageStore` + 全量 `DoubaoPC_*` IndexedDB 去重）**：
  - 优先在主世界内原地脱敏聚合内存会话仓库的真实时间戳、模型名、逐轮字数与首包延迟（TTFT），并通过不可逆 FNV-1a 匿名哈希与本地 IndexedDB 历史无缝去重融合，彻底告别单一 `420 tok/轮` 粗估。
- **工作模式底栏内嵌 `slim` 档位与 `400×600` 窄窗零溢出**：
  - `measureComposerToolbarSlot` 改为严格锚定输入框底栏高度带（免疫多行输入增高）并新增 `tier-slim` 紧凑档位，在工作模式 186px 窄间隙中同时保留实时状态灯、官方额度余量与上下文进度；小窗（`doubao-launcher`）全部 4 个主标签页及 3 个统计子视图（含实时明细表）均实现横向零溢出。
- **跨窗口认证同步（`doubao-chat` ↔ `doubao-launcher`）与可选深度思考导出**：
  - 本地守护服务 `/api/sync-state`（受随机 `X-DBCV-Token` 保护）自动双向同步脱敏账本与设置；支持导出 Markdown / 单文件 HTML / 排版 PDF（可选附带 `<details>` 深度思考与工具执行摘要），内置 GitHub 一键检查更新与热重载。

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
