import {
  buildIngestPayload,
  classifyCompetition,
  formatWinnersForClipboard,
  isValidStudioUrl,
  parseKeywordBatch,
  recordScanIntoBuckets
} from './scannerUtils.js';

let latestScan = null;
let keywordQueue = [];
let queueCursor = 0;
let winnerBuckets = { winners: [], reviewed: [] };

const studioUrlEl = document.getElementById('studioUrl');
const skillCategoryEl = document.getElementById('skillCategory');
const searchQueryEl = document.getElementById('searchQuery');
const scanBtn = document.getElementById('scanBtn');
const goSearchBtn = document.getElementById('goSearchBtn');
const syncBtn = document.getElementById('syncBtn');
const scannedKwEl = document.getElementById('scannedKw');
const verdictBadgeEl = document.getElementById('verdictBadge');
const totalGigsEl = document.getElementById('totalGigsVal');
const lowRevEl = document.getElementById('lowRevVal');
const queueEl = document.getElementById('queueVal');
const cardsEl = document.getElementById('cardsVal');
const syncMsgEl = document.getElementById('syncMsg');
const suggestionsEl = document.getElementById('suggestionsList');

const queueInputEl = document.getElementById('queueInput');
const queueProgressEl = document.getElementById('queueProgress');
const loadQueueBtn = document.getElementById('loadQueueBtn');
const nextQueueBtn = document.getElementById('nextQueueBtn');
const clearQueueBtn = document.getElementById('clearQueueBtn');
const queueHintEl = document.getElementById('queueHint');

const winnersHeaderEl = document.getElementById('winnersHeader');
const reviewedCountBadgeEl = document.getElementById('reviewedCountBadge');
const copyWinnersBtn = document.getElementById('copyWinnersBtn');
const syncWinnersBtn = document.getElementById('syncWinnersBtn');
const clearWinnersBtn = document.getElementById('clearWinnersBtn');
const winnersListEl = document.getElementById('winnersList');

async function persistQueueState() {
  await chrome.storage.local.set({ keywordQueue, queueCursor, winnerBuckets });
}

function renderQueueState() {
  const total = keywordQueue.length;
  const completed = Math.min(queueCursor, total);
  queueProgressEl.textContent = `${completed} / ${total}`;
  const humanBlocked = Boolean(latestScan?.isHumanCheck);
  nextQueueBtn.disabled = humanBlocked || total === 0 || queueCursor >= total;

  if (humanBlocked) {
    queueHintEl.textContent =
      'Paused: Solve the Fiverr human check in your active tab, then click Scan Active Fiverr Tab.';
  } else if (total > 0 && queueCursor < total) {
    queueHintEl.textContent = `Next up: "${keywordQueue[queueCursor]}" (${total - queueCursor} remaining).`;
  } else if (total > 0 && queueCursor >= total) {
    queueHintEl.textContent = 'Batch complete. Review your Sweet Spot Winners below.';
  } else {
    queueHintEl.textContent =
      'Opens one keyword per click in your real Chrome tab (no background bots). Auto-sorts 500–3,500 gigs into Winners.';
  }
}

function renderWinnersBucket() {
  const winners = winnerBuckets.winners || [];
  const reviewedCount = (winnerBuckets.reviewed || []).length + winners.length;
  winnersHeaderEl.textContent = `Sweet Spot Winners (${winners.length})`;
  reviewedCountBadgeEl.textContent = `${reviewedCount} checked`;

  const hasWinners = winners.length > 0;
  const pendingCount = winners.filter((w) => !w.synced).length;
  copyWinnersBtn.disabled = !hasWinners;
  clearWinnersBtn.disabled = reviewedCount === 0;
  syncWinnersBtn.disabled = pendingCount === 0;
  syncWinnersBtn.textContent = pendingCount > 0 ? `Sync Pending (${pendingCount})` : 'All Synced';

  winnersListEl.innerHTML = '';
  if (!hasWinners) {
    winnersListEl.textContent = 'No 500–3,500 winners captured yet.';
    return;
  }

  for (const item of winners) {
    const row = document.createElement('div');
    row.className = 'winner-item';

    const info = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = item.keyword;
    const meta = document.createElement('div');
    meta.className = 'winner-meta';
    meta.textContent = `${Number(item.totalGigs).toLocaleString()} gigs · 0–2 rev: ${item.lowReviewWinnersCount} · Queue: ${item.totalOrdersInQueue}`;
    info.appendChild(title);
    info.appendChild(meta);

    const actions = document.createElement('div');
    const badge = document.createElement('span');
    badge.className = item.synced ? 'badge badge-pass' : 'badge';
    badge.textContent = item.synced ? 'Synced' : 'Pending';
    actions.appendChild(badge);

    row.appendChild(info);
    row.appendChild(actions);
    winnersListEl.appendChild(row);
  }
}

