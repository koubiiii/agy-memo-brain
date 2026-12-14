#!/usr/bin/env node
// Cross-Platform & Windows-First Installer / Doctor / Uninstaller for agy-palace v2.0
// Commands:
//   node scripts/install.mjs [install] [--project <dir>]
//   node scripts/install.mjs uninstall [--project <dir>] [--purge-data]
//   node scripts/install.mjs doctor
//   node scripts/install.mjs status
//   node scripts/install.mjs mcp
//   node scripts/install.mjs mcp-config

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');
const PLUGIN_NAME = 'agy-palace';

const RUNTIME_FILES = [
  'plugin.json',
  'package.json',
  'mcp_config.json',
  'hooks.json',
  'LICENSE',
  'README.md',
  'README.zh-CN.md',
  'CHANGELOG.md',
  'assets/logo.svg',
  'assets/logo-dark.svg',
  'assets/logo-light.svg',
  'rules/AGENTS.md',
  'skills/memory-palace/SKILL.md',
  'src/tokenizer.mjs',
  'src/ac-automaton.mjs',
  'src/fuzzy-cortex.mjs',
  'src/compiler.mjs',
  'src/palace-db.mjs',
  'src/mnemon-bridge.mjs',
  'src/episodic-distiller.mjs',
  'src/fast-hook-gate.cjs',
  'src/mcp-server.mjs',
  'src/hooks-runner.mjs',
  'src/palace-cli.mjs',
  'src/ui/palace-panel.html',
  'scripts/install.mjs'
];

function getHomeDir() {
  if (process.platform === 'win32') {
    const driveHome =
      process.env.HOMEDRIVE && process.env.HOMEPATH
        ? `${process.env.HOMEDRIVE}${process.env.HOMEPATH}`
        : '';
    return process.env.USERPROFILE || driveHome || process.env.HOME || os.homedir();
  }
  return process.env.HOME || process.env.USERPROFILE || os.homedir();
}

function resolveInstallTarget(projectDir) {
  if (projectDir) {
    return path.join(path.resolve(projectDir), '.agents', 'plugins', PLUGIN_NAME);
  }
  return path.join(getHomeDir(), '.gemini', 'config', 'plugins', PLUGIN_NAME);
}

function resolveDataDir() {
  if (process.env.AGY_PALACE_DB) {
    return path.dirname(path.resolve(process.env.AGY_PALACE_DB));
  }
  return path.join(getHomeDir(), '.gemini', 'config', 'agy-palace-data');
}

function parseCliArgs(argv) {
  const positionals = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help') {
      flags.help = true;
    } else if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      if (eq !== -1) {
        flags[a.slice(2, eq)] = a.slice(eq + 1);
      } else {
        const key = a.slice(2);
        const nxt = argv[i + 1];
        if (nxt !== undefined && !nxt.startsWith('-')) {
          flags[key] = nxt;
          i++;
        } else {
          flags[key] = true;
        }
      }
    } else {
      positionals.push(a);
    }
  }
  return { cmd: positionals[0] || 'install', flags };
}

async function checkNodeSqliteSupport() {
  const [maj, min] = process.versions.node.split('.').map((n) => Number.parseInt(n, 10));
  if (maj < 22 || (maj === 22 && min < 5)) {
    throw new Error(
      `需要 Node.js >= 22.5.0（推荐 Node 22 LTS 或 Node 24+，当前版本: ${process.version}）。请从 https://nodejs.org/ 下载更新。`
    );
  }
  const { DatabaseSync } = await import('node:sqlite');
  const mem = new DatabaseSync(':memory:');
  mem.exec(`CREATE VIRTUAL TABLE _probe USING fts5(k, tokenize='unicode61')`);
  mem.close();
}

