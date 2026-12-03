import { useEffect, useState } from 'react';
import {
  exportFullBackupJson,
  fetchSettingsStatus,
  getApiBaseUrl,
  getSavedApifyActor,
  getSavedApifyToken,
  getSavedGeminiKey,
  saveNotificationSettings,
  sendTestEmailAlert,
  sendTestWhatsAppAlert,
  setApiBaseUrl,
  setSavedApifyActor,
  setSavedApifyToken,
  setSavedGeminiKey,
  type NotificationSettings
} from '../api/client.js';
import { t, type UiLang } from '../i18n/translations.js';

type ColorSchemePref = 'light dark' | 'light' | 'dark';

export function SettingsPage(props: {
  lang: UiLang;
  onChangeLang: (lang: UiLang) => void;
}) {
  const [apiUrl, setApiUrl] = useState(getApiBaseUrl());
  const [geminiKey, setGeminiKey] = useState(getSavedGeminiKey());
  const [apifyToken, setApifyToken] = useState(getSavedApifyToken());
  const [apifyActor, setApifyActor] = useState(getSavedApifyActor());
  const [serverApifyReady, setServerApifyReady] = useState(false);
  const [scheme, setScheme] = useState<ColorSchemePref>(() => {
    try {
      const saved = localStorage.getItem('fps-color-scheme');
      return saved === 'light' || saved === 'dark' ? saved : 'light dark';
    } catch {
      return 'light dark';
    }
  });
  const [settings, setSettings] = useState<NotificationSettings>({
    emailEnabled: true,
    alertEmail: '',
    whatsappEnabled: false,
    whatsappPhone: '',
    whatsappProvider: 'meta_cloud_api',
    seoDropThreshold: 10,
    ctrDropThreshold: 1.0
  });
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    fetchSettingsStatus().then((res) => {
      if (!res) return;
      setSettings(res.settings);
      setServerApifyReady(Boolean(res.apifyConfigured));
      if (!localStorage.getItem('fps-apify-actor') && res.apifyDefaultActor) {
        setApifyActor(res.apifyDefaultActor);
      }
    });
  }, []);

  const applyColorScheme = (next: ColorSchemePref) => {
    setScheme(next);
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.setAttribute('content', next);
    try {
      if (next === 'light dark') {
        localStorage.removeItem('fps-color-scheme');
      } else {
        localStorage.setItem('fps-color-scheme', next);
      }
    } catch {
      // ignore
    }
  };

  const handleSaveAll = async () => {
    setApiBaseUrl(apiUrl);
    setSavedGeminiKey(geminiKey);
    setSavedApifyToken(apifyToken);
    setSavedApifyActor(apifyActor);
    try {
      await saveNotificationSettings(settings);
      setFeedback('Settings saved cleanly.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : String(err));
    }
  };

  const handleExport = async () => {
    try {
      const data = await exportFullBackupJson();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `fiverr-pro-studio-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="grid-2">
        <div className="card">
          <strong style={{ display: 'block', marginBottom: 12 }}>Appearance & Bilingual UI</strong>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <label className="field-label">Language / ভাষা</label>
              <select
                className="select"
                value={props.lang}
                onChange={(e) => props.onChangeLang(e.target.value as UiLang)}
              >
                <option value="en">English (EN)</option>
                <option value="bn">বাংলা (BN)</option>
              </select>
            </div>
            <div>
              <label className="field-label">Color Scheme (Follows OS by Default)</label>
              <select
                className="select"
                value={scheme}
                onChange={(e) => applyColorScheme(e.target.value as ColorSchemePref)}
              >
                <option value="light dark">System Default</option>
                <option value="light">Light Mode</option>
                <option value="dark">Dark Mode</option>
              </select>
            </div>
            <div>
              <label className="field-label">Backend Repository API URL</label>
              <input className="input" value={apiUrl} onChange={(e) => setApiUrl(e.target.value)} />
            </div>
            <div>
              <label className="field-label">Optional Google AI Studio Gemini Key (stored locally in browser)</label>
              <input
                className="input"
                type="password"
                placeholder="Paste Google AI Studio key if overriding server key"
                value={geminiKey}
                onChange={(e) => setGeminiKey(e.target.value)}
              />
            </div>
            <div>
              <label className="field-label">
                Apify API Token (Free $5/mo tier — stored only in your browser){' '}
                <span className={`badge ${apifyToken || serverApifyReady ? 'badge-pass' : ''}`}>
                  {apifyToken ? 'Browser Token Set' : serverApifyReady ? 'Server Env Set' : 'Not Set'}
                </span>
              </label>
              <input
                className="input"
                type="password"
                placeholder="apify_api_..."
                value={apifyToken}
                onChange={(e) => setApifyToken(e.target.value)}
              />
            </div>
            <div>
              <label className="field-label">Default Apify Fiverr Actor</label>
              <select className="select" value={apifyActor} onChange={(e) => setApifyActor(e.target.value)}>
                <option value="automation-lab/fiverr-scraper">
                  automation-lab/fiverr-scraper ($2.00/1k · ★5.0 · Best Value)
                </option>
                <option value="datascoutlab/fiverr-scraper">
                  datascoutlab/fiverr-scraper ($10.00/1k · Includes totalGigsAvailable)
                </option>
                <option value="memo23/fiverr-scraper">memo23/fiverr-scraper ($1.70/1k · ★4.9)</option>
                <option value="piotrv1001/fiverr-listings-scraper">
                  piotrv1001/fiverr-listings-scraper ($1.50/1k · ★5.0)
                </option>
              </select>
            </div>
          </div>
        </div>

        <div className="card">
          <strong style={{ display: 'block', marginBottom: 12 }}>24/7 Email & WhatsApp Alert Settings</strong>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <label style={{ fontSize: 13 }}>
              <input
                type="checkbox"
                checked={settings.emailEnabled}
                onChange={(e) => setSettings({ ...settings, emailEnabled: e.target.checked })}
              />{' '}
              Enable Gmail SMTP Rank-Drop & Daily Alerts
            </label>
            <input
              className="input"
              placeholder="Alert recipient email"
              value={settings.alertEmail}
              onChange={(e) => setSettings({ ...settings, alertEmail: e.target.value })}
            />

            <label style={{ fontSize: 13, marginTop: 4 }}>
              <input
                type="checkbox"
                checked={settings.whatsappEnabled}
                onChange={(e) => setSettings({ ...settings, whatsappEnabled: e.target.checked })}
              />{' '}
              Enable WhatsApp Alerts
            </label>
            <div className="grid-2">
              <input
                className="input"
                placeholder="+880..."
                value={settings.whatsappPhone}
                onChange={(e) => setSettings({ ...settings, whatsappPhone: e.target.value })}
              />
              <select
                className="select"
                value={settings.whatsappProvider}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    whatsappProvider: e.target.value as NotificationSettings['whatsappProvider']
                  })
                }
              >
                <option value="meta_cloud_api">Meta WhatsApp Cloud API</option>
                <option value="callmebot">CallMeBot (Free Personal Test)</option>
                <option value="webhook">Custom Webhook</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className="card" style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
        <button type="button" className="btn btn-primary" onClick={handleSaveAll}>
          {t(props.lang, 'saveSettings')}
        </button>
        <button
          type="button"
          className="btn"
          onClick={async () => {
            try {
              const res = await sendTestEmailAlert();
              setFeedback(res.sent ? `Test email sent (${res.messageId})` : `Email error: ${res.error}`);
            } catch (err) {
              setFeedback(err instanceof Error ? err.message : String(err));
            }
          }}
        >
          {t(props.lang, 'testEmailBtn')}
        </button>
        <button
          type="button"
          className="btn"
          onClick={async () => {
            try {
              const res = await sendTestWhatsAppAlert();
              setFeedback(res.sent ? `WhatsApp test sent (${res.provider})` : `WhatsApp note: ${res.error}`);
            } catch (err) {
              setFeedback(err instanceof Error ? err.message : String(err));
            }
          }}
        >
          {t(props.lang, 'testWaBtn')}
        </button>
        <button type="button" className="btn" onClick={handleExport}>
          {t(props.lang, 'exportBackup')}
        </button>
        {feedback && <span style={{ fontSize: 12.5, color: 'var(--accent-strong)' }}>{feedback}</span>}
      </div>
    </div>
  );
}
