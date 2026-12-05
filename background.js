importScripts("shared/focus.js");

// Register every listener at the top level so it still fires after the worker wakes up.

chrome.runtime.onInstalled.addListener(async () => {
  // Fill in any missing settings without overwriting the user's choices.
  const current = await chrome.storage.sync.get(null);
  await chrome.storage.sync.set({ ...FOCUS_DEFAULTS, ...current });
  updateBadge();
});

chrome.runtime.onStartup.addListener(updateBadge);

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "sync" && "enabled" in changes) updateBadge();
});

chrome.commands.onCommand.addListener(async (command) => {
  if (command === "toggle-focus") {
    const { enabled } = await getSettings();
    await setStudyMode(!enabled);
  }
});

async function updateBadge() {
  const { enabled } = await getSettings();
  await chrome.action.setBadgeText({ text: enabled ? "ON" : "" });
  await chrome.action.setBadgeBackgroundColor({ color: "#2e7d32" });
}