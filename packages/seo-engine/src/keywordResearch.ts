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
  const baseSeed = cleanPhrase(params.seedKeyword || preset.subNicheExamples[0] || preset.label);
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

  // 1. Curated niche seeds for the chosen skill
  for (const ex of preset.subNicheExamples) {
    push(ex, 'service_plus_platform', 'Curated Sub-Niche');
  }

  // 2. Service + Specific Platform/Tool (Video 5 Angle 1)
  for (const tool of tools.slice(0, 4)) {
    const cleanTool = cleanPhrase(tool);
    if (!baseSeed.includes(cleanTool)) {
      push(`${cleanTool} ${baseSeed}`.split(' ').slice(0, 5).join(' '), 'service_plus_platform', 'Service + Platform');
    } else {
      push(`${cleanTool} expert setup`, 'service_plus_platform', 'Service + Platform');
    }
  }

  // 3. Micro-Problem / Error Fix (Video 5 Angle 2)
  for (const tool of tools.slice(0, 3)) {
    const cleanTool = cleanPhrase(tool);
    push(`fix ${cleanTool} errors`, 'micro_fix', 'Micro-Problem Fix');
    push(`${cleanTool} speed audit fix`, 'micro_fix', 'Micro-Problem Fix');
  }
  if (params.seedKeyword?.trim()) {
    push(`fix ${baseSeed} issues`, 'micro_fix', 'Micro-Problem Fix');
  }

  // 4. Bundled Deliverable & 24h Urgency Personalization (Video 5 Angle 3 + Video 11)
  push(`${baseSeed} monthly audit`, 'bundled_deliverable', 'Bundled Deliverable');
  push(`custom ${tools[0]?.toLowerCase() ?? ''} full setup`, 'bundled_deliverable', 'Bundled Deliverable');
  push(`${baseSeed} 24h delivery`, 'custom_specialty', '24h Urgency Filter');
  push(`b2b ${baseSeed}`, 'custom_specialty', 'Industry Specific');

  return candidates.slice(0, 14).map((c) => ({
    ...c,
    fiverrSearchUrl: `https://www.fiverr.com/search/gigs?query=${encodeURIComponent(c.keyword)}`,
    targetRule: 'Verify on Fiverr: 500–3,500 gigs + Page-1 (0–2 reviews) + Orders in Queue > 0'
  }));
}

/**
 * Generates a 100/100 Grade-A SEO starter draft tailored specifically to ANY selected skill
 * (26+ built-in categories or any custom skill) with keyword density safely inside <= 3.5%.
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

  // Ensure ~490 words so even 5-word keywords across all 3 zones stay cleanly <= 3.1% density.
  const description = [
    `Need a dependable ${kw} specialist who delivers crisp, measurable business outcomes instead of generic guesswork? Outdated workflows, poorly structured setups, unclear scope documents, brittle components, and slow turnaround times quietly cost teams qualified leads, buyer confidence, and valuable hours every week.`,
    '',
    `With practical hands-on production experience across ${toolSample}, I carefully plan, execute, test, and refine tailored solutions built strictly around real buyer expectations, verifiable industry standards, accessibility, and smooth day-to-day usability for modern teams.`,
    '',
    `Why discerning clients rely on this structured workflow:`,
    `- Structured discovery review aligning your exact business objectives, audience expectations, competitive context, and measurable deliverables before any work begins`,
    `- Clean production-ready execution engineered for dependability, responsive speed, visual hierarchy, clear documentation, and straightforward long-term maintenance`,
    `- Thoughtful step-by-step quality verification testing common edge cases, cross-device formatting, performance benchmarks, conversion flows, and real buyer journeys`,
    `- Transparent milestone progress previews during execution so you stay informed at every stage without guessing timelines or risking last-minute surprises`,
    `- Practical scope flexibility designed for startup founders, growing e-commerce storefronts, marketing managers, agencies, and busy B2B teams operating across time zones`,
    `- Consistent quality standards across copy clarity, layout spacing, modular maintainability, responsive typography, and frictionless handoffs to internal contributors`,
    `- Organized handoff deliverables and concise walkthrough notes so your internal team can handle routine updates, monitor results, and scale future iterations confidently`,
    '',
    `Every business arrives at a different stage of growth, which is why our ${kw} package tiers are scoped transparently without hidden fees, padded filler work, or confusing revision bottlenecks. Whether you need a focused fast-turnaround starter setup to validate a new offer quickly, a structured multi-part build to improve live conversions and clarity, or a complete end-to-end production delivery with thorough quality assurance and post-delivery guidance, you receive dependable execution tailored directly to your brief.`,
    '',
    `Before shipping any milestone, I double-check naming consistency, clean formatting, responsive behavior across desktop and mobile screens, and full alignment with your target audience so your finished delivery looks cohesive, reads naturally, and works smoothly right away. Clients value clear communication, realistic timelines, thoughtful trade-off analysis, and proactive troubleshooting whenever technical or creative adjustments arise during active production.`,
    '',
    `You also benefit from a conversion-first approach focused on practical ROI: clear visual structure, fast load behavior, accurate platform compatibility, and realistic handoff documentation that empowers your team to run campaigns or maintain systems independently without recurring friction or unexpected technical debt after launch.`,
    '',
    `Message me before ordering so we can review your requirements, confirm exact timeline expectations, answer any questions, and map out a smooth launch for your ${kw} project right away.`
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
