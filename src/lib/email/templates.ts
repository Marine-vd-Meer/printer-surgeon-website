import { BUSINESS, getFullAddress } from '@/config/business';
import {
  escapeHtml,
  formatMultilineHtml,
  formatSastTimestamp,
  stripHeaderInjection,
} from '@/lib/security/sanitize';
import type { AskSurgeonInput, BookRepairInput } from '@/lib/validation/enquirySchemas';

export interface BuiltEmail {
  subject: string;
  html: string;
  text: string;
}

function buildContactFooterLines(): { html: string; text: string } {
  const address = getFullAddress();
  const htmlRows: string[] = [
    `<strong>Address:</strong> ${escapeHtml(address)} (${escapeHtml(BUSINESS.location.entranceNote)})`,
  ];
  const textRows: string[] = [
    `Address: ${address} (${BUSINESS.location.entranceNote})`,
  ];

  if (BUSINESS.contact.phoneDisplay) {
    htmlRows.push(`<strong>Telephone:</strong> ${escapeHtml(BUSINESS.contact.phoneDisplay)}`);
    textRows.push(`Telephone: ${BUSINESS.contact.phoneDisplay}`);
  }
  if (BUSINESS.contact.whatsappDisplay) {
    htmlRows.push(`<strong>WhatsApp:</strong> ${escapeHtml(BUSINESS.contact.whatsappDisplay)}`);
    textRows.push(`WhatsApp: ${BUSINESS.contact.whatsappDisplay}`);
  }
  if (BUSINESS.contact.publicEmail) {
    htmlRows.push(`<strong>Email:</strong> ${escapeHtml(BUSINESS.contact.publicEmail)}`);
    textRows.push(`Email: ${BUSINESS.contact.publicEmail}`);
  }

  return {
    html: htmlRows.join('<br />'),
    text: textRows.join('\n'),
  };
}

