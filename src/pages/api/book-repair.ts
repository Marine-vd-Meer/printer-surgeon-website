import type { APIRoute } from 'astro';
import { bookRepairSchema, extractFieldErrors } from '@/lib/validation/enquirySchemas';
import { checkRateLimit, getClientIp } from '@/lib/security/rateLimit';
import { verifySpamProtection } from '@/lib/security/turnstile';
import {
  acquireSubmissionLock,
  buildSubmissionFingerprint,
  markSubmissionCompleted,
  releaseSubmissionLock,
} from '@/lib/security/idempotency';
import {
  buildBookRepairBusinessEmail,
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
  const rateLimit = checkRateLimit(`book-repair:${clientIp}`);
  if (!rateLimit.allowed) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: 'Too many repair enquiries submitted from this connection. Please wait a few minutes and try again.',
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

  // 2. Parse JSON safely
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return new Response(
      JSON.stringify({ ok: false, error: 'Invalid request payload. Please try submitting again.' }),
      { status: 400, headers: JSON_HEADERS }
    );
  }

  // 3. Server-side Zod validation
  const parsed = bookRepairSchema.safeParse(rawBody);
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

  // 4. Spam protection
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
  const fingerprint = buildSubmissionFingerprint('book-repair', data.idempotencyKey, [
    data.email,
    data.deviceCategory,
    data.makeAndModel,
    data.faultDescription.slice(0, 120),
  ]);

  if (!acquireSubmissionLock(fingerprint)) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: 'This repair enquiry was already submitted. Please start a new enquiry for another device.',
      }),
      { status: 409, headers: JSON_HEADERS }
    );
  }

  // 6. Build sanitized email templates & dispatch via Resend
  const businessEmail = buildBookRepairBusinessEmail(data);
  const customerAcknowledgement = buildCustomerAcknowledgementEmail({
    customerName: data.customerName,
    enquiryType: 'book-repair',
    referenceSummary: `${data.deviceCategory} — ${data.makeAndModel}`,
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
        error: result.error || 'We could not send your repair enquiry right now. Please try again.',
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
        'Thank you for contacting Printer Surgeon. Your repair enquiry has been submitted and our team will follow up with you as soon as possible. Please note that submitting an enquiry does not automatically confirm a booking.',
    }),
    { status: 200, headers: JSON_HEADERS }
  );
};
