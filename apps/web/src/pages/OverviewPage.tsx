import type { ApiGigRecord, DailyReportPayload } from '../api/client.js';
import { t, type UiLang } from '../i18n/translations.js';

export function OverviewPage(props: {
  lang: UiLang;
  gigs: ApiGigRecord[];
  report: DailyReportPayload | null;
  activeSkill: string;
  onNavigate: (page: 'gig' | 'competitors' | 'reports' | 'launch') => void;
}) {
  const activeCount = props.gigs.filter((g) => g.status !== 'archived').length;
  const avgScore =
    props.gigs.length > 0
      ? Math.round(
          props.gigs.reduce((sum, g) => sum + (g.versions[g.versions.length - 1]?.audit.score ?? 0), 0) /
            props.gigs.length
        )
      : 0;

  const slots: Array<{ key: ApiGigRecord['slotRole']; label: string }> = [
    { key: 'core_1', label: t(props.lang, 'slot1') },
    { key: 'core_2', label: t(props.lang, 'slot2') },
    { key: 'core_3', label: t(props.lang, 'slot3') },
    { key: 'reserve_4', label: t(props.lang, 'slot4') }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <div className="grid-4">
        <div className="card">
          <div className="kpi-label">{t(props.lang, 'totalGigs')}</div>
          <div className="kpi-value">{activeCount} / 4</div>
        </div>
        <div className="card">
          <div className="kpi-label">{t(props.lang, 'avgSeoScore')}</div>
          <div className="kpi-value">{avgScore}%</div>
        </div>
        <div className="card">
          <div className="kpi-label">{t(props.lang, 'keywordsTracked')}</div>
          <div className="kpi-value">{props.report?.keywords.length ?? 0}</div>
        </div>
        <div className="card">
          <div className="kpi-label">{t(props.lang, 'openAlerts')}</div>
          <div className="kpi-value">{props.report?.openAlerts.length ?? 0}</div>
        </div>
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <div>
            <strong>{t(props.lang, 'capacityTitle')}</strong>
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
              {t(props.lang, 'activeSkillFocus')}: <strong>{props.activeSkill}</strong> ({t(props.lang, 'newSellerStrategy')})
            </div>
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => props.onNavigate('gig')}>
            {t(props.lang, 'openGigStudio')}
          </button>
        </div>

        <div className="slot-bar">
          {slots.map((slot) => {
            const gig = props.gigs.find((g) => g.slotRole === slot.key && g.status !== 'archived');
            const latest = gig?.versions[gig.versions.length - 1];
            return (
              <div key={slot.key} className={`slot-pill ${gig ? 'filled' : ''}`}>
                <div style={{ fontSize: 11.5, fontWeight: 700 }}>{slot.label}</div>
                {gig && latest ? (
                  <>
                    <div style={{ fontSize: 13, fontWeight: 600, marginTop: 4 }}>{gig.subSkillName}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                      SEO: {latest.audit.score}/100 ({latest.audit.grade})
                    </div>
                  </>
                ) : (
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                    {slot.key === 'reserve_4' ? t(props.lang, 'reserveHint') : t(props.lang, 'emptySlot')}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <strong>{t(props.lang, 'openAlertsTitle')}</strong>
            <button type="button" className="btn btn-sm" onClick={() => props.onNavigate('reports')}>
              {t(props.lang, 'viewAll')}
            </button>
          </div>
          {(props.report?.openAlerts ?? []).length === 0 ? (
            <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>
              {t(props.lang, 'noAlertsText')}
            </p>
          ) : (
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13 }}>
              {props.report!.openAlerts.slice(0, 5).map((a) => (
                <li key={a.id} style={{ marginBottom: 6 }}>
                  <strong>{a.title}:</strong> {a.message}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <strong>{t(props.lang, 'quickActions')}</strong>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button type="button" className="btn btn-primary" onClick={() => props.onNavigate('gig')}>
              {t(props.lang, 'draftOptimizeGig')}
            </button>
            <button type="button" className="btn" onClick={() => props.onNavigate('competitors')}>
              {t(props.lang, 'analyzeCompetitors')}
            </button>
            <button type="button" className="btn" onClick={() => props.onNavigate('launch')}>
              {t(props.lang, 'accountThumbnailAudit')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
