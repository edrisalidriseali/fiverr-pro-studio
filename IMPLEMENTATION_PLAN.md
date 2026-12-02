# Implementation Plan: **Fiverr Pro Studio (Universal Multi-Skill Commercial Edition)**

- **Location:** `C:\Users\fazlu\OneDrive\Desktop\github repo\IMPLEMENTATION_PLAN.md`
- **Reference Docs:** [notes.md](./notes.md) | [PRD.md](./PRD.md) | [TRD.md](./TRD.md) | [schema.sql](./schema.sql) | [BACKEND_SCHEMA.md](./BACKEND_SCHEMA.md)
- **Target Stack:** **Repo-First Monorepo** (`packages/seo-engine` + `apps/backend` Node.js/TS/PostgreSQL/Cron/SMTP/IMAP/WhatsApp + `apps/web` React 19 + optional thin `apps/extension-bridge`)

---

## Phase 1: Monorepo Scaffold & Universal Multi-Skill SEO Engine (`packages/seo-engine`)
**Goal:** Establish the shared TypeScript monorepo and the 100% offline **12-Video Universal Multi-Skill SEO Rule Engine** with Vitest unit tests.

### Tasks
- [ ] **1.1 Monorepo & Tooling Setup:** Initialize npm/pnpm workspaces (`packages/seo-engine`, `apps/backend`, `apps/web`, `apps/extension-bridge`), strict TypeScript, and Vitest.
- [ ] **1.2 Shared Domain Types:** Create `domain.ts` matching [schema.sql](./schema.sql) for multi-skill `SellerProfile`, `GigRecord`, `GigVersion`, `KeywordEntry`, `CompetitorSnapshot`, `CompetitorGapReport`, `AnalyticsSnapshot`, `NotificationSettings`, `FiverrInboxEvent`, and `RotationAlert`.
- [ ] **1.3 Skill Presets & Deterministic SEO Engine (`packages/seo-engine`):**
  - `skillPresets.ts`: Dynamic multi-skill presets (Web Dev, SEO, Graphic Design, Video Editing, Copywriting, Data Entry, AI Services, plus Custom Skill) & Fiverr-banned third-party tool patterns.
  - `seoRules.ts`: 100-point scoring engine (Title formula, 5 tags `<=20` chars & Title-to-Tag overlap, 200-char intro + 3-zone Proximity, **Anti-AI-Boilerplate Humanizer check**, 3-tier Packages + 24h urgency, Media/Portfolio toggles, Sub-niche specificity).
  - `tagRecommender.ts`: Automated 5-tag recommender extracted from competitor Page 1 tags + title stems.
  - `keywordScorer.ts` & `rotationEngine.ts`: `<500` / `500–3,500` / `5,000+` scoring, CTR vs Impression diagnosis, 7–10d pivot & 10–15d dead-gig triggers.
- [ ] **1.4 Unit Tests:** `seoRules.test.ts`, `tagRecommender.test.ts`, `keywordScorer.test.ts`, `rotationEngine.test.ts`.

---

## Phase 2: 24/7 Backend Repository, Competitor Analyzer & Email/WhatsApp Alerts (`apps/backend`)
**Goal:** Build the persistent backend repository server that handles heavy competitor analysis, rank-drop monitoring, Gmail IMAP Fiverr-message watching, and Email/WhatsApp alerting 24/7—100% on free-tier infrastructure.

### Tasks
- [ ] **2.1 Database & Repository API:** Connect PostgreSQL/Supabase (Free Tier) using [schema.sql](./schema.sql); implement REST endpoints for Gigs, Immutable Versions, Keywords, Competitor Ingestion (`POST /api/competitors/ingest`), Daily Reports (`GET /api/reports/daily`), Checklists, and SaaS License validation.
- [ ] **2.2 Competitor Gap Analyzer & Skill-Aware Gemini AI Service:** Heavy market-gap engine (Your Gig vs Page 1 median price, avg delivery, missing tags, recommended angle) + Free Google Gemini API structured JSON optimizer (`gemini-2.5-flash`) conditioned on selected/custom `SkillPreset` + `humanizerAudit` anti-cliché filter.
- [ ] **2.3 24/7 Alerting, Fiverr Message Watcher & Anti-Sleep Cron:**
  - `emailNotifier.ts`: Free **Gmail SMTP (`nodemailer`)** sender using user's Gmail + App Password for SEO/Rank drop, daily digest & 7–15 day rotation alerts.
  - `imapFiverrWatcher.ts`: Free **Gmail IMAP (`imapflow`)** background listener filtering `fiverr.com` new-message/order notification emails (works 24/7 with PC/screen off!) -> triggers instant Email/WhatsApp alerts + AI reply drafts.
  - `whatsappNotifier.ts`: Supports **Meta WhatsApp Cloud API** (official free tier) + generic Webhook / Twilio adapters.
  - `rotationCron.ts` + Free Anti-Sleep Config: `node-cron` + `/health` endpoint for **UptimeRobot / cron-job.org** + **GitHub Actions Cron** (`/api/cron/run-audit`) so Render Free Tier never misses scheduled checks.

---

## Phase 3: Multi-Skill Web Repository Dashboard (`apps/web`)
**Goal:** Build the React 19 + Tailwind SaaS Web App (deployable free on Vercel/Cloudflare Pages, bilingual English/Bangla, no extension required for core workflow).

### Tasks
- [ ] **3.1 Navigation & Bilingual Theme:** Fiverr Emerald (`#1DBF73`) + Slate Dark/Light theme with `EN / BN` toggle and Skill Niche switcher (any Fiverr skill + custom skill).
- [ ] **3.2 Core Pages:** `Overview (3+1 Capacity & Alerts)`, `Gig Editor & Version Repository` (**separate Title, 5 Tags, Description & Package cards each with 1-Click Copy buttons**), `Competitor Gap Reports & Keyword Lab` (`Your Gig vs Competitors` table + HTML/Bookmarklet Importer), `Daily SEO & Analytics Tracker`, `Inbox Alerts Log`, `Account & 7-Day Launch Hub`, and `Settings (Gmail App Password, WhatsApp, Gemini Key, JSON/CSV Backup)`.
- [ ] **3.3 Commercial Expansion Modules:** Thumbnail visual auditor (mobile card preview), Portfolio PDF Case Study builder, and License Key gate.

---

## Phase 4: Optional Thin Capture/Form-Fill Bridge & Verification (`apps/extension-bridge`)
**Goal:** Provide an optional 1-Click Bookmarklet + tiny Chrome bridge ONLY for capturing Page 1 Fiverr Search results into the Repo and 1-clicking Repo drafts into Fiverr's Gig Edit form, plus full test/build gates.

### Tasks
- [ ] **4.1 Optional Thin Capture & Form-Fill Bridge:** Bookmarklet + minimal MV3 content script sending Page 1 search data to `POST /api/competitors/ingest` and filling approved Repo drafts into Fiverr inputs cleanly (user reviews and clicks Publish).
- [ ] **4.2 Verification Gates:** Run `tsc --noEmit`, `npm test`, `npm run build` across all packages, verify API endpoints, Email SMTP test send, and browser UI rendering.
