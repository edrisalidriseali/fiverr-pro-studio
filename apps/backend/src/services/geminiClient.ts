import {
  auditGigSeo,
  buildStarterDraftForSkill,
  generateSubNicheKeywords,
  recommendTags,
  resolveSkillPreset,
  type CompetitorGigSnapshot,
  type GigDraftInput,
  type GigPackageInput,
  type SeoAuditResult,
  type SkillCategoryId
} from '@fiverr-pro-studio/seo-engine';

export interface CandidateKeywordsResult {
  longTailKeywords: string[];
  shortTailTags: string[];
  engine: 'gemini' | 'built_in_seo_engine';
  warning?: string;
}

export interface OptimizedGigOutput {
  title: string;
  primaryKeyword: string;
  tags: string[];
  description: string;
  packages: GigPackageInput[];
  marketingPosts: {
    linkedinGroup: string;
    facebookCommunity: string;
  };
  reasoning: string;
  engine: 'gemini' | 'built_in_seo_engine';
  warning?: string;
  audit: SeoAuditResult;
}

const BANNED_WORD_REGEX = /\b(rankmath|yoast|ahrefs|semrush|ubersuggest|chatgpt|canva\s*pro)\b/gi;

function stripWrappingQuotes(value: string): string {
  return value.replace(/^['"“”‘’]+|['"“”‘’]+$/g, '').trim();
}

async function fetchFreeAutocompletePhrases(seed: string): Promise<string[]> {
  const clean = stripWrappingQuotes(seed);
  if (!clean) return [];
  const shortCore = clean.split(/\s+/).slice(0, 2).join(' ');
  const queries = Array.from(
    new Set([clean, shortCore, `fiverr ${shortCore}`, `${shortCore} service`].filter(Boolean))
  );
  const found: string[] = [];
  const seen = new Set<string>();

  await Promise.all(
    queries.map(async (q) => {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 1800);
        const res = await fetch(
          `https://suggestqueries.google.com/complete/search?client=firefox&q=${encodeURIComponent(q)}`,
          { signal: controller.signal }
        );
        clearTimeout(timer);
        if (!res.ok) return;
        const data = (await res.json()) as [string, string[]];
        if (!Array.isArray(data?.[1])) return;
        for (const item of data[1]) {
          const phrase = String(item).replace(/^fiverr\s+/i, '').replace(/\s+/g, ' ').trim();
          const lower = phrase.toLowerCase();
          if (phrase.split(/\s+/).length >= 3 && phrase.length <= 70 && !seen.has(lower)) {
            seen.add(lower);
            found.push(phrase);
          }
        }
      } catch {
        // Ignore network timeout/offline gracefully
      }
    })
  );
  return found.slice(0, 12);
}

