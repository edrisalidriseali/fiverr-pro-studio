import {
  extractKeywordsFromRawText,
  recommendTags,
  type CompetitorGigSnapshot
} from '@fiverr-pro-studio/seo-engine';

export { extractKeywordsFromRawText };
export const DEFAULT_APIFY_ACTOR = 'automation-lab/fiverr-scraper';

const ENGINE_MODE_MAP: Record<string, string> = {
  standard_page1: 'automation-lab/fiverr-scraper',
  deep_market_summary: 'datascoutlab/fiverr-scraper',
  extended_catalog: 'memo23/fiverr-scraper',
  compact_catalog: 'piotrv1001/fiverr-listings-scraper'
};

export interface ApifyParsedKeywordGroup {
  keyword: string;
  totalGigsAvailable: number | null;
  competitors: CompetitorGigSnapshot[];
}

export interface VerifiedPipelineKeyword {
  keyword: string;
  verifiedStatus: 'sweet_spot' | 'low_competition' | 'winnable_page1';
  totalGigs: number;
  isExactTotal: boolean;
  sampledCount: number;
  lowReviewWinnersCount: number;
  medianPriceUsd: number | null;
  avgDeliveryDays: number | null;
  extractedTags: string[];
  competitors: CompetitorGigSnapshot[];
}

export interface FilteredPipelineOutput {
  verifiedLongTail: VerifiedPipelineKeyword[];
  rejectedKeywords: Array<{ keyword: string; totalGigs: number; isExactTotal: boolean; reason: string }>;
  verifiedShortTailTags: string[];
}

/**
 * Resolves an opaque engine mode ID or `owner/name` slug into the REST actor slug.
 */
export function normalizeApifyActorSlug(actorId?: string): string {
  const input = (actorId || 'standard_page1').trim();
  const mapped = ENGINE_MODE_MAP[input] || input || DEFAULT_APIFY_ACTOR;
  const normalized = mapped.replace('/', '~');
  if (!/^[a-zA-Z0-9_-]+~[a-zA-Z0-9_.-]+$/.test(normalized)) {
    throw new Error('Invalid search engine mode configuration.');
  }
  return normalized;
}

/**
 * Builds input payload tailored to common Fiverr Apify Actors (`automation-lab`, `datascoutlab`, `memo23`, `piotrv1001`).
 */
export function buildApifyRunInput(params: {
  actorSlug: string;
  keywords: string[];
  maxGigsPerSearch?: number;
  includeGigDetails?: boolean;
}): Record<string, unknown> {
  const cleanKeywords = params.keywords.map((k) => k.trim()).filter(Boolean).slice(0, 50);
  if (cleanKeywords.length === 0) {
    throw new Error('At least one valid Fiverr keyword is required.');
  }

  const maxItems = Math.max(5, Math.min(100, Number(params.maxGigsPerSearch ?? 24)));
  const slugLower = params.actorSlug.toLowerCase();

  if (slugLower.startsWith('datascoutlab~')) {
    return {
      queries: cleanKeywords,
      maxItems,
      maxPages: 1,
      includeMarketSummary: true
    };
  }

  return {
    searchQueries: cleanKeywords,
    maxGigsPerSearch: maxItems,
    includeGigDetails: Boolean(params.includeGigDetails)
  };
}

