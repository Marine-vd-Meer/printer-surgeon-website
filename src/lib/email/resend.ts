import { Resend } from 'resend';
import { stripHeaderInjection } from '@/lib/security/sanitize';
import type { BuiltEmail } from '@/lib/email/templates';

export type DeliveryMode = 'live' | 'preview' | 'disabled';

export interface EmailEnvConfig {
  mode: DeliveryMode;
  apiKey: string;
  fromEmail: string;
  businessRecipientEmail: string;
  previewOverrideTo: string;
}

export interface SendEnquiryEmailsResult {
  ok: boolean;
  statusCode: number;
  providerMessageId?: string;
  customerAcknowledgementSent?: boolean;
  mode: DeliveryMode;
  error?: string;
}

export function readEmailEnvConfig(): EmailEnvConfig {
  const rawMode = (process.env.EMAIL_DELIVERY_MODE || 'disabled').trim().toLowerCase();
  const mode: DeliveryMode =
    rawMode === 'live' || rawMode === 'preview' ? rawMode : 'disabled';

  return {
    mode,
    apiKey: (process.env.RESEND_API_KEY || '').trim(),
    fromEmail: (process.env.RESEND_FROM_EMAIL || '').trim(),
    businessRecipientEmail: (process.env.BUSINESS_RECIPIENT_EMAIL || '').trim(),
    previewOverrideTo: (process.env.EMAIL_PREVIEW_OVERRIDE_TO || '').trim(),
  };
}

/**
 * Dispatches business notification + customer confirmation emails via Resend.
 *
 * CRITICAL GUARANTEES:
 * - Never simulates fake email success when unconfigured or disabled.
 * - Uses fixed server-configured recipient & verified sender (never an open relay).
 * - Sets Reply-To to the validated customer email address so Printer Surgeon can reply directly.
 * - Protects preview deployments from accidentally emailing customers or the live inbox.
 */
export async function sendEnquiryEmails(params: {
  businessEmail: BuiltEmail;
  customerAcknowledgement: BuiltEmail;
  customerReplyTo: string;
  env?: EmailEnvConfig;
}): Promise<SendEnquiryEmailsResult> {
  const env = params.env ?? readEmailEnvConfig();
  const safeReplyTo = stripHeaderInjection(params.customerReplyTo);

  if (env.mode === 'disabled') {
    return {
      ok: false,
      statusCode: 503,
      mode: 'disabled',
      error:
        'Online email delivery is not yet activated in this environment. Please contact Printer Surgeon directly or configure Resend credentials.',
    };
  }

  if (!env.apiKey || !env.fromEmail) {
    return {
      ok: false,
      statusCode: 503,
      mode: env.mode,
      error:
        'Email service configuration is incomplete on the server. Please try again later or contact Printer Surgeon directly.',
    };
  }

  // Preview safety guard: never send to real customers or production inbox from preview builds.
  if (env.mode === 'preview') {
    if (!env.previewOverrideTo) {
      return {
        ok: false,
        statusCode: 503,
        mode: 'preview',
        error:
          'Preview safety lock is active: email sending is paused on preview deployments unless EMAIL_PREVIEW_OVERRIDE_TO is configured.',
      };
    }

    const resend = new Resend(env.apiKey);
    const previewSend = await resend.emails.send({
      from: env.fromEmail,
      to: [env.previewOverrideTo],
      replyTo: safeReplyTo,
      subject: `[PREVIEW] ${stripHeaderInjection(params.businessEmail.subject)}`,
      html: params.businessEmail.html,
      text: params.businessEmail.text,
    });

    if (previewSend.error || !previewSend.data?.id) {
      return {
        ok: false,
        statusCode: 502,
        mode: 'preview',
        error: 'The email provider rejected the preview submission. Please verify Resend settings.',
      };
    }

    return {
      ok: true,
      statusCode: 200,
      mode: 'preview',
      providerMessageId: previewSend.data.id,
      customerAcknowledgementSent: false,
    };
  }

  // Live production delivery
  if (!env.businessRecipientEmail) {
    return {
      ok: false,
      statusCode: 503,
      mode: 'live',
      error:
        'Business recipient inbox is not configured on the server. Please contact Printer Surgeon directly.',
    };
  }

  const resend = new Resend(env.apiKey);

  // 1. Send notification to Printer Surgeon business inbox first (must succeed).
  const businessResult = await resend.emails.send({
    from: env.fromEmail,
    to: [env.businessRecipientEmail],
    replyTo: safeReplyTo,
    subject: stripHeaderInjection(params.businessEmail.subject),
    html: params.businessEmail.html,
    text: params.businessEmail.text,
  });

  if (businessResult.error || !businessResult.data?.id) {
    console.error('[Printer Surgeon Email] Business notification failed:', businessResult.error);
    return {
      ok: false,
      statusCode: 502,
      mode: 'live',
      error:
        'We could not submit your enquiry right now because our email service returned an error. Your message has been preserved — please try again shortly.',
    };
  }

  // 2. Send customer confirmation email (uses verified sender; never fails the recorded enquiry).
  let customerAcknowledgementSent = false;
  try {
    const customerResult = await resend.emails.send({
      from: env.fromEmail,
      to: [safeReplyTo],
      replyTo: env.businessRecipientEmail,
      subject: stripHeaderInjection(params.customerAcknowledgement.subject),
      html: params.customerAcknowledgement.html,
      text: params.customerAcknowledgement.text,
    });

    if (customerResult.error || !customerResult.data?.id) {
      console.warn(
        '[Printer Surgeon Email] Customer confirmation failed after business email succeeded:',
        customerResult.error
      );
    } else {
      customerAcknowledgementSent = true;
    }
  } catch (err) {
    console.warn('[Printer Surgeon Email] Customer confirmation threw exception:', err);
  }

  return {
    ok: true,
    statusCode: 200,
    mode: 'live',
    providerMessageId: businessResult.data.id,
    customerAcknowledgementSent,
  };
}
