import { useEffect, useMemo, useState } from 'react';
import {
  extractKeywordsFromPaste,
  generateSubNicheKeywords,
  getApiBaseUrl,
  getSavedApifyActor,
  ingestCompetitorsOnBackend,
  resolveSkillPreset,
  startApifyResearch,
  syncApifyRun,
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
  const preset = useMemo(() => resolveSkillPreset(props.activeSkill), [props.activeSkill]);
  const [keyword, setKeyword] = useState(() => preset.subNicheExamples[0] ?? 'nextjs landing page');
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

  // Background Apify Research state (persisted runId so browser/PC can close mid-run)
  const [apifyBatchInput, setApifyBatchInput] = useState('');
  const [apifyActor, setApifyActor] = useState(getSavedApifyActor());
  const [maxGigsPerSearch, setMaxGigsPerSearch] = useState(24);
  const [includeGigDetails, setIncludeGigDetails] = useState(false);
  const [apifyRunId, setApifyRunId] = useState(() => {
    try {
      return localStorage.getItem('fps-apify-last-run') ?? '';
    } catch {
      return '';
    }
  });
  const [apifyRunKeywords, setApifyRunKeywords] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('fps-apify-last-kws');
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [apifyStatus, setApifyStatus] = useState('');
  const [apifyPolling, setApifyPolling] = useState(false);

  const parsedBatchKeywords = useMemo(() => extractKeywordsFromPaste(apifyBatchInput), [apifyBatchInput]);

  useEffect(() => {
    if (!apifyPolling || !apifyRunId) return;
    let cancelled = false;
    const timer = setInterval(async () => {
      if (cancelled) return;
      try {
        const res = await syncApifyRun({
          runId: apifyRunId,
          skillCategory: props.activeSkill,
          keywords: apifyRunKeywords
        });
        if (cancelled) return;
        if (res.status === 'SUCCEEDED') {
          setApifyPolling(false);
          await props.onRefresh();
          if (res.records[0]?.id) setSelectedKwId(res.records[0].id);
          setApifyStatus(
            `Completed: saved ${res.records.length} keyword reports from ${res.rawItemCount ?? 0} live listings.`
          );
        } else if (res.status === 'FAILED' || res.status === 'ABORTED' || res.status === 'TIMED-OUT') {
          setApifyPolling(false);
          setApifyStatus('Live market scan could not finish. Please retry in a moment.');
        } else {
          setApifyStatus(`Scanning live Fiverr market (${res.status})...`);
        }
      } catch (err) {
        if (!cancelled) {
          setApifyPolling(false);
          setApifyStatus(err instanceof Error ? err.message : String(err));
        }
      }
    }, 5000);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [apifyPolling, apifyRunId, apifyRunKeywords, props.activeSkill, props.onRefresh]);

  const handleStartApify = async () => {
    if (parsedBatchKeywords.length === 0) {
      setApifyStatus('Paste keywords or a keyword table first.');
      return;
    }
    setApifyStatus('Starting live market scan...');
    try {
      const started = await startApifyResearch({
        keywords: parsedBatchKeywords,
        actorId: apifyActor,
        maxGigsPerSearch,
        includeGigDetails
      });
      setApifyRunId(started.runId);
      setApifyRunKeywords(started.keywords);
      try {
        localStorage.setItem('fps-apify-last-run', started.runId);
        localStorage.setItem('fps-apify-last-kws', JSON.stringify(started.keywords));
      } catch {
        // ignore storage errors
      }
      setApifyPolling(true);
      setApifyStatus(`Scan started (${started.keywords.length} keywords). Checking live progress...`);
    } catch (err) {
      setApifyStatus(err instanceof Error ? err.message : String(err));
    }
  };

  const handleManualSyncApify = async () => {
    if (!apifyRunId) return;
    setApifyStatus('Checking live scan results...');
    try {
      const res = await syncApifyRun({
        runId: apifyRunId,
        skillCategory: props.activeSkill,
        keywords: apifyRunKeywords
      });
      if (res.status === 'SUCCEEDED') {
        setApifyPolling(false);
        await props.onRefresh();
        if (res.records[0]?.id) setSelectedKwId(res.records[0].id);
        setApifyStatus(
          `Synced ${res.records.length} keyword reports from ${res.rawItemCount ?? 0} live listings.`
        );
      } else {
        setApifyStatus(`Scan status: ${res.status}. Click Sync again shortly.`);
      }
    } catch (err) {
      setApifyStatus(err instanceof Error ? err.message : String(err));
    }
  };

  const bookmarkletHref = buildFiverrCaptureBookmarklet(getApiBaseUrl(), props.activeSkill);
  const selectedKw = props.keywords.find((k) => k.id === selectedKwId) ?? props.keywords[0];
  const subNicheCandidates = useMemo(
    () => generateSubNicheKeywords({ skillCategory: props.activeSkill, seedKeyword: keyword }),
    [props.activeSkill, keyword]
  );
  const pivotSuggestions = useMemo(() => {
    if (!selectedKw || selectedKw.evaluation.verdict !== 'too_competitive') return [];
    return generateSubNicheKeywords({
      skillCategory: selectedKw.skillCategory,
      seedKeyword: selectedKw.keyword
    }).slice(0, 8);
  }, [selectedKw]);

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
      {/* Batch Live Fiverr Market Scan */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <strong>Batch Live Market Scan</strong>
          <span className="badge badge-pass">Automated Live Fiverr Check</span>
        </div>
        <p style={{ fontSize: 12.5, color: 'var(--text-muted)', margin: '6px 0 10px' }}>
          Paste keywords or a spreadsheet table below to analyze live competition, pricing, and page-1 seller opportunities.
        </p>
        <textarea
          className="textarea"
          style={{ minHeight: 88 }}
          placeholder="Paste 1–20 buyer keywords or a table here..."
          value={apifyBatchInput}
          onChange={(e) => setApifyBatchInput(e.target.value)}
        />
        {parsedBatchKeywords.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
            <span style={{ fontSize: 12, fontWeight: 600 }}>Detected ({parsedBatchKeywords.length}):</span>
            {parsedBatchKeywords.slice(0, 12).map((kw) => (
              <span key={kw} className="badge">
                {kw}
              </span>
            ))}
            {parsedBatchKeywords.length > 12 && (
              <span className="badge">+{parsedBatchKeywords.length - 12} more</span>
            )}
          </div>
        )}
        <div className="grid-3" style={{ marginTop: 10 }}>
          <div>
            <label className="field-label">Search Engine Mode</label>
            <select className="select" value={apifyActor} onChange={(e) => setApifyActor(e.target.value)}>
              <option value="standard_page1">Standard Page-1 Scan</option>
              <option value="deep_market_summary">Full Market Summary (Exact Gig Count)</option>
              <option value="extended_catalog">Extended Listing Scan</option>
              <option value="compact_catalog">Compact Listing Scan</option>
            </select>
          </div>
          <div>
            <label className="field-label">Scan Depth</label>
            <select
              className="select"
              value={maxGigsPerSearch}
              onChange={(e) => setMaxGigsPerSearch(Number(e.target.value))}
            >
              <option value={12}>Quick (12 listings/kw)</option>
              <option value={24}>Standard (24 listings/kw)</option>
              <option value={48}>Full Page-1 (48 listings/kw)</option>
            </select>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', paddingBottom: 6 }}>
            <label style={{ fontSize: 12.5 }}>
              <input
                type="checkbox"
                checked={includeGigDetails}
                onChange={(e) => setIncludeGigDetails(e.target.checked)}
              />{' '}
              Extract Competitor Tags &amp; Packages
            </label>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', marginTop: 12 }}>
          <button type="button" className="btn btn-primary" onClick={handleStartApify}>
            Start Market Scan ({parsedBatchKeywords.length})
          </button>
          {apifyRunId && (
            <button type="button" className="btn" onClick={handleManualSyncApify}>
              Sync Results
            </button>
          )}
          <button
            type="button"
            className="btn"
            onClick={() => setApifyBatchInput(subNicheCandidates.map((c) => c.keyword).join('\n'))}
          >
            Load {subNicheCandidates.length} Niche Ideas
          </button>
          {apifyStatus && <span style={{ fontSize: 12.5, color: 'var(--accent-strong)' }}>{apifyStatus}</span>}
        </div>
      </div>

      <div className="grid-2">
        {/* Browser Quick Capture */}
        <div className="card">
          <strong>Browser Quick Capture</strong>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: '6px 0 12px' }}>
            Drag this button to Chrome&apos;s bookmarks bar. Click it while viewing any Fiverr search page to import Page-1 listings directly.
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

      {/* Suggested Sub-Niche Discovery */}
      <details className="card">
        <summary style={{ cursor: 'pointer', fontWeight: 700, fontSize: 13 }}>
          Starter Sub-Niche Ideas ({preset.label}) — {subNicheCandidates.length} Candidates
        </summary>
        <div style={{ fontSize: 12.5, color: 'var(--text-muted)', margin: '8px 0 10px' }}>
          Target: 500–3,500 gigs with new-seller (0–2 review) winners and active queue orders.
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {subNicheCandidates.map((c) => (
            <div
              key={c.keyword}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '4px 8px',
                borderRadius: 6,
                background: 'var(--surface-muted)',
                border: '1px solid var(--border)',
                fontSize: 12
              }}
            >
              <button
                type="button"
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text)',
                  cursor: 'pointer',
                  fontWeight: 600,
                  padding: 0
                }}
                onClick={() => setKeyword(c.keyword)}
              >
                {c.keyword}
              </button>
              <a
                href={c.fiverrSearchUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{ fontSize: 11, color: 'var(--accent-strong)', textDecoration: 'none' }}
              >
                Verify on Fiverr ↗
              </a>
            </div>
          ))}
        </div>
      </details>

      {/* Selected Keyword Gap Benchmark Cards */}
      {selectedKw?.gapReport && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <strong>Market Gap Report: &ldquo;{selectedKw.keyword}&rdquo;</strong>
            <span className={`badge ${selectedKw.evaluation.verdict === 'sweet_spot' ? 'badge-pass' : 'badge-warn'}`}>
              {selectedKw.evaluation.verdict} ({selectedKw.evaluation.winnabilityScore}/100)
            </span>
          </div>
          {pivotSuggestions.length > 0 && (
            <div
              style={{
                padding: 10,
                borderRadius: 8,
                marginBottom: 12,
                border: '1px solid var(--danger)',
                background: 'var(--surface-muted)',
                fontSize: 12.5
              }}
            >
              <strong style={{ color: 'var(--danger)' }}>
                High Competition ({selectedKw.totalGigs.toLocaleString()} gigs):
              </strong>{' '}
              Try narrowing to one of these specific long-tail angles instead:
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                {pivotSuggestions.map((p) => (
                  <a
                    key={p.keyword}
                    href={p.fiverrSearchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="badge"
                    style={{ textDecoration: 'none', border: '1px solid var(--border)' }}
                  >
                    {p.keyword} ↗
                  </a>
                ))}
              </div>
            </div>
          )}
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