function buildDeterministicSeoOptimization(params: {
  draft: GigDraftInput;
  competitors?: CompetitorGigSnapshot[];
  warning?: string;
}): OptimizedGigOutput {
  const preset = resolveSkillPreset(params.draft.skillCategory as SkillCategoryId);
  const kw = params.draft.primaryKeyword.trim() || preset.subNicheExamples[0] || 'custom service';
  const starter = buildStarterDraftForSkill(params.draft.skillCategory, kw);

  let title = params.draft.title.replace(BANNED_WORD_REGEX, '').replace(/\s+/g, ' ').trim();
  if (!title.toLowerCase().includes(kw.toLowerCase()) || title.length > 80) {
    title = starter.title;
  }
  if (!title.toLowerCase().startsWith('i will')) {
    title = `I will ${title.charAt(0).toLowerCase()}${title.slice(1)}`.slice(0, 80).trim();
  }

  const tags = recommendTags({
    skillCategory: params.draft.skillCategory,
    primaryKeyword: kw,
    title,
    competitors: params.competitors
  });

  const prices = params.draft.packages?.map((p) => p.priceUsd) ?? [45, 110, 240];
  const p1 = Math.max(15, prices[0] ?? 45);
  const p2 = Math.max(p1 + 25, prices[1] ?? 110);
  const p3 = Math.max(p2 + 50, prices[2] ?? 240);

  const packages: GigPackageInput[] = starter.packages.map((pkg, idx) => ({
    ...pkg,
    priceUsd: idx === 0 ? p1 : idx === 1 ? p2 : p3,
    deliveryDays:
      idx === 0
        ? Math.min(2, params.draft.packages?.[0]?.deliveryDays ?? 2)
        : idx === 1
          ? Math.max(3, Math.min(5, params.draft.packages?.[1]?.deliveryDays ?? 4))
          : Math.max(5, params.draft.packages?.[2]?.deliveryDays ?? 7)
  }));

  const optimizedDraft: GigDraftInput = {
    ...params.draft,
    title,
    primaryKeyword: kw,
    tags,
    description: starter.description,
    packages,
    hasGigVideo: params.draft.hasGigVideo,
    hasPortfolioPdf: params.draft.hasPortfolioPdf
  };

  return {
    title,
    primaryKeyword: kw,
    tags,
    description: starter.description,
    packages,
    marketingPosts: {
      linkedinGroup: `Working on a ${kw} project this quarter? Focus on three conversion bottlenecks: clear above-the-fold value, sub-2-second responsiveness, and simple next-step CTAs. Happy to share a quick teardown checklist if helpful.`,
      facebookCommunity: `Quick tip for founders launching ${kw}: audit your first 200 words and deliverable clarity before spending on traffic. Clean buyer-focused framing usually beats extra features every time.`
    },
    reasoning:
      'Optimized using Fiverr SEO best practices: primary keyword balanced across title, opening 200 characters, body & CTA (<=3.5% density), compliant 5-tag alignment, structured tier pricing, and natural copy.',
    engine: 'built_in_seo_engine',
    warning: params.warning,
    audit: auditGigSeo(optimizedDraft)
  };
}

/**
 * Optimizes gig copy using AI + deterministic SEO rules.
 */
