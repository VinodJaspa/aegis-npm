/**
 * Terminal UI
 * All output goes through here so we can make it look good.
 */

import chalk from 'chalk';

// ─────────────────────────────────────────────────────────────
// THEME
// ─────────────────────────────────────────────────────────────
export const ui = {
  // ── core colors ──────────────────────────────────────────
  red    : chalk.hex('#ff4757'),
  amber  : chalk.hex('#f59e0b'),
  green  : chalk.hex('#10b981'),
  blue   : chalk.hex('#3b82f6'),
  purple : chalk.hex('#8b5cf6'),
  dim    : chalk.hex('#4a5568'),
  muted  : chalk.hex('#6b7a99'),
  white  : chalk.white,
  bold   : chalk.bold,

  // ── logo ─────────────────────────────────────────────────
  logo() {
    console.log('');
    console.log(
      chalk.hex('#ff4757').bold('  ⚡ PackageGuard') +
      chalk.hex('#6b7a99')('  npm supply-chain scanner')
    );
    console.log(chalk.hex('#1e2330')('  ' + '─'.repeat(42)));
    console.log('');
  },

  // ── scanning spinner label ────────────────────────────────
  scanningText(name) {
    return `Scanning ${chalk.white.bold(name)}`;
  },

  // ── verdict banner ────────────────────────────────────────
  verdict(result) {
    const { verdict, risk_score, package: pkg, version } = result;

    const [color, icon, bgColor] = {
      malicious : [chalk.hex('#ff4757'),  '✕', chalk.bgHex('#2a0f14')],
      suspicious: [chalk.hex('#f59e0b'),  '⚠', chalk.bgHex('#1f1500')],
      safe      : [chalk.hex('#10b981'),  '✓', chalk.bgHex('#041a10')],
    }[verdict] || [chalk.white, '?', chalk.bgBlack];

    const label = verdict.toUpperCase().padEnd(10);
    const score = `risk: ${risk_score}/100`;

    console.log('');
    console.log(
      bgColor(color.bold(`  ${icon} ${label} `)) +
      chalk.hex('#6b7a99')(` ${pkg}@${version}  `) +
      chalk.hex('#3a4560')(score)
    );
  },

  // ── findings list ─────────────────────────────────────────
  findings(findings) {
    if (!findings || findings.length === 0) return;

    console.log('');
    console.log(chalk.hex('#6b7a99')('  Findings:'));

    for (const f of findings) {
      const [dot, color] = f.severity === 'critical'
        ? ['●', chalk.hex('#ff4757')]
        : ['○', chalk.hex('#f59e0b')];

      console.log(`  ${color(dot)} ${chalk.white(f.title)}`);
      if (f.detail) {
        console.log(`    ${chalk.hex('#4a5568')(f.detail)}`);
      }
    }
  },

  // ── install hooks ─────────────────────────────────────────
  hooks(hooks) {
    if (!hooks || hooks.length === 0) return;

    console.log('');
    console.log(chalk.hex('#f59e0b')('  Install hooks detected:'));
    for (const h of hooks) {
      console.log(`  ${chalk.hex('#f59e0b')('↳')} ${chalk.hex('#6b7a99')(h.hook + ':')} ${chalk.white(h.command)}`);
    }
  },

  // ── summary table for multiple packages ──────────────────
  summaryTable(results) {
    const COL = [28, 8, 12, 10];
    const header = [
      'Package'.padEnd(COL[0]),
      'Version'.padEnd(COL[1]),
      'Verdict'.padEnd(COL[2]),
      'Risk'.padEnd(COL[3]),
    ];

    console.log('');
    console.log('  ' + chalk.hex('#3a4560')(header.join('  ')));
    console.log('  ' + chalk.hex('#1e2330')('─'.repeat(COL.reduce((a,b)=>a+b,0) + 6)));

    for (const r of results) {
      const [color] = {
        malicious : [chalk.hex('#ff4757')],
        suspicious: [chalk.hex('#f59e0b')],
        safe      : [chalk.hex('#10b981')],
      }[r.verdict] || [chalk.white];

      const name = (r.package || '?').padEnd(COL[0]);
      const ver  = (r.version  || '?').substring(0,7).padEnd(COL[1]);
      const verd = color(r.verdict.toUpperCase().padEnd(COL[2]));
      const risk = riskBar(r.risk_score || 0);

      console.log(`  ${chalk.white(name)}  ${chalk.hex('#4a5568')(ver)}  ${verd}  ${risk}`);
    }
    console.log('');
  },

  // ── block message ─────────────────────────────────────────
  blocked(packageName, reason) {
    console.log('');
    console.log(chalk.hex('#ff4757').bold('  ✕ INSTALL BLOCKED'));
    console.log(`  ${chalk.white(packageName)} was not installed.`);
    console.log(`  ${chalk.hex('#4a5568')(reason)}`);
    console.log('');
    console.log(
      `  To override: ` +
      chalk.hex('#3b82f6')(`pg install ${packageName} --force`)
    );
    console.log('');
  },

  // ── allowed message ──────────────────────────────────────
  proceeding(packages) {
    const names = packages.join(', ');
    console.log('');
    console.log(`  ${chalk.hex('#10b981')('✓')} Scan complete — proceeding with install`);
    console.log(`  ${chalk.hex('#4a5568')(names)}`);
    console.log('');
  },

  // ── warning before continuing ─────────────────────────────
  suspiciousWarning(results) {
    const suspicious = results.filter(r => r.verdict === 'suspicious');
    if (suspicious.length === 0) return;

    console.log('');
    console.log(chalk.hex('#f59e0b').bold('  ⚠  Suspicious packages detected:'));
    for (const r of suspicious) {
      console.log(`     ${chalk.white(r.package)} — ${chalk.hex('#f59e0b')(r.findings?.[0]?.title || 'check findings')}`);
    }
    console.log('');
  },

  // ── API offline warning ───────────────────────────────────
  apiOffline(fallthrough) {
    console.log('');
    if (fallthrough) {
      console.log(
        chalk.hex('#f59e0b')('  ⚠  PackageGuard API unreachable — ') +
        chalk.hex('#6b7a99')('installing without scan')
      );
    } else {
      console.log(chalk.hex('#ff4757')('  ✕  PackageGuard API unreachable — install blocked'));
      console.log(chalk.hex('#4a5568')('     Start the scanner:  uvicorn scanner:app --reload'));
    }
    console.log('');
  },

  // ── setup messages ────────────────────────────────────────
  setupSuccess(shell, rcFile) {
    console.log('');
    console.log(chalk.hex('#10b981').bold('  ✓ Shell integration installed'));
    console.log(`  Shell   : ${chalk.white(shell)}`);
    console.log(`  RC file : ${chalk.white(rcFile)}`);
    console.log('');
    console.log(`  Restart your terminal, then every`);
    console.log(`  ${chalk.white('npm install')} will automatically be scanned.`);
    console.log('');
  },

  info(msg)  { console.log(`  ${chalk.hex('#3b82f6')('ℹ')}  ${msg}`); },
  ok(msg)    { console.log(`  ${chalk.hex('#10b981')('✓')}  ${msg}`); },
  warn(msg)  { console.log(`  ${chalk.hex('#f59e0b')('⚠')}  ${msg}`); },
  error(msg) { console.log(`  ${chalk.hex('#ff4757')('✕')}  ${chalk.white(msg)}`); },

  divider() { console.log(chalk.hex('#1e2330')('  ' + '─'.repeat(42))); },
};

// ─────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────
function riskBar(score) {
  const filled = Math.round(score / 10);
  const empty  = 10 - filled;
  const color  = score > 60 ? chalk.hex('#ff4757')
               : score > 25 ? chalk.hex('#f59e0b')
                             : chalk.hex('#10b981');

  return color('█'.repeat(filled)) + chalk.hex('#1e2330')('░'.repeat(empty)) +
         chalk.hex('#4a5568')(` ${score}`);
}
