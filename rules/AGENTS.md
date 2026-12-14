# 🏛️ 记忆宫殿 (`agy-palace`) 检索与筑宫规则

1. **先读丘脑闪回，避免盲目翻盘**：`SessionStart` 已注入宫殿空间拓扑（`Atlas`），每轮首调 `PreInvocation` 会按用户关键词在 `<10ms` 内自动闪回高置信度 **L1 核心印迹**（并按会话去重，0 工具轮次消耗）。若闪回的 L1 已包含所需路径/命令/禁忌，**直接作答或执行**，无需重复检索。
2. **渐进式按需深读（省 Token 铁律）**：
   - 跨主题主动检索时，单次调用 `mcp_agy-palace_palace_recall`（多主题用 `queries: [...]` 合并为 1 次调用，显式传简洁 `toolSummary`）。
   - 仅当需要完整脚本步骤、排障表格或回滚命令时，按 L1 末尾提示的 `slug` 调 `mcp_agy-palace_palace_recall({ id: "<slug>", depth: "L2", section: "<可选章节>" })` 精准读取原卷切片。
3. **高密筑宫与演进**：完成有复用价值的本机排障、目录迁移、工作流定稿或用户要求“记住”时，调 `mcp_agy-palace_palace_store` 归入对应 `wing/room`：`cues` 写 3~8 个精准触发词，`essence` (L1) 浓缩全部硬事实（路径/命令/参数/`❌`避坑，去寒暄废话），`chronicle` (L2) 存完整细节，并用 `links` / `supersedes` 维护突触图与版本替代；侧栏可视化面板可调 `palace_panel`。
