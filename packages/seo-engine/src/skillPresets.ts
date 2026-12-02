import type { SkillCategoryId, SkillPreset } from './types.js';

/**
 * Shared power words (Video 2) plus per-skill presets so Fiverr Pro Studio
 * works dynamically for ANY Fiverr skill or custom category.
 */
export const COMMON_POWER_WORDS: readonly string[] = [
  'professional',
  'expert',
  'fast',
  'custom',
  'modern',
  'responsive',
  'high quality',
  'high-converting',
  'accurate',
  'dedicated',
  'proven',
  'premium',
  'clean',
  'scalable',
  '24 hours',
  '24h'
];

/**
 * Third-party brand/plugin names Fiverr policy may flag when promoted in titles/keywords (Video 2).
 */
export const RESTRICTED_TOOL_PATTERNS: readonly RegExp[] = [
  /\brank\s*math\b/i,
  /\byoast\b/i,
  /\bahrefs\b/i,
  /\bsemrush\b/i,
  /\bmoz\s*pro\b/i,
  /\bcanva\s*pro\b/i,
  /\bchatgpt\b/i,
  /\bmidjourney\b/i
];

/**
 * Generic single-word nouns that waste Fiverr's 5 Search Tag slots (Video 12).
 */
export const UNIVERSAL_GENERIC_TAGS: ReadonlySet<string> = new Set([
  'service',
  'services',
  'freelancer',
  'expert',
  'work',
  'job',
  'help',
  'design',
  'website',
  'shopping',
  'fashion',
  'gift',
  'marketing',
  'business',
  'online'
]);

/**
 * Robotic AI boilerplate phrases warned against in Video 6 (humanizer guardrail).
 */
export const AI_CLICHE_PATTERNS: readonly string[] = [
  'look no further',
  'in today’s digital age',
  "in today's digital age",
  'elevate your brand',
  'elevate your business',
  'take your business to the next level',
  'seamless experience',
  'delve into',
  'game-changer',
  'unleash the power',
  'cutting-edge solutions',
  'rest assured'
];

