import { useState } from 'react';
import {
  recordAnalyticsOnBackend,
  runAuditNow,
  type ApiGigRecord,
  type DailyReportPayload
} from '../api/client.js';
import { t, type UiLang } from '../i18n/translations.js';

export function ReportsAndAlertsPage(props: {
  lang: UiLang;
  gigs: ApiGigRecord[];
  report: DailyReportPayload | null;
  onRefresh: () => Promise<void>;
}) {
  const [selectedGigId, setSelectedGigId] = useState(props.gigs[0]?.id ?? '');
  const [impressions, setImpressions] = useState(250);
  const [clicks, setClicks] = useState(5);
  const [orders, setOrders] = useState(0);
  const [statusMsg, setStatusMsg] = useState('');

  const handleLogAnalytics = async () => {
    if (!selectedGigId) {
      setStatusMsg('Create or select a gig first in Gig Studio.');
      return;
    }
    try {
      const res = await recordAnalyticsOnBackend(selectedGigId, {
        impressions: Number(impressions),
        clicks: Number(clicks),
        orders: Number(orders)
      });
      await props.onRefresh();
      setStatusMsg(`Recorded snapshot — Diagnosis: ${res.diagnosis.signal}`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : String(err));
    }
  };

  const handleRunAudit = async () => {
    setStatusMsg('Running 24/7 audit & IMAP inbox check...');
    try {
      const res = await runAuditNow(true);
      await props.onRefresh();
      setStatusMsg(`Audit finished: ${JSON.stringify(res.summary)}`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <strong>Log Daily Analytics & Trigger 7–15 Day Diagnosis</strong>
          <button type="button" className="btn btn-primary btn-sm" onClick={handleRunAudit}>
            {t(props.lang, 'runAuditNow')}
          </button>
        </div>
        <div className="grid-4">
          <div>
            <label className="field-label">Select Gig</label>
            <select
              className="select"
              value={selectedGigId}
              onChange={(e) => setSelectedGigId(e.target.value)}
            >
              <option value="">Select a gig...</option>
              {props.gigs.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.subSkillName} (v{g.currentVersionNumber})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="field-label">Impressions</label>
            <input className="input" type="number" value={impressions} onChange={(e) => setImpressions(Number(e.target.value))} />
          </div>
          <div>
            <label className="field-label">Clicks</label>
            <input className="input" type="number" value={clicks} onChange={(e) => setClicks(Number(e.target.value))} />
          </div>
          <div>
            <label className="field-label">Orders</label>
            <input className="input" type="number" value={orders} onChange={(e) => setOrders(Number(e.target.value))} />
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 12 }}>
          <button type="button" className="btn" onClick={handleLogAnalytics}>
            Save Snapshot & Diagnose
          </button>
          {statusMsg && <span style={{ fontSize: 12.5, color: 'var(--accent-strong)' }}>{statusMsg}</span>}
        </div>
      </div>

      {/* Daily SEO & Competitor Comparison Report Table */}
      <div className="card">
        <div tabIndex={0} role="region" aria-labelledby="daily-report-caption" className="table-wrapper">
          <table className="data-table">
            <caption id="daily-report-caption" style={{ textAlign: 'start', fontWeight: 700, padding: '10px 12px' }}>
              Daily SEO Score & Gig vs Competitor Report
            </caption>
            <thead>
              <tr>
                <th>Gig</th>
                <th>Skill</th>
                <th>SEO Score</th>
                <th>Impressions / CTR</th>
                <th>Competitor Median</th>
                <th>Rotation Status</th>
              </tr>
            </thead>
            <tbody>
              {(props.report?.gigs ?? []).length === 0 ? (
                <tr>
                  <td colSpan={6} data-label="Info" style={{ color: 'var(--text-muted)' }}>
                    No gig reports yet. Save a gig in Gig Studio to see daily SEO & competitor benchmarks.
                  </td>
                </tr>
              ) : (
                props.report!.gigs.map((g) => (
                  <tr key={g.id}>
                    <th>{g.subSkillName}</th>
                    <td data-label="Skill">{g.skillCategory}</td>
                    <td data-label="SEO Score">
                      <span className={`badge ${g.seoScore >= 80 ? 'badge-pass' : 'badge-warn'}`}>
                        {g.seoScore}/100 ({g.seoGrade})
                      </span>
                    </td>
                    <td data-label="Impressions / CTR">
                      {g.latestAnalytics
                        ? `${g.latestAnalytics.impressions} imp (${g.latestAnalytics.ctrPct}% CTR)`
                        : 'No snapshot'}
                    </td>
                    <td data-label="Competitor Median">
                      {g.competitorBenchmark?.medianStartingPriceUsd
                        ? `$${g.competitorBenchmark.medianStartingPriceUsd} · ${g.competitorBenchmark.avgDeliveryDays ?? '?'}d`
                        : '—'}
                    </td>
                    <td data-label="Rotation Status">
                      {g.diagnosis?.signal ?? g.status}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 24/7 Fiverr Buyer Inbox Events (Gmail IMAP) */}
      <div className="card">
        <strong style={{ display: 'block', marginBottom: 8 }}>
          24/7 Fiverr Buyer Message & Order Events (Gmail IMAP Watcher)
        </strong>
        {(props.report?.inboxEvents ?? []).length === 0 ? (
          <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>
            No unseen Fiverr buyer emails logged yet. When a Fiverr message email arrives in your Gmail, the 24/7 IMAP watcher records it here and alerts your Email / WhatsApp.
          </p>
        ) : (
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13 }}>
            {props.report!.inboxEvents.map((ev) => (
              <li key={ev.id} style={{ marginBottom: 8 }}>
                <strong>[{ev.eventType}] {ev.buyerUsername}:</strong> {ev.subject} — {ev.snippet}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
