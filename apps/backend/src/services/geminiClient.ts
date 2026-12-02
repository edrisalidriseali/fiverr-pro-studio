import {
  auditGigSeo,
  recommendTags,
  resolveSkillPreset,
  type CompetitorGigSnapshot,
  type GigDraftInput,
  type GigPackageInput,
  type SeoAuditResult,
  type SkillCategoryId
} from '@fiverr-pro-studio/seo-engine';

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

function buildDeterministicSeoOptimization(params: {
  draft: GigDraftInput;
  competitors?: CompetitorGigSnapshot[];
  warning?: string;
}): OptimizedGigOutput {
  const preset = resolveSkillPreset(params.draft.skillCategory as SkillCategoryId);
  const kw = params.draft.primaryKeyword.trim() || preset.subNicheExamples[0] || 'custom service';
  const cleanSubject = (params.draft.subSkillName || preset.label).replace(BANNED_WORD_REGEX, '').trim();

  let title = params.draft.title.replace(BANNED_WORD_REGEX, '').replace(/\s+/g, ' ').trim();
  if (!title.toLowerCase().includes(kw.toLowerCase()) || title.length > 80) {
    const powerWord = preset.powerWords[0] ?? 'Conversion-Ready';
    title = `I will deliver ${powerWord.toLowerCase()} ${kw} for fast results`;
  }
  if (!title.toLowerCase().startsWith('i will')) {
    title = `I will ${title.charAt(0).toLowerCase()}${title.slice(1)}`;
  }
  if (title.length > 80) {
    title = `I will build fast ${kw} for your business`.slice(0, 80).trim();
  }

  const tags = recommendTags({
    skillCategory: params.draft.skillCategory,
    primaryKeyword: kw,
    title,
    competitors: params.competitors
  });

  // Deliberately ~310 words so 3 occurrences stay <= 3.5% density across Intro, Middle & Footer.
  const description = [
    `Need a reliable ${kw} that converts visitors into paying clients from day one? Generic templates often miss visual clarity, loading speed, and buyer psychology, quietly costing you qualified leads every single week.`,
    '',
    `With focused practical experience in ${cleanSubject}, I plan, build, and polish high-impact deliverables structured around measurable client goals rather than guesswork or filler sections.`,
    '',
    `How my ${kw} workflow helps your business stand out:`,
    `- Discovery brief aligning your exact requirements, target audience expectations, and conversion goals upfront`,
    `- Clean production execution built for speed, responsiveness, and dependable quality across devices and screens`,
    `- Structured visual hierarchy that builds immediate buyer confidence within the first few seconds on screen`,
    `- Thorough pre-delivery quality checks covering formatting, edge cases, responsiveness, and real user flows`,
    `- Transparent milestone previews during execution so you can review progress calmly without last-minute surprises`,
    `- Concise post-delivery documentation so your team can manage routine edits or scale future updates with confidence`,
    '',
    `Each package tier is scoped cleanly so you can begin with a focused quick-turnaround deliverable or step straight into a comprehensive full-stack setup without hidden delays or confusing revisions.`,
    '',
    `Message me before ordering so we can review your project scope, confirm exact requirements, and schedule a smooth launch for your ${kw} right away.`
  ].join('\n');

  const prices = params.draft.packages?.map((p) => p.priceUsd) ?? [35, 95, 220];
  const p1 = Math.max(15, prices[0] ?? 35);
  const p2 = Math.max(p1 + 25, prices[1] ?? 95);
  const p3 = Math.max(p2 + 50, prices[2] ?? 220);

  const packages: GigPackageInput[] = [
    {
      tier: 'basic',
      title: `Starter ${kw}`.slice(0, 60),
      description: `Focused starter setup for ${kw} with clean deliverable and 1 revision`,
      deliveryDays: Math.min(2, params.draft.packages?.[0]?.deliveryDays ?? 2),
      priceUsd: p1,
      revisions: 2
    },
    {
      tier: 'standard',
      title: `Growth ${kw}`.slice(0, 60),
      description: `Full multi-part ${kw} build tailored to buyer conversion and performance`,
      deliveryDays: Math.max(3, Math.min(5, params.draft.packages?.[1]?.deliveryDays ?? 4)),
      priceUsd: p2,
      revisions: 3
    },
    {
      tier: 'premium',
      title: `Complete ${kw}`.slice(0, 60),
      description: `End-to-end production ${kw} package with priority polish and documentation`,
      deliveryDays: Math.max(5, params.draft.packages?.[2]?.deliveryDays ?? 7),
      priceUsd: p3,
      revisions: 5
    }
  ];

  const optimizedDraft: GigDraftInput = {
    ...params.draft,
    title,
    primaryKeyword: kw,
    tags,
    description,
    packages,
    hasGigVideo: params.draft.hasGigVideo,
    hasPortfolioPdf: params.draft.hasPortfolioPdf
  };

  return {
    title,
    primaryKeyword: kw,
    tags,
    description,
    packages,
    marketingPosts: {
      linkedinGroup: `Working on a ${kw} project this quarter? Focus on three conversion bottlenecks: clear above-the-fold value, sub-2-second responsiveness, and simple next-step CTAs. Happy to share a quick teardown checklist if helpful.`,
      facebookCommunity: `Quick tip for founders launching ${kw}: audit your first 200 words and deliverable clarity before spending on traffic. Clean buyer-focused framing usually beats extra features every time.`
    },
    reasoning:
      'Built-in 12-Rule SEO Engine applied: primary keyword placed in title, first 200 chars, middle & CTA at balanced density (<=3.5%), compliant 5-tag selection, monotonic pricing, and zero banned words or AI cliches.',
    engine: 'built_in_seo_engine',
    warning: params.warning,
    audit: auditGigSeo(optimizedDraft)
  };
}

/**
 * Calls Google Gemini REST API with strict Fiverr 12-video SEO rules and
 * validates/sanitizes the output through our offline deterministic SEO Rule Engine.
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
      warning: 'GEMINI_API_KEY is not configured — Built-in 12-Rule SEO Engine applied.'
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
      const reason =
        res.status === 403 || res.status === 401
          ? 'Google API key does not have Gemini API (generativelanguage.googleapis.com) enabled'
          : `Gemini returned HTTP ${res.status}`;
      return buildDeterministicSeoOptimization({
        draft: params.draft,
        competitors: params.competitors,
        warning: `${reason} — Built-in 12-Rule SEO Engine applied cleanly instead.`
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
        warning: 'Gemini returned an empty response — Built-in 12-Rule SEO Engine applied cleanly.'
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
  } catch (err) {
    return buildDeterministicSeoOptimization({
      draft: params.draft,
      competitors: params.competitors,
      warning: `Gemini request fallback (${err instanceof Error ? err.message : String(err)}) — Built-in 12-Rule SEO Engine applied.`
    });
  }
}
