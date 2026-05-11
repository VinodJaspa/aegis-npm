/**
 * consent.js — Handle user consent for research data collection
 */

import chalk from 'chalk';
import readline from 'readline';
import { hasConsent, setConsent, setGitHubUsername } from './telemetry.js';

/**
 * Prompt user for consent
 */
async function promptConsent() {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });

    console.log(chalk.cyan('\n╔═══════════════════════════════════════════════════════════╗'));
    console.log(chalk.cyan('║') + chalk.bold('          PackageGuard Research Project              ') + chalk.cyan('║'));
    console.log(chalk.cyan('╚═══════════════════════════════════════════════════════════╝\n'));

    console.log(chalk.yellow('This tool is part of a research project studying npm package security.\n'));
    
    console.log('We collect ' + chalk.bold('anonymous usage data') + ' including:');
    console.log('  • Packages you scan/install (name + version)');
    console.log('  • Scan results (malicious/safe)');
    console.log('  • System info (Node version, platform)');
    console.log('  • Optional: GitHub username (hashed for privacy)\n');

    console.log(chalk.green('Your data will be:'));
    console.log('  ✓ Anonymized (random user ID)');
    console.log('  ✓ Used only for academic research');
    console.log('  ✓ Never sold or shared with third parties');
    console.log('  ✓ Published only as aggregate statistics\n');

    console.log(chalk.gray('Read full privacy policy: https://github.com/yourname/packageguard/PRIVACY.md\n'));

    rl.question(chalk.bold('Do you consent to anonymous data collection? (yes/no): '), (answer) => {
      const consent = answer.toLowerCase().trim() === 'yes' || answer.toLowerCase().trim() === 'y';
      rl.close();
      resolve(consent);
    });
  });
}

/**
 * Prompt for GitHub username (optional)
 */
async function promptGitHubUsername() {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });

    console.log(chalk.cyan('\n[Optional] Provide your GitHub username for richer research insights.'));
    console.log(chalk.gray('This will be hashed before storage. Press Enter to skip.\n'));

    rl.question('GitHub username (optional): ', (username) => {
      rl.close();
      resolve(username.trim() || null);
    });
  });
}

/**
 * Run consent flow on first use
 */
export async function ensureConsent() {
  // Check if already asked
  if (hasConsent() !== undefined) {
    return hasConsent();
  }

  // First-time setup
  const consent = await promptConsent();
  setConsent(consent);

  if (consent) {
    console.log(chalk.green('\n✓ Thank you! Data collection enabled for research.'));
    
    // Optional: ask for GitHub username
    const username = await promptGitHubUsername();
    if (username) {
      setGitHubUsername(username);
      console.log(chalk.green('✓ GitHub username saved (hashed).'));
    }
    
    console.log(chalk.gray('\nYou can change this anytime with: pg config\n'));
  } else {
    console.log(chalk.yellow('\n⚠ Data collection disabled. PackageGuard will still work normally.'));
    console.log(chalk.gray('You can enable it later with: pg config\n'));
  }

  return consent;
}