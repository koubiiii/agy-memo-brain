<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/logo-light.svg" />
  <source media="(prefers-color-scheme: light)" srcset="assets/logo-dark.svg" />
  <img src="assets/logo.svg" alt="agy-palace logo" width="84" />
</picture>

# agy-palace

**Brain-Inspired Hippocampus–Neocortex Spatial Memory Palace Plugin for Google Antigravity**

[![Version](https://img.shields.io/badge/version-2.0.0-6366F1?style=flat-square&labelColor=0F172A)](CHANGELOG.md)
[![Node.js >= 22.5](https://img.shields.io/badge/node-%3E%3D22.5%20(native%20sqlite)-22C55E?style=flat-square&logo=node.js&logoColor=white&labelColor=0F172A)](#quick-start-windows)
[![Zero Dependencies](https://img.shields.io/badge/runtime%20deps-0-38BDF8?style=flat-square&labelColor=0F172A)](#architecture-highlights)
[![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-64748B?style=flat-square&labelColor=0F172A)](#quick-start-windows)
[![MIT License](https://img.shields.io/badge/license-MIT-22C55E?style=flat-square&labelColor=0F172A)](LICENSE)

**English** · [简体中文](README.zh-CN.md) · [Quick Start](#quick-start-windows) · [Benchmarks](#benchmarks) · [Interactive UI](#interactive-side-pane-ui-mcp-app) · [MCP Tools & CLI](#mcp-tools--cli) · [Changelog](CHANGELOG.md)

</div>

<br />

**`agy-palace`** is a **zero-dependency**, brain-inspired Neuro-Symbolic Memory Palace plugin for **Google Antigravity** (Desktop 2.0, IDE, and `agy` CLI). Modeled after the human brain's **Hippocampal Place Cells (Method of Loci)**, **Thalamic Pre-Conscious Cue Gating**, and **Hebbian Synaptic Spreading Activation**, it replaces flat `MEMORY.md` context dumps and multi-turn RAG loops with **sub-200μs local hybrid keyword retrieval**, **zero extra LLM roundtrips**, and **90%+ token savings**—while preserving **100% of actionable hard facts** (paths, scripts, commands, registry keys, ports, and `❌` safety constraints).

| 10,000-Locus Recall Latency (`p50`) | Avg Injected Tokens / Recall | Extra Tool Roundtrips | Actionable Hard-Fact Retention |
| :---: | :---: | :---: | :---: |
| **`0.144 ms`** (`144 μs`)<br><sub>1.29M-token corpus · binary CSR `.ac.bin`</sub> | **`~116 tok`**<br><sub>**96%–98%+ savings** vs full memory dump</sub> | **`0`**<br><sub>`PreInvocation` thalamic auto-flashback</sub> | **`100%`**<br><sub>Dendritic facet slicing + deep L2 anchor backfill</sub> |

<p align="center">
  <img src="assets/architecture-zh.svg" alt="agy-palace v2.0 Hippocampus-Neocortex Pipeline" width="100%" />
</p>

---

## Quick Start (Windows)

**Requirement: Node.js >= 22.5.0** (Node 22 LTS or Node 24+ recommended; uses built-in `node:sqlite` + FTS5—**no `npm install` or native C++ build tools required**).

### Option 1: One-Click Windows Batch Installer (Recommended for Windows Desktop)

1. Download and extract this repository (or `agy-palace-v2.0.0-windows-x64.zip` from GitHub Releases).
2. Double-click **`install.bat`** (automatically locates `node.exe`, deploys to `%USERPROFILE%\.gemini\config\plugins\agy-palace`, compiles the binary CSR automaton snapshot, and verifies live MCP + Hook health).
3. To uninstall later, double-click **`uninstall.bat`** (safely preserves your local `palace.sqlite` memory database by default).

### Option 2: Windows PowerShell One-Liner

```powershell
irm https://raw.githubusercontent.com/koubiiii/agy-memo-brain/main/install.ps1 | iex
```

### Option 3: Git Clone

```powershell
git clone https://github.com/koubiiii/agy-memo-brain.git
cd agy-memo-brain
.\install.bat
```

---

## Architecture Highlights

1. **Spatial Hierarchy × 4-Tier Progressive Resolution (`Wing → Room → Locus → L0 / L0.5 / L1-Facet / L2`)**
   - **`L0` Signpost (`~12 tok`)**: Compact `#slug` pointer & synaptic relation tag.
   - **`L0.5` Micro-Axiom (`~25 tok`)**: Untruncated core axioms injected once at `SessionStart` (`~159 tok` total spatial atlas).
   - **`L1-Facet` Dendritic Spine Slice (`~60–115 tok`)**: Automatically backfills 100% of actionable L2 entities (paths, `.ps1/.mjs` scripts, registry keys, error codes, kebab-case packages) at compile time, and dynamically spotlights **only query-matched clauses + mandatory `❌/⚠️` safety guards**.
   - **`L2` Verbatim Chronicle**: Lossless original Markdown runbooks with H2/H3 `section` surgical slicing.
2. **Zero-Copy Binary CSR Automaton + Dual-Granularity CJK/Code FTS5 + Fuzzy Typo Cortex**
   - Compiles the Aho-Corasick trie into contiguous `Uint32Array` / `Uint16Array` buffers (`palace.sqlite.ac.bin`), solving SQLite `trigram`'s `<3`-character CJK blindspot and recovering spelling typos (`hiberfile` → `hiberfil.sys`, `robocpoy` → `robocopy`) in `<0.15 ms`.
3. **2-Hop Causal Spreading Activation & Hippocampal Episodic Distiller**
   - Propagates activation across typed edges (`fixes`, `causes`, `depends_on`, `shares_env`, `part_of`, `related_to`), traces shortest causal chains (`trace`), and extracts candidate memories from session logs with conflict detection.

---

## Benchmarks

Reproducible offline benchmark (`npm test` and `npm run bench` on Windows + Node 24):

| Metric | Full Memory Dump (`MEMORY.md`) | Standard SQLite FTS5 (`trigram`) | Multi-Turn Tool RAG | 🏛️ **`agy-palace` v2.0** |
| :--- | :---: | :---: | :---: | :---: |
| **Overall `Recall@1` (Exact + 2-char CJK + Typos + Deep Anchors)** | N/A | 58% – 65% | ~85% | **100.0% (`MRR 1.000`)** |
| **Unrelated Prompt 0-Token Noise Gate Accuracy** | 0% | 0% | Model-dependent | **100.0% (`0` tokens)** |
| **Median Recall Latency (`p50`)** | 0 ms | ~0.16 ms | **12,000 – 22,000 ms** | **`0.144 – 0.201 ms`** |
| **Extra Tool Roundtrips** | 0 | 1–2 | 2–4 | **`0` (Thalamic PreInvocation)** |
| **Avg Injected Tokens per Recall** | 6,900+ tok | ~600 tok | ~1,200 tok | **`~116 tok` (96%–98%+ saved)** |

---

## Interactive Side-Pane UI (MCP App)

Click **`+` → "🏛️ 记忆宫殿"** in Antigravity's right side pane to open the zero-CDN, CSP-isolated visual explorer:
- **Spatial Atlas**: Filter Wings/Rooms and inspect decomposed **Dendritic Facets**, **Safety Guards**, and **Deep-L2 Backfilled Anchors**.
- **2-Hop Synaptic Graph & Causal Path Tracer**: Interactive force-directed HTML5 Canvas graph + shortest causal chain finder.
- **Typo-Tolerant Sub-ms Recall Lab**: Live latency, score breakdown, typo correction telemetry, and token-savings bars.
- **Hippocampal Episodic Inbox**: Paste troubleshooting logs to auto-extract candidate memories and review conflicts.

---

## MCP Tools & CLI

- **MCP Tools (`agy-palace_palace`)**: `palace_recall` (Eager), `palace_store` (Eager), `palace_navigate` (Eager), `palace_evolve` (Lazy), `palace_panel` (MCP App UI).
- **CLI & Tests**:
  ```powershell
  npm test
  npm run bench
  node "$env:USERPROFILE\.gemini\config\plugins\agy-palace\scripts\install.mjs" doctor
  ```
- **100% Local Storage**: Stored locally at `%USERPROFILE%\.gemini\config\agy-palace-data\palace.sqlite` with zero external network calls.

---

## License

Released under the [MIT License](LICENSE).
