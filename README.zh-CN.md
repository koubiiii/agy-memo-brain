<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/logo-light.svg" />
  <source media="(prefers-color-scheme: light)" srcset="assets/logo-dark.svg" />
  <img src="assets/logo.svg" alt="agy-palace logo" width="84" />
</picture>

# agy-palace

**面向 Google Antigravity 的仿人类大脑「海马体—新皮层」空间记忆宫殿插件（Windows 零依赖极速版）**

[![Version](https://img.shields.io/badge/version-2.0.0-6366F1?style=flat-square&labelColor=0F172A)](CHANGELOG.md)
[![Node.js >= 22.5](https://img.shields.io/badge/node-%3E%3D22.5%20(native%20sqlite)-22C55E?style=flat-square&logo=node.js&logoColor=white&labelColor=0F172A)](#快速安装-windows)
[![零第三方依赖](https://img.shields.io/badge/runtime%20deps-0-38BDF8?style=flat-square&labelColor=0F172A)](#核心架构突破)
[![支持平台](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-64748B?style=flat-square&labelColor=0F172A)](#快速安装-windows)
[![MIT License](https://img.shields.io/badge/license-MIT-22C55E?style=flat-square&labelColor=0F172A)](LICENSE)

[English](README.md) · **简体中文** · [快速安装](#快速安装-windows) · [压测数据](#实测性能与省流指标) · [可视化面板](#交互式侧栏面板-mcp-app) · [MCP 工具与 CLI](#mcp-工具与-cli) · [更新日志](CHANGELOG.md)

</div>

<br />

**`agy-palace`** 是一款专为 **Google Antigravity**（Desktop 2.0、IDE 与 CLI `agy`）打造的**零外部依赖**神经符号（Neuro-Symbolic）长期记忆系统。它摒弃了传统 `MEMORY.md` 全量灌入上下文的高昂 Token 消耗与多轮 RAG 工具检索的 15 秒级延迟，参考人类大脑**海马体空间位置细胞（Method of Loci）**、**丘脑前意识门控（Thalamic Gating）**与**赫布突触扩散激活（Spreading Activation）**，基于 Node.js 原生 `node:sqlite` + 二进制 CSR `Uint32Array` 状态机实现**亚两百微秒级检索（`144–201 μs`）**、**零额外工具调用轮次**与 **90%+ 会话级 Token 节省**。

| 万级库检索中位延迟 (`p50`) | 单次召回平均 Token | 额外工具往返轮次 | 可执行硬事实无损覆盖率 |
| :---: | :---: | :---: | :---: |
| **`0.144 ms`** (`144 μs`)<br><sub>10,000 桩位 · 129 万 Tokens 库容</sub> | **`~116 tok`**<br><sub>较全量常驻注入节省 **98.3%+**</sub> | **`0` 轮**<br><sub>`PreInvocation` 丘脑门控前置闪回</sub> | **`100%`**<br><sub>树突棘切片 + L2 深层锚点自动回填</sub> |

<p align="center">
  <img src="assets/architecture-zh.svg" alt="agy-palace v2.0 海马体-新皮层架构流水线" width="100%" />
</p>

---

## 快速安装（Windows）

**环境要求：Node.js >= 22.5.0**（推荐 Node 22 LTS 或 Node 24+，直接使用内置 `node:sqlite`，**无需 `npm install`、无需编译任何 C++ 原生扩展**）。

### 方式一：下载解压双击安装（最适合 Windows 桌面用户）

1. 从本仓库下载源码 ZIP（或 Releases 中的 `agy-palace-v2.0.0-windows-x64.zip`）并解压到任意目录。
2. 双击运行根目录下的 **`install.bat`**（自动探测系统 `node.exe`、复制插件至 `%USERPROFILE%\.gemini\config\plugins\agy-palace`、编译二进制 CSR 自动机快照并完成 MCP + Hook 实时自检）。
3. 如需卸载，双击 **`uninstall.bat`** 即可（默认安全保留你的本地记忆库 `palace.sqlite`，不误删个人数据）。

### 方式二：Windows PowerShell 一行命令安装

```powershell
irm https://raw.githubusercontent.com/koubiiii/agy-memo-brain/main/install.ps1 | iex
```

### 方式三：本地克隆安装

```powershell
git clone https://github.com/koubiiii/agy-memo-brain.git
cd agy-memo-brain
.\install.bat
```

> [!TIP]
> **启用验证：** 打开 Antigravity 侧边栏 **Customizations → Installed**，确认 **记忆宫殿 (`agy-palace`)** 处于开启状态。随后在右侧边栏点击 **`+`** 按钮选择 **「🏛️ 记忆宫殿」**，即可直接打开可视化空间漫游与突触星图！

---

## 核心架构突破

1. **四层空间拓扑 × 四级渐进分辨率（`Wing` 翼殿 → `Room` 厅室 → `Locus` 桩位 → `Engram` 印迹）**
   - **`L0` 空间路标（`~12 tok`）**：`#slug` 坐标与突触语义关系，用于周边关联提示。
   - **`L0.5` 基石公理（`~25 tok`）**：供 `SessionStart` 零截断注入的核心全局准则（总启动地图仅 `~159 tok`）。
   - **`L1-Facet` 树突棘微事实切片（`~60–115 tok`）**：编译期自动将 `L2` 原卷中所有路径、脚本名、注册表键、错误码、包名与端口 100% 回填进索引；检索时仅精准投递**直接命中提问的子句 + 强制绑定的 `❌/⚠️` 安全红线**。
   - **`L2` 完整原卷（`300–1,500+ tok`）**：100% 无损保存完整 Markdown 步骤、表格与回滚脚本，并支持 `section: "回滚"` **单章微创切片读取**。

2. **零拷贝二进制 CSR 自动机 + 双粒度中文 FTS5 + 拼写容错皮层**
   - 将 Aho-Corasick 字典树与失败指针打包为连续缓存友好的 `Uint32Array` / `Uint16Array` 压缩稀疏行（`palace.sqlite.ac.bin`），彻底攻克标准 SQLite `trigram` 漏检中文二字核心词（如 `C盘`、`软链`、`休眠`、`权限`）的盲区。
   - 内置**双语概念同义词环**（`C:\` ↔ `c盘`、`pagefile.sys` ↔ `虚拟内存`、`mklink` ↔ `软链接`、`icacls` ↔ `权限`）与**惰性 Damerau-Levenshtein 拼写纠错皮层**（手滑输入 `hiberfile`、`robocpoy` 亦可在 `<0.15 ms` 自动纠错召回）。

3. **2 跳因果链突触扩散激活与海马体会话轨迹提炼（CLS 双系统）**
   - 记忆桩位之间通过带权有向突触（`fixes`、`causes`、`depends_on`、`shares_env`、`part_of`、`related_to`）织网，支持 2 跳扩散预警与任意两节点最短因果链寻路（`trace`）。
   - 内置**海马体提炼器**，可从会话日志或排障笔记中自动提取高密技术经验并检测与既有桩位的状态冲突。

---

## 实测性能与省流指标

在本机 Windows + Node.js `v24` 上运行独立可复现基准套件（`npm test` 与 `npm run bench`）：

| 评估维度 | 传统全量常驻注入 (`MEMORY.md`) | 标准 SQLite FTS5 (`trigram`) | 多轮工具检索 (Tool RAG) | 🏛️ **`agy-palace` v2.0** |
| :--- | :---: | :---: | :---: | :---: |
| **综合 `Recall@1`（含二字中文/拼写错误/深层锚点）** | N/A（全塞） | 58% ~ 65% | ~85% | **100.0% (`MRR 1.000`)** |
| **无关闲聊 / 纯写代码 0-Token 拦截率** | 0%（每轮照扣全量） | 0% | 视模型判断 | **100.0%（消耗 `0` Token）** |
| **检索中位延迟 (`p50`)** | 0 ms | ~0.16 ms | **12,000 ~ 22,000 ms** | **`0.144 ~ 0.201 ms`** |
| **额外工具调用轮次** | 0 轮 | 1~2 轮 | 2~4 轮 | **0 轮（丘脑钩子前置闪回）** |
| **单轮平均注入 Token** | 6,900+ tok | ~600 tok | ~1,200 tok | **`~116 tok`（省流 96%~98%+）** |

---

## 交互式侧栏面板（MCP App）

在 Antigravity 右侧边栏点击 **`+` →「🏛️ 记忆宫殿」**（零外部 CDN 请求，严格遵循 `default-src 'none'` CSP 与宿主深浅色主题变量）：

- **🏛️ 空间漫游**：按翼殿/厅室过滤卡片，抽屉内检视 **🌿 树突棘微事实切片**、**🛡️ 安全红线** 与 **⚓ L2 深层回填锚点**，支持一键将记忆挂载为下一条对话胶囊。
- **🕸️ 突触星图 & 寻路**：HTML5 Canvas 力导向神经图，点击节点触发 1-Hop / 2-Hop 扩散脉冲，顶部支持任意两记忆间的最短因果链追踪。
- **⚡ 容错闪回实验室**：实时测试任意提问的微秒级耗时、拼写纠错结果、打分拆解与省流对比条。
- **🧠 海马体提炼箱 & ✍️ 在线筑宫**：粘贴排障记录自动提取候选记忆、提示冲突并一键转正入宫。

---

## MCP 工具与 CLI

### 5 个 MCP 工具（服务名：`agy-palace_palace`）

| 工具名 | 加载模式 | 功能说明 |
| :--- | :---: | :--- |
| `palace_recall` | Eager | 亚毫秒级混合检索；支持 `queries` 批量查询、`id` 直取 L2 原卷、`section` 单章切片与拼写纠错 |
| `palace_store` | Eager | 单条或 `entries` 批量筑入/更新记忆，自动编译树突棘切片、回填深层锚点并建立突触 |
| `palace_navigate` | Eager | 查看五大翼殿、厅室、桩位拓扑树与 Token 压缩统计 |
| `palace_evolve` | Lazy | 突触连接 (`link`)、因果链寻路 (`trace`)、置顶 (`pin`)、睡眠巩固 (`consolidate`)、会话提炼 (`distill_session`) 与 `~/.mnemon` 同步 |
| `palace_panel` | Lazy / UI | 打开「🏛️ 记忆宫殿」交互式侧栏或内联可视化面板 |

### Windows 命令行维护与自检

```powershell
# 运行完整 7 大项自动化回归测试
npm test

# 运行公开基准测试（加 --10k 可跑完整 10,000 桩位极限压测）
npm run bench

# 检查本机安装状态与数据库健康度
node "$env:USERPROFILE\.gemini\config\plugins\agy-palace\scripts\install.mjs" doctor

# 命令行直接检索或追踪两记忆间的因果链
node "$env:USERPROFILE\.gemini\config\plugins\agy-palace\src\palace-cli.mjs" recall "C盘 软链接"
node "$env:USERPROFILE\.gemini\config\plugins\agy-palace\src\palace-cli.mjs" trace windows-junction-migration-protocol pnpm-unexpected-store-cross-drive-fix
```

### 数据存储与隐私说明

- **纯本地存储，零网络外发**：所有记忆数据仅保存在本机 `%USERPROFILE%\.gemini\config\agy-palace-data\palace.sqlite`（WAL 模式）及同目录 `.ac.bin` 快照中，绝不上传任何第三方服务器。
- **`~/.mnemon` 无损兼容**：若本机存在 `~/.mnemon`，首次同步时将以**只读方式**无损导入既有记忆与活跃文档。

---

## 开源协议

基于 [MIT License](LICENSE) 开源。
