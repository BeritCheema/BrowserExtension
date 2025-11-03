export async function getCurrentTab() {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    if (!tab) {
        throw new Error('No active tab found');
    }
    return tab.id ?? 0;
  }