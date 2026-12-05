// Settings live in chrome.storage.sync (they follow you across devices).
// The session (goal + timer) and history live in chrome.storage.local.
const FOCUS_DEFAULTS = {
  enabled: false,
  hideShorts: true,
  redirectShorts: true,
  hideHome: true,
  hideSuggestions: true,
  hideEndScreen: true,
  hideComments: false,
  showPanel: true
};

// The timer is never "ticked" in the background. We store timestamps,
// so the time is right even if the service worker sleeps or the browser closes.
const SESSION_DEFAULT = {
  goal: "",
  startedAt: null, // timestamp when the current running stretch began (null = paused)
  elapsedMs: 0     // time already counted from earlier stretches
};

function elapsedMs(session) {
  if (!session) return 0;
  const running = session.startedAt ? Date.now() - session.startedAt : 0;
  return (session.elapsedMs || 0) + Math.max(0, running);
}

function formatDuration(ms) {
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n) => String(n).padStart(2, "0");
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

async function getSettings() {
  return chrome.storage.sync.get(FOCUS_DEFAULTS);
}

async function getSession() {
  const { session } = await chrome.storage.local.get("session");
  return { ...SESSION_DEFAULT, ...(session || {}) };
}

async function saveSession(session) {
  await chrome.storage.local.set({ session });
}

// Turning study mode on starts (or resumes) the timer; turning it off pauses it.
async function setStudyMode(on) {
  const s = await getSession();
  if (on && !s.startedAt) {
    s.startedAt = Date.now();
  }
  if (!on && s.startedAt) {
    s.elapsedMs += Date.now() - s.startedAt;
    s.startedAt = null;
  }
  await saveSession(s);
  await chrome.storage.sync.set({ enabled: on });
}

// Logs the session to history (if at least 1 minute), resets it and turns study mode off.
async function endSession() {
  const s = await getSession();
  const ms = elapsedMs(s);
  if (ms >= 60 * 1000) {
    const { history = [] } = await chrome.storage.local.get("history");
    history.push({ goal: s.goal, ms, endedAt: Date.now() });
    await chrome.storage.local.set({ history: history.slice(-200) });
  }
  await saveSession({ ...SESSION_DEFAULT });
  await chrome.storage.sync.set({ enabled: false });
}

async function weekMinutes() {
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const { history = [] } = await chrome.storage.local.get("history");
  const past = history
    .filter((h) => h.endedAt >= weekAgo)
    .reduce((sum, h) => sum + h.ms, 0);
  const current = elapsedMs(await getSession());
  return Math.floor((past + current) / 60000);
}