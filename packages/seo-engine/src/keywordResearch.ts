import { recommendTags } from './tagRecommender.js';
import { resolveSkillPreset } from './skillPresets.js';
import type { GigDraftInput, SkillCategoryId, SubNicheAngle } from './types.js';

export interface SubNicheKeywordCandidate {
  keyword: string;
  angle: SubNicheAngle;
  angleLabel: string;
  fiverrSearchUrl: string;
  targetRule: string;
}

function cleanPhrase(raw: string): string {
  return raw.toLowerCase().replace(/\s+/g, ' ').trim();
}

/**
 * Generates 12+ deterministic long-tail sub-niche keyword candidates grounded strictly
 * in Videos 4, 5, 10, 11 & 12 (3 Sub-Niche Positioning Angles + 24h Urgency Personalization).
 * Never fabricates search volume or competition numbers — provides direct Fiverr search links
 * so sellers verify live Total Gigs (500–3,500), 0–2 review Page-1 winners, and Orders in Queue.
 */
export function generateSubNicheKeywords(params: {
  skillCategory: SkillCategoryId;
  seedKeyword?: string;
}): SubNicheKeywordCandidate[] {
  const preset = resolveSkillPreset(params.skillCategory);
  const rawSeed = cleanPhrase(params.seedKeyword || '');
  const baseSeed = rawSeed || cleanPhrase(preset.subNicheExamples[0] || preset.label);
  const tools = preset.examplePlatformsOrTools.length > 0
    ? preset.examplePlatformsOrTools
    : [preset.label.split('&')[0]?.trim() || 'custom'];

  const candidates: Array<{ keyword: string; angle: SubNicheAngle; angleLabel: string }> = [];
  const seen = new Set<string>();

  const push = (rawKw: string, angle: SubNicheAngle, angleLabel: string) => {
    const kw = cleanPhrase(rawKw);
    if (!kw || seen.has(kw)) return;
    seen.add(kw);
    candidates.push({ keyword: kw, angle, angleLabel });
  };

  // Prioritize variations directly derived from the user's entered seed first
  if (rawSeed) {
    const niches = ['for ecommerce store', 'for saas startup', 'for small business', 'for booking site'];
    for (const niche of niches) {
      push(`${rawSeed} ${niche}`.split(' ').slice(0, 6).join(' '), 'custom_specialty', 'Micro-Niche Focus');
    }
    push(`fix ${rawSeed} mobile errors`, 'micro_fix', 'Micro-Problem Fix');
    push(`${rawSeed} core web vitals audit`, 'micro_fix', 'Technical Audit');
    push(`${rawSeed} conversion redesign setup`, 'bundled_deliverable', 'Bundled Deliverable');
    push(`${rawSeed} 24h express delivery`, 'custom_specialty', '24h Urgency Filter');
  }

  // Service + Specific Platform/Tool
  for (const tool of tools.slice(0, 4)) {
    const cleanTool = cleanPhrase(tool);
    if (!baseSeed.includes(cleanTool)) {
      push(`${cleanTool} ${baseSeed}`.split(' ').slice(0, 6).join(' '), 'service_plus_platform', 'Service + Platform');
    } else {
      push(`${baseSeed} with ${cleanTool}`.split(' ').slice(0, 6).join(' '), 'service_plus_platform', 'Service + Platform');
    }
  }

  // Fallback curated examples only if user did not enter a custom seed
  if (!rawSeed) {
    for (const ex of preset.subNicheExamples) {
      push(ex, 'service_plus_platform', 'Curated Sub-Niche');
    }
  }

  // Micro-Problem & Bundled options
  for (const tool of tools.slice(0, 3)) {
    const cleanTool = cleanPhrase(tool);
    push(`fix ${cleanTool} layout bugs`, 'micro_fix', 'Micro-Problem Fix');
    push(`${cleanTool} performance audit fix`, 'micro_fix', 'Micro-Problem Fix');
  }

  return candidates.slice(0, 14).map((c) => ({
    ...c,
    fiverrSearchUrl: `https://www.fiverr.com/search/gigs?query=${encodeURIComponent(c.keyword)}`,
    targetRule: 'Target: 100–3,500 Fiverr gigs (best <= 1,000) + Page-1 new sellers'
  }));
}

/**
 * Clean blank draft for starting a fresh gig without hardcoded sample keywords.
 */
export function buildEmptyDraftForSkill(skillCategory: SkillCategoryId): GigDraftInput {
  const preset = resolveSkillPreset(skillCategory);
  return {
    skillCategory: preset.id,
    subSkillName: '',
    subNicheAngle: 'service_plus_platform',
    title: '',
    primaryKeyword: '',
    tags: [],
    description: '',
    packages: [
      {
        tier: 'basic',
        title: '',
        description: '',
        deliveryDays: 2,
        priceUsd: 25,
        revisions: 2
      },
      {
        tier: 'standard',
        title: '',
        description: '',
        deliveryDays: 4,
        priceUsd: 75,
        revisions: 3
      },
      {
        tier: 'premium',
        title: '',
        description: '',
        deliveryDays: 7,
        priceUsd: 160,
        revisions: 5
      }
    ],
    hasGigVideo: false,
    hasPortfolioPdf: false
  };
}

