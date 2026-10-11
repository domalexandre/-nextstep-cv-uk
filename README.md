# NextStep CV UK

**Your experience. Your next opportunity.**

NextStep CV UK is a professional, ATS-friendly CV builder for the UK job market. It provides a guided CV editor, live A4 preview, six templates, AI-assisted writing, ATS analysis, cover letters and job tracking.

## Key features

- Guided CV builder with autosave and live preview
- Professional, Modern, Minimal, Executive, Graduate and Creative templates
- Direct selectable-text PDF downloads
- Editable Word/DOCX downloads
- Separate browser printing
- AI writing tools that improve wording without inventing facts
- Account dashboard backed by Supabase
- Mobile Edit/Preview workflow
- Installable Progressive Web App (PWA) with an offline fallback
- Server-authenticated account deletion with no caller-controlled user ID
- Privacy, terms, pricing and support pages

## Commercial export rules

The Free plan supports one saved CV and produces a selectable-text PDF with NextStep branding. Clean PDF files, editable Word downloads and unlimited saved CVs are reserved for Pro and Lifetime. Entitlements are centralised in `src/config/plans.ts`; database permissions prevent users from changing their own paid plan, and a database trigger enforces the Free CV limit.

## Local development

Requirements: Node.js 20 or newer and npm.

```sh
npm install
cp .env.example .env
npm run dev
```

The local app is available at the URL printed by Vite.

## Environment variables

Copy `.env.example` to `.env` and provide the required values. Never commit `.env` or service-role/API keys. Client-side Supabase variables are public identifiers; privileged credentials must remain server-side.

### AI provider

Set `OPENAI_API_KEY` to send AI requests directly from the backend to OpenAI's Responses API. `OPENAI_MODEL` is configurable without code changes. Provider keys and prompts remain server-side and are never included in the browser bundle.

AI endpoints have input validation, a request timeout and a per-client, per-server-instance rate limit controlled by `AI_RATE_LIMIT_MAX` and `AI_RATE_LIMIT_WINDOW_MS`. Before scaling across multiple server instances, replace the in-memory limiter with a shared store such as Redis or a database-backed counter.

## Quality checks

```sh
npm run lint
npm run build
npm run validate:ai
npm run validate:exports
npm run validate:plans
npm run validate:stripe
npm run validate:payments-killswitch
```

## Production deployment

The production app is deployed on Vercel at `https://nextstep-cv-uk.vercel.app`.
Set `APP_URL` to that HTTPS origin and configure the environment variables listed
in `.env.example` in the Vercel project. Keep all service-role, OpenAI and Stripe
credentials as server-only Secret variables.

`PAYMENTS_LIVE_ENABLED=false` is the production kill switch. In a Vercel
Production deployment it returns HTTP 503 before authentication, database work
or any Stripe API call. Preview and local deployments can still use test-mode
Stripe credentials. Only change the switch to `true` after the Stripe account,
live prices, live webhook and Customer Portal have been verified.

## Export architecture

PDF generation uses `@react-pdf/renderer`, producing A4 documents with selectable text. Word generation uses `docx`, producing editable, ATS-friendly DOCX files. On supported mobile browsers, the file share sheet makes it easy to save to Files or send to another app; other browsers use a standard direct download.

## Technology

TanStack Start, React, TypeScript, Tailwind CSS, Supabase, React PDF and DOCX.
