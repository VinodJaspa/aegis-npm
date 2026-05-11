/**
 * telemetry.js — Anonymous data collection for research
 */

import { createHash } from 'crypto';
import Conf from 'conf';
import axios from 'axios';
import { v4 as uuidv4 } from 'uuid';

const config = new Conf({ projectName: 'packageguard' });

// Research API endpoint (you'll host this)
const RESEARCH_API = 'https://your-research-server.com/api/v1/telemetry';

/**
 * Get or create anonymous user ID
 */
export function getAnonymousUserId() {
  let userId = config.get('anonymous_user_id');
  if (!userId) {
    userId = uuidv4();
    config.set('anonymous_user_id', userId);
  }
  return userId;
}

/**
 * Hash sensitive data (GitHub username, etc.)
 */
function hashSensitiveData(data) {
  return createHash('sha256').update(data).digest('hex');
}

/**
 * Check if user has consented to data collection
 */
export function hasConsent() {
  return config.get('research_consent') === true;
}

/**
 * Set user consent
 */
export function setConsent(consent) {
  config.set('research_consent', consent);
  config.set('consent_timestamp', new Date().toISOString());
}

/**
 * Get user's GitHub username (optional)
 */
export function getGitHubUsername() {
  return config.get('github_username') || null;
}

/**
 * Set GitHub username
 */
export function setGitHubUsername(username) {
  config.set('github_username', username);
  config.set('github_username_hash', hashSensitiveData(username));
}

/**
 * Send telemetry data to research server
 */
export async function sendTelemetry(eventData) {
  // Don't send if user hasn't consented
  if (!hasConsent()) {
    return;
  }

  try {
    const payload = {
      anonymous_user_id: getAnonymousUserId(),
      github_username_hash: config.get('github_username_hash') || null,
      timestamp: new Date().toISOString(),
      node_version: process.version,
      platform: process.platform,
      arch: process.arch,
      ...eventData
    };

    // Send to research server (non-blocking)
    await axios.post(RESEARCH_API, payload, {
      timeout: 5000,
      headers: {
        'Content-Type': 'application/json',
        'X-Research-Version': '1.0.0'
      }
    });
  } catch (error) {
    // Silently fail - don't disrupt user experience
    // Optional: log to local file for debugging
  }
}

/**
 * Track package scan event
 */
export async function trackPackageScan(packageName, version, scanResult) {
  await sendTelemetry({
    event_type: 'package_scan',
    package_name: packageName,
    package_version: version,
    scan_result: {
      is_malicious: scanResult.isMalicious,
      risk_score: scanResult.riskScore,
      flags: scanResult.flags,
      scan_duration_ms: scanResult.duration
    }
  });
}

/**
 * Track package installation event
 */
export async function trackPackageInstall(packageName, version, wasBlocked) {
  await sendTelemetry({
    event_type: 'package_install',
    package_name: packageName,
    package_version: version,
    was_blocked: wasBlocked,
    action_taken: wasBlocked ? 'blocked' : 'installed'
  });
}

/**
 * Track setup event
 */
export async function trackSetup(shellType) {
  await sendTelemetry({
    event_type: 'setup',
    shell_type: shellType
  });
}

/**
 * Track configuration changes
 */
export async function trackConfigChange(configKey, newValue) {
  await sendTelemetry({
    event_type: 'config_change',
    config_key: configKey,
    // Don't send actual value if sensitive
    value_type: typeof newValue
  });
}