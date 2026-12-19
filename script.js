const pageLinks = document.querySelectorAll("[data-page]");
const navLinks = document.querySelectorAll(".nav-link[data-page]");
const subnavLinks = document.querySelectorAll(".subnav-link[data-page]");
const pagePanels = document.querySelectorAll("[data-page-panel]");
const sidebar = document.querySelector("#site-sidebar");
const menuToggle = document.querySelector(".menu-toggle");
const thoughtsApiBase = "https://personal-kv.sravanbagalkote.workers.dev/v1/thoughts";
const thoughtsStatus = document.querySelector("#thoughts-status");
const thoughtsList = document.querySelector("#thoughts-list");
const projectIndex = document.querySelector("[data-project-index]");
const projectArticles = document.querySelectorAll("[data-project-article]");
let thoughtsLoaded = false;
let lifeAtlasLoaded = false;
let mobilityModule;
const resolveRoute = () => {
  const hash = window.location.hash.replace("#", "");

  if (!hash) {
    return { pageName: "about", sectionId: "" };
  }

  if (hash.startsWith("mobility/")) {
    return { pageName: "mobility", sectionId: hash.slice("mobility/".length) };
  }

  const projectArticle = document.getElementById(hash);
  if (projectArticle?.hasAttribute("data-project-article")) {
    return { pageName: "projects", sectionId: hash };
  }

  return { pageName: hash, sectionId: "" };
};

const setMenuOpen = (isOpen) => {
  if (!sidebar || !menuToggle) {
    return;
  }

  sidebar.classList.toggle("menu-open", isOpen);
  menuToggle.setAttribute("aria-expanded", String(isOpen));
  menuToggle.setAttribute("aria-label", isOpen ? "Close navigation menu" : "Open navigation menu");
};

const showPage = (pageName, updateUrl = true, sectionId = "") => {
  const targetPanel = document.querySelector(`[data-page-panel="${pageName}"]`);

  if (!targetPanel) {
    return;
  }

  const wasHidden = targetPanel.hidden;
  const frame = targetPanel.querySelector(".project-frame");
  document.body.classList.toggle("life-atlas-active", pageName === "life-atlas");
  document.body.classList.toggle("framed-project-active", Boolean(frame));

  pagePanels.forEach((panel) => {
    const isActive = panel === targetPanel;
    panel.hidden = !isActive;
    panel.classList.toggle("active-page", isActive);
  });

  navLinks.forEach((link) => {
    const navPages = (link.dataset.navPages || link.dataset.page || "").split(" ");
    link.classList.toggle("active", navPages.includes(pageName));
  });

  subnavLinks.forEach((link) => {
    const isActiveProjectArticle = Boolean(link.dataset.section) && link.dataset.section === sectionId;
    const isActivePage = !link.dataset.section && link.dataset.page === pageName;
    link.classList.toggle("active", isActiveProjectArticle || isActivePage);
  });

  updateProjectsView(pageName, sectionId);

  if (updateUrl) {
    history.pushState({ pageName, sectionId }, "", sectionId ? `#${sectionId}` : `#${pageName}`);
  }

  if (pageName !== "mobility" || wasHidden || updateUrl) {
    targetPanel.focus({ preventScroll: true });
  }

  if (pageName === "projects" && sectionId) {
    document.getElementById(sectionId)?.scrollIntoView({ block: "start" });
  }

  if (pageName === "thoughts") {
    loadThoughts();
  }

  if (pageName === "life-atlas") {
    loadLifeAtlas();
  }

  if (pageName === "mobility") {
    loadMobility();
  }

  if (frame && !frame.hasAttribute("src")) {
    frame.src = frame.dataset.src;
  }
};

function loadLifeAtlas() {
  if (lifeAtlasLoaded) {
    return;
  }

  const frame = document.querySelector("#life-atlas-frame");
  const loading = document.querySelector("#life-atlas-loading");
  if (!frame?.dataset.src) {
    return;
  }

  lifeAtlasLoaded = true;
  frame.addEventListener("load", () => {
    if (loading) {
      loading.hidden = true;
    }
    frame.classList.add("is-loaded");
  }, { once: true });
  frame.src = frame.dataset.src;
}

