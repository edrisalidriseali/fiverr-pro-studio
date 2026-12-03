import {
  COMMON_POWER_WORDS,
  UNIVERSAL_GENERIC_TAGS,
  detectAiCliches,
  detectRestrictedTools,
  resolveSkillPreset
} from './skillPresets.js';
import type { GigDraftInput, SeoAuditResult, SeoCheckItem } from './types.js';

const STOP_WORDS = new Set([
  'i', 'will', 'do', 'for', 'your', 'with', 'and', 'or', 'the', 'a', 'an',
  'to', 'in', 'on', 'of', 'by', 'from', 'as', 'at', 'is', 'are', 'be'
]);

function normalizeTokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w));
}

function countOccurrences(haystack: string, needle: string): number {
  const kw = needle.trim().toLowerCase();
  if (!kw) return 0;
  const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const matches = haystack.toLowerCase().match(new RegExp(escaped, 'g'));
  return matches ? matches.length : 0;
}

function auditTitle(draft: GigDraftInput, powerWords: string[]): {
  checks: SeoCheckItem[];
  bannedTools: string[];
} {
  const title = draft.title.trim();
  const kw = draft.primaryKeyword.trim().toLowerCase();
  const bannedTools = detectRestrictedTools(title);
  const checks: SeoCheckItem[] = [];

  const lengthOk = title.length >= 20 && title.length <= 80;
  checks.push({
    id: 'title_length',
    category: 'title',
    label: `Title Length (${title.length}/80 chars)`,
    severity: lengthOk ? 'pass' : title.length > 0 ? 'warn' : 'fail',
    pointsEarned: lengthOk ? 6 : title.length > 0 ? 3 : 0,
    maxPoints: 6,
    message: lengthOk
      ? `Good length (${title.length}/80 chars).`
      : `Title is ${title.length} chars; keep between 20 and 80 chars.`
  });

  const hasKeyword = kw.length > 0 && title.toLowerCase().includes(kw);
  checks.push({
    id: 'title_keyword',
    category: 'title',
    label: `Keyword in Title (${kw ? `"${kw}"` : 'Not set'})`,
    severity: hasKeyword ? 'pass' : 'fail',
    pointsEarned: hasKeyword ? 7 : 0,
    maxPoints: 7,
    message: hasKeyword
      ? `Primary keyword "${draft.primaryKeyword}" found in title.`
      : kw
        ? `Include your exact primary keyword "${draft.primaryKeyword}" in the title.`
        : 'Enter a Primary Keyword first.'
  });

  const lowerTitle = title.toLowerCase();
  const hasPowerWord = powerWords.some((pw) => lowerTitle.includes(pw));
  const noBannedTool = bannedTools.length === 0;
  let intentPts = 0;
  if (hasPowerWord) intentPts += 3;
  if (noBannedTool) intentPts += 4;

  checks.push({
    id: 'title_power_policy',
    category: 'title',
    label: 'Power Words & Fiverr Tool-Name Policy',
    severity: noBannedTool && hasPowerWord ? 'pass' : noBannedTool ? 'warn' : 'fail',
    pointsEarned: intentPts,
    maxPoints: 7,
    message: !noBannedTool
      ? `Remove third-party tool name(s): ${bannedTools.join(', ')} (risk of Fiverr publish block).`
      : hasPowerWord
        ? 'Contains CTR power words and follows Fiverr naming rules.'
        : 'Add a benefit or power word (e.g., Custom, Fast, Responsive, Expert) to boost CTR.'
  });

  return { checks, bannedTools };
}

function auditTags(draft: GigDraftInput, genericPresetTags: string[]): SeoCheckItem[] {
  const tags = draft.tags.map((t) => t.trim()).filter(Boolean);
  const titleTokens = new Set(normalizeTokens(draft.title));
  const genericPool = new Set([
    ...UNIVERSAL_GENERIC_TAGS,
    ...genericPresetTags.map((g) => g.toLowerCase())
  ]);

  const countOk = tags.length === 5;
  const charLimitViolations = tags.filter((t) => t.length > 20);
  const wordLimitViolations = tags.filter((t) => t.split(/\s+/).length > 3);
  const limitsOk = countOk && charLimitViolations.length === 0 && wordLimitViolations.length === 0;

  const limitCheck: SeoCheckItem = {
    id: 'tags_constraints',
    category: 'tags',
    label: `Search Tags (${tags.length}/5 · <=20 chars)`,
    severity: limitsOk ? 'pass' : tags.length > 0 ? 'warn' : 'fail',
    pointsEarned: limitsOk ? 10 : tags.length >= 3 && charLimitViolations.length === 0 ? 5 : 0,
    maxPoints: 10,
    message: limitsOk
      ? 'All 5 tags meet Fiverr 20-char and 3-word limits.'
      : `Found ${tags.length}/5 tags; >20 chars: [${charLimitViolations.join(', ')}]; >3 words: [${wordLimitViolations.join(', ')}].`
  };

  let alignedCount = 0;
  const genericFound: string[] = [];
  for (const tag of tags) {
    const lowerTag = tag.toLowerCase();
    if (genericPool.has(lowerTag)) {
      genericFound.push(tag);
    }
    const tokens = normalizeTokens(tag);
    if (tokens.some((tok) => titleTokens.has(tok))) {
      alignedCount++;
    }
  }

  const alignmentRatio = tags.length > 0 ? alignedCount / tags.length : 0;
  const alignedOk = alignmentRatio >= 0.6 && genericFound.length === 0;

  const alignCheck: SeoCheckItem = {
    id: 'tags_alignment',
    category: 'tags',
    label: `Title-to-Tag Match (${Math.round(alignmentRatio * 100)}%)`,
    severity: alignedOk ? 'pass' : alignmentRatio >= 0.4 ? 'warn' : 'fail',
    pointsEarned: alignedOk ? 10 : alignmentRatio >= 0.4 ? 5 : 0,
    maxPoints: 10,
    message: alignedOk
      ? `${Math.round(alignmentRatio * 100)}% of tags align with title buyer keywords.`
      : `Alignment is ${Math.round(alignmentRatio * 100)}% (target >= 60%). Generic tags found: ${genericFound.join(', ') || 'none'}.`
  };

  return [limitCheck, alignCheck];
}

