// Comprehensive Standalone Automated Test Suite for agy-palace v2.0 (CI & Windows Ready)
// Runs 100% offline with zero personal files or external dependencies.

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { tokenizeForFts, estimateTokens } from '../src/tokenizer.mjs';
import { CueAutomaton } from '../src/ac-automaton.mjs';
import { extractHardFacts, parseChronicleSections } from '../src/compiler.mjs';
import { MemoryPalaceDB } from '../src/palace-db.mjs';
import { runHookFromPayload } from '../src/hooks-runner.mjs';
import { distillEpisodicMemories } from '../src/episodic-distiller.mjs';
import { seedPublicBenchCorpus } from './fixtures.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
let passed = 0;

async function test(name, fn) {
  const t0 = performance.now();
  await fn();
  const ms = (performance.now() - t0).toFixed(2);
  passed++;
  console.log(`  ✅ [${ms}ms] ${name}`);
}

async function runAll() {
  console.log('🏛️ Running agy-palace v2.0 Automated Verification Suite...\n');

  await test('1. Neuro-Lexical Tokenizer: 2-char CJK, Windows paths, error codes & bilingual concept rings', () => {
    const toks = tokenizeForFts('C:\\Windows 软链接 ERR_PNPM_UNEXPECTED_STORE 虚拟内存', { expandConcepts: true });
    assert.ok(toks.includes('c盘'), 'Should map C:\\ to c盘');
    assert.ok(toks.includes('mklink'), 'Should expand 软链接 <-> mklink via concept ring');
    assert.ok(toks.includes('pagefile'), 'Should expand 虚拟内存 <-> pagefile');
    assert.ok(toks.includes('pnpm'), 'Should split ERR_PNPM_UNEXPECTED_STORE into sub-atoms');
    assert.ok(estimateTokens('测试中文 Token 估算器 12345') > 5);
  });

  await test('2. Binary CSR CueAutomaton: Zero-copy Buffer roundtrip & ASCII word-boundary protection', () => {
    const ac = new CueAutomaton();
    ac.addCue('icacls', 'loc-acl', 'primary');
    ac.addCue('acl', 'loc-acl', 'alias');
    ac.addCue('虚拟内存', 'loc-page', 'primary');
    ac.addCue('pagefile.sys', 'loc-page', 'primary');
    ac.addCue('pagefile', 'loc-page', 'alias');
    ac.build(10);

    // Serialize to binary CSR & reload zero-copy
    const buf = ac.toBuffer();
    const loaded = CueAutomaton.fromBuffer(buf);
    assert.ok(loaded, 'CueAutomaton.fromBuffer must deserialize cleanly');
    assert.equal(loaded.stateCount, ac.stateCount);

    // Boundary check: "acl" must NOT match inside "oracle"
    const falseHit = loaded.scan('Connect to the oracle database instance');
    assert.equal(falseHit.has('loc-acl'), false, 'ASCII boundary must block acl inside oracle');

    const realHit = loaded.scan('用 icacls 修复权限并把 pagefile.sys 移到 D 盘');
    assert.ok(realHit.has('loc-acl'));
    assert.ok(realHit.has('loc-page'));
    assert.equal(realHit.get('loc-page').matchedCues.size, 1, 'pagefile.sys must subsume shorter overlapping pagefile');
  });

  await test('3. Dendritic Compiler: Hard-fact extraction, kebab-case packages & Markdown section slicing', () => {
    const md = `---\nid: "test"\n---\n# Title\n## 修复步骤\n安装 \`agy-demo-widget-pack\` 后执行 \`icacls D:\\work /inheritance:e\`。\n## 回滚\n运行 \`restore-acl.ps1\` 恢复权限。`;
    const facts = extractHardFacts(md, { actionableOnly: true });
    assert.ok(facts.some((f) => f.includes('D:\\work')));
    assert.ok(facts.some((f) => f.includes('restore-acl.ps1')));
    assert.ok(facts.some((f) => f.includes('agy-demo-widget-pack')));
    const secs = parseChronicleSections(md);
    assert.equal(secs.length, 2);
    assert.equal(secs[1].heading, '回滚');
  });

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-palace-ci-'));
  const tmpDbPath = path.join(tmpDir, 'ci-palace.sqlite');

  await test('4. Public Windows Corpus, Surgical L2 Section Slicing & Deep-Anchor Auto-Backfill', () => {
    const db = new MemoryPalaceDB(tmpDbPath);
    try {
      seedPublicBenchCorpus(db);
      assert.equal(db.getStats().activeLoci, 11);
      assert.equal(db.getStats().acBinaryCacheReady, true, 'Binary .ac.bin snapshot must be persisted');

      const fullRecall = db.recall({ id: 'windows-low-integrity-acl-and-utf8-bom', depth: 'L2' });
      const secRecall = db.recall({ id: 'windows-low-integrity-acl-and-utf8-bom', depth: 'L2', section: '回滚' });
      assert.ok(secRecall.formatted.includes('## 回滚'));
      assert.ok(!secRecall.formatted.includes('## 诊断与修复'));
      assert.ok(secRecall.tokensUsed < fullRecall.tokensUsed * 0.55);

      // Deep L2 anchor query ("LegacyFilter_old.sys" / "backup-dacl-state.ps1" / "agy-demo-widget-pack")
      const deep1 = db.recall({ query: 'backup-dacl-state.ps1 在哪个排障流程里' });
      assert.equal(deep1.hits[0].slug, 'windows-low-integrity-acl-and-utf8-bom');
      const deep2 = db.recall({ query: 'agy-demo-widget-pack 装完怎么加载视图' });
      assert.equal(deep2.hits[0].slug, 'pnpm-unexpected-store-cross-drive-fix');
    } finally {
      db.close();
    }
  });

  await test('5. Fuzzy Typo Recovery, 2-Hop Causal Path Tracer & Version Superseding', () => {
    const db = new MemoryPalaceDB(tmpDbPath);
    try {
      // Misspelled "hiberfile" -> "hiberfil.sys", "robocpoy" -> "robocopy"
      const typo1 = db.recall({ query: 'hiberfile 能移到 D 盘吗' });
      assert.equal(typo1.hits[0].slug, 'windows-hiberfil-and-pagefile-governance');
      const typo2 = db.recall({ query: 'robocpoy 跨盘迁移目录' });
      assert.equal(typo2.hits[0].slug, 'windows-junction-migration-protocol');

      // 2-hop causal trace: Junction Migration -> causes -> pnpm store -> related_to -> DNS pinning
      const trace = db.traceAssociativePath('windows-junction-migration-protocol', 'node-dead-dns-ip-pinning-preload', 4);
      assert.equal(trace.found, true);
      assert.equal(trace.hops, 2);

      // Superseding obsolete memory
      db.storeBatch([{ wing: 'system-ops', room: 'windows-storage', slug: 'cache-dir-v1', title: '缓存目录旧位置', cues: ['测试缓存桩'], essence: '位于 D:\\OldCache' }]);
      db.storeBatch([{ wing: 'system-ops', room: 'windows-storage', slug: 'cache-dir-v2', title: '缓存目录新位置', cues: ['测试缓存桩'], essence: '已迁至 E:\\NewCache', supersedes: 'cache-dir-v1' }]);
      const sup = db.recall({ query: '测试缓存桩' });
      assert.equal(sup.hits[0].slug, 'cache-dir-v2');
      assert.ok(!sup.hits.some((h) => h.slug === 'cache-dir-v1'));
      db.evolve({ action: 'delete', id: 'cache-dir-v2' });
      db.evolve({ action: 'delete', id: 'cache-dir-v1' });
    } finally {
      db.close();
    }
  });

  await test('6. Hippocampal Episodic Distiller & Thalamic Lifecycle Hooks (0-Noise Gate + Dedup)', async () => {
    process.env.AGY_PALACE_DB = tmpDbPath;
    const artDir = path.join(tmpDir, 'brain-conv-ci');

    const db = new MemoryPalaceDB(tmpDbPath);
    const dist = distillEpisodicMemories(db, {
      rawText: '本次已解决 WSL2 虚拟磁盘占用 C 盘问题：执行 wsl --shutdown 后通过 diskpart compact vdisk 压缩 C:\\Users\\Admin\\AppData\\Local\\Packages\\ext4.vhdx，成功释放 14.2 GB 空间，切勿在虚拟机运行时压缩。'
    });
    assert.equal(dist.stagedCount, 1);
    db.close();

    const startOut = await runHookFromPayload({ hookEventName: 'SessionStart', conversationId: 'ci-1', artifactDirectoryPath: artDir });
    const atlasMsg = startOut.injectSteps?.[0]?.systemMessage?.systemMessage || '';
    assert.ok(atlasMsg.includes('记忆宫殿 Atlas'));
    assert.ok(atlasMsg.includes('📌基石:'));
    assert.ok(estimateTokens(atlasMsg) <= 185);

    const midLoop = await runHookFromPayload({
      hookEventName: 'PreInvocation', invocationNum: 2, conversationId: 'ci-1', artifactDirectoryPath: artDir, lastUserInput: 'ERR_PNPM_UNEXPECTED_STORE'
    });
    assert.equal(midLoop.injectSteps.length, 0);

    const noiseOut = await runHookFromPayload({
      hookEventName: 'PreInvocation', invocationNum: 0, conversationId: 'ci-1', artifactDirectoryPath: artDir, lastUserInput: '你好，帮我写一个二分查找函数'
    });
    assert.equal(noiseOut.injectSteps.length, 0);

    const turn1 = await runHookFromPayload({
      hookEventName: 'PreInvocation', invocationNum: 0, conversationId: 'ci-1', artifactDirectoryPath: artDir, lastUserInput: '跨盘搬家后报 ERR_PNPM_UNEXPECTED_STORE 怎么修'
    });
    assert.equal(turn1.injectSteps.length, 1);

    const turn2Repeat = await runHookFromPayload({
      hookEventName: 'PreInvocation', invocationNum: 0, conversationId: 'ci-1', artifactDirectoryPath: artDir, lastUserInput: '刚才那个 ERR_PNPM_UNEXPECTED_STORE 备份目录用什么命令'
    });
    assert.equal(turn2Repeat.injectSteps.length, 0, 'Session Working Memory must suppress duplicate token injection');
  });

  await test('7. Stdio JSON-RPC 2.0 MCP Server & MCP App UI Resource End-to-End', async () => {
    const serverScript = path.join(__dirname, '..', 'src', 'mcp-server.mjs');
    const child = spawn(process.execPath, [serverScript], {
      env: { ...process.env, AGY_PALACE_DB: tmpDbPath },
      stdio: ['pipe', 'pipe', 'pipe']
    });

    const responses = new Map();
    let buf = '';
    child.stdout.on('data', (chunk) => {
      buf += chunk.toString('utf8');
      let nl;
      while ((nl = buf.indexOf('\n')) !== -1) {
        const line = buf.slice(0, nl).trim();
        buf = buf.slice(nl + 1);
        if (line) {
          const msg = JSON.parse(line);
          responses.set(msg.id, msg);
        }
      }
    });

    const sendRpc = (id, method, params = {}) => {
      child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`);
      return new Promise((resolve, reject) => {
        const deadline = Date.now() + 5000;
        const poll = () => {
          if (responses.has(id)) return resolve(responses.get(id));
          if (Date.now() > deadline) return reject(new Error(`Timeout on ${method}`));
          setTimeout(poll, 15);
        };
        poll();
      });
    };

    try {
      const init = await sendRpc(1, 'initialize', { protocolVersion: '2025-11-25' });
      assert.equal(init.result.serverInfo.name, 'agy-palace');
      assert.equal(init.result.serverInfo.version, '2.0.0');

      const tools = await sendRpc(2, 'tools/list');
      assert.ok(tools.result.tools.some((t) => t.name === 'palace_recall'));
      assert.ok(tools.result.tools.some((t) => t.name === 'palace_panel'));

      const uiRes = await sendRpc(3, 'resources/read', { uri: 'ui://agy-palace/palace.html' });
      assert.equal(uiRes.result.contents[0].mimeType, 'text/html;profile=mcp-app');

      const recallCall = await sendRpc(4, 'tools/call', {
        name: 'palace_recall',
        arguments: { query: 'pagefile.sys 虚拟内存迁移', toolSummary: 'Verify recall' }
      });
      assert.equal(recallCall.result.isError, undefined);
      assert.ok(recallCall.result.content[0].text.includes('PagingFiles'));
    } finally {
      child.kill();
    }
  });

  try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}
  console.log(`\n🎉 ALL ${passed}/${passed} TEST SUITES PASSED FLAWLESSLY!`);
}

runAll().catch((err) => {
  console.error('❌ Test Suite Failed:', err);
  process.exitCode = 1;
});