export async function optimizeGigWithGemini(params: {
  apiKey: string;
  model: string;
  draft: GigDraftInput;
  competitors?: CompetitorGigSnapshot[];
}): Promise<OptimizedGigOutput> {
  if (!params.apiKey.trim()) {
    return buildDeterministicSeoOptimization({
      draft: params.draft,
      competitors: params.competitors,
      warning: 'Optimized with Studio SEO Engine.'
    });
  }

  const preset = resolveSkillPreset(params.draft.skillCategory as SkillCategoryId);
  const competitorContext = (params.competitors ?? [])
    .slice(0, 8)
    .map(
      (c, i) =>
        `${i + 1}. "${c.title}" | $${c.startingPriceUsd ?? '?'} | ${c.deliveryDays ?? '?'}d | reviews:${c.reviewsCount} | queue:${c.ordersInQueue} | tags:[${c.relatedTags.join(', ')}]`
    )
    .join('\n');

  const prompt = `You are a Fiverr Gig SEO strategist for "${preset.label}" (${preset.fiverrCategory}).
Optimize this gig draft using these strict rules:
1. Title <= 80 chars, include exact primary keyword "${params.draft.primaryKeyword}", follow "Main Keyword + Benefit + Specificity", use power words (${preset.powerWords.slice(0, 6).join(', ')}), and NEVER include banned third-party tool names (RankMath, Yoast, Ahrefs, SEMrush, ChatGPT, Canva Pro).
2. Exactly 5 search tags, EACH <= 20 characters and <= 3 words, tightly aligned to buyer-searched phrases in the Title (no generic single-word nouns).
3. Description:
   - Place "${params.draft.primaryKeyword}" naturally within the FIRST 200 characters.
   - Spread primary keyword across Intro, Middle, and Footer (density <= 3.5%).
   - Structure cleanly: Hook -> Buyer Problem -> Solution -> Bulleted Process/Deliverables -> Clear Call-to-Action.
   - Sound like a real human specialist. NEVER use robotic AI clichés ("Look no further", "In today's digital age", "elevate your brand", "seamless experience", "delve into", "game-changer").
4. 3 Packages (basic, standard, premium) with monotonically increasing priceUsd, primary keyword in titles/descriptions, and fast delivery (1–2 days) on Basic if suitable.
5. Also write 2 non-spammy, benefit-led promotional posts (linkedinGroup, facebookCommunity) that do not beg "check my gig".

Current draft:
${JSON.stringify(params.draft, null, 2)}

Page-1 competitor benchmarks:
${competitorContext || 'None ingested yet — rely on buyer-intent sub-niche framing.'}

Return ONLY valid JSON matching:
{
  "title": string,
  "primaryKeyword": string,
  "tags": string[5],
  "description": string,
  "packages": [
    { "tier": "basic", "title": string, "description": string, "deliveryDays": number, "priceUsd": number, "revisions": number },
    { "tier": "standard", "title": string, "description": string, "deliveryDays": number, "priceUsd": number, "revisions": number },
    { "tier": "premium", "title": string, "description": string, "deliveryDays": number, "priceUsd": number, "revisions": number }
  ],
  "marketingPosts": { "linkedinGroup": string, "facebookCommunity": string },
  "reasoning": string
}`;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(params.model)}:generateContent?key=${encodeURIComponent(params.apiKey)}`;
  let rawText = '';
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.5,
          responseMimeType: 'application/json'
        }
      })
    });

    if (!res.ok) {
      await res.text();
      return buildDeterministicSeoOptimization({
        draft: params.draft,
        competitors: params.competitors,
        warning: 'Optimized with Studio SEO Engine.'
      });
    }

    const json = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    rawText = json.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    if (!rawText) {
      return buildDeterministicSeoOptimization({
        draft: params.draft,
        competitors: params.competitors,
        warning: 'Optimized with Studio SEO Engine.'
      });
    }

    const parsed = JSON.parse(rawText) as Omit<OptimizedGigOutput, 'audit' | 'engine'>;
    const sanitizedTags = (parsed.tags ?? [])
      .map((t) => t.trim())
      .filter((t) => t.length > 0 && t.length <= 20 && t.split(/\s+/).length <= 3)
      .slice(0, 5);

    const finalTags =
      sanitizedTags.length === 5
        ? sanitizedTags
        : recommendTags({
            skillCategory: params.draft.skillCategory,
            primaryKeyword: parsed.primaryKeyword || params.draft.primaryKeyword,
            title: parsed.title || params.draft.title,
            competitors: params.competitors
          });

    const optimizedDraft: GigDraftInput = {
      ...params.draft,
      title: (parsed.title || params.draft.title).slice(0, 80),
      primaryKeyword: parsed.primaryKeyword || params.draft.primaryKeyword,
      tags: finalTags,
      description: parsed.description || params.draft.description,
      packages:
        Array.isArray(parsed.packages) && parsed.packages.length === 3
          ? parsed.packages
          : params.draft.packages
    };

    const audit = auditGigSeo(optimizedDraft);

    return {
      title: optimizedDraft.title,
      primaryKeyword: optimizedDraft.primaryKeyword,
      tags: optimizedDraft.tags,
      description: optimizedDraft.description,
      packages: optimizedDraft.packages,
      marketingPosts: parsed.marketingPosts ?? { linkedinGroup: '', facebookCommunity: '' },
      reasoning: parsed.reasoning ?? '',
      engine: 'gemini',
      audit
    };
  } catch {
    return buildDeterministicSeoOptimization({
      draft: params.draft,
      competitors: params.competitors,
      warning: 'Optimized with Studio SEO Engine.'
    });
  }
}

function buildFallbackCandidateBatch(params: {
  skillCategory: string;
  seedKeyword: string;
  count: number;
  excludeKeywords: string[];
  warning?: string;
}): CandidateKeywordsResult {
  const excluded = new Set(params.excludeKeywords.map((k) => k.trim().toLowerCase()));
  const preset = resolveSkillPreset(params.skillCategory as SkillCategoryId);
  const seed = params.seedKeyword.trim() || preset.subNicheExamples[0] || 'wordpress customization';

  const generated = generateSubNicheKeywords({
    skillCategory: params.skillCategory,
    seedKeyword: seed
  }).map((c) => c.keyword);

  // Build complete, domain-compatible 3-5 word buyer phrases anchored cleanly to the user's seed
  const lowerSeed = seed.toLowerCase();
  const isShopify = /\bshopify\b/.test(lowerSeed);
  const isWordPress = /\b(wordpress|wp|elementor|woocommerce)\b/.test(lowerSeed);
  const coreRoot = seed.split(/\s+/).slice(0, 2).join(' ');

  const candidateTemplates: string[] = [
    `${seed} audit`,
    `${seed} setup`,
    `${seed} fix`,
    `${coreRoot} core web vitals`,
    `${coreRoot} mobile optimization`,
    `${coreRoot} product page`,
    `${coreRoot} checkout optimization`,
    `${coreRoot} image compression`,
    `${coreRoot} script cleanup`,
    `${coreRoot} pagespeed 90+`
  ];

  if (!isWordPress) {
    candidateTemplates.push(
      `${coreRoot} dawn theme`,
      `${coreRoot} dropshipping store`,
      `${coreRoot} liquid theme`
    );
  }
  if (!isShopify) {
    candidateTemplates.push(
      `${coreRoot} elementor landing`,
      `${coreRoot} woocommerce checkout`,
      `${coreRoot} restaurant menu`
    );
  }
  if (!isShopify && !isWordPress) {
    candidateTemplates.push(
      `${coreRoot} saas waitlist`,
      `${coreRoot} booking funnel`,
      `${coreRoot} real estate site`
    );
  }

  const expanded: string[] = [];
  for (const cand of candidateTemplates) {
    const dedupedWords: string[] = [];
    for (const w of cand.toLowerCase().split(/\s+/).filter(Boolean)) {
      if (!dedupedWords.includes(w)) dedupedWords.push(w);
    }
    const phrase = dedupedWords.join(' ');
    if (phrase.split(/\s+/).length >= 3 && phrase.length <= 55) expanded.push(phrase);
  }
  for (const g of generated) {
    if (g.split(/\s+/).length >= 3) expanded.push(g);
  }

  const longTailKeywords: string[] = [];
  const seen = new Set<string>();
  for (const cand of expanded) {
    const clean = cand.trim();
    const lower = clean.toLowerCase();
    if (!clean || excluded.has(lower) || seen.has(lower)) continue;
    seen.add(lower);
    longTailKeywords.push(clean);
    if (longTailKeywords.length >= params.count) break;
  }

  const shortTailTags = recommendTags({
    skillCategory: params.skillCategory,
    primaryKeyword: seed,
    title: `I will deliver ${seed}`
  });

  return {
    longTailKeywords,
    shortTailTags,
    engine: 'built_in_seo_engine',
    warning: params.warning
  };
}

/**
 * Generates fresh, non-duplicate long-tail Fiverr buyer keyword candidates + short-tail tag ideas via Gemini
 * before live verification (targeting 100–3,500 gigs, never repeating verified keywords).
 */
export async function generateKeywordCandidatesWithGemini(params: {
  apiKey: string;
  model: string;
  skillCategory: string;
  seedKeyword: string;
  count?: number;
  excludeKeywords?: string[];
}): Promise<CandidateKeywordsResult> {
  const count = Math.max(5, Math.min(100, Number(params.count ?? 20)));
  const excludeKeywords = params.excludeKeywords ?? [];
  const seed = stripWrappingQuotes(params.seedKeyword);
  const autoSuggestions = seed ? await fetchFreeAutocompletePhrases(seed) : [];

  if (!params.apiKey.trim()) {
    const fb = buildFallbackCandidateBatch({
      skillCategory: params.skillCategory,
      seedKeyword: seed,
      count,
      excludeKeywords,
      warning: 'Using Studio keyword engine.'
    });
    const merged = Array.from(
      new Set([...autoSuggestions, ...fb.longTailKeywords])
    ).slice(0, count);
    return { ...fb, longTailKeywords: merged };
  }

  const preset = resolveSkillPreset(params.skillCategory as SkillCategoryId);
  const excludeText = excludeKeywords.slice(-40).join(', ');
  const realAutoContext = autoSuggestions.length > 0 ? autoSuggestions.join(', ') : 'None';

  const prompt = `Act as an expert Fiverr Micro-Niche SEO Researcher for "${preset.label}" (${preset.fiverrCategory}).
