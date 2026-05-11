/**
 * pg scan axios lodash
 * Scans packages and shows results but does NOT install them.
 * Useful for auditing before adopting a new dependency.
 */

import ora  from 'ora';
import { scanMultiple, checkApiHealth } from './scanner-client.js';
import { saveHistory }                  from './status.js';
import { ui }                           from './ui.js';

export async function runScanOnly(args) {
  ui.logo();

  if (args.packages.length === 0) {
    ui.error('Provide at least one package name: pg scan axios');
    process.exit(1);
  }

  const apiAlive = await checkApiHealth();
  if (!apiAlive) {
    ui.error('PackageGuard API is not reachable.');
    ui.info('Start it with: uvicorn scanner:app --reload --port 8000');
    process.exit(1);
  }

  const packages = args.packages.map(raw => {
    const at      = raw.startsWith('@') ? raw.indexOf('@', 1) : raw.indexOf('@');
    const name    = at > 0 ? raw.slice(0, at)  : raw;
    const version = at > 0 ? raw.slice(at + 1) : 'latest';
    return { name, version };
  });

  console.log(`  Scanning ${packages.length} package${packages.length > 1 ? 's' : ''}...\n`);

  const spinners = packages.map(p => ({
    name   : p.name,
    spinner: ora({ text: ui.scanningText(p.name), indent: 2 }).start(),
  }));

  let results;
  try {
    results = await scanMultiple(packages);
    results.forEach((r, i) => {
      const s = spinners[i].spinner;
      if (r.verdict === 'malicious')  s.fail(`${packages[i].name} — MALICIOUS (${r.risk_score}/100)`);
      else if (r.verdict === 'suspicious') s.warn(`${packages[i].name} — SUSPICIOUS (${r.risk_score}/100)`);
      else s.succeed(`${packages[i].name} — SAFE (${r.risk_score}/100)`);
    });
  } catch (err) {
    spinners.forEach(s => s.spinner.fail('Scan failed'));
    ui.error(err.message);
    process.exit(1);
  }

  // Detailed output
  for (const r of results) {
    ui.verdict(r);
    ui.hooks(r.install_hooks);
    ui.findings(r.findings);
    if (results.length > 1) ui.divider();
  }

  await saveHistory(results);

  // Exit code reflects worst verdict
  const worst = results.some(r => r.verdict === 'malicious') ? 2
              : results.some(r => r.verdict === 'suspicious') ? 1
              : 0;
  process.exit(worst);
}
