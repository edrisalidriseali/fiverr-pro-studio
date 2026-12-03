import Fastify, { type FastifyInstance } from 'fastify';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  SKILL_PRESETS,
  analyzeCompetitorGap,
  auditGigSeo,
  buildStarterDraftForSkill,
  diagnoseGigRotation,
  evaluateKeyword,
  recommendTags,
  resolveSkillPreset,
  type CompetitorGigSnapshot,
  type GigDraftInput,
  type SkillCategoryId,
  type SubNicheAngle
} from '@fiverr-pro-studio/seo-engine';
import type { AppConfig } from './config.js';
import type { StudioRepository } from './db/repository.js';
import {
  generateKeywordCandidatesWithGemini,
  optimizeGigWithGemini
} from './services/geminiClient.js';
import { sendStructuredEmailAlert } from './services/emailNotifier.js';
import { sendWhatsAppAlert } from './services/whatsappNotifier.js';
import {
  extractKeywordsFromRawText,
  fetchApifyRunAndDataset,
  filterVerifiedPipelineKeywords,
  parseApifyDatasetItems,
  startApifyRun,
  type ApifyParsedKeywordGroup
} from './services/apifyClient.js';
import { runScheduledAudit } from './workers/auditWorker.js';

function maskEmail(email: string): string {
  const trimmed = email.trim();
  if (!trimmed || !trimmed.includes('@')) return '';
  const [local, domain] = trimmed.split('@');
  const prefix = local.slice(0, Math.min(2, local.length));
  return `${prefix}***@${domain}`;
}

function maskPhone(phone: string): string {
  const trimmed = phone.trim();
  if (trimmed.length <= 5) return trimmed ? '***' : '';
  return `${trimmed.slice(0, 4)}***${trimmed.slice(-3)}`;
}

async function saveParsedApifyGroups(
  repo: StudioRepository,
  skillCategory: SkillCategoryId,
  groups: ApifyParsedKeywordGroup[]
) {
  const savedRecords = [];
  for (const group of groups) {
    const competitors = group.competitors;
    const page1LowReviewCount = competitors.filter((c) => c.reviewsCount <= 2).length;
    const page1OrdersInQueueCount = competitors.reduce((sum, c) => sum + Math.max(0, c.ordersInQueue), 0);
    const reportedTotal = group.totalGigsAvailable ?? competitors.length;

    const evaluation = evaluateKeyword({
      skillCategory,
      mainSubject: group.keyword,
      keyword: group.keyword,
      totalGigs: reportedTotal,
      page1LowReviewCount,
      page1OrdersInQueueCount,
      recentOrderVelocity: page1LowReviewCount > 0 ? 'medium' : 'unknown'
    });

    const gapReport = analyzeCompetitorGap({
      skillCategory,
      keyword: group.keyword,
      competitors
    });

    const record = await repo.upsertKeywordResearch({
      skillCategory,
      mainSubject: group.keyword,
      keyword: group.keyword,
      totalGigs: reportedTotal,
      evaluation,
      competitors,
      gapReport
    });
    savedRecords.push(record);
  }
  return savedRecords;
}

