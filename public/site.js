const menuButton = document.querySelector(".menu-toggle");
const primaryNav = document.querySelector("#primary-nav");
const sidebar = document.querySelector("#docs-sidebar");

menuButton?.addEventListener("click", () => {
  const open = menuButton.getAttribute("aria-expanded") !== "true";
  menuButton.setAttribute("aria-expanded", String(open));
  menuButton.setAttribute(
    "aria-label",
    open ? "Close navigation" : "Open navigation"
  );
  primaryNav?.classList.toggle("is-open", open);
  sidebar?.classList.toggle("is-open", open);
});

const searchInput = document.querySelector("#site-search");
const searchResults = document.querySelector("#search-results");
const searchShortcut = document.querySelector(".search-key");
const browserPlatform =
  navigator.userAgentData?.platform || navigator.platform || "";
const isMacPlatform = /mac|iphone|ipad/i.test(browserPlatform);
let searchIndex;

if (searchShortcut && !isMacPlatform) {
  const controlKey = document.createElement("kbd");
  controlKey.textContent = "Ctrl";
  const searchKey = document.createElement("kbd");
  searchKey.textContent = "K";
  searchShortcut.replaceChildren(controlKey, searchKey);
}

async function loadSearchIndex() {
  if (!searchIndex) {
    const response = await fetch("/search-index.json");
    if (!response.ok) throw new Error("Search index could not be loaded");
    searchIndex = await response.json();
  }
  return searchIndex;
}

function showResults(items, query) {
  searchResults.replaceChildren();
  if (!query) {
    searchResults.classList.remove("is-open");
    return;
  }

  for (const item of items.slice(0, 8)) {
    const link = document.createElement("a");
    link.href = item.route;
    const title = document.createElement("strong");
    title.textContent = item.title;
    const summary = document.createElement("small");
    summary.textContent = item.description;
    link.append(title, summary);
    searchResults.append(link);
  }

  if (!items.length) {
    const empty = document.createElement("small");
    empty.className = "search-empty";
    empty.textContent = "No matching pages";
    searchResults.append(empty);
  }
  searchResults.classList.add("is-open");
}

searchInput?.addEventListener("input", async () => {
  const query = searchInput.value.trim().toLowerCase();
  if (query.length < 2) {
    showResults([], "");
    return;
  }

  try {
    const index = await loadSearchIndex();
    const matches = index.filter((item) =>
      `${item.title} ${item.description} ${item.text}`
        .toLowerCase()
        .includes(query)
    );
    showResults(matches, query);
  } catch {
    showResults([], query);
  }
});

searchInput?.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    searchInput.value = "";
    showResults([], "");
  }
});

document.addEventListener("click", (event) => {
  if (!event.target.closest(".header-tools"))
    searchResults?.classList.remove("is-open");
});

document.addEventListener("keydown", (event) => {
  const modifierPressed = isMacPlatform ? event.metaKey : event.ctrlKey;
  if (modifierPressed && event.key.toLowerCase() === "k") {
    event.preventDefault();
    searchInput?.focus();
  }
});

async function copyCodeToClipboard(code) {
  try {
    await navigator.clipboard.writeText(code);
    return;
  } catch {
    const textarea = document.createElement("textarea");
    textarea.value = code;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.append(textarea);
    textarea.select();
    const copied = document.execCommand("copy");
    textarea.remove();
    if (!copied) throw new Error("Clipboard copy failed");
  }
}

document.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-copy-code]");
  if (!button) return;

  const code = button.closest(".code-frame")?.querySelector("pre code");
  if (!code) return;

  const originalLabel = button.textContent;
  try {
    await copyCodeToClipboard(code.textContent);
    button.textContent = "Copied";
    button.setAttribute("aria-label", "Code copied");
  } catch {
    button.textContent = "Copy failed";
    button.setAttribute("aria-label", "Copy failed");
  }

  window.setTimeout(() => {
    button.textContent = originalLabel;
    button.setAttribute("aria-label", "Copy code");
  }, 1600);
});

