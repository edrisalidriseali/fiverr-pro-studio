/**
 * Pure, testable helper utilities for Fiverr Pro Studio Live Search Companion.
 * Strictly client-side state & classification helpers (no network, no bot automation).
 */

export const MAX_BATCH_SIZE = 200;
export const MAX_WINNERS_HISTORY = 200;
export const MAX_REVIEWED_HISTORY = 500;

/**
 * Parses raw newline- or comma-separated keyword text into clean unique queries.
 */
export function parseKeywordBatch(rawText, limit = MAX_BATCH_SIZE) {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    return { keywords: [], truncatedCount: 0 };
  }

  const parts = rawText.split(/[\r\n,]+/);
  const unique = [];
  const seen = new Set();

  for (const part of parts) {
    const cleaned = part.replace(/\s+/g, ' ').trim();
    if (!cleaned || cleaned.length < 2) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(cleaned);
  }

  if (unique.length > limit) {
    return {
      keywords: unique.slice(0, limit),
      truncatedCount: unique.length - limit
    };
  }

  return { keywords: unique, truncatedCount: 0 };
}

/**
 * Classifies live Fiverr gig counts against the 12-video 500–3,500 Sweet Spot rule.
 */
export function classifyCompetition(totalGigs) {
  if (typeof totalGigs !== 'number' || !Number.isFinite(totalGigs) || totalGigs < 0) {
    return { band: 'unknown', label: 'Parsed Cards', badgeClass: 'badge' };
  }
  if (totalGigs >= 500 && totalGigs <= 3500) {
    return { band: 'sweet_spot', label: 'Sweet Spot (500–3,500)', badgeClass: 'badge badge-pass' };
  }
  if (totalGigs > 3500 && totalGigs < 5000) {
    return { band: 'moderate', label: 'Moderate (3,501–4,999)', badgeClass: 'badge badge-warn' };
  }
  if (totalGigs >= 5000) {
    return { band: 'too_high', label: 'Too High (>=5,000)', badgeClass: 'badge badge-fail' };
  }
  return { band: 'low', label: 'Low (<500)', badgeClass: 'badge badge-warn' };
}

/**
 * Allows only safe HTTPS endpoints or local development servers.
 */
export function isValidStudioUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim().replace(/\/+$/, '');
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    const isHttps = parsed.protocol === 'https:';
    const isLocalHttp =
      parsed.protocol === 'http:' &&
      (parsed.hostname === '127.0.0.1' || parsed.hostname === 'localhost');
    if (!isHttps && !isLocalHttp) return null;
    return `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, '');
  } catch {
    return null;
  }
}

/**
 * Categorizes a verified real Fiverr search scan into Sweet Spot winners or reviewed history.
 * Ignores human-check pages and preserves sync status for already-synced winners.
 */
export function recordScanIntoBuckets(prevBuckets, scan, skillCategory = 'general') {
  const winners = Array.isArray(prevBuckets?.winners) ? [...prevBuckets.winners] : [];
  const reviewed = Array.isArray(prevBuckets?.reviewed) ? [...prevBuckets.reviewed] : [];

  if (!scan || scan.isHumanCheck || typeof scan.keyword !== 'string' || !scan.keyword.trim()) {
    return { winners, reviewed, recordedBand: 'ignored' };
  }

  const keyword = scan.keyword.replace(/\s+/g, ' ').trim();
  const normalized = keyword.toLowerCase();
  const verdict = classifyCompetition(scan.totalGigs);

  if (verdict.band === 'unknown') {
    return { winners, reviewed, recordedBand: 'unknown' };
  }

  const existingWinnerIdx = winners.findIndex((w) => w.keyword.toLowerCase() === normalized);
  const existingReviewedIdx = reviewed.findIndex((r) => r.keyword.toLowerCase() === normalized);

  if (verdict.band === 'sweet_spot') {
    const prevSynced = existingWinnerIdx >= 0 ? Boolean(winners[existingWinnerIdx].synced) : false;
    const entry = {
      keyword,
      skillCategory: (skillCategory || 'general').trim() || 'general',
      totalGigs: scan.totalGigs,
      lowReviewWinnersCount: Number(scan.lowReviewWinnersCount ?? 0),
      totalOrdersInQueue: Number(scan.totalOrdersInQueue ?? 0),
      competitorCount: Number(scan.competitorCount ?? 0),
      competitors: Array.isArray(scan.competitors) ? scan.competitors.slice(0, 24) : [],
      synced: prevSynced,
      scannedAt: scan.scannedAt || new Date().toISOString()
    };

    if (existingWinnerIdx >= 0) {
      winners[existingWinnerIdx] = entry;
    } else {
      winners.unshift(entry);
    }
    if (existingReviewedIdx >= 0) {
      reviewed.splice(existingReviewedIdx, 1);
    }
  } else {
    const reviewedEntry = {
      keyword,
      totalGigs: scan.totalGigs,
      band: verdict.band,
      scannedAt: scan.scannedAt || new Date().toISOString()
    };
    if (existingReviewedIdx >= 0) {
      reviewed[existingReviewedIdx] = reviewedEntry;
    } else {
      reviewed.unshift(reviewedEntry);
    }
    if (existingWinnerIdx >= 0) {
      winners.splice(existingWinnerIdx, 1);
    }
  }

  return {
    winners: winners.slice(0, MAX_WINNERS_HISTORY),
    reviewed: reviewed.slice(0, MAX_REVIEWED_HISTORY),
    recordedBand: verdict.band
  };
}

/**
 * Formats verified Sweet Spot winner keywords cleanly for clipboard export.
 */
export function formatWinnersForClipboard(winners, includeMetrics = false) {
  if (!Array.isArray(winners) || winners.length === 0) return '';
  if (!includeMetrics) {
    return winners.map((w) => w.keyword).join('\n');
  }
  return winners
    .map(
      (w) =>
        `${w.keyword}\t${w.totalGigs} gigs\t0-2 rev: ${w.lowReviewWinnersCount}\tqueue: ${w.totalOrdersInQueue}`
    )
    .join('\n');
}

/**
 * Builds the exact JSON payload expected by POST /api/competitors/ingest.
 */
export function buildIngestPayload(scanOrWinner, skillCategory = 'general') {
  const keyword = String(scanOrWinner?.keyword || 'fiverr search').trim() || 'fiverr search';
  return {
    skillCategory: String(skillCategory || 'general').trim() || 'general',
    mainSubject: keyword,
    keyword,
    totalGigs: Number(scanOrWinner?.totalGigs ?? scanOrWinner?.competitorCount ?? 0),
    competitors: Array.isArray(scanOrWinner?.competitors) ? scanOrWinner.competitors.slice(0, 24) : []
  };
}