function runMcpHandshakeSmokeTest(mcpScriptPath) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [mcpScriptPath], {
      stdio: ['pipe', 'pipe', 'pipe'],
      windowsHide: true
    });
    let stderr = '';
    let buf = '';
    const got = new Map();

    const timer = setTimeout(() => {
      child.kill();
      reject(new Error(`MCP 自检握手超时 (${stderr.trim() || 'no response'})`));
    }, 6000);

    child.stderr.on('data', (d) => { stderr += d.toString('utf8'); });
    child.stdout.on('data', (d) => {
      buf += d.toString('utf8');
      let nl;
      while ((nl = buf.indexOf('\n')) !== -1) {
        const line = buf.slice(0, nl).trim();
        buf = buf.slice(nl + 1);
        if (!line) continue;
        try {
          const msg = JSON.parse(line);
          got.set(msg.id, msg);
          if (got.has(1) && got.has(2)) {
            clearTimeout(timer);
            child.kill();
            const tools = got.get(2)?.result?.tools || [];
            resolve({
              serverVersion: got.get(1)?.result?.serverInfo?.version || '2.0.0',
              toolCount: tools.length
            });
          }
        } catch {}
      }
    });

    child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-11-25' } })}\n`);
    child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} })}\n`);
  });
}

function runHookGateSmokeTest(gateScriptPath) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [gateScriptPath, 'PreInvocation'], {
      stdio: ['pipe', 'pipe', 'pipe'],
      windowsHide: true
    });
    let out = '';
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error('Hook 门控自检超时'));
    }, 4000);

    child.stdout.on('data', (d) => { out += d.toString('utf8'); });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (code !== 0) return reject(new Error(`Hook 退出码异常: ${code}`));
      try {
        const parsed = JSON.parse(out.trim());
        if (!Array.isArray(parsed.injectSteps)) throw new Error('Malformed PreInvocation output');
        resolve(true);
      } catch (e) {
        reject(new Error(`Hook JSON 校验失败: ${e.message}`));
      }
    });

    child.stdin.end(JSON.stringify({ hookEventName: 'PreInvocation', invocationNum: 1, lastUserInput: 'ping' }));
  });
}

async function notifyAntigravityReload() {
  const lsAddr = process.env.ANTIGRAVITY_LS_ADDRESS;
  const csrf = process.env.ANTIGRAVITY_CSRF_TOKEN;
  if (!lsAddr || !csrf) return false;
  try {
    const resp = await fetch(
      `http://${lsAddr}/exa.language_server_pb.LanguageServerService/RefreshMcpServers`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-codeium-csrf-token': csrf },
        body: JSON.stringify({ serverName: 'agy-palace_palace' })
      }
    );
    return resp.ok;
  } catch {
    return false;
  }
}

async function doInstall(flags) {
  console.log('🏛️ [agy-palace v2.0] 正在检查运行环境与 SQLite FTS5 支持...');
  await checkNodeSqliteSupport();
  console.log(`  ✅ Node.js ${process.version} (内置 node:sqlite + FTS5 验证通过)`);

  const targetDir = resolveInstallTarget(flags.project);
  const sameDir = path.resolve(targetDir).toLowerCase() === path.resolve(REPO_ROOT).toLowerCase();

  if (!sameDir) {
    fs.mkdirSync(targetDir, { recursive: true });
    let copied = 0;
    for (const rel of RUNTIME_FILES) {
      const src = path.join(REPO_ROOT, rel);
      if (!fs.existsSync(src)) continue;
      const dst = path.join(targetDir, rel);
      fs.mkdirSync(path.dirname(dst), { recursive: true });
      fs.copyFileSync(src, dst);
      copied++;
    }
    console.log(`  ✅ 已复制 ${copied} 个插件文件至: ${targetDir}`);
  } else {
    console.log(`  ℹ️ 当前已在目标插件目录内运行: ${targetDir}`);
  }

  // Initialize DB non-destructively (keeps existing memories intact; seeds starter Loci only if empty)
  const { MemoryPalaceDB, resolveDefaultDbPath } = await import(
    new URL('../src/palace-db.mjs', import.meta.url).href
  );
  const { syncMnemonToPalace } = await import(
    new URL('../src/mnemon-bridge.mjs', import.meta.url).href
  );

  const dbPath = resolveDefaultDbPath();
  const db = new MemoryPalaceDB(dbPath);
  let stats;
  try {
    syncMnemonToPalace(db, { seedStarterIfEmpty: true, force: false });
    db.getAutomaton(); // Ensure binary CSR `.ac.bin` snapshot is compiled on disk
    stats = db.getStats();
  } finally {
    db.close();
  }
  console.log(
    `  ✅ 记忆库就绪 (${dbPath}): ${stats.activeLoci} 个活跃桩位, ${stats.synapses} 条突触, ${stats.indexedCues} 个检索词, CSR 二进制快照: ${stats.acBinaryCacheReady ? '已生成' : '动态'}`
  );

  // Live MCP & Hook Gate self-verification
  const mcpCheck = await runMcpHandshakeSmokeTest(path.join(targetDir, 'src', 'mcp-server.mjs'));
  await runHookGateSmokeTest(path.join(targetDir, 'src', 'fast-hook-gate.cjs'));
  console.log(`  ✅ MCP Stdio 服务 (v${mcpCheck.serverVersion}, ${mcpCheck.toolCount} 工具) 与 PreInvocation 极速钩子自检通过`);

  const reloaded = await notifyAntigravityReload();
  if (reloaded) {
    console.log('  ✅ 已通知正在运行的 Antigravity Language Server 热重载 MCP 服务');
  }

  console.log('\n🎉 安装成功！');
  console.log('  • 打开 Antigravity -> Customizations -> Installed，确认「记忆宫殿 (agy-palace)」处于开启状态。');
  console.log('  • 在右侧边栏点击「+」选择「🏛️ 记忆宫殿」，即可打开空间漫游、突触星图与闪回实验室！');
}