async function ingestScanRecord(scanOrWinner, skillCategory) {
  const validBaseUrl = isValidStudioUrl(studioUrlEl.value);
  if (!validBaseUrl) {
    throw new Error('Studio Backend URL must use https:// or http://127.0.0.1.');
  }

  await chrome.storage.local.set({ studioUrl: validBaseUrl, skillCategory });
  const payload = buildIngestPayload(scanOrWinner, skillCategory);

  const res = await fetch(`${validBaseUrl}/api/competitors/ingest`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json?.error || `HTTP ${res.status}`);
  return json;
}

async function applyScanResult(scan, recordToBucket = true) {
  latestScan = scan;
  if (!scan) {
    renderQueueState();
    return;
  }

  if (scan.isHumanCheck) {
    scannedKwEl.textContent = 'Human check shown';
    verdictBadgeEl.textContent = 'Solve check in tab';
    verdictBadgeEl.className = 'badge badge-warn';
    syncBtn.disabled = true;
    renderQueueState();
    return;
  }

  scannedKwEl.textContent = scan.keyword || 'Current Fiverr Page';
  const gigs = scan.totalGigs;
  totalGigsEl.textContent = typeof gigs === 'number' ? gigs.toLocaleString() : 'Not detected';
  lowRevEl.textContent = String(scan.lowReviewWinnersCount ?? 0);
  queueEl.textContent = String(scan.totalOrdersInQueue ?? 0);
  cardsEl.textContent = String(scan.competitorCount ?? 0);

  const classification = classifyCompetition(gigs);
  verdictBadgeEl.textContent = classification.label;
  verdictBadgeEl.className = classification.badgeClass;

  syncBtn.disabled = !scan.keyword && (scan.competitorCount ?? 0) === 0;

  suggestionsEl.innerHTML = '';
  const list = scan.autocompleteSuggestions || [];
  if (list.length === 0) {
    suggestionsEl.textContent = 'Type in the Fiverr search bar on the open tab to capture dropdown suggestions.';
  } else {
    for (const s of list) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip-btn';
      btn.textContent = `${s} ↗`;
      btn.addEventListener('click', async () => {
        searchQueryEl.value = s;
        await chrome.runtime.sendMessage({ type: 'FPS_NAVIGATE_FIVERR_SEARCH', query: s });
      });
      suggestionsEl.appendChild(btn);
    }
  }

  if (recordToBucket && scan.keyword && typeof scan.totalGigs === 'number') {
    const skillCat = skillCategoryEl.value.trim() || 'general';
    winnerBuckets = recordScanIntoBuckets(winnerBuckets, scan, skillCat);
    await persistQueueState();
    renderWinnersBucket();
  }

  renderQueueState();
}

async function loadInitialState() {
  const stored = await chrome.storage.local.get([
    'latestFiverrScan',
    'studioUrl',
    'skillCategory',
    'keywordQueue',
    'queueCursor',
    'winnerBuckets'
  ]);
  if (stored.studioUrl) studioUrlEl.value = stored.studioUrl;
  if (stored.skillCategory) skillCategoryEl.value = stored.skillCategory;
  if (Array.isArray(stored.keywordQueue)) keywordQueue = stored.keywordQueue;
  if (typeof stored.queueCursor === 'number') queueCursor = stored.queueCursor;
  if (stored.winnerBuckets) winnerBuckets = stored.winnerBuckets;

  renderWinnersBucket();
  await applyScanResult(stored.latestFiverrScan || null, false);
}

scanBtn.addEventListener('click', async () => {
  syncMsgEl.textContent = 'Scanning active Fiverr tab...';
  const res = await chrome.runtime.sendMessage({ type: 'FPS_REQUEST_ACTIVE_SCAN' });
  if (res?.ok) {
    await applyScanResult(res.data, true);
    syncMsgEl.textContent = 'Scanned live Fiverr DOM successfully.';
  } else {
    syncMsgEl.textContent = res?.error || 'Could not scan active tab.';
  }
});

