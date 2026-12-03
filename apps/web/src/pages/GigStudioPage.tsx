import { useEffect, useMemo, useState } from 'react';
import type { GigDraftInput, SkillPreset, SubNicheAngle } from '@fiverr-pro-studio/seo-engine';
import {
  addGigVersionOnBackend,
  auditGigSeo,
  buildEmptyDraftForSkill,
  buildStarterDraftForSkill,
  completeVerifiedPipeline,
  createGigOnBackend,
  deleteGigOnBackend,
  extractTagPool,
  generateSubNicheKeywords,
  optimizeGigOnBackend,
  recommendTags,
  startVerifiedPipeline,
  type ApiGigRecord,
  type ApiKeywordRecord,
  type VerifiedPipelineLongTail
} from '../api/client.js';
import { CopyButton } from '../components/CopyButton.js';
import { t, type UiLang } from '../i18n/translations.js';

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
  const [selectedGigId, setSelectedGigId] = useState<string>('');
  const [slotRole, setSlotRole] = useState<ApiGigRecord['slotRole']>('core_1');
  const [draft, setDraft] = useState<GigDraftInput>(() => buildEmptyDraftForSkill(props.activeSkill));
  const [customSkillInput, setCustomSkillInput] = useState('');
  const [busyMsg, setBusyMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [promoPosts, setPromoPosts] = useState<{ linkedinGroup: string; facebookCommunity: string } | null>(null);

  // Verified Live Fiverr Market Pipeline State
  const [seedKeyword, setSeedKeyword] = useState('');
  const [candidateCount, setCandidateCount] = useState(20);
  const [maxGigsPerSearch, setMaxGigsPerSearch] = useState(15);
  const [maxCompetitionGigs, setMaxCompetitionGigs] = useState(1000);
  const [pipelineRunId, setPipelineRunId] = useState('');
  const [pipelineCandidates, setPipelineCandidates] = useState<string[]>([]);
  const [pipelineShortTags, setPipelineShortTags] = useState<string[]>([]);
  const [pipelinePolling, setPipelinePolling] = useState(false);
  const [pipelineStatusMsg, setPipelineStatusMsg] = useState('');
  const [verifiedLongTail, setVerifiedLongTail] = useState<VerifiedPipelineLongTail[]>([]);
  const [rejectedCount, setRejectedCount] = useState(0);

  const selectedGig = props.gigs.find((g) => g.id === selectedGigId);
  const audit = useMemo(() => auditGigSeo(draft), [draft]);
  const activeSeedText = (seedKeyword.trim() || draft.primaryKeyword.trim());
  const keywordIdeas = useMemo(() => {
    if (!activeSeedText) return [];
    return generateSubNicheKeywords({ skillCategory: draft.skillCategory, seedKeyword: activeSeedText });
  }, [draft.skillCategory, activeSeedText]);
  const tagPool = useMemo(() => {
    if (!draft.primaryKeyword.trim() && pipelineShortTags.length === 0) return [];
    const matchedKw = props.keywords.find(
      (k) => k.keyword.toLowerCase() === draft.primaryKeyword.trim().toLowerCase()
    );
    const extracted = draft.primaryKeyword.trim()
      ? extractTagPool({
          skillCategory: draft.skillCategory,
          primaryKeyword: draft.primaryKeyword,
          title: draft.title,
          competitors: matchedKw?.competitors
        }, 18)
      : [];
    const merged = [...extracted];
    for (const tag of pipelineShortTags) {
      const clean = tag.trim().toLowerCase();
      if (clean && !merged.some((m) => m.tag === clean)) {
        merged.push({ tag: clean, score: 1 });
      }
    }
    return merged;
  }, [draft.skillCategory, draft.primaryKeyword, draft.title, props.keywords, pipelineShortTags]);

  const resetEditorToBlank = (skillCategory = draft.skillCategory) => {
    setSelectedGigId('');
    setDraft(buildEmptyDraftForSkill(skillCategory));
    setSeedKeyword('');
    setPipelineCandidates([]);
    setPipelineShortTags([]);
    setVerifiedLongTail([]);
    setRejectedCount(0);
    setPipelineStatusMsg('');
    setPromoPosts(null);
  };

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

  const stripQuotes = (s: string) => s.replace(/^['"“”‘’]+|['"“”‘’]+$/g, '').trim();

  const handleGeminiOptimize = async () => {
    setErrorMsg('');
    setBusyMsg('Optimizing gig copy & SEO...');
    const cleanedDraft: GigDraftInput = {
      ...draft,
      primaryKeyword: stripQuotes(draft.primaryKeyword)
    };
    try {
      let gigId = selectedGigId;
      if (!gigId) {
        const created = await createGigOnBackend({ ...cleanedDraft, slotRole });
        gigId = created.id;
        setSelectedGigId(created.id);
      }
      const res = await optimizeGigOnBackend(gigId, cleanedDraft);
      setDraft((prev) => ({
        ...prev,
        skillCategory: res.savedVersion?.skillCategory || prev.skillCategory,
        title: res.optimized.title,
        primaryKeyword: res.optimized.primaryKeyword,
        tags: res.optimized.tags,
        description: res.optimized.description,
        packages: res.optimized.packages
      }));
      setPromoPosts(res.optimized.marketingPosts);
      await props.onRefresh();
      setBusyMsg(`Gig optimized cleanly (${res.optimized.audit.score}/100) and saved.`);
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
      resetEditorToBlank(draft.skillCategory);
      await props.onRefresh();
      setBusyMsg('Gig deleted and editor cleared.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
      setBusyMsg('');
    }
  };

  useEffect(() => {
    if (!pipelinePolling || !pipelineRunId) return;
    let cancelled = false;
    const timer = setInterval(async () => {
      if (cancelled) return;
      try {
        const res = await completeVerifiedPipeline({
          runId: pipelineRunId,
          skillCategory: draft.skillCategory,
          seedKeyword,
          candidateKeywords: pipelineCandidates,
          candidateShortTags: pipelineShortTags,
          maxCompetitionGigs
        });
        if (cancelled) return;

        if (res.status === 'SUCCEEDED') {
          setPipelinePolling(false);
          const winners = res.verifiedLongTail ?? [];
          setVerifiedLongTail(winners);
          setRejectedCount((res.rejectedKeywords ?? []).length);
          await props.onRefresh();

          if (res.verifiedDraft) {
            setDraft((prev) => ({
              ...prev,
              title: res.verifiedDraft!.title,
              primaryKeyword: res.verifiedDraft!.primaryKeyword,
              tags: res.verifiedDraft!.tags,
              description: res.verifiedDraft!.description,
              packages: res.verifiedDraft!.packages
            }));
            setPromoPosts(res.verifiedDraft.marketingPosts);
            setPipelineStatusMsg(
              `Verified ${winners.length} winning keywords on Fiverr and generated your optimized gig.`
            );
          } else {
            setPipelineStatusMsg(
              res.warning || `Scan finished: ${(res.rejectedKeywords ?? []).length} high-competition keywords filtered out.`
            );
          }
        } else if (res.status === 'FAILED' || res.status === 'ABORTED' || res.status === 'TIMED-OUT') {
          setPipelinePolling(false);
          setErrorMsg('Live verification could not complete. Please retry or check engine settings.');
          setPipelineStatusMsg('');
        } else {
          setPipelineStatusMsg('Verifying keywords against live Fiverr market...');
        }
      } catch (err) {
        if (!cancelled) {
          setPipelinePolling(false);
          setErrorMsg(err instanceof Error ? err.message : String(err));
          setPipelineStatusMsg('');
        }
      }
    }, 5000);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [pipelinePolling, pipelineRunId, draft.skillCategory, seedKeyword, pipelineCandidates, pipelineShortTags, maxCompetitionGigs, props]);

  const handleStartVerifiedPipeline = async () => {
    setErrorMsg('');
    setVerifiedLongTail([]);
    setRejectedCount(0);
    setPipelineStatusMsg('Generating targeted keywords & launching live verification...');
    try {
      const started = await startVerifiedPipeline({
        skillCategory: draft.skillCategory,
        seedKeyword: stripQuotes(seedKeyword) || stripQuotes(draft.primaryKeyword),
        keywordCount: candidateCount,
        maxGigsPerSearch
      });
      setPipelineRunId(started.runId);
      setPipelineCandidates(started.candidateKeywords);
      setPipelineShortTags(started.candidateShortTags);
      setPipelinePolling(true);
      setPipelineStatusMsg(
        `Checking ${started.candidateKeywords.length} keyword candidates live on Fiverr...`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
      setPipelineStatusMsg('');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Top Skill & Saved Gig Selector */}
      <div className="card">
        <div className="grid-3">
          <div>
            <label className="field-label">{t(props.lang, 'skillLabel')} ({props.skills.length})</label>
            <select
              className="select"
              value={draft.skillCategory}
              onChange={(e) => {
                const nextSkill = e.target.value;
                props.onChangeSkill(nextSkill);
                if (!selectedGigId) {
                  resetEditorToBlank(nextSkill);
                } else {
                  setDraft((d) => ({ ...d, skillCategory: nextSkill }));
                }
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
                  const clean = customSkillInput.trim();
                  if (!clean) return;
                  await props.onAddCustomSkill(clean);
                  if (!selectedGigId) {
                    resetEditorToBlank(clean);
                  } else {
                    setDraft((d) => ({ ...d, skillCategory: clean }));
                  }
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
                else resetEditorToBlank(draft.skillCategory);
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
          <button
            type="button"
            className="btn"
            onClick={() => {
              setSelectedGigId('');
              setDraft(buildStarterDraftForSkill(draft.skillCategory));
              setBusyMsg(`Loaded 100/100 starter template for ${draft.skillCategory}.`);
            }}
          >
            Load Skill Template
          </button>
          {selectedGig && (
            <button type="button" className="btn" style={{ color: 'var(--danger)' }} onClick={handleDeleteGig}>
              {t(props.lang, 'deleteGig')}
            </button>
          )}
          {busyMsg && <span style={{ fontSize: 12.5, color: 'var(--accent-strong)' }}>{busyMsg}</span>}
          {errorMsg && <span style={{ fontSize: 12.5, color: 'var(--danger)' }}>{errorMsg}</span>}
        </div>

        {/* Live Verified Keyword Research & Gig Builder */}
        <div
          style={{
            marginTop: 14,
            padding: 12,
            borderRadius: 8,
            border: '1px solid var(--accent-strong)',
            background: 'var(--surface-muted)'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <strong>Smart Keyword Research &amp; Gig Builder</strong>
            <span className="badge badge-pass">Live Market Verified</span>
          </div>
          <div className="grid-3" style={{ marginTop: 10 }}>
            <div>
              <label className="field-label">Micro-Niche Seed Keyword</label>
              <input
                className="input"
                placeholder="e.g. shopify dawn theme speed optimization"
                value={seedKeyword}
                onChange={(e) => setSeedKeyword(e.target.value)}
              />
            </div>
            <div>
              <label className="field-label">Max Fiverr Competition</label>
              <select
                className="select"
                value={maxCompetitionGigs}
                onChange={(e) => setMaxCompetitionGigs(Number(e.target.value))}
              >
                <option value={1000}>100–1,000 gigs (Ultra-Low)</option>
                <option value={2000}>100–2,000 gigs (Low)</option>
                <option value={3500}>100–3,500 gigs (Balanced)</option>
                <option value={5000}>100–5,000 gigs (Wider Pool)</option>
              </select>
            </div>
            <div>
              <label className="field-label">Scan Candidates &amp; Depth</label>
              <div style={{ display: 'flex', gap: 6 }}>
                <select
                  className="select"
                  value={candidateCount}
                  onChange={(e) => setCandidateCount(Number(e.target.value))}
                >
                  <option value={10}>10 kws</option>
                  <option value={20}>20 kws</option>
                  <option value={30}>30 kws</option>
                  <option value={50}>50 kws</option>
                </select>
                <select
                  className="select"
                  value={maxGigsPerSearch}
                  onChange={(e) => setMaxGigsPerSearch(Number(e.target.value))}
                >
                  <option value={12}>12/kw</option>
                  <option value={15}>15/kw</option>
                  <option value={24}>24/kw</option>
                </select>
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', marginTop: 10 }}>
            <button
              type="button"
              className="btn btn-primary"
              disabled={pipelinePolling}
              onClick={handleStartVerifiedPipeline}
            >
              {pipelinePolling ? 'Verifying Live Market...' : 'Start Research & Build Gig'}
            </button>
            {pipelineStatusMsg && <span style={{ fontSize: 12.5, color: 'var(--accent-strong)' }}>{pipelineStatusMsg}</span>}
          </div>

          {verifiedLongTail.length > 0 && (
            <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--border)' }}>
              <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>
                Verified Low-Competition Keywords ({verifiedLongTail.length} qualified · {rejectedCount} filtered out):
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {verifiedLongTail.map((v) => (
                  <div
                    key={v.keyword}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '4px 8px',
                      borderRadius: 6,
                      background: 'var(--bg)',
                      border: '1px solid var(--accent-strong)',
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
                        fontWeight: 700,
                        padding: 0
                      }}
                      onClick={() => setDraft((prev) => ({ ...prev, primaryKeyword: v.keyword }))}
                    >
                      {v.keyword}
                    </button>
                    <span className="badge badge-pass">
                      {v.isExactTotal ? `${v.totalGigs.toLocaleString()} gigs` : `${v.lowReviewWinnersCount} new-seller wins`}
                      {v.medianPriceUsd ? ` · $${v.medianPriceUsd}` : ''}
                    </span>
                    <a
                      href={`https://www.fiverr.com/search/gigs?query=${encodeURIComponent(v.keyword)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ fontSize: 11, color: 'var(--accent-strong)', textDecoration: 'none' }}
                    >
                      Check ↗
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Starter Keyword Templates */}
        <details style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--border)' }}>
          <summary style={{ cursor: 'pointer', fontSize: 12.5, fontWeight: 600, color: 'var(--text-muted)' }}>
            Starter Keyword Templates ({keywordIdeas.length})
          </summary>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8, margin: '8px 0 6px' }}>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              Verify each keyword on Fiverr (500–3,500 gigs) before using:
            </span>
            <button
              type="button"
              className="btn"
              style={{ padding: '4px 10px', fontSize: 11.5 }}
              onClick={async () => {
                await navigator.clipboard.writeText(keywordIdeas.map((idea) => idea.keyword).join('\n'));
                setBusyMsg(`Copied ${keywordIdeas.length} keywords.`);
              }}
            >
              Copy All ({keywordIdeas.length})
            </button>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {keywordIdeas.map((idea) => (
              <div
                key={idea.keyword}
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
                  title={`${idea.angleLabel} — Click to test as seed`}
                  onClick={() => {
                    setSeedKeyword(idea.keyword);
                    setBusyMsg(`Loaded "${idea.keyword}" into Verified Research seed box.`);
                  }}
                >
                  {idea.keyword}
                </button>
                <a
                  href={idea.fiverrSearchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ fontSize: 11, color: 'var(--accent-strong)', textDecoration: 'none' }}
                  title={idea.targetRule}
                >
                  Verify ↗
                </a>
              </div>
            ))}
          </div>
        </details>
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
            {tagPool.length > 0 && (
              <div style={{ marginTop: 10, fontSize: 12, color: 'var(--text-muted)' }}>
                <strong>Researched Tag Pool ({tagPool.length} candidates — click to swap into slot 5 or add):</strong>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 6 }}>
                  {tagPool.map((item) => {
                    const active = draft.tags.includes(item.tag);
                    return (
                      <button
                        key={item.tag}
                        type="button"
                        className={`badge ${active ? 'badge-pass' : ''}`}
                        style={{ cursor: 'pointer', border: '1px solid var(--border)' }}
                        onClick={() => {
                          if (active) return;
                          const next = [...draft.tags];
                          if (next.length < 5) next.push(item.tag);
                          else next[4] = item.tag;
                          setDraft({ ...draft, tags: next });
                        }}
                      >
                        {item.tag}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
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
                  Target: {draft.primaryKeyword.trim() || 'Not set'} · 11 SEO checks across title, tags, description &amp; packages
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
