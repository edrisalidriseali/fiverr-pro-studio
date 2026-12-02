import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { diagnoseGigRotation } from '../src/index.js';

describe('Gig Rotation & Analytics Diagnostic Engine', () => {
  it('flags WEAK_THUMBNAIL_OR_TITLE when impressions are healthy but CTR < 1.0%', () => {
    const diagnosis = diagnoseGigRotation({
      publishedAt: '2026-11-20T00:00:00Z',
      now: new Date('2026-11-28T00:00:00Z'),
      snapshots: [{ capturedAt: '2026-11-28T00:00:00Z', impressions: 450, clicks: 2, orders: 0 }]
    });
    assert.equal(diagnosis.signal, 'WEAK_THUMBNAIL_OR_TITLE');
  });

  it('flags DEAD_GIG_ARCHIVE_AND_REBUILD after 10+ days and 4 consecutive zero-impression snapshots', () => {
    const diagnosis = diagnoseGigRotation({
      publishedAt: '2026-11-10T00:00:00Z',
      now: new Date('2026-11-22T00:00:00Z'),
      snapshots: [
        { capturedAt: '2026-11-12T00:00:00Z', impressions: 35, clicks: 1, orders: 0 },
        { capturedAt: '2026-11-18T00:00:00Z', impressions: 0, clicks: 0, orders: 0 },
        { capturedAt: '2026-11-19T00:00:00Z', impressions: 0, clicks: 0, orders: 0 },
        { capturedAt: '2026-11-20T00:00:00Z', impressions: 0, clicks: 0, orders: 0 },
        { capturedAt: '2026-11-21T00:00:00Z', impressions: 0, clicks: 0, orders: 0 }
      ]
    });
    assert.equal(diagnosis.signal, 'DEAD_GIG_ARCHIVE_AND_REBUILD');
  });
});