function wrapBrandedEmail(params: {
  eyebrow: string;
  heading: string;
  bodyHtml: string;
}): string {
  return `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:0;background-color:#091D32;font-family:Arial,Helvetica,sans-serif;color:#091D32;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#091D32;padding:28px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background-color:#FFFFFF;border-radius:12px;overflow:hidden;border:1px solid #173651;">
            <tr>
              <td style="background-color:#091D32;padding:24px 28px;border-bottom:3px solid #56CFFF;">
                <p style="margin:0 0 6px 0;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#56CFFF;font-weight:bold;">
                  ${escapeHtml(params.eyebrow)}
                </p>
                <h1 style="margin:0;font-size:22px;line-height:1.25;color:#FFFFFF;">
                  ${escapeHtml(params.heading)}
                </h1>
              </td>
            </tr>
            <tr>
              <td style="padding:28px;font-size:15px;line-height:1.65;color:#1E354D;">
                ${params.bodyHtml}
              </td>
            </tr>
            <tr>
              <td style="background-color:#061322;padding:20px 28px;color:#B8CBDC;font-size:12px;line-height:1.6;">
                <p style="margin:0 0 6px 0;color:#56CFFF;font-weight:bold;letter-spacing:1.4px;text-transform:uppercase;">
                  ${escapeHtml(BUSINESS.name)} &mdash; ${escapeHtml(BUSINESS.slogan)}
                </p>
                <p style="margin:0;color:#89A5BE;letter-spacing:1.2px;text-transform:uppercase;font-size:11px;">
                  ${escapeHtml(BUSINESS.philosophy)} &middot; ${escapeHtml(BUSINESS.bibleReference)}
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export function buildAskSurgeonBusinessEmail(
  data: AskSurgeonInput,
  submittedAt: Date = new Date()
): BuiltEmail {
  const safeName = stripHeaderInjection(data.fullName);
  const safeSubject = stripHeaderInjection(data.subject);
  const timestamp = formatSastTimestamp(submittedAt);

  const subject = `New Website Enquiry | ${safeName} | ${safeSubject}`;

  const contactDisplay = data.contactNumber || 'Not provided';
  const modelDisplay = data.makeAndModel || 'Not provided';

  const bodyHtml = `
    <p style="margin:0 0 18px 0;">A visitor submitted a new enquiry via <strong>Ask the Surgeon</strong> on the Printer Surgeon website. Reply directly to this email to respond to the customer.</p>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="8" style="border-collapse:collapse;background:#F3F7FB;border:1px solid #D4E2EE;border-radius:8px;margin-bottom:20px;font-size:14px;">
      <tr><td style="font-weight:bold;width:165px;border-bottom:1px solid #D4E2EE;">Customer Name</td><td style="border-bottom:1px solid #D4E2EE;">${escapeHtml(data.fullName)}</td></tr>
      <tr><td style="font-weight:bold;border-bottom:1px solid #D4E2EE;">Email Address</td><td style="border-bottom:1px solid #D4E2EE;"><a href="mailto:${escapeHtml(data.email)}" style="color:#096389;">${escapeHtml(data.email)}</a></td></tr>
      <tr><td style="font-weight:bold;border-bottom:1px solid #D4E2EE;">Contact Number</td><td style="border-bottom:1px solid #D4E2EE;">${escapeHtml(contactDisplay)}</td></tr>
      <tr><td style="font-weight:bold;border-bottom:1px solid #D4E2EE;">Device Category</td><td style="border-bottom:1px solid #D4E2EE;">${escapeHtml(data.deviceCategory)}</td></tr>
      <tr><td style="font-weight:bold;border-bottom:1px solid #D4E2EE;">Make &amp; Model</td><td style="border-bottom:1px solid #D4E2EE;">${escapeHtml(modelDisplay)}</td></tr>
      <tr><td style="font-weight:bold;border-bottom:1px solid #D4E2EE;">Subject</td><td style="border-bottom:1px solid #D4E2EE;">${escapeHtml(data.subject)}</td></tr>
      <tr><td style="font-weight:bold;">Submitted (SAST)</td><td>${escapeHtml(timestamp)}</td></tr>
    </table>
    <h2 style="margin:0 0 10px 0;font-size:15px;color:#091D32;">Customer Question</h2>
    <div style="background:#FFFFFF;border:1px solid #D4E2EE;border-left:4px solid #56CFFF;padding:16px;border-radius:6px;white-space:normal;">
      ${formatMultilineHtml(data.question)}
    </div>
  `;

  const text = [
    'NEW WEBSITE ENQUIRY — ASK THE SURGEON',
    '==================================================',
    `Customer Name:   ${data.fullName}`,
    `Email Address:   ${data.email}`,
    `Contact Number:  ${contactDisplay}`,
    `Device Category: ${data.deviceCategory}`,
    `Make & Model:    ${modelDisplay}`,
    `Subject:         ${data.subject}`,
    `Submitted (SAST): ${timestamp}`,
    '',
    'QUESTION:',
    data.question,
  ].join('\n');

  return {
    subject,
    html: wrapBrandedEmail({
      eyebrow: 'Ask the Surgeon // New Website Enquiry',
      heading: data.subject,
      bodyHtml,
    }),
    text,
  };
}

export function buildBookRepairBusinessEmail(
  data: BookRepairInput,
  submittedAt: Date = new Date()
): BuiltEmail {
  const safeName = stripHeaderInjection(data.customerName);
  const safeCategory = stripHeaderInjection(data.deviceCategory);
  const safeModel = stripHeaderInjection(data.makeAndModel);
  const timestamp = formatSastTimestamp(submittedAt);

  const subject = `New Repair Enquiry | ${safeName} | ${safeCategory} — ${safeModel}`;

  const bodyHtml = `
    <p style="margin:0 0 14px 0;">A customer submitted a <strong>Book a Repair</strong> enquiry through the Printer Surgeon website.</p>
    <p style="margin:0 0 18px 0;padding:10px 14px;background:#FFF1F5;border-left:4px solid #E91E63;color:#881337;font-size:13px;">
      <strong>Workshop Note:</strong> The website informed the customer that this enquiry does not automatically confirm an appointment or booking.
    </p>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="8" style="border-collapse:collapse;background:#F3F7FB;border:1px solid #D4E2EE;border-radius:8px;margin-bottom:20px;font-size:14px;">
      <tr><td style="font-weight:bold;width:165px;border-bottom:1px solid #D4E2EE;">Customer Name</td><td style="border-bottom:1px solid #D4E2EE;">${escapeHtml(data.customerName)}</td></tr>
      <tr><td style="font-weight:bold;border-bottom:1px solid #D4E2EE;">Contact Number</td><td style="border-bottom:1px solid #D4E2EE;">${escapeHtml(data.contactNumber)}</td></tr>
      <tr><td style="font-weight:bold;border-bottom:1px solid #D4E2EE;">Email Address</td><td style="border-bottom:1px solid #D4E2EE;"><a href="mailto:${escapeHtml(data.email)}" style="color:#096389;">${escapeHtml(data.email)}</a></td></tr>
      <tr><td style="font-weight:bold;border-bottom:1px solid #D4E2EE;">Device Category</td><td style="border-bottom:1px solid #D4E2EE;">${escapeHtml(data.deviceCategory)}</td></tr>
      <tr><td style="font-weight:bold;border-bottom:1px solid #D4E2EE;">Make &amp; Model</td><td style="border-bottom:1px solid #D4E2EE;">${escapeHtml(data.makeAndModel)}</td></tr>
      <tr><td style="font-weight:bold;">Submitted (SAST)</td><td>${escapeHtml(timestamp)}</td></tr>
    </table>
    <h2 style="margin:0 0 10px 0;font-size:15px;color:#091D32;">Reported Fault Description</h2>
    <div style="background:#FFFFFF;border:1px solid #D4E2EE;border-left:4px solid #E91E63;padding:16px;border-radius:6px;">
      ${formatMultilineHtml(data.faultDescription)}
    </div>
  `;

  const text = [
    'NEW REPAIR ENQUIRY — BOOK A REPAIR',
    '==================================================',
    'NOTE: Website informed the customer that this enquiry does not automatically confirm a booking.',
    '',
    `Customer Name:   ${data.customerName}`,
    `Contact Number:  ${data.contactNumber}`,
    `Email Address:   ${data.email}`,
    `Device Category: ${data.deviceCategory}`,
    `Make & Model:    ${data.makeAndModel}`,
    `Submitted (SAST): ${timestamp}`,
    '',
    'REPORTED FAULT DESCRIPTION:',
    data.faultDescription,
  ].join('\n');

  return {
    subject,
    html: wrapBrandedEmail({
      eyebrow: 'Book a Repair // Workshop Admission Enquiry',
      heading: `${data.deviceCategory} — ${data.makeAndModel}`,
      bodyHtml,
    }),
    text,
  };
}

export function buildCustomerAcknowledgementEmail(params: {
  customerName: string;
  enquiryType: 'ask-surgeon' | 'book-repair';
  referenceSummary: string;
}): BuiltEmail {
  const contactFooter = buildContactFooterLines();
  const isRepair = params.enquiryType === 'book-repair';

  const subject = isRepair
    ? `We have received your repair enquiry | ${BUSINESS.name}`
    : `We have received your question | ${BUSINESS.name}`;

  const introText = isRepair
    ? 'Thank you for contacting Printer Surgeon. Your repair enquiry has been submitted to our team, and we will review your details and get back to you as soon as possible.'
    : 'Thank you for contacting Printer Surgeon. Your question has been submitted to our team, and we will get back to you as soon as possible.';

  const bookingClarificationHtml = isRepair
    ? `<p style="margin:0 0 18px 0;padding:12px 14px;background:#F3F7FB;border-left:4px solid #56CFFF;font-size:14px;">Please note that submitting a repair enquiry online does not automatically confirm an appointment or workshop booking.</p>`
    : '';

  const bookingClarificationText = isRepair
    ? '\nPlease note that submitting a repair enquiry online does not automatically confirm an appointment or workshop booking.\n'
    : '';

  const bodyHtml = `
    <p style="margin:0 0 16px 0;">Hello ${escapeHtml(params.customerName)},</p>
    <p style="margin:0 0 16px 0;">${escapeHtml(introText)}</p>
    ${bookingClarificationHtml}
    <div style="background:#F3F7FB;border:1px solid #D4E2EE;border-radius:8px;padding:14px 16px;margin-bottom:20px;font-size:14px;">
      <strong>Reference:</strong> ${escapeHtml(params.referenceSummary)}
    </div>
    <h2 style="margin:0 0 8px 0;font-size:15px;color:#091D32;">Printer Surgeon Contact Information</h2>
    <p style="margin:0;font-size:14px;line-height:1.7;">${contactFooter.html}</p>
  `;

  const text = [
    `Hello ${params.customerName},`,
    '',
    introText,
    bookingClarificationText,
    `Reference: ${params.referenceSummary}`,
    '',
    'Printer Surgeon Contact Information:',
    contactFooter.text,
    '',
    `${BUSINESS.name} — ${BUSINESS.slogan}`,
    `${BUSINESS.philosophy} · ${BUSINESS.bibleReference}`,
  ].join('\n');

  return {
    subject,
    html: wrapBrandedEmail({
      eyebrow: `${BUSINESS.name} // Enquiry Received`,
      heading: isRepair
        ? 'Your Repair Enquiry Has Been Submitted'
        : 'Your Question Has Been Submitted',
      bodyHtml,
    }),
    text,
  };
}