function toFiniteNumber(val: unknown): number | null {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string') {
    const n = Number(val.replace(/[^0-9.]/g, ''));
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

/**
 * Normalizes raw JSON dataset items from `automation-lab/fiverr-scraper`,
 * `datascoutlab/fiverr-scraper`, `memo23/fiverr-scraper`, etc. into Fiverr Pro Studio keyword groups.
 */
export function parseApifyDatasetItems(
  items: unknown[],
  fallbackKeywords: string[] = []
): ApifyParsedKeywordGroup[] {
  const groups = new Map<string, ApifyParsedKeywordGroup>();

  for (const kw of fallbackKeywords) {
    const clean = kw.trim();
    if (clean) {
      groups.set(clean.toLowerCase(), {
        keyword: clean,
        totalGigsAvailable: null,
        competitors: []
      });
    }
  }

  const fallbackSingle = fallbackKeywords.length === 1 ? fallbackKeywords[0].trim() : '';

  for (const raw of items) {
    if (!raw || typeof raw !== 'object') continue;
    const rec = raw as Record<string, unknown>;

    const rawKw =
      (typeof rec.query === 'string' && rec.query) ||
      (typeof rec.searchQuery === 'string' && rec.searchQuery) ||
      (typeof rec.keyword === 'string' && rec.keyword) ||
      fallbackSingle;

    const keyword = rawKw.trim();
    if (!keyword) continue;
    const key = keyword.toLowerCase();

    let bucket = groups.get(key);
    if (!bucket) {
      bucket = { keyword, totalGigsAvailable: null, competitors: [] };
      groups.set(key, bucket);
    }

    // Handle datascoutlab market_summary rows
    if (rec.recordType === 'market_summary' || typeof rec.totalGigsAvailable === 'number') {
      const totalAvail = toFiniteNumber(rec.totalGigsAvailable ?? rec.totalResults);
      if (totalAvail !== null && totalAvail >= 0) {
        bucket.totalGigsAvailable = Math.round(totalAvail);
      }
      if (rec.recordType === 'market_summary') continue;
    }

    // Skip standalone review rows if reviewHistory was ever enabled
    if (rec.type === 'review' || rec.type === 'reviewHistory') continue;

    const title = typeof rec.title === 'string' ? rec.title.trim() : '';
    if (!title) continue;

    const reviewsCount = Math.max(
      0,
      Math.round(
        toFiniteNumber(rec.buyingReviewCount ?? rec.gigReviewCount ?? rec.reviewsCount ?? rec.reviewCount) ?? 0
      )
    );

    const ordersInQueue = Math.max(
      0,
      Math.round(toFiniteNumber(rec.ordersInQueue ?? rec.orders_in_queue) ?? 0)
    );

    const packages = Array.isArray(rec.packages) ? (rec.packages as Array<Record<string, unknown>>) : [];
    const firstPkgPrice = packages[0] ? toFiniteNumber(packages[0].price ?? packages[0].priceUsd) : null;
    const firstPkgDays = packages[0] ? toFiniteNumber(packages[0].deliveryDays ?? packages[0].delivery_days) : null;

    const startingPriceUsd = toFiniteNumber(rec.price ?? rec.priceUsd ?? rec.startingPrice ?? firstPkgPrice);
    const deliveryDays = toFiniteNumber(rec.deliveryDays ?? rec.delivery_days ?? firstPkgDays);

    const rawTags: string[] = [];
    if (Array.isArray(rec.tags)) {
      for (const t of rec.tags) {
        if (typeof t === 'string' && t.trim()) rawTags.push(t.trim().toLowerCase());
      }
    } else if (rec.attributes && typeof rec.attributes === 'object') {
      for (const vals of Object.values(rec.attributes as Record<string, unknown>)) {
        if (Array.isArray(vals)) {
          for (const v of vals) {
            if (typeof v === 'string' && v.trim()) rawTags.push(v.trim().toLowerCase());
          }
        }
      }
    }

    const mediaList = Array.isArray(rec.images) ? rec.images : [];
    const hasVideo = Boolean(rec.hasVideo || rec.videoUrl || rec.video);

    bucket.competitors.push({
      gigUrl: typeof rec.url === 'string' ? rec.url : undefined,
      title,
      reviewsCount,
      ordersInQueue,
      startingPriceUsd: startingPriceUsd ?? null,
      deliveryDays: deliveryDays ? Math.round(deliveryDays) : null,
      hasVideo: hasVideo || mediaList.some((m) => typeof m === 'string' && /\.mp4|video/i.test(m)),
      relatedTags: rawTags.slice(0, 8)
    });
  }

  return Array.from(groups.values()).filter((g) => g.competitors.length > 0 || g.totalGigsAvailable !== null);
}

export async function startApifyRun(params: {
  token: string;
  actorId?: string;
  keywords: string[];
  maxGigsPerSearch?: number;
  includeGigDetails?: boolean;
}) {
  const token = params.token.trim();
  if (!token) {
    throw new Error('Live market search key is required. Configure it in Settings.');
  }

  const actorSlug = normalizeApifyActorSlug(params.actorId);
  const input = buildApifyRunInput({
    actorSlug,
    keywords: params.keywords,
    maxGigsPerSearch: params.maxGigsPerSearch,
    includeGigDetails: params.includeGigDetails
  });

  const url = `https://api.apify.com/v2/acts/${encodeURIComponent(actorSlug)}/runs`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(input)
  });

  const json = (await res.json()) as {
    data?: { id: string; status: string; defaultDatasetId: string; actId?: string };
    error?: { message?: string };
  };

  if (!res.ok || !json.data) {
    throw new Error('Could not start live market verification. Check engine settings.');
  }

  return {
    runId: json.data.id,
    status: json.data.status,
    datasetId: json.data.defaultDatasetId,
    actorId: actorSlug.replace('~', '/')
  };
}