goSearchBtn.addEventListener('click', async () => {
  const q = searchQueryEl.value.trim();
  if (!q) return;
  syncMsgEl.textContent = `Opening Fiverr search for "${q}"...`;
  await chrome.runtime.sendMessage({ type: 'FPS_NAVIGATE_FIVERR_SEARCH', query: q });
});

loadQueueBtn.addEventListener('click', async () => {
  const { keywords, truncatedCount } = parseKeywordBatch(queueInputEl.value);
  keywordQueue = keywords;
  queueCursor = 0;
  await persistQueueState();
  renderQueueState();
  syncMsgEl.textContent =
    keywords.length === 0
      ? 'Paste at least one keyword (minimum 2 characters).'
      : `Loaded ${keywords.length} keywords into Guided Queue${truncatedCount > 0 ? ` (${truncatedCount} clipped)` : ''}.`;
});

nextQueueBtn.addEventListener('click', async () => {
  if (latestScan?.isHumanCheck) {
    renderQueueState();
    return;
  }
  if (queueCursor >= keywordQueue.length) return;

  const nextQuery = keywordQueue[queueCursor];
  queueCursor += 1;
  searchQueryEl.value = nextQuery;
  await persistQueueState();
  renderQueueState();
  syncMsgEl.textContent = `Opening "${nextQuery}" (${queueCursor}/${keywordQueue.length})...`;
  await chrome.runtime.sendMessage({ type: 'FPS_NAVIGATE_FIVERR_SEARCH', query: nextQuery });
});

clearQueueBtn.addEventListener('click', async () => {
  keywordQueue = [];
  queueCursor = 0;
  queueInputEl.value = '';
  await persistQueueState();
  renderQueueState();
  syncMsgEl.textContent = 'Cleared keyword queue.';
});

copyWinnersBtn.addEventListener('click', async () => {
  const text = formatWinnersForClipboard(winnerBuckets.winners, false);
  if (!text) return;
  await navigator.clipboard.writeText(text);
  syncMsgEl.textContent = `Copied ${winnerBuckets.winners.length} Sweet Spot winner keywords.`;
});

syncWinnersBtn.addEventListener('click', async () => {
  const pending = (winnerBuckets.winners || []).filter((w) => !w.synced);
  if (pending.length === 0) return;

  syncWinnersBtn.disabled = true;
  let syncedOk = 0;
  try {
    for (const item of pending) {
      await ingestScanRecord(item, item.skillCategory || skillCategoryEl.value.trim() || 'general');
      item.synced = true;
      syncedOk += 1;
    }
    await persistQueueState();
    renderWinnersBucket();
    syncMsgEl.textContent = `Synced ${syncedOk} Sweet Spot winners to Studio.`;
  } catch (err) {
    await persistQueueState();
    renderWinnersBucket();
    syncMsgEl.textContent = `Synced ${syncedOk}, stopped on error: ${err instanceof Error ? err.message : String(err)}`;
  }
});

clearWinnersBtn.addEventListener('click', async () => {
  winnerBuckets = { winners: [], reviewed: [] };
  await persistQueueState();
  renderWinnersBucket();
  syncMsgEl.textContent = 'Reset scanned winners and checked history.';
});

syncBtn.addEventListener('click', async () => {
  if (!latestScan) return;
  const skillCategory = skillCategoryEl.value.trim() || 'general';
  syncMsgEl.textContent = 'Sending real Fiverr data to Studio...';
  try {
    const json = await ingestScanRecord(latestScan, skillCategory);
    const verdict = json.record?.evaluation?.verdict || 'saved';
    const score = json.record?.evaluation?.winnabilityScore ?? '';
    const norm = String(latestScan.keyword || '').trim().toLowerCase();
    const matchedWinner = (winnerBuckets.winners || []).find((w) => w.keyword.toLowerCase() === norm);
    if (matchedWinner) {
      matchedWinner.synced = true;
      await persistQueueState();
      renderWinnersBucket();
    }
    syncMsgEl.textContent = `Synced to Studio: ${verdict} (${score}/100)`;
  } catch (err) {
    syncMsgEl.textContent = `Sync error: ${err instanceof Error ? err.message : String(err)}`;
  }
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'local' && changes.latestFiverrScan?.newValue) {
    void applyScanResult(changes.latestFiverrScan.newValue, true);
  }
});

loadInitialState();
