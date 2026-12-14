// v2.0 Zero-Dependency MCP Server + MCP App UI Host for agy-palace
// Adds: Dendritic Facet Focusing, Fuzzy Typo Recovery Telemetry, 2-Hop Causal Path Tracing,
// Hippocampal Episodic Distillation, and Opt-In Safe .mnemon Bidirectional Writeback.

import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';
import { MemoryPalaceDB, resolveDefaultDbPath } from './palace-db.mjs';
import { syncMnemonToPalace } from './mnemon-bridge.mjs';
import { distillEpisodicMemories, exportPalaceToMnemon } from './episodic-distiller.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UI_URI = 'ui://agy-palace/palace.html';
const UI_MIME = 'text/html;profile=mcp-app';
const UI_HTML_PATH = process.env.AGY_PALACE_UI_HTML || path.join(__dirname, 'ui', 'palace-panel.html');

const APP_ONLY_META = { ui: { visibility: ['app'] } };
const PANEL_META = {
  ui: { resourceUri: UI_URI },
  'com.google.antigravity/ui': {
    entrypoints: [
      { type: 'aux_pane', title: '🏛️ 记忆宫殿', hideFloatingComposer: false },
      { type: 'global', title: '🏛️ 记忆宫殿' }
    ]
  }
};

const TOOLS = [
  {
    name: 'palace_recall',
    description:
      '从记忆宫殿 v2.0 亚毫秒级检索记忆（二进制 CSR 自动机 + 拼写容错皮层 + 双粒度 FTS5 + 2跳因果突触扩散 + 树突棘微事实切片）。支持 queries 批量检索、id/slug 直取 L2 原卷或 section 单章切片。',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: '检索关键词或自然语言问题（支持中英同义词与轻度拼写误差容错）' },
        queries: {
          type: 'array',
          items: { type: 'string' },
          description: '批量并行检索多个主题关键词（单次调用合并返回）'
        },
        id: { type: 'string', description: '已知桩位 ID 或 slug，O(1) 直取' },
        wing: { type: 'string', description: '可选：限定翼殿 ID' },
        room: { type: 'string', description: '可选：限定厅室 slug 或 ID' },
        depth: {
          type: 'string',
          enum: ['auto', 'L0', 'L1', 'L2'],
          description: 'auto(默认树突棘聚焦L1-Facet+关联L0)、L0(路标)、L1(完整核心印迹)、L2(完整原卷)'
        },
        focused: { type: 'boolean', description: 'auto 模式下是否启用树突棘微事实聚焦（默认 true，省 >50% Token）' },
        section: { type: 'string', description: '可选：搭配 id 与 depth="L2" 仅提取匹配标题的 Markdown 章节' },
        tokenBudget: { type: 'integer', description: 'Token 预算上限（默认 360）' },
        limit: { type: 'integer', description: '返回最大桩位数（默认 5）' }
      }
    }
  },
  {
    name: 'palace_store',
    description:
      '向记忆宫殿筑入或更新 1..N 条记忆桩位（单条或 entries 批量）。自动编译 L0/L0.5公理/L1树突棘微切片/L2章节、自动回填深层可执行锚点并建立突触连接。',
    inputSchema: {
      type: 'object',
      properties: {
        wing: { type: 'string', description: '翼殿 ID（system-ops / code-architecture / automation-ops / domain-prefs / agy-engineering 或自定义翼殿）' },
        room: { type: 'string', description: '厅室 slug' },
        roomLabel: { type: 'string', description: '厅室中文名称' },
        slug: { type: 'string', description: '桩位唯一短标识（kebab-case）' },
        title: { type: 'string', description: '记忆标题' },
        axiom: { type: 'string', description: '可选：pinned 基石记忆的一句话完整公理（<=75字）' },
        cues: { type: 'array', items: { type: 'string' }, description: '核心触发关键词列表（2~10个）' },
        aliases: { type: 'array', items: { type: 'string' }, description: '可选：扩展同义触发词' },
        essence: { type: 'string', description: 'L1 高密度核心印迹（保留全部路径、命令、参数、❌禁忌；省略则自动编译）' },
        chronicle: { type: 'string', description: 'L2 完整原卷 Markdown' },
        importance: { type: 'string', enum: ['pinned', 'critical', 'normal', 'ephemeral'] },
        supersedes: { type: 'string', description: '可选：被替代的旧桩位 ID/slug' },
        links: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              target: { type: 'string' },
              relation: { type: 'string', enum: ['fixes', 'depends_on', 'causes', 'shares_env', 'part_of', 'related_to'] },
              weight: { type: 'number' },
              note: { type: 'string' }
            },
            required: ['target']
          }
        },
        entries: { type: 'array', items: { type: 'object' } }
      }
    }
  },
  {
    name: 'palace_navigate',
    description: '按空间拓扑漫游记忆宫殿：查看翼殿、厅室、桩位路标、待审海马体候选与二进制自动机/Token省流统计。',
    inputSchema: {
      type: 'object',
      properties: {
        view: { type: 'string', enum: ['overview', 'room', 'stats'] },
        wing: { type: 'string' },
        room: { type: 'string' }
      }
    }
  },
  {
    name: 'palace_evolve',
    description:
      '记忆宫殿演进与高级认知操作：突触连接(link/unlink)、两桩位因果链寻路(trace)、基石置顶(pin)、归档(archive)、睡眠巩固(consolidate)、海马体轨迹提炼(distill_session)、候选转正(promote_candidate)、同步/双向回写 .mnemon(sync_mnemon / export_mnemon)。',
    inputSchema: {
      type: 'object',
      properties: {
        action: {
          type: 'string',
          enum: [
            'link', 'unlink', 'trace', 'pin', 'set_importance', 'archive', 'delete',
            'consolidate', 'sync_mnemon', 'export_mnemon',
            'distill_session', 'promote_candidate', 'dismiss_candidate'
          ]
        },
        id: { type: 'string', description: '源桩位 ID/slug 或海马体候选 ID' },
        targetId: { type: 'string', description: '目标桩位 ID/slug（link/unlink/trace 时使用）' },
        relation: { type: 'string', enum: ['fixes', 'depends_on', 'causes', 'shares_env', 'part_of', 'related_to'] },
        weight: { type: 'number' },
        note: { type: 'string' },
        importance: { type: 'string', enum: ['pinned', 'critical', 'normal', 'ephemeral'] },
        transcriptPath: { type: 'string', description: 'distill_session: transcript.jsonl 路径' },
        rawText: { type: 'string', description: 'distill_session: 待提炼的会话文本笔记' },
        autoPromote: { type: 'boolean' },
        force: { type: 'boolean' }
      },
      required: ['action']
    }
  },
  {
    name: 'palace_panel',
    description: '打开「🏛️ 记忆宫殿 v2.0」交互式可视化面板（空间漫游、2跳因果突触星图、拼写容错毫秒闪回实验室、海马体提炼箱与编辑器）。',
    inputSchema: {
      type: 'object',
      properties: {
        focusId: { type: 'string' },
        initialQuery: { type: 'string' }
      }
    },
    _meta: PANEL_META
  },
  // App-only RPC tools (0 model prompt tokens!)
  { name: 'ui_snapshot', description: 'UI full palace snapshot', inputSchema: { type: 'object', properties: {} }, _meta: APP_ONLY_META },
  {
    name: 'ui_get_locus',
    description: 'UI fetch single locus with facets, L2 chronicle & synapses',
    inputSchema: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] },
    _meta: APP_ONLY_META
  },
  {
    name: 'ui_recall_profile',
    description: 'UI sub-ms recall profiler',
    inputSchema: {
      type: 'object',
      properties: { query: { type: 'string' }, depth: { type: 'string' }, focused: { type: 'boolean' }, tokenBudget: { type: 'integer' } },
      required: ['query']
    },
    _meta: APP_ONLY_META
  },
  {
    name: 'ui_trace_path',
    description: 'UI shortest causal synaptic path tracer',
    inputSchema: { type: 'object', properties: { fromId: { type: 'string' }, toId: { type: 'string' } }, required: ['fromId', 'toId'] },
    _meta: APP_ONLY_META
  },
  {
    name: 'ui_distill',
    description: 'UI hippocampal episodic distiller',
    inputSchema: { type: 'object', properties: { rawText: { type: 'string' }, autoPromote: { type: 'boolean' } }, required: ['rawText'] },
    _meta: APP_ONLY_META
  },
  {
    name: 'ui_save_locus',
    description: 'UI create or update locus',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string' }, wing: { type: 'string' }, room: { type: 'string' }, roomLabel: { type: 'string' },
        slug: { type: 'string' }, title: { type: 'string' }, cues: { type: 'array', items: { type: 'string' } },
        essence: { type: 'string' }, chronicle: { type: 'string' }, importance: { type: 'string' }
      },
      required: ['title']
    },
    _meta: APP_ONLY_META
  },
  {
    name: 'ui_evolve',
    description: 'UI evolve operation',
    inputSchema: {
      type: 'object',
      properties: { action: { type: 'string' }, id: { type: 'string' }, targetId: { type: 'string' }, relation: { type: 'string' }, importance: { type: 'string' } },
      required: ['action']
    },
    _meta: APP_ONLY_META
  }
];

