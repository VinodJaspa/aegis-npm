/**
 * runInstall — the heart of PackageGuard
 *
 * Flow:
 *   1. Parse packages from args or read from package.json
 *   2. Check API health
 *   3. Scan all packages in parallel (with spinner per package)
 *   4. Display results
 *   5. Decision:
 *      - any MALICIOUS  → block (unless --force)
 *      - any SUSPICIOUS → warn + prompt (unless --yes or --force)
 *      - all SAFE       → proceed
 *   6. Run real npm install with original flags
 */

import ora           from 'ora';
import { createInterface } from 'readline';
import { readFileSync }    from 'fs';
import { resolve }         from 'path';

import { scanMultiple, checkApiHealth } from './scanner-client.js';
import { passthroughToNpm }            from './npm.js';
import { getConfig }                   from './config.js';
import { saveHistory }                 from './status.js';
import { ui }                          from './ui.js';

export async function runInstall(args) {
  const config = await getConfig();

  ui.logo();

  // ── 1. Resolve packages ─────────────────────────────────
  let packages = resolvePackages(args);

  if (packages.length === 0) {
    // `npm install` with no args — install from package.json, skip scan
    ui.info('No packages specified — running npm install from package.json');
    return passthroughToNpm(['install', ...args.npmFlags]);
  }

  // ── 2. API health check ──────────────────────────────────
  const apiAlive = await checkApiHealth();

  if (!apiAlive) {
    ui.apiOffline(config.offlineFallthrough);
    if (config.offlineFallthrough) {
      return passthroughToNpm(['install', ...packages.map(p => p.spec), ...args.npmFlags]);
    }
    process.exit(1);
  }

  // ── 3. Scan all packages ─────────────────────────────────
  console.log(`  Scanning ${packages.length} package${packages.length > 1 ? 's' : ''}...\n`);

  // Show a spinner per package
  const spinners = packages.map(p => ({
    pkg    : p,
    spinner: ora({ text: ui.scanningText(p.name), indent: 2 }).start(),
  }));

  let results;
  try {
    // Fire all scans simultaneously
    const scanInputs = packages.map(p => ({ name: p.name, version: p.version }));
    results          = await scanMultiple(scanInputs);

    // Update each spinner with result
    for (let i = 0; i < results.length; i++) {
      const r = results[i];
      const s = spinners[i].spinner;

      if (r.verdict === 'malicious') {
        s.fail(`${packages[i].name} — ${chalk_verdict('MALICIOUS')}`);
      } else if (r.verdict === 'suspicious') {
        s.warn(`${packages[i].name} — ${chalk_verdict('SUSPICIOUS')}`);
      } else {
        s.succeed(`${packages[i].name} — ${chalk_verdict('SAFE')}`);
      }
    }
  } catch (err) {
    spinners.forEach(s => s.spinner.fail('Scan failed'));
    ui.error(err.message);

    if (config.offlineFallthrough) {
      ui.warn('Proceeding without scan (offlineFallthrough=true)');
      return passthroughToNpm(['install', ...packages.map(p=>p.spec), ...args.npmFlags]);
    }
    process.exit(1);
  }

  // ── 4. Display results ───────────────────────────────────
  if (packages.length > 1) {
    ui.summaryTable(results);
  } else {
    // Single package — show detail
    const r = results[0];
    ui.verdict(r);
    ui.hooks(r.install_hooks);
    ui.findings(r.findings);
  }

  // ── 5. Save to history ───────────────────────────────────
  await saveHistory(results);

  // ── 6. Decision gate ─────────────────────────────────────
  const malicious  = results.filter(r => r.verdict === 'malicious');
  const suspicious = results.filter(r => r.verdict === 'suspicious');

  if (malicious.length > 0 && !args.flags.force) {
    const names  = malicious.map(r => r.package).join(', ');
    const reason = malicious[0].findings?.[0]?.title || 'malicious behaviour detected';
    ui.blocked(names, reason);
    process.exit(1);
  }

  if (suspicious.length > 0 && !args.flags.force && !args.flags.yes) {
    ui.suspiciousWarning(results);
    const proceed = await promptUser(
      `  Continue installing suspicious package(s)? [y/N] `
    );
    if (!proceed) {
      ui.error('Install cancelled.');
      process.exit(1);
    }
  }

  // ── 7. Run real npm install ──────────────────────────────
  const safePackages = args.flags.force
    ? packages
    : results
        .filter(r => r.verdict !== 'malicious')
        .map(r => packages.find(p => p.name === r.package));

  const specs = safePackages.map(p => p.spec);
  ui.proceeding(specs);

  await passthroughToNpm(['install', ...specs, ...args.npmFlags]);
}

// ─────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────

/**
 * Parse packages from CLI args.
 * Each entry: { name, version, spec }
 *   spec = the original string to pass back to npm (e.g. "axios@1.6.0")
 */
function resolvePackages(args) {
  return args.packages.map(raw => {
    // Handle scoped packages: @org/pkg@version
    let name, version, spec;

    if (raw.startsWith('@')) {
      // scoped: @org/pkg or @org/pkg@1.0.0
      const atIdx = raw.indexOf('@', 1);
      if (atIdx > 0) {
        name    = raw.substring(0, atIdx);
        version = raw.substring(atIdx + 1);
      } else {
        name    = raw;
        version = 'latest';
      }
    } else {
      const atIdx = raw.indexOf('@');
      if (atIdx > 0) {
        name    = raw.substring(0, atIdx);
        version = raw.substring(atIdx + 1);
      } else {
        name    = raw;
        version = 'latest';
      }
    }

    return { name, version, spec: raw };
  });
}

function chalk_verdict(v) {
  const { default: chalk } = { default: { hex: (c) => (s) => s } };
  // Inline color since chalk is imported in ui.js
  const MAP = {
    MALICIOUS : '\x1b[38;2;255;71;87mMALICIOUS\x1b[0m',
    SUSPICIOUS: '\x1b[38;2;245;158;11mSUSPICIOUS\x1b[0m',
    SAFE      : '\x1b[38;2;16;185;129mSAFE\x1b[0m',
  };
  return MAP[v] || v;
}

function promptUser(question) {
  return new Promise(resolve => {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    rl.question(question, answer => {
      rl.close();
      resolve(answer.trim().toLowerCase() === 'y');
    });
  });
}