export function buildApp(params: {
  config: AppConfig;
  repo: StudioRepository;
  dbMode: 'postgres' | 'supabase_rest' | 'local_json';
}): FastifyInstance {
  const { config, repo, dbMode } = params;
  const app = Fastify({ logger: false });
  const rateBuckets = new Map<string, number[]>();

  const consumeRateLimit = (bucketKey: string, maxRequests = 8, windowMs = 10 * 60 * 1000): boolean => {
    const now = Date.now();
    const hits = (rateBuckets.get(bucketKey) ?? []).filter((ts) => now - ts < windowMs);
    if (hits.length >= maxRequests) {
      rateBuckets.set(bucketKey, hits);
      return false;
    }
    hits.push(now);
    rateBuckets.set(bucketKey, hits);
    return true;
  };

  // Basic CORS headers so standalone Web UI / optional Bookmarklet can call backend
  app.addHook('onRequest', async (request, reply) => {
    reply.header('Access-Control-Allow-Origin', '*');
    reply.header('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
    reply.header('Access-Control-Allow-Headers', 'Content-Type,Authorization,x-cron-secret');
    if (request.method === 'OPTIONS') {
      return reply.code(204).send();
    }
  });

  app.get('/health', async () => ({
    status: 'ok',
    service: 'fiverr-pro-studio-backend',
    dbMode,
    timestamp: new Date().toISOString()
  }));

  app.get('/api/skills', async () => {
    const state = repo.getState();
    return {
      builtInPresets: Object.values(SKILL_PRESETS),
      customSkills: state.customSkills.map((s) => resolveSkillPreset(s))
    };
  });

  app.post<{ Body: { name: string } }>('/api/skills/custom', async (request, reply) => {
    const name = request.body?.name?.trim();
    if (!name) return reply.code(400).send({ error: 'Skill name is required.' });
    const customSkills = await repo.addCustomSkill(name);
    return { customSkills, preset: resolveSkillPreset(name) };
  });

  app.get('/api/gigs', async () => ({
    gigs: repo.getState().gigs
  }));

  app.post<{
    Body: GigDraftInput & {
      subSkillName?: string;
      slotRole?: 'core_1' | 'core_2' | 'core_3' | 'reserve_4' | 'archived';
      subNicheAngle?: SubNicheAngle;
      fiverrUrl?: string;
      publishedAt?: string;
    };
  }>('/api/gigs', async (request, reply) => {
    const body = request.body;
    const primaryKeyword = body?.primaryKeyword?.trim() ?? '';
    if (!primaryKeyword) {
      return reply.code(400).send({ error: 'primaryKeyword is required.' });
    }
    const title = body.title?.trim() || `I will deliver ${primaryKeyword}`.slice(0, 80);
    const normalizedBody: GigDraftInput = {
      ...body,
      primaryKeyword,
      title,
      tags: Array.isArray(body.tags) ? body.tags : [],
      description: body.description ?? '',
      packages: Array.isArray(body.packages) ? body.packages : []
    };

    const audit = auditGigSeo(normalizedBody);
    const recommendedTags = recommendTags({
      skillCategory: body.skillCategory || 'general',
      primaryKeyword,
      title
    });

    const gig = await repo.createGig({
      skillCategory: body.skillCategory || 'general',
      subSkillName: body.subSkillName || primaryKeyword,
      slotRole: body.slotRole ?? 'core_1',
      subNicheAngle: body.subNicheAngle ?? 'service_plus_platform',
      fiverrUrl: body.fiverrUrl,
      publishedAt: body.publishedAt,
      initialVersion: {
        ...normalizedBody,
        source: 'manual',
        recommendedTags,
        audit
      }
    });

    return reply.code(201).send({ gig });
  });

  app.post<{
    Params: { id: string };
    Body: GigDraftInput & { source?: 'manual' | 'fiverr_sync' | 'gemini_ai' };
  }>('/api/gigs/:id/versions', async (request, reply) => {
    const gig = repo.getGigById(request.params.id);
    if (!gig) return reply.code(404).send({ error: 'Gig not found.' });

    const body = request.body;
    const audit = auditGigSeo(body);
    const kwRecord = repo
      .getState()
      .keywords.find((k) => k.keyword.toLowerCase() === body.primaryKeyword.toLowerCase());

    const recommendedTags = recommendTags({
      skillCategory: body.skillCategory || gig.skillCategory,
      primaryKeyword: body.primaryKeyword,
      title: body.title,
      competitors: kwRecord?.competitors
    });

    const version = await repo.addGigVersion(gig.id, {
      ...body,
      source: body.source ?? 'manual',
      recommendedTags,
      audit
    });

    return reply.code(201).send({ version });
  });

  app.delete<{ Params: { id: string } }>('/api/gigs/:id', async (request, reply) => {
    const deleted = await repo.deleteGig(request.params.id);
    if (!deleted) return reply.code(404).send({ error: 'Gig not found.' });
    return { ok: true, id: request.params.id };
  });

  app.post<{
    Params: { id: string };
    Body: { geminiApiKey?: string; draft?: Partial<GigDraftInput> };
  }>('/api/gigs/:id/optimize', async (request, reply) => {
    if (!consumeRateLimit(`optimize:${request.ip}`, 15)) {
      return reply.code(429).send({ error: 'Optimization rate limit reached. Please try again in a few minutes.' });
    }
    const gig = repo.getGigById(request.params.id);
    if (!gig) return reply.code(404).send({ error: 'Gig not found.' });

    const latest = gig.versions[gig.versions.length - 1];
    const incoming = request.body?.draft ?? {};
    const effectiveDraft: GigDraftInput = {
      ...latest,
      ...incoming,
      skillCategory: (incoming.skillCategory || latest.skillCategory).trim(),
      primaryKeyword: (incoming.primaryKeyword || latest.primaryKeyword).trim()
    };

    const kwRecord = repo
      .getState()
      .keywords.find((k) => k.keyword.toLowerCase() === effectiveDraft.primaryKeyword.toLowerCase());

    try {
      const optimized = await optimizeGigWithGemini({
        apiKey: request.body?.geminiApiKey || config.geminiApiKey,
        model: config.geminiModel,
        draft: effectiveDraft,
        competitors: kwRecord?.competitors
      });

      const savedVersion = await repo.addGigVersion(gig.id, {
        skillCategory: effectiveDraft.skillCategory,
        subSkillName: effectiveDraft.subSkillName || optimized.primaryKeyword,
        subNicheAngle: effectiveDraft.subNicheAngle,
        title: optimized.title,
        primaryKeyword: optimized.primaryKeyword,
        tags: optimized.tags,
        description: optimized.description,
        packages: optimized.packages,
        hasGigVideo: effectiveDraft.hasGigVideo,
        hasPortfolioPdf: effectiveDraft.hasPortfolioPdf,
        source: 'gemini_ai',
        recommendedTags: optimized.tags,
        audit: optimized.audit
      });

      return { optimized, savedVersion };
    } catch (err) {
      return reply.code(400).send({
        error: err instanceof Error ? err.message : String(err)
      });
    }
  });

  app.post<{
    Body: {
      skillCategory: SkillCategoryId;
      mainSubject: string;
      keyword: string;
      totalGigs: number;
      onlineSellersCount?: number;
      recentOrderVelocity?: 'high' | 'medium' | 'low' | 'unknown';
      competitors: CompetitorGigSnapshot[];
      draftTitle?: string;
      draftTags?: string[];
    };
  }>('/api/competitors/ingest', async (request, reply) => {
    const body = request.body;
    if (!body?.keyword) {
      return reply.code(400).send({ error: 'keyword is required.' });
    }

    const competitors = body.competitors ?? [];
    const page1LowReviewCount = competitors.filter((c) => c.reviewsCount <= 2).length;
    const page1OrdersInQueueCount = competitors.reduce((sum, c) => sum + Math.max(0, c.ordersInQueue), 0);

    const evaluation = evaluateKeyword({
      skillCategory: body.skillCategory || 'general',
      mainSubject: body.mainSubject || body.keyword,
      keyword: body.keyword,
      totalGigs: body.totalGigs ?? competitors.length,
      onlineSellersCount: body.onlineSellersCount,
      page1LowReviewCount,
      page1OrdersInQueueCount,
      recentOrderVelocity: body.recentOrderVelocity
    });

    const gapReport = analyzeCompetitorGap({
      skillCategory: body.skillCategory || 'general',
      keyword: body.keyword,
      draftTitle: body.draftTitle,
      draftTags: body.draftTags,
      competitors
    });

    const record = await repo.upsertKeywordResearch({
      skillCategory: body.skillCategory || 'general',
      mainSubject: body.mainSubject || body.keyword,
      keyword: body.keyword,
      totalGigs: body.totalGigs ?? competitors.length,
      onlineSellersCount: body.onlineSellersCount,
      evaluation,
      competitors,
      gapReport
    });

    return reply.code(201).send({ record });
  });

  app.post<{
    Body: {
      keywords?: string[];
      rawText?: string;
      actorId?: string;
      maxGigsPerSearch?: number;
      includeGigDetails?: boolean;
      apifyToken?: string;
    };
  }>('/api/competitors/apify/start', async (request, reply) => {
    if (!consumeRateLimit('competitors:apify-start', 15)) {
      return reply.code(429).send({ error: 'Apify run rate limit reached. Wait a few minutes.' });
    }
    const body = request.body ?? {};
    const token = (body.apifyToken || config.apifyApiToken || '').trim();
    const keywords =
      Array.isArray(body.keywords) && body.keywords.length > 0
        ? body.keywords.map((k) => k.trim()).filter(Boolean)
        : extractKeywordsFromRawText(body.rawText ?? '');

    try {
      const started = await startApifyRun({
        token,
        actorId: body.actorId || config.apifyDefaultActor,
        keywords,
        maxGigsPerSearch: body.maxGigsPerSearch,
        includeGigDetails: body.includeGigDetails
      });
      return reply.code(202).send({
        ok: true,
        ...started,
        keywords
      });
    } catch (err) {
      return reply.code(400).send({
        error: err instanceof Error ? err.message : String(err)
      });
    }
  });

  app.post<{
    Body: {
      runId: string;
      skillCategory: SkillCategoryId;
      keywords?: string[];
      apifyToken?: string;
    };
  }>('/api/competitors/apify/sync', async (request, reply) => {
    const body = request.body;
    if (!body?.runId) {
      return reply.code(400).send({ error: 'runId is required.' });
    }
    const token = (body.apifyToken || config.apifyApiToken || '').trim();

    try {
      const result = await fetchApifyRunAndDataset({ token, runId: body.runId });
      if (result.status !== 'SUCCEEDED') {
        return {
          ok: true,
          status: result.status,
          runId: result.runId,
          usageTotalUsd: result.usageTotalUsd,
          statusMessage: result.statusMessage,
          records: []
        };
      }

      const groups = parseApifyDatasetItems(result.items, body.keywords ?? []);
      const savedRecords = await saveParsedApifyGroups(
        repo,
        body.skillCategory || 'general',
        groups
      );

      return {
        ok: true,
        status: result.status,
        runId: result.runId,
        rawItemCount: result.items.length,
        records: savedRecords
      };
    } catch (err) {
      return reply.code(400).send({
        error: err instanceof Error ? err.message : String(err)
      });
    }
  });

  app.post<{
    Body: {
      skillCategory: SkillCategoryId;
      seedKeyword: string;
      keywordCount?: number;
      geminiApiKey?: string;
    };
  }>('/api/pipeline/ideas', async (request) => {
    const body = request.body ?? ({} as never);
    const skillCategory = body.skillCategory || 'general';
    const seedKeyword = (body.seedKeyword || '').trim();
    const excludeKeywords = repo.getState().keywords.map((k) => k.keyword);
    const effectiveGeminiKey = body.geminiApiKey?.trim() || config.geminiApiKey;

    const candidates = await generateKeywordCandidatesWithGemini({
      apiKey: effectiveGeminiKey,
      model: config.geminiModel,
      skillCategory,
      seedKeyword,
      count: Math.min(20, Math.max(5, Number(body.keywordCount ?? 8))),
      excludeKeywords
    });
    return {
      ok: true,
      keywords: candidates.longTailKeywords,
      shortTags: candidates.shortTailTags,
      engine: candidates.engine
    };
  });

  app.post<{
    Body: {
      skillCategory: SkillCategoryId;
      seedKeyword: string;
      keywordCount?: number;
      actorId?: string;
      maxGigsPerSearch?: number;
      includeGigDetails?: boolean;
      geminiApiKey?: string;
      apifyToken?: string;
    };
  }>('/api/pipeline/start', async (request, reply) => {
    if (!consumeRateLimit('pipeline:start', 10)) {
      return reply.code(429).send({ error: 'Rate limit reached. Please wait a few minutes.' });
    }
    const body = request.body ?? ({} as never);
    const apifyToken = (body.apifyToken || config.apifyApiToken || '').trim();
    if (!apifyToken) {
      return reply.code(400).send({
        error: 'Live market search key is not configured in Workspace Engine Keys.'
      });
    }

    const skillCategory = body.skillCategory || 'general';
    const seedKeyword = (body.seedKeyword || '').trim();
    const excludeKeywords = repo.getState().keywords.map((k) => k.keyword);
    const effectiveGeminiKey = body.geminiApiKey?.trim() || config.geminiApiKey;

    const candidates = await generateKeywordCandidatesWithGemini({
      apiKey: effectiveGeminiKey,
      model: config.geminiModel,
      skillCategory,
      seedKeyword,
      count: body.keywordCount ?? 20,
      excludeKeywords
    });

    try {
      const requestedActor = (body.actorId || '').trim();
      const pipelineActor =
        requestedActor && requestedActor !== 'standard_page1'
          ? requestedActor
          : 'deep_market_summary';
      const started = await startApifyRun({
        token: apifyToken,
        actorId: pipelineActor,
        keywords: candidates.longTailKeywords,
        maxGigsPerSearch: body.maxGigsPerSearch ?? 15,
        includeGigDetails: body.includeGigDetails ?? false
      });

      return reply.code(202).send({
        ok: true,
        ...started,
        candidateEngine: candidates.engine,
        candidateWarning: candidates.warning,
        candidateKeywords: candidates.longTailKeywords,
        candidateShortTags: candidates.shortTailTags
      });
    } catch (err) {
      return reply.code(400).send({
        error: err instanceof Error ? err.message : String(err)
      });
    }
  });

  app.post<{
    Body: {
      runId: string;
      skillCategory: SkillCategoryId;
      seedKeyword: string;
      candidateKeywords?: string[];
      candidateShortTags?: string[];
      maxCompetitionGigs?: number;
      apifyToken?: string;
      geminiApiKey?: string;
    };
  }>('/api/pipeline/complete', async (request, reply) => {
    const body = request.body;
    if (!body?.runId) {
      return reply.code(400).send({ error: 'runId is required.' });
    }
    const apifyToken = (body.apifyToken || config.apifyApiToken || '').trim();

    try {
      const result = await fetchApifyRunAndDataset({ token: apifyToken, runId: body.runId });
      if (result.status !== 'SUCCEEDED') {
        return {
          ok: true,
          status: result.status,
          runId: result.runId,
          statusMessage: result.statusMessage
        };
      }

      const skillCategory = body.skillCategory || 'general';
      const maxCap = Math.max(200, Math.min(10000, Number(body.maxCompetitionGigs ?? 3500)));
      const groups = parseApifyDatasetItems(result.items, body.candidateKeywords ?? []);
      await saveParsedApifyGroups(repo, skillCategory, groups);

      const filtered = filterVerifiedPipelineKeywords({
        groups,
        skillCategory,
        seedKeyword: body.seedKeyword || body.candidateKeywords?.[0] || 'fiverr service',
        candidateShortTags: body.candidateShortTags,
        maxCompetitionGigs: maxCap
      });

      const topWinner = filtered.verifiedLongTail[0];
      if (!topWinner) {
        return {
          ok: true,
          status: 'SUCCEEDED',
          runId: result.runId,
          rawItemCount: result.items.length,
          verifiedLongTail: [],
          rejectedKeywords: filtered.rejectedKeywords,
          verifiedShortTailTags: [],
          verifiedDraft: null,
          warning: `Checked ${filtered.rejectedKeywords.length} keywords: none verified <= ${maxCap.toLocaleString()} gigs on Fiverr. Try a narrower sub-niche seed or raise the competition limit.`
        };
      }

      const baseDraft = buildStarterDraftForSkill(skillCategory, topWinner.keyword);
      const effectiveGeminiKey = body.geminiApiKey?.trim() || config.geminiApiKey;

      const optimized = await optimizeGigWithGemini({
        apiKey: effectiveGeminiKey,
        model: config.geminiModel,
        draft: {
          ...baseDraft,
          primaryKeyword: topWinner.keyword,
          tags: filtered.verifiedShortTailTags,
          description: baseDraft.description
        },
        competitors: topWinner.competitors
      });

      return {
        ok: true,
        status: 'SUCCEEDED',
        runId: result.runId,
        rawItemCount: result.items.length,
        verifiedLongTail: filtered.verifiedLongTail,
        rejectedKeywords: filtered.rejectedKeywords,
        verifiedShortTailTags: optimized.tags,
        verifiedDraft: optimized
      };
    } catch (err) {
      return reply.code(400).send({
        error: err instanceof Error ? err.message : String(err)
      });
    }
  });

  app.post<{
    Params: { id: string };
    Body: { capturedAt?: string; impressions: number; clicks: number; orders: number };
  }>('/api/gigs/:id/analytics', async (request, reply) => {
    const gig = repo.getGigById(request.params.id);
    if (!gig) return reply.code(404).send({ error: 'Gig not found.' });

    const snap = {
      capturedAt: request.body.capturedAt ?? new Date().toISOString(),
      impressions: Number(request.body.impressions ?? 0),
      clicks: Number(request.body.clicks ?? 0),
      orders: Number(request.body.orders ?? 0)
    };

    const nextSnapshots = [...gig.analytics, snap];
    const diagnosis = diagnoseGigRotation({
      publishedAt: gig.publishedAt,
      snapshots: nextSnapshots
    });

    const updatedGig = await repo.addAnalyticsSnapshot(gig.id, snap, diagnosis);
    return { gig: updatedGig, diagnosis };
  });

  app.get('/api/reports/daily', async () => {
    const state = repo.getState();
    const gigSummaries = state.gigs.map((g) => {
      const latestVer = g.versions[g.versions.length - 1];
      const latestSnap = g.analytics[g.analytics.length - 1];
      const matchedKeyword = state.keywords.find(
        (k) => k.keyword.toLowerCase() === latestVer?.primaryKeyword.toLowerCase()
      );
      return {
        id: g.id,
        skillCategory: g.skillCategory,
        subSkillName: g.subSkillName,
        slotRole: g.slotRole,
        status: g.status,
        sections: {
          title: latestVer?.title ?? '',
          tags: latestVer?.tags ?? [],
          recommendedTags: latestVer?.recommendedTags ?? [],
          description: latestVer?.description ?? '',
          packages: latestVer?.packages ?? []
        },
        seoScore: latestVer?.audit.score ?? 0,
        seoGrade: latestVer?.audit.grade ?? 'D',
        latestAnalytics: latestSnap ?? null,
        diagnosis: g.lastDiagnosis ?? null,
        competitorBenchmark: matchedKeyword?.gapReport ?? null
      };
    });

    return {
      generatedAt: new Date().toISOString(),
      gigs: gigSummaries,
      keywords: state.keywords,
      openAlerts: state.alerts.filter((a) => !a.isResolved),
      inboxEvents: state.inboxEvents.slice(0, 20)
    };
  });

  app.get('/api/settings/notifications', async () => {
    const raw = repo.getState().notificationSettings;
    return {
      settings: {
        ...raw,
        alertEmail: maskEmail(raw.alertEmail),
        whatsappPhone: maskPhone(raw.whatsappPhone)
      },
      apifyConfigured: Boolean(config.apifyApiToken),
      apifyDefaultActor: config.apifyDefaultActor
    };
  });

  app.put<{
    Body: Partial<ReturnType<StudioRepository['getState']>['notificationSettings']>;
  }>('/api/settings/notifications', async (request) => {
    const incoming = { ...(request.body ?? {}) };
    if (!incoming.alertEmail || incoming.alertEmail.includes('*')) {
      delete incoming.alertEmail;
    }
    if (!incoming.whatsappPhone || incoming.whatsappPhone.includes('*')) {
      delete incoming.whatsappPhone;
    }
    const updated = await repo.updateNotificationSettings(incoming);
    return {
      settings: {
        ...updated,
        alertEmail: maskEmail(updated.alertEmail),
        whatsappPhone: maskPhone(updated.whatsappPhone)
      }
    };
  });

  app.post('/api/alerts/test-email', async (_request, reply) => {
    if (!consumeRateLimit('alerts:test-email', 6)) {
      return reply.code(429).send({ sent: false, error: 'Email test rate limit reached. Try again in a few minutes.' });
    }
    const settings = repo.getState().notificationSettings;
    return sendStructuredEmailAlert({
      config,
      to: settings.alertEmail || config.alertEmailTo,
      subject: 'Test Structured Report',
      summaryLine: 'Your Fiverr Pro Studio Gmail SMTP alert pipeline is working.',
      sections: [
        { heading: 'Sample Title Card', body: 'I will build a fast responsive Next.js SaaS landing page' },
        { heading: 'Sample 5 Tags', body: 'nextjs landing page, nextjs developer, saas website, react landing, tailwind ui' }
      ]
    });
  });

  app.post('/api/alerts/test-whatsapp', async (_request, reply) => {
    if (!consumeRateLimit('alerts:test-whatsapp', 6)) {
      return reply.code(429).send({ sent: false, provider: config.whatsappProvider, error: 'WhatsApp test rate limit reached. Try again in a few minutes.' });
    }
    const settings = repo.getState().notificationSettings;
    return sendWhatsAppAlert({
      config,
      toPhone: settings.whatsappPhone || config.whatsappToPhone,
      provider: settings.whatsappProvider,
      headline: 'Test Alert',
      body: 'Your Fiverr Pro Studio WhatsApp alert pipeline is connected.'
    });
  });

  app.post<{ Body: { checkImap?: boolean } }>('/api/audit/run', async (request, reply) => {
    if (!consumeRateLimit('audit:run-now', 6)) {
      return reply.code(429).send({ error: 'Audit rate limit reached. Please wait a few minutes.' });
    }
    const summary = await runScheduledAudit({
      config,
      repo,
      checkImap: Boolean(request.body?.checkImap)
    });
    return { ok: true, summary };
  });

  app.post<{ Body: { checkImap?: boolean } }>('/api/cron/run-audit', async (request, reply) => {
    const secretHeader = request.headers['x-cron-secret'];
    if (config.cronSecret && config.cronSecret !== 'change_this_cron_secret_before_deploy') {
      if (secretHeader !== config.cronSecret) {
        return reply.code(401).send({ error: 'Unauthorized cron trigger.' });
      }
    }

    const summary = await runScheduledAudit({
      config,
      repo,
      checkImap: Boolean(request.body?.checkImap)
    });
    return { ok: true, summary };
  });

  app.get('/api/export', async () => {
    const state = repo.getState();
    return {
      ...state,
      notificationSettings: {
        ...state.notificationSettings,
        alertEmail: maskEmail(state.notificationSettings.alertEmail),
        whatsappPhone: maskPhone(state.notificationSettings.whatsappPhone)
      }
    };
  });

  // Serve built React Web Dashboard (apps/web/dist) on same origin when present
  const webDistDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../web/dist');
  const staticMime: Record<string, string> = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png'
  };

  app.get('/assets/*', async (request, reply) => {
    const cleanRel = request.url.split('?')[0].replace(/^\/+/, '');
    const resolved = path.resolve(webDistDir, cleanRel);
    if (!resolved.startsWith(webDistDir)) return reply.code(403).send({ error: 'Forbidden' });
    try {
      const content = await fs.readFile(resolved);
      const ext = path.extname(resolved);
      return reply.type(staticMime[ext] ?? 'application/octet-stream').send(content);
    } catch {
      return reply.code(404).send({ error: 'Asset not found' });
    }
  });

  app.get('/', async (_request, reply) => {
    try {
      const html = await fs.readFile(path.join(webDistDir, 'index.html'), 'utf8');
      return reply.type('text/html; charset=utf-8').send(html);
    } catch {
      return reply.type('text/plain').send('Fiverr Pro Studio Backend API running. Build apps/web to serve dashboard.');
    }
  });

  return app;
}
