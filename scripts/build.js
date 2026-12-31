import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import matter from "gray-matter";
import MarkdownIt from "markdown-it";
import markdownItAnchor from "markdown-it-anchor";
import markdownItContainer from "markdown-it-container";
import { createHighlighter } from "shiki";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const docsDir = path.join(root, "src/content/docs");
const homeFile = path.join(root, "src/home.md");
const publicDir = path.join(root, "public");
const outputDir = path.join(root, "dist");
const siteUrl = "https://hmpl-lang.dev";
const highlighter = await createHighlighter({
  themes: ["min-light"],
  langs: [
    "bash",
    "html",
    "http",
    "javascript",
    "json",
    "php",
    "text",
    "typescript"
  ]
});
const languageAliases = {
  hmpl: "html",
  js: "javascript",
  sh: "bash",
  ts: "typescript"
};

const navigation = [
  {
    label: "Start Here",
    links: [
      ["Introduction", "introduction"],
      ["Getting Started", "getting-started"],
      ["Installation", "installation"]
    ]
  },
  {
    label: "Syntax",
    links: [
      ["Block helper", "syntax/block-helper"],
      ["Attribute", "syntax/attribute"]
    ]
  },
  {
    label: "Objects",
    links: [
      ["hmpl", "objects/hmpl"],
      ["Instance", "objects/instance"]
    ]
  },
  {
    label: "Functions",
    links: [["template", "functions/template"]]
  },
  {
    label: "Block Helpers",
    links: [
      ["request", "block-helpers/request"],
      ["socket", "block-helpers/socket"],
      ["indicator", "block-helpers/indicator"]
    ]
  },
  {
    label: "Context",
    links: [["request", "context/request"]]
  },
  {
    label: "Types",
    links: [
      ["Types", "types"],
      ["HMPLRequestInit", "types#hmplrequestinit"],
      ["HMPLInstance", "types#hmplinstance"],
      ["HMPLInstanceContext", "types#hmplinstancecontext"],
      ["HMPLRequest", "types#hmplrequest"],
      ["HMPLRequestGet", "types#hmplrequestget"],
      ["HMPLRequestGetParams", "types#hmplrequestgetparams"],
      ["HMPLRequestInfo", "types#hmplrequestinfo"],
      ["HMPLCompile", "types#hmplcompile"],
      ["HMPLCompileOptions", "types#hmplcompileoptions"],
      ["HMPLTemplateFunction", "types#hmpltemplatefunction"],
      ["HMPLClearInterval", "types#hmplclearinterval"],
      ["HMPLAutoBodyOptions", "types#hmplautobodyoptions"],
      ["HMPLInitalStatus", "types#hmplinitalstatus"],
      ["HMPLIndicatorTrigger", "types#hmplindicatortrigger"],
      ["HMPLRequestStatus", "types#hmplrequeststatus"],
      ["HMPLContentTypes", "types#hmplcontenttypes"],
      ["HMPLDisallowedTag", "types#hmpldisallowedtag"],
      ["HMPLDisallowedTags", "types#hmpldisallowedtags"],
      ["HMPLSanitize", "types#hmplsanitize"],
      ["HMPLIndicator", "types#hmplindicator"],
      ["HMPLHeadersInit", "types#hmplheadersinit"],
      ["HMPLIdentificationRequestInit", "types#hmplidentificationrequestinit"],
      ["HMPLRequestInitFunction", "types#hmplrequestinitfunction"]
    ]
  },
  {
    label: "Essentials",
    links: [
      ["DOM", "dom"],
      ["Examples", "examples"],
      ["Server Configuration", "server-configuration"],
      ["Vite Plugin", "vite-plugin"],
      ["Webpack", "webpack"],
      ["VS Code Extension", "vs-code-extension"]
    ]
  },
  {
    label: "About",
    links: [
      ["Migration from v2 to v3", "about/migration-from-v2-to-v3-version"],
      ["Migration from HTMX", "migration-from-htmx"],
      ["Migration from Alpine.js", "migration-from-alpinejs"],
      ["Security", "about/security"],
      ["Server Side Rendering", "about/server-side-rendering"],
      [
        "Discussion and Development",
        "about/discussion-and-development-of-an-open-source-project"
      ],
      [
        "GitHub Repository with Examples",
        "about/github-repository-with-examples"
      ]
    ]
  },
  {
    label: "Reference",
    links: [
      ["Community projects", "projects"],
      ["Changelog", "changelog"]
    ]
  }
];

