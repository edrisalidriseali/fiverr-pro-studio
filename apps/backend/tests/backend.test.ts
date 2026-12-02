import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { after, describe, it } from 'node:test';
import { loadConfig } from '../src/config.js';
import { StudioRepository } from '../src/db/repository.js';
import { buildApp } from '../src/app.js';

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
});
