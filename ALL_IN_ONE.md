# Fiverr Pro Studio - Complete Master Documentation

# Product Requirements Document (PRD): **Fiverr Pro Studio (Universal Commercial Edition)**

- **Version:** 1.2
- **Location:** `C:\Users\fazlu\OneDrive\Desktop\github repo\PRD.md`
- **Supported Skills / Niches:** **Any Fiverr Skill & Category** (Web Development, SEO & Digital Marketing, Graphic Design & UI/UX, Video Editing, Writing & Translation, Data Entry & Lead Gen, AI & Automation, or any **Custom Skill Profile**)
- **Target Audience:** Both personal freelancers and commercial SaaS buyers (Chrome Web Store / Gumroad / LemonSqueezy sellable product)
- **Knowledge Base:** Derived from 12 researched Fiverr tutorials & course videos documented in [notes.md](./notes.md)
- **Target Form Factor:** Chrome Extension (**Manifest V3**) combining a **Live Side Panel Co-Pilot** + **Full-Page Repository Dashboard** + **Free Google Gemini API Integration**

---

## 1. Product Vision & Goals

Build a commercial-grade, sellable Fiverr Gig SEO & Management workspace inside Chrome that works for **any freelancing skill or category**. It serves as a live browser co-pilot and permanent gig repository—allowing any seller to select or define their skill niche, analyze existing gigs, research low-competition buyer keywords, diagnose impressions/CTR drops, generate top-ranking gig copy & packages via Gemini AI (or BYOK free key), and apply edits into Fiverr's Gig Editor with one click (while keeping final `Save/Publish` under user confirmation to avoid Fiverr anti-bot bans).

---

## 2. 24/7 Background Execution vs. Screen-On Behavior (Repo-First Architecture)

| Capability | Where It Runs | Browser / Screen State | How It Works |
|---|---|---|---|
| **Gig Editing, Versioning, SEO Scoring & AI Rewriting** | **Web Repository + Backend Server** | **24/7 (Browser/Screen can be OFF)** | Full internal Gig Editor, Automated Tag Recommender, and Gemini AI optimizer run inside the Repository (`apps/web` + `apps/backend`). |
| **Competitor Analysis & Gap Reports** | **Backend Repository** | **24/7** | Heavy multi-niche market gap calculations, tag overlap scoring, and pricing analysis execute on the backend against stored/imported competitor snapshots. |
| **Rank / SEO Drop & 7–15 Day Rotation Alerts** | **Backend Cron (`node-cron`)** | **24/7 (Screen OFF)** | Scheduled workers check SEO drops & gig age and send instant **Email (Gmail SMTP + App Password)** and **WhatsApp (Cloud API / Webhook)** alerts. |
| **New Fiverr Buyer Message Alerts** | **Backend Gmail IMAP Watcher** | **24/7 (Screen OFF)** | Safely watches Fiverr's `"New message"` / `"New order"` notification emails in Gmail IMAP and immediately forwards alerts to Email & WhatsApp (no Fiverr bot risk!). |
| **Publishing Live Edits onto Fiverr** | **Copy-Paste OR Optional Thin Extension Bridge** | **User opens Fiverr tab** | Because Fiverr has no public Seller API and blocks headless auto-edits with anti-bot checks, the Repo provides 1-click Copy buttons (zero extension needed) OR an optional tiny Form-Fill Bridge to drop edits into Fiverr's form while you click Publish. |

---

## 3. Free-Tier Technology Stack

