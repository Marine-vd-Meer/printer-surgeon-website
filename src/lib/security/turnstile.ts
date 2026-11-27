/**
 * Server-side Cloudflare Turnstile verification + honeypot / timing bot checks.
 */

export interface SpamCheckResult {
  passed: boolean;
  reason?: 'honeypot' | 'too_fast' | 'turnstile_missing' | 'turnstile_failed';
  userMessage?: string;
}

const MIN_HUMAN_FILL_MS = 1200;

export async function verifySpamProtection(params: {
  honeypot?: string;
  startedAt?: number;
  turnstileToken?: string;
  clientIp: string;
  secretKey?: string;
}): Promise<SpamCheckResult> {
  // 1. Honeypot trap: bots commonly populate hidden "website" fields.
  if (params.honeypot && params.honeypot.trim().length > 0) {
    return {
      passed: false,
      reason: 'honeypot',
      userMessage: 'Unable to process your submission. Please try again.',
    };
  }

  // 2. Minimum form fill duration check (catches instant script POSTs).
  if (typeof params.startedAt === 'number') {
    const elapsed = Date.now() - params.startedAt;
    if (elapsed >= 0 && elapsed < MIN_HUMAN_FILL_MS) {
      return {
        passed: false,
        reason: 'too_fast',
        userMessage: 'Please review your enquiry details and try submitting again.',
      };
    }
  }

  // 3. Cloudflare Turnstile verification (active whenever TURNSTILE_SECRET_KEY is configured).
  const secretKey = params.secretKey?.trim();
  if (!secretKey) {
    return { passed: true };
  }

  const token = params.turnstileToken?.trim();
  if (!token) {
    return {
      passed: false,
      reason: 'turnstile_missing',
      userMessage: 'Please complete the security verification check before submitting.',
    };
  }

  try {
    const body = new URLSearchParams({
      secret: secretKey,
      response: token,
    });
    if (params.clientIp && params.clientIp !== 'unknown') {
      body.set('remoteip', params.clientIp);
    }

    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });

    if (!response.ok) {
      return {
        passed: false,
        reason: 'turnstile_failed',
        userMessage: 'Security verification could not be completed. Please retry in a moment.',
      };
    }

    const data = (await response.json()) as { success?: boolean };
    if (!data.success) {
      return {
        passed: false,
        reason: 'turnstile_failed',
        userMessage: 'Security verification expired or failed. Please refresh the check and try again.',
      };
    }

    return { passed: true };
  } catch {
    return {
      passed: false,
      reason: 'turnstile_failed',
      userMessage: 'Security verification service was temporarily unreachable. Please retry.',
    };
  }
}