async function doUninstall(flags) {
  const targetDir = resolveInstallTarget(flags.project);
  if (fs.existsSync(targetDir)) {
    fs.rmSync(targetDir, { recursive: true, force: true });
    console.log(`🗑️ 已移除插件目录: ${targetDir}`);
  } else {
    console.log(`ℹ️ 插件目录不存在，无需移除: ${targetDir}`);
  }

  const dataDir = resolveDataDir();
  if (flags['purge-data']) {
    if (fs.existsSync(dataDir)) {
      fs.rmSync(dataDir, { recursive: true, force: true });
      console.log(`🗑️ 已彻底清除本地记忆数据库目录: ${dataDir}`);
    }
  } else if (fs.existsSync(dataDir)) {
    console.log(`🛡️ 已安全保留你的本地记忆数据库（如需彻底清空，可加 --purge-data 或手动删除）: ${dataDir}`);
  }

  await notifyAntigravityReload();
  console.log('✅ 卸载完成。');
}

async function doDoctor(flags) {
  await checkNodeSqliteSupport();
  const targetDir = resolveInstallTarget(flags.project);
  const installed = fs.existsSync(path.join(targetDir, 'plugin.json'));

  const { MemoryPalaceDB, resolveDefaultDbPath } = await import(
    new URL('../src/palace-db.mjs', import.meta.url).href
  );
  const db = new MemoryPalaceDB(resolveDefaultDbPath());
  let stats, probe;
  try {
    probe = db.recall({ query: 'Windows PowerShell mklink', recordAccess: false });
    stats = db.getStats();
  } finally {
    db.close();
  }

  let mcpOk = false;
  let hookOk = false;
  if (installed) {
    await runMcpHandshakeSmokeTest(path.join(targetDir, 'src', 'mcp-server.mjs'));
    mcpOk = true;
    await runHookGateSmokeTest(path.join(targetDir, 'src', 'fast-hook-gate.cjs'));
    hookOk = true;
  }

  console.log(JSON.stringify({
    ok: true,
    platform: process.platform,
    nodeVersion: process.version,
    installed,
    pluginDir: targetDir,
    mcpHandshakeOk: mcpOk,
    hookGateOk: hookOk,
    probeLatencyMs: probe.elapsedMs,
    stats
  }, null, 2));
}

function printHelp() {
  console.log(`🏛️ agy-palace v2.0 Installer & Manager

Usage:
  node scripts/install.mjs [install] [--project <workspaceDir>]
  node scripts/install.mjs uninstall [--project <workspaceDir>] [--purge-data]
  node scripts/install.mjs doctor
  node scripts/install.mjs status
  node scripts/install.mjs mcp
  node scripts/install.mjs mcp-config`);
}

async function main() {
  const { cmd, flags } = parseCliArgs(process.argv.slice(2));
  if (flags.help || cmd === 'help') {
    printHelp();
    return;
  }
  if (cmd === 'install' || cmd === 'update') {
    await doInstall(flags);
    return;
  }
  if (cmd === 'uninstall') {
    await doUninstall(flags);
    return;
  }
  if (cmd === 'doctor' || cmd === 'status') {
    await doDoctor(flags);
    return;
  }
  if (cmd === 'mcp') {
    await import(new URL('../src/mcp-server.mjs', import.meta.url).href);
    return;
  }
  if (cmd === 'mcp-config') {
    const mcpPath = path.join(resolveInstallTarget(flags.project), 'src', 'mcp-server.mjs');
    console.log(JSON.stringify({
      mcpServers: {
        'agy-palace': {
          command: 'node',
          args: [mcpPath]
        }
      }
    }, null, 2));
    return;
  }
  throw new Error(`未知子命令: ${cmd}（运行 --help 查看帮助）`);
}

main().catch((err) => {
  console.error(`\n❌ [agy-palace] 执行失败: ${err.message || err}`);
  process.exitCode = 1;
});