function auditDescription(draft: GigDraftInput): {
  checks: SeoCheckItem[];
  aiCliches: string[];
  densityPct: number;
} {
  const desc = draft.description.trim();
  const kw = draft.primaryKeyword.trim().toLowerCase();
  const totalWords = Math.max(desc.split(/\s+/).filter(Boolean).length, 1);
  const kwWordCount = Math.max(kw.split(/\s+/).filter(Boolean).length, 1);
  const occurrences = countOccurrences(desc, kw);
  const densityPct = Number((((occurrences * kwWordCount) / totalWords) * 100).toFixed(2));
  const aiCliches = detectAiCliches(desc);

  const first200 = desc.slice(0, 200).toLowerCase();
  const inFirst200 = kw.length > 0 && first200.includes(kw);

  const introCheck: SeoCheckItem = {
    id: 'desc_first_200',
    category: 'description',
    label: 'Primary Keyword in First 200 Chars',
    severity: inFirst200 ? 'pass' : 'fail',
    pointsEarned: inFirst200 ? 7 : 0,
    maxPoints: 7,
    message: inFirst200
      ? 'Primary keyword appears within the opening 200 characters.'
      : 'Place your primary keyword naturally within the first 200 characters.'
  };

  // 3-zone proximity check: Intro (0-25%), Middle (25-75%), Footer (75-100%)
  const len = desc.length;
  const zone1 = desc.slice(0, Math.floor(len * 0.25)).toLowerCase();
  const zone2 = desc.slice(Math.floor(len * 0.25), Math.floor(len * 0.75)).toLowerCase();
  const zone3 = desc.slice(Math.floor(len * 0.75)).toLowerCase();
  const zonesHit = [zone1, zone2, zone3].filter((z) => kw && z.includes(kw)).length;
  const densitySafe = densityPct <= 3.5;

  const proximityOk = zonesHit >= 2 && densitySafe && len >= 300;
  const proximityCheck: SeoCheckItem = {
    id: 'desc_proximity',
    category: 'description',
    label: `Keyword Density (${densityPct}% · ${zonesHit}/3 zones)`,
    severity: zonesHit === 3 && densitySafe ? 'pass' : proximityOk ? 'warn' : 'fail',
    pointsEarned: zonesHit === 3 && densitySafe ? 10 : proximityOk ? 6 : 0,
    maxPoints: 10,
    message: `Keyword spans ${zonesHit}/3 description zones; density is ${densityPct}% (max 3.5%).`
  };

  // 5-part conversion structure + Anti-AI humanizer check
  const hasCta = /(message me|contact me|order now|let's discuss|send a message|get started)/i.test(desc);
  const hasProcessOrBullets = /([-•*]|\bstep\b|\bprocess\b|\bwhy choose\b|\bwhat you get\b)/i.test(desc);
  const humanSounding = aiCliches.length === 0;

  let structurePts = 0;
  if (hasCta) structurePts += 3;
  if (hasProcessOrBullets) structurePts += 2;
  if (humanSounding) structurePts += 3;

  const structureCheck: SeoCheckItem = {
    id: 'desc_structure_humanizer',
    category: 'description',
    label: '5-Part Conversion Flow & Anti-AI Humanizer',
    severity: structurePts === 8 ? 'pass' : structurePts >= 5 ? 'warn' : 'fail',
    pointsEarned: structurePts,
    maxPoints: 8,
    message: humanSounding
      ? hasCta && hasProcessOrBullets
        ? 'Structured with clear deliverables/CTA and natural human tone.'
        : 'Include clear bulleted deliverables/process and a direct Call-to-Action.'
      : `Remove cliché AI phrasing (${aiCliches.join(', ')}) to avoid Fiverr AI-spam detection.`
  };

  return {
    checks: [introCheck, proximityCheck, structureCheck],
    aiCliches,
    densityPct
  };
}

function auditPackages(draft: GigDraftInput): SeoCheckItem[] {
  const byTier = new Map(draft.packages.map((p) => [p.tier, p]));
  const basic = byTier.get('basic');
  const standard = byTier.get('standard');
  const premium = byTier.get('premium');
  const hasAllThree = Boolean(basic && standard && premium);

  const kwTokens = normalizeTokens(draft.primaryKeyword);
  const pkgKeywordMatches = draft.packages.filter((p) => {
    const txt = `${p.title} ${p.description}`.toLowerCase();
    return kwTokens.some((tok) => txt.includes(tok));
  }).length;

  const monotonicPrice =
    Boolean(basic && standard && premium) &&
    basic!.priceUsd < standard!.priceUsd &&
    standard!.priceUsd < premium!.priceUsd;

  const hasFastUrgency = draft.packages.some((p) => p.deliveryDays <= 2);

  let pts = 0;
  if (hasAllThree) pts += 5;
  if (pkgKeywordMatches >= 2) pts += 4;
  if (monotonicPrice) pts += 4;
  if (hasFastUrgency) pts += 2;

  return [
    {
      id: 'packages_ladder',
      category: 'packages',
      label: '3-Tier Value Ladder, Package Keywords & 24–48h Urgency',
      severity: pts >= 13 ? 'pass' : pts >= 8 ? 'warn' : 'fail',
      pointsEarned: pts,
      maxPoints: 15,
      message: hasAllThree
        ? `3 tiers set (monotonic pricing: ${monotonicPrice}, keyword tiers: ${pkgKeywordMatches}/3, fast delivery <=2d: ${hasFastUrgency}).`
        : `Populate all 3 tiers (Basic, Standard, Premium); found ${draft.packages.length}.`
    }
  ];
}

function auditMediaAndPositioning(draft: GigDraftInput): SeoCheckItem[] {
  const mediaPts = (draft.hasGigVideo ? 5 : 0) + (draft.hasPortfolioPdf ? 5 : 0);
  const mediaCheck: SeoCheckItem = {
    id: 'media_signals',
    category: 'media',
    label: 'Gig Video (+40% Visibility) & Portfolio PDF Case Study',
    severity: mediaPts === 10 ? 'pass' : mediaPts === 5 ? 'warn' : 'fail',
    pointsEarned: mediaPts,
    maxPoints: 10,
    message: `Gig Video: ${draft.hasGigVideo ? 'Yes' : 'Missing'}; Portfolio PDF: ${draft.hasPortfolioPdf ? 'Yes' : 'Missing'}.`
  };

  const titleWords = normalizeTokens(draft.title);
  const hasSubNiche =
    titleWords.length >= 4 &&
    (Boolean(draft.subNicheAngle) || Boolean(draft.subSkillName?.trim()));

  const positioningCheck: SeoCheckItem = {
    id: 'sub_niche_specificity',
    category: 'positioning',
    label: `Sub-Niche Focus (${titleWords.length} keywords in title)`,
    severity: hasSubNiche ? 'pass' : 'warn',
    pointsEarned: hasSubNiche ? 10 : 4,
    maxPoints: 10,
    message: hasSubNiche
      ? 'Targets a focused sub-niche rather than an overly broad generic service.'
      : 'Narrow your offer to a specific platform, micro-problem, or deliverable bundle.'
  };

  return [mediaCheck, positioningCheck];
}

/**
 * Runs the complete 100-point deterministic SEO & policy audit on any Fiverr gig draft.
 */
export function auditGigSeo(draft: GigDraftInput): SeoAuditResult {
  const preset = resolveSkillPreset(draft.skillCategory);
  const powerWords = Array.from(new Set([...COMMON_POWER_WORDS, ...preset.powerWords]));

  const titleAudit = auditTitle(draft, powerWords);
  const tagChecks = auditTags(draft, preset.genericBannedTags);
  const descAudit = auditDescription(draft);
  const pkgChecks = auditPackages(draft);
  const mediaPosChecks = auditMediaAndPositioning(draft);

  const checks = [
    ...titleAudit.checks,
    ...tagChecks,
    ...descAudit.checks,
    ...pkgChecks,
    ...mediaPosChecks
  ];

  const score = checks.reduce((sum, c) => sum + c.pointsEarned, 0);
  const grade: SeoAuditResult['grade'] =
    score >= 85 ? 'A' : score >= 70 ? 'B' : score >= 50 ? 'C' : 'D';

  return {
    score,
    maxScore: 100,
    grade,
    checks,
    aiClichesDetected: descAudit.aiCliches,
    bannedToolsDetected: titleAudit.bannedTools,
    keywordDensityPct: descAudit.densityPct
  };
}
