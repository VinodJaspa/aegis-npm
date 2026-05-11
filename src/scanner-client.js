/**
 * Scanner API client
 * Handles: submit scan → poll → return result
 */

import fetch     from 'node-fetch';
import { getConfig } from './config.js';

const POLL_INTERVAL_MS = 800;
const POLL_TIMEOUT_MS  = 60_000;

// ─────────────────────────────────────────────────────────────
// SUBMIT
// ─────────────────────────────────────────────────────────────
export async function submitScan(packageName, version = 'latest') {
  const { apiUrl } = await getConfig();

  const res = await fetch(`${apiUrl}/scan/package`, {
    method : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body   : JSON.stringify({ name: packageName, version }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API error ${res.status}: ${text}`);
  }

  return res.json();   // { scan_id, status, package }
}

// ─────────────────────────────────────────────────────────────
// SUBMIT MANIFEST (package.json or package-lock.json)
// ─────────────────────────────────────────────────────────────
export async function submitManifest(content, type = 'package.json') {
  const { apiUrl } = await getConfig();

  const res = await fetch(`${apiUrl}/scan/manifest`, {
    method : 'POST',
    headers: { 'Content-Type': 'application/json' },
    body   : JSON.stringify({ content, type }),
  });

  if (!res.ok) throw new Error(`API error ${res.status}`);
  return res.json();   // { total, scans: [{scan_id, package}] }
}

// ─────────────────────────────────────────────────────────────
// POLL — wait until scan is done
// ─────────────────────────────────────────────────────────────
export async function pollScan(scanId) {
  const { apiUrl } = await getConfig();
  const deadline   = Date.now() + POLL_TIMEOUT_MS;

  while (Date.now() < deadline) {
    const res = await fetch(`${apiUrl}/scan/${scanId}`);
    if (!res.ok) throw new Error(`Poll error ${res.status}`);

    const data = await res.json();

    if (data.status === 'done')  return data;
    if (data.status === 'error') throw new Error(`Scan error: ${data.error}`);

    await sleep(POLL_INTERVAL_MS);
  }

  throw new Error(`Scan timed out after ${POLL_TIMEOUT_MS / 1000}s`);
}

// ─────────────────────────────────────────────────────────────
// SCAN + POLL combined — most callers use this
// ─────────────────────────────────────────────────────────────
export async function scanAndWait(packageName, version = 'latest') {
  const { scan_id } = await submitScan(packageName, version);
  return pollScan(scan_id);
}

// ─────────────────────────────────────────────────────────────
// SCAN MULTIPLE in parallel
// ─────────────────────────────────────────────────────────────
export async function scanMultiple(packages) {
  // Submit all at once
  const submissions = await Promise.all(
    packages.map(({ name, version }) => submitScan(name, version || 'latest'))
  );

  // Poll all in parallel
  const results = await Promise.all(
    submissions.map(({ scan_id }) => pollScan(scan_id))
  );

  return results;
}

// ─────────────────────────────────────────────────────────────
// OFFLINE CHECK — is the API reachable?
// ─────────────────────────────────────────────────────────────
export async function checkApiHealth() {
  const { apiUrl } = await getConfig();
  try {
    const res = await fetch(`${apiUrl}/health`, { signal: AbortSignal.timeout(3000) });
    return res.ok;
  } catch {
    return false;
  }
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
