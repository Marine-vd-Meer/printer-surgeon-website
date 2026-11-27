# Future Workshop OS Integration Boundary

This directory reserves the clean architectural boundary for future integration between the public **Printer Surgeon** website and the internal **Printer Surgeon | Workshop OS** application.

## Current Status
- `BUSINESS.features.repairTrackingEnabled` is explicitly `false`.
- No public repair-tracking page, API endpoint, or UI link is exposed.
- Zero Workshop OS or Supabase credentials exist in this repository.

## Required Security Model Before Enabling `TRACK MY REPAIR`
1. **No direct client-to-Supabase access.** The public website must never hold Supabase service keys or query internal customer/job tables directly from the browser.
2. **No lookup by sequential job number alone.** A job ID (e.g., `PS-1042`) is enumerable and must never unlock private customer details on its own.
3. **Signed token or verified OTP required.** Future lookup endpoints must require either:
   - A high-entropy, cryptographically signed, time-limited tracking token issued by Workshop OS and delivered directly to the customer (via WhatsApp/email), OR
   - Job reference + second-factor verification (e.g., one-time verification code sent to the customer's registered contact channel).
4. **Strict least-privilege payload.** Only return sanitized public progress stages (`Admission`, `Diagnosis`, `Treatment`, `Discharge`) and general readiness status—never internal technician notes, pricing internals, or full personal contact records.
5. **Admission intake handoff (`/api/book-repair`).** When Workshop OS exposes a dedicated authenticated webhook or intake API, `/api/book-repair` can forward validated, sanitized enquiries server-to-server while keeping Resend email notification as a resilient fallback.