export async function fetchApifyRunAndDataset(params: {
  token: string;
  runId: string;
}) {
  const token = params.token.trim();
  if (!token) throw new Error('Live market search key is required.');
  const runId = params.runId.trim();
  if (!/^[a-zA-Z0-9_-]+$/.test(runId)) throw new Error('Invalid verification job ID.');

  const runRes = await fetch(`https://api.apify.com/v2/actor-runs/${encodeURIComponent(runId)}`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  const runJson = (await runRes.json()) as {
    data?: {
      id: string;
      status: string;
      defaultDatasetId: string;
      usageTotalUsd?: number;
      statusMessage?: string;
    };
    error?: { message?: string };
  };

  if (!runRes.ok || !runJson.data) {
    throw new Error('Could not check verification job status.');
  }

  const runData = runJson.data;
  if (runData.status !== 'SUCCEEDED') {
    return {
      status: runData.status,
      runId: runData.id,
      datasetId: runData.defaultDatasetId,
      usageTotalUsd: runData.usageTotalUsd ?? 0,
      statusMessage: runData.statusMessage ?? '',
      items: [] as unknown[]
    };
  }

  const dsRes = await fetch(
    `https://api.apify.com/v2/datasets/${encodeURIComponent(runData.defaultDatasetId)}/items?clean=true&limit=1000`,
    {
      headers: { Authorization: `Bearer ${token}` }
    }
  );
  if (!dsRes.ok) {
    throw new Error('Could not retrieve market verification results.');
  }
  const items = (await dsRes.json()) as unknown[];

  return {
    status: runData.status,
    runId: runData.id,
    datasetId: runData.defaultDatasetId,
    usageTotalUsd: runData.usageTotalUsd ?? 0,
    statusMessage: runData.statusMessage ?? '',
    items: Array.isArray(items) ? items : []
  };
}

/**
 * Filters Apify Fiverr results strictly to verified winning low-competition keywords
 * (500–3,500 Sweet Spot when totalGigsAvailable is known, or Page-1 0–2 review winners).
 */
export function filterVerifiedPipelineKeywords(params: {
  groups: ApifyParsedKeywordGroup[];
  skillCategory: string;
  seedKeyword: string;
  candidateShortTags?: string[];
}): FilteredPipelineOutput {
  const verifiedLongTail: VerifiedPipelineKeyword[] = [];
  const rejectedKeywords: FilteredPipelineOutput['rejectedKeywords'] = [];
  const verifiedCompetitorsPool: CompetitorGigSnapshot[] = [];

  for (const g of params.groups) {
    const competitors = g.competitors;
    const lowReviewWinnersCount = competitors.filter((c) => c.reviewsCount <= 2).length;
    const prices = competitors
      .map((c) => c.startingPriceUsd)
      .filter((p): p is number => typeof p === 'number' && p > 0)
      .sort((a, b) => a - b);
    const deliveries = competitors
      .map((c) => c.deliveryDays)
      .filter((d): d is number => typeof d === 'number' && d > 0);

    const medianPriceUsd =
      prices.length > 0 ? prices[Math.floor(prices.length / 2)] : null;
    const avgDeliveryDays =
      deliveries.length > 0
        ? Number((deliveries.reduce((s, d) => s + d, 0) / deliveries.length).toFixed(1))
        : null;

    const extractedTags = Array.from(
      new Set(
        competitors
          .flatMap((c) => c.relatedTags)
          .map((t) => t.trim().toLowerCase())
          .filter((t) => t.length >= 3 && t.length <= 20 && t.split(/\s+/).length <= 3)
      )
    ).slice(0, 10);

    if (g.totalGigsAvailable !== null) {
      const exactTotal = g.totalGigsAvailable;
      if (exactTotal >= 500 && exactTotal <= 3500) {
        verifiedLongTail.push({
          keyword: g.keyword,
          verifiedStatus: 'sweet_spot',
          totalGigs: exactTotal,
          isExactTotal: true,
          sampledCount: competitors.length,
          lowReviewWinnersCount,
          medianPriceUsd,
          avgDeliveryDays,
          extractedTags,
          competitors
        });
        verifiedCompetitorsPool.push(...competitors);
      } else if (exactTotal >= 100 && exactTotal < 500 && lowReviewWinnersCount >= 1) {
        verifiedLongTail.push({
          keyword: g.keyword,
          verifiedStatus: 'low_competition',
          totalGigs: exactTotal,
          isExactTotal: true,
          sampledCount: competitors.length,
          lowReviewWinnersCount,
          medianPriceUsd,
          avgDeliveryDays,
          extractedTags,
          competitors
        });
        verifiedCompetitorsPool.push(...competitors);
      } else {
        rejectedKeywords.push({
          keyword: g.keyword,
          totalGigs: exactTotal,
          isExactTotal: true,
          reason:
            exactTotal > 3500
              ? `Too competitive (${exactTotal.toLocaleString()} gigs > 3,500)`
              : `Insufficient demand (${exactTotal} gigs)`
        });
      }
    } else if (competitors.length > 0 && lowReviewWinnersCount >= 1) {
      verifiedLongTail.push({
        keyword: g.keyword,
        verifiedStatus: 'winnable_page1',
        totalGigs: competitors.length,
        isExactTotal: false,
        sampledCount: competitors.length,
        lowReviewWinnersCount,
        medianPriceUsd,
        avgDeliveryDays,
        extractedTags,
        competitors
      });
      verifiedCompetitorsPool.push(...competitors);
    } else {
      rejectedKeywords.push({
        keyword: g.keyword,
        totalGigs: competitors.length,
        isExactTotal: false,
        reason:
          competitors.length === 0
            ? 'No live Fiverr results returned'
            : 'No 0–2 review sellers found on Page-1 sample'
      });
    }
  }

  verifiedLongTail.sort((a, b) => {
    const rank = (s: VerifiedPipelineKeyword['verifiedStatus']) =>
      s === 'sweet_spot' ? 3 : s === 'winnable_page1' ? 2 : 1;
    if (rank(b.verifiedStatus) !== rank(a.verifiedStatus)) {
      return rank(b.verifiedStatus) - rank(a.verifiedStatus);
    }
    return b.lowReviewWinnersCount - a.lowReviewWinnersCount;
  });

  const topWinner = verifiedLongTail[0];
  const synthesizedFromShortTags: CompetitorGigSnapshot[] = (params.candidateShortTags ?? []).length
    ? [
        {
          title: topWinner?.keyword || params.seedKeyword,
          reviewsCount: 1,
          ordersInQueue: 1,
          startingPriceUsd: null,
          deliveryDays: null,
          hasVideo: false,
          relatedTags: params.candidateShortTags ?? []
        }
      ]
    : [];

  const verifiedShortTailTags = recommendTags({
    skillCategory: params.skillCategory,
    primaryKeyword: topWinner?.keyword || params.seedKeyword,
    title: `I will deliver ${topWinner?.keyword || params.seedKeyword}`,
    competitors: [...verifiedCompetitorsPool, ...synthesizedFromShortTags]
  });

  return {
    verifiedLongTail,
    rejectedKeywords,
    verifiedShortTailTags
  };
}
