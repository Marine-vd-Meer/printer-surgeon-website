# Deployment, Email (Resend) & Operations Guide

This guide walks through configuring **GitHub**, **Vercel**, **Resend**, **Cloudflare Turnstile**, **Custom Domain DNS**, **Testing**, and **Rollbacks** for the public **Printer Surgeon** website.

> **Important Isolation Rule:** Keep this repository and Vercel project completely separate from **Printer Surgeon | Workshop OS**. Do not add Supabase service credentials or internal Workshop OS endpoints to this website.

---

## 1. GitHub Branch Workflow (`main` & `development`)

1. Create a new private or public repository in GitHub (e.g. `printer-surgeon-website`).
2. Connect your local repository and push both branches:
   ```powershell
   git remote add origin https://github.com/<your-org>/printer-surgeon-website.git
   git add .
   git commit -m "Initial Printer Surgeon website build"
   git push -u origin main
   git checkout -b development
   git push -u origin development
   ```
3. Recommended day-to-day workflow:
   - Make changes on `development` (or short-lived feature branches merged into `development`).
   - Push to `development` → Vercel automatically builds a **Preview Deployment** URL for visual & functional testing.
   - Only after your explicit review & approval, open a Pull Request from `development` → `main`. Merging into `main` triggers an automatic **Production Deployment**.

---

## 2. Configuring Resend & Verifying Your Sending Domain

To deliver emails reliably from your domain (for example, `Printer Surgeon <enquiries@printersurgeon.co.za>`) without landing in spam:

1. Sign up or log in at [https://resend.com](https://resend.com).
2. Go to **Domains → Add Domain** and enter your domain (e.g. `printersurgeon.co.za`, or a dedicated subdomain such as `mail.printersurgeon.co.za`).
3. Resend will display DNS records to add in your domain registrar / DNS provider:
   - **DKIM (`TXT` record):** Authenticates that emails genuinely came from Resend for your domain.
   - **SPF (`TXT` / `MX` return-path record):** Authorizes Resend's mail servers to send on behalf of your domain.
   - **DMARC (`TXT` record at `_dmarc.yourdomain.co.za`):** Recommended starting policy:
     ```text
     v=DMARC1; p=none; rua=mailto:dmarc@yourdomain.co.za
     ```
     (Tighten to `p=quarantine` or `p=reject` after verifying clean delivery.)
4. Click **Verify DNS Records** in Resend and wait until status shows **Verified**.
5. Go to **API Keys → Create API Key**:
   - Name: `printer-surgeon-website-prod`
   - Permission: **Sending access** (restricted strictly to your verified domain).
   - Copy the key (`re_...`) securely — never commit it to Git!

---

## 3. Configuring Cloudflare Turnstile (Spam Protection)

1. Log in to [Cloudflare Dashboard](https://dash.cloudflare.com) (free plan includes Turnstile).
2. Navigate to **Turnstile → Add Widget**.
3. Add your production domain (`printersurgeon.co.za`, `www.printersurgeon.co.za`) and optionally `localhost` for local testing.
4. Select **Managed** mode.
5. Copy:
   - **Site Key** → `PUBLIC_TURNSTILE_SITE_KEY`
   - **Secret Key** → `TURNSTILE_SECRET_KEY`

---

## 4. Connecting Vercel & Environment Variables

1. Log in to [Vercel](https://vercel.com) → **Add New Project** → import `printer-surgeon-website` from GitHub.
2. Vercel auto-detects **Astro** (`npm run build`).
3. Configure **Environment Variables** separately for **Preview** and **Production** (under *Project Settings → Environment Variables*):

### Preview Environment (Safety-Locked — Never Emails Real Customers)

| Variable | Value |
| :--- | :--- |
| `PUBLIC_SITE_URL` | `https://<your-preview-domain>.vercel.app` |
| `EMAIL_DELIVERY_MODE` | `preview` |
| `RESEND_API_KEY` | *(Optional test key if testing preview emails)* |
| `RESEND_FROM_EMAIL` | `Printer Surgeon <enquiries@yourdomain.co.za>` |
| `EMAIL_PREVIEW_OVERRIDE_TO` | `your-developer-test-inbox@yourdomain.co.za` *(leave empty to block all preview emails)* |
| `PUBLIC_TURNSTILE_SITE_KEY` | *(Optional Cloudflare test key)* |
| `TURNSTILE_SECRET_KEY` | *(Optional Cloudflare test secret)* |

### Production Environment (Set Only When Ready to Launch)

| Variable | Value |
| :--- | :--- |
| `PUBLIC_SITE_URL` | `https://printersurgeon.co.za` |
| `EMAIL_DELIVERY_MODE` | `live` |
| `RESEND_API_KEY` | Your Resend production API key (`re_...`) |
| `RESEND_FROM_EMAIL` | `Printer Surgeon <enquiries@printersurgeon.co.za>` |
| `BUSINESS_RECIPIENT_EMAIL` | Your verified Printer Surgeon business inbox |
| `PUBLIC_TURNSTILE_SITE_KEY` | Cloudflare Turnstile Site Key |
| `TURNSTILE_SECRET_KEY` | Cloudflare Turnstile Secret Key |

---

## 5. Custom Domain & Local SEO Setup

1. In Vercel: **Project Settings → Domains → Add** your custom domain (e.g. `printersurgeon.co.za` and `www.printersurgeon.co.za`, redirecting `www` to apex or vice versa consistently).
2. Add the `A` / `CNAME` records Vercel provides in your DNS provider. Vercel provisions HTTPS TLS certificates automatically.
3. Update `public/robots.txt` sitemap URL if your final domain differs from `https://printersurgeon.co.za`.
4. Submit `https://<yourdomain>/sitemap-index.xml` in **Google Search Console** after launch.
5. Ensure your **Google Business Profile** NAP (Name, Address `311 Lynnwood Road, Menlo Park, Pretoria`, Telephone, Hours) matches `src/config/business.ts` exactly.

---

## 6. Testing Live Enquiry Submissions Before Go-Live

1. Run `npm run check:launch` locally and resolve all remaining checklist items.
2. Run `npm test && npm run build` to verify TypeScript, unit tests, and production bundle.
3. On a live or preview-override deployment:
   - Submit **Ask the Surgeon** with a test customer email you control.
   - Verify the business inbox receives: `New Website Enquiry | [Name] | [Subject]`.
   - Click **Reply** in your email client and confirm the **To** field automatically populates with the customer's email (`Reply-To` verified).
   - Confirm the customer inbox receives the branded acknowledgement email with **The Old Made New · 2 Cor 5:17**.
   - Submit **Book a Repair** and verify the distinct subject `New Repair Enquiry | [Name] | ...`.
   - Double-click the submit button rapidly and confirm only ONE email is sent.
   - Open DevTools → Sources/Network and verify `RESEND_API_KEY` and `TURNSTILE_SECRET_KEY` never appear anywhere in browser code.

---

## 7. Rolling Back a Problematic Deployment in Vercel

If a production deployment ever introduces an issue:

1. Open your project in **Vercel Dashboard → Deployments**.
2. Locate the last known healthy Production deployment.
3. Click the **`...` menu → Instant Rollback**.
4. Vercel switches traffic back to the previous immutable build within seconds without rebuilding.
5. Fix the issue on `development`, test on its Preview URL, and merge to `main` again once verified.