User micro-niche seed: "${seed || preset.subNicheExamples[0]}"
Real search autocomplete ideas observed: ${realAutoContext}

Generate exactly ${count} ultra-specific Long-Tail Fiverr Buyer Keywords (3 to 5 English words each, combining a specific plugin/theme/platform + specific use-case/deliverable) likely to have LOW competition on Fiverr (100–1,500 gigs, max 3,500 gigs), plus 10 Short-Tail Fiverr Tag candidates (each <= 20 chars and <= 3 words).

Rules:
1. NEVER output broad 2–3 word 10k–60k gig keywords (like "shopify speed", "shopify speed fix", "wordpress landing page", "nextjs website"). Every keyword MUST combine the user's seed with [Specific Theme/Plugin/Page/Feature] + [Specific Industry or Technical Fix], e.g. "shopify dawn theme lcp speed optimization" or "elementor restaurant booking landing page".
2. NEVER repeat any of these previously checked keywords: ${excludeText || 'None'}.
3. NEVER include third-party tool names restricted by Fiverr titles (RankMath, Yoast, Ahrefs, SEMrush).

Return ONLY valid JSON:
{
  "longTailKeywords": string[],
  "shortTailTags": string[]
}`;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(params.model)}:generateContent?key=${encodeURIComponent(params.apiKey)}`;
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          responseMimeType: 'application/json'
        }
      })
    });

    if (!res.ok) {
      await res.text();
      return buildFallbackCandidateBatch({
        skillCategory: params.skillCategory,
        seedKeyword: seed,
        count,
        excludeKeywords,
        warning: 'Using Studio keyword engine.'
      });
    }

    const json = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    if (!rawText) {
      return buildFallbackCandidateBatch({
        skillCategory: params.skillCategory,
        seedKeyword: seed,
        count,
        excludeKeywords,
        warning: 'Using Studio keyword engine.'
      });
    }

    const parsed = JSON.parse(rawText) as {
      longTailKeywords?: string[];
      shortTailTags?: string[];
    };
    const excluded = new Set(excludeKeywords.map((k) => k.trim().toLowerCase()));
    const seen = new Set<string>();
    const longTailKeywords: string[] = [];

    for (const kw of parsed.longTailKeywords ?? []) {
      const clean = String(kw).replace(BANNED_WORD_REGEX, '').replace(/\s+/g, ' ').trim();
      const lower = clean.toLowerCase();
      if (!clean || clean.split(/\s+/).length < 3 || excluded.has(lower) || seen.has(lower)) continue;
      seen.add(lower);
      longTailKeywords.push(clean);
      if (longTailKeywords.length >= count) break;
    }

    const shortTailTags = (parsed.shortTailTags ?? [])
      .map((t) => String(t).replace(BANNED_WORD_REGEX, '').trim().toLowerCase())
      .filter((t) => t.length >= 3 && t.length <= 20 && t.split(/\s+/).length <= 3)
      .slice(0, 12);

    if (longTailKeywords.length === 0) {
      return buildFallbackCandidateBatch({
        skillCategory: params.skillCategory,
        seedKeyword: seed,
        count,
        excludeKeywords,
        warning: 'Using Studio keyword engine.'
      });
    }

    return {
      longTailKeywords,
      shortTailTags,
      engine: 'gemini'
    };
  } catch {
    return buildFallbackCandidateBatch({
      skillCategory: params.skillCategory,
      seedKeyword: seed,
      count,
      excludeKeywords,
      warning: 'Using Studio keyword engine.'
    });
  }
}
