import { UNIVERSAL_GENERIC_TAGS, detectRestrictedTools, resolveSkillPreset } from './skillPresets.js';
import type { CompetitorGigSnapshot, SkillCategoryId } from './types.js';

export interface TagRecommendationInput {
  skillCategory: SkillCategoryId;
  primaryKeyword: string;
  title: string;
  competitors?: CompetitorGigSnapshot[];
}

function isValidFiverrTag(tag: string, genericPool: ReadonlySet<string>): boolean {
  const clean = tag.trim();
  if (!clean || clean.length > 20) return false;
  if (clean.split(/\s+/).length > 3) return false;
  if (genericPool.has(clean.toLowerCase())) return false;
  if (detectRestrictedTools(clean).length > 0) return false;
  return true;
}

export interface ResearchedTagCandidate {
  tag: string;
  score: number;
}

/**
 * Extracts up to 18 compliant candidate tags (<=20 chars, <=3 words, excluding generic & banned nouns)
 * ranked by primary keyword fit, Page-1 competitor Orders-in-Queue frequency, and Title/Tool relevance.
 */
export function extractTagPool(input: TagRecommendationInput, limit = 18): ResearchedTagCandidate[] {
  const preset = resolveSkillPreset(input.skillCategory);
  const genericPool = new Set<string>([
    ...UNIVERSAL_GENERIC_TAGS,
    ...preset.genericBannedTags.map((g) => g.toLowerCase())
  ]);

  const scores = new Map<string, number>();

  const addCandidate = (raw: string, weight: number) => {
    const clean = raw.trim().toLowerCase();
    if (!isValidFiverrTag(clean, genericPool)) return;
    scores.set(clean, (scores.get(clean) ?? 0) + weight);
  };

  // 1. Primary keyword itself (or compact sub-phrases if > 20 chars)
  const pk = input.primaryKeyword.trim().toLowerCase();
  if (pk) {
    addCandidate(pk, 100);
    const pkWords = pk.split(/\s+/);
    for (let size = Math.min(3, pkWords.length); size >= 2; size--) {
      for (let i = 0; i <= pkWords.length - size; i++) {
        addCandidate(pkWords.slice(i, i + size).join(' '), 40);
      }
    }
  }

  // 2. Competitor Page-1 tag frequency (boosted if competitor has Orders in Queue)
  for (const comp of input.competitors ?? []) {
    const queueBoost = comp.ordersInQueue > 0 ? 15 : 8;
    for (const tag of comp.relatedTags) {
      addCandidate(tag, queueBoost);
    }
  }

  // 3. Skill preset sub-niche phrases & platform modifiers aligned with Title tokens
  for (const ex of preset.subNicheExamples) {
    const exWords = ex.toLowerCase().split(/\s+/);
    for (let size = Math.min(3, exWords.length); size >= 2; size--) {
      for (let i = 0; i <= exWords.length - size; i++) {
        addCandidate(exWords.slice(i, i + size).join(' '), 14);
      }
    }
  }

  // 4. Title-aligned 2-word buyer phrases
  const titleWords = input.title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && w !== 'will' && w !== 'for' && w !== 'and');
  for (let i = 0; i < titleWords.length - 1; i++) {
    addCandidate(`${titleWords[i]} ${titleWords[i + 1]}`, 12);
  }

  return Array.from(scores.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([tag, score]) => ({ tag, score }));
}

/**
 * Recommends up to 5 compliant Fiverr search tags (<=20 chars, <=3 words)
 * ranked by Page-1 competitor tag frequency and primary keyword / title alignment (Videos 1, 2, 12).
 */
export function recommendTags(input: TagRecommendationInput): string[] {
  return extractTagPool(input, 5).map((item) => item.tag);
}