const githubStarCount = document.querySelector("[data-github-star-count]");
if (githubStarCount) {
  const cacheKey = "hmpl-github-star-count";
  let cachedStars;

  try {
    cachedStars = JSON.parse(sessionStorage.getItem(cacheKey) || "null");
  } catch {
    cachedStars = null;
  }

  const formatStarCount = (count) =>
    new Intl.NumberFormat("en", {
      notation: "compact",
      maximumFractionDigits: 1
    }).format(count);

  if (Number.isInteger(cachedStars?.count)) {
    githubStarCount.textContent = formatStarCount(cachedStars.count);
  }

  const cacheIsFresh =
    Number.isFinite(cachedStars?.updatedAt) &&
    Date.now() - cachedStars.updatedAt < 30 * 60 * 1000;

  if (!cacheIsFresh) {
    fetch("https://api.github.com/repos/hmpl-language/hmpl", {
      headers: { Accept: "application/vnd.github+json" }
    })
      .then((response) => {
        if (!response.ok) throw new Error("GitHub API request failed");
        return response.json();
      })
      .then((repository) => {
        if (!Number.isInteger(repository.stargazers_count)) {
          throw new Error("GitHub API returned an invalid star count");
        }

        githubStarCount.textContent = formatStarCount(
          repository.stargazers_count
        );
        try {
          sessionStorage.setItem(
            cacheKey,
            JSON.stringify({
              count: repository.stargazers_count,
              updatedAt: Date.now()
            })
          );
        } catch {
          // The live count still works when browser storage is unavailable.
        }
      })
      .catch(() => {
        if (!Number.isInteger(cachedStars?.count)) {
          githubStarCount.textContent = "—";
        }
      });
  }
}

const contributorsGrid = document.querySelector("[data-github-contributors]");
const contributorsStatus = document.querySelector("[data-contributors-status]");

if (contributorsGrid) {
  const contributorsCacheKey = "hmpl-github-contributors";
  let cachedContributors;

  try {
    cachedContributors = JSON.parse(
      sessionStorage.getItem(contributorsCacheKey) || "null"
    );
  } catch {
    cachedContributors = null;
  }

  const renderContributors = (contributors) => {
    const fragment = document.createDocumentFragment();
    for (const contributor of contributors) {
      if (
        !contributor.login ||
        !contributor.avatar_url ||
        !contributor.html_url
      ) {
        continue;
      }

      const link = document.createElement("a");
      link.className = "contributor-card";
      link.href = contributor.html_url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.title = contributor.login;

      const avatar = document.createElement("img");
      avatar.src = contributor.avatar_url;
      avatar.alt = `${contributor.login} avatar`;
      avatar.loading = "lazy";
      avatar.width = 56;
      avatar.height = 56;

      const name = document.createElement("span");
      name.textContent = contributor.login;
      link.append(avatar, name);
      fragment.append(link);
    }

    const featuredCards = [
      ...contributorsGrid.querySelectorAll("[data-featured-contributor]")
    ];
    contributorsGrid.replaceChildren(fragment, ...featuredCards);
    if (contributorsStatus) contributorsStatus.hidden = true;
  };

  const cacheIsFresh =
    Array.isArray(cachedContributors?.items) &&
    Date.now() - cachedContributors.savedAt < 60 * 60 * 1000;

  if (Array.isArray(cachedContributors?.items)) {
    renderContributors(cachedContributors.items);
  }

  if (!cacheIsFresh) {
    (async () => {
      try {
        const contributors = [];
        let pageNumber = 1;

        while (true) {
          const response = await fetch(
            `https://api.github.com/repos/hmpl-language/hmpl/contributors?per_page=100&page=${pageNumber}`,
            { headers: { Accept: "application/vnd.github+json" } }
          );
          if (!response.ok) throw new Error("Contributor request failed");

          const page = await response.json();
          if (!Array.isArray(page) || page.length === 0) break;
          contributors.push(...page);
          if (page.length < 100) break;
          pageNumber += 1;
        }

        renderContributors(contributors);
        try {
          sessionStorage.setItem(
            contributorsCacheKey,
            JSON.stringify({ items: contributors, savedAt: Date.now() })
          );
        } catch {
          // Avatars still render when browser storage is unavailable.
        }
      } catch {
        if (!cachedContributors?.items?.length && contributorsStatus) {
          contributorsStatus.textContent =
            "Contributor avatars could not be loaded right now.";
        }
      }
    })();
  }
}

const unifiedDocs = document.querySelector("[data-unified-docs]");
if (unifiedDocs) {
  const sidebarLinks = [
    ...document.querySelectorAll("#docs-sidebar a[data-doc-target]")
  ];

  const updateActiveDocumentationLink = () => {
    const activationLine = Math.min(220, window.innerHeight * 0.32);
    let activeLink = sidebarLinks[0];
    let activeTop = Number.NEGATIVE_INFINITY;

    for (const link of sidebarLinks) {
      const target = document.getElementById(link.dataset.docTarget);
      if (!target) continue;

      const targetTop = target.getBoundingClientRect().top;
      if (targetTop <= activationLine && targetTop > activeTop) {
        activeLink = link;
        activeTop = targetTop;
      }
    }

    for (const link of sidebarLinks) {
      const active = link === activeLink;
      link.classList.toggle("active", active);
      if (active) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
  };

  window.addEventListener("scroll", updateActiveDocumentationLink, {
    passive: true
  });
  window.addEventListener("resize", updateActiveDocumentationLink);
  window.addEventListener("hashchange", updateActiveDocumentationLink);
  updateActiveDocumentationLink();
}
