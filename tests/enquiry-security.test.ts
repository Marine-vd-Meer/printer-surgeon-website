import { beforeEach, describe, expect, it } from 'vitest';
import {
  askSurgeonSchema,
  bookRepairSchema,
} from '@/lib/validation/enquirySchemas';
import { escapeHtml, stripHeaderInjection } from '@/lib/security/sanitize';
import { checkRateLimit, resetRateLimitStoreForTests } from '@/lib/security/rateLimit';
import {
  acquireSubmissionLock,
  buildSubmissionFingerprint,
  markSubmissionCompleted,
  releaseSubmissionLock,
  resetIdempotencyStoreForTests,
} from '@/lib/security/idempotency';
import { verifySpamProtection } from '@/lib/security/turnstile';
import {
  buildAskSurgeonBusinessEmail,
  buildBookRepairBusinessEmail,
  buildCustomerAcknowledgementEmail,
} from '@/lib/email/templates';
import { sendEnquiryEmails } from '@/lib/email/resend';

describe('Enquiry validation & sanitization', () => {
  it('accepts a valid Ask the Surgeon submission', () => {
    const res = askSurgeonSchema.safeParse({
      fullName: 'Pieter Botha',
      email: 'pieter@example.co.za',
      contactNumber: '082 555 1234',
      deviceCategory: 'Printer',
      makeAndModel: 'HP LaserJet Pro M404dn',
      subject: 'Paper jam at fuser exit',
      question: 'Every third page stops near the back exit roller with an error message.',
      idempotencyKey: '12345678-aaaa-bbbb-cccc-1234567890ab',
    });
    expect(res.success).toBe(true);
  });

  it('rejects email header injection attempts with CR/LF', () => {
    const res = askSurgeonSchema.safeParse({
      fullName: 'Attacker',
      email: 'user@example.com\r\nBcc: victim@example.com',
      deviceCategory: 'Printer',
      subject: 'Hello\nCc: spam@example.com',
      question: 'Testing injection payload length is over ten characters.',
    });
    expect(res.success).toBe(false);
    expect(stripHeaderInjection('Test\r\nBcc: evil@test.com')).toBe('Test Bcc: evil@test.com');
  });

  it('rejects missing required fields and excessive lengths on Book a Repair', () => {
    const res = bookRepairSchema.safeParse({
      customerName: 'A',
      contactNumber: '12',
      email: 'not-an-email',
      deviceCategory: 'Printer',
      makeAndModel: '',
      faultDescription: 'Short',
    });
    expect(res.success).toBe(false);
  });

  it('escapes HTML tags safely in email templates', () => {
    const escaped = escapeHtml('<script>alert("xss")</script>');
    expect(escaped).toBe('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;');

    const askEmail = buildAskSurgeonBusinessEmail({
      fullName: '<b>Jane</b>',
      email: 'jane@example.co.za',
      contactNumber: '',
      deviceCategory: 'Laptop',
      makeAndModel: 'Dell XPS',
      subject: 'Screen flicker',
      question: 'Test <img src=x onerror=alert(1)> problem details here.',
      website: '',
      turnstileToken: '',
      idempotencyKey: 'abcd1234',
    });

    expect(askEmail.subject).toBe('New Website Enquiry | <b>Jane</b> | Screen flicker');
    expect(askEmail.html).not.toContain('<img src=x');
    expect(askEmail.html).toContain('&lt;img src=x onerror=alert(1)&gt;');
  });

  it('uses distinct subjects for Ask the Surgeon vs Book a Repair and includes brand scripture in customer receipt', () => {
    const repairEmail = buildBookRepairBusinessEmail({
      customerName: 'Thabo Mokoena',
      contactNumber: '083 123 4567',
      email: 'thabo@example.co.za',
      deviceCategory: 'Printer',
      makeAndModel: 'Brother HL-L2350DW',
      faultDescription: 'Printer powers on but feeds blank pages intermittently.',
      website: '',
      turnstileToken: '',
      idempotencyKey: 'key-12345678',
    });
    expect(repairEmail.subject).toBe(
      'New Repair Enquiry | Thabo Mokoena | Printer — Brother HL-L2350DW'
    );

    const receipt = buildCustomerAcknowledgementEmail({
      customerName: 'Thabo Mokoena',
      enquiryType: 'book-repair',
      referenceSummary: 'Printer — Brother HL-L2350DW',
    });
    expect(receipt.html).toContain('The Old Made New');
    expect(receipt.html).toContain('2 Cor 5:17');
    expect(receipt.text).toContain('does not automatically confirm');
  });
});

describe('Security guards: rate limit, idempotency, spam protection, delivery modes', () => {
  beforeEach(() => {
    resetRateLimitStoreForTests();
    resetIdempotencyStoreForTests();
  });

  it('enforces per-IP rate limiting', () => {
    const now = Date.now();
    for (let i = 0; i < 5; i++) {
      expect(checkRateLimit('ip:1.2.3.4', { now }).allowed).toBe(true);
    }
    const blocked = checkRateLimit('ip:1.2.3.4', { now });
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });

  it('prevents duplicate submissions and releases lock on failure', () => {
    const fp = buildSubmissionFingerprint('ask-surgeon', 'unique-key-12345', ['a@b.com']);
    expect(acquireSubmissionLock(fp)).toBe(true);
    expect(acquireSubmissionLock(fp)).toBe(false);
    releaseSubmissionLock(fp);
    expect(acquireSubmissionLock(fp)).toBe(true);
    markSubmissionCompleted(fp);
    expect(acquireSubmissionLock(fp)).toBe(false);
  });

  it('blocks honeypot, instant bot submits, and missing Turnstile when secret is set', async () => {
    const honeypot = await verifySpamProtection({
      honeypot: 'http://spam.example',
      clientIp: '1.2.3.4',
    });
    expect(honeypot.passed).toBe(false);
    expect(honeypot.reason).toBe('honeypot');

    const tooFast = await verifySpamProtection({
      startedAt: Date.now() - 100,
      clientIp: '1.2.3.4',
    });
    expect(tooFast.passed).toBe(false);
    expect(tooFast.reason).toBe('too_fast');

    const missingTurnstile = await verifySpamProtection({
      startedAt: Date.now() - 5000,
      turnstileToken: '',
      clientIp: '1.2.3.4',
      secretKey: 'test-secret-key',
    });
    expect(missingTurnstile.passed).toBe(false);
    expect(missingTurnstile.reason).toBe('turnstile_missing');
  });

  it('never simulates fake email success when disabled or locked in preview mode', async () => {
    const dummy = { subject: 'Test', html: '<p>Hi</p>', text: 'Hi' };

    const disabledRes = await sendEnquiryEmails({
      businessEmail: dummy,
      customerAcknowledgement: dummy,
      customerReplyTo: 'customer@example.com',
      env: {
        mode: 'disabled',
        apiKey: '',
        fromEmail: '',
        businessRecipientEmail: '',
        previewOverrideTo: '',
      },
    });
    expect(disabledRes.ok).toBe(false);
    expect(disabledRes.statusCode).toBe(503);

    const previewLockedRes = await sendEnquiryEmails({
      businessEmail: dummy,
      customerAcknowledgement: dummy,
      customerReplyTo: 'customer@example.com',
      env: {
        mode: 'preview',
        apiKey: 're_test_123',
        fromEmail: 'Printer Surgeon <enquiries@printersurgeon.co.za>',
        businessRecipientEmail: 'info@printersurgeon.co.za',
        previewOverrideTo: '',
      },
    });
    expect(previewLockedRes.ok).toBe(false);
    expect(previewLockedRes.statusCode).toBe(503);
  });
});
