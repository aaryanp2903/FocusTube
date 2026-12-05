const boxes = document.querySelectorAll("input[data-key]");
let savedTimer;

async function init() {
  const settings = await getSettings();
  boxes.forEach((box) => {
    box.checked = Boolean(settings[box.dataset.key]);
    box.addEventListener("change", save);
  });
}

async function save(e) {
  await chrome.storage.sync.set({ [e.target.dataset.key]: e.target.checked });
  const saved = document.getElementById("saved");
  saved.textContent = "Saved ✓";
  clearTimeout(savedTimer);
  savedTimer = setTimeout(() => (saved.textContent = ""), 1200);
}

init();