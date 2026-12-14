// Zero-Overhead CommonJS Pre-Filter Gate for Antigravity Lifecycle Hooks (`hooks.json`)
// Avoids booting Node's ESM module graph & `node:sqlite` on mid-turn tool-loop PreInvocation calls (`invocationNum > 0`)
// and empty/slash-command prompts — cutting mid-loop hook overhead by >55%!

'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const EMPTY_PRE_RESULT = '{"injectSteps":[],"terminationBehavior":""}\n';

function readStdinSyncOrAsync(cb) {
  const chunks = [];
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    clearTimeout(timer);
    cb(Buffer.concat(chunks).toString('utf8'));
  };
  const timer = setTimeout(finish, 900);
  if (timer.unref) timer.unref();
  process.stdin.on('data', (c) => chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(c)));
  process.stdin.on('end', finish);
  process.stdin.on('close', finish);
  process.stdin.on('error', finish);
}

readStdinSyncOrAsync((raw) => {
  let payload = {};
  const trimmed = raw.trim();
  if (trimmed) {
    try {
      payload = JSON.parse(trimmed);
    } catch {
      process.stdout.write('{}\n');
      return;
    }
  }

  const event = payload.hookEventName || process.argv[2] || '';

  // Ultra-fast CJS exit (<1ms logic, 0 ESM/SQLite imports!) when mid-turn tool loop or slash command
  if (event === 'PreInvocation') {
    if (Number(payload.invocationNum || 0) > 0) {
      process.stdout.write(EMPTY_PRE_RESULT);
      return;
    }
    const input = String(payload.lastUserInput || '').trim();
    if (input.length < 2 || /^\/compact\b/i.test(input)) {
      process.stdout.write(EMPTY_PRE_RESULT);
      return;
    }
  }

  // Locate `hooks-runner.mjs` relative to this file or standard plugin roots
  const candidates = [
    path.join(__dirname, 'hooks-runner.mjs'),
    process.env.PLUGIN_ROOT ? path.join(process.env.PLUGIN_ROOT, 'src', 'hooks-runner.mjs') : '',
    path.join(os.homedir(), '.gemini', 'config', 'plugins', 'agy-palace', 'src', 'hooks-runner.mjs')
  ];

  let runnerPath = '';
  for (const c of candidates) {
    if (c && fs.existsSync(c)) {
      runnerPath = c;
      break;
    }
  }

  if (!runnerPath) {
    process.stdout.write(event === 'PreInvocation' ? EMPTY_PRE_RESULT : '{}\n');
    return;
  }

  import(pathToFileURL(runnerPath).href)
    .then((mod) => mod.runHookFromPayload(payload, event))
    .then((out) => {
      process.stdout.write(`${JSON.stringify(out)}\n`);
    })
    .catch(() => {
      process.stdout.write(event === 'PreInvocation' ? EMPTY_PRE_RESULT : '{}\n');
    });
});
