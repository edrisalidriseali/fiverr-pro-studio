import {
  SKILL_PRESETS,
  analyzeCompetitorGap,
  auditGigSeo,
  buildEmptyDraftForSkill,
  buildStarterDraftForSkill,
  diagnoseGigRotation,
  evaluateKeyword,
  extractKeywordsFromRawText,
  extractTagPool,
  generateSubNicheKeywords,
  recommendTags,
  resolveSkillPreset,
  type CompetitorGigSnapshot,
  type GigDraftInput,
  type MarketGapReport,
  type SkillPreset,
  type SubNicheKeywordCandidate
} from '@fiverr-pro-studio/seo-engine';

export interface NotificationSettings {
  emailEnabled: boolean;
  alertEmail: string;
  whatsappEnabled: boolean;
  whatsappPhone: string;
  whatsappProvider: 'meta_cloud_api' | 'callmebot' | 'twilio' | 'webhook';
  seoDropThreshold: number;
  ctrDropThreshold: number;
}

export interface ApiGigRecord {
  id: string;
  skillCategory: string;
  subSkillName: string;
  slotRole: 'core_1' | 'core_2' | 'core_3' | 'reserve_4' | 'archived';
  subNicheAngle: 'service_plus_platform' | 'micro_fix' | 'bundled_deliverable' | 'custom_specialty';
  status: string;
  publishedAt?: string;
  currentVersionNumber: number;
  versions: Array<
    GigDraftInput & {
      versionNumber: number;
      source: string;
      recommendedTags: string[];
      audit: ReturnType<typeof auditGigSeo>;
      createdAt: string;
    }
  >;
  analytics: Array<{
    capturedAt: string;
    impressions: number;
    clicks: number;
    ctrPct: number;
    orders: number;
  }>;
  lastDiagnosis?: ReturnType<typeof diagnoseGigRotation>;
}

export interface ApiKeywordRecord {
  id: string;
  skillCategory: string;
  mainSubject: string;
  keyword: string;
  totalGigs: number;
  onlineSellersCount?: number;
  evaluation: ReturnType<typeof evaluateKeyword>;
  competitors: CompetitorGigSnapshot[];
  gapReport?: MarketGapReport;
  capturedAt: string;
}

export interface DailyReportPayload {
  generatedAt: string;
  gigs: Array<{
    id: string;
    skillCategory: string;
    subSkillName: string;
    slotRole: string;
    status: string;
    sections: {
      title: string;
      tags: string[];
      recommendedTags: string[];
      description: string;
      packages: GigDraftInput['packages'];
    };
    seoScore: number;
    seoGrade: string;
    latestAnalytics: { impressions: number; clicks: number; ctrPct: number; orders: number } | null;
    diagnosis: ReturnType<typeof diagnoseGigRotation> | null;
    competitorBenchmark: MarketGapReport | null;
  }>;
  keywords: ApiKeywordRecord[];
  openAlerts: Array<{ id: string; alertType: string; title: string; message: string; triggeredAt: string }>;
  inboxEvents: Array<{
    id: string;
    eventType: string;
    buyerUsername: string;
    subject: string;
    snippet: string;
    notifiedVia: string;
    receivedAt: string;
  }>;
}

export function getApiBaseUrl(): string {
  try {
    const saved = localStorage.getItem('fps-api-base');
    if (saved) return saved;
  } catch {
    // ignore storage restriction
  }
  if (typeof window !== 'undefined') {
    if (window.location.port === '5173') return 'http://127.0.0.1:4000';
    return window.location.origin;
  }
  return 'http://127.0.0.1:4000';
}

