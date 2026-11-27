/**
 * In-memory duplicate submission guard.
 * Prevents accidental double-clicks or mobile network retries from generating
 * duplicate emails within a short TTL window.
 */

import { createHash } from 'node:crypto';

interface RecordEntry {
  expiresAt: number;
  status: 'in_flight' | 'completed';
}

const DEFAULT_TTL_MS = 10 * 60 * 1000; // 10 minutes
const records = new Map<string, RecordEntry>();

function pruneExpired(now: number) {
  for (const [key, value] of records.entries()) {
    if (value.expiresAt <= now) {
      records.delete(key);
    }
  }
}

export function buildSubmissionFingerprint(
  endpoint: string,
  idempotencyKey: string | undefined,
  stableParts: string[]
): string {
  const hash = createHash('sha256')
    .update(endpoint)
    .update('|')
    .update(idempotencyKey || stableParts.join('|').toLowerCase())
    .digest('hex');
  return `${endpoint}:${hash}`;
}

/**
 * Attempts to acquire a submission lock.
 * Returns `false` if this exact submission is already in flight or recently accepted.
 */
export function acquireSubmissionLock(
  fingerprint: string,
  ttlMs: number = DEFAULT_TTL_MS
): boolean {
  const now = Date.now();
  pruneExpired(now);

  const existing = records.get(fingerprint);
  if (existing && existing.expiresAt > now) {
    return false;
  }

  records.set(fingerprint, {
    status: 'in_flight',
    expiresAt: now + ttlMs,
  });
  return true;
}

export function markSubmissionCompleted(
  fingerprint: string,
  ttlMs: number = DEFAULT_TTL_MS
): void {
  records.set(fingerprint, {
    status: 'completed',
    expiresAt: Date.now() + ttlMs,
  });
}

/**
 * Releases the lock if delivery failed so the customer can immediately retry
 * without losing their typed form data.
 */
export function releaseSubmissionLock(fingerprint: string): void {
  records.delete(fingerprint);
}

export function resetIdempotencyStoreForTests(): void {
  records.clear();
}
