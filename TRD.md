# Technical Requirements Document (TRD): **Fiverr Pro Studio**

- **Version:** 1.2
- **Location:** `C:\Users\fazlu\OneDrive\Desktop\github repo\TRD.md`
- **Companion PRD:** [PRD.md](./PRD.md)
- **Supported Skills:** Universal Multi-Niche (any Fiverr skill/category via dynamic `SkillPreset` or custom niche configuration)
- **Architecture:** **Backend-First Monorepo (`apps/backend` + `apps/web` + optional thin `apps/extension` Form-Bridge)** — 24/7 background analysis, monitoring & alerts on free-tier infrastructure

---

## 1. System Architecture & Component Topology

All heavy processing—Universal SEO Rule Engine, Competitor Market Gap Analysis, Automated Tag Recommendation, Rank/SEO Drop Monitoring, Gmail IMAP Fiverr-Message Detection, and Email/WhatsApp Alerting—runs **24/7 inside the Repository (`apps/backend` + PostgreSQL)** even when the user's screen and browser are closed.

```mermaid
flowchart TB
    subgraph RepoBackend["24/7 Backend Repository (Node.js + TypeScript + Cron)"]
        API["REST API (Fastify / Express)"]
        Engine["12-Video Universal SEO & Gap Engine"]
        Cron["Background Workers (node-cron)"]
        Imap["Gmail IMAP Watcher (Fiverr New Message / Order Emails)"]
        Mailer["Gmail SMTP Notifier (nodemailer + App Password)"]
        WA["WhatsApp Notifier (Meta Cloud API / Webhook)"]
        DB[("PostgreSQL / Supabase Free Tier")]
        API --> Engine
        API <--> DB
        Cron --> Engine
        Cron --> DB
        Cron --> Mailer
        Cron --> WA
        Imap -->|"New Buyer Message Detected"| Mailer
        Imap -->|"Instant Alert"| WA
    end

    subgraph WebApp["Web Repository Dashboard (React + Vite + Tailwind)"]
        WebUI["Gig Editor, Competitor Analyzer, Keyword Lab, Alerts UI"]
        WebUI <-->|"HTTPS JSON"| API
    end

    subgraph ExternalAI["Free AI Engine"]
        Gemini["Google Gemini REST API (Free Tier Key)"]
    end
    API -->|"Structured JSON SEO & Gap Analysis"| Gemini

    subgraph OptionalBridge["Optional Ultra-Thin Chrome Bridge (Only for Fiverr Form Auto-Fill)"]
        Ext["Lightweight MV3 Content Script (~50 lines)"]
        Fiverr["Active Fiverr Edit Tab"]
        WebUI -.->|"Sync Draft"| Ext
        Ext -.->|"1-Click Fill Form (User clicks Publish)"| Fiverr
    end
```

---

## 2. Free-Tier Technology Stack & Security Boundaries

- **Backend Runtime:** Node.js `^22.x` + TypeScript `^5.x` + Fastify/Express + `node-cron` (deployable free on Render/Fly.io/Railway or local self-host)
- **Database:** PostgreSQL 15+ (**Supabase Free Tier** — runs [schema.sql](./schema.sql) directly)
- **Web Dashboard:** React `^19.x` + Tailwind CSS `^4.x` + Vite (deployable free on Vercel/Cloudflare Pages)
- **Email Sending & Fiverr-Message Watching (100% Free):**
  - Outbound alerts: `nodemailer` over **Gmail SMTP (`smtp.gmail.com:465`)** using user's **Gmail + App Password** (encrypted with `AES-256-GCM` or `.env`).
  - Inbound Fiverr message/order alerts (24/7 screen-off!): `imapflow` reading **only** Fiverr notification emails (`from:noreply@e.fiverr.com` / `fiverr.com`) in Gmail IMAP -> triggers instant Email/WhatsApp alert without ever touching Fiverr's login/anti-bot walls!
- **Optional Thin Extension (Optional):** Strictly limited to 1-click filling the Fiverr Gig Edit form (or users can use the built-in **"Copy to Clipboard"** buttons directly from the Web App with **zero extension installed**).
- **Important Platform Safety Boundary (Why Background Auto-Edit on Fiverr Is Not Used):**
  - Fiverr provides **no public Seller API** and enforces PerimeterX/Cloudflare *"Press & Hold"* bot checks. Attempting headless background logins/edits from a server violates Fiverr ToS and risks permanent seller account bans. Therefore, all editing/versioning/SEO optimization happens 24/7 inside the **Repository**, and publishing to Fiverr stays safely user-confirmed (via 1-click Copy or optional thin Form-Fill Bridge).

