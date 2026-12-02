import { useMemo, useState } from 'react';
import type { GigDraftInput, SkillPreset, SubNicheAngle } from '@fiverr-pro-studio/seo-engine';
import {
  addGigVersionOnBackend,
  auditGigSeo,
  createGigOnBackend,
  deleteGigOnBackend,
  optimizeGigOnBackend,
  recommendTags,
  type ApiGigRecord,
  type ApiKeywordRecord
} from '../api/client.js';
import { CopyButton } from '../components/CopyButton.js';
import { t, type UiLang } from '../i18n/translations.js';

const DEFAULT_DRAFT: GigDraftInput = {
  skillCategory: 'web-development',
  subSkillName: 'Next.js Landing Page',
  subNicheAngle: 'service_plus_platform',
  title: 'I will build a fast responsive nextjs landing page for SaaS',
  primaryKeyword: 'nextjs landing page',
  tags: [
    'nextjs landing page',
    'nextjs developer',
    'saas landing page',
    'react landing page',
    'tailwind website'
  ],
  description:
    'Need a high-converting nextjs landing page that loads rapidly and turns SaaS visitors into booked demos? Slow, cluttered templates hurt conversion rates, waste ad spend, and hold back search visibility.\n\n' +
    'With hands-on production experience building modern SaaS storefronts, waitlists, and B2B product launches, I design and engineer clean web interfaces tailored to how real buyers evaluate trust within seconds.\n\n' +
    'Why founders choose this nextjs landing page workflow:\n' +
    '- Focused discovery review aligning your offer, headline hierarchy, social proof, and pricing clarity before writing code\n' +
    '- Clean modular React architecture built with strict responsive styling across desktop, tablet, and mobile breakpoints\n' +
    '- Core Web Vitals optimization, lightweight media delivery, clean semantic headings, and fast first-contentful paint\n' +
    '- Conversion-tested hero messaging, comparison tables, FAQ accordions, and frictionless lead-capture forms\n' +
    '- Analytics integration, OpenGraph metadata, clean repository structure, and thorough cross-browser quality verification\n\n' +
    'Every tier includes clear milestone progress previews so you never wait blindly for final delivery. Whether you need an MVP validation single-pager, a full multi-section SaaS launch funnel, or a complete multi-page marketing site with CMS integration, each section is crafted to read clearly and convert consistently.\n\n' +
    'You also receive well-organized source files, deployment readiness checks, and concise handoff documentation so your team can update copy or launch campaigns effortlessly.\n\n' +
    'Message me before ordering to scope your nextjs landing page timeline, goals, and deliverables cleanly.',
  packages: [
    { tier: 'basic', title: 'Starter nextjs landing page', description: '1-section responsive hero + CTA', deliveryDays: 2, priceUsd: 50 },
    { tier: 'standard', title: 'Growth nextjs landing page', description: '5-section SaaS page + animations', deliveryDays: 4, priceUsd: 120 },
    { tier: 'premium', title: 'Pro nextjs landing page', description: 'Full site + CMS + speed tuning', deliveryDays: 7, priceUsd: 250 }
  ],
  hasGigVideo: true,
  hasPortfolioPdf: true
};

