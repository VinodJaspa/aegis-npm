/**
 * Parse CLI args into a structured object.
 *
 * Examples:
 *   pg install axios                  → { command:'install', packages:['axios'], flags:{} }
 *   pg i axios --save-dev             → { command:'i',       packages:['axios'], flags:{'save-dev':true} }
 *   pg install                        → { command:'install', packages:[],        flags:{} }  ← reads package.json
 *   pg scan axios lodash              → { command:'scan',    packages:['axios','lodash'] }
 *   pg setup --shell zsh              → { command:'setup',   flags:{shell:'zsh'} }
 */

import minimist from 'minimist';

export function parseArgs(argv) {
  const parsed = minimist(argv, {
    boolean: ['save', 'save-dev', 'save-optional', 'global', 'force',
              'yes', 'no-save', 'dry-run', 'verbose'],
    alias: {
      D: 'save-dev',
      S: 'save',
      g: 'global',
      v: 'verbose',
      y: 'yes',
    },
    '--': true,
  });

  const [command, ...rest] = parsed._;

  // Collect package names — everything that doesn't start with - and isn't a flag value
  const packages = rest.filter(r => !r.startsWith('-'));

  // Reconstruct npm flags to pass through later
  const npmFlags = argv
    .filter(a => a.startsWith('-'))
    .filter(a => !['--yes','-y','--no','-n','--force','--dry-run','--verbose','-v'].includes(a));

  return {
    command,
    packages,
    flags: parsed,
    npmFlags,
    raw: argv,
  };
}
