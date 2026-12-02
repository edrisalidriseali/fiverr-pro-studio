# Fiverr Pro Studio

Universal Multi-Skill Fiverr Gig SEO, Competitor Gap Analysis & 24/7 Alert Monorepo.

## Architecture
- `packages/seo-engine` — Offline deterministic 12-video SEO scoring (`0–100`), anti-AI humanizer guardrail, automated 5-tag recommender, keyword competition scorer (`500–3,500` sweet spot), market gap analyzer, and 7–15 day gig rotation engine.
- `apps/backend` — 24/7 Node.js + Fastify + TypeScript API, dual PostgreSQL/Supabase + local JSON store, Skill-Aware Google Gemini AI optimizer, Gmail SMTP (`nodemailer`) email alerts, Gmail IMAP (`imapflow`) 24/7 Fiverr buyer message watcher, WhatsApp adapters (`meta_cloud_api` / `callmebot` / `webhook`), and `node-cron` workers.
- `apps/web` — Bilingual (`English` / `বাংলা`) React 19 dashboard with separate 1-Click Copy gig cards, Competitor Gap Reports, 1-Click Fiverr Search Capture Bookmarklet, Thumbnail Visual Auditor, and Alert Settings.

## Local Development

```bash
# 1. Install dependencies
npm install

# 2. Configure .env (copy .env.example to .env and fill credentials; NEVER commit .env)
cp .env.example .env

# 3. Build & run tests
npm run build
npm test

# 4. Start 24/7 backend server (port 4000)
npm --workspace=@fiverr-pro-studio/backend start

# 5. Start web dashboard (port 5173)
npm --workspace=@fiverr-pro-studio/web run dev
```

## Free-Tier Cloud Deployment
1. **Database (Free):** Create a Supabase project, run `schema.sql` in the SQL Editor, and set `DATABASE_URL` in Render environment variables.
2. **Backend (Free):** Deploy `apps/backend` to Render Free Tier (`npm install && npm run build`, start command `npm --workspace=@fiverr-pro-studio/backend start`).
3. **Anti-Sleep & 24/7 Cron (Free):**
   - Point **UptimeRobot** or **cron-job.org** to `GET /health` every 5–10 minutes.
   - Add `BACKEND_AUDIT_URL` and `CRON_SECRET` as GitHub Repository Secrets to activate `.github/workflows/cron-audit.yml` (runs every 30 minutes).
4. **Web UI (Free):** Deploy `apps/web` (`npm run build`, output directory `apps/web/dist`) on Vercel or Cloudflare Pages.
