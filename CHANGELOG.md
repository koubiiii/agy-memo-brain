# Changelog

All notable changes to **`agy-palace`** are documented in this file.

## [2.0.0] - 2026-12-13

### Added
- **Hippocampus-Neocortex v2.0 Architecture**:
  - **Zero-Copy Binary CSR Automaton (`src/ac-automaton.mjs`)**: Compiles the Aho-Corasick trie and failure links into contiguous `Uint32Array` / `Uint16Array` buffers persisted to `palace.sqlite.ac.bin` (`~144–201 μs` warm `p50` recall even at 10,000 Loci / 1.29M tokens).
  - **Dendritic Facet Slicing & Automatic Deep-L2 Anchor Backfill (`src/compiler.mjs`)**: Decomposes L1 essences into query-spotlighted micro-facets while pinning `❌/⚠️` safety guards and automatically indexing 100% of paths, scripts, registry keys, error codes, and package names from L2 Chronicles.
  - **Fuzzy Typo & Shorthand Cortex (`src/fuzzy-cortex.mjs`)**: Lazy character-bigram Dice + bounded Damerau-Levenshtein recovery (`hiberfile` → `hiberfil.sys`, `robocpoy` → `robocopy`).
  - **2-Hop Causal Synaptic Spreading Activation & Path Tracer (`traceAssociativePath`)**.
  - **Hippocampal Episodic Transcript Distiller (`src/episodic-distiller.mjs`)**: Extracts candidate technical memories from session logs/notes with automatic conflict detection against existing Loci.
  - **Zero-Overhead CJS Hook Pre-Filter (`src/fast-hook-gate.cjs`)**: Instant short-circuit for mid-turn tool loops (`invocationNum > 0`).
  - **Interactive Side-Pane Visualizer (`src/ui/palace-panel.html`)**: Spatial Atlas, Force-Directed 2-Hop Synaptic Graph + Path Tracer, Typo Recall Profiler, and Hippocampal Inbox.
  - **Windows One-Click Distribution**: `install.bat`, `uninstall.bat`, `install.ps1`, and `scripts/install.mjs` with automatic Node.js discovery and live MCP/Hook smoke tests.
