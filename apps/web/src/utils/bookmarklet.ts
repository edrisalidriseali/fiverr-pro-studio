/**
 * Generates a 1-click browser Bookmarklet that captures live Page-1 Fiverr search
 * cards directly from the user's real browser session and copies/posts them to the Repo API.
 */
export function buildFiverrCaptureBookmarklet(apiBaseUrl: string, skillCategory = 'general'): string {
  const safeSkill = skillCategory.replace(/'/g, '');
  const code = `(() => {
    const q = new URLSearchParams(location.search).get('query') || document.querySelector('input[type="search"]')?.value || '';
    const cards = Array.from(document.querySelectorAll('[data-impression-collected], .gig-card-layout, article')).slice(0, 20);
    const competitors = cards.map(el => {
      const title = (el.querySelector('h3, a[title], [role="heading"]')?.textContent || '').trim();
      const text = el.textContent || '';
      const revMatch = text.match(/\\((\\d[\\d,]*)\\)/);
      const priceMatch = text.match(/\\$(\\d+(?:\\.\\d+)?)/);
      const queueMatch = text.match(/(\\d+)\\s+order[s]?\\s+in\\s+queue/i);
      return {
        title: title || 'Fiverr Gig',
        reviewsCount: revMatch ? Number(revMatch[1].replace(/,/g, '')) : 0,
        ordersInQueue: queueMatch ? Number(queueMatch[1]) : 0,
        startingPriceUsd: priceMatch ? Number(priceMatch[1]) : null,
        deliveryDays: null,
        hasVideo: Boolean(el.querySelector('video, [aria-label*="video" i]')),
        relatedTags: []
      };
    }).filter(c => c.title);
    const countMatch = (document.body.innerText || '').match(/([\\d,]+)\\+?\\s+(services|results)\\s+available/i);
    const totalGigs = countMatch ? Number(countMatch[1].replace(/,/g, '')) : competitors.length;
    const payload = { skillCategory: '${safeSkill}', mainSubject: q, keyword: q, totalGigs, competitors };
    fetch('${apiBaseUrl}/api/competitors/ingest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).then(r => r.json()).then(() => alert('Captured ' + competitors.length + ' Fiverr competitors into Fiverr Pro Studio!')).catch(() => {
      navigator.clipboard?.writeText(JSON.stringify(payload, null, 2));
      alert('Copied JSON snapshot to clipboard — paste inside Competitor Reports tab.');
    });
  })();`;
  return `javascript:${encodeURIComponent(code.replace(/\s+/g, ' ').trim())}`;
}
