/**
 * Config — reads/writes ~/.config/packageguard/config.json
 *
 * Defaults:
 *   apiUrl             : http://localhost:8000
 *   blockOnMalicious   : true
 *   blockOnSuspicious  : false    (warn + prompt instead)
 *   offlineFallthrough : true     (if API down, allow install with warning)
 *   timeout            : 60       (seconds per scan)
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { homedir } from 'os';
import { resolve } from 'path';
import { ui }      from './ui.js';

const CONFIG_DIR  = resolve(homedir(), '.config', 'packageguard');
const CONFIG_FILE = resolve(CONFIG_DIR, 'config.json');

const DEFAULTS = {
  apiUrl            : 'http://localhost:8000',
  blockOnMalicious  : true,
  blockOnSuspicious : false,
  offlineFallthrough: true,
  timeout           : 60,
};

export async function getConfig() {
  try {
    if (existsSync(CONFIG_FILE)) {
      const raw = JSON.parse(readFileSync(CONFIG_FILE, 'utf8'));
      return { ...DEFAULTS, ...raw };
    }
  } catch {}
  return { ...DEFAULTS };
}

async function saveConfig(config) {
  mkdirSync(CONFIG_DIR, { recursive: true });
  writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2), 'utf8');
}

export async function runConfig(args) {
  const config = await getConfig();
  const [key, value] = args.packages;  // pg config apiUrl http://myserver:8000

  if (!key) {
    // Print all config
    ui.logo();
    console.log(`  Config file: ${CONFIG_FILE}\n`);
    for (const [k, v] of Object.entries(config)) {
      const def = DEFAULTS[k] === v ? ui.muted(' (default)') : '';
      console.log(`  ${ui.muted(k.padEnd(22))} ${ui.white(String(v))}${def}`);
    }
    console.log('');
    return;
  }

  if (!(key in DEFAULTS)) {
    ui.error(`Unknown config key: ${key}`);
    ui.info(`Valid keys: ${Object.keys(DEFAULTS).join(', ')}`);
    return;
  }

  // Parse value to correct type
  let parsed = value;
  if (value === 'true')  parsed = true;
  if (value === 'false') parsed = false;
  if (!isNaN(Number(value)) && value !== '') parsed = Number(value);

  const updated = { ...config, [key]: parsed };
  await saveConfig(updated);
  ui.ok(`${key} = ${parsed}`);
}
