# Printer Surgeon — The Digital Hospital (Public Website)

A fast, static-first, responsive public website for **Printer Surgeon** in Menlo Park, Pretoria, South Africa — designed to complement **Printer Surgeon | Workshop OS** while remaining a separate, secure, lightweight application.

> **THE OLD MADE NEW · 2 COR 5:17**

## Architecture Overview

- **Framework:** Astro 7 (`output: 'static'`) + `@astrojs/vercel` adapter.
  - Public content pages compile to pure static HTML/CSS for instant delivery and high Core Web Vitals.
  - Enquiry API routes (`/api/ask-surgeon`, `/api/book-repair`) opt into Vercel Serverless Functions via `export const prerender = false`.
- **Islands Architecture:** Zero client-side JS by default. React (`client:visible` / `client:load`) is hydrated only on the interactive `AskTheSurgeonForm`, `BookRepairForm`, and click-to-load `LazyMapCard`.
- **Styling:** Modern CSS with reusable design tokens (`src/styles/tokens.css`) matching Workshop OS colors (`#091D32`, `#132D46`, `#173651`, `#56CFFF`, `#E91E63`, `#22C55E`) plus accessible clinical light surfaces. Self-hosted fonts (`Space Grotesk`, `Inter`, `JetBrains Mono`) via `@fontsource`.
- **Email & Security:** Server-side Resend integration with shared Zod schemas, HTML escaping, header-injection stripping, per-IP rate limiting, idempotency duplicate lock, honeypot, and optional Cloudflare Turnstile verification.

## Key Files

| Path | Purpose |
| :--- | :--- |
| `src/config/business.ts` | **Single source of truth** for verified contact info, address, hours, SEO URLs, and feature flags |
| `src/styles/tokens.css` | Color palette, typography scale, spacing, radii, and elevation design tokens |
| `src/layouts/BaseLayout.astro` | Shared HTML shell, self-hosted fonts, SEO metadata, JSON-LD, Header, Footer, mobile sticky bar |
| `src/components/forms/AskTheSurgeonForm.tsx` | Interactive diagnostic enquiry React island |
| `src/components/forms/BookRepairForm.tsx` | Compact Workshop OS-inspired pre-admission intake form |
| `src/pages/api/ask-surgeon.ts` | Server-side endpoint for Ask the Surgeon (validation, anti-spam, Resend) |
| `src/pages/api/book-repair.ts` | Server-side endpoint for Book a Repair (distinct subject, booking disclaimer) |
| `src/lib/email/` | Resend delivery handler (with preview safety lock) and sanitized HTML/text templates |
| `src/lib/security/` | Sanitization, rate limiting, duplicate protection, Turnstile verification |
| `docs/DEPLOYMENT_AND_EMAIL_SETUP.md` | Complete GitHub, Vercel, Resend DNS, Turnstile, testing & rollback guide |

## Commands (Windows PowerShell)

> Note: If Windows PowerShell blocks `npm.ps1`, use `npm.cmd` (or run from Git Bash / Command Prompt).

```powershell
npm.cmd run dev           # Start local dev server at http://localhost:4321
npm.cmd run check         # Run Astro & TypeScript type checking
npm.cmd test              # Run Vitest unit & API security test suite
npm.cmd run build         # Type-check and compile production build
npm.cmd run check:launch  # Verify all pending business details & placeholders before production
```