const markdown = new MarkdownIt({ html: true, linkify: true });
markdown.renderer.rules.fence = (tokens, index) => {
  const token = tokens[index];
  return renderCodeBlock(token.content, token.info);
};

markdown.use(markdownItAnchor);
markdown.use(markdownItContainer, "comparison", {
  render(tokens, index) {
    return tokens[index].nesting === 1
      ? '<div class="comparison-grid">\n'
      : "</div>\n";
  }
});
markdown.use(markdownItContainer, "note", {
  render(tokens, index) {
    return tokens[index].nesting === 1
      ? '<aside class="note"><strong>Note</strong>'
      : "</aside>";
  }
});

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    };
    return entities[character];
  });
}

function renderCodeBlock(code, info) {
  const requestedLanguage = info.trim().split(/\s+/)[0].toLowerCase();
  const language =
    languageAliases[requestedLanguage] || requestedLanguage || "text";
  let highlighted;

  try {
    highlighted = highlighter.codeToHtml(code, {
      lang: language,
      theme: "min-light"
    });
  } catch {
    highlighted = `<pre class="shiki min-light"><code>${escapeHtml(code)}</code></pre>`;
  }

  highlighted = highlighted.replace(
    /<pre class="([^"]*)"/,
    (_match, classes) => `<pre class="${classes} code-block"`
  );

  return `<div class="code-frame"><button class="copy-code" type="button" data-copy-code aria-label="Copy code">Copy</button>${highlighted}</div>`;
}

function getDocuments() {
  const files = [];
  const visit = (directory) => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const filePath = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        visit(filePath);
      } else if (entry.name.endsWith(".md")) {
        files.push(filePath);
      }
    }
  };
  visit(docsDir);

  return files.map((filePath) => {
    const relative = path
      .relative(docsDir, filePath)
      .replace(/\.(md|mdx)$/, "");
    const source = fs.readFileSync(filePath, "utf8");
    const parsed = matter(source);
    const content = parsed.content;
    const title =
      parsed.data.title || path.basename(relative).replace(/-/g, " ");
    const html = markdown.render(content);
    const text = html
      .replace(/<[^>]*>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    return {
      route: relative,
      title,
      description: parsed.data.description || text.slice(0, 180),
      keywords: parsed.data.keywords || "",
      html,
      text
    };
  });
}

function renderNavigation(activeTarget) {
  return navigation
    .map(({ label, links }) => {
      const items = links
        .map(([linkLabel, href]) => {
          const external = /^https?:\/\//.test(href);
          const [route, fragment] = href.split("#");
          const target = fragment || route.replace(/^\/+|\/+$/g, "");
          const link = external ? href : `/docs/#${target}`;
          const active = !external && target === activeTarget;
          const targetAttribute = external
            ? ""
            : ` data-doc-target="${escapeHtml(target)}"`;
          return `<li><a href="${escapeHtml(link)}"${targetAttribute}${active ? ' aria-current="location" class="active"' : ""}>${escapeHtml(linkLabel)}</a></li>`;
        })
        .join("");
      return `<section class="nav-group"><h2>${escapeHtml(label)}</h2><ul>${items}</ul></section>`;
    })
    .join("");
}

