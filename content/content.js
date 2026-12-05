(() => {
  const root = document.documentElement;
  const CACHE_KEY = "yfm-settings-cache";

  // Setting name -> attribute put on <html>
  const FLAGS = {
    hideShorts: "data-yfm-shorts",
    hideHome: "data-yfm-home",
    hideSuggestions: "data-yfm-suggestions",
    hideEndScreen: "data-yfm-endscreen",
    hideComments: "data-yfm-comments"
  };

  let settings = { ...FOCUS_DEFAULTS };
  let session = { ...SESSION_DEFAULT };

  // ---- 1. Apply cached settings straight away (prevents a flash on slow laptops) ----
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY));
    if (cached) settings = { ...settings, ...cached };
  } catch (_) {}
  applyFlags();

  function applyFlags() {
    for (const [key, attr] of Object.entries(FLAGS)) {
      const want = Boolean(settings.enabled && settings[key]);
      if (root.hasAttribute(attr) !== want) root.toggleAttribute(attr, want);
    }
  }

  // If YouTube ever rewrites <html> attributes, put ours back.
  // (applyFlags changes nothing when state is already right, so no loop.)
  new MutationObserver(applyFlags).observe(root, {
    attributes: true,
    attributeFilter: Object.values(FLAGS)
  });

  // ---- 2. Open Shorts as normal videos ----
  function redirectShorts() {
    if (!(settings.enabled && settings.hideShorts && settings.redirectShorts)) return;
    const match = location.pathname.match(/^\/shorts\/([\w-]{6,})/);
    if (match) location.replace(`/watch?v=${match[1]}`);
  }

  // ---- 3. Goal + timer panel (Shadow DOM so YouTube's CSS can't break it) ----
  let host = null;
  let els = null;
  let tick = null;

  function ensurePanel() {
    if (host || !document.body) return;
    host = document.createElement("div");
    host.id = "yfm-panel-host";
    const shadow = host.attachShadow({ mode: "open" });
    shadow.innerHTML = `
      <style>
        .panel {
          position: fixed; right: 16px; bottom: 16px; z-index: 2147483647;
          width: 230px; padding: 12px 14px; border-radius: 12px;
          background: #0f1f17; color: #e8f5e9;
          font: 13px/1.4 Roboto, Arial, sans-serif;
          box-shadow: 0 6px 24px rgba(0,0,0,.35);
        }
        .row { display: flex; justify-content: space-between; align-items: center; }
        .label { font-size: 11px; letter-spacing: .08em; text-transform: uppercase; color: #a5d6a7; }
        .goal { margin: 4px 0 8px; font-weight: 500; word-break: break-word; }
        .time { font-size: 22px; font-variant-numeric: tabular-nums; }
        button {
          border: 0; background: transparent; color: #a5d6a7;
          font-size: 16px; cursor: pointer; padding: 0 4px;
        }
        .collapsed .goal, .collapsed .time { display: none; }
      </style>
      <div class="panel">
        <div class="row">
          <span class="label">Focus mode</span>
          <button class="min" title="Minimise">–</button>
        </div>
        <div class="goal"></div>
        <div class="time"></div>
      </div>`;
    els = {
      panel: shadow.querySelector(".panel"),
      goal: shadow.querySelector(".goal"),
      time: shadow.querySelector(".time"),
      min: shadow.querySelector(".min")
    };
    els.min.addEventListener("click", () => els.panel.classList.toggle("collapsed"));
    document.body.appendChild(host);
  }

  function updateTime() {
    if (!els) return;
    const paused = session.startedAt ? "" : " (paused)";
    els.time.textContent = formatDuration(elapsedMs(session)) + paused;
  }

  function renderPanel() {
    const show = settings.enabled && settings.showPanel;
    if (!show) {
      if (host) host.style.display = "none";
      clearInterval(tick);
      tick = null;
      return;
    }
    ensurePanel();
    if (!host) return; // body not ready yet
    if (!host.isConnected) document.body.appendChild(host);
    host.style.display = "";
    els.goal.textContent = session.goal || "No goal yet. Set one from the toolbar button.";
    updateTime();
    if (!tick) tick = setInterval(updateTime, 1000);
  }

  // ---- 4. Load real settings from extension storage ----
  async function load() {
    try {
      const [s, sess] = await Promise.all([getSettings(), getSession()]);
      settings = s;
      session = sess;
      cacheSettings();
      refreshAll();
    } catch (err) {
      // Happens if the extension was reloaded; refresh the tab.
      console.warn("[Focus Mode]", err);
    }
  }

  function cacheSettings() {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(settings)); } catch (_) {}
  }

  function refreshAll() {
    applyFlags();
    redirectShorts();
    renderPanel();
  }

  // Live updates from the popup/options page (no page reload needed).
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "sync") {
      for (const [key, { newValue }] of Object.entries(changes)) {
        settings[key] = newValue ?? FOCUS_DEFAULTS[key];
      }
      cacheSettings();
      refreshAll();
    }
    if (area === "local" && changes.session) {
      session = { ...SESSION_DEFAULT, ...(changes.session.newValue || {}) };
      renderPanel();
    }
  });

  // ---- 5. YouTube is a single-page app: react to its navigations ----
  document.addEventListener("yt-navigate-finish", refreshAll);
  window.addEventListener("popstate", refreshAll);

  // Fallback in case YouTube renames its navigation event.
  let lastUrl = location.href;
  setInterval(() => {
    if (location.href !== lastUrl) {
      lastUrl = location.href;
      refreshAll();
    }
  }, 1000);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", renderPanel);
  }

  load();
})();