export function GigStudioPage(props: {
  lang: UiLang;
  skills: SkillPreset[];
  activeSkill: string;
  onChangeSkill: (skill: string) => void;
  onAddCustomSkill: (name: string) => Promise<void>;
  gigs: ApiGigRecord[];
  keywords: ApiKeywordRecord[];
  onRefresh: () => Promise<void>;
}) {
  const [selectedGigId, setSelectedGigId] = useState<string>(props.gigs[0]?.id ?? '');
  const [slotRole, setSlotRole] = useState<ApiGigRecord['slotRole']>('core_1');
  const [draft, setDraft] = useState<GigDraftInput>({ ...DEFAULT_DRAFT, skillCategory: props.activeSkill });
  const [customSkillInput, setCustomSkillInput] = useState('');
  const [busyMsg, setBusyMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [promoPosts, setPromoPosts] = useState<{ linkedinGroup: string; facebookCommunity: string } | null>(null);

  const selectedGig = props.gigs.find((g) => g.id === selectedGigId);
  const audit = useMemo(() => auditGigSeo(draft), [draft]);

  const loadGigIntoEditor = (gig: ApiGigRecord) => {
    setSelectedGigId(gig.id);
    setSlotRole(gig.slotRole);
    const latest = gig.versions[gig.versions.length - 1];
    if (latest) {
      setDraft({
        skillCategory: latest.skillCategory,
        subSkillName: latest.subSkillName,
        subNicheAngle: latest.subNicheAngle,
        title: latest.title,
        primaryKeyword: latest.primaryKeyword,
        tags: [...latest.tags],
        description: latest.description,
        packages: latest.packages.map((p) => ({ ...p })),
        hasGigVideo: latest.hasGigVideo,
        hasPortfolioPdf: latest.hasPortfolioPdf
      });
    }
  };

  const handleRecommendTags = () => {
    const matchedKw = props.keywords.find(
      (k) => k.keyword.toLowerCase() === draft.primaryKeyword.trim().toLowerCase()
    );
    const suggested = recommendTags({
      skillCategory: draft.skillCategory,
      primaryKeyword: draft.primaryKeyword,
      title: draft.title,
      competitors: matchedKw?.competitors
    });
    setDraft((prev) => ({ ...prev, tags: suggested }));
  };

  const handleSave = async () => {
    setErrorMsg('');
    setBusyMsg('Saving version to repository...');
    try {
      if (selectedGig) {
        await addGigVersionOnBackend(selectedGig.id, { ...draft, source: 'manual' });
      } else {
        const created = await createGigOnBackend({
          ...draft,
          slotRole,
          publishedAt: new Date().toISOString()
        });
        setSelectedGigId(created.id);
      }
      await props.onRefresh();
      setBusyMsg('Saved cleanly.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
      setBusyMsg('');
    }
  };

  const handleGeminiOptimize = async () => {
    setErrorMsg('');
    setBusyMsg('Optimizing & running 12-rule SEO checks...');
    try {
      let gigId = selectedGigId;
      if (!gigId) {
        const created = await createGigOnBackend({ ...draft, slotRole });
        gigId = created.id;
        setSelectedGigId(created.id);
      }
      const res = await optimizeGigOnBackend(gigId);
      setDraft((prev) => ({
        ...prev,
        title: res.optimized.title,
        primaryKeyword: res.optimized.primaryKeyword,
        tags: res.optimized.tags,
        description: res.optimized.description,
        packages: res.optimized.packages
      }));
      setPromoPosts(res.optimized.marketingPosts);
      await props.onRefresh();
      setBusyMsg(
        res.optimized.warning
          ? `Optimized via Built-in SEO Engine (${res.optimized.audit.score}/100). Note: ${res.optimized.warning}`
          : `Optimized with Gemini AI (${res.optimized.audit.score}/100) & saved new version.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
      setBusyMsg('');
    }
  };

  const handleDeleteGig = async () => {
    if (!selectedGig) return;
    setErrorMsg('');
    setBusyMsg('Deleting gig...');
    try {
      await deleteGigOnBackend(selectedGig.id);
      setSelectedGigId('');
      await props.onRefresh();
      setBusyMsg('Gig deleted.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
      setBusyMsg('');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Top Skill & Saved Gig Selector */}
      <div className="card">
        <div className="grid-3">
          <div>
            <label className="field-label">{t(props.lang, 'skillLabel')}</label>
            <select
              className="select"
              value={draft.skillCategory}
              onChange={(e) => {
                props.onChangeSkill(e.target.value);
                setDraft((d) => ({ ...d, skillCategory: e.target.value }));
              }}
            >
              {props.skills.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label} ({s.fiverrCategory})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="field-label">{t(props.lang, 'addCustomSkillLabel')}</label>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                className="input"
                placeholder={t(props.lang, 'customSkillPlaceholder')}
                value={customSkillInput}
                onChange={(e) => setCustomSkillInput(e.target.value)}
              />
              <button
                type="button"
                className="btn"
                onClick={async () => {
                  if (!customSkillInput.trim()) return;
                  await props.onAddCustomSkill(customSkillInput.trim());
                  setDraft((d) => ({ ...d, skillCategory: customSkillInput.trim() }));
                  setCustomSkillInput('');
                }}
              >
                {t(props.lang, 'addCustomSkill')}
              </button>
            </div>
          </div>
          <div>
            <label className="field-label">{t(props.lang, 'savedRepoGigs')} ({props.gigs.length})</label>
            <select
              className="select"
              value={selectedGigId}
              onChange={(e) => {
                const found = props.gigs.find((g) => g.id === e.target.value);
                if (found) loadGigIntoEditor(found);
                else setSelectedGigId('');
              }}
            >
              <option value="">+ New Draft</option>
              {props.gigs.map((g) => (
                <option key={g.id} value={g.id}>
                  [{g.slotRole}] {g.subSkillName} (v{g.currentVersionNumber})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid-3" style={{ marginTop: 12 }}>
          <div>
            <label className="field-label">{t(props.lang, 'primaryKeywordLabel')}</label>
            <input
              className="input"
              value={draft.primaryKeyword}
              onChange={(e) => setDraft({ ...draft, primaryKeyword: e.target.value })}
            />
          </div>
          <div>
            <label className="field-label">Sub-Niche Positioning Angle</label>
            <select
              className="select"
              value={draft.subNicheAngle ?? 'service_plus_platform'}
              onChange={(e) => setDraft({ ...draft, subNicheAngle: e.target.value as SubNicheAngle })}
            >
              <option value="service_plus_platform">Service + Specific Platform/Tool</option>
              <option value="micro_fix">Micro-Problem / Error Fix</option>
              <option value="bundled_deliverable">Bundled Niche Deliverable</option>
              <option value="custom_specialty">Custom Specialty</option>
            </select>
          </div>
          <div>
            <label className="field-label">3+1 Slot Role</label>
            <select
              className="select"
              value={slotRole}
              onChange={(e) => setSlotRole(e.target.value as ApiGigRecord['slotRole'])}
            >
              <option value="core_1">Core 1</option>
              <option value="core_2">Core 2</option>
              <option value="core_3">Core 3</option>
              <option value="reserve_4">Reserve 4 (Upsell Slot)</option>
            </select>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 14, alignItems: 'center' }}>
          <button type="button" className="btn btn-primary" onClick={handleGeminiOptimize}>
            {t(props.lang, 'optimizeGemini')}
          </button>
          <button type="button" className="btn" onClick={handleSave}>
            {t(props.lang, 'saveVersion')}
          </button>
          <button type="button" className="btn" onClick={handleRecommendTags}>
            {t(props.lang, 'autoTags')}
          </button>
          {selectedGig && (
            <button type="button" className="btn" style={{ color: 'var(--danger)' }} onClick={handleDeleteGig}>
              {t(props.lang, 'deleteGig')}
            </button>
          )}
          {busyMsg && <span style={{ fontSize: 12.5, color: 'var(--accent-strong)' }}>{busyMsg}</span>}
          {errorMsg && <span style={{ fontSize: 12.5, color: 'var(--danger)' }}>{errorMsg}</span>}
        </div>
      </div>

      {/* Live Score + Separate Copy-Ready Sections */}
      <div className="grid-2">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Separate Card 1: Title */}
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <strong>1. Gig Title ({draft.title.length}/80 chars)</strong>
              <CopyButton text={draft.title} lang={props.lang} />
            </div>
            <input
              className="input"
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            />
          </div>

          {/* Separate Card 2: 5 Tags */}
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <strong>2. 5 Search Tags (Max 20 chars & 3 words each)</strong>
              <CopyButton text={draft.tags.join(', ')} lang={props.lang} label={t(props.lang, 'copy5Tags')} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {[0, 1, 2, 3, 4].map((idx) => {
                const val = draft.tags[idx] ?? '';
                const ok = val.length > 0 && val.length <= 20 && val.split(/\s+/).length <= 3;
                return (
                  <div key={idx} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <input
                      className="input"
                      value={val}
                      placeholder={`Tag #${idx + 1}`}
                      onChange={(e) => {
                        const next = [...draft.tags];
                        next[idx] = e.target.value;
                        setDraft({ ...draft, tags: next });
                      }}
                    />
                    <span className={`badge ${ok ? 'badge-pass' : 'badge-warn'}`}>{val.length}/20</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Separate Card 3: Description */}
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <strong>3. Gig Description (Density: {audit.keywordDensityPct}%)</strong>
              <CopyButton text={draft.description} lang={props.lang} />
            </div>
            <textarea
              className="textarea"
              value={draft.description}
              onChange={(e) => setDraft({ ...draft, description: e.target.value })}
            />
            <div style={{ display: 'flex', gap: 16, marginTop: 10, fontSize: 13 }}>
              <label>
                <input
                  type="checkbox"
                  checked={draft.hasGigVideo}
                  onChange={(e) => setDraft({ ...draft, hasGigVideo: e.target.checked })}
                />{' '}
                Gig Video Uploaded (+40% visibility)
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={draft.hasPortfolioPdf}
                  onChange={(e) => setDraft({ ...draft, hasPortfolioPdf: e.target.checked })}
                />{' '}
                Portfolio PDF Attached
              </label>
            </div>
          </div>
        </div>

        {/* Right Column: Live 100-Pt SEO Audit + Separate Package Cards */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="card">
            <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 12 }}>
              <div className="score-ring">{audit.score}</div>
              <div>
                <div style={{ fontSize: 16, fontWeight: 700 }}>
                  Live SEO Audit — Grade {audit.grade} ({audit.score}/100)
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                  11 automated checks (100 pts) enforcing all 12 Fiverr course rules
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {audit.checks.map((c) => (
                <div
                  key={c.id}
                  style={{
                    padding: '8px 10px',
                    borderRadius: 8,
                    background: 'var(--surface-muted)',
                    fontSize: 12.5
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong>{c.label}</strong>
                    <span className={`badge badge-${c.severity}`}>
                      {c.pointsEarned}/{c.maxPoints}
                    </span>
                  </div>
                  <div style={{ color: 'var(--text-muted)', marginTop: 2 }}>{c.message}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Separate Card 4: 3-Tier Packages */}
          <div className="card">
            <strong style={{ display: 'block', marginBottom: 10 }}>4. Pricing Packages (Separate Copy Cards)</strong>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {draft.packages.map((pkg, i) => (
                <div
                  key={pkg.tier}
                  style={{ padding: 10, border: '1px solid var(--border)', borderRadius: 8 }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <strong style={{ textTransform: 'capitalize' }}>{pkg.tier} Tier</strong>
                    <CopyButton
                      text={`${pkg.title}\n${pkg.description}\nDelivery: ${pkg.deliveryDays}d | Price: $${pkg.priceUsd}`}
                      lang={props.lang}
                    />
                  </div>
                  <div className="grid-3">
                    <input
                      className="input"
                      value={pkg.title}
                      onChange={(e) => {
                        const next = [...draft.packages];
                        next[i] = { ...pkg, title: e.target.value };
                        setDraft({ ...draft, packages: next });
                      }}
                    />
                    <input
                      className="input"
                      type="number"
                      value={pkg.priceUsd}
                      onChange={(e) => {
                        const next = [...draft.packages];
                        next[i] = { ...pkg, priceUsd: Number(e.target.value) };
                        setDraft({ ...draft, packages: next });
                      }}
                    />
                    <input
                      className="input"
                      type="number"
                      value={pkg.deliveryDays}
                      onChange={(e) => {
                        const next = [...draft.packages];
                        next[i] = { ...pkg, deliveryDays: Number(e.target.value) };
                        setDraft({ ...draft, packages: next });
                      }}
                    />
                  </div>
                  <input
                    className="input"
                    style={{ marginTop: 6 }}
                    value={pkg.description}
                    onChange={(e) => {
                      const next = [...draft.packages];
                      next[i] = { ...pkg, description: e.target.value };
                      setDraft({ ...draft, packages: next });
                    }}
                  />
                </div>
              ))}
            </div>
          </div>

          {promoPosts && (
            <div className="card">
              <strong>Generated Benefit-Driven Launch Posts (Anti-Spam)</strong>
              <div style={{ marginTop: 8, fontSize: 12.5 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <strong>LinkedIn Group Post</strong>
                  <CopyButton text={promoPosts.linkedinGroup} lang={props.lang} />
                </div>
                <p style={{ margin: '4px 0 10px', color: 'var(--text-muted)' }}>{promoPosts.linkedinGroup}</p>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <strong>Facebook Community Post</strong>
                  <CopyButton text={promoPosts.facebookCommunity} lang={props.lang} />
                </div>
                <p style={{ margin: '4px 0 0', color: 'var(--text-muted)' }}>{promoPosts.facebookCommunity}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