function renderPage(
  document,
  { home = false, unifiedDocs = false, standalone = false } = {}
) {
  const pageTitle = home
    ? "HMPL.js"
    : unifiedDocs
      ? "Documentation | HMPL.js"
      : `${document.title} | HMPL.js`;
  const route = home ? "" : unifiedDocs ? "docs" : document.route;
  const canonical = `${siteUrl}/${route ? `${route}/` : ""}`;
  const pageHeading = home
    ? ""
    : `<h1 class="page-title">${escapeHtml(unifiedDocs ? "Documentation" : document.title)}</h1>`;
  const sidebar =
    home || standalone
      ? ""
      : `<aside class="sidebar" id="docs-sidebar"><div class="sidebar-title">Documentation</div>${renderNavigation(unifiedDocs ? "introduction" : route)}</aside>`;
  const mainClass = home || standalone ? "page-grid home-grid" : "page-grid";
  const bodyClass = home
    ? "home-page"
    : standalone
      ? "standalone-page"
      : unifiedDocs
        ? "docs-page unified-docs-page"
        : "docs-page";
  const header = `<header class="masthead" id="top"><div class="header-inner"><a class="wordmark" href="/" aria-label="HMPL.js home">HMPL<span>.js</span></a><p class="tagline">Server-oriented template language for JavaScript</p><div class="header-tools"><label class="search-box"><span class="visually-hidden">Search documentation</span><input id="site-search" type="search" placeholder="Search docs" autocomplete="off"><span class="search-key" aria-hidden="true"><kbd>⌘</kbd><kbd>K</kbd></span></label><div class="search-results" id="search-results" aria-live="polite"></div><button class="menu-toggle" type="button" aria-expanded="false" aria-controls="primary-nav" aria-label="Open navigation"><span></span><span></span><span></span></button></div></div></header>`;
  const primaryNav = `<nav class="primary-nav" id="primary-nav" aria-label="Main navigation"><div class="nav-inner"><a href="/"${home ? ' aria-current="page"' : ""}>Home</a><a href="/docs/">Documentation</a><a href="/docs/#examples">Examples</a><a href="/docs/#projects">Community projects</a><a href="/reject-ui/"${standalone ? ' aria-current="page"' : ""}>#RejectUI</a><a href="https://blog-hmpl-lang.vercel.app">Blog</a><a class="github-link" href="https://github.com/hmpl-language/hmpl">GitHub <span class="github-stars" title="GitHub stars"><span class="github-star-icon" aria-hidden="true">★</span><span data-github-star-count aria-live="polite">…</span></span></a></div></nav>`;
  const bodyContent = `${pageHeading}${document.html}`;
  const schema = JSON.stringify({
    "@context": "https://schema.org",
    "@type": home ? "WebSite" : "TechArticle",
    name: document.title,
    description: document.description,
    url: canonical,
    publisher: {
      "@type": "Organization",
      name: "HMPL Language",
      url: "https://github.com/hmpl-language"
    }
  });

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(pageTitle)}</title>
  <meta name="description" content="${escapeHtml(document.description)}">
  ${document.keywords ? `<meta name="keywords" content="${escapeHtml(document.keywords)}">` : ""}
  <link rel="canonical" href="${escapeHtml(canonical)}">
  <link rel="icon" href="/favicon.ico">
  <link rel="stylesheet" href="/site.css">
  <script type="application/ld+json">${schema.replace(/</g, "\\u003c")}</script>
</head>
<body class="${bodyClass}">
  ${header}
  ${primaryNav}
  <div class="site-wrap">
    <div class="site-ribbon">Fetch HTML, render it safely, and keep apps dynamic, modern, and small</div>
    <div class="${mainClass}">
      ${sidebar}
      <main class="content-panel"${unifiedDocs ? ' data-unified-docs="true"' : ""}><article>${bodyContent}</article>${standalone ? "" : '<a class="back-to-top" href="#top" aria-label="Back to top">Back to top ↑</a>'}</main>
    </div>
  </div>
  <footer class="site-footer"><div><strong>HMPL.js</strong> · <a href="https://opensource.org">Open-source</a> server-oriented template language for JavaScript</div><div><a href="https://x.com/hmpljs">X / Twitter</a> · <a href="https://discord.com/invite/KFunMep36n">Discord</a> · <a href="https://github.com/hmpl-language/hmpl">GitHub</a> · <a href="/docs/">Documentation</a> · <a href="https://blog-hmpl-lang.vercel.app">Blog</a></div></footer>
  ${home || standalone ? "" : '<script src="/docs-demos.js" defer></script>'}
  <script src="/site.js" defer></script>
</body>
</html>`;
}

function writePage(route, html) {
  const destination = path.join(outputDir, route, "index.html");
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.writeFileSync(destination, html);
}

function renderDocumentationRedirect(document) {
  const destination = `/docs/#${document.route}`;
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="canonical" href="${siteUrl}/docs/">
  <meta http-equiv="refresh" content="0;url=${escapeHtml(destination)}">
  <title>Opening ${escapeHtml(document.title)} | HMPL.js</title>
  <script>location.replace(${JSON.stringify(destination)})</script>