---

## 2A. Complete API Inventory, Cost & Usage Specification

### 1. External APIs & Free Services
| Service / API | Purpose | Cost / Free Tier | Credentials Needed & Notes |
|---|---|---|---|
| **Google Gemini API** (`generativelanguage.googleapis.com`) | Multi-skill SEO optimization, Automated Tag Recommendations, Competitor Gap positioning, AI buyer reply drafts & promo posts | **Free tier** (Google AI Studio) | User's free Gemini API key (`GEMINI_API_KEY`). Offline deterministic Rule Engine works with zero API key too. |
| **Gmail SMTP (`nodemailer`)** | Instant Email Alerts on Gig SEO/CTR drops, 7–15 day pivot triggers, and competitor alerts | **100% Free** | User's Gmail address + **16-digit Gmail App Password** (`SMTP_USER`, `SMTP_PASS`). |
| **Gmail IMAP (`imapflow`)** | **24/7 New Fiverr Buyer Message & Order Watcher** (detects Fiverr notification emails even when screen/browser is off) | **100% Free** | Uses the same Gmail + App Password; filters only Fiverr sender emails, never reads personal mail. |
| **WhatsApp Delivery (3 Options)** | Forwards Rank Drops & New Fiverr Buyer Message alerts to WhatsApp | **Free / Low-Cost Options:**<br>1. **Meta WhatsApp Cloud API** (Official, free dev/service tier)<br>2. **CallMeBot / Personal Webhook** (Free for single-user testing)<br>3. **Twilio WhatsApp** (Pay-as-you-go for commercial SaaS) | Official Meta Cloud API requires Meta Developer App Token + Phone Number ID. *(Avoids unofficial WhatsApp Web bots to prevent WhatsApp number bans.)* |
| **Fiverr Seller API** | *Does not exist* | N/A | No public API exists; handled safely via Web App Copy buttons or optional thin Chrome Form-Fill Bridge. |

### 2. Optional Thin Extension APIs (Only If User Installs Form-Fill Bridge)
| Chrome API | Permission | Purpose |
|---|---|---|
| `chrome.tabs` / `chrome.scripting` | `tabs`, `scripting`, `https://www.fiverr.com/*` | Reads Fiverr Gig Edit / Search DOM on user click and injects approved draft fields from the Web Repository. |

---

## 3. Monorepo Directory Structure

```text
fiverr-gig-command-center/
├── docs/ (notes.md, PRD.md, TRD.md, schema.sql, BACKEND_SCHEMA.md, IMPLEMENTATION_PLAN.md)
├── packages/
│   └── seo-engine/            # Shared deterministic 12-video SEO, tag & rotation rules (TS)
├── apps/
│   ├── backend/               # 24/7 Node.js + TS Server (Fastify + Cron + IMAP/SMTP + WhatsApp + Gemini)
│   │   ├── src/routes/        # Gigs, Versions, Keywords, Competitor Gap, Alerts, Auth/License
│   │   ├── src/workers/       # Scheduled Rank/SEO Drop Cron + Gmail IMAP Fiverr Message Watcher
│   │   ├── src/services/      # geminiClient.ts, emailNotifier.ts, whatsappNotifier.ts, gapAnalyzer.ts
│   │   └── src/db/            # PostgreSQL client & migrations (schema.sql)
│   ├── web/                   # Full-page Multi-Skill Web Repository Dashboard (React 19 + Tailwind)
│   └── extension-bridge/      # Optional ultra-thin MV3 1-Click Fiverr Form-Filler (only DOM sync/fill)
└── tests/                     # Vitest unit & integration tests
```

---

## 4. Data Models & Storage Schema (`chrome.storage.local`)

All state lives in `chrome.storage.local` (never in service-worker memory variables, which are lost when the SW terminates after ~30s of inactivity):

