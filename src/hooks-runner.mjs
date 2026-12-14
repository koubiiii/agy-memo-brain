// v2.0 Thalamic Lifecycle Hooks Runner (ESM Core)
// Invoked by `fast-hook-gate.cjs` ONLY on `SessionStart` or turn-opening `PreInvocation` (`invocationNum === 0`).

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MemoryPalaceDB, resolveDefaultDbPath } from './palace-db.mjs';
import { syncMnemonToPalace } from './mnemon-bridge.mjs';

function resolveWorkingMemoryFile(payload) {
  const convId = String(payload.conversationId || 'default').replace(/[^a-zA-Z0-9_-]/g, '_');
  const artDir = payload.artifactDirectoryPath || payload.artifact_directory_path;
  if (artDir && typeof artDir === 'string') {
    const scratchDir = path.join(artDir, 'scratch');
    try {
      fs.mkdirSync(scratchDir, { recursive: true });
      return path.join(scratchDir, `.palace_wm_${convId}.json`);
    } catch {}
  }
  const fallbackDir = path.join(os.homedir(), '.gemini', 'config', 'agy-palace-data', 'wm');
  fs.mkdirSync(fallbackDir, { recursive: true });
  return path.join(fallbackDir, `${convId}.json`);
}

function loadWorkingMemory(wmFile) {
  try {
    if (fs.existsSync(wmFile)) {
      return JSON.parse(fs.readFileSync(wmFile, 'utf8'));
    }
  } catch {}
  return { recalled: {} };
}

function saveWorkingMemory(wmFile, state) {
  try {
    fs.writeFileSync(wmFile, JSON.stringify(state), 'utf8');
  } catch {}
}

function cleanUserPrompt(raw) {
  if (!raw || typeof raw !== 'string') return '';
  let s = raw;
  const reqMatch = /<USER_REQUEST>([\s\S]*?)<\/USER_REQUEST>/i.exec(s);
  if (reqMatch) s = reqMatch[1];
  return s.trim();
}

export async function runHookFromPayload(payload, explicitEvent = '') {
  const event = payload.hookEventName || explicitEvent || process.argv[2] || '';

  if (event === 'PreInvocation') {
    const invNum = Number(payload.invocationNum ?? 0);
    if (invNum > 0) {
      return { injectSteps: [], terminationBehavior: '' };
    }

    const prompt = cleanUserPrompt(payload.lastUserInput || '');
    if (prompt.length < 2 || /^\/compact\b/i.test(prompt)) {
      return { injectSteps: [], terminationBehavior: '' };
    }

    const db = new MemoryPalaceDB(resolveDefaultDbPath());
    try {
      if (db.getStats().activeLoci === 0) {
        syncMnemonToPalace(db);
      }

      const wmFile = resolveWorkingMemoryFile(payload);
      const wm = loadWorkingMemory(wmFile);
      const excludeIds = Object.keys(wm.recalled || {});

      // v2.0 Focused Dendritic Recall: tight 220-token budget -> ~80-140 tokens injected per matched turn!
      const res = db.recall({
        query: prompt,
        depth: 'auto',
        focused: true,
        limit: 4,
        tokenBudget: 220,
        minConfidence: 0.36,
        excludeIds,
        includeSpread: true,
        enableFuzzy: true,
        recordAccess: true
      });

      const hasStrongDirect = res.hits.some(
        (h) => h.via === 'direct' && (h.confidence >= 0.40 || (h.matchedCues.length >= 1 && h.score >= 0.34))
      );

      if (!hasStrongDirect || res.hits.length === 0) {
        return { injectSteps: [], terminationBehavior: '' };
      }

      for (const h of res.hits) {
        if (h.chosenDepth === 'L1-Facet' || h.chosenDepth === 'L1' || h.chosenDepth === 'L2') {
          wm.recalled[h.id] = h.revision || 1;
        }
      }
      saveWorkingMemory(wmFile, wm);

      // Zero-fat header (no repetitive instructional footer — AGENTS.md already specifies L2 protocol!)
      const sysText = `[⚡宫殿闪回 ${res.elapsedMs}ms | ${res.tokensUsed}t]\n${res.formatted}`;

      return {
        injectSteps: [
          {
            systemMessage: {
              systemMessage: sysText
            }
          }
        ],
        terminationBehavior: ''
      };
    } finally {
      db.close();
    }
  }

  if (event === 'SessionStart') {
    const db = new MemoryPalaceDB(resolveDefaultDbPath());
    try {
      syncMnemonToPalace(db, { force: false });
      const atlas = db.buildSessionAtlas({ maxTokens: 175 });
      if (!atlas) return {};

      const wmFile = resolveWorkingMemoryFile(payload);
      const wm = loadWorkingMemory(wmFile);
      const pinnedRows = db.db
        .prepare(`SELECT id, revision FROM loci WHERE status = 'active' AND importance = 'pinned'`)
        .all();
      for (const p of pinnedRows) {
        wm.recalled[p.id] = p.revision;
      }
      saveWorkingMemory(wmFile, wm);

      return {
        injectSteps: [
          {
            systemMessage: {
              systemMessage: atlas
            }
          }
        ]
      };
    } finally {
      db.close();
    }
  }

  return {};
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  let raw = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (c) => { raw += c; });
  process.stdin.on('end', async () => {
    try {
      const payload = raw.trim() ? JSON.parse(raw.trim()) : {};
      const out = await runHookFromPayload(payload);
      process.stdout.write(`${JSON.stringify(out)}\n`);
    } catch {
      process.stdout.write('{}\n');
    }
  });
}
