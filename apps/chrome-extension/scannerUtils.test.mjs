import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseKeywordBatch,
  classifyCompetition,
  isValidStudioUrl,
  recordScanIntoBuckets,
  formatWinnersForClipboard,
  buildIngestPayload
} from './scannerUtils.js';

test('parseKeywordBatch trims, deduplicates case-insensitively, and enforces max batch limit', () => {
  const input = '  nextjs saas landing page \n NextJS SaaS Landing Page,  figma dashboard ui \n\n a \n';
  const res = parseKeywordBatch(input, 10);
  assert.deepEqual(res.keywords, ['nextjs saas landing page', 'figma dashboard ui']);
  assert.equal(res.truncatedCount, 0);

  const over = parseKeywordBatch('one two\nthree four\nfive six', 2);
  assert.deepEqual(over.keywords, ['one two', 'three four']);
  assert.equal(over.truncatedCount, 1);
});

test('classifyCompetition matches 500–3,500 sweet spot boundaries strictly', () => {
  assert.equal(classifyCompetition(null).band, 'unknown');
  assert.equal(classifyCompetition(499).band, 'low');
  assert.equal(classifyCompetition(500).band, 'sweet_spot');
  assert.equal(classifyCompetition(3500).band, 'sweet_spot');
  assert.equal(classifyCompetition(3501).band, 'moderate');
  assert.equal(classifyCompetition(4999).band, 'moderate');
  assert.equal(classifyCompetition(5000).band, 'too_high');
});

test('isValidStudioUrl accepts HTTPS and localhost HTTP only', () => {
  assert.equal(
    isValidStudioUrl('https://fiverr-pro-studio.onrender.com/'),
    'https://fiverr-pro-studio.onrender.com'
  );
  assert.equal(isValidStudioUrl('http://127.0.0.1:4000/'), 'http://127.0.0.1:4000');
  assert.equal(isValidStudioUrl('http://example.com'), null);
  assert.equal(isValidStudioUrl('javascript:alert(1)'), null);
});

test('recordScanIntoBuckets separates sweet_spot winners and ignores human checks', () => {
  let state = { winners: [], reviewed: [] };

  state = recordScanIntoBuckets(state, {
    keyword: 'Human check',
    totalGigs: 0,
    isHumanCheck: true
  });
  assert.equal(state.winners.length, 0);
  assert.equal(state.reviewed.length, 0);

  state = recordScanIntoBuckets(
    state,
    {
      keyword: 'figma saas dashboard ui',
      totalGigs: 1420,
      lowReviewWinnersCount: 3,
      totalOrdersInQueue: 7,
      competitorCount: 12,
      competitors: [{ title: 'Test Gig', reviewsCount: 1, ordersInQueue: 2 }]
    },
    'ui-ux-design'
  );
  assert.equal(state.winners.length, 1);
  assert.equal(state.winners[0].totalGigs, 1420);

  state = recordScanIntoBuckets(
    state,
    {
      keyword: 'wordpress website',
      totalGigs: 48000,
      competitorCount: 24
    },
    'web-development'
  );
  assert.equal(state.winners.length, 1);
  assert.equal(state.reviewed.length, 1);
  assert.equal(state.reviewed[0].band, 'too_high');

  const clip = formatWinnersForClipboard(state.winners);
  assert.equal(clip, 'figma saas dashboard ui');

  const payload = buildIngestPayload(state.winners[0], 'ui-ux-design');
  assert.equal(payload.totalGigs, 1420);
  assert.equal(payload.skillCategory, 'ui-ux-design');
});
