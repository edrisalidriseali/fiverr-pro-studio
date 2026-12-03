import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { after, describe, it } from 'node:test';
import { loadConfig } from '../src/config.js';
import { StudioRepository } from '../src/db/repository.js';
import { buildApp } from '../src/app.js';
import {
  buildApifyRunInput,
  extractKeywordsFromRawText,
  filterVerifiedPipelineKeywords,
  normalizeApifyActorSlug,
  parseApifyDatasetItems
} from '../src/services/apifyClient.js';
import { generateKeywordCandidatesWithGemini } from '../src/services/geminiClient.js';

describe('Fiverr Pro Studio Backend API', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'fps-backend-test-'));
  const dbFile = path.join(tmpDir, 'test-db.json');

  const baseConfig = loadConfig();
  const testConfig = {
    ...baseConfig,
    smtpUser: '', // Keep tests offline (no real external emails during unit test)
    smtpPass: '',
    whatsappWebhookUrl: '',
    whatsappCloudToken: '',
    dataFilePath: dbFile
  };

  const repo = new StudioRepository({
    filePath: dbFile,
    defaultEmail: 'test@example.com',
    defaultPhone: '+8801000000000'
  });
  const { dbMode } = await repo.init();
  const app = buildApp({ config: testConfig, repo, dbMode });

  after(async () => {
    await app.close();
    await repo.close();
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it('responds ok on GET /health and lists multi-skill presets', async () => {
    const healthRes = await app.inject({ method: 'GET', url: '/health' });
    assert.equal(healthRes.statusCode, 200);
    const healthBody = healthRes.json();
    assert.equal(healthBody.status, 'ok');
    assert.equal(healthBody.dbMode, 'local_json');

    const skillsRes = await app.inject({ method: 'GET', url: '/api/skills' });
    assert.equal(skillsRes.statusCode, 200);
    assert.ok(skillsRes.json().builtInPresets.length >= 7);
  });

  it('creates gigs, ingests competitor search data, diagnoses rotation, and generates daily reports', async () => {
    // 1. Ingest Page-1 competitor search results
    const ingestRes = await app.inject({
      method: 'POST',
      url: '/api/competitors/ingest',
      payload: {
        skillCategory: 'web-development',
        mainSubject: 'Next.js Landing Page',
        keyword: 'nextjs landing page',
        totalGigs: 1850,
        onlineSellersCount: 140,
        recentOrderVelocity: 'high',
        competitors: [
          {
            title: 'I will build fast nextjs landing page',
            reviewsCount: 1,
            ordersInQueue: 3,
            startingPriceUsd: 60,
            deliveryDays: 2,
            hasVideo: false,
            relatedTags: ['nextjs landing page', 'nextjs developer', 'saas landing page']
          },
          {
            title: 'I will create responsive nextjs website',
            reviewsCount: 12,
            ordersInQueue: 2,
            startingPriceUsd: 100,
            deliveryDays: 4,
            hasVideo: true,
            relatedTags: ['nextjs website', 'react landing page', 'tailwind website']
          }
        ]
      }
    });
    assert.equal(ingestRes.statusCode, 201);
    const { record } = ingestRes.json();
    assert.equal(record.evaluation.verdict, 'sweet_spot');
    assert.equal(record.gapReport.medianStartingPriceUsd, 80);

    // 2. Create a gig (8 days old with 0 orders)
    const eightDaysAgo = new Date(Date.now() - 8 * 86400 * 1000).toISOString();
    const createRes = await app.inject({
      method: 'POST',
      url: '/api/gigs',
      payload: {
        skillCategory: 'web-development',
        subSkillName: 'Next.js Landing Page',
        slotRole: 'core_1',
        subNicheAngle: 'service_plus_platform',
        publishedAt: eightDaysAgo,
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
          'Need a conversion-focused nextjs landing page? Slow sites lose buyers.\n\n' +
          'I deliver custom nextjs landing page builds:\n- Clean UI\n- Fast performance\n\nMessage me now to launch your nextjs landing page.',
        packages: [
          { tier: 'basic', title: 'Basic nextjs landing page', description: 'Starter', deliveryDays: 2, priceUsd: 50 },
          { tier: 'standard', title: 'Standard nextjs landing page', description: 'Growth', deliveryDays: 4, priceUsd: 100 },
          { tier: 'premium', title: 'Premium nextjs landing page', description: 'Pro', deliveryDays: 6, priceUsd: 200 }
        ],
        hasGigVideo: true,
        hasPortfolioPdf: true
      }
    });
    assert.equal(createRes.statusCode, 201);
    const { gig } = createRes.json();
    assert.ok(gig.versions[0].audit.score >= 85);

    // 3. Record analytics with low CTR
    const analyticsRes = await app.inject({
      method: 'POST',
      url: `/api/gigs/${gig.id}/analytics`,
      payload: { impressions: 320, clicks: 1, orders: 0 }
    });
    assert.equal(analyticsRes.statusCode, 200);
    assert.equal(analyticsRes.json().diagnosis.signal, 'WEAK_THUMBNAIL_OR_TITLE');

    // 4. Verify structured Daily Report endpoint
    const reportRes = await app.inject({ method: 'GET', url: '/api/reports/daily' });
    assert.equal(reportRes.statusCode, 200);
    const report = reportRes.json();
    assert.equal(report.gigs.length, 1);
    assert.equal(report.gigs[0].sections.title, gig.versions[0].title);
    assert.ok(report.gigs[0].competitorBenchmark !== null);

    // 5. Verify scheduled audit trigger creates alert for CTR warning
    const auditRes = await app.inject({
      method: 'POST',
      url: '/api/cron/run-audit',
      payload: { checkImap: false }
    });
    assert.equal(auditRes.statusCode, 200);
    assert.ok(auditRes.json().summary.alertsCreated >= 1);
  });

  it('normalizes Apify Fiverr datasets, extracts Gemini table keywords, and validates Apify start route', async () => {
    const pastedTable = [
      '১\twoocommerce custom checkout page\t~৪০০ – ৭৫০\tE-Commerce & WordPress',
      '২\tgloriafood website\tLong-Tail\tWordPress',
      '৩\tschema markup and rich snippets\tTechnical SEO'
    ].join('\n');
    const extracted = extractKeywordsFromRawText(pastedTable);
    assert.deepEqual(extracted, [
      'woocommerce custom checkout page',
      'gloriafood website',
      'schema markup and rich snippets'
    ]);

    assert.equal(normalizeApifyActorSlug('automation-lab/fiverr-scraper'), 'automation-lab~fiverr-scraper');
    const autoLabInput = buildApifyRunInput({
      actorSlug: 'automation-lab~fiverr-scraper',
      keywords: extracted,
      maxGigsPerSearch: 24,
      includeGigDetails: false
    });
    assert.deepEqual(autoLabInput.searchQueries, extracted);
    assert.equal(autoLabInput.maxGigsPerSearch, 24);

    const parsed = parseApifyDatasetItems(
      [
        {
          recordType: 'market_summary',
          query: 'gloriafood website',
          totalGigsAvailable: 820
        },
        {
          type: 'gig',
          query: 'gloriafood website',
          title: 'I will setup gloriafood online ordering on wordpress',
          price: 45,
          buyingReviewCount: 1,
          tags: ['gloriafood website', 'restaurant website'],
          packages: [{ price: 45, deliveryDays: 2 }]
        }
      ],
      ['gloriafood website']
    );
    assert.equal(parsed.length, 1);
    assert.equal(parsed[0].totalGigsAvailable, 820);
    assert.equal(parsed[0].competitors[0].reviewsCount, 1);
    assert.equal(parsed[0].competitors[0].deliveryDays, 2);
    assert.deepEqual(parsed[0].competitors[0].relatedTags, ['gloriafood website', 'restaurant website']);

    const failStart = await app.inject({
      method: 'POST',
      url: '/api/competitors/apify/start',
      payload: { keywords: ['gloriafood website'], apifyToken: '' }
    });
    assert.equal(failStart.statusCode, 400);

    // 6. Verify Verified Pipeline candidate generation, strict filtering, and start gate
    const cands = await generateKeywordCandidatesWithGemini({
      apiKey: '',
      model: 'gemini-2.5-flash',
      skillCategory: 'web-development',
      seedKeyword: 'gloriafood website',
      count: 10,
      excludeKeywords: ['gloriafood website fix']
    });
    assert.equal(cands.longTailKeywords.length, 10);
    assert.ok(!cands.longTailKeywords.some((k) => k.toLowerCase() === 'gloriafood website fix'));

    const filtered = filterVerifiedPipelineKeywords({
      skillCategory: 'web-development',
      seedKeyword: 'gloriafood website',
      candidateShortTags: ['gloriafood setup', 'restaurant site'],
      maxCompetitionGigs: 3500,
      groups: [
        {
          keyword: 'nextjs saas landing page',
          totalGigsAvailable: 45000,
          competitors: [
            {
              title: 'Nextjs SaaS',
              reviewsCount: 150,
              ordersInQueue: 4,
              startingPriceUsd: 90,
              deliveryDays: 3,
              hasVideo: true,
              relatedTags: []
            }
          ]
        },
        {
          keyword: 'shopify speed',
          totalGigsAvailable: null,
          competitors: [
            {
              title: 'New seller shopify speed',
              reviewsCount: 0,
              ordersInQueue: 1,
              startingPriceUsd: 30,
              deliveryDays: 2,
              hasVideo: false,
              relatedTags: ['shopify speed']
            }
          ]
        },
        {
          keyword: 'gloriafood restaurant website',
          totalGigsAvailable: 820,
          competitors: [
            {
              title: 'Gloriafood restaurant ordering',
              reviewsCount: 1,
              ordersInQueue: 2,
              startingPriceUsd: 65,
              deliveryDays: 2,
              hasVideo: false,
              relatedTags: ['gloriafood', 'restaurant web']
            }
          ]
        }
      ]
    });
    assert.equal(filtered.verifiedLongTail.length, 1);
    assert.equal(filtered.verifiedLongTail[0].keyword, 'gloriafood restaurant website');
    assert.equal(filtered.rejectedKeywords.length, 2);
    assert.equal(filtered.verifiedShortTailTags.length, 5);

    const ultraLowFiltered = filterVerifiedPipelineKeywords({
      skillCategory: 'web-development',
      seedKeyword: 'gloriafood website',
      maxCompetitionGigs: 1000,
      groups: [
        {
          keyword: 'mid competition gig',
          totalGigsAvailable: 1400,
          competitors: []
        },
        {
          keyword: 'gloriafood restaurant website',
          totalGigsAvailable: 680,
          competitors: []
        }
      ]
    });
    assert.equal(ultraLowFiltered.verifiedLongTail.length, 1);
    assert.equal(ultraLowFiltered.verifiedLongTail[0].keyword, 'gloriafood restaurant website');

    const pipelineNoToken = await app.inject({
      method: 'POST',
      url: '/api/pipeline/start',
      payload: { skillCategory: 'web-development', seedKeyword: 'gloriafood website', apifyToken: '' }
    });
    assert.equal(pipelineNoToken.statusCode, 400);

    // 7. Verify POST /api/gigs/:id/optimize uses edited draft primaryKeyword & skillCategory immediately
    const listRes = await app.inject({ method: 'GET', url: '/api/gigs' });
    const targetGigId = listRes.json().gigs[0].id;
    const optRes = await app.inject({
      method: 'POST',
      url: `/api/gigs/${targetGigId}/optimize`,
      payload: {
        draft: {
          skillCategory: 'web-development',
          primaryKeyword: 'wordpress landing page'
        }
      }
    });
    assert.equal(optRes.statusCode, 200);
    const optBody = optRes.json();
    assert.equal(optBody.optimized.primaryKeyword, 'wordpress landing page');
    assert.ok(optBody.optimized.title.toLowerCase().includes('wordpress landing page'));
    assert.ok(optBody.optimized.description.toLowerCase().includes('wordpress landing page'));
  });
});