```ts
export interface GigPackage {
  tier: 'basic' | 'standard' | 'premium';
  title: string;
  description: string;
  deliveryDays: number;
  priceUsd: number;
  revisions: number | 'unlimited';
}

export interface GigVersion {
  version: number;
  createdAt: string;
  source: 'manual' | 'fiverr_sync' | 'gemini_ai';
  title: string;
  categoryPath: string[];
  primaryKeyword: string;
  tags: string[]; // Max 5 tags, <= 20 chars, <= 3 words each
  description: string;
  packages: GigPackage[];
  hasGigVideo: boolean;
  hasPortfolioPdf: boolean;
  seoScore: number;
}

export interface AnalyticsSnapshot {
  capturedAt: string;
  impressions: number;
  clicks: number;
  ctr: number; // clicks / impressions * 100
  orders: number;
  cancellations?: number;
}

export interface GigRecord {
  id: string;
  fiverrGigSlug?: string;
  fiverrUrl?: string;
  skillCategory: string; // e.g. "Programming & Tech", "Graphics & Design", "Digital Marketing", or custom
  subSkillName: string;  // e.g. "Next.js Web App", "Logo Design", "Local SEO", "YouTube Editing"
  slotRole: 'core_1' | 'core_2' | 'core_3' | 'reserve_4' | 'archived';
  subNicheAngle: 'service_plus_platform' | 'micro_fix' | 'bundled_deliverable' | 'custom_specialty';
  status: 'draft' | 'active' | 'needs_pivot' | 'dead_rebuild' | 'archived';
  publishedAt?: string;
  currentVersion: number;
  versions: GigVersion[];
  analytics: AnalyticsSnapshot[];
}

export interface KeywordEntry {
  id: string;
  skillCategory: string;
  mainSubject: string; // e.g., "Logo Design", "Next.js Web App", "Local SEO"
  keyword: string;
  totalGigs: number;
  onlineSellersCount?: number;
  page1LowReviewCount: number; // Sellers on Page 1 with 0–2 reviews
  page1OrdersInQueueCount: number;
  recentOrderVelocity: 'high' | 'medium' | 'low' | 'unknown';
  verdict: 'sweet_spot' | 'low_demand' | 'too_competitive' | 'policy_risk';
  competitorTitles: string[];
  competitorTags: string[];
  capturedAt: string;
}

export interface AppSettings {
  activeSkillCategory: string; // User-selected or custom skill (not locked to a single niche)
  customSkills: string[];
  uiLanguage: 'en' | 'bn';
  geminiApiKey: string;
  geminiModel: 'gemini-2.5-flash' | 'gemini-2.5-pro';
  dailyReminderEnabled: boolean;
  rotationAlertDays: number; // default 10 (warn 7–10d, rebuild 10–15d)
}
```

---

## 5. Backend REST API Endpoints & Search Ingestion Flow

Because Fiverr blocks headless cloud datacenter scraping with Cloudflare/PerimeterX anti-bot puzzles, **competitor & search ingestion** works reliably without bans via two clean paths:
1. **Browser-to-Repo Capture (1-Click Bookmarklet or Optional Thin Extension Bridge):** When the user runs a search on Fiverr in their real browser, 1 click sends the Page 1 cards (`title`, `reviewsCount`, `ordersInQueue`, `priceUsd`, `deliveryDays`, `relatedTags`, `totalGigs`) to `POST /api/competitors/ingest`.
2. **Web App Paste / Snapshot Importer:** Users can also paste Fiverr search HTML/text or competitor gig details directly in the Web App.

### Core REST Endpoints (`apps/backend`)
| Endpoint | Method | Purpose |
|---|---|---|
| `/health` | `GET` | Lightweight health endpoint pinged by free **UptimeRobot / cron-job.org** every 5–10 min to prevent Render Free Tier 15-min sleep |
| `/api/gigs` | `GET, POST` | List/create gigs across `3 + 1` slots (`skillCategory`, `subSkillName`) |
| `/api/gigs/:id/versions` | `POST` | Saves new immutable version (`v1, v2...`), computes `seoScore` & `recommendedTags` |
| `/api/gigs/:id/optimize` | `POST` | Runs **Skill-Aware Gemini AI** + `humanizerAudit` + `seoRules.ts` validation -> returns separate Title, 5 Tags, Description, Packages |
| `/api/competitors/ingest` | `POST` | Saves search & Page 1 competitor snapshots -> runs `gapAnalyzer.ts` & `tagRecommender.ts` |
| `/api/reports/daily` | `GET` | Returns daily SEO score trend, Your Gig vs Competitor Gap Report, and rotation status |
| `/api/alerts/test-email` & `/api/alerts/test-whatsapp` | `POST` | Verifies Gmail SMTP (App Password) & WhatsApp Cloud API / Webhook credentials |
| `/api/cron/run-audit` | `POST` | Secured endpoint callable by **GitHub Actions Cron** (100% free 24/7 backup scheduler) to run rotation, SEO drop, and IMAP inbox checks |

