# HMPL Documentation Site

The site is generated as static HTML from Markdown and uses no frontend or site framework.

## Requirements

- Node.js 18 or newer

## Development

```sh
npm install
npm start
```

`npm start` and `npm run dev` build the site, serve it at `http://localhost:4321`, and watch Markdown, scripts, styles, and assets. Changes rebuild the site and automatically reload connected browser tabs. Set `PORT` to use another port.

## Build and preview

```sh
npm run build
npm run preview
```

Static output is written to `dist/`. `npm run preview` serves the existing build without watching files. Deploy the contents of `dist/` to any static host.

## Content and assets

- Documentation Markdown: `src/content/docs/`
- Homepage Markdown: `src/home.md`
- Static assets and site styling: `public/`
- Markdown-to-HTML generator: `scripts/build.js`
- Local static server: `scripts/serve.js`
