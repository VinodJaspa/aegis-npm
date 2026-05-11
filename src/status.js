/**
 * Scan history — persists to ~/.config/packageguard/history.json
 * `pg status` prints the last N scans.
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { homedir } from 'os';
import { resolve } from 'path';
import { ui }      from './ui.js';

const HISTORY_FILE = resolve(homedir(), '.config', 'packageguard', 'history.json');
const MAX_HISTORY  = 200;

export async function saveHistory(results) {
  let history = loadHistory();

  for (const r of results) {
    history.unshift({
      package  : r.package,
      version  : r.version,
      verdict  : r.verdict,
      risk     : r.risk_score,
      findings : (r.findings || []).length,
      scannedAt: new Date().toISOString(),
    });
  }

  history = history.slice(0, MAX_HISTORY);

  mkdirSync(resolve(homedir(), '.config', 'packageguard'), { recursive: true });
  writeFileSync(HISTORY_FILE, JSON.stringify(history, null, 2), 'utf8');
}

export async function showStatus(args) {
  const n       = parseInt(args.flags.n || args.flags.last || '20', 10);
  const history = loadHistory().slice(0, n);

  ui.logo();

  if (history.length === 0) {
    ui.info('No scan history yet.');
    return;
  }

  console.log(`  Last ${history.length} scans:\n`);

  const mal = history.filter(h => h.verdict === 'malicious').length;
  const sus = history.filter(h => h.verdict === 'suspicious').length;
  const saf = history.filter(h => h.verdict === 'safe').length;

  console.log(
    `  ${ui.red(mal + ' malicious')}  ` +
    `${ui.amber(sus + ' suspicious')}  ` +
    `${ui.green(saf + ' safe')}\n`
  );

  for (const h of history) {
    const time   = new Date(h.scannedAt).toLocaleString();
    const [color, icon] = {
      malicious : [ui.red,   '✕'],
      suspicious: [ui.amber, '⚠'],
      safe      : [ui.green, '✓'],
    }[h.verdict] || [ui.muted, '?'];

    console.log(
      `  ${color(icon)} ${ui.white((h.package + '@' + h.version).padEnd(32))} ` +
      `${color(h.verdict.padEnd(10))} ` +
      `${ui.dim(time)}`
    );
  }
  console.log('');
}

function loadHistory() {
  try {
    if (existsSync(HISTORY_FILE)) {
      return JSON.parse(readFileSync(HISTORY_FILE, 'utf8'));
    }
  } catch {}
  return [];
}