---

## 6. Deterministic SEO Rule Engine & Anti-AI Humanizer (`packages/seo-engine/src/seoRules.ts`)

Every gig is scored out of **100 points** across 6 deterministic rule groups (100% offline, zero AI dependency):

| Category | Weight | Exact Checks Enforced |
|---|---|---|
| **1. Title & Intent Match** | `20` | Non-empty; length `<= 80` chars; contains `primaryKeyword`; follows `Main Keyword + Benefit + Specificity` or power-word cue; **penalty/error** if banned third-party tool promo patterns are detected |
| **2. Search Tags (5-Tag Goldmine)** | `20` | Exactly `5` tags; each tag `<= 20` chars and `<= 3` words; **Title-to-Tag alignment >= 60%**; flags broad generic single-word tags; `tagRecommender.ts` proposes top 5 tags from Page 1 competitor frequency |
| **3. Description Structure, Proximity & Humanizer** | `25` | `primaryKeyword` appears within **first 200 characters**; keyword spans **all 3 zones** (Intro `0–25%`, Middle `25–75%`, Footer `75–100%`) with density `<= 3.5%`; checks 5-part conversion sections (Hook, Problem, Solution, Process, CTA); **Anti-AI Humanizer check *(Video 6)*** flags robotic AI clichés (`"Look no further"`, `"elevate your"`, `"delve into"`, etc.) |
| **4. Packages & Value Ladder** | `15` | All 3 tiers (`Basic`, `Standard`, `Premium`) populated; keywords present in package copy; monotonic price + deliverable progression; fast delivery (`<= 1–2` days) option |
| **5. Media & Conversion Signals** | `10` | `hasGigVideo` flag (`+5`, per Fiverr +40% visibility rule); `hasPortfolioPdf` flag (`+5`, per Portfolio PDF case study rule) |
| **6. Sub-Niche Positioning Specificity** | `10` | Evaluates specificity for any selected skill (`skillPresets.ts` + custom skill input) |

---

## 7. Free-Tier Hosting, Anti-Sleep & Skill-Aware Gemini Integration

1. **Zero-Cost Cloud Hosting & Anti-Sleep Strategy:**
   - **Backend:** Render / Koyeb Free Tier (`apps/backend`), kept awake via free **cron-job.org / UptimeRobot** `/health` pings every 5–10 min, **plus** a free **GitHub Actions** scheduled workflow hitting `/api/cron/run-audit` so 24/7 rank-drop & IMAP checks run reliably even if the container restarts!
   - **Database:** Supabase Free Tier PostgreSQL (`schema.sql`).
   - **Web App:** Vercel or Cloudflare Pages Free Tier (`apps/web`).
2. **Skill-Aware Gemini Prompting (`apps/backend/src/services/geminiClient.ts`):**
   - Loads `SkillPreset` (selected or custom skill, buyer intent terms, sub-niche angle, banned-tool list) + ingested Page 1 competitor titles/tags into a strict JSON system prompt (`responseMimeType: "application/json"`).
   - Explicitly instructs Gemini to avoid robotic AI buzzwords, then validates output through `seoRules.ts` + `humanizerAudit` before returning separate copy-ready fields.
3. **Optional Thin Form-Fill Bridge (`apps/extension-bridge`):**
   - Strictly optional ~50-line React-safe value injector (`Object.getOwnPropertyDescriptor(proto, 'value')?.set` + `input`/`change` events) + 1-click Search Capture. Never auto-clicks Publish or auto-refreshes Fiverr pages.

---

## 8. Verification & Quality Gates

1. **Automated Unit & Integration Tests (`npm test` via Vitest):**
   - `seoRules.test.ts` (including `humanizerAudit`), `tagRecommender.test.ts`, `keywordScorer.test.ts`, `rotationEngine.test.ts`, and `gapAnalyzer.test.ts`.
2. **Production Build Gate (`npm run build`):** Zero TypeScript errors (`tsc --noEmit`) across `packages/seo-engine`, `apps/backend`, `apps/web`, and optional `apps/extension-bridge`.
3. **Live Smoke Checks:** Verify REST endpoints, Gmail SMTP test alert (`nodemailer`), and Web Dashboard rendering with separate copy cards and Competitor Gap Reports.
