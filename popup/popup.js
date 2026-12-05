const $ = (id) => document.getElementById(id);
let session = { ...SESSION_DEFAULT };

async function init() {
  const settings = await getSettings();
  session = await getSession();

  $("toggle").checked = settings.enabled;
  $("goal").value = session.goal;
  renderStatus(settings.enabled);
  renderTime();
  renderWeek();
  setInterval(renderTime, 1000);
}

function renderStatus(on) {
  $("status").textContent = on
    ? "Study mode is on. Distractions hidden."
    : "Study mode is off";
  $("status").classList.toggle("on", on);
}

function renderTime() {
  $("time").textContent = formatDuration(elapsedMs(session));
}

async function renderWeek() {
  $("week").textContent = await weekMinutes();
}

$("toggle").addEventListener("change", async (e) => {
  const on = e.target.checked;
  await setStudyMode(on);
  session = await getSession();
  renderStatus(on);
  renderTime();
});

// Save on every keystroke. A delayed save could be lost when the popup closes.
$("goal").addEventListener("input", async (e) => {
  const s = await getSession();
  s.goal = e.target.value.trim();
  await saveSession(s);
  session = s;
});

$("end").addEventListener("click", async () => {
  await endSession();
  session = await getSession();
  $("toggle").checked = false;
  $("goal").value = "";
  renderStatus(false);
  renderTime();
  renderWeek();
});

$("settings").addEventListener("click", (e) => {
  e.preventDefault();
  chrome.runtime.openOptionsPage();
});

init();