#!/usr/bin/env node
// Direct CLI for agy-palace (Terminal, Swarm Workers, Automation Scripts & DSH Interoperability)
// Usage:
//   node palace-cli.mjs recall "<query>" [--depth auto|L0|L1|L2] [--budget 650] [--wing <w>] [--room <r>] [--json]
//   node palace-cli.mjs get <idOrSlug> [--section "<heading>"] [--depth L2] [--json]
//   node palace-cli.mjs map [--wing <w>] [--room <r>] [--json]
//   node palace-cli.mjs atlas
//   node palace-cli.mjs store --wing <w> --room <r> --title "<t>" --cues "a,b" [--essence "<e>"] [--chronicle "<c>"] [--importance normal|critical|pinned]
//   node palace-cli.mjs link <src> <dst> [--rel related_to|fixes|depends_on|shares_env] [--weight 0.8] [--note "..."]
//   node palace-cli.mjs sync-mnemon [--force]
//   node palace-cli.mjs consolidate
//   node palace-cli.mjs stats [--json]
//   node palace-cli.mjs doctor

import fs from 'node:fs';
import { MemoryPalaceDB, resolveDefaultDbPath } from './palace-db.mjs';
import { syncMnemonToPalace, resolveMnemonDir } from './mnemon-bridge.mjs';
import { distillEpisodicMemories, exportPalaceToMnemon } from './episodic-distiller.mjs';

function parseArgs(argv) {
  const positionals = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      if (eq !== -1) {
        flags[a.slice(2, eq)] = a.slice(eq + 1);
      } else {
        const key = a.slice(2);
        const next = argv[i + 1];
        if (next !== undefined && !next.startsWith('--')) {
          flags[key] = next;
          i++;
        } else {
          flags[key] = true;
        }
      }
    } else {
      positionals.push(a);
    }
  }
  return { positionals, flags };
}

