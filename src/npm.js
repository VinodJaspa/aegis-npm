/**
 * npm passthrough
 * Finds the real npm binary and spawns it with the given args.
 * This is what runs after a successful scan.
 */

import { spawn }     from 'child_process';
import { execSync }  from 'child_process';

/**
 * Run the real npm with given args and inherit stdio.
 * Returns a promise that resolves with the exit code.
 */
export function passthroughToNpm(args) {
  return new Promise((resolve, reject) => {
    const npmBin = findRealNpm();

    const child = spawn(npmBin, args, {
      stdio: 'inherit',    // show npm's output directly in terminal
      env  : process.env,
    });

    child.on('close', code => {
      if (code === 0) {
        resolve(code);
      } else {
        // Don't throw — just exit with same code npm used
        process.exit(code);
      }
    });

    child.on('error', err => {
      reject(new Error(`Failed to run npm: ${err.message}`));
    });
  });
}

/**
 * Find the real npm binary, skipping our own wrapper if it was aliased.
 *
 * Strategy:
 *   1. Check PG_REAL_NPM env var (set by shell alias)
 *   2. Try `which npm` and skip any path containing "packageguard"
 *   3. Fall back to common locations
 */
function findRealNpm() {
  // Shell alias sets this so we always know the real path
  if (process.env.PG_REAL_NPM) {
    return process.env.PG_REAL_NPM;
  }

  try {
    // `which -a npm` lists all npm binaries in PATH order
    const allNpm = execSync('which -a npm 2>/dev/null || where npm 2>NUL', {
      encoding: 'utf8',
    })
      .trim()
      .split('\n')
      .map(p => p.trim())
      .filter(p => p && !p.includes('packageguard') && !p.includes('pg'));

    if (allNpm.length > 0) return allNpm[0];
  } catch {}

  // Common fallback locations
  const fallbacks = [
    '/usr/local/bin/npm',
    '/usr/bin/npm',
    process.execPath.replace('node', 'npm'),  // same dir as node
  ];

  for (const f of fallbacks) {
    try {
      execSync(`test -f "${f}"`, { stdio: 'ignore' });
      return f;
    } catch {}
  }

  return 'npm';  // last resort — let the shell figure it out
}
