# 豆包额度与上下文看板 (Doubao Context Viewer v2.2.0)

GitHub 仓库：[https://github.com/z1251175960-cyber/doubao-context-viewer](https://github.com/z1251175960-cyber/doubao-context-viewer)

参考 **Magpie** 与 `antigravity-context-viewer` 设计的**零外部依赖**豆包增强工具，同时支持 **豆包桌面端免改包 CDP 伴侣模式（Doubao.exe）** 与 **浏览器扩展模式（网页版 `doubao.com`）**。

## 核心功能（v2.2.0）

- **多步 Agent / 深度思考流式连续性与跨重连去重（`HOOK_VERSION = 10`）**：
  - 将 `/chat/async/chunk_stream` 的块长度快照表提升为全局有界 `globalSnapshotLens`，彻底消除每 ~3.5 秒异步轮询重连时重复回放已有文本导致的工具态重置与「计算中」滞留；同步在 `reply-end` / `end` 事件上加入停止按钮存活守卫，避免长任务多步执行期间提前拆分 7–23 token 的碎片轮次。
  - 修复同消息 `turnHash` 二次就地更新时遗漏 `tps` / `peakTps` / `ttft` / `quotaCost` 汇总的问题，并升级至 `repairRev: 4` 跨窗账本自愈（自动清洗历史 `180/150` 钳位脏峰、合并碎片子轮并恢复真实峰值速率）。
- **右上角胶囊智能避让标题栏按钮与拖拽位置持久化**：
  - 处于「右上角拖拽」模式时，自动检测豆包顶部原生按钮（「更多 / 分享链接 / 对话摘要 / 新建标签页」）与居中标题位置，默认精准停靠在其左侧空隙（窄标题栏自动切换紧凑层级），并持久化保存你的自定义拖拽位置（设置页支持一键「重置位置」）。
- **多窗口后台实时同步、更新缓存校准与会话摘要一键复制**：
  - 新增聚焦/可见性切换及 25 秒后台轻量同步，使主窗与 `400×600` 侧边小窗的设置（如挂载位置）与当日统计实时一致；修复版本升级后「设置」页残留旧版本号缓存的问题；在「当前会话」上下文标题栏新增一键「复制摘要」按钮。
- **v2.1.0 核心能力完整保留**：
  - 输入框上方胶囊水平智能避让回到底部按钮、活动/限时额度池日均可用预算与通用节奏、按范围导出（`全部消息 / 仅 AI 回复 / 仅代码块`）与结构化 `.json` 对话归档、`node cli.js autostart [status|on|off]` Windows 开机静默自启、200 格官方精确华夫图、流光 Bento 三视图统计、全局快捷键 **`Alt+D`** 与 GitHub 一键热更新。

---

## 使用方法

### 方式 A：豆包桌面客户端（`Doubao.exe`）

直接双击本目录下的：

- **[启动豆包看板.bat](启动豆包看板.bat)**

免修改豆包任何安装文件与账号配置，自动通过本地 CDP (`9229`) 启动后台静默守护进程并热挂载看板至豆包桌面端。

常用 CLI 命令：

```bash
node cli.js check            # 检测环境、CDP 与开机自启状态
node cli.js inject           # 单次热注入/刷新运行中的豆包窗口
node cli.js autostart status # 查看/开关 Windows 开机静默自启 (status|on|off)
node cli.js check-update     # 检查 GitHub 最新版本与提交状态
node cli.js update           # 一键拉取 GitHub 最新版并热更新豆包窗口
node cli.js stop             # 停止后台守护进程
```

### 方式 B：浏览器扩展模式（网页版 `doubao.com`）

1. 在浏览器地址栏打开 `chrome://extensions`（Edge 为 `edge://extensions`）。
2. 开启右上角 **「开发者模式」**。
3. 点击 **「加载已解压的扩展程序」**，选择本文件夹。
4. 打开或刷新 `https://www.doubao.com` 即可自动挂载看板；点击浏览器工具栏扩展图标可查看当前模型、额度摘要与检查更新。