function main() {
  const { positionals, flags } = parseArgs(process.argv.slice(2));
  const cmd = positionals[0] || 'help';
  const dbPath = flags.db ? String(flags.db) : resolveDefaultDbPath();

  if (cmd === 'help' || flags.help) {
    console.log(`🏛️ agy-palace CLI (Brain-Inspired Spatial Memory Palace)
Database: ${dbPath}

Commands:
  recall "<query>" [--depth auto|L0|L1|L2] [--budget 650] [--wing <id>] [--room <slug>] [--json]
  get <idOrSlug> [--section "<heading>"] [--depth L2] [--json]
  map [--wing <id>] [--room <slug>] [--json]
  atlas
  store --wing <id> --room <slug> --title "<title>" [--cues "k1,k2"] [--essence "..."] [--chronicle "..."] [--importance normal|critical|pinned] [--from-file <json>]
  link <srcIdOrSlug> <dstIdOrSlug> [--rel fixes|depends_on|causes|shares_env|related_to] [--weight 0.8]
  sync-mnemon [--force]
  consolidate
  stats [--json]
  doctor`);
    return;
  }

  const db = new MemoryPalaceDB(dbPath);
  try {
    if (cmd === 'sync-mnemon') {
      const res = syncMnemonToPalace(db, { force: Boolean(flags.force) });
      console.log(flags.json ? JSON.stringify(res, null, 2) : `✅ 同步完成: .mnemon 记忆 ${res.mnemonMemoriesCount} 条 + 文档 ${res.mnemonDocsCount} 篇 → 活跃桩位 ${res.stats.activeLoci} 个, 突触 ${res.stats.synapses} 条, 平均压缩率 ${res.stats.compressionPct}%`);
      return;
    }

    if (db.getStats().activeLoci === 0) {
      syncMnemonToPalace(db);
    }

    if (cmd === 'recall') {
      const q = positionals.slice(1).join(' ');
      const res = db.recall({
        query: q,
        wing: flags.wing || '',
        room: flags.room || '',
        depth: flags.depth || 'auto',
        tokenBudget: Number(flags.budget) || 650,
        limit: Number(flags.limit) || 6,
        minConfidence: Number(flags['min-conf']) || 0.14
      });
      if (flags.json) {
        console.log(JSON.stringify(res, null, 2));
      } else {
        console.log(`[🏛️ 检索耗时 ${res.elapsedMs}ms | 命中 ${res.hits.length} 项 | 消耗 ${res.tokensUsed} tokens | 较L2省 ${res.tokensSavedVsL2} tokens]`);
        console.log(res.formatted || '(无匹配记忆)');
      }
      return;
    }

    if (cmd === 'get') {
      const id = positionals[1];
      const res = db.recall({
        id,
        depth: flags.depth || 'L2',
        section: flags.section || ''
      });
      console.log(flags.json ? JSON.stringify(res, null, 2) : res.formatted);
      return;
    }

    if (cmd === 'map') {
      const nav = db.navigate({
        view: flags.room ? 'room' : 'overview',
        wing: flags.wing || '',
        room: flags.room || ''
      });
      console.log(flags.json ? JSON.stringify(nav, null, 2) : nav.formatted);
      return;
    }

    if (cmd === 'atlas') {
      console.log(db.buildSessionAtlas({ maxTokens: Number(flags.budget) || 280 }));
      return;
    }

    if (cmd === 'store') {
      let payload;
      if (flags['from-file']) {
        payload = JSON.parse(fs.readFileSync(String(flags['from-file']), 'utf8'));
      } else {
        payload = {
          wing: flags.wing || 'system-ops',
          room: flags.room || 'notes',
          roomLabel: flags['room-label'] || flags.room || '通用笔记室',
          slug: flags.slug,
          title: flags.title || positionals[1] || '新建记忆',
          cues: flags.cues ? String(flags.cues).split(',').map((s) => s.trim()).filter(Boolean) : [],
          essence: flags.essence,
          chronicle: flags.chronicle || flags.content || flags.essence || '',
          importance: flags.importance || 'normal'
        };
      }
      const res = db.storeBatch(payload);
      console.log(flags.json ? JSON.stringify(res, null, 2) : `✅ 已写入 ${res.length} 条桩位: ${res.map((r) => r.id).join(', ')}`);
      return;
    }

    if (cmd === 'link') {
      const res = db.linkLoci(
        positionals[1],
        positionals[2],
        flags.rel || 'related_to',
        Number(flags.weight) || 0.8,
        flags.note || ''
      );
      console.log(JSON.stringify(res, null, 2));
      return;
    }

    if (cmd === 'consolidate') {
      const res = db.consolidate();
      console.log(JSON.stringify(res, null, 2));
      return;
    }

    if (cmd === 'stats') {
      const st = db.getStats();
      console.log(flags.json ? JSON.stringify(st, null, 2) : st);
      return;
    }

    if (cmd === 'export-markdown') {
      const nav = db.navigate({ view: 'overview' });
      const mdLines = [
        `# 🏛️ 记忆宫殿全书 (Spatial Memory Palace Handbook)`,
        ``,
        `> 生成时间: ${new Date().toISOString()} | 活跃桩位: **${nav.stats.activeLoci}** | 厅室: **${nav.stats.rooms}** | 突触边: **${nav.stats.synapses}** | L1 省流压缩率: **${nav.stats.compressionPct}%**`,
        ``
      ];
      for (const w of nav.wings) {
        const wLoci = nav.loci.filter((l) => l.wing === w.id);
        if (wLoci.length === 0) continue;
        mdLines.push(`## ${w.icon} ${w.label} (\`${w.id}\`)`);
        if (w.description) mdLines.push(`_${w.description}_\n`);
        const byRoom = new Map();
        for (const l of wLoci) {
          if (!byRoom.has(l.room)) byRoom.set(l.room, []);
          byRoom.get(l.room).push(l);
        }
        for (const [rId, rLoci] of byRoom.entries()) {
          mdLines.push(`### 🚪 ${rLoci[0].roomLabel} (\`${rId}\`)`);
          for (const l of rLoci) {
            mdLines.push(`#### 【${l.title}】(\`#${l.slug}\` · ${l.importance})`);
            mdLines.push(`- **检索路标 (Cues)**: ${l.cues.map((c) => `\`${c}\``).join(', ')}`);
            mdLines.push(`- **L1 核心印迹 (${l.tokens.l1}t / 原卷 ${l.tokens.l2}t)**: ${l.essence}\n`);
          }
        }
      }
      const outContent = mdLines.join('\n');
      if (flags.out) {
        fs.writeFileSync(String(flags.out), outContent, 'utf8');
        console.log(`✅ 已导出记忆宫殿手册至: ${flags.out}`);
      } else {
        console.log(outContent);
      }
      return;
    }

    if (cmd === 'trace') {
      const tr = db.traceAssociativePath(positionals[1], positionals[2], Number(flags.hops) || 5);
      console.log(flags.json ? JSON.stringify(tr, null, 2) : (tr.formatted || `未找到连通突触路径: ${tr.reason}`));
      return;
    }

    if (cmd === 'distill') {
      const dr = distillEpisodicMemories(db, {
        transcriptPath: flags.transcript ? String(flags.transcript) : '',
        rawText: flags.text ? String(flags.text) : '',
        autoPromote: Boolean(flags.promote)
      });
      console.log(JSON.stringify(dr, null, 2));
      return;
    }

    if (cmd === 'export-mnemon') {
      const er = exportPalaceToMnemon(db);
      console.log(JSON.stringify(er, null, 2));
      return;
    }

    if (cmd === 'doctor') {
      const st = db.getStats();
      const mnemonDir = resolveMnemonDir();
      const ac = db.getAutomaton();
      const probe = db.recall({ query: 'Windows PowerShell mklink 记忆宫殿', recordAccess: false });
      console.log(JSON.stringify({
        ok: true,
        version: '2.0.0',
        nodeVersion: process.version,
        dbPath: st.dbPath,
        acBinaryCacheReady: st.acBinaryCacheReady,
        mnemonDirExists: fs.existsSync(mnemonDir),
        automatonPatterns: ac.patterns.length,
        automatonStates: ac.stateCount,
        probeLatencyMs: probe.elapsedMs,
        probeTokensUsed: probe.tokensUsed,
        probeHits: probe.hits.length,
        stats: st
      }, null, 2));
      return;
    }

    console.error(`Unknown command: ${cmd}`);
    process.exitCode = 1;
  } finally {
    db.close();
  }
}

main();