/**
 * Generates a 100/100 Grade-A publish-ready Fiverr starter draft tailored to ANY selected skill & keyword.
 */
export function buildStarterDraftForSkill(
  skillCategory: SkillCategoryId,
  overrideKeyword?: string
): GigDraftInput {
  const preset = resolveSkillPreset(skillCategory);
  const kw = cleanPhrase(overrideKeyword || preset.subNicheExamples[0] || `${preset.label} specialist`);
  const powerWord = (preset.powerWords[0] ?? 'custom').toLowerCase();
  const toolSample = preset.examplePlatformsOrTools.slice(0, 3).join(', ') || preset.label;
  const subSkillLabel = kw.replace(/\b\w/g, (ch) => ch.toUpperCase());

  let title = `I will deliver ${powerWord} ${kw} for fast results`;
  if (title.length > 80) {
    title = `I will do ${powerWord} ${kw}`.slice(0, 80).trim();
  }

  const tags = recommendTags({
    skillCategory: preset.id,
    primaryKeyword: kw,
    title
  });

  // Publish-ready, skimmable Fiverr description (~400 words so 3-zone keyword placement stays <= 3.2% density).
  const description = [
    `Looking for reliable ${kw} that actually solves your problem cleanly and gets your project live without delays?`,
    '',
    `Most businesses lose leads, conversions, and time because of rushed setups, bloated templates, broken mobile layouts, or unclear handoffs. I focus on clean, measurable execution built specifically around your goals.`,
    '',
    `What You Get With This Gig:`,
    `- Tailored setup and implementation for ${toolSample} matching your exact requirements`,
    `- Clean, fast, responsive output tested thoroughly on both desktop and mobile viewports`,
    `- Clear before-and-after verification so you can confirm speed, accuracy, and stability immediately`,
    `- Organized deliverables and plain-English handoff notes so your team can edit anything easily`,
    `- On-time milestone updates and quick communication throughout the order`,
    '',
    `How My Process Works:`,
    `- Step 1 (Audit & Scope): You share access and goals, and I inspect your setup to catch hidden issues first`,
    `- Step 2 (Focused Execution): I complete your ${kw} deliverables cleanly without breaking existing pages or data`,
    `- Step 3 (QA & Verification): Every flow, form, speed metric, and responsive view is tested prior to delivery`,
    `- Step 4 (Walkthrough & Support): You receive final assets plus practical tips to keep performance strong`,
    '',
    `Who This Service Fits Best:`,
    `- Store owners, SaaS founders, coaches, local businesses, and agencies needing dependable turnaround`,
    `- Clients who want honest technical feedback instead of confusing jargon or padded extra charges`,
    `- Teams upgrading an underperforming setup into a faster, cleaner conversion-ready experience`,
    '',
    `Package Overview:`,
    `- Basic: Focused starter fix or single-scope setup with fast 2-day turnaround`,
    `- Standard: Complete multi-step implementation, testing, and layout or performance polish`,
    `- Premium: Full end-to-end build, priority queue handling, extra revisions, and post-delivery support`,
    '',
    `Why Choose Me:`,
    `- Production-tested workflow focused on real buyer experience, conversion clarity, and clean maintainability`,
    `- Transparent milestones and direct communication from initial kickoff through final sign-off`,
    `- Careful cross-device and edge-case testing so nothing breaks after handoff or future updates`,
    '',
    `What I Need Before Starting:`,
    `- Brief summary of your primary goal, target audience, and key references or examples you like`,
    `- Relevant account access, platform credentials, brand assets, or error screenshots needed to begin cleanly`,
    `- Any strict deadlines or priority sections that should be tested and delivered first`,
    '',
    `Quality & Delivery Standard:`,
    `- Every milestone is inspected against modern Fiverr buyer expectations before pressing deliver`,
    `- Included revisions ensure layout spacing, copy tone, configuration details, and usability feel right`,
    `- You get practical post-delivery recommendations so you can keep results performing reliably long-term`,
    '',
    `Have a quick question or custom requirement before placing an order? Message me now with your project details and let's map out the cleanest plan for your ${kw} today.`
  ].join('\n');

  return {
    skillCategory: preset.id,
    subSkillName: subSkillLabel,
    subNicheAngle: 'service_plus_platform',
    title,
    primaryKeyword: kw,
    tags,
    description,
    packages: [
      {
        tier: 'basic',
        title: `Starter ${kw}`.slice(0, 60),
        description: `Focused starter deliverable for ${kw} with clean turnaround`,
        deliveryDays: 2,
        priceUsd: 45,
        revisions: 2
      },
      {
        tier: 'standard',
        title: `Growth ${kw}`.slice(0, 60),
        description: `Complete multi-part ${kw} build with performance polish`,
        deliveryDays: 4,
        priceUsd: 110,
        revisions: 3
      },
      {
        tier: 'premium',
        title: `Pro Complete ${kw}`.slice(0, 60),
        description: `Full end-to-end ${kw} package with priority support & handoff notes`,
        deliveryDays: 7,
        priceUsd: 240,
        revisions: 5
      }
    ],
    hasGigVideo: true,
    hasPortfolioPdf: true
  };
}
