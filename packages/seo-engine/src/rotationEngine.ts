import type { AnalyticsSnapshotInput, RotationDiagnosis } from './types.js';

const MS_PER_DAY = 1000 * 60 * 60 * 24;

/**
 * Evaluates gig analytics time-series against the 7–10 day pivot and 10–15 day
 * dead-gig rebuild rules (Videos 9 & 10).
 */
export function diagnoseGigRotation(params: {
  publishedAt?: string;
  now?: Date;
  snapshots: AnalyticsSnapshotInput[];
}): RotationDiagnosis {
  const now = params.now ?? new Date();
  const sorted = [...params.snapshots].sort(
    (a, b) => new Date(a.capturedAt).getTime() - new Date(b.capturedAt).getTime()
  );

  const publishedDate = params.publishedAt ? new Date(params.publishedAt) : now;
  const daysSincePublish = Math.max(
    0,
    Math.floor((now.getTime() - publishedDate.getTime()) / MS_PER_DAY)
  );

  const latest = sorted[sorted.length - 1] ?? {
    capturedAt: now.toISOString(),
    impressions: 0,
    clicks: 0,
    orders: 0
  };

  const latestCtrPct =
    latest.impressions > 0
      ? Number(((latest.clicks / latest.impressions) * 100).toFixed(2))
      : 0;
  const totalOrders = sorted.reduce((max, s) => Math.max(max, s.orders), latest.orders);

  // Count consecutive recent snapshots with 0 impressions and 0 clicks
  let recentZeroCount = 0;
  for (let i = sorted.length - 1; i >= 0; i--) {
    if (sorted[i].impressions === 0 && sorted[i].clicks === 0) {
      recentZeroCount++;
    } else {
      break;
    }
  }

  const hadEarlySpike = sorted.some((s) => s.impressions > 0);
  if (daysSincePublish >= 10 && totalOrders === 0 && (recentZeroCount >= 4 || (!hadEarlySpike && latest.impressions === 0))) {
    return {
      signal: 'DEAD_GIG_ARCHIVE_AND_REBUILD',
      daysSincePublish,
      latestImpressions: latest.impressions,
      latestClicks: latest.clicks,
      latestCtrPct,
      totalOrders,
      recommendedAction:
        'Gig has stalled for 10–15 days with zero recent traction. Archive current copy to Repository, delete dead gig, and relaunch with a fresh sub-niche keyword & thumbnail.'
    };
  }

  if (latest.impressions >= 200 && latestCtrPct < 1.0) {
    return {
      signal: 'WEAK_THUMBNAIL_OR_TITLE',
      daysSincePublish,
      latestImpressions: latest.impressions,
      latestClicks: latest.clicks,
      latestCtrPct,
      totalOrders,
      recommendedAction:
        'Impressions are healthy but CTR is below 1.0%. Upgrade your thumbnail contrast/headline and add CTR power words to the Title.'
    };
  }

  if (daysSincePublish >= 7 && latest.impressions < 50) {
    return {
      signal: 'LOW_IMPRESSION_KEYWORD_MISMATCH',
      daysSincePublish,
      latestImpressions: latest.impressions,
      latestClicks: latest.clicks,
      latestCtrPct,
      totalOrders,
      recommendedAction:
        'Very low impressions after 7+ days. Re-research a 500–3,500 competition long-tail keyword and update Title + first 200 chars + 5 aligned tags.'
    };
  }

  const prev = sorted.length >= 2 ? sorted[sorted.length - 2] : undefined;
  const impressionsFlatOrDown = prev ? latest.impressions <= prev.impressions : false;
  if (daysSincePublish >= 7 && totalOrders === 0 && impressionsFlatOrDown) {
    return {
      signal: 'PIVOT_RECOMMENDED',
      daysSincePublish,
      latestImpressions: latest.impressions,
      latestClicks: latest.clicks,
      latestCtrPct,
      totalOrders,
      recommendedAction:
        '7–10 day check: no orders and impressions are flat/declining. Reposition your offer angle toward higher-demand buyer intent.'
    };
  }

  return {
    signal: 'OK',
    daysSincePublish,
    latestImpressions: latest.impressions,
    latestClicks: latest.clicks,
    latestCtrPct,
    totalOrders,
    recommendedAction: 'Keep monitoring impressions, CTR, and maintain 10–15 min daily active presence.'
  };
}
