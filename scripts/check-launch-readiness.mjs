/**
 * Pre-launch readiness checker for Printer Surgeon.
 * Run via `npm run check:launch` before merging to production (`main`).
 * Flags unpopulated verified business details and development placeholder notices
 * so unfinished placeholders are never accidentally published to production.
 */

import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const businessFile = fs.readFileSync(path.join(root, 'src/config/business.ts'), 'utf8');
const aboutFile = fs.readFileSync(path.join(root, 'src/pages/about.astro'), 'utf8');
const whyFile = fs.readFileSync(
  path.join(root, 'src/components/sections/WhyPrinterSurgeon.astro'),
  'utf8'
);

const pendingItems = [];

if (/phoneDisplay:\s*null/.test(businessFile) || /phoneHref:\s*null/.test(businessFile)) {
  pendingItems.push('src/config/business.ts -> Verified telephone number (phoneDisplay & phoneHref)');
}
if (/whatsappDisplay:\s*null/.test(businessFile) || /whatsappDigits:\s*null/.test(businessFile)) {
  pendingItems.push('src/config/business.ts -> Verified WhatsApp number (whatsappDisplay & whatsappDigits)');
}
if (/publicEmail:\s*null/.test(businessFile)) {
  pendingItems.push('src/config/business.ts -> Verified public email address (publicEmail)');
}
if (/hours:\s*\[\s*(?:\/\/[^\n]*\n\s*)*\]/.test(businessFile)) {
  pendingItems.push('src/config/business.ts -> Verified business operating hours (hours)');
}
if (/informationOfficerEmail:\s*null/.test(businessFile)) {
  pendingItems.push('src/config/business.ts -> Privacy Information Officer email');
}
if (aboutFile.includes('Development Placeholder')) {
  pendingItems.push('src/pages/about.astro -> Replace clearly marked Development Placeholders with authentic story & photos');
}
if (whyFile.includes('Dev Placeholder')) {
  pendingItems.push('src/components/sections/WhyPrinterSurgeon.astro -> Add authentic workshop photography');
}

console.log('\n=== PRINTER SURGEON — PRE-LAUNCH READINESS CHECK ===\n');

if (pendingItems.length === 0) {
  console.log('ALL CHECKS PASSED: No unpopulated business details or dev placeholders detected.\n');
  process.exit(0);
} else {
  console.log(`Found ${pendingItems.length} item(s) to complete before publishing to production:\n`);
  for (const item of pendingItems) {
    console.log(`  [ ] ${item}`);
  }
  console.log('\nAlso verify Vercel Production env vars (EMAIL_DELIVERY_MODE=live, RESEND_API_KEY, RESEND_FROM_EMAIL, BUSINESS_RECIPIENT_EMAIL, PUBLIC_TURNSTILE_SITE_KEY, TURNSTILE_SECRET_KEY, PUBLIC_SITE_URL).\n');
  process.exit(1);
}