export function setApiBaseUrl(url: string): void {
  try {
    const clean = url.trim().replace(/\/+$/, '');
    if (clean) localStorage.setItem('fps-api-base', clean);
    else localStorage.removeItem('fps-api-base');
  } catch {
    // ignore storage restriction
  }
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const headers: Record<string, string> = {};
  if (init?.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  const res = await fetch(`${getApiBaseUrl()}${path}`, {
    ...init,
    headers: {
      ...headers,
      ...(init?.headers ?? {})
    }
  });
  if (!res.ok) {
    const errText = await res.text();
    let cleanMessage = `Request failed (${res.status})`;
    if (errText) {
      try {
        const parsed = JSON.parse(errText) as { error?: string; message?: string };
        cleanMessage = parsed.error || parsed.message || errText;
      } catch {
        cleanMessage = errText;
      }
    }
    throw new Error(cleanMessage);
  }
  return (await res.json()) as T;
}

export function getSavedGeminiKey(): string {
  try {
    return localStorage.getItem('fps-gemini-key') ?? '';
  } catch {
    return '';
  }
}

export function setSavedGeminiKey(key: string): void {
  try {
    const clean = key.trim();
    if (clean) localStorage.setItem('fps-gemini-key', clean);
    else localStorage.removeItem('fps-gemini-key');
  } catch {
    // ignore storage restriction
  }
}

export function getSavedApifyToken(): string {
  try {
    return localStorage.getItem('fps-apify-token') ?? '';
  } catch {
    return '';
  }
}

export function setSavedApifyToken(token: string): void {
  try {
    const clean = token.trim();
    if (clean) localStorage.setItem('fps-apify-token', clean);
    else localStorage.removeItem('fps-apify-token');
  } catch {
    // ignore storage restriction
  }
}

export function getSavedApifyActor(): string {
  try {
    const saved = localStorage.getItem('fps-search-mode');
    if (saved) return saved;
  } catch {
    // ignore
  }
  return 'standard_page1';
}

export function setSavedApifyActor(modeId: string): void {
  try {
    const clean = modeId.trim() || 'standard_page1';
    localStorage.setItem('fps-search-mode', clean);
  } catch {
    // ignore storage restriction
  }
}

export function extractKeywordsFromPaste(rawText: string, limit = 50): string[] {
  return extractKeywordsFromRawText(rawText, limit);
}

export async function checkBackendHealth(): Promise<boolean> {
  try {
    const data = await apiFetch<{ status: string }>('/health');
    return data.status === 'ok';
  } catch {
    return false;
  }
}

export async function fetchSkills(): Promise<{
  builtInPresets: SkillPreset[];
  customSkills: SkillPreset[];
}> {
  try {
    return await apiFetch('/api/skills');
  } catch {
    return {
      builtInPresets: Object.values(SKILL_PRESETS),
      customSkills: []
    };
  }
}

export async function createCustomSkill(name: string): Promise<SkillPreset> {
  try {
    const res = await apiFetch<{ preset: SkillPreset }>('/api/skills/custom', {
      method: 'POST',
      body: JSON.stringify({ name })
    });
    return res.preset;
  } catch {
    return resolveSkillPreset(name);
  }
}

export async function fetchDailyReport(): Promise<DailyReportPayload | null> {
  try {
    return await apiFetch<DailyReportPayload>('/api/reports/daily');
  } catch {
    return null;
  }
}

export async function fetchGigs(): Promise<ApiGigRecord[]> {
  try {
    const res = await apiFetch<{ gigs: ApiGigRecord[] }>('/api/gigs');
    return res.gigs;
  } catch {
    return [];
  }
}

export async function createGigOnBackend(
  payload: GigDraftInput & {
    subSkillName?: string;
    slotRole?: ApiGigRecord['slotRole'];
    subNicheAngle?: ApiGigRecord['subNicheAngle'];
    publishedAt?: string;
  }
): Promise<ApiGigRecord> {
  const res = await apiFetch<{ gig: ApiGigRecord }>('/api/gigs', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
  return res.gig;
}

export async function addGigVersionOnBackend(
  gigId: string,
  payload: GigDraftInput & { source?: 'manual' | 'gemini_ai' }
) {
  return apiFetch<{ version: ApiGigRecord['versions'][number] }>(`/api/gigs/${gigId}/versions`, {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export async function deleteGigOnBackend(gigId: string) {
  return apiFetch<{ ok: boolean; id: string }>(`/api/gigs/${gigId}`, {
    method: 'DELETE'
  });
}

export async function optimizeGigOnBackend(gigId: string, draft?: GigDraftInput) {
  const userKey = getSavedGeminiKey();
  return apiFetch<{
    optimized: {
      title: string;
      primaryKeyword: string;
      tags: string[];
      description: string;
      packages: GigDraftInput['packages'];
      marketingPosts: { linkedinGroup: string; facebookCommunity: string };
      reasoning: string;
      engine?: 'gemini' | 'built_in_seo_engine';
      warning?: string;
      audit: ReturnType<typeof auditGigSeo>;
    };
    savedVersion: ApiGigRecord['versions'][number];
  }>(`/api/gigs/${gigId}/optimize`, {
    method: 'POST',
    body: JSON.stringify({
      ...(userKey ? { geminiApiKey: userKey } : {}),
      ...(draft ? { draft } : {})
    })
  });
}

export async function ingestCompetitorsOnBackend(payload: {
  skillCategory: string;
  mainSubject: string;
  keyword: string;
  totalGigs: number;
  onlineSellersCount?: number;
  recentOrderVelocity?: 'high' | 'medium' | 'low' | 'unknown';
  competitors: CompetitorGigSnapshot[];
  draftTitle?: string;
  draftTags?: string[];
}): Promise<ApiKeywordRecord> {
  try {
    const res = await apiFetch<{ record: ApiKeywordRecord }>('/api/competitors/ingest', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return res.record;
  } catch {
    // Offline fallback using shared seo-engine
    const page1LowReviewCount = payload.competitors.filter((c) => c.reviewsCount <= 2).length;
    const page1OrdersInQueueCount = payload.competitors.reduce((s, c) => s + c.ordersInQueue, 0);
    return {
      id: crypto.randomUUID(),
      skillCategory: payload.skillCategory,
      mainSubject: payload.mainSubject,
      keyword: payload.keyword,
      totalGigs: payload.totalGigs,
      onlineSellersCount: payload.onlineSellersCount,
      evaluation: evaluateKeyword({
        skillCategory: payload.skillCategory,
        mainSubject: payload.mainSubject,
        keyword: payload.keyword,
        totalGigs: payload.totalGigs,
        onlineSellersCount: payload.onlineSellersCount,
        page1LowReviewCount,
        page1OrdersInQueueCount,
        recentOrderVelocity: payload.recentOrderVelocity
      }),
      competitors: payload.competitors,
      gapReport: analyzeCompetitorGap({
        skillCategory: payload.skillCategory,
        keyword: payload.keyword,
        draftTitle: payload.draftTitle,
        draftTags: payload.draftTags,
        competitors: payload.competitors
      }),
      capturedAt: new Date().toISOString()
    };
  }
}

export async function recordAnalyticsOnBackend(
  gigId: string,
  payload: { impressions: number; clicks: number; orders: number }
) {
  return apiFetch<{
    gig: ApiGigRecord;
    diagnosis: ReturnType<typeof diagnoseGigRotation>;
  }>(`/api/gigs/${gigId}/analytics`, {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export async function runAuditNow(checkImap = true) {
  return apiFetch<{ ok: boolean; summary: Record<string, number> }>('/api/audit/run', {
    method: 'POST',
    body: JSON.stringify({ checkImap })
  });
}

export async function fetchNotificationSettings(): Promise<NotificationSettings | null> {
  try {
    const res = await apiFetch<{ settings: NotificationSettings }>('/api/settings/notifications');
    return res.settings;
  } catch {
    return null;
  }
}

export async function fetchSettingsStatus(): Promise<{
  settings: NotificationSettings;
  apifyConfigured?: boolean;
  apifyDefaultActor?: string;
} | null> {
  try {
    return await apiFetch('/api/settings/notifications');
  } catch {
    return null;
  }
}

export async function startApifyResearch(payload: {
  keywords?: string[];
  rawText?: string;
  actorId?: string;
  maxGigsPerSearch?: number;
  includeGigDetails?: boolean;
}) {
  const token = getSavedApifyToken();
  const actorId = payload.actorId || getSavedApifyActor();
  return apiFetch<{
    ok: boolean;
    runId: string;
    status: string;
    datasetId: string;
    actorId: string;
    keywords: string[];
  }>('/api/competitors/apify/start', {
    method: 'POST',
    body: JSON.stringify({
      ...payload,
      actorId,
      ...(token ? { apifyToken: token } : {})
    })
  });
}

export async function syncApifyRun(payload: {
  runId: string;
  skillCategory: string;
  keywords: string[];
}) {
  const token = getSavedApifyToken();
  return apiFetch<{
    ok: boolean;
    status: string;
    runId: string;
    usageTotalUsd?: number;
    rawItemCount?: number;
    statusMessage?: string;
    records: ApiKeywordRecord[];
  }>('/api/competitors/apify/sync', {
    method: 'POST',
    body: JSON.stringify({
      ...payload,
      ...(token ? { apifyToken: token } : {})
    })
  });
}

export interface VerifiedPipelineLongTail {
  keyword: string;
  verifiedStatus: 'sweet_spot' | 'low_competition' | 'winnable_page1';
  totalGigs: number;
  isExactTotal: boolean;
  sampledCount: number;
  lowReviewWinnersCount: number;
  medianPriceUsd: number | null;
  avgDeliveryDays: number | null;
  extractedTags: string[];
}

export async function fetchFreeKeywordIdeas(payload: {
  skillCategory: string;
  seedKeyword: string;
  keywordCount?: number;
}) {
  const geminiApiKey = getSavedGeminiKey();
  return apiFetch<{
    ok: boolean;
    keywords: string[];
    shortTags: string[];
    engine: 'gemini' | 'built_in_seo_engine';
  }>('/api/pipeline/ideas', {
    method: 'POST',
    body: JSON.stringify({
      ...payload,
      ...(geminiApiKey ? { geminiApiKey } : {})
    })
  });
}

export async function startVerifiedPipeline(payload: {
  skillCategory: string;
  seedKeyword: string;
  keywordCount: number;
  maxGigsPerSearch?: number;
  includeGigDetails?: boolean;
}) {
  const apifyToken = getSavedApifyToken();
  const geminiApiKey = getSavedGeminiKey();
  const savedMode = getSavedApifyActor();
  const actorId = savedMode && savedMode !== 'standard_page1' ? savedMode : 'deep_market_summary';
  return apiFetch<{
    ok: boolean;
    runId: string;
    status: string;
    actorId: string;
    candidateEngine: 'gemini' | 'built_in_seo_engine';
    candidateWarning?: string;
    candidateKeywords: string[];
    candidateShortTags: string[];
  }>('/api/pipeline/start', {
    method: 'POST',
    body: JSON.stringify({
      ...payload,
      actorId,
      ...(apifyToken ? { apifyToken } : {}),
      ...(geminiApiKey ? { geminiApiKey } : {})
    })
  });
}

export async function completeVerifiedPipeline(payload: {
  runId: string;
  skillCategory: string;
  seedKeyword: string;
  candidateKeywords: string[];
  candidateShortTags: string[];
  maxCompetitionGigs?: number;
}) {
  const apifyToken = getSavedApifyToken();
  const geminiApiKey = getSavedGeminiKey();
  return apiFetch<{
    ok: boolean;
    status: string;
    runId: string;
    usageTotalUsd?: number;
    rawItemCount?: number;
    statusMessage?: string;
    warning?: string;
    verifiedLongTail?: VerifiedPipelineLongTail[];
    rejectedKeywords?: Array<{ keyword: string; totalGigs: number; isExactTotal: boolean; reason: string }>;
    verifiedShortTailTags?: string[];
    verifiedDraft?: {
      title: string;
      primaryKeyword: string;
      tags: string[];
      description: string;
      packages: GigDraftInput['packages'];
      marketingPosts: { linkedinGroup: string; facebookCommunity: string };
      engine: 'gemini' | 'built_in_seo_engine';
      warning?: string;
      audit: ReturnType<typeof auditGigSeo>;
    } | null;
  }>('/api/pipeline/complete', {
    method: 'POST',
    body: JSON.stringify({
      ...payload,
      ...(apifyToken ? { apifyToken } : {}),
      ...(geminiApiKey ? { geminiApiKey } : {})
    })
  });
}

export async function saveNotificationSettings(patch: Partial<NotificationSettings>) {
  return apiFetch<{ settings: NotificationSettings }>('/api/settings/notifications', {
    method: 'PUT',
    body: JSON.stringify(patch)
  });
}

export async function sendTestEmailAlert() {
  return apiFetch<{ sent: boolean; messageId?: string; error?: string }>('/api/alerts/test-email', {
    method: 'POST',
    body: '{}'
  });
}

export async function sendTestWhatsAppAlert() {
  return apiFetch<{ sent: boolean; provider: string; error?: string }>('/api/alerts/test-whatsapp', {
    method: 'POST',
    body: '{}'
  });
}

export async function exportFullBackupJson(): Promise<unknown> {
  return apiFetch('/api/export');
}

export {
  recommendTags,
  auditGigSeo,
  buildEmptyDraftForSkill,
  buildStarterDraftForSkill,
  extractTagPool,
  generateSubNicheKeywords,
  resolveSkillPreset,
  type SubNicheKeywordCandidate
};
