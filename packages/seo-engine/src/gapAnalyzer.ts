import { recommendTags } from './tagRecommender.js';
import type {
  CompetitorGigSnapshot,
  MarketGapReport,
  SkillCategoryId
} from './types.js';

function computeMedian(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? Number(((sorted[mid - 1] + sorted[mid]) / 2).toFixed(2))
    : sorted[mid];
}

/**
 * Analyzes ingested Page-1 competitor snapshots to produce an actionable Market Gap Report
 * showing pricing benchmarks, delivery speed, video adoption, and missing high-frequency tags.
 */
export function analyzeCompetitorGap(params: {
  skillCategory: SkillCategoryId;
  keyword: string;
  draftTitle?: string;
  draftTags?: string[];
  competitors: CompetitorGigSnapshot[];
}): MarketGapReport {
  const { competitors, keyword, skillCategory } = params;
  const prices = competitors
    .map((c) => c.startingPriceUsd)
    .filter((p): p is number => typeof p === 'number' && p > 0);
  const deliveries = competitors
    .map((c) => c.deliveryDays)
    .filter((d): d is number => typeof d === 'number' && d > 0);

  const medianStartingPriceUsd = computeMedian(prices);
  const avgDeliveryDays =
    deliveries.length > 0
      ? Number((deliveries.reduce((a, b) => a + b, 0) / deliveries.length).toFixed(1))
      : null;

  const videoCount = competitors.filter((c) => c.hasVideo).length;
  const videoAdoptionPct =
    competitors.length > 0 ? Math.round((videoCount / competitors.length) * 100) : 0;

  const lowReviewWinnersCount = competitors.filter((c) => c.reviewsCount <= 2).length;
  const totalOrdersInQueue = competitors.reduce((sum, c) => sum + Math.max(0, c.ordersInQueue), 0);

  const tagFreq = new Map<string, number>();
  for (const comp of competitors) {
    for (const raw of comp.relatedTags) {
      const clean = raw.trim().toLowerCase();
      if (!clean) continue;
      tagFreq.set(clean, (tagFreq.get(clean) ?? 0) + 1);
    }
  }

  const topTags = Array.from(tagFreq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([tag, frequency]) => ({ tag, frequency }));

  const currentTagSet = new Set((params.draftTags ?? []).map((t) => t.trim().toLowerCase()));
  const recommended = recommendTags({
    skillCategory,
    primaryKeyword: keyword,
    title: params.draftTitle ?? keyword,
    competitors
  });
  const missingTagsFromDraft = recommended.filter((t) => !currentTagSet.has(t));

  const tips: string[] = [];
  if (videoAdoptionPct < 50) {
    tips.push(`Only ${videoAdoptionPct}% of Page 1 gigs use a video — adding a gig video gives an immediate edge.`);
  }
  if (lowReviewWinnersCount >= 1) {
    tips.push(`${lowReviewWinnersCount} Page 1 competitor(s) have <=2 reviews — achievable for a new gig.`);
  }
  if (medianStartingPriceUsd !== null) {
    tips.push(`Median starter price is $${medianStartingPriceUsd}; offer higher deliverable value at or slightly below median for initial orders.`);
  }
  if (avgDeliveryDays !== null && avgDeliveryDays > 2) {
    tips.push(`Average delivery is ${avgDeliveryDays}d; adding a 24–48h express Basic tier captures urgency personalization.`);
  }

  return {
    keyword,
    competitorCount: competitors.length,
    medianStartingPriceUsd,
    avgDeliveryDays,
    videoAdoptionPct,
    lowReviewWinnersCount,
    totalOrdersInQueue,
    topTags,
    missingTagsFromDraft,
    recommendedPositioning:
      tips.join(' ') || 'Gather 5–20 Page 1 competitor gigs to unlock positioning benchmarks.'
  };
}
