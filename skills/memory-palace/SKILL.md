---
name: memory-palace
description: 使用与维护「记忆宫殿 (agy-palace)」——基于空间位置层级（翼殿/厅室/桩位）、零拷贝二进制 CSR 自动机 + SQLite FTS5 双粒度关键词索引、突触扩散激活与四级树突棘渐进印迹的超低延迟省流记忆系统。在需要批量整理记忆、编织突触关联、追踪因果链、提炼会话轨迹、打开可视化记忆星图或在 Swarm 子代理中通过 CLI 检索记忆时激活。
---

# 🏛️ 记忆宫殿 (`agy-palace` v2.0) 操作指南

## 1. 空间四层结构与四级渐进分辨率

- **Wing（翼殿）**：顶层领域，默认设五大通用翼殿（支持自定义扩展）：
  - `system-ops`（🖥️ 系统与磁盘殿）
  - `code-architecture`（⚙️ 架构与工程殿）
  - `automation-ops`（⚡ 自动化与运维殿）
  - `domain-prefs`（🎨 领域与偏好殿）
  - `agy-engineering`（🏛️ Antigravity工程殿）
- **Room（厅室）**：翼殿内主题房间（如 `windows-storage`、`powershell-sandbox`、`toolchain-deps`）。
- **Locus（桩位）**：绑定一组高区分度**检索路标词（`cues` + 双语概念同义词环 `aliases` + 自动回填深层锚点）**的具体记忆锚点。
- **Engram（四级渐进印迹）**：
  - `L0`（路标，`~12 tokens`）：`#slug` 坐标与突触关系说明。
  - `L0.5`（基石公理，`~25 tokens`）：供 `SessionStart` 零截断注入的核心公理。
  - `L1-Facet`（树突棘聚焦微切片，`~60–115 tokens`）：按提问精准抽取命中子句 + 强制绑定 `❌/⚠️` 安全红线。
  - `L2`（完整原卷，`~300–1500+ tokens`）：完整 Markdown 步骤、实测表格与回滚脚本，支持按 `section` 标题单章切片读取。

## 2. MCP 工具最佳实践（v2.0）

- **树突棘聚焦检索（默认省 >50% Token）**：`palace_recall` 在 `depth: "auto"` 下默认启用 `focused: true`，并支持轻度拼写误差自动纠错（如 `hiberfile` → `hiberfil.sys`）。
- **合并多主题检索**：使用 `palace_recall({ queries: ["软链接迁移", "PowerShell BOM"], depth: "auto", toolSummary: "Recall junction and BOM rules" })` 单次往返完成批量检索。
- **单章切片读取 L2**：已知 `id`/`slug` 时，传 `palace_recall({ id: "<slug>", depth: "L2", section: "回滚", toolSummary: "Read rollback section" })`。
- **突触因果链寻路与海马体提炼**：使用 `palace_evolve` 支持：
  - `action: "trace"`（传 `id` 与 `targetId` 追踪两记忆间的多跳因果突触路径）
  - `action: "distill_session"`（传 `transcriptPath` 或 `rawText` 自动提炼技术候选并检测冲突）
  - `action: "link" | "pin" | "archive" | "consolidate" | "sync_mnemon" | "export_mnemon"`
- **可视化星图 v2.0**：调用 `palace_panel` 或在右侧栏 `+` 菜单点选 **🏛️ 记忆宫殿**。

## 3. Swarm 子代理与终端直接 CLI

Windows PowerShell / CMD 或 Swarm 子代理可直接调用零依赖 CLI（共享同一 SQLite WAL 库）：

```powershell
node "$env:USERPROFILE/.gemini/config/plugins/agy-palace/src/palace-cli.mjs" recall "C盘 软链接"
node "$env:USERPROFILE/.gemini/config/plugins/agy-palace/src/palace-cli.mjs" trace <from-slug> <to-slug>
node "$env:USERPROFILE/.gemini/config/plugins/agy-palace/src/palace-cli.mjs" distill --text "..."
node "$env:USERPROFILE/.gemini/config/plugins/agy-palace/src/palace-cli.mjs" doctor
```