export const SKILL_PRESETS: Record<string, SkillPreset> = {
  'web-development': {
    id: 'web-development',
    label: 'Web Development & Programming',
    fiverrCategory: 'Programming & Tech',
    examplePlatformsOrTools: ['Next.js', 'React', 'WordPress', 'Shopify', 'Webflow', 'Laravel', 'Node.js'],
    powerWords: ['responsive', 'fast', 'scalable', 'bug-free', 'seo-friendly', 'full stack'],
    genericBannedTags: ['coding', 'programming', 'web', 'developer', 'html'],
    subNicheExamples: [
      'Next.js SaaS MVP landing page',
      'WordPress Core Web Vitals speed fix',
      'Shopify Liquid custom product section'
    ]
  },
  'seo-marketing': {
    id: 'seo-marketing',
    label: 'SEO & Digital Marketing',
    fiverrCategory: 'Digital Marketing',
    examplePlatformsOrTools: ['Google Business Profile', 'Shopify SEO', 'WordPress SEO', 'GA4', 'Meta Ads'],
    powerWords: ['organic', 'first page', 'white hat', 'local', 'audit', 'high da'],
    genericBannedTags: ['seo', 'marketing', 'google', 'traffic', 'promotion'],
    subNicheExamples: [
      'Monthly local SEO for Google Business Profile',
      'Fix Google Search Console indexing errors',
      'High DA niche guest post backlink'
    ]
  },
  'graphic-design': {
    id: 'graphic-design',
    label: 'Graphic Design & UI/UX',
    fiverrCategory: 'Graphics & Design',
    examplePlatformsOrTools: ['Figma', 'SaaS UI', 'Shopify Storefront', 'YouTube Thumbnail', 'Brand Kit'],
    powerWords: ['minimalist', 'modern', 'eye-catching', 'high ctr', 'custom', 'vector'],
    genericBannedTags: ['logo', 'graphics', 'art', 'photo', 'poster'],
    subNicheExamples: [
      'Minimalist SaaS logo and brand identity',
      'High CTR YouTube thumbnail for tech channels',
      'Figma mobile app UI design prototype'
    ]
  },
  'video-editing': {
    id: 'video-editing',
    label: 'Video Editing & Motion',
    fiverrCategory: 'Video & Animation',
    examplePlatformsOrTools: ['YouTube Shorts', 'Reels', 'TikTok', 'Podcast', 'Premiere Pro', 'After Effects'],
    powerWords: ['retention', 'engaging', 'captions', 'cinematic', 'fast delivery', 'viral'],
    genericBannedTags: ['video', 'editor', 'editing', 'clip', 'movie'],
    subNicheExamples: [
      'High retention YouTube talking head video editing',
      'Hormozi style captions for Reels and Shorts',
      'Podcast video editing with multi-cam sync'
    ]
  },
  'writing-translation': {
    id: 'writing-translation',
    label: 'Content Writing & Copywriting',
    fiverrCategory: 'Writing & Translation',
    examplePlatformsOrTools: ['SaaS Landing Copy', 'B2B Blog', 'Email Sequence', 'Product Description'],
    powerWords: ['persuasive', 'human-written', 'conversion', 'researched', 'engaging'],
    genericBannedTags: ['writing', 'writer', 'article', 'text', 'words'],
    subNicheExamples: [
      'Conversion SaaS landing page copywriting',
      'SEO blog post for B2B fintech',
      'Shopify product description optimization'
    ]
  },
  'data-leadgen': {
    id: 'data-leadgen',
    label: 'Data Entry & B2B Lead Generation',
    fiverrCategory: 'Data',
    examplePlatformsOrTools: ['PDF to Excel', 'LinkedIn B2B Leads', 'CRM Cleanup', 'Real Estate Skip Tracing'],
    powerWords: ['accurate', 'verified', '100% valid', 'clean', 'fast', 'targeted'],
    genericBannedTags: ['data', 'excel', 'leads', 'typing', 'copy'],
    subNicheExamples: [
      'Convert PDF to Excel with accurate data entry',
      'Verified B2B LinkedIn lead generation list',
      'Real estate investor lead list building'
    ]
  },
  'ai-automation': {
    id: 'ai-automation',
    label: 'AI Workflows & Automation',
    fiverrCategory: 'AI Services',
    examplePlatformsOrTools: ['n8n', 'Make.com', 'Zapier', 'AI Chatbot', 'RAG Pipeline'],
    powerWords: ['automated', 'custom', 'reliable', 'workflow', 'api integration'],
    genericBannedTags: ['ai', 'bot', 'automation', 'script', 'code'],
    subNicheExamples: [
      'Custom n8n AI workflow automation',
      'WhatsApp customer support chatbot setup',
      'CRM lead sync automation with Make'
    ]
  }
};

/**
 * Resolves a built-in preset or constructs a clean custom SkillPreset for any arbitrary Fiverr skill.
 */
export function resolveSkillPreset(skillCategory: SkillCategoryId): SkillPreset {
  const key = skillCategory.trim().toLowerCase();
  if (SKILL_PRESETS[key]) {
    return SKILL_PRESETS[key];
  }

  return {
    id: skillCategory,
    label: skillCategory || 'Custom Skill',
    fiverrCategory: skillCategory || 'Custom',
    examplePlatformsOrTools: [],
    powerWords: [...COMMON_POWER_WORDS],
    genericBannedTags: [],
    subNicheExamples: [
      `Specific ${skillCategory} service for niche platform`,
      `Fix specific ${skillCategory} issue within 24 hours`
    ]
  };
}

/**
 * Detects restricted third-party tool names in titles or keywords.
 */
export function detectRestrictedTools(text: string): string[] {
  const matches: string[] = [];
  for (const pattern of RESTRICTED_TOOL_PATTERNS) {
    const found = text.match(pattern);
    if (found) {
      matches.push(found[0]);
    }
  }
  return Array.from(new Set(matches));
}

/**
 * Detects generic AI cliché phrases inside descriptions.
 */
export function detectAiCliches(text: string): string[] {
  const lower = text.toLowerCase();
  return AI_CLICHE_PATTERNS.filter((phrase) => lower.includes(phrase));
}
