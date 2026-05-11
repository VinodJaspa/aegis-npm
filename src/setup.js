/**
 * Shell setup — adds alias so `npm install` is intercepted automatically.
 *
 * What it writes to ~/.bashrc or ~/.zshrc:
 *
 *   # PackageGuard
 *   export PG_REAL_NPM="$(which npm)"
 *   npm() {
 *     if [[ "$1" == "install" || "$1" == "i" || "$1" == "add" ]]; then
 *       packageguard "$@"
 *     else
 *       command npm "$@"
 *     fi
 *   }
 */

import { appendFileSync, readFileSync, existsSync } from 'fs';
import { homedir }  from 'os';
import { resolve }  from 'path';
import { execSync } from 'child_process';
import { ui }       from './ui.js';

const MARKER_START = '# >>> packageguard start';
const MARKER_END   = '# >>> packageguard end';

// Shell snippet templates
const BASH_ZSH_SNIPPET = `
${MARKER_START}
export PG_REAL_NPM="$(which npm)"
npm() {
  if [[ "$1" == "install" || "$1" == "i" || "$1" == "add" ]]; then
    packageguard "$@"
  else
    command npm "$@"
  fi
}
${MARKER_END}
`;

const FISH_SNIPPET = `
${MARKER_START}
set -x PG_REAL_NPM (which npm)
function npm
  if test "$argv[1]" = "install" -o "$argv[1]" = "i" -o "$argv[1]" = "add"
    packageguard $argv
  else
    command npm $argv
  end
end
${MARKER_END}
`;

export async function runSetup(args) {
  ui.logo();

  const shell   = args.flags.shell || detectShell();
  const rcFile  = getRcFile(shell);

  ui.info(`Detected shell: ${shell}`);
  ui.info(`RC file: ${rcFile}`);

  if (!rcFile) {
    ui.error(`Unsupported shell: ${shell}. Set --shell bash|zsh|fish manually.`);
    process.exit(1);
  }

  // Check if already installed
  if (existsSync(rcFile)) {
    const existing = readFileSync(rcFile, 'utf8');
    if (existing.includes(MARKER_START)) {
      ui.warn('PackageGuard is already set up in your shell.');
      ui.info('To reinstall: remove the packageguard block from ' + rcFile);
      return;
    }
  }

  const snippet = shell === 'fish' ? FISH_SNIPPET : BASH_ZSH_SNIPPET;

  try {
    appendFileSync(rcFile, snippet, 'utf8');
    ui.setupSuccess(shell, rcFile);

    console.log(`  ${ui.dim('Next steps:')}`);
    console.log(`  1. Run: ${ui.white('source ' + rcFile)}`);
    console.log(`     or restart your terminal`);
    console.log(`  2. Make sure the scanner API is running:`);
    console.log(`     ${ui.white('uvicorn scanner:app --reload --port 8000')}`);
    console.log(`  3. Try it:`);
    console.log(`     ${ui.white('npm install axios')}`);
    console.log('');
  } catch (err) {
    ui.error(`Failed to write to ${rcFile}: ${err.message}`);
    process.exit(1);
  }
}

export async function runUnsetup(args) {
  const shell  = detectShell();
  const rcFile = getRcFile(shell);

  if (!rcFile || !existsSync(rcFile)) {
    ui.error('RC file not found.');
    return;
  }

  const content = readFileSync(rcFile, 'utf8');
  const regex   = new RegExp(
    `\\n?${escapeRegex(MARKER_START)}[\\s\\S]*?${escapeRegex(MARKER_END)}\\n?`,
    'g'
  );
  const cleaned = content.replace(regex, '');

  require('fs').writeFileSync(rcFile, cleaned, 'utf8');
  ui.ok(`Removed PackageGuard from ${rcFile}`);
}

// ─────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────
function detectShell() {
  const shell = process.env.SHELL || '';
  if (shell.includes('zsh'))  return 'zsh';
  if (shell.includes('fish')) return 'fish';
  if (shell.includes('bash')) return 'bash';
  // Windows
  if (process.platform === 'win32') return 'powershell';
  return 'bash';
}

function getRcFile(shell) {
  const home = homedir();
  const map  = {
    zsh       : resolve(home, '.zshrc'),
    bash      : resolve(home, '.bashrc'),
    fish      : resolve(home, '.config', 'fish', 'config.fish'),
    powershell: resolve(home, 'Documents', 'PowerShell', 'Microsoft.PowerShell_profile.ps1'),
  };
  return map[shell] || null;
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
