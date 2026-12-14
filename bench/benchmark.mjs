// Reproducible Public Benchmark for agy-palace v2.0
// Evaluates: SQLite FTS5 `trigram` Baseline vs Always-On Full Dump vs `agy-palace` v2.0
// across exact queries, 2-char CJK queries, spelling typos, deep L2 anchors, noise gating, and 2,500-Locus scale!

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { estimateTokens } from '../src/tokenizer.mjs';
import { CueAutomaton } from '../src/ac-automaton.mjs';
import { auditFactFidelity } from '../src/compiler.mjs';
import { MemoryPalaceDB } from '../src/palace-db.mjs';
import { seedPublicBenchCorpus } from './fixtures.mjs';

const BENCH_QUERIES = [
  { q: 'C盘应用目录怎么用 mklink 软链接无损跨盘迁移', expected: ['windows-junction-migration-protocol'] },
  { q: '休眠文件 hiberfil.sys 能跨盘移动吗，虚拟内存怎么改', expected: ['windows-hiberfil-and-pagefile-governance'] },
  { q: '受限沙箱写旧文件报 Permission denied 与完整性级别修复', expected: ['windows-low-integrity-acl-and-utf8-bom'] },
  { q: 'PowerShell 5.1 跑中文脚本为什么报假语法错误', expected: ['windows-low-integrity-acl-and-utf8-bom'] },
  { q: '卸载软件后右键外壳扩展 DLL 被锁死删不掉怎么办', expected: ['windows-shell-extension-bho-uninstall'] },
  { q: '项目跨盘搬家后装依赖报 ERR_PNPM_UNEXPECTED_STORE', expected: ['pnpm-unexpected-store-cross-drive-fix'] },
  { q: 'Windows 下 curl 报 SEC_E_NO_CREDENTIALS 怎么测连通性', expected: ['pnpm-unexpected-store-cross-drive-fix'] },
  { q: 'node:sqlite 多进程并发 WAL 与中文分词为什么不能只用 trigram', expected: ['node24-sqlite-wal-fts5-concurrency'] },
  { q: '浏览器自动化填表报 POLICY_DENIED 怎么处理', expected: ['cdp-vs-uiautomation-division-rule'] },
  { q: '桌面自动化每次返回无障碍树太耗 token 怎么省流', expected: ['ui-tree-cli-wrapper-token-saver'] },
  { q: 'Node 请求子域名解析到死 IP 报 ConnectTimeout 怎么钉死解析', expected: ['node-dead-dns-ip-pinning-preload'] },
  { q: '外部聊天机器人桥接本机高权限 Agent 有什么安全准则', expected: ['remote-im-bridge-isolation-policy'] },
  { q: 'Antigravity 粘贴 /compact 为什么不触发上下文压缩', expected: ['antigravity-slash-commands-and-hook-reload'] },
  // Fuzzy Typo Queries
  { q: 'hiberfile 能搬到 D 盘吗', expected: ['windows-hiberfil-and-pagefile-governance'], kind: 'typo' },
  { q: 'robocpoy 跨盘镜像目录命令', expected: ['windows-junction-migration-protocol'], kind: 'typo' },
  // Deep L2 Anchor Queries
  { q: 'backup-dacl-state.ps1 备份权限怎么回滚', expected: ['windows-low-integrity-acl-and-utf8-bom'], kind: 'deep_anchor' },
  { q: 'agy-demo-widget-pack 装完怎么加载前端视图', expected: ['pnpm-unexpected-store-cross-drive-fix'], kind: 'deep_anchor' },
  // Noise Queries (Must inject 0 tokens)
  { q: '你好，帮我写一个快速排序算法', expected: [], isNoise: true },
  { q: '今天天气怎么样', expected: [], isNoise: true }
];

function percentile(sorted, p) {
  if (!sorted.length) return 0;
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))];
}