</head>
<body><p>Opening <a href="${escapeHtml(destination)}">${escapeHtml(document.title)}</a> in the complete documentation.</p></body>
</html>`;
}

function rewriteDocumentationLinks(html, routes) {
  return html.replace(
    /href="\/([^"#?]+)(?:#([^\"]*))?"/g,
    (match, pathname, fragment) => {
      const route = decodeURIComponent(pathname).replace(/\/+$/g, "");
      if (!routes.has(route)) return match;
      const target = fragment || route;
      return `href="/docs/#${escapeHtml(target)}"`;
    }
  );
}

fs.rmSync(outputDir, { recursive: true, force: true });
fs.mkdirSync(outputDir, { recursive: true });
fs.cpSync(publicDir, outputDir, { recursive: true });

const documents = getDocuments();
const routes = new Set(documents.map((document) => document.route));
const missingNavigation = navigation
  .flatMap((group) => group.links.map(([, href]) => href.split("#")[0]))
  .filter((route) => route && !routes.has(route));
if (missingNavigation.length) {
  throw new Error(
    `Navigation points to missing Markdown pages: ${[...new Set(missingNavigation)].join(", ")}`
  );
}

const navigationRoutes = [
  ...new Set(
    navigation
      .flatMap(({ links }) => links.map(([, href]) => href))
      .filter((href) => !/^https?:\/\//.test(href))
      .map((href) => href.split("#")[0].replace(/^\/+|\/+$/g, ""))
      .filter((route) => routes.has(route))
  )
];
const documentByRoute = new Map(
  documents.map((document) => [document.route, document])
);
const orderedDocuments = [
  ...navigationRoutes.map((route) => documentByRoute.get(route)),
  ...documents.filter((document) => !navigationRoutes.includes(document.route))
];

for (const document of documents) {
  document.html = rewriteDocumentationLinks(document.html, routes);
}

for (const document of documents) {
  writePage(document.route, renderDocumentationRedirect(document));
}

const unifiedDocsHtml = orderedDocuments
  .map(
    ({ route, title, html }) =>
      `<section class="doc-section" id="${escapeHtml(route)}" data-doc-section="${escapeHtml(route)}"><h2 class="doc-section-title">${escapeHtml(title)}</h2>${html}</section>`
  )
  .join("\n");
writePage(
  "docs",
  renderPage(
    {
      title: "Documentation",
      description: "Complete HMPL documentation in one continuous page.",
      keywords: "hmpl documentation, hmpl guide, server templates",
      html: unifiedDocsHtml
    },
    { unifiedDocs: true }
  )
);

const homeSource = matter(fs.readFileSync(homeFile, "utf8"));
const homeHtml = rewriteDocumentationLinks(
  markdown.render(homeSource.content),
  routes
);
const homeText = homeHtml
  .replace(/<[^>]*>/g, " ")
  .replace(/\s+/g, " ")
  .trim();
writePage(
  "",
  renderPage(
    {
      title: homeSource.data.title || "HMPL.js",
      description: homeSource.data.description || homeText.slice(0, 180),
      keywords: homeSource.data.keywords || "",
      html: homeHtml
    },
    { home: true }
  )
);

const rejectUiSource = matter(
  fs.readFileSync(path.join(root, "src/reject-ui.md"), "utf8")
);
writePage(
  "reject-ui",
  renderPage(
    {
      route: "reject-ui",
      title: rejectUiSource.data.title || "Reject UI",
      description: rejectUiSource.data.description || "Reject UI",
      keywords: rejectUiSource.data.keywords || "",
      html: markdown.render(rejectUiSource.content)
    },
    { standalone: true }
  )
);

const searchIndex = documents.map(({ route, title, description, text }) => ({
  route: `/docs/#${route}`,
  title,
  description,
  text
}));
fs.writeFileSync(
  path.join(outputDir, "search-index.json"),
  JSON.stringify(searchIndex)
);

const sitemap = [`${siteUrl}/`, `${siteUrl}/docs/`, `${siteUrl}/reject-ui/`]
  .map((url) => `  <url><loc>${escapeHtml(url)}</loc></url>`)
  .join("\n");
fs.writeFileSync(
  path.join(outputDir, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap}\n</urlset>\n`
);

console.log(
  `Built homepage, unified documentation, and ${documents.length} section redirects into ${outputDir}`
);