let sharedDb = null;
function getDb() {
  if (!sharedDb) {
    sharedDb = new MemoryPalaceDB(resolveDefaultDbPath());
    try {
      if (sharedDb.getStats().activeLoci === 0) {
        syncMnemonToPalace(sharedDb);
      }
    } catch {}
  }
  return sharedDb;
}

function handleToolCall(name, args = {}) {
  const db = getDb();

  if (name === 'palace_recall') {
    const res = db.recall({
      query: args.query || '',
      queries: args.queries || null,
      id: args.id || '',
      wing: args.wing || '',
      room: args.room || '',
      depth: args.depth || 'auto',
      focused: args.focused !== false,
      section: args.section || '',
      tokenBudget: Number(args.tokenBudget) || 360,
      limit: Number(args.limit) || 5,
      minConfidence: 0.14
    });
    const fuzzyTags = res.hits.flatMap((h) => h.fuzzyCorrections || []);
    const fuzzyNote = fuzzyTags.length > 0 ? ` | 纠错:${fuzzyTags.slice(0, 2).join(',')}` : '';
    const header = `[🏛️宫殿检索 ${res.elapsedMs}ms | ${res.hits.length}项 | ${res.tokensUsed}t` +
      (res.tokensSavedVsL2 > 0 ? ` (省${res.tokensSavedVsL2}t)` : '') + `${fuzzyNote}]`;
    const body = res.hits.length > 0 ? `${header}\n${res.formatted}` : `${header}\n未命中高置信度桩位。`;
    return { text: body, structured: res };
  }

  if (name === 'palace_store') {
    const items = Array.isArray(args.entries) && args.entries.length > 0 ? args.entries : [args];
    const stored = db.storeBatch(items);
    const lines = stored.map((s) => {
      const warn = s.similarWarnings?.length
        ? ` ⚠️相近:${s.similarWarnings.map((w) => `${w.id}(${w.similarity})`).join(',')}`
        : '';
      return `✅ 已筑入 [${s.id}] 「${s.title}」 (${s.facetCount}切片, 回填${s.backfilledAnchors}锚点, 硬事实覆盖${Math.round(s.factRetentionL1 * 100)}%)${warn}`;
    });
    return { text: lines.join('\n'), structured: { stored, stats: db.getStats() } };
  }

  if (name === 'palace_navigate') {
    if (args.view === 'stats') {
      const st = db.getStats();
      return {
        text: `🏛️ 记忆宫殿 v2.0: ${st.activeLoci}桩位 | ${st.rooms}厅室 | ${st.synapses}突触 | ${st.indexedCues}线索 | 二进制CSR缓存:${st.acBinaryCacheReady ? '就绪' : '未生成'} | 待审海马体候选:${st.pendingEpisodic} | L1/L2=${st.totalTokensL1}t/${st.totalTokensL2}t`,
        structured: { stats: st }
      };
    }
    const nav = db.navigate({ view: args.view || 'overview', wing: args.wing || '', room: args.room || '' });
    return { text: nav.formatted, structured: nav };
  }

  if (name === 'palace_evolve' || name === 'ui_evolve') {
    if (args.action === 'sync_mnemon') {
      const syncRes = syncMnemonToPalace(db, { force: Boolean(args.force ?? true) });
      return {
        text: `🔄 .mnemon 同步完成: 记忆 ${syncRes.mnemonMemoriesCount} + 文档 ${syncRes.mnemonDocsCount} → 活跃桩位 ${syncRes.stats.activeLoci}`,
        structured: syncRes
      };
    }
    if (args.action === 'export_mnemon') {
      const expRes = exportPalaceToMnemon(db);
      return {
        text: `📤 .mnemon 双向回写完成: 新增 ${expRes.appendedCount} 条 (备份: ${expRes.backupPath || '无需写入'})`,
        structured: expRes
      };
    }
    if (args.action === 'distill_session') {
      const distRes = distillEpisodicMemories(db, {
        transcriptPath: args.transcriptPath || '',
        rawText: args.rawText || '',
        autoPromote: Boolean(args.autoPromote)
      });
      return {
        text: `🧠 海马体提炼完成: 扫描 ${distRes.inspectedBlocks} 块 → 提取 ${distRes.stagedCount} 条候选记忆`,
        structured: distRes
      };
    }
    const ev = db.evolve(args);
    return { text: ev.formatted || `✨ [${args.action}] 完成: ${JSON.stringify(ev)}`, structured: ev };
  }

  if (name === 'palace_panel') {
    const snap = db.navigate({ view: 'overview' });
    return {
      text: `已打开 🏛️ 记忆宫殿 v2.0 面板（${snap.stats.activeLoci} 桩位 / ${snap.stats.synapses} 突触）。`,
      structured: { ...snap, focusId: args.focusId || '', initialQuery: args.initialQuery || '' }
    };
  }

  if (name === 'ui_snapshot') {
    return { text: 'ok', structured: db.navigate({ view: 'overview' }) };
  }

  if (name === 'ui_get_locus') {
    const item = db.getLocus(args.id, { depth: 'L2', recordAccess: false });
    if (!item) throw new Error(`未找到桩位: ${args.id}`);
    return { text: item.title, structured: item };
  }

  if (name === 'ui_recall_profile') {
    const stats = db.getStats();
    const res = db.recall({
      query: args.query || '',
      depth: args.depth || 'auto',
      focused: args.focused !== false,
      tokenBudget: Number(args.tokenBudget) || 260,
      limit: 6,
      minConfidence: 0.10,
      recordAccess: false
    });
    return {
      text: 'ok',
      structured: {
        ...res,
        corpusTotalL2Tokens: stats.totalTokensL2,
        savingsVsFullCorpusPct:
          stats.totalTokensL2 > 0
            ? Number(((1 - res.tokensUsed / stats.totalTokensL2) * 100).toFixed(2))
            : 0
      }
    };
  }

  if (name === 'ui_trace_path') {
    const tr = db.traceAssociativePath(args.fromId, args.toId, 5);
    return { text: tr.formatted || '未连通', structured: tr };
  }

  if (name === 'ui_distill') {
    const dr = distillEpisodicMemories(db, { rawText: args.rawText || '', autoPromote: Boolean(args.autoPromote) });
    return { text: 'ok', structured: dr };
  }

  if (name === 'ui_save_locus') {
    const stored = db.storeBatch([args]);
    return { text: 'saved', structured: { stored: stored[0], stats: db.getStats() } };
  }

  throw new Error(`Unknown tool: ${name}`);
}

