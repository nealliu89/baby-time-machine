/**
 * Standalone Midnight (00:00) Daily Update Trigger
 * Invoked by macOS launchd / Windows Task Scheduler or `npm run daily`.
 * - If the local Time Machine server is running, triggers POST /api/daily-run.
 * - Otherwise runs Python curation/auto_daily_update.py directly (or exits gracefully).
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(__dirname, 'config.json');

let port = 3001;
try {
  const cfg = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
  if (cfg.port) port = Number(cfg.port);
  if (cfg.dailyAutoUpdate === false) {
    console.log('[Time Machine Daily] Auto-update disabled in config.json. Skipping.');
    process.exit(0);
  }
} catch {
  // Use defaults
}

async function tryApiTrigger() {
  const res = await fetch(`http://127.0.0.1:${port}/api/daily-run`, {
    method: 'POST',
    signal: AbortSignal.timeout(120000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

try {
  const result = await tryApiTrigger();
  console.log('[Time Machine Daily] Completed via running server:', result.summary || 'OK');
  process.exit(0);
} catch {
  // Server is not running right now: run Python curation directly if available
  const venvPy =
    process.platform === 'win32'
      ? path.join(PROJECT_ROOT, '.venv', 'Scripts', 'python.exe')
      : path.join(PROJECT_ROOT, '.venv', 'bin', 'python');
  const pyBin = fs.existsSync(venvPy) ? venvPy : process.platform === 'win32' ? 'python' : 'python3';
  const script = path.join(PROJECT_ROOT, 'curation', 'auto_daily_update.py');

  const run = spawnSync(pyBin, [script], { cwd: PROJECT_ROOT, stdio: 'inherit' });
  if (run.status === 0) {
    process.exit(0);
  }
  console.warn('[Time Machine Daily] Python curation unavailable; start Time Machine once to run fallback picker.');
  process.exit(0);
}
