const pages = [...document.querySelectorAll(".page")];
const navLinks = [...document.querySelectorAll(".site-nav a")];
const menuToggle = document.querySelector(".menu-toggle");
const siteNav = document.querySelector(".site-nav");

const stateKey = "water-mindsets-logbook";
let logbook = {
  setup: {},
  entries: [],
};

function setActivePage() {
  const requestedPage = window.location.hash.replace("#", "") || "home";
  const pageName = pages.some((page) => page.dataset.page === requestedPage) ? requestedPage : "home";
  pages.forEach((page) => page.classList.toggle("active", page.dataset.page === pageName));
  navLinks.forEach((link) => link.classList.toggle("active", link.getAttribute("href") === `#${pageName}`));
  siteNav.classList.remove("open");
  menuToggle.setAttribute("aria-expanded", "false");
  window.scrollTo({ top: 0, behavior: "auto" });
}

function loadLogbook() {
  const saved = localStorage.getItem(stateKey);
  if (!saved) return;

  try {
    logbook = JSON.parse(saved);
  } catch {
    logbook = { setup: {}, entries: [] };
  }
}

function saveLogbook() {
  localStorage.setItem(stateKey, JSON.stringify(logbook));
}

function fillSetupForm() {
  const setup = logbook.setup || {};
  document.querySelector("#student-name").value = setup.studentName || "";
  document.querySelector("#project-title").value = setup.projectTitle || "";
  document.querySelector("#project-topic").value = setup.projectTopic || "";
  document.querySelector("#research-question").value = setup.researchQuestion || "";
  document.querySelector("#action-goal").value = setup.actionGoal || "";
  document.querySelector("#start-date").value = setup.startDate || "";
  document.querySelector("#finish-date").value = setup.finishDate || "";
}

function renderEntries() {
  const entriesEl = document.querySelector("#entries");
  const total = logbook.entries.reduce((sum, entry) => sum + Number(entry.waterValue || 0), 0);

  document.querySelector("#entry-count").textContent = logbook.entries.length;
  document.querySelector("#water-total").textContent = total.toLocaleString(undefined, {
    maximumFractionDigits: 1,
  });

  if (!logbook.entries.length) {
    entriesEl.innerHTML = `<p>No entries yet. Add the first observation when the project begins.</p>`;
    return;
  }

  entriesEl.innerHTML = logbook.entries
    .map(
      (entry, index) => `
        <article class="entry">
          <h3>
            <span>${entry.logDate || "No date"}</span>
            <small>${entry.waterValue ? `${entry.waterValue} L` : "reflection"}</small>
          </h3>
          <p>${escapeHtml(entry.logNote)}</p>
          ${
            entry.mindsetNote
              ? `<p><strong>Mindset change:</strong> ${escapeHtml(entry.mindsetNote)}</p>`
              : ""
          }
          <button class="button danger" type="button" data-delete-entry="${index}">Delete Entry</button>
        </article>
      `
    )
    .join("");
}

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function formToObject(form) {
  return Object.fromEntries(new FormData(form).entries());
}

document.querySelector("#project-form").addEventListener("submit", (event) => {
  event.preventDefault();
  logbook.setup = formToObject(event.currentTarget);
  saveLogbook();
  event.currentTarget.querySelector("button").textContent = "Project Setup Saved";
  setTimeout(() => {
    event.currentTarget.querySelector("button").textContent = "Save Project Setup";
  }, 1400);
});

document.querySelector("#log-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const entry = formToObject(event.currentTarget);
  logbook.entries.unshift(entry);
  saveLogbook();
  renderEntries();
  event.currentTarget.reset();
  document.querySelector("#log-date").valueAsDate = new Date();
});

document.querySelector("#entries").addEventListener("click", (event) => {
  const button = event.target.closest("[data-delete-entry]");
  if (!button) return;

  const index = Number(button.dataset.deleteEntry);
  logbook.entries.splice(index, 1);
  saveLogbook();
  renderEntries();
});

document.querySelector("#export-json").addEventListener("click", () => {
  const file = new Blob([JSON.stringify(logbook, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  const title = logbook.setup.projectTitle || "water-project";
  link.href = url;
  link.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-logbook.json`;
  link.click();
  URL.revokeObjectURL(url);
});

document.querySelector("#export-report").addEventListener("click", () => {
  const setup = logbook.setup || {};
  const total = logbook.entries.reduce((sum, entry) => sum + Number(entry.waterValue || 0), 0);
  const entries = logbook.entries
    .map(
      (entry) => `## ${entry.logDate || "Undated entry"}

Water tracked: ${entry.waterValue || 0} litres

What happened:
${entry.logNote || ""}

Mindset change:
${entry.mindsetNote || "No reflection added."}`
    )
    .join("\n\n");

  const report = `# ${setup.projectTitle || "Water Conservation Project"}

Student or team: ${setup.studentName || "Not added"}
Topic: ${setup.projectTopic || "Not added"}
Dates: ${setup.startDate || "not set"} to ${setup.finishDate || "not set"}

## Research Question
${setup.researchQuestion || "Not added"}

## Action Goal
${setup.actionGoal || "Not added"}

## Summary
Entries: ${logbook.entries.length}
Total water tracked: ${total.toLocaleString(undefined, { maximumFractionDigits: 1 })} litres

${entries || "No log entries added yet."}
`;

  downloadFile(report, `${slugify(setup.projectTitle || "water-project")}-report.md`, "text/markdown");
});

document.querySelector("#clear-logbook").addEventListener("click", () => {
  const confirmed = window.confirm("Clear this saved project and all log entries on this device?");
  if (!confirmed) return;

  logbook = { setup: {}, entries: [] };
  saveLogbook();
  fillSetupForm();
  renderEntries();
});

function downloadFile(content, filename, type) {
  const file = new Blob([content], { type });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function slugify(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

menuToggle.addEventListener("click", () => {
  const isOpen = siteNav.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(isOpen));
});

window.addEventListener("hashchange", setActivePage);

loadLogbook();
fillSetupForm();
renderEntries();
document.querySelector("#log-date").valueAsDate = new Date();
setActivePage();
