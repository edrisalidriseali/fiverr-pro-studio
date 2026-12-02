chrome.runtime.onInstalled.addListener(async () => {
  await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
});

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status !== 'complete' || !tab.url) return;
  if (!tab.url.startsWith('https://www.fiverr.com/')) return;

  try {
    const response = await chrome.tabs.sendMessage(tabId, { type: 'FPS_SCAN_PAGE' });
    if (response?.ok) {
      await chrome.storage.local.set({ latestFiverrScan: response.data });
    }
  } catch {
    // Content script may not be ready on non-search pages; ignore silently
  }
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  (async () => {
    if (message?.type === 'FPS_STORE_SCAN' && message.data) {
      await chrome.storage.local.set({ latestFiverrScan: message.data });
      sendResponse({ ok: true });
      return;
    }

    if (message?.type === 'FPS_REQUEST_ACTIVE_SCAN') {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab?.id || !tab.url?.startsWith('https://www.fiverr.com/')) {
        sendResponse({ ok: false, error: 'Open a https://www.fiverr.com/ search tab first.' });
        return;
      }

      try {
        const res = await chrome.tabs.sendMessage(tab.id, { type: 'FPS_SCAN_PAGE' });
        if (res?.ok) {
          await chrome.storage.local.set({ latestFiverrScan: res.data });
        }
        sendResponse(res);
      } catch {
        // Fallback injection if tab was opened before extension install
        await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] });
        const retry = await chrome.tabs.sendMessage(tab.id, { type: 'FPS_SCAN_PAGE' });
        if (retry?.ok) {
          await chrome.storage.local.set({ latestFiverrScan: retry.data });
        }
        sendResponse(retry);
      }
      return;
    }

    if (message?.type === 'FPS_NAVIGATE_FIVERR_SEARCH' && typeof message.query === 'string') {
      const targetUrl = `https://www.fiverr.com/search/gigs?query=${encodeURIComponent(message.query.trim())}`;
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab?.id) {
        await chrome.tabs.update(tab.id, { url: targetUrl });
      } else {
        await chrome.tabs.create({ url: targetUrl });
      }
      sendResponse({ ok: true, url: targetUrl });
      return;
    }

    sendResponse({ ok: false, error: 'Unknown message type.' });
  })();
  return true;
});
