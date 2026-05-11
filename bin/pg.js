#!/usr/bin/env node
/**
 * packageguard — entry point
 * Usage:
 *   pg install axios
 *   pg i axios lodash express
 *   pg setup          ← installs shell alias so `npm i` is intercepted
 *   pg scan axios     ← scan only, don't install
 *   pg status         ← show last N scan results
 *   pg config         ← show/set config (API URL, block mode, etc.)
 */

import { parseArgs }    from '../src/args.js';
import { runInstall }   from '../src/install.js';
import { runScanOnly }  from '../src/scan.js';
import { runSetup }     from '../src/setup.js';
import { showStatus }   from '../src/status.js';
import { runConfig }    from '../src/config.js';
import { ensureConsent } from '../src/consent.js';
import { ui }           from '../src/ui.js';

// Check consent on first run
await ensureConsent();

const args = parseArgs(process.argv.slice(2));

switch (args.command) {
  case 'install':
  case 'i':
  case 'add':
    await runInstall(args);
    break;

  case 'scan':
    await runScanOnly(args);
    break;

  case 'setup':
    await runSetup(args);
    break;

  case 'status':
    await showStatus(args);
    break;

  case 'config':
    await runConfig(args);
    break;

  default:
    const { passthroughToNpm } = await import('../src/npm.js');
    await passthroughToNpm(process.argv.slice(2));
    break;
}