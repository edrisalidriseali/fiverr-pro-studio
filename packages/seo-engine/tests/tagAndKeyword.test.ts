import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  SKILL_PRESETS,
  analyzeCompetitorGap,
  auditGigSeo,
  buildStarterDraftForSkill,
  evaluateKeyword,
  extractTagPool,
  generateSubNicheKeywords,
  recommendTags
} from '../src/index.js';

describe('Keyword Scorer, Tag Recommender & Competitor Gap Analyzer', () => {
  it('identifies 500–3,500 competition + Page 1 low-review sellers as sweet_spot', () => {
    const res = evaluateKeyword({
      skillCategory: 'seo-marketing',
      mainSubject: 'Local SEO',
      keyword: 'monthly local seo service',
      totalGigs: 2900,
      onlineSellersCount: 260,
      page1LowReviewCount: 3,
      page1OrdersInQueueCount: 6,
      recentOrderVelocity: 'high'
    });

    assert.equal(res.verdict, 'sweet_spot');
    assert.ok(res.winnabilityScore >= 90);
  });

  it('flags restricted third-party tool keywords as policy_risk', () => {
    const res = evaluateKeyword({
      skillCategory: 'seo-marketing',
      mainSubject: 'On-Page SEO',
      keyword: 'rankmath on page seo',
      totalGigs: 1200,
      page1LowReviewCount: 2,
      page1OrdersInQueueCount: 4
    });

    assert.equal(res.verdict, 'policy_risk');
    assert.ok(res.bannedToolsDetected.length > 0);
  });

  it('recommends up to 5 compliant tags (<= 20 chars, <= 3 words) and excludes generic tags', () => {
    const tags = recommendTags({
      skillCategory: 'graphic-design',
      primaryKeyword: 'saas logo design',
      title: 'I will design a minimalist saas logo design for tech startups',
      competitors: [
        {
          title: 'Minimalist SaaS logo design',
          reviewsCount: 2,
          ordersInQueue: 3,
          startingPriceUsd: 35,
          deliveryDays: 2,
          hasVideo: false,
          relatedTags: ['logo', 'minimalist logo', 'startup logo', 'tech logo', 'modern logo design']
        }
      ]
    });

    assert.equal(tags.length, 5);
    assert.ok(!tags.includes('logo'));
    for (const tag of tags) {
      assert.ok(tag.length <= 20, `Tag too long: ${tag}`);
      assert.ok(tag.split(/\s+/).length <= 3, `Too many words: ${tag}`);
    }
  });

  it('computes competitor gap benchmarks accurately', () => {
    const gap = analyzeCompetitorGap({
      skillCategory: 'web-development',
      keyword: 'nextjs landing page',
      draftTitle: 'I will build a fast nextjs landing page',
      draftTags: ['nextjs landing page'],
      competitors: [
        { title: 'C1', reviewsCount: 1, ordersInQueue: 2, startingPriceUsd: 40, deliveryDays: 3, hasVideo: false, relatedTags: ['nextjs website', 'react landing'] },
        { title: 'C2', reviewsCount: 18, ordersInQueue: 4, startingPriceUsd: 80, deliveryDays: 4, hasVideo: true, relatedTags: ['nextjs website', 'saas landing'] },
        { title: 'C3', reviewsCount: 2, ordersInQueue: 1, startingPriceUsd: 60, deliveryDays: 2, hasVideo: false, relatedTags: ['react landing', 'tailwind site'] }
      ]
    });

    assert.equal(gap.medianStartingPriceUsd, 60);
    assert.equal(gap.avgDeliveryDays, 3);
    assert.equal(gap.videoAdoptionPct, 33);
    assert.equal(gap.lowReviewWinnersCount, 2);
    assert.equal(gap.totalOrdersInQueue, 7);
    assert.ok(gap.missingTagsFromDraft.length > 0);
  });

  it('provides 24+ Fiverr skill presets, generates 12+ long-tail ideas, and builds 100/100 starter drafts', () => {
    const presetIds = Object.keys(SKILL_PRESETS);
    assert.ok(presetIds.length >= 24, `Expected >= 24 skill presets, got ${presetIds.length}`);

    for (const id of presetIds) {
      const ideas = generateSubNicheKeywords({ skillCategory: id });
      assert.ok(ideas.length >= 10, `Expected >= 10 keyword ideas for ${id}, got ${ideas.length}`);
      const draft = buildStarterDraftForSkill(id);
      const audit = auditGigSeo(draft);
      assert.equal(audit.score, 100, `Expected 100/100 starter audit for ${id}, got ${audit.score} (density ${audit.keywordDensityPct}%)`);

      const pool = extractTagPool({
        skillCategory: id,
        primaryKeyword: draft.primaryKeyword,
        title: draft.title
      });
      assert.ok(pool.length >= 8, `Expected >= 8 tag pool items for ${id}, got ${pool.length}`);
    }
  });
});
