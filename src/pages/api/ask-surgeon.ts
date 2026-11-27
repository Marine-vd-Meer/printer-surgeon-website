import type { APIRoute } from 'astro';
import { askSurgeonSchema, extractFieldErrors } from '@/lib/validation/enquirySchemas';
import { checkRateLimit, getClientIp } from '@/lib/security/rateLimit';
import { verifySpamProtection } from '@/lib/security/turnstile';
import {
  acquireSubmissionLock,
  buildSubmissionFingerprint,
  markSubmissionCompleted,
  releaseSubmissionLock,
} from '@/lib/security/idempotency';
import {
  buildAskSurgeonBusinessEmail,
  buildCustomerAcknowledgementEmail,
} from '@/lib/email/templates';
import { sendEnquiryEmails } from '@/lib/email/resend';

export const prerender = false;

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
};

export const POST: APIRoute = async ({ request }) => {
  const clientIp = getClientIp(request);

  // 1. Rate limiting
  const rateLimit = checkRateLimit(`ask-surgeon:${clientIp}`);
  if (!rateLimit.allowed) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: 'Too many enquiries submitted from this connection. Please wait a few minutes and try again.',
      }),
      {
        status: 429,
        headers: {
          ...JSON_HEADERS,
          'Retry-After': String(rateLimit.retryAfterSeconds),
        },
      }
    );
  }

  // 2. Parse JSON body safely
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return new Response(
      JSON.stringify({ ok: false, error: 'Invalid request payload. Please try submitting the form again.' }),
      { status: 400, headers: JSON_HEADERS }
    );
  }

  // 3. Server-side Zod validation
  const parsed = askSurgeonSchema.safeParse(rawBody);
  if (!parsed.success) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: 'Please check the highlighted fields and correct any errors.',
        fieldErrors: extractFieldErrors(parsed.error),
      }),
      { status: 400, headers: JSON_HEADERS }
    );
  }

  const data = parsed.data;

  // 4. Spam protection (honeypot + minimum fill time + optional Cloudflare Turnstile)
  const spamCheck = await verifySpamProtection({
    honeypot: data.website,
    startedAt: data.startedAt,
    turnstileToken: data.turnstileToken,
    clientIp,
    secretKey: process.env.TURNSTILE_SECRET_KEY,
  });

  if (!spamCheck.passed) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: spamCheck.userMessage || 'Unable to verify your submission. Please try again.',
      }),
      { status: 400, headers: JSON_HEADERS }
    );
  }

  // 5. Duplicate submission guard
  const fingerprint = buildSubmissionFingerprint('ask-surgeon', data.idempotencyKey, [
    data.email,
    data.subject,
    data.question.slice(0, 120),
  ]);

  if (!acquireSubmissionLock(fingerprint)) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: 'This enquiry was already submitted. If you have a new question, please start a fresh enquiry.',
      }),
      { status: 409, headers: JSON_HEADERS }
    );
  }

  // 6. Build sanitized templates & dispatch via Resend
  const businessEmail = buildAskSurgeonBusinessEmail(data);
  const customerAcknowledgement = buildCustomerAcknowledgementEmail({
    customerName: data.fullName,
    enquiryType: 'ask-surgeon',
    referenceSummary: `${data.deviceCategory} — ${data.subject}`,
  });

  const result = await sendEnquiryEmails({
    businessEmail,
    customerAcknowledgement,
    customerReplyTo: data.email,
  });

  if (!result.ok) {
    releaseSubmissionLock(fingerprint);
    return new Response(
      JSON.stringify({
        ok: false,
        error: result.error || 'We could not send your enquiry right now. Please try again.',
      }),
      { status: result.statusCode, headers: JSON_HEADERS }
    );
  }

  markSubmissionCompleted(fingerprint);

  return new Response(
    JSON.stringify({
      ok: true,
      accepted: true,
      message:
        'Thank you for contacting Printer Surgeon. We have received your enquiry and will get back to you as soon as possible.',
    }),
    { status: 200, headers: JSON_HEADERS }
  );
};
