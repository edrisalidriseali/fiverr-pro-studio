import { useCallback, useEffect, useState } from 'react';
import {
  checkBackendHealth,
  createCustomSkill,
  fetchDailyReport,
  fetchGigs,
  fetchSkills,
  type ApiGigRecord,
  type DailyReportPayload
} from './api/client.js';
import type { SkillPreset } from '@fiverr-pro-studio/seo-engine';
import { t, type UiLang } from './i18n/translations.js';
import { OverviewPage } from './pages/OverviewPage.js';
import { GigStudioPage } from './pages/GigStudioPage.js';
import { CompetitorsPage } from './pages/CompetitorsPage.js';
import { ReportsAndAlertsPage } from './pages/ReportsAndAlertsPage.js';
import { LaunchAndAuditPage } from './pages/LaunchAndAuditPage.js';
import { SettingsPage } from './pages/SettingsPage.js';

type PageId = 'overview' | 'gig' | 'competitors' | 'reports' | 'launch' | 'settings';

export function App() {
  const [lang, setLang] = useState<UiLang>('en');
  const [page, setPage] = useState<PageId>('overview');
  const [online, setOnline] = useState(false);
  const [skills, setSkills] = useState<SkillPreset[]>([]);
  const [activeSkill, setActiveSkill] = useState('web-development');
  const [gigs, setGigs] = useState<ApiGigRecord[]>([]);
  const [report, setReport] = useState<DailyReportPayload | null>(null);

  const refreshAll = useCallback(async () => {
    const [isUp, skillRes, gigsList, daily] = await Promise.all([
      checkBackendHealth(),
      fetchSkills(),
      fetchGigs(),
      fetchDailyReport()
    ]);
    setOnline(isUp);
    setSkills([...skillRes.builtInPresets, ...skillRes.customSkills]);
    setGigs(gigsList);
    setReport(daily);
  }, []);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const handleAddCustomSkill = async (name: string) => {
    const created = await createCustomSkill(name);
    setSkills((prev) => (prev.some((s) => s.id === created.id) ? prev : [...prev, created]));
    setActiveSkill(created.id);
  };

  const navItems: Array<{ id: PageId; label: string }> = [
    { id: 'overview', label: t(lang, 'navOverview') },
    { id: 'gig', label: t(lang, 'navGigStudio') },
    { id: 'competitors', label: t(lang, 'navCompetitors') },
    { id: 'reports', label: t(lang, 'navDailyReports') },
    { id: 'launch', label: t(lang, 'navLaunchAudit') },
    { id: 'settings', label: t(lang, 'navSettings') }
  ];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">FP</div>
          <div>
            <div className="brand-title">Fiverr Pro Studio</div>
            <div className="brand-sub">{t(lang, 'brandSub')}</div>
          </div>
        </div>

        <nav className="nav-list" aria-label="Main navigation">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className="nav-btn"
              aria-current={page === item.id ? 'page' : undefined}
              onClick={() => setPage(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div style={{ marginTop: 'auto', padding: '10px 8px', fontSize: 12 }}>
          <span className={`badge ${online ? 'badge-pass' : 'badge-warn'}`}>
            {online ? t(lang, 'backendOnline') : t(lang, 'backendOffline')}
          </span>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <h1 className="page-title">{navItems.find((n) => n.id === page)?.label}</h1>
          <div className="toolbar-actions">
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                const meta = document.querySelector('meta[name="color-scheme"]');
                const cur = meta?.getAttribute('content') ?? 'light dark';
                const next = cur === 'dark' ? 'light' : cur === 'light' ? 'light dark' : 'dark';
                if (meta) meta.setAttribute('content', next);
                try {
                  if (next === 'light dark') localStorage.removeItem('fps-color-scheme');
                  else localStorage.setItem('fps-color-scheme', next);
                } catch {
                  // ignore
                }
              }}
            >
              Theme
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setLang((prev) => (prev === 'en' ? 'bn' : 'en'))}
            >
              {lang === 'en' ? 'বাংলা' : 'English'}
            </button>
            <button type="button" className="btn btn-sm" onClick={refreshAll}>
              {t(lang, 'refresh')}
            </button>
          </div>
        </header>

        {page === 'overview' && (
          <OverviewPage
            lang={lang}
            gigs={gigs}
            report={report}
            activeSkill={activeSkill}
            onNavigate={setPage}
          />
        )}
        {page === 'gig' && (
          <GigStudioPage
            lang={lang}
            skills={skills}
            activeSkill={activeSkill}
            onChangeSkill={setActiveSkill}
            onAddCustomSkill={handleAddCustomSkill}
            gigs={gigs}
            keywords={report?.keywords ?? []}
            onRefresh={refreshAll}
          />
        )}
        {page === 'competitors' && (
          <CompetitorsPage
            lang={lang}
            activeSkill={activeSkill}
            keywords={report?.keywords ?? []}
            onRefresh={refreshAll}
          />
        )}
        {page === 'reports' && (
          <ReportsAndAlertsPage
            lang={lang}
            gigs={gigs}
            report={report}
            onRefresh={refreshAll}
          />
        )}
        {page === 'launch' && <LaunchAndAuditPage />}
        {page === 'settings' && <SettingsPage lang={lang} onChangeLang={setLang} />}
      </main>
    </div>
  );
}