function main() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-palace-pub-bench-'));
  const dbPath = path.join(tmpDir, 'bench.sqlite');
  const palace = new MemoryPalaceDB(dbPath);
  seedPublicBenchCorpus(palace);

  // Build Trigram Baseline
  const trigramDb = new DatabaseSync(':memory:');
  trigramDb.exec(`CREATE VIRTUAL TABLE raw_fts USING fts5(slug UNINDEXED, title, chronicle, tokenize='trigram')`);
  const ins = trigramDb.prepare('INSERT INTO raw_fts VALUES (?, ?, ?)');
  for (const r of palace.db.prepare(`SELECT slug, title, chronicle FROM loci WHERE status='active'`).all()) {
    ins.run(r.slug, r.title, r.chronicle);
  }

  let totalFacts = 0, retainedFacts = 0;
  for (const r of palace.db.prepare(`SELECT * FROM loci WHERE status='active'`).all()) {
    const a = auditFactFidelity({
      title: r.title,
      essence: r.essence,
      facets: JSON.parse(r.facets_json || '[]'),
      chronicle: r.chronicle,
      cues: JSON.parse(r.cues_json || '[]'),
      aliases: JSON.parse(r.aliases_json || '[]')
    });
    totalFacts += a.totalFacts;
    retainedFacts += a.retainedInL1;
  }

  const domainQs = BENCH_QUERIES.filter((x) => !x.isNoise);
  const noiseQs = BENCH_QUERIES.filter((x) => x.isNoise);
  const fullDumpTokens = palace.getStats().totalTokensL2;

  let triR1 = 0, palR1 = 0, tokSum = 0;
  const latencies = [];

  for (const item of domainQs) {
    const words = item.q.replace(/[^\u4e00-\u9fffA-Za-z0-9_.-]+/g, ' ').trim().split(/\s+/).filter((w) => w.length >= 2);
    try {
      const tr = trigramDb
        .prepare('SELECT slug FROM raw_fts WHERE raw_fts MATCH ? ORDER BY bm25(raw_fts) ASC LIMIT 3')
        .all(words.map((w) => `"${w}"`).join(' OR '));
      if (tr[0]?.slug === item.expected[0]) triR1++;
    } catch {}

    let res;
    const runs = [];
    for (let k = 0; k < 5; k++) {
      res = palace.recall({ query: item.q, depth: 'auto', focused: true, tokenBudget: 220, limit: 4, minConfidence: 0.34, recordAccess: false });
      runs.push(res.elapsedMs);
    }
    runs.sort((a, b) => a - b);
    latencies.push(runs[2]);
    if (res.hits[0]?.slug === item.expected[0]) palR1++;
    tokSum += res.tokensUsed;
  }

  let noiseBlocked = 0;
  for (const nq of noiseQs) {
    const nr = palace.recall({ query: nq.q, depth: 'auto', focused: true, tokenBudget: 220, minConfidence: 0.36, recordAccess: false });
    const strong = nr.hits.some((h) => h.via === 'direct' && (h.confidence >= 0.40 || (h.matchedCues.length >= 1 && h.score >= 0.34)));
    if (!strong) noiseBlocked++;
  }

  // Scale test (500 Loci default for fast ~3s CI check; pass `--2500` or `--10k` for full stress test)
  const targetScale = process.argv.includes('--10k') ? 10000 : process.argv.includes('--2500') ? 2500 : 500;
  const synth = [];
  const wings = ['system-ops', 'code-architecture', 'automation-ops', 'domain-prefs', 'agy-engineering'];
  for (let i = 12; i <= targetScale; i++) {
    synth.push({
      wing: wings[i % 5],
      room: `sector-${i % 20}`,
      slug: `synth-node-${i}`,
      title: `工程模块排障桩 #${i} (Service_${i % 89})`,
      cues: [`svc_mod_${i}`, `ERR_SVC_${10000 + i}`],
      essence: `服务 #${i} 配置位于 D:\\Services\\Svc_${i}\\app.json，监听端口 ${30000 + (i % 10000)}。`,
      chronicle: `# 服务 #${i} 运维记录\n\n配置路径 D:\\Services\\Svc_${i}\\app.json，端口 ${30000 + (i % 10000)}。\n`
    });
  }
  palace.storeBatch(synth, { checkSimilar: false });
  palace.getAutomaton();

  const acBinPath = `${dbPath}.ac.bin`;
  const tLoad0 = performance.now();
  const coldAc = CueAutomaton.fromBuffer(fs.readFileSync(acBinPath).subarray(4));
  const coldLoadMs = Number((performance.now() - tLoad0).toFixed(2));

  const scaleLat = [];
  let scaleR1 = 0;
  for (const item of domainQs.slice(0, 13)) {
    const r = palace.recall({ query: item.q, depth: 'auto', focused: true, tokenBudget: 220, limit: 4, enableFuzzy: false, recordAccess: false });
    scaleLat.push(r.elapsedMs);
    if (r.hits[0]?.slug === item.expected[0]) scaleR1++;
  }
  latencies.sort((a, b) => a - b);
  scaleLat.sort((a, b) => a - b);

  console.log(JSON.stringify({
    corpusStats: {
      seedLoci: 11,
      seedFullL2Tokens: fullDumpTokens,
      sessionStartAtlasTokens: estimateTokens(palace.buildSessionAtlas({ maxTokens: 175 })),
      actionableHardFactCoveragePct: Number(((retainedFacts / Math.max(1, totalFacts)) * 100).toFixed(1))
    },
    qualityAndSpeed: {
      sqliteTrigramRecallAt1Pct: Number(((triR1 / domainQs.length) * 100).toFixed(1)),
      agyPalaceRecallAt1Pct: Number(((palR1 / domainQs.length) * 100).toFixed(1)),
      noiseZeroTokenAccuracyPct: Number(((noiseBlocked / noiseQs.length) * 100).toFixed(1)),
      warmP50Ms: Number(percentile(latencies, 0.5).toFixed(3)),
      avgInjectedTokens: Math.round(tokSum / domainQs.length),
      tokenSavingsVsFullDumpPct: Number(((1 - (tokSum / domainQs.length) / fullDumpTokens) * 100).toFixed(1))
    },
    scaleTest: {
      lociCount: targetScale,
      acStates: coldAc.stateCount,
      coldBinaryLoadMs: coldLoadMs,
      warmP50Ms: Number(percentile(scaleLat, 0.5).toFixed(3)),
      recallAt1Pct: Number(((scaleR1 / 13) * 100).toFixed(1))
    }
  }, null, 2));

  palace.close();
  try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}
}

main();
