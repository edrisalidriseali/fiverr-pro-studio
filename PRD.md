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
