let latestScan = null;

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

function renderScan(scan) {
  latestScan = scan;
  if (!scan) return;

  if (scan.isHumanCheck) {
    scannedKwEl.textContent = 'Human check shown';
    verdictBadgeEl.textContent = 'Solve check in tab';
    verdictBadgeEl.className = 'badge badge-warn';
    syncBtn.disabled = true;
    return;
  }

  scannedKwEl.textContent = scan.keyword || 'Current Fiverr Page';
  const gigs = scan.totalGigs;
  totalGigsEl.textContent = typeof gigs === 'number' ? gigs.toLocaleString() : 'Not detected';
  lowRevEl.textContent = String(scan.lowReviewWinnersCount ?? 0);
  queueEl.textContent = String(scan.totalOrdersInQueue ?? 0);
  cardsEl.textContent = String(scan.competitorCount ?? 0);

  if (typeof gigs === 'number') {
    if (gigs >= 500 && gigs <= 3500) {
      verdictBadgeEl.textContent = 'Sweet Spot (500–3,500)';
      verdictBadgeEl.className = 'badge badge-pass';
    } else if (gigs > 3500 && gigs < 5000) {
      verdictBadgeEl.textContent = 'Moderate';
      verdictBadgeEl.className = 'badge badge-warn';
    } else if (gigs >= 5000) {
      verdictBadgeEl.textContent = 'Too High (>=5,000)';
      verdictBadgeEl.className = 'badge badge-fail';
    } else {
      verdictBadgeEl.textContent = 'Low (<500)';
      verdictBadgeEl.className = 'badge badge-warn';
    }
  } else {
    verdictBadgeEl.textContent = 'Parsed Cards';
    verdictBadgeEl.className = 'badge';
  }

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
}

async function loadInitialState() {
  const stored = await chrome.storage.local.get(['latestFiverrScan', 'studioUrl', 'skillCategory']);
  if (stored.studioUrl) studioUrlEl.value = stored.studioUrl;
  if (stored.skillCategory) skillCategoryEl.value = stored.skillCategory;
  if (stored.latestFiverrScan) renderScan(stored.latestFiverrScan);
}

scanBtn.addEventListener('click', async () => {
  syncMsgEl.textContent = 'Scanning active Fiverr tab...';
  const res = await chrome.runtime.sendMessage({ type: 'FPS_REQUEST_ACTIVE_SCAN' });
  if (res?.ok) {
    renderScan(res.data);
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

syncBtn.addEventListener('click', async () => {
  if (!latestScan) return;
  const baseUrl = studioUrlEl.value.trim().replace(/\/+$/, '');
  const skillCategory = skillCategoryEl.value.trim() || 'general';
  await chrome.storage.local.set({ studioUrl: baseUrl, skillCategory });

  syncMsgEl.textContent = 'Sending real Fiverr data to Studio...';
  try {
    const res = await fetch(`${baseUrl}/api/competitors/ingest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        skillCategory,
        mainSubject: latestScan.keyword || 'Fiverr Research',
        keyword: latestScan.keyword || 'fiverr search',
        totalGigs: latestScan.totalGigs ?? latestScan.competitorCount ?? 0,
        competitors: latestScan.competitors ?? []
      })
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.error || `HTTP ${res.status}`);
    const verdict = json.record?.evaluation?.verdict || 'saved';
    const score = json.record?.evaluation?.winnabilityScore ?? '';
    syncMsgEl.textContent = `Synced to Studio: ${verdict} (${score}/100)`;
  } catch (err) {
    syncMsgEl.textContent = `Sync error: ${err instanceof Error ? err.message : String(err)}`;
  }
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'local' && changes.latestFiverrScan?.newValue) {
    renderScan(changes.latestFiverrScan.newValue);
  }
});

loadInitialState();
