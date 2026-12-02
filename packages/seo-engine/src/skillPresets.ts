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
      'nextjs saas landing page',
      'wordpress web vitals fix',
      'shopify custom product section'
    ]
  },
  'seo-marketing': {
    id: 'seo-marketing',
    label: 'SEO & Search Optimization',
    fiverrCategory: 'Digital Marketing',
    examplePlatformsOrTools: ['Google Business Profile', 'Shopify SEO', 'WordPress SEO', 'GA4', 'Search Console'],
    powerWords: ['organic', 'first page', 'white hat', 'local', 'audit', 'high da'],
    genericBannedTags: ['seo', 'marketing', 'google', 'traffic', 'promotion'],
    subNicheExamples: [
      'local business profile seo',
      'fix search console errors',
      'high da niche backlinks'
    ]
  },
  'graphic-design': {
    id: 'graphic-design',
    label: 'Graphic Design & Brand Identity',
    fiverrCategory: 'Graphics & Design',
    examplePlatformsOrTools: ['Figma', 'SaaS Logo', 'Shopify Storefront', 'YouTube Thumbnail', 'Brand Kit'],
    powerWords: ['minimalist', 'modern', 'eye-catching', 'high ctr', 'custom', 'vector'],
    genericBannedTags: ['logo', 'graphics', 'art', 'photo', 'poster'],
    subNicheExamples: [
      'minimalist saas logo design',
      'high ctr youtube thumbnail',
      'startup brand identity kit'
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
      'youtube talking head editing',
      'hormozi reels shorts captions',
      'podcast multicam video sync'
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
      'saas landing page copy',
      'b2b fintech seo article',
      'shopify product description'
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
      'pdf to excel conversion',
      'b2b linkedin lead list',
      'real estate skip tracing'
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
      'n8n ai workflow automation',
      'whatsapp customer support chatbot',
      'crm lead sync automation'
    ]
  },
  'ui-ux-design': {
    id: 'ui-ux-design',
    label: 'UI/UX Design & Figma Prototyping',
    fiverrCategory: 'Graphics & Design',
    examplePlatformsOrTools: ['Figma', 'SaaS Dashboard', 'Mobile App UI', 'Design System', 'Wireframe'],
    powerWords: ['intuitive', 'user-centered', 'interactive', 'modern', 'clean', 'responsive'],
    genericBannedTags: ['ui', 'ux', 'design', 'app', 'website'],
    subNicheExamples: [
      'figma saas dashboard ui',
      'mobile app ui ux design',
      'figma website wireframe prototype'
    ]
  },
  'digital-marketing': {
    id: 'digital-marketing',
    label: 'Digital Marketing & Paid Ads',
    fiverrCategory: 'Digital Marketing',
    examplePlatformsOrTools: ['Meta Ads', 'Google Ads', 'TikTok Ads', 'Pixel Tracking', 'Conversion API'],
    powerWords: ['high-roas', 'targeted', 'conversion', 'audit', 'scalable', 'proven'],
    genericBannedTags: ['marketing', 'ads', 'promotion', 'traffic', 'business'],
    subNicheExamples: [
      'meta ads conversion campaign',
      'google search ads setup',
      'facebook pixel conversion api'
    ]
  },
  'seo-technical': {
    id: 'seo-technical',
    label: 'Technical SEO & Search Ranking',
    fiverrCategory: 'Digital Marketing',
    examplePlatformsOrTools: ['Google Search Console', 'Core Web Vitals', 'Schema Markup', 'Local SEO'],
    powerWords: ['white hat', 'technical', 'indexed', 'fast', 'organic', 'schema'],
    genericBannedTags: ['seo', 'google', 'ranking', 'backlinks', 'traffic'],
    subNicheExamples: [
      'fix search console indexing',
      'shopify technical seo audit',
      'local business schema markup'
    ]
  },
  'wordpress-shopify': {
    id: 'wordpress-shopify',
    label: 'WordPress, Shopify & Ecommerce',
    fiverrCategory: 'Programming & Tech',
    examplePlatformsOrTools: ['Shopify Liquid', 'WooCommerce', 'Elementor', 'Speed Optimization'],
    powerWords: ['high-converting', 'fast', 'responsive', 'storefront', 'bug-free', 'custom'],
    genericBannedTags: ['shopify', 'wordpress', 'store', 'shop', 'ecommerce'],
    subNicheExamples: [
      'shopify speed optimization fix',
      'custom woocommerce checkout flow',
      'wordpress core web vitals'
    ]
  },
  'mobile-app-dev': {
    id: 'mobile-app-dev',
    label: 'Mobile App Development (Flutter / React Native)',
    fiverrCategory: 'Programming & Tech',
    examplePlatformsOrTools: ['Flutter', 'React Native', 'iOS Swift', 'Android Kotlin', 'Firebase'],
    powerWords: ['cross-platform', 'native-feel', 'scalable', 'bug-free', 'published', 'smooth'],
    genericBannedTags: ['app', 'mobile', 'android', 'ios', 'developer'],
    subNicheExamples: [
      'flutter firebase mvp app',
      'react native bug fix',
      'ios android store deployment'
    ]
  },
  'social-media-growth': {
    id: 'social-media-growth',
    label: 'Social Media Management & Growth',
    fiverrCategory: 'Digital Marketing',
    examplePlatformsOrTools: ['Instagram Reels', 'LinkedIn B2B', 'TikTok Shop', 'Content Calendar'],
    powerWords: ['engaging', 'organic', 'consistent', 'branded', 'calendar', 'growth'],
    genericBannedTags: ['social', 'instagram', 'tiktok', 'followers', 'post'],
    subNicheExamples: [
      'linkedin b2b content management',
      'instagram reels growth strategy',
      'tiktok shop setup management'
    ]
  },
  'email-crm-marketing': {
    id: 'email-crm-marketing',
    label: 'Email Marketing & CRM Funnels',
    fiverrCategory: 'Digital Marketing',
    examplePlatformsOrTools: ['Klaviyo', 'HubSpot', 'Mailchimp', 'GoHighLevel', 'ActiveCampaign'],
    powerWords: ['automated', 'retention', 'deliverable', 'segmented', 'high-open', 'flow'],
    genericBannedTags: ['email', 'crm', 'newsletter', 'campaign', 'funnel'],
    subNicheExamples: [
      'klaviyo ecommerce email flows',
      'gohighlevel crm workflow setup',
      'hubspot lead nurturing automation'
    ]
  },
  'youtube-automation': {
    id: 'youtube-automation',
    label: 'YouTube Growth, Thumbnails & Automation',
    fiverrCategory: 'Video & Animation',
    examplePlatformsOrTools: ['YouTube SEO', 'CTR Thumbnails', 'Faceless Script', 'Channel Audit'],
    powerWords: ['high-ctr', 'retention', 'clickable', 'monetizable', 'storytelling', 'niche'],
    genericBannedTags: ['youtube', 'thumbnail', 'video', 'channel', 'views'],
    subNicheExamples: [
      'high ctr youtube thumbnail',
      'youtube channel seo optimization',
      'high retention video script'
    ]
  },
  'motion-3d-animation': {
    id: 'motion-3d-animation',
    label: '3D Animation & Motion Graphics',
    fiverrCategory: 'Video & Animation',
    examplePlatformsOrTools: ['Blender 3D', 'After Effects', 'Lottie JSON', 'SaaS Explainer'],
    powerWords: ['cinematic', 'smooth', '4k', 'custom', 'interactive', 'explainer'],
    genericBannedTags: ['3d', 'animation', 'motion', 'video', 'blender'],
    subNicheExamples: [
      'saas product explainer animation',
      '3d ecommerce product render',
      'lottie web animation json'
    ]
  },
  'copywriting-sales': {
    id: 'copywriting-sales',
    label: 'Sales Copywriting & Conversion Messaging',
    fiverrCategory: 'Writing & Translation',
    examplePlatformsOrTools: ['Landing Page Copy', 'VSL Script', 'SaaS Onboarding', 'Ad Copy'],
    powerWords: ['persuasive', 'conversion', 'researched', 'human-written', 'clear', 'tested'],
    genericBannedTags: ['copy', 'writing', 'text', 'sales', 'ads'],
    subNicheExamples: [
      'saas landing page copywriting',
      'ecommerce product page copy',
      'b2b cold email sequence'
    ]
  },
  'translation-subtitling': {
    id: 'translation-subtitling',
    label: 'Translation, Localization & Subtitling',
    fiverrCategory: 'Writing & Translation',
    examplePlatformsOrTools: ['SRT Subtitles', 'App Localization', 'Bangla-English', 'Spanish-English'],
    powerWords: ['native', 'human', 'accurate', 'localized', 'proofread', 'time-synced'],
    genericBannedTags: ['translate', 'translation', 'language', 'subtitles', 'text'],
    subNicheExamples: [
      'time synced srt subtitles',
      'manual saas app localization',
      'human english bangla translation'
    ]
  },
  'data-science-ml': {
    id: 'data-science-ml',
    label: 'Data Science, Python & Machine Learning',
    fiverrCategory: 'Data',
    examplePlatformsOrTools: ['Python Pandas', 'Power BI', 'Looker Studio', 'Scikit-Learn', 'SQL'],
    powerWords: ['clean', 'predictive', 'documented', 'actionable', 'automated', 'interactive'],
    genericBannedTags: ['python', 'data', 'ml', 'analytics', 'dashboard'],
    subNicheExamples: [
      'power bi executive dashboard',
      'python data cleaning script',
      'looker studio ga4 report'
    ]
  },
  'virtual-assistant': {
    id: 'virtual-assistant',
    label: 'Virtual Assistant & Operations Admin',
    fiverrCategory: 'Business',
    examplePlatformsOrTools: ['Notion', 'ClickUp', 'Asana', 'Calendar Management', 'Ecommerce Support'],
    powerWords: ['reliable', 'organized', 'proactive', 'dedicated', 'detail-oriented', 'daily'],
    genericBannedTags: ['assistant', 'admin', 'support', 'manager', 'help'],
    subNicheExamples: [
      'notion workspace operations setup',
      'ecommerce customer support va',
      'executive inbox calendar management'
    ]
  },
  'cybersecurity-devops': {
    id: 'cybersecurity-devops',
    label: 'DevOps, Cloud & Cybersecurity',
    fiverrCategory: 'Programming & Tech',
    examplePlatformsOrTools: ['Docker', 'AWS', 'GitHub Actions', 'Cloudflare', 'Security Audit'],
    powerWords: ['hardened', 'zero-downtime', 'automated', 'secure', 'scalable', 'monitored'],
    genericBannedTags: ['cloud', 'aws', 'docker', 'security', 'server'],
    subNicheExamples: [
      'docker github actions ci cd',
      'wordpress malware removal hardening',
      'cloudflare dns ssl setup'
    ]
  },
  'audio-voiceover': {
    id: 'audio-voiceover',
    label: 'Voiceover, Podcast & Audio Engineering',
    fiverrCategory: 'Music & Audio',
    examplePlatformsOrTools: ['Podcast Editing', 'Noise Removal', 'Commercial Voiceover', 'Mastering'],
    powerWords: ['studio-quality', 'clean', 'crisp', 'broadcast-ready', 'fast', 'engaging'],
    genericBannedTags: ['audio', 'voice', 'sound', 'podcast', 'music'],
    subNicheExamples: [
      'podcast audio noise cleanup',
      'english commercial voiceover',
      'youtube voiceover noise reduction'
    ]
  },
  'architecture-cad': {
    id: 'architecture-cad',
    label: 'Architecture, Interior 3D & AutoCAD',
    fiverrCategory: 'Graphics & Design',
    examplePlatformsOrTools: ['AutoCAD 2D', 'Revit BIM', 'SketchUp', '3ds Max', 'Floor Plan'],
    powerWords: ['precise', 'photorealistic', 'to-scale', 'permit-ready', 'detailed', 'modern'],
    genericBannedTags: ['autocad', 'architecture', '3d', 'house', 'plan'],
    subNicheExamples: [
      '2d autocad architectural floor plan',
      'photorealistic interior 3d render',
      'permit ready house elevation'
    ]
  },
  'game-development': {
    id: 'game-development',
    label: 'Game Development (Unity / Unreal / Roblox)',
    fiverrCategory: 'Programming & Tech',
    examplePlatformsOrTools: ['Unity C#', 'Unreal Engine', 'Roblox Luau', '2D/3D Prototype'],
    powerWords: ['optimized', 'playable', 'clean-code', 'multiplayer', 'responsive', 'bug-free'],
    genericBannedTags: ['game', 'unity', 'roblox', '3d', 'developer'],
    subNicheExamples: [
      'unity 2d game prototype',
      'roblox scripted simulator mechanic',
      'unreal blueprint bug fix'
    ]
  },
  'finance-bookkeeping': {
    id: 'finance-bookkeeping',
    label: 'Bookkeeping, QuickBooks & Financial Modeling',
    fiverrCategory: 'Finance',
    examplePlatformsOrTools: ['QuickBooks Online', 'Xero', 'Startup Financial Model', 'Pitch Deck'],
    powerWords: ['reconciled', 'audit-ready', 'accurate', 'investor-grade', 'compliant', 'clean'],
    genericBannedTags: ['finance', 'accounting', 'excel', 'tax', 'money'],
    subNicheExamples: [
      'quickbooks monthly bank reconciliation',
      'saas startup financial model',
      'xero ecommerce bookkeeping cleanup'
    ]
  },
  'qa-software-testing': {
    id: 'qa-software-testing',
    label: 'QA Software Testing & Test Automation',
    fiverrCategory: 'Programming & Tech',
    examplePlatformsOrTools: ['Playwright', 'Cypress', 'Manual QA Bug Report', 'API Testing'],
    powerWords: ['thorough', 'cross-browser', 'documented', 'reproducible', 'automated', 'detailed'],
    genericBannedTags: ['testing', 'qa', 'bug', 'test', 'software'],
    subNicheExamples: [
      'playwright end to end tests',
      'saas website manual qa report',
      'mobile app usability bug test'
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
