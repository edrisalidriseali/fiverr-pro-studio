(() => {
  function extractSuggestions() {
    const selectors = [
      '[role="listbox"] [role="option"]',
      '[class*="autocomplete"] li',
      '[class*="suggestion"] li',
      '[data-testid*="suggestion"]'
    ];
    const items = [];
    const seen = new Set();
    for (const sel of selectors) {
      for (const el of document.querySelectorAll(sel)) {
        const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
        if (text && text.length >= 3 && text.length <= 80 && !seen.has(text.toLowerCase())) {
          seen.add(text.toLowerCase());
          items.push(text);
        }
      }
    }
    return items.slice(0, 15);
  }

  function extractLiveSearchScan() {
    const params = new URLSearchParams(window.location.search);
    const searchInput = document.querySelector('input[type="search"], input[placeholder*="service" i]');
    const query = (params.get('query') || searchInput?.value || '').trim();

    const bodyText = document.body?.innerText || '';
    const countMatch =
      bodyText.match(/([\d,]+)\+?\s+(?:services|results)\s+available/i) ||
      bodyText.match(/([\d,]+)\+?\s+results\b/i);
    const totalGigs = countMatch ? Number(countMatch[1].replace(/,/g, '')) : null;

    const cardEls = Array.from(
      document.querySelectorAll('[data-impression-collected], .gig-card-layout, article')
    ).slice(0, 24);

    const competitors = cardEls
      .map((el) => {
        const title = (
          el.querySelector('h3, a[title], [role="heading"], .text-display-7')?.textContent || ''
        )
          .replace(/\s+/g, ' ')
          .trim();
        const text = el.textContent || '';
        const revMatch = text.match(/\(([\d,]+)\)/);
        const priceMatch = text.match(/\$\s?(\d+(?:\.\d+)?)/);
        const queueMatch = text.match(/(\d+)\s+order[s]?\s+in\s+queue/i);

        return {
          title: title || 'Fiverr Gig',
          reviewsCount: revMatch ? Number(revMatch[1].replace(/,/g, '')) : 0,
          ordersInQueue: queueMatch ? Number(queueMatch[1]) : 0,
          startingPriceUsd: priceMatch ? Number(priceMatch[1]) : null,
          deliveryDays: null,
          hasVideo: Boolean(el.querySelector('video, [aria-label*="video" i]')),
          relatedTags: []
        };
      })
      .filter((c) => c.title && c.title !== 'Fiverr Gig');

    const lowReviewWinnersCount = competitors.filter((c) => c.reviewsCount <= 2).length;
    const totalOrdersInQueue = competitors.reduce((s, c) => s + c.ordersInQueue, 0);
    const isHumanCheck = /human touch|captcha|px-captcha/i.test(bodyText);

    return {
      url: window.location.href,
      keyword: query,
      totalGigs,
      competitorCount: competitors.length,
      lowReviewWinnersCount,
      totalOrdersInQueue,
      competitors,
      autocompleteSuggestions: extractSuggestions(),
      isHumanCheck,
      scannedAt: new Date().toISOString()
    };
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type === 'FPS_SCAN_PAGE') {
      sendResponse({ ok: true, data: extractLiveSearchScan() });
      return false;
    }
    return false;
  });
})();