function readUiHtml() {
  if (fs.existsSync(UI_HTML_PATH)) {
    return fs.readFileSync(UI_HTML_PATH, 'utf8');
  }
  return '<!doctype html><html><body>Memory Palace UI bundle missing.</body></html>';
}

function dispatchRpc(req) {
  const method = req.method;
  const params = req.params || {};

  if (method === 'initialize') {
    const supported = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
    const reqVer = params.protocolVersion;
    return {
      protocolVersion: supported.includes(reqVer) ? reqVer : supported[0],
      capabilities: { tools: {}, resources: {} },
      serverInfo: { name: 'agy-palace', version: '2.0.0' }
    };
  }
  if (method === 'ping') return {};
  if (method === 'tools/list') return { tools: TOOLS };
  if (method === 'resources/list') {
    return {
      resources: [{
        uri: UI_URI,
        name: '🏛️ 记忆宫殿 v2.0 可视化探索器',
        description: '空间漫游、2跳突触因果星图、拼写容错闪回实验室、海马体提炼箱与树突棘切片检查器',
        mimeType: UI_MIME,
        _meta: { ui: { prefersBorder: false } }
      }]
    };
  }
  if (method === 'resources/templates/list') return { resourceTemplates: [] };
  if (method === 'resources/read') {
    if (params.uri !== UI_URI) {
      throw Object.assign(new Error(`Resource not found: ${params.uri}`), { rpcCode: -32602 });
    }
    return {
      contents: [{ uri: UI_URI, mimeType: UI_MIME, text: readUiHtml(), _meta: { ui: { prefersBorder: false } } }]
    };
  }
  if (method === 'tools/call') {
    try {
      const { text, structured } = handleToolCall(params.name, params.arguments || {});
      return { content: [{ type: 'text', text }], structuredContent: structured };
    } catch (err) {
      return { isError: true, content: [{ type: 'text', text: `[记忆宫殿错误] ${err.message || String(err)}` }] };
    }
  }
  throw Object.assign(new Error(`Method not found: ${method}`), { rpcCode: -32601 });
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on('line', (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let req;
  try { req = JSON.parse(trimmed); } catch { return; }
  if (!('id' in req) || req.id === undefined) return;

  let response;
  try {
    response = { jsonrpc: '2.0', id: req.id, result: dispatchRpc(req) };
  } catch (err) {
    response = { jsonrpc: '2.0', id: req.id, error: { code: err.rpcCode || -32603, message: err.message || String(err) } };
  }
  process.stdout.write(`${JSON.stringify(response)}\n`);
});

process.on('SIGTERM', () => {
  try { sharedDb?.close(); } catch {}
  process.exit(0);
});
