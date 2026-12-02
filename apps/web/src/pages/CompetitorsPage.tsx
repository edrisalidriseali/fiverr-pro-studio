import { useState } from 'react';
import {
  getApiBaseUrl,
  ingestCompetitorsOnBackend,
  type ApiKeywordRecord
} from '../api/client.js';
import { CopyButton } from '../components/CopyButton.js';
import { buildFiverrCaptureBookmarklet } from '../utils/bookmarklet.js';
import type { UiLang } from '../i18n/translations.js';

export function CompetitorsPage(props: {
  lang: UiLang;
  activeSkill: string;
  keywords: ApiKeywordRecord[];
  onRefresh: () => Promise<void>;
}) {
  const [keyword, setKeyword] = useState('nextjs landing page');
  const [totalGigs, setTotalGigs] = useState(1850);
  const [onlineSellers, setOnlineSellers] = useState(140);
  const [rawJson, setRawJson] = useState(
    JSON.stringify(
      [
        {
          title: 'I will build a fast nextjs landing page',
          reviewsCount: 1,
          ordersInQueue: 3,
          startingPriceUsd: 55,
          deliveryDays: 2,
          hasVideo: false,
          relatedTags: ['nextjs landing page', 'nextjs developer', 'saas landing page']
        },
        {
          title: 'I will create responsive react nextjs website',
          reviewsCount: 14,
          ordersInQueue: 4,
          startingPriceUsd: 95,
          deliveryDays: 4,
          hasVideo: true,
          relatedTags: ['nextjs website', 'react landing page', 'tailwind website']
        }
      ],
      null,
      2
    )
  );
  const [status, setStatus] = useState('');
  const [selectedKwId, setSelectedKwId] = useState<string>(props.keywords[0]?.id ?? '');

  const bookmarkletHref = buildFiverrCaptureBookmarklet(getApiBaseUrl());
  const selectedKw = props.keywords.find((k) => k.id === selectedKwId) ?? props.keywords[0];

  const handleIngest = async () => {
    setStatus('Analyzing competitors & market gaps...');
    try {
      const parsed = JSON.parse(rawJson);
      const competitors = Array.isArray(parsed) ? parsed : parsed.competitors ?? [];
      const saved = await ingestCompetitorsOnBackend({
        skillCategory: props.activeSkill,
        mainSubject: keyword,
        keyword,
        totalGigs: Number(totalGigs),
        onlineSellersCount: Number(onlineSellers),
        recentOrderVelocity: 'high',
        competitors
      });
      setSelectedKwId(saved.id);
      await props.onRefresh();
      setStatus(`Saved "${saved.keyword}" — Verdict: ${saved.evaluation.verdict} (${saved.evaluation.winnabilityScore}/100)`);
    } catch (err) {
      setStatus(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="grid-2">
        {/* 1-Click Browser Capture Bookmarklet */}
        <div className="card">
          <strong>1-Click Fiverr Search Capture (Zero Extension Needed)</strong>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: '6px 0 12px' }}>
            Drag this button to Chrome&apos;s bookmarks bar (or copy it). When searching any keyword on Fiverr in your real browser, click it once to send Page-1 competitors straight into your Repository!
          </p>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <a className="btn btn-primary" href={bookmarkletHref}>
              Capture Fiverr Search → Studio
            </a>
            <CopyButton text={bookmarkletHref} lang={props.lang} label="Copy Bookmarklet Code" />
          </div>
        </div>

        {/* Manual / JSON Snapshot Importer */}
        <div className="card">
          <strong>Analyze Keyword & Ingest Page-1 Competitors</strong>
          <div className="grid-3" style={{ marginTop: 10 }}>
            <div>
              <label className="field-label">Keyword</label>
              <input className="input" value={keyword} onChange={(e) => setKeyword(e.target.value)} />
            </div>
            <div>
              <label className="field-label">Total Gigs (500–3,500 Sweet Spot)</label>
              <input className="input" type="number" value={totalGigs} onChange={(e) => setTotalGigs(Number(e.target.value))} />
            </div>
            <div>
              <label className="field-label">Online Sellers</label>
              <input className="input" type="number" value={onlineSellers} onChange={(e) => setOnlineSellers(Number(e.target.value))} />
            </div>
          </div>
          <label className="field-label" style={{ marginTop: 10 }}>Competitor Cards JSON</label>
          <textarea className="textarea" style={{ minHeight: 90 }} value={rawJson} onChange={(e) => setRawJson(e.target.value)} />
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 10 }}>
            <button type="button" className="btn btn-primary" onClick={handleIngest}>
              Run Competitor Gap Analysis
            </button>
            {status && <span style={{ fontSize: 12.5, color: 'var(--accent-strong)' }}>{status}</span>}
          </div>
        </div>
      </div>

      {/* Selected Keyword Gap Benchmark Cards */}
      {selectedKw?.gapReport && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <strong>Market Gap Report: &ldquo;{selectedKw.keyword}&rdquo;</strong>
            <span className={`badge ${selectedKw.evaluation.verdict === 'sweet_spot' ? 'badge-pass' : 'badge-warn'}`}>
              {selectedKw.evaluation.verdict} ({selectedKw.evaluation.winnabilityScore}/100)
            </span>
          </div>
          <div className="grid-4">
            <div className="card">
              <div className="kpi-label">Median Starting Price</div>
              <div className="kpi-value">${selectedKw.gapReport.medianStartingPriceUsd ?? '—'}</div>
            </div>
            <div className="card">
              <div className="kpi-label">Avg Delivery Days</div>
              <div className="kpi-value">{selectedKw.gapReport.avgDeliveryDays ?? '—'}d</div>
            </div>
            <div className="card">
              <div className="kpi-label">0–2 Review Page-1 Winners</div>
              <div className="kpi-value">{selectedKw.gapReport.lowReviewWinnersCount}</div>
            </div>
            <div className="card">
              <div className="kpi-label">Total Orders in Queue</div>
              <div className="kpi-value">{selectedKw.gapReport.totalOrdersInQueue}</div>
            </div>
          </div>
          <p style={{ fontSize: 13, margin: '12px 0 6px' }}>
            <strong>Positioning Recommendation:</strong> {selectedKw.gapReport.recommendedPositioning}
          </p>
          <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
            <strong>Top Page-1 Tags:</strong>{' '}
            {selectedKw.gapReport.topTags.map((x) => `${x.tag} (${x.frequency})`).join(' · ') || 'None'}
          </div>
        </div>
      )}

      {/* Accessible Responsive Keyword Lab Table */}
      <div className="card">
        <div tabIndex={0} role="region" aria-labelledby="kw-table-caption" className="table-wrapper">
          <table className="data-table">
            <caption id="kw-table-caption" style={{ textAlign: 'start', fontWeight: 700, padding: '10px 12px' }}>
              Keyword Lab & Competitor Winnability Tracker ({props.keywords.length})
            </caption>
            <thead>
              <tr>
                <th>Keyword</th>
                <th>Skill</th>
                <th>Total Gigs</th>
                <th>Winnability</th>
                <th>Verdict</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {props.keywords.length === 0 ? (
                <tr>
                  <td colSpan={6} data-label="Info" style={{ color: 'var(--text-muted)' }}>
                    No keywords analyzed yet. Click &ldquo;Run Competitor Gap Analysis&rdquo; above to add your first benchmark.
                  </td>
                </tr>
              ) : (
                props.keywords.map((kw) => (
                  <tr key={kw.id}>
                    <th>{kw.keyword}</th>
                    <td data-label="Skill">{kw.skillCategory}</td>
                    <td data-label="Total Gigs">{kw.totalGigs}</td>
                    <td data-label="Winnability">{kw.evaluation.winnabilityScore}/100</td>
                    <td data-label="Verdict">
                      <span className={`badge ${kw.evaluation.verdict === 'sweet_spot' ? 'badge-pass' : 'badge-warn'}`}>
                        {kw.evaluation.verdict}
                      </span>
                    </td>
                    <td data-label="Action">
                      <button type="button" className="btn btn-sm" onClick={() => setSelectedKwId(kw.id)}>
                        View Gap
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
