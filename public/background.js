/**
 * BugTri MV3 service worker.
 *
 * The action click opens the side panel natively:
 *   chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true })
 * No host permissions, no content scripts, no network calls.
 */

function enableOpenPanelOnActionClick() {
  try {
    if (!chrome.sidePanel || typeof chrome.sidePanel.setPanelBehavior !== 'function') {
      return;
    }
    const result = chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
    if (result && typeof result.catch === 'function') {
      result.catch((error) => {
        console.warn('[BugTri] Could not set side panel behavior:', error);
      });
    }
  } catch (error) {
    console.warn('[BugTri] sidePanel API unavailable:', error);
  }
}

// Configure immediately (covers service worker restarts) and on lifecycle events.
enableOpenPanelOnActionClick();

if (chrome.runtime && chrome.runtime.onInstalled) {
  chrome.runtime.onInstalled.addListener(enableOpenPanelOnActionClick);
}
if (chrome.runtime && chrome.runtime.onStartup) {
  chrome.runtime.onStartup.addListener(enableOpenPanelOnActionClick);
}