| Layer | Choice | Cost |
|---|---|---|
| **Backend Repository Server** | **Node.js + TypeScript + Fastify/Express + `node-cron`** | Free (self-hosted or Render/Fly.io free tier) |
| **Database** | **PostgreSQL 15+ ([schema.sql](./schema.sql))** | Free (**Supabase Free Tier**) |
| **Web Repository UI** | **React 19 + TypeScript + Tailwind CSS + Vite** | Free (Vercel / Cloudflare Pages free tier) |
| **AI Engine** | **Google Gemini REST API** + **Offline Deterministic SEO Engine** | **Free tier** (Google AI Studio key) |
| **Email Alerts & Message Watcher** | **Gmail SMTP (`nodemailer`) + Gmail IMAP (`imapflow`)** | **100% Free** (user's Gmail + App Password) |
| **WhatsApp Alerts** | **Meta WhatsApp Cloud API** (free developer/service tier) or **Webhook / Twilio** | Free tier / optional paid scale |
| **Optional Thin Extension** | Ultra-lightweight MV3 Form-Fill Bridge (strictly optional—NOT required) | Free |

---

## 4. Core Features & Functional Requirements

### Module A — Live Fiverr Co-Pilot (Side Panel + Content Script)
1. **Fiverr Search Competitor Scanner** *(Videos 1, 2, 4, 12)*
   - Automatically detects when user is on a Fiverr search results page.
   - Extracts total gig count and scores competition:
     - `< 500` gigs -> **Low Demand Warning**
     - `500 – 3,500` gigs -> **Sweet Spot / Low-Competition Target**
     - `5,000+` gigs -> **High Competition Warning**
   - Scans Page 1 cards for **0–2 review sellers** (winnability indicator) and **Orders in Queue** badges, and lets user save keywords + competitor Titles/Related Tags straight into the **Keyword Lab** in one click.
2. **Analytics & 7–15 Day Rotation Monitor** *(Videos 9, 10)*
   - Reads Impressions, Clicks, CTR, and Orders from Fiverr Analytics / Manage Gigs pages and stores timestamped snapshots.
   - Automatic diagnostic flags:
     - *Impressions OK + Low Clicks* -> **Weak Thumbnail / Title**
     - *Zero / Very Low Impressions* -> **Wrong Keywords / Niche Mismatch**
     - *7–10 days no positive trend* -> **Edit & Reposition Angle Alert**
     - *4–5 days of 0 impressions/clicks after initial spike (10–15 day window)* -> **Dead Gig Rebuild Alert** (archive copy to Repository -> delete & relaunch fresh).
3. **Gig Editor Live Linter & 1-Click Auto-Fill** *(Videos 1, 2, 11, 12)*
   - Reads current Title, Category, 5 Search Tags, Description, and Basic/Standard/Premium packages directly from Fiverr's Gig Edit form.
   - Shows live **SEO Score (0–100)** + actionable fixes in the Side Panel.
   - **"Optimize with Gemini AI"** button generates upgraded Title, 5 Tags, Description, and Packages.
   - **"Apply Draft to Form"** button injects chosen fields into the Fiverr form (saving previous version to Repository automatically), leaving the final **Save & Publish** click to the user.

### Module B — Deterministic Fiverr SEO Rule Engine + Anti-AI Guardrail (12-Video Checklist)
Runs locally and on the backend in TypeScript on every draft and live gig (works **100% without AI** if the user prefers manual writing):
- **Title Checks:**
  - Enforces `Main Keyword + Benefit + Specificity` structure *(Video 1)* and power words *(Video 2)*.
  - Checks exact buyer-searched keyword phrase presence *(Video 12)* and buyer intent match *(Video 11)*.
  - Flags forbidden third-party tool names inside titles/keywords (e.g., `RankMath`, `Yoast`, etc., per Fiverr policy update in *Video 2*).
- **5 Search Tags Checks + Automated Tag Recommender:**
  - Enforces max **5 tags**, max **20 characters** per tag, max **3 words** per tag *(Videos 1, 2)*.
  - Computes **Title-to-Tag Alignment %** and warns against generic noun tags (`shopping`, `fashion`, etc., *Video 12*).
  - Auto-recommends top 5 tags based on Page 1 competitor tag frequency + title stems.
- **Description Checks & Anti-AI Humanizer:**
  - Verifies primary keyword appears within the **first 200 characters** *(Video 2)*.
  - Checks **5-part conversion structure**: Hook -> Buyer Problem -> Solution -> Work Process -> CTA *(Video 1)*.
  - Measures **Keyword Proximity & Distribution** across intro, middle, and bottom paragraphs *(Video 2)*—warns on keyword stuffing or dumping only in the first 3 lines.
  - **Anti-AI-Boilerplate Humanizer Guardrail *(Video 6)*:** Flags generic/robotic AI clichés (e.g., *"Look no further"*, *"elevate your business"*, *"seamless experience"*) so drafts stay natural and human-sounding, protecting against Fiverr's AI/plagiarism detection.
- **Packages & Personalization Checks:**
  - Verifies target keywords inside Basic/Standard/Premium titles & descriptions and an upsell value progression *(Video 2, 11)*.
  - Checks fast-delivery option (`24h` urgency match) and profile language reach *(Video 11)*.
- **Thumbnail, Video Presence & Portfolio Checklist:**
  - Pre-upload checklist: keyword-named image file, high contrast, real human face, bold short headline, no Fiverr badges/contact info *(Videos 1, 2)*, **Gig Video uploaded toggle** (`+40%` visibility score bonus; user records video themselves), plus Fiverr **Portfolio PDF case study** attachment reminder *(Video 10)*.

### Module C — Persistent Multi-Niche Gig Repository & Keyword Lab (Full-Page Dashboard)
1. **Dynamic Skill / Niche Profile Selector:** Supports **any Fiverr skill** (`Web Development`, `SEO & Digital Marketing`, `Graphic Design & UI/UX`, `Video Editing`, `Content & Copywriting`, `Data Entry & Lead Gen`, `AI & Automation`, or **Custom Skill**), dynamically adjusting sub-niche positioning templates, power words, and AI prompts.
2. **Gig Repository & Version History:** Stores all active, draft, and archived/deleted gigs across any skill with full diffs (`v1`, `v2`, ...) so 10–15 day gig rebuilds never lose historical copy or performance notes.
3. **Universal Keyword Lab:** Sortable research tracker (`Skill Category`, `Main Subject` e.g. *Logo Design*, *Next.js Web App*, *Local SEO*, `Keyword`, `Total Gigs`, `Online Sellers`, `Page 1 0–2 Review Count`, `Most Recent Order Velocity`, `Status`), with CSV/JSON export.
4. **3 + 1 Reserve Gig Planner** *(Video 5)*: Visualizes the 4-gig new seller limit (`3 Active Core Gigs + 1 Reserve Upsell Slot`) and recommends universal sub-niche angles (*Service + Platform/Tool*, *Micro-Problem Fix*, *Bundled Niche Deliverable*).

### Module D — Account Approval Audit & 7-Day Marketing Hub *(Videos 3, 6, 8, 9)*
1. **Account Approval Pre-Flight Checklist:** NID name match, unique email/phone/photo/PC/IP, single-niche skill alignment (prevents mixing unrelated categories on new accounts), `Fluent` English, `"Both online & offline"` onboarding, strong password, `"Learn from Fiverr"` free course badge tracker, and Fiverr certification policy warning.
2. **7-Day Launch Tracker & Marketing Post Generator:** Step-by-step Day 1–7 checklist + Gemini generator for non-spammy, benefit-driven promo posts formatted for **LinkedIn groups, niche forums, and Facebook communities** *(Video 9)*.
3. **Safety Guardrail:** Explicit reminders **not** to use auto-refresher extensions or VVRO/fake review schemes *(Videos 1, 9)*.

### Module E — Commercial Product Expansion Ideas (Sellable SaaS Roadmap)
1. **Thumbnail & Gig Image Visual Auditor:** Upload/preview gig thumbnails at real Fiverr card dimensions to check mobile readability, 3–4 word hook legibility, high contrast, keyword filename, and policy compliance (no Fiverr badges/contact info).
2. **Competitor Gap & "Orders in Queue" Report:** Side-by-side comparison of top 10–20 Page 1 gigs (price tiers, delivery time, tags, reviews, queue count) showing exact pricing/angle gaps to beat Page 1 in any niche.
3. **Client Inbox Reply & 3+1 Upsell Assistant:** Buyer message templates + smart prompt recommending when to launch the 4th Reserve Gig for a repeat client.
4. **Portfolio PDF Case Study Builder:** One-click clean PDF generator (Problem -> Solution -> Outcome) for Fiverr's built-in *Create Portfolio* section *(Video 10)*.
5. **Bilingual UI (English + Bangla) & SaaS License Key Gate:** Language switcher + Gumroad/LemonSqueezy license key activation (Free tier = Offline SEO Rule Engine; Pro tier = Unlimited Repo, AI Optimizer & Cloud Sync) for commercial distribution.

---

## 5. UI / UX Design Blueprint

### Color & Visual System
- **Theme:** Clean SaaS Light & Dark modes, Slate neutrals (`#0F172A` / `#F8FAFC`) paired with Fiverr-inspired Emerald (`#1DBF73`) primary accents and semantic status badges (`Emerald` = Optimal, `Amber` = Needs Polish, `Rose` = Policy/Competition Risk).

### Primary UI — Web Repository Dashboard (`apps/web`, Desktop & Mobile Responsive)
- **Left Sidebar:** `Overview`, `Gig Studio & Versions`, `Competitor Reports & Keyword Lab`, `Daily SEO & Analytics`, `Inbox & Message Alerts`, `3+1 & Account Audit`, `Marketing Hub`, `Settings (Skill Niche, Email/WhatsApp, Gemini Key, Backup)`.
- **Separate Copy-Ready Gig Output Cards:** Displays **Title**, **5 Search Tags**, **Description**, and **Basic / Standard / Premium Packages** in distinct cards—each with its own **1-Click Copy** button, live character/rule counters, and side-by-side `v1` vs `v2` diff view.
- **Competitor & Daily SEO Reports View:** Side-by-side **Your Gig vs Page 1 Competitors** comparison report + daily SEO score trend chart + instant Email/WhatsApp digest trigger.

---

## 6. High-Level System Architecture (Repo-First)

```mermaid
flowchart LR
    Web["Web Repository UI (React + TS)"] <-->|"HTTPS REST API"| Backend["24/7 Backend Server (Node.js + TS)"]
    Backend <-->|"SQL"| DB[("PostgreSQL / Supabase Free Tier")]
    Backend -->|"12-Video Deterministic Scoring"| Engine["Universal SEO & Gap Engine (TS)"]
    Backend -->|"Structured Skill-Aware Optimization"| Gemini["Free Google Gemini API"]
    Backend -->|"Cron + Rank/SEO Drop Alerts"| Email["Gmail SMTP (App Password)"]
    IMAP["24/7 Gmail IMAP Watcher (Fiverr Emails)"] -->|"New Buyer Message"| WA["WhatsApp (Cloud API / Webhook)"]
    IMAP --> Email
    Capture["1-Click Bookmarklet / Paste / Optional Thin Bridge"] -.->|"Ingest Page 1 Data / Fill Form"| Web
```

---

## 7. Phased Implementation Plan

1. **Phase 1 — Shared Universal Multi-Skill SEO Engine (`packages/seo-engine`):** Implement skill presets (any Fiverr niche), deterministic 100-pt SEO scoring, anti-AI humanizer check, automated tag recommender, and competition/rotation analyzers with Vitest unit tests.
2. **Phase 2 — 24/7 Backend Repository & Alert Engine (`apps/backend`):** Implement PostgreSQL/Supabase repository API, competitor gap analyzer, free Gemini AI client, Gmail SMTP (`nodemailer` + App Password) rank-drop alerts, 24/7 Gmail IMAP Fiverr buyer-message watcher -> WhatsApp/Email alerts, and free-tier anti-sleep cron setup (`cron-job.org` / GitHub Actions).
3. **Phase 3 — Web Repository Dashboard (`apps/web`):** Build bilingual (`EN`/`BN`) React dashboard with separate 1-Click Copy gig cards, Competitor Gap Reports, Daily SEO Score history, 3+1 Planner, and Settings.
4. **Phase 4 — Optional Thin Form-Fill Bridge & Verification:** Provide optional 1-click Copy / Bookmarklet / tiny MV3 Form-Fill Bridge + full automated test and build verification.


---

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


---

# Backend & Storage Schema Documentation (`BACKEND_SCHEMA.md`)

- **SQL DDL File:** [schema.sql](./schema.sql) (PostgreSQL 15+ / Supabase compatible)
- **Companion Docs:** [PRD.md](./PRD.md) | [TRD.md](./TRD.md) | [notes.md](./notes.md)

---

## 1. Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    seller_profiles ||--o{ keywords : "researches (any skill)"
    seller_profiles ||--o{ gigs : "owns (3+1 slots)"
    seller_profiles ||--o{ compliance_checklists : "tracks"
    seller_profiles ||--o{ rotation_alerts : "receives (Email / WhatsApp)"
    seller_profiles ||--|| notification_settings : "configures alerts"

    keywords ||--o{ competitor_snapshots : "benchmarks"
    keywords ||--o{ competitor_gap_reports : "analyzes market gaps"
    keywords ||--o{ gigs : "targets"

    gigs ||--o{ gig_versions : "maintains history"
    gigs ||--o{ analytics_snapshots : "records metrics"
    gigs ||--o{ rotation_alerts : "triggers drops"
    gigs ||--o{ marketing_posts : "generates"
    gigs ||--o{ ai_optimization_jobs : "optimizes via Gemini"

    gig_versions ||--o{ gig_packages : "has 3 tiers"
```

---

## 2. Core Tables & Responsibilities

| Table | Purpose | Key Constraints / Rules Enforced |
|---|---|---|
| `seller_profiles` | Multi-skill seller profile, account hygiene, UI language (`en`/`bn`), and commercial SaaS license tier (`free`/`pro`/`agency`) | `primary_niche`, `extra_skills`, `plan_tier`, `english_level`, `profile_completion_pct (0–100)` |
| `keywords` | Universal Keyword Lab tracker across any skill category | `skill_category`, `verdict` (`sweet_spot` 500–3,500, `low_demand` <500, `too_competitive` 5,000+, `policy_risk`), `page1_low_review_count` |
| `competitor_snapshots` | Stores top Page 1 competitor gigs captured by Chrome Extension | Tracks `reviews_count`, `orders_in_queue`, `starting_price_usd`, `delivery_days`, `has_video`, `related_tags` |
| `competitor_gap_reports` | Heavy competitor & tag gap analysis generated by the Backend Repository | Outputs `median_price_usd`, `avg_delivery_days`, `top_missing_tags`, `recommended_positioning` |
| `gigs` | Master gig entity tracking `3 + 1 Reserve` slot allocation across any skill | `skill_category`, `sub_skill_name`, `slot_role`, `sub_niche_angle`, `status` |
| `gig_versions` | Immutable snapshot history (`v1, v2...`) + automated tag recommendations | Enforces `<= 5` tags (`CHECK`), `recommended_tags`, `seo_score (0–100)`, `audit_breakdown` JSONB |
| `gig_packages` | Normalized `basic`, `standard`, `premium` pricing & deliverable ladder | `tier` unique per `gig_version_id`, `supports_24h_urgency` flag |
| `analytics_snapshots` | Time-series snapshots of Fiverr `impressions`, `clicks`, `ctr`, `orders` | Automated `diagnostic_signal` (`WEAK_THUMBNAIL_OR_TITLE`, `LOW_IMPRESSION_KEYWORD_MISMATCH`, `PIVOT_RECOMMENDED`, `DEAD_GIG_ARCHIVE_AND_REBUILD`) |
| `rotation_alerts` | Rank/SEO drop, 7-day pivot & 10–15 day rebuild alerts with delivery tracking | `alert_type` (`rank_or_seo_drop`...), `delivery_channel` (`email`, `whatsapp`), `delivery_status` |
| `notification_settings` | Per-seller alert thresholds + Email SMTP & WhatsApp delivery configuration | `alert_email`, `smtp_host`/`port`, `whatsapp_provider` (`meta_cloud_api`/`twilio`/`webhook`), `seo_drop_threshold` |
| `marketing_posts` | Benefit-driven promo post drafts for LinkedIn groups, Facebook communities & niche forums | Anti-spam platform tagging (`linkedin_group`, `facebook_community`, `niche_forum`) |
| `compliance_checklists` | Account approval pre-flight + 7-Day Boost Plan + thumbnail/portfolio checklist | Grouped by `account_approval`, `7_day_boost`, `portfolio_media` |
| `ai_optimization_jobs` | Audit history of Google Gemini optimization runs | Records `model_name`, `output_payload` JSONB, and deterministic `post_audit_score` |

---

## 3. Hybrid Backend + Extension Sync Architecture

The backend repository does the heavy analytical lifting while the lightweight Chrome Extension captures Fiverr browser data and applies approved edits:

1. **Backend Repository Server (Node.js + TypeScript + PostgreSQL/Supabase):**
   - Stores all tables in [schema.sql](./schema.sql), executes **Competitor Gap Analysis**, computes **Automated Tag Recommendations**, runs **24/7 Rank/SEO Drop & Rotation Cron Jobs**, and dispatches **Gmail SMTP Email Alerts** + **WhatsApp Cloud API / Webhook Alerts**.
2. **Offline Fallback (`chrome.storage.local`):**
   - For local/single-browser users before connecting a backend server, the extension mirrors these exact entities in `chrome.storage.local` with full JSON/CSV export & import.


---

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


---

# Fiverr Full Course In Bangla 2025 — Structured Course Notes & Tool Blueprint

- **Playlist:** [Fiverr Full Course In Bangla 2025](https://www.youtube.com/playlist?list=PLkEyU1_9VHzrMCOLUjnwRBVxTmEQxdhkM)
- **Channel:** [Hedayet-Seo Consultant](https://www.youtube.com/@Topratedfreelancerhedayet)
- **Total Videos Analyzed:** 7 (descriptions, links, and full YouTube transcripts)
- **Referenced Resource Sheet (from Video 2):** [Fiverr Gig Rank Tips Sheet (Google Docs)](https://docs.google.com/document/d/1kkDg6kNlgrXm97nzJDpG0NhlTwP3_Aaq2mxvOFNDiEI/edit?usp=sharing)

---

## Playlist Overview

| # | Video Title | Duration | Key Focus | URL |
|---|-------------|----------|-----------|-----|
| 1 | Fiverr Gig Ranking Secret – Advanced Method to Get to the 1st Page 🚀 | 11:05 | Algorithm signals, 60s gig video script formula, thumbnail/CTR, tags, first 3 orders, no auto-refresher | https://www.youtube.com/watch?v=MgTfp862Q5A |
| 2 | 🚀 ফাইবার Gig Rank করার সিক্রেট টেকনিক \| Perfect Fiverr Gig Ranking Tips \| Fiverr Gig Seo 🔥 | 17:28 | Keyword placement rules, 200-char intro, prominence & proximity, power words, image/portfolio/package SEO | https://www.youtube.com/watch?v=KSDR3TeeiV8 |
| 3 | ✅ 100% Approved Fiverr Account Creation (2026) ।। ১০০% ফাইবার সেলার একাউন্ট এপ্রুভ করুন | 16:19 | Step-by-step account setup, NID matching, profile bio, fluent English, single-niche skills, SMS/2FA | https://www.youtube.com/watch?v=OxTcf0XxQ6g |
| 4 | Fiverr Gig Keyword Research Ideas \| Rank Your Gig on 1st Page 2026 | 11:29 | Buyer-view autocomplete research, gig competition benchmarks (`500–3,000`), Page 1 low-review check, tracking sheet | https://www.youtube.com/watch?v=FMcx8BCJoDA |
| 5 | Fiverr Gig Planning For New Freelancers I Fiverr Success Tips 2026 Bangla Tutorial | 11:14 | New seller 4-gig cap, `3 + 1 Reserve` strategy, 3 sub-niche positioning angles | https://www.youtube.com/watch?v=m5kmBagS8Ks |
| 6 | What to do if Fiverr seller account is not approved? Fix "we cannot approve your Fiverr seller profile" PART-2 | 11:22 | 8 common rejection causes, AI-content humanization, duplicate account/IP rules, support NID/Passport appeal | https://www.youtube.com/watch?v=uvvO07cDZSo |
| 7 | Fiverr full course in Bangla 2025 \| Fiverr Bangla Complete Series Tutorial 2025 \| Part-1 \| Hedayet | 11:03 | Course kickoff & 4-pillar Fiverr success roadmap | https://www.youtube.com/watch?v=1tmznVL3Zbk |

---

## Core Concepts, Rules & Formulas Taught (Tool-Ready Logic)

### 1. The 4-Pillar Fiverr Success Roadmap (Video 7)
1. **Strong Seller Profile:** Clean portrait photo, 100% completed profile, compelling bio highlighting real skills & experience.
2. **Niche Selection & Unique Offer:** Pick one cohesive niche (align all allowed gigs to it), research competitors, craft a unique offer.
3. **SEO-Optimized Gig Listing:** Keyword research, unique title, optimized thumbnail & video, structured description with keyword proximity, and keyword-rich packages.
4. **Pricing, Promotion & Communication:** Competitive introductory pricing, external promotion (social media, content marketing, referrals) for early orders, niche-matched portfolio, and strong client communication.

---

### 2. Seller Account Approval & Compliance Rules (Videos 3 & 6)
**Pre-Creation & Profile Setup Requirements:**
- **NID/Passport Exact Name Match:** First 2 words in First Name, last word in Last Name if 3 words; must match official ID.
- **Unique Identity & Assets:** Fresh email, fresh phone number, unique portrait profile photo (not casual/blurry selfies or reused images), and dedicated PC/IP (no duplicate seller accounts).
- **Onboarding Choices:** *I am a freelancer* -> *Solo freelancer* -> *Both online and offline* experience (avoid *"I am just getting started"*).
- **Profile Bio:** 150+ characters, original/humanized (never copy-pasted or raw unedited ChatGPT output; Fiverr flags robotic/plagiarized text), proper punctuation spacing.
- **Languages:** Set **English** to **Fluent** (avoid Basic/Conversational).
- **Cohesive Niche & Skills:** Select 2–5 core subcategories and 8–10 tightly related *Expert* skills within one domain. **Never mix unrelated categories** (e.g., SEO + Facebook Marketing + Graphics Design + YouTube Marketing on a new seller profile).
- **Security:** Verify email + SMS phone (if locked out, wait 24 hours and retry under Security -> Add Phone), enable 2FA, set a memorable security question.
- **If Rejected ("We cannot approve your Fiverr seller profile"):** Audit against the 8 rejection causes (niche mismatch, incomplete profile, mixed categories, duplicate/AI-detected text, NID mismatch, photo/image violation, verification failure, duplicate PC/IP) and contact Fiverr Support for NID/Passport verification link.

---

### 3. Gig Planning & The "3 + 1 Reserve" Strategy (Video 5)
- **New Seller Limit:** Max **4 active gigs** (updated from 7).
- **3 + 1 Reserve Rule:** Publish **3 gigs** initially and keep **1 gig slot open**. When an existing client orders one service (e.g., On-Page SEO), upsell the logical next step (e.g., Link Building), launch the **4th gig** for that service, and ask the repeat buyer to order through it—giving the 4th gig an instant first order & review.
- **3 Sub-Niche Positioning Angles** (avoid broad high-competition terms where ranking chance is <5–10%):
  1. **Service + Specific CMS:** e.g., *On-Page SEO for WordPress / Shopify / Wix / Webflow*
  2. **Micro-Problem / Technical Fix:** e.g., *Fix Google Indexing Problem*, *Fix Google Search Console Errors*
  3. **Specific Deliverable / Bundled Niche Service:** e.g., *Niche-Relevant Backlinks*, or bundled *Forum Posting + Web 2.0 + Social Share + Classified Backlinks*

---

### 4. Fiverr Keyword Research & Competition Scoring (Videos 1, 2 & 4)
- **Research Workflow:** Use a fresh browser in buyer mode -> type sub-niche seed into Fiverr Search Bar -> collect autocomplete buyer-intent suggestions.
- **Total Gig Competition Thresholds:**
  - `< 500` total gigs -> Usually too low demand (avoid unless verified buyer need).
  - `500 – 3,000` (up to `~3,500`) total gigs -> **Sweet spot / Target low-competition range.**
  - `5,000+` total gigs -> Too competitive for new sellers.
- **Page 1 Winnability Validation:** Check Page 1 results for sellers with **0, 1, or 2 reviews** (or 4–6 reviews). Presence of low-review sellers on Page 1 confirms the keyword is winnable.
- **Competitor Audit:** Study **20–30 Page 1 gigs** (titles, descriptions, tags, packages) and log candidates in a tracking sheet (`Main Subject`, `Keyword`, `Total Gigs`, `Active/Online Gigs`, `Reference Titles`).
- **Policy Guardrail (Video 2):** Avoid promoting **third-party tool names** inside gig titles/keywords (e.g., *"RankMath On-Page SEO"*) as Fiverr's updated system may block publishing.

---

### 5. Gig SEO, Content Structure & CTR Optimization (Videos 1 & 2)

#### A. Title Formula
- **`Main Keyword + Benefit + Specificity`**
- Include **Power Words** for CTR (*Professional, Expert, Affordable, Fast, Top, Best, High Quality*).

#### B. Description Optimization
- **5-Part Description Structure:**
  1. **Hook Points** (grab buyer attention)
  2. **Buyer Problems** (show you understand their pain)
  3. **Solutions** (how you solve it)
  4. **Work Process** (step-by-step deliverables)
  5. **CTA** (clear Call-to-Action)
- **Keyword Placement Rules:**
  - Include primary keyword naturally within the **first 200 characters**.
  - Maintain **Keyword Prominence** (key positions) and **Keyword Proximity** (distributed across intro, middle, and bottom—never stuffed only in the first 2–4 lines).

#### C. 5 Search Tags ("Goldmine")
- Exactly **5 tags** per gig.
- Max **20 characters** per tag and ideally max **3 words** per tag.
- Use buyer-intent variations derived from Fiverr autocomplete + Page 1 competitors.

#### D. Pricing Packages (Basic / Standard / Premium)
- Include target keywords in **package titles and descriptions**.
- Build an **upsell value ladder** so Standard and Premium offer clearly superior value over Basic, priced competitively against Page 1 peers.

#### E. Gig Thumbnail / Image Rules
- Include **big bold text** (heading + keyword subheading), **real human face** (avoid AI faces), and high-contrast colors.
- **Filename SEO:** Rename the image file to include the target keyword before uploading.
- **Restrictions:** No third-party badges, no Fiverr logos, no contact info (WhatsApp/email), no copyrighted/copied images.

#### F. 60-Second Gig Intro Video Formula (Video 1 & 2)
*Fiverr notes gigs with videos see up to **200% more conversions** and **40% higher ranking chance**.*
- **Max Length:** 60 seconds recommended (hard cap < 75 seconds).
- **5-Block Script Structure:**
  - `0–5s` **Hook (Stop Scrolling):** Address buyer's problem / ask a curiosity question (do NOT open with your name).
  - `5–15s` **Authority & Trust:** Name, experience, results/proof.
  - `15–40s` **Service & Differentiation:** What you do, your process, why you stand out.
  - `40–55s` **Benefits & Outcome:** Rankings, traffic, sales, business impact.
  - `55–60s` **CTA:** *"Order now"* or *"Message me before placing an order"*.
- **Production Checklist:** Visual/screen change in first 2–3 seconds, **subtitles** (essential for non-native English clarity), eye contact, clean single-color wall/curtain background, scripted delivery.

#### G. Portfolio & Launch Activity Rules
- **Portfolio:** Only show samples matching that specific gig's service (create natural niche-specific samples; avoid generic unedited AI outputs).
- **First 3 Orders & Consistency:** External promotion (LinkedIn, social media, outside clients) to win the first 2–3 orders + maintain fast response time, on-time delivery, and strong reviews.
- **Auto-Refresher Warning:** Never use browser auto-refresh extensions or automation tools—Fiverr's AI detects them and penalizes/bans gigs.

---

## Tool Ideas We Can Build From These Concepts

1. **Fiverr Gig SEO & Keyword Validator / Studio (Web App)**
   - **Keyword Tracker & Scorer:** Input keyword, total gigs, online gigs, and Page 1 low-review count -> auto-scores against Hedayet's benchmarks (`<500` low demand, `500–3,500` sweet spot, `5,000+` too competitive) + flags banned third-party tool names.
   - **Gig Listing Builder & Live SEO Linter:**
     - Title builder using `Main Keyword + Benefit + Specificity` + power-word suggestions.
     - 5-Tag validator enforcing `<= 20 chars` & `<= 3 words` per tag.
     - Description editor checking the 5-part structure (Hook -> Problem -> Solution -> Process -> CTA), **first 200-char keyword check**, and **keyword proximity/distribution** across intro, middle, and conclusion.
     - Package ladder planner (Basic / Standard / Premium keyword & upsell check).
   - **60-Second Video Script Generator:** Generates and times a 5-beat (`0–5s`, `5–15s`, `15–40s`, `40–55s`, `55–60s`) gig intro script based on service & target keyword, with production checklist.
   - **Account Approval & 3+1 Gig Planner:** Interactive pre-flight audit for NID match, single-niche consistency, AI-text humanization check, and tracking the 3 initial gigs + 1 reserve upsell slot.

---

## Supplementary Video Added: Video 8 (Account Creation & Profile Approval)

- **Title:** How to Create A Fiverr Account Bangla Tutorial 2024 | Fiverr Account Approve |Approve Fiverr Account
- **URL:** https://www.youtube.com/watch?v=6i5vNUPa14c
- **Channel:** [Digital Marketing Live Course](https://www.youtube.com/@DigitalMarketingLiveCourse)
- **Duration:** `1:00:50` (Published Oct 2, 2023)
- **Transcript Caveat:** YouTube provides **no Bangla caption track** for this video—only a sparse **English-only auto-caption** track (`10` chapter headings + `184` English word/phrase segments, `3,646` chars total). The notes below reflect what is explicitly evidenced across the 10 chapters and transcript.

### What Is Covered (10 Chapters — Account Setup Through Profile Finalization, Pre-Gig)
*Note: This video focuses on **creating and getting a Fiverr seller account approved** up to the "Continue and create your [gig]" screen, rather than full gig creation/SEO.*

1. **Chapter 1 — Account Setup:** Shows sign-up via **Continue with Google**, lowercase username (`small letter`), and onboarding options (*"I am just getting started"* -> *"freelancing online"* -> *"Complete your profile"*). *(Compare with Hedayet's Video 3, which recommends `Continue with Email` and `Both online and offline` experience.)*
2. **Chapter 2 — Profile Information:** Setting full name and profile headline/tagline (e.g., `Digital Marketer`).
3. **Chapter 3 — Bio Template & Core Skills:**
   - **Bio Template:** *"Hi, I am [Name]. I am a certified digital marketer with 2+ years experience... specialist [in] Google Ads / AdWords expert... delivering results to clients globally. I am a full-time freelancer with digital marketing. If you need to grow your company/business with [marketing], please message me."*
   - **Skills:** `Digital Marketing`, `Social Media Marketing`, `Search Engine Marketing`, `Facebook Ads`, `Google Ads`.
4. **Chapters 4 & 5 — Education & Certifications:** Adding country (`Bangladesh`), degree/major (`Computer Science`), and platform/course certifications (`Google Display`, `Google Shopping Ads`, `Facebook`, `Digital Marketing Live Course Certificate`).
5. **Chapter 6 — Password Security (Google Sign-Up Flow):** Setting a manual Fiverr password in Account Settings using uppercase, lowercase, and numbers.
6. **Chapter 7 — Phone Verification:** Selecting `Bangladesh` (`+88`) and completing **Verify by SMS**.
7. **Chapter 8 — Security Questions:** Setting a private Security Question in Account Security.
8. **Chapter 9 — Occupation & Sub-Skills:** Selecting Occupation + sub-services (`Search Engine Marketing`, `Social Media Marketing`, `Marketing Strategy`, `E-commerce`, `Display Advertising`, `Marketing Advice`, plus `Graphic Design` / `Social Media Design` / `Cover Design`). *(Compare with Hedayet's Video 6 warning against mixing unrelated categories on new accounts.)*
9. **Chapter 10 — Profile Finalization & Warnings:**
   - Tracking profile completion percentage (`75%+`) before clicking *"Continue and create your [gig]"*.
   - **Certification Removal Warning:** Fiverr displayed a notice removing an entered certification (`"we had removed your [certification] because it..."`), showing Fiverr rejects/strips unsupported or non-standard certification entries.
   - **Device & Network Hygiene:** Keep one seller account per device and avoid shared network/IP conflicts (`device` / `net` warning).

---

## Supplementary Video Added: Video 9 (7-Day Gig Boost & Post-Publish Growth Plan)

- **Title:** Fiverr Gig Boost in 7 Days – How to Get Orders on Fiverr Fast
- **URL:** https://www.youtube.com/watch?v=1zl-8sPup3s
- **Channel:** [The Creative Bilal](https://www.youtube.com/@TheCreativeBilal)
- **Duration:** `6:58` (Published Aug 23, 2025)
- **Transcript:** Hindi auto-captions (`50` segments, `6,103` chars total)

### Core Concepts, Rules & Action Plan (Tool-Ready Logic)
- **50/50 Launch Rule:** Creating/publishing a gig is only **50% of the job**; the other **50%** is feeding positive signals into Fiverr's algorithm without paid ads, VVRO, or fake clicks.
- **7-Day Gig Boost Plan:**
  1. **Day 1 — Targeted "Share Gig" Promotion:** Never spam links everywhere or write *"Please check my gig."* Share only in relevant **LinkedIn groups**, **professional niche forums**, and **targeted Facebook communities**, leading with **buyer benefits**.
  2. **Days 2–3 — Multi-Gig Authority (2–3+ Gigs):** Having only 1 gig makes a seller look inexperienced. Publish **2–3+ complementary gigs** ("multiple flavors") so buyers see depth and pick an option.
  3. **Day 4 — Initial Orders & Foundation Reviews:** Creator suggests getting 2–3 initial orders ($20–$50 range, 5-star delivery) from acquaintances on Fiverr to overcome the zero-review trust barrier. *(Compliance note: tool should warn users that Fiverr ToS prohibits review/feedback manipulation or non-genuine orders.)*
  4. **Day 5 — "Learn from Fiverr" Free Course Badge:** Complete Fiverr's official free courses to display the **"Learn from Fiverr"** badge on your profile for higher buyer trust and platform preference.
  5. **Day 7 — Analytics Diagnosis & 7–15 Day Pivot Rule:**
     - **High/OK Impressions + Low Clicks (CTR):** Thumbnail image / title is weak -> redesign gig image & title.
     - **Low/Zero Impressions:** Wrong keywords or wrong niche -> redo keyword/niche research.
     - **7–10 / 10–15 Day Pivot Trigger:** If analytics show no positive trend after 7–10 days (or no orders in 10–15 days), edit and reposition the gig toward higher-demand angles.
- **Daily "Online Sellers" Filter Hack:** Stay actively logged in for **at least 10–15 minutes daily** so Fiverr's algorithm pushes your active profile and buyers using the **"Online Sellers"** filter can message and hire you immediately.

---

## Supplementary Video Added: Video 10 (5 Secret Tips & 10–15 Day Rotation Cycle)

- **Title:** How to Rank Your Fiverr Gig on First Page | 5 Secret Tips
- **URL:** https://www.youtube.com/watch?v=eYkdr0mtzUY
- **Channel:** [Lets Uncover](https://www.youtube.com/@LetsUncover) (Soban Tariq)
- **Duration:** `11:51` (Published Oct 22, 2025)
- **Transcript:** Hindi auto-captions (`91` segments, `12,972` chars total)

### Core Concepts, Rules & Strategies
1. **Gig Video Competitor-Synthesis Formula (+40% Visibility Claim):**
   - Search your main keyword -> find **3–4 gigs** with videos that get strong orders -> download/transcribe their scripts -> combine them via AI into a fresh **100–150 word (~30–60s)** battle-tested script -> record on camera with light background music.
2. **Long-Tail Keyword + "Most Recent" Order Validation:**
   - Avoid 100K+ competition (starves new gigs to 2–3 impressions; you need ~40–50 Page 1 test impressions) AND avoid dead 100–150 gig keywords where nobody gets recent orders.
   - Check the **top 4–6 ranking gigs** -> **Reviews -> Most Recent** to confirm steady daily/monthly order velocity.
3. **Trending Software / New Skill First-Mover + Kickstart Plan ($15):**
   - Launch immediately on newly hyped tools/skills getting 4–5 orders/day before competition explodes. Mentions **Fiverr Kickstart Plan ($15)** for competitor analytics.
4. **10–15 Day Continuous Testing & Delete/Rebuild Cycle (4-Gig Cap):**
   - Fill all **4 gig slots** (1/day) testing different titles, keywords, copy, thumbnails, and pricing packages.
   - Monitor for **10–15 days**: **keep** gigs with steadily growing impressions; **delete & rebuild** "dead gigs" (brief spike then 0 impressions/clicks for 4–5 days) so Fiverr re-indexes them fresh. Repeat over 2–3 months to discover winning gigs.
5. **100% Profile + Fiverr Built-In Portfolio (`Create Portfolio`):**
   - Add project details, **PDF case studies**, pricing, and category, and attach to relevant gigs (explicitly supports outside-of-Fiverr work samples).

---

## Supplementary Video Added: Video 11 (Fiverr Search & Recommendation Factors)

- **Title:** Fiverr-এ Gig Rank করার সিক্রেট! | How to Make Money on Fiverr
- **URL:** https://www.youtube.com/watch?v=AWXoVjD0L-E
- **Channel:** [ProTec House](https://www.youtube.com/@protechouse) (Md Rabbi Hassan)
- **Duration:** `10:06` (Published Oct 24, 2026)
- **Transcript:** Bangla auto-captions (`76` segments, `7,801` chars total, 12 chapters)

### 6 Core Search & Recommendation Ranking Factors
1. **Relevancy (#1 Most Important Factor):** Match **buyer search intent** closely, not just raw keywords (e.g., `"I will convert PDF to Excel with accurate data entry"` beats generic `"I will do data entry"` for `"PDF to Excel data entry"`).
2. **Historical Appeal (Behavioral Signals):** Prior search-to-gig **clicks, package views, inbox messages, and order conversions** determine whether Fiverr keeps recommending a gig after initial impressions.
3. **Client Satisfaction & Private Reviews:** Fiverr collects **private buyer reviews** post-order. Weak satisfaction causes inquiries to dry up after 3–4 orders even if public stars look good.
4. **Pricing Strategy:** Low price alone does not win Page 1; start competitively with **expanded service value**, then raise prices once orders & reviews build.
5. **Availability & Responsiveness:** Being marked *"currently available to take orders"* and replying quickly boosts search priority.
6. **Personalization (Language & Urgency):** Search results personalize per buyer based on **profile languages** (e.g., European/non-English languages) and **delivery urgency** (e.g., `"within 24 hours"` fast-delivery gigs).

---

## Supplementary Video Added: Video 12 (Title-to-Tag Alignment & Queue Audit)

- **Title:** How to Rank Your Fiverr Gig on Top & Get More Orders
- **URL:** https://www.youtube.com/watch?v=KpReQKpLQVg
- **Channel:** [Ghufran Haadi](https://www.youtube.com/@ghufranhaadi34)
- **Duration:** `5:57` (Published Sep 20, 2026)
- **Transcript:** Hindi auto-captions (`48` segments, `5,568` chars total)

### On-Page Alignment Rules (Title + Meta Tags)
1. **Title Must Weave Multiple Exact Buyer-Searched Phrases:** Avoid generic descriptive prose without autocomplete buyer search terms; combine multiple exact high-intent search phrases naturally in the Title.
2. **Strict Title-to-Tag Alignment (5 Related Tags):** Never use generic/broad noun tags (`shopping`, `fashion`, `gift`). Populate all 5 meta tags with the **exact buyer-searched keyword phrases** targeted in your Title.
3. **Competitor "Orders in Queue" Audit:** Inspect Page 1 gigs that currently have **Orders in Queue**, and check both their **Title** and bottom **Related Search Tags** to verify demand and keyword alignment.





---

## Full SQL Schema (schema.sql)

```sql
-- Backend Database Schema: Fiverr Pro Studio (Universal Multi-Skill Commercial Edition)
-- Compatible with PostgreSQL 15+ / Supabase

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Seller Profiles (Multi-Skill Support, Account Hygiene & Commercial License)
CREATE TABLE seller_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(60) UNIQUE NOT NULL,
    nid_full_name VARCHAR(120) NOT NULL,
    primary_niche VARCHAR(80) NOT NULL DEFAULT 'general',
    extra_skills TEXT[] NOT NULL DEFAULT '{}',
    ui_language VARCHAR(8) NOT NULL DEFAULT 'en' CHECK (ui_language IN ('en', 'bn')),
    english_level VARCHAR(20) NOT NULL DEFAULT 'fluent' CHECK (english_level IN ('basic', 'conversational', 'fluent', 'native')),
    extra_languages TEXT[] NOT NULL DEFAULT '{}',
    onboarding_experience VARCHAR(40) NOT NULL DEFAULT 'both_online_and_offline',
    profile_completion_pct SMALLINT NOT NULL DEFAULT 0 CHECK (profile_completion_pct BETWEEN 0 AND 100),
    has_learn_from_fiverr_badge BOOLEAN NOT NULL DEFAULT FALSE,
    available_for_orders BOOLEAN NOT NULL DEFAULT TRUE,
    two_factor_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    unique_device_ip_verified BOOLEAN NOT NULL DEFAULT FALSE,
    plan_tier VARCHAR(16) NOT NULL DEFAULT 'free' CHECK (plan_tier IN ('free', 'pro', 'agency')),
    license_key VARCHAR(128),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Universal Keyword Research Lab (Any Fiverr Skill)
CREATE TABLE keywords (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    seller_id UUID NOT NULL REFERENCES seller_profiles(id) ON DELETE CASCADE,
    skill_category VARCHAR(80) NOT NULL,
    main_subject VARCHAR(120) NOT NULL,
    keyword VARCHAR(120) NOT NULL,
    total_gigs INTEGER NOT NULL CHECK (total_gigs >= 0),
    online_sellers_count INTEGER CHECK (online_sellers_count >= 0),
    page1_low_review_count SMALLINT NOT NULL DEFAULT 0 CHECK (page1_low_review_count >= 0),
    page1_orders_in_queue_count SMALLINT NOT NULL DEFAULT 0 CHECK (page1_orders_in_queue_count >= 0),
    recent_order_velocity VARCHAR(16) NOT NULL DEFAULT 'unknown' CHECK (recent_order_velocity IN ('high', 'medium', 'low', 'unknown')),
    verdict VARCHAR(24) NOT NULL CHECK (verdict IN ('sweet_spot', 'low_demand', 'too_competitive', 'policy_risk')),
    has_banned_tool_name BOOLEAN NOT NULL DEFAULT FALSE,
    competitor_titles JSONB NOT NULL DEFAULT '[]'::jsonb,
    competitor_tags JSONB NOT NULL DEFAULT '[]'::jsonb,
    captured_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (seller_id, keyword)
);

-- 3. Competitor Page-1 Audit Snapshots & Gap Analysis
CREATE TABLE competitor_snapshots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    keyword_id UUID NOT NULL REFERENCES keywords(id) ON DELETE CASCADE,
    gig_url TEXT NOT NULL,
    title VARCHAR(160) NOT NULL,
    reviews_count INTEGER NOT NULL DEFAULT 0,
    orders_in_queue INTEGER NOT NULL DEFAULT 0,
    starting_price_usd NUMERIC(10, 2),
    delivery_days SMALLINT,
    has_video BOOLEAN NOT NULL DEFAULT FALSE,
    related_tags TEXT[] NOT NULL DEFAULT '{}',
    captured_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Gigs (Tracks 3+1 Slot Capacity Across Any Skill Category)
CREATE TABLE gigs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    seller_id UUID NOT NULL REFERENCES seller_profiles(id) ON DELETE CASCADE,
    target_keyword_id UUID REFERENCES keywords(id) ON DELETE SET NULL,
    skill_category VARCHAR(80) NOT NULL,
    sub_skill_name VARCHAR(100) NOT NULL,
    fiverr_gig_slug VARCHAR(160),
    fiverr_url TEXT,
    slot_role VARCHAR(16) NOT NULL CHECK (slot_role IN ('core_1', 'core_2', 'core_3', 'reserve_4', 'archived')),
    sub_niche_angle VARCHAR(32) NOT NULL CHECK (sub_niche_angle IN ('service_plus_platform', 'micro_fix', 'bundled_deliverable', 'custom_specialty')),
    status VARCHAR(20) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'needs_pivot', 'dead_rebuild', 'archived')),
    current_version_number INTEGER NOT NULL DEFAULT 1,
    published_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Immutable Gig Versions (Preserves Copy Across 10-15 Day Rebuilds)
CREATE TABLE gig_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    gig_id UUID NOT NULL REFERENCES gigs(id) ON DELETE CASCADE,
    version_number INTEGER NOT NULL CHECK (version_number >= 1),
    source VARCHAR(16) NOT NULL CHECK (source IN ('manual', 'fiverr_sync', 'gemini_ai')),
    title VARCHAR(120) NOT NULL,
    category_path TEXT[] NOT NULL DEFAULT '{}',
    primary_keyword VARCHAR(120) NOT NULL,
    tags TEXT[] NOT NULL DEFAULT '{}' CHECK (COALESCE(array_length(tags, 1), 0) <= 5),
    recommended_tags TEXT[] NOT NULL DEFAULT '{}',
    description TEXT NOT NULL,
    has_gig_video BOOLEAN NOT NULL DEFAULT FALSE,
    has_portfolio_pdf BOOLEAN NOT NULL DEFAULT FALSE,
    seo_score SMALLINT NOT NULL DEFAULT 0 CHECK (seo_score BETWEEN 0 AND 100),
    audit_breakdown JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (gig_id, version_number)
);
);

-- 6. Gig Pricing Packages (Basic / Standard / Premium Value Ladder)
CREATE TABLE gig_packages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    gig_version_id UUID NOT NULL REFERENCES gig_versions(id) ON DELETE CASCADE,
    tier VARCHAR(16) NOT NULL CHECK (tier IN ('basic', 'standard', 'premium')),
    title VARCHAR(80) NOT NULL,
    description TEXT NOT NULL,
    delivery_days SMALLINT NOT NULL CHECK (delivery_days >= 1),
    price_usd NUMERIC(10, 2) NOT NULL CHECK (price_usd >= 5),
    revisions SMALLINT, -- NULL represents unlimited revisions
    supports_24h_urgency BOOLEAN NOT NULL DEFAULT FALSE,
    UNIQUE (gig_version_id, tier)
);

-- 7. Time-Series Gig Analytics & Diagnostic Snapshots
CREATE TABLE analytics_snapshots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    gig_id UUID NOT NULL REFERENCES gigs(id) ON DELETE CASCADE,
    impressions INTEGER NOT NULL DEFAULT 0 CHECK (impressions >= 0),
    clicks INTEGER NOT NULL DEFAULT 0 CHECK (clicks >= 0),
    ctr NUMERIC(6, 2) NOT NULL DEFAULT 0.00,
    orders INTEGER NOT NULL DEFAULT 0 CHECK (orders >= 0),
    cancellations INTEGER NOT NULL DEFAULT 0 CHECK (cancellations >= 0),
    diagnostic_signal VARCHAR(48) NOT NULL DEFAULT 'OK' CHECK (
        diagnostic_signal IN (
            'OK',
            'WEAK_THUMBNAIL_OR_TITLE',
            'LOW_IMPRESSION_KEYWORD_MISMATCH',
            'PIVOT_RECOMMENDED',
            'DEAD_GIG_ARCHIVE_AND_REBUILD'
        )
    ),
    captured_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Background Rotation, Rank-Drop & Notification Alerts
CREATE TABLE rotation_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    gig_id UUID REFERENCES gigs(id) ON DELETE CASCADE,
    seller_id UUID NOT NULL REFERENCES seller_profiles(id) ON DELETE CASCADE,
    alert_type VARCHAR(36) NOT NULL CHECK (
        alert_type IN ('rank_or_seo_drop', '7_day_pivot', '10_15_day_rebuild', 'ctr_warning', 'daily_online_reminder')
    ),
    message TEXT NOT NULL,
    delivery_channel VARCHAR(24) NOT NULL DEFAULT 'in_app' CHECK (delivery_channel IN ('in_app', 'email', 'whatsapp', 'email_and_whatsapp')),
    delivery_status VARCHAR(16) NOT NULL DEFAULT 'pending' CHECK (delivery_status IN ('pending', 'sent', 'failed')),
    is_resolved BOOLEAN NOT NULL DEFAULT FALSE,
    triggered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at TIMESTAMPTZ
);

-- 8B. Seller Notification Channel Preferences (Email SMTP & WhatsApp)
CREATE TABLE notification_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    seller_id UUID UNIQUE NOT NULL REFERENCES seller_profiles(id) ON DELETE CASCADE,
    email_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    alert_email VARCHAR(160),
    smtp_host VARCHAR(120) DEFAULT 'smtp.gmail.com',
    smtp_port SMALLINT DEFAULT 465,
    whatsapp_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    whatsapp_phone VARCHAR(32),
    whatsapp_provider VARCHAR(24) DEFAULT 'meta_cloud_api' CHECK (whatsapp_provider IN ('meta_cloud_api', 'twilio', 'webhook')),
    seo_drop_threshold SMALLINT NOT NULL DEFAULT 10, -- alert if score drops >= 10 pts
    ctr_drop_threshold NUMERIC(4, 2) NOT NULL DEFAULT 1.00,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8C. Competitor Market Gap Reports (Generated by Repository Backend)
CREATE TABLE competitor_gap_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    keyword_id UUID NOT NULL REFERENCES keywords(id) ON DELETE CASCADE,
    seller_id UUID NOT NULL REFERENCES seller_profiles(id) ON DELETE CASCADE,
    median_price_usd NUMERIC(10, 2),
    avg_delivery_days NUMERIC(4, 1),
    top_missing_tags TEXT[] NOT NULL DEFAULT '{}',
    recommended_positioning TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8D. Fiverr Buyer Message & Order Events (Detected 24/7 via Gmail IMAP -> Instant Email/WhatsApp Alert)
CREATE TABLE fiverr_inbox_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    seller_id UUID NOT NULL REFERENCES seller_profiles(id) ON DELETE CASCADE,
    fiverr_event_type VARCHAR(24) NOT NULL CHECK (fiverr_event_type IN ('new_message', 'new_order', 'order_revision', 'other')),
    buyer_username VARCHAR(80),
    message_snippet TEXT,
    ai_suggested_reply TEXT,
    notified_via VARCHAR(24) NOT NULL DEFAULT 'email',
    received_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. 7-Day Launch Marketing Posts (LinkedIn / Niche Forums / FB Communities)
CREATE TABLE marketing_posts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    gig_id UUID NOT NULL REFERENCES gigs(id) ON DELETE CASCADE,
    platform VARCHAR(24) NOT NULL CHECK (platform IN ('linkedin_group', 'facebook_community', 'niche_forum')),
    headline VARCHAR(160) NOT NULL,
    body TEXT NOT NULL,
    status VARCHAR(16) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'ready', 'shared')),
    shared_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Account Pre-Flight & 7-Day Launch Checklists
CREATE TABLE compliance_checklists (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    seller_id UUID NOT NULL REFERENCES seller_profiles(id) ON DELETE CASCADE,
    checklist_group VARCHAR(24) NOT NULL CHECK (checklist_group IN ('account_approval', '7_day_boost', 'portfolio_media')),
    item_key VARCHAR(64) NOT NULL,
    is_completed BOOLEAN NOT NULL DEFAULT FALSE,
    notes TEXT,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (seller_id, checklist_group, item_key)
);

-- 11. Gemini AI Optimization Audit Log
CREATE TABLE ai_optimization_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    gig_id UUID NOT NULL REFERENCES gigs(id) ON DELETE CASCADE,
    model_name VARCHAR(64) NOT NULL,
    target_keyword VARCHAR(120) NOT NULL,
    output_payload JSONB NOT NULL,
    post_audit_score SMALLINT CHECK (post_audit_score BETWEEN 0 AND 100),
    status VARCHAR(16) NOT NULL DEFAULT 'completed' CHECK (status IN ('completed', 'failed')),
    error_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for fast repository queries & time-series rotation checks
CREATE INDEX idx_gigs_seller_status ON gigs(seller_id, status);
CREATE INDEX idx_gig_versions_gig_ver ON gig_versions(gig_id, version_number DESC);
CREATE INDEX idx_keywords_seller_verdict ON keywords(seller_id, verdict);
CREATE INDEX idx_analytics_gig_time ON analytics_snapshots(gig_id, captured_at DESC);
CREATE INDEX idx_alerts_seller_open ON rotation_alerts(seller_id, is_resolved, triggered_at DESC);

```