import { useState } from 'react';

const ACCOUNT_ITEMS = [
  'Full Name matches NID / Passport exactly',
  'Unique fresh email, phone number (SMS verified), and unique profile portrait photo',
  'Dedicated device & clean network/IP (no duplicate Fiverr seller accounts)',
  'Single cohesive skill niche across bio, skills (8–10 Expert), and all 4 gigs',
  'English set to Fluent + Experience set to Both online and offline',
  'Two-Factor Authentication (2FA) & Security Question enabled',
  'Completed Learn from Fiverr free course badge + Fiverr Portfolio PDF case studies'
];

const SEVEN_DAY_BOOST_ITEMS = [
  'Day 1: Share gig with buyer benefits in targeted LinkedIn groups & niche communities (zero spam)',
  'Days 2–3: Publish 2–3 complementary gigs (plus keep 4th Reserve slot for repeat-client upsells)',
  'Day 5: Display Learn from Fiverr badge on seller profile',
  'Day 7: Inspect Analytics (Impressions OK + Low Clicks -> fix Thumbnail; Zero Impressions -> fix Keywords)',
  'Daily Habit: Stay actively logged in 10–15 min for Online Sellers filter (NEVER use auto-refreshers)',
  'Days 10–15: Archive stalled dead gigs to Repo, delete & relaunch with improved sub-niche angle'
];

export function LaunchAndAuditPage() {
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [thumbUrl, setThumbUrl] = useState('');
  const [thumbFilename, setThumbFilename] = useState('');
  const [thumbHeadline, setThumbHeadline] = useState('Fast Next.js SaaS');

  const toggle = (key: string) => setChecked((prev) => ({ ...prev, [key]: !prev[key] }));

  const handleFileChange = (file?: File) => {
    if (!file) return;
    setThumbFilename(file.name);
    setThumbUrl(URL.createObjectURL(file));
  };

  const hasKeywordFilename = thumbFilename ? /^[a-z0-9-]+\.(png|jpg|jpeg|webp)$/i.test(thumbFilename) : false;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="grid-2">
        <div className="card">
          <strong style={{ display: 'block', marginBottom: 10 }}>
            Account Approval Pre-Flight Checklist (Videos 3, 6, 8)
          </strong>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13 }}>
            {ACCOUNT_ITEMS.map((item) => (
              <label key={item} style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                <input type="checkbox" checked={Boolean(checked[item])} onChange={() => toggle(item)} />
                <span>{item}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="card">
          <strong style={{ display: 'block', marginBottom: 10 }}>
            7-Day Gig Boost & Rotation Checklist (Videos 1, 5, 9, 10)
          </strong>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13 }}>
            {SEVEN_DAY_BOOST_ITEMS.map((item) => (
              <label key={item} style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                <input type="checkbox" checked={Boolean(checked[item])} onChange={() => toggle(item)} />
                <span>{item}</span>
              </label>
            ))}
          </div>
        </div>
      </div>

      {/* Thumbnail Visual Auditor */}
      <div className="card">
        <strong style={{ display: 'block', marginBottom: 8 }}>
          Thumbnail & Gig Image Visual Auditor (Mobile Card Preview)
        </strong>
        <div className="grid-2">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div>
              <label className="field-label">Upload Thumbnail Preview (Local Only)</label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleFileChange(e.target.files?.[0])}
              />
            </div>
            <div>
              <label className="field-label">Thumbnail Bold Headline Check (Recommended: 3–4 Words)</label>
              <input
                className="input"
                value={thumbHeadline}
                onChange={(e) => setThumbHeadline(e.target.value)}
              />
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
              <div>Filename SEO Check: {thumbFilename ? (hasKeywordFilename ? `Pass (${thumbFilename})` : `Rename "${thumbFilename}" to kebab-case-keyword.png`) : 'Upload an image to check filename'}</div>
              <div>Policy Check: Use a real human face, high contrast, NO Fiverr badges, NO contact info (WhatsApp/Email).</div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <div className="thumb-preview-card">
              {thumbUrl ? (
                <img src={thumbUrl} alt="Fiverr Gig Thumbnail Card Preview" />
              ) : (
                <div
                  style={{
                    aspectRatio: '16/10',
                    display: 'grid',
                    placeItems: 'center',
                    background: 'var(--surface-muted)',
                    fontWeight: 700,
                    padding: 16,
                    textAlign: 'center'
                  }}
                >
                  {thumbHeadline}
                </div>
              )}
              <div style={{ padding: 10, fontSize: 12.5 }}>
                <div style={{ fontWeight: 600 }}>Fiverr Mobile/Search Card Size (260px)</div>
                <div style={{ color: 'var(--text-muted)', marginTop: 2 }}>
                  Verify your bold text is legible without squinting.
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