async function loadMobility() {
  const root = document.getElementById("mobility-root");

  try {
    mobilityModule ??= import("./mobility/app.js?v=20261112-activity-calendar");
    const { renderMobility } = await mobilityModule;
    const { pageName, sectionId } = resolveRoute();
    if (pageName === "mobility") renderMobility(root, sectionId);
  } catch {
    root.querySelector("[role='status']").textContent = "Couldn’t load the mobility tracker. Reload the page to try again.";
  }
}

const updateProjectsView = (pageName, sectionId) => {
  if (!projectIndex) {
    return;
  }

  const isProjectArticle = pageName === "projects" && Boolean(sectionId);
  projectIndex.hidden = isProjectArticle;

  projectArticles.forEach((article) => {
    article.hidden = !(isProjectArticle && article.id === sectionId);
  });
};

pageLinks.forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    showPage(link.dataset.page, true, link.dataset.section || "");
    setMenuOpen(false);
  });
});

if (menuToggle) {
  menuToggle.addEventListener("click", () => {
    const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
    setMenuOpen(!isOpen);
  });
}

document.addEventListener("click", (event) => {
  if (!sidebar || !sidebar.classList.contains("menu-open")) {
    return;
  }

  if (!sidebar.contains(event.target)) {
    setMenuOpen(false);
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    setMenuOpen(false);
  }
});

function showCurrentRoute() {
  const route = resolveRoute();
  showPage(route.pageName, false, route.sectionId);
}

window.addEventListener("popstate", showCurrentRoute);
window.addEventListener("hashchange", showCurrentRoute);
showCurrentRoute();

async function loadThoughts() {
  if (thoughtsLoaded || !thoughtsList) {
    return;
  }

  thoughtsLoaded = true;
  setThoughtsStatus("Fetching latest notes.");
  thoughtsList.replaceChildren();

  try {
    const response = await fetch(thoughtsApiBase);
    if (!response.ok) {
      throw new Error(`Unable to load thoughts (${response.status})`);
    }

    const payload = await response.json();
    const keys = (payload.keys || [])
      .map((item) => item.key)
      .filter((key) => key.startsWith("entries/"))
      .sort((a, b) => thoughtIdFromKey(b) - thoughtIdFromKey(a));

    if (keys.length === 0) {
      setThoughtsStatus("No thoughts published yet.");
      return;
    }

    const thoughts = await Promise.all(keys.map((key) => fetchThought(key)));
    renderThoughts(thoughts.filter(Boolean));
  } catch (error) {
    thoughtsLoaded = false;
    setThoughtsStatus(error.message || "Unable to load thoughts.");
  }
}

async function fetchThought(key) {
  const response = await fetch(`${thoughtsApiBase}/${key}`);
  if (!response.ok) {
    throw new Error(`Unable to load ${key} (${response.status})`);
  }

  const thought = await response.json();
  if (typeof thought.text !== "string" || !thought.text.trim()) {
    return null;
  }

  return thought;
}

function renderThoughts(thoughts) {
  if (!thoughtsList) {
    return;
  }

  thoughtsList.replaceChildren();
  if (thoughts.length === 0) {
    setThoughtsStatus("No thoughts published yet.");
    return;
  }

  thoughts.forEach((thought) => {
    const article = document.createElement("article");
    const number = document.createElement("span");
    const text = document.createElement("p");

    article.className = "thought-entry";
    number.className = "thought-number";
    number.textContent = `#${thought.id}`;
    text.className = "thought-text";
    text.textContent = thought.text;

    article.append(number, text);
    thoughtsList.append(article);
  });

  setThoughtsStatus("");
}

function thoughtIdFromKey(key) {
  const id = Number(key.split("/").pop());
  return Number.isFinite(id) ? id : 0;
}

function setThoughtsStatus(message) {
  if (thoughtsStatus) {
    thoughtsStatus.textContent = message;
  }
}
