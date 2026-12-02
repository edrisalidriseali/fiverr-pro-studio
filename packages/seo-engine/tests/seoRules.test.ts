import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { auditGigSeo, resolveSkillPreset } from '../src/index.js';

describe('Universal Multi-Skill SEO Rule Engine', () => {
  it('scores a well-optimized Web Development gig highly', () => {
    const result = auditGigSeo({
      skillCategory: 'web-development',
      subSkillName: 'Next.js SaaS MVP',
      subNicheAngle: 'service_plus_platform',
      title: 'I will build a fast responsive nextjs landing page for SaaS',
      primaryKeyword: 'nextjs landing page',
      tags: [
        'nextjs landing page',
        'nextjs developer',
        'saas landing page',
        'react landing page',
        'tailwind website'
      ],
      description:
        'Need a conversion-focused nextjs landing page that loads in under a second? Many founders struggle with slow templates that lose visitors before they sign up.\n\n' +
        'I build a custom, mobile-first nextjs landing page engineered for Core Web Vitals, clean SEO structure, and responsive UI.\n\n' +
        'What you get:\n' +
        '- Custom React & Tailwind components\n' +
        '- Clean metadata & fast load speeds\n' +
        '- Deployed ready for Vercel\n\n' +
        'Message me before placing an order so we can review your design and launch your nextjs landing page fast!',
      packages: [
        {
          tier: 'basic',
          title: 'Starter Nextjs Landing Page',
          description: '1 responsive nextjs landing page section with clean UI.',
          deliveryDays: 2,
          priceUsd: 50
        },
        {
          tier: 'standard',
          title: 'Growth Nextjs Landing Page',
          description: 'Full 5-section nextjs landing page with animations.',
          deliveryDays: 4,
          priceUsd: 120
        },
        {
          tier: 'premium',
          title: 'Pro SaaS Nextjs Landing Page',
          description: 'Complete multi-page nextjs landing page + CMS & SEO.',
          deliveryDays: 7,
          priceUsd: 250
        }
      ],
      hasGigVideo: true,
      hasPortfolioPdf: true
    });

    assert.ok(result.score >= 90, `Expected score >= 90, got ${result.score}`);
    assert.equal(result.grade, 'A');
    assert.equal(result.aiClichesDetected.length, 0);
    assert.equal(result.bannedToolsDetected.length, 0);
  });

  it('supports arbitrary custom skills dynamically', () => {
    const preset = resolveSkillPreset('3D Jewelry CAD Rendering');
    assert.equal(preset.label, '3D Jewelry CAD Rendering');

    const result = auditGigSeo({
      skillCategory: '3D Jewelry CAD Rendering',
      subSkillName: 'Rhino Ring Modeling',
      subNicheAngle: 'custom_specialty',
      title: 'I will create custom jewelry cad modeling for 3d ring printing',
      primaryKeyword: 'jewelry cad modeling',
      tags: [
        'jewelry cad modeling',
        '3d ring design',
        'cad ring modeling',
        'custom jewelry cad',
        'stl ring file'
      ],
      description:
        'Looking for production-ready jewelry cad modeling with accurate stone seats and casting tolerances? Poor mesh geometry causes costly casting failures.\n\n' +
        'My process delivers watertight STL and 3DM files for jewelry cad modeling:\n' +
        '- Exact gem weight and prong checks\n' +
        '- Clean render previews before delivery\n\n' +
        'Send a message with your sketch to start your custom jewelry cad modeling project today.',
      packages: [
        { tier: 'basic', title: 'Simple Band CAD', description: 'Clean jewelry cad modeling for 1 band.', deliveryDays: 2, priceUsd: 25 },
        { tier: 'standard', title: 'Stone Ring CAD', description: 'Detailed jewelry cad modeling with pavé.', deliveryDays: 3, priceUsd: 55 },
        { tier: 'premium', title: 'Full Collection CAD', description: 'Complete jewelry cad modeling suite.', deliveryDays: 5, priceUsd: 120 }
      ],
      hasGigVideo: false,
      hasPortfolioPdf: true
    });

    assert.ok(result.score >= 85, `Expected score >= 85, got ${result.score}`);
  });

  it('flags banned third-party tool names, AI clichés, and tag violations', () => {
    const result = auditGigSeo({
      skillCategory: 'seo-marketing',
      title: 'I will do RankMath SEO setup',
      primaryKeyword: 'local seo',
      tags: ['seo', 'marketing', 'this tag is way over twenty characters long'],
      description:
        'Look no further! In today’s digital age, we will elevate your brand with a seamless experience and delve into cutting-edge solutions.',
      packages: [
        { tier: 'basic', title: 'Basic', description: 'Starter pack', deliveryDays: 5, priceUsd: 50 }
      ],
      hasGigVideo: false,
      hasPortfolioPdf: false
    });

    assert.ok(result.bannedToolsDetected.includes('RankMath'));
    assert.ok(result.aiClichesDetected.length >= 3);
    assert.ok(result.score < 40, `Expected score < 40, got ${result.score}`);
  });
});
