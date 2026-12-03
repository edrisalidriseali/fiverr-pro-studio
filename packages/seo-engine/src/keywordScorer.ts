import { detectRestrictedTools } from './skillPresets.js';
import type {
  CompetitionVerdict,
  KeywordEvaluationInput,
  KeywordEvaluationResult
} from './types.js';

/**
 * Evaluates a Fiverr keyword against Hedayet & Lets Uncover competition thresholds:
 * - < 500 gigs -> low_demand (unless strong recent order velocity proves buyers exist)
 * - 500–3,500 gigs -> sweet_spot (optimal low-competition entry)
 * - 3,501–4,999 gigs -> moderate_competition
 * - 5,000+ gigs -> too_competitive for new sellers
 * Plus Page 1 0–2 review winnability & Orders-in-Queue demand signals (Videos 4, 10, 12).
 */
export function evaluateKeyword(input: KeywordEvaluationInput): KeywordEvaluationResult {
  const bannedToolsDetected = detectRestrictedTools(input.keyword);
  const reasons: string[] = [];

  if (bannedToolsDetected.length > 0) {
    reasons.push(
      `Contains restricted third-party tool name (${bannedToolsDetected.join(', ')}) which Fiverr may block.`
    );
    return {
      keyword: input.keyword,
      verdict: 'policy_risk',
      winnabilityScore: 10,
      reasons,
      bannedToolsDetected
    };
  }

  let verdict: CompetitionVerdict;
  let score = 40;

  if (input.totalGigs < 500) {
    verdict = input.recentOrderVelocity === 'high' || input.page1OrdersInQueueCount >= 3
      ? 'sweet_spot'
      : 'low_demand';
    score = verdict === 'sweet_spot' ? 75 : 30;
    reasons.push(
      verdict === 'low_demand'
        ? `Only ${input.totalGigs} total gigs (< 500) — check Most Recent reviews to confirm buyers actually search this.`
        : `Low competition (${input.totalGigs} gigs) backed by active recent orders.`
    );
  } else if (input.totalGigs <= 3500) {
    verdict = 'sweet_spot';
    score = 72;
    reasons.push(`Total gigs (${input.totalGigs}) fall inside the 500–3,500 sweet spot.`);
  } else if (input.totalGigs < 5000) {
    verdict = 'moderate_competition';
    score = 52;
    reasons.push(`Moderate competition (${input.totalGigs} gigs, between 3,501 and 4,999).`);
  } else {
    verdict = 'too_competitive';
    score = 22;
    reasons.push(`High competition (${input.totalGigs} gigs >= 5,000) — narrow further into a sub-niche long-tail keyword.`);
  }

  if (input.page1LowReviewCount >= 2) {
    score += 15;
    reasons.push(`${input.page1LowReviewCount} sellers with 0–2 reviews already rank on Page 1 (winnable).`);
  } else if (input.page1LowReviewCount === 1) {
    score += 8;
    reasons.push('At least 1 low-review seller ranks on Page 1.');
  } else {
    score -= 10;
    reasons.push('No 0–2 review sellers spotted on Page 1 — harder for new accounts.');
  }

  if (input.page1OrdersInQueueCount >= 5) {
    score += 13;
    reasons.push(`Strong live buyer demand (${input.page1OrdersInQueueCount} orders in queue on Page 1).`);
  } else if (input.page1OrdersInQueueCount >= 1) {
    score += 6;
    reasons.push(`Active orders in queue (${input.page1OrdersInQueueCount}) confirm buyer demand.`);
  } else {
    score -= 8;
    reasons.push('No orders in queue observed on Page 1 cards.');
  }

  return {
    keyword: input.keyword,
    verdict,
    winnabilityScore: Math.max(0, Math.min(100, score)),
    reasons,
    bannedToolsDetected
  };
}

/**
 * Extracts clean English Fiverr buyer search phrases from pasted lists or Gemini tables.
 */
export function extractKeywordsFromRawText(rawText: string, limit = 50): string[] {
  if (!rawText || typeof rawText !== 'string') return [];

  const unique: string[] = [];
  const seen = new Set<string>();
  const blockedExact = new Set([
    'keyword',
    'long-tail keyword',
    'short-tail',
    'long-tail',
    'wordpress',
    'custom',
    'wordpress / custom',
    'website development',
    'landing pages',
    'e-commerce development',
    'custom websites'
  ]);

  for (const line of rawText.split(/\r?\n/)) {
    const isTableRow = line.includes('\t') || line.includes('|');
    const segments = line.includes('\t')
      ? line.split('\t')
      : line.includes('|')
        ? line.split('|')
        : line.split(',');

    for (const seg of segments) {
      const cleaned = seg
        .replace(/^[\s*\-•.\d০-৯)]+/, '')
        .replace(/[`"'()]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

      if (!cleaned) continue;
      if (!/^[a-zA-Z][a-zA-Z0-9.+/-]*(?:\s+[a-zA-Z0-9.+/-]+){1,6}$/.test(cleaned)) continue;

      const lower = cleaned.toLowerCase();
      if (
        blockedExact.has(lower) ||
        lower.startsWith('exact fiverr') ||
        lower.startsWith('estimated gig') ||
        lower.startsWith('buyer intent') ||
        lower.startsWith('skill category') ||
        lower.length < 4 ||
        lower.length > 80 ||
        seen.has(lower)
      ) {
        continue;
      }
      seen.add(lower);
      unique.push(cleaned);
      if (unique.length >= limit) return unique;
      // Only take the first valid keyword column per multi-column table row
      if (isTableRow) break;
    }
  }

  return unique;
}
