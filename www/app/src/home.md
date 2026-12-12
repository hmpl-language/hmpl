---
title: HMPL.js
description: HMPL.js is a lightweight server-oriented template language for JavaScript. Fetch HTML, render it safely, and keep apps dynamic, modern, and small. Alternative to HTMX and Alpine.js.
keywords: hmpl, hmpl templates, fast template engine, html templating, server side rendering, express template engine
---

# Server-oriented customizable templating for JavaScript

HMPL.js is a lightweight server-oriented template language for JavaScript. Fetch HTML, render it safely, and keep apps dynamic, modern, and small.

[Get Started](/getting-started/) [Demo Sandbox](https://codesandbox.io/p/sandbox/basic-hmpl-example-dxlgfg)

## Our syntax

:::comparison

### <span class="comparison-mark comparison-mark-negative" role="img" aria-label="Compared option">×</span> HTMX

```html
<button
  hx-get="/api/profile"
  hx-target="#out"
  hx-indicator="#load"
  hx-on="htmx:responseError:
		if(event.detail.xhr.status===401) err.hidden=false"
>
  Load
</button>

<span id="load" hidden>Loading…</span>
<div id="err" hidden>401 Unauthorized</div>
<div id="out"></div>
```

### <span class="comparison-mark comparison-mark-negative" role="img" aria-label="Compared option">×</span> Alpine.js

```html
<div x-data="{l:false,e:false,r:null}">
  <button
    @click="
		l=true; e=false;
		fetch('/api/profile').then(x=>{
			if(x.status===401) e=true; else return x.json()
		}).then(j=>r=j).finally(()=>l=false)
	"
  >
    Load
  </button>

  <span x-show="l">Loading…</span>
  <div x-show="e">401 Unauthorized</div>
  <div x-text="r?.name"></div>
</div>
```

### <span class="comparison-mark comparison-mark-positive" role="img" aria-label="HMPL option">✓</span> HMPL.js

```hmpl
<template data-hmpl>
	<div>
		<button id="btn">Load</button>

		{{#request src="/api/profile" after="click:#btn"}}
			{{#indicator trigger="pending"}}
				<span>Loading...</span>
			{{/indicator}}

			{{#indicator trigger="401"}}
				<span>401 Unauthorized</span>
			{{/indicator}}
		{{/request}}
	</div>
</template>
```

:::

## What makes it different from others?

See how HMPL.js compares to similar projects.

Bundle sizes are minified and gzipped, including dependencies, according to [Bundlephobia](https://bundlephobia.com/) (November 2026): HMPL.js 3.2.1, Alpine.js 3.17.5, and HTMX 2.0.11.

| Feature                                                   | HMPL.js  | Alpine.js | HTMX      |
| --------------------------------------------------------- | -------- | --------- | --------- |
| Bundle Size (gzipped)                                     | ~26.6 KB | ~19.1 KB  | ~18.2 KB  |
| Fetch API support                                         | Yes      | Yes       | No        |
| Support for modern ECMAScript features (related to Fetch) | Fully    | Partially | Partially |
| Support for HTTP methods OPTIONS and TRACE                | Yes      | Yes       | No        |
| RequestInit Customization                                 | Fully    | Partially | Partially |
| XSS Protection                                            | Fully    | Partially | Partially |
| EventListener support on attributes                       | Yes      | Yes       | Yes       |
| Interacting with the server                               | Fully    | Partially | Fully     |

<p class="comparison-note"><svg class="comparison-note-icon" width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="8" cy="8" r="8" fill="#0183FF"></circle><path d="M8.01297 12.0536C7.47637 12.0536 7.03979 12.4902 7.03979 13.0268C7.03979 13.5634 7.47637 14 8.01297 14C8.54957 14 8.98614 13.5634 8.98614 13.0268C8.98614 12.4902 8.54957 12.0536 8.01297 12.0536ZM8.01297 13.5219C7.73999 13.5219 7.51787 13.2998 7.51787 13.0268C7.51787 12.7538 7.73997 12.5317 8.01297 12.5317C8.28597 12.5317 8.50806 12.7538 8.50806 13.0268C8.50806 13.2998 8.28594 13.5219 8.01297 13.5219Z" fill="white"></path><path d="M8.0001 2C5.965 2 4.30933 3.65567 4.30933 5.69077C4.30933 6.22831 4.74665 6.66563 5.28419 6.66563C5.82172 6.66563 6.25904 6.22831 6.25904 5.69077C6.25904 4.73075 7.04008 3.94974 8.00008 3.94974C8.96008 3.94974 9.74111 4.73073 9.74111 5.69075C9.74111 6.65077 8.9601 7.43176 8.0001 7.43176C7.46256 7.43176 7.02524 7.86908 7.02524 8.40662V10.681C7.02524 11.2186 7.46256 11.6559 8.0001 11.6559C8.53764 11.6559 8.97496 11.2186 8.97496 10.681V9.25074C9.71026 9.04866 10.3742 8.61678 10.8607 8.02053C11.396 7.3644 11.6908 6.53698 11.6908 5.69075C11.6909 3.65567 10.0352 2 8.0001 2ZM8.68504 8.82997C8.57519 8.85392 8.49688 8.95114 8.49688 9.06355V10.6811C8.49688 10.955 8.27401 11.1778 8.0001 11.1778C7.72619 11.1778 7.50332 10.955 7.50332 10.6811V8.40664C7.50332 8.13273 7.72619 7.90986 8.0001 7.90986C9.22372 7.90986 10.2192 6.91438 10.2192 5.69077C10.2192 4.46717 9.22372 3.47164 8.0001 3.47164C6.77647 3.47164 5.78099 4.46715 5.78099 5.69075C5.78099 5.96466 5.55812 6.18753 5.28421 6.18753C5.01029 6.18753 4.78743 5.96466 4.78743 5.69075C4.78743 3.91927 6.22862 2.47808 8.0001 2.47808C9.77158 2.47808 11.2128 3.91927 11.2128 5.69073C11.2128 7.19049 10.1497 8.51075 8.68504 8.82997Z" fill="white"></path></svg><span>These comparisons are based on two articles. For more details, see <a href="https://blog-hmpl-lang.vercel.app/2025/05/03/best-alpinejs-alternative/">about Alpine</a>, <a href="https://blog-hmpl-lang.vercel.app/2024/08/10/differences-between-hmpl-and-htmx/">about HTMX</a>.</span></p>
<p class="comparison-note"><svg class="comparison-note-icon" width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="8" cy="8" r="8" fill="#0183FF"></circle><g clip-path="url(#clip0_70_443)"><path d="M3.2583 8.15021H5.48921C5.64453 8.15021 5.77046 8.27613 5.77046 8.43146V11.5094C5.77046 11.6647 5.64453 11.7906 5.48921 11.7906H3.2583C3.10298 11.7906 2.97705 11.6647 2.97705 11.5094V8.43146C2.97705 8.27613 3.10298 8.15021 3.2583 8.15021ZM5.20796 8.71271H3.53955V11.2281H5.20796V8.71271Z" fill="white"></path><path d="M6.8252 7.203H9.0561C9.21143 7.203 9.33735 7.32893 9.33735 7.48425V11.5094C9.33735 11.6647 9.21143 11.7907 9.0561 11.7907H6.8252C6.66987 11.7907 6.54395 11.6647 6.54395 11.5094V7.48425C6.54395 7.32893 6.66987 7.203 6.8252 7.203ZM8.77485 7.76551H7.10645V11.2282H8.77485V7.76551Z" fill="white"></path><path d="M10.3921 4.84595H12.623C12.7783 4.84595 12.9043 4.97187 12.9043 5.1272V11.5094C12.9043 11.6647 12.7783 11.7907 12.623 11.7907H10.3921C10.2368 11.7907 10.1108 11.6647 10.1108 11.5094V5.1272C10.1108 4.97187 10.2368 4.84595 10.3921 4.84595ZM12.3418 5.40845H10.6733V11.2282H12.3418V5.40845Z" fill="white"></path><path d="M3.25582 7.40289C3.12295 7.48297 3.08015 7.65565 3.16023 7.78853C3.24032 7.9214 3.413 7.9642 3.54588 7.88412L10.024 3.96885C10.1568 3.88877 10.1996 3.71609 10.1195 3.58321C10.0395 3.45034 9.86677 3.40754 9.7339 3.48763L3.25582 7.40289Z" fill="white"></path><path d="M8.08108 2.99592C7.9306 2.95891 7.7786 3.05089 7.74158 3.20137C7.70457 3.35186 7.79656 3.50386 7.94704 3.54087L9.53943 3.93351L9.14667 5.52624C9.10966 5.67672 9.20165 5.82872 9.35213 5.86573C9.50261 5.90274 9.65461 5.81076 9.69163 5.66028L10.1469 3.81401C10.1488 3.80798 10.1506 3.80183 10.1521 3.79557C10.1893 3.64476 10.0972 3.49234 9.94636 3.45517L8.08108 2.99592Z" fill="white"></path><path d="M2.28125 11.2281H13.7188C13.8741 11.2281 14.0001 11.3541 14.0001 11.5094V12.7317C14.0001 12.8871 13.8741 13.013 13.7188 13.013H2.28125C2.12593 13.013 2 12.8871 2 12.7317V11.5094C2 11.3541 2.12593 11.2281 2.28125 11.2281ZM13.4376 11.7907H2.5625V12.4505H13.4376V11.7907Z" fill="white"></path></g><defs><clipPath id="clip0_70_443"><rect width="12" height="12" fill="white" transform="translate(2 2)"></rect></clipPath></defs></svg><span>The project also has a comparison of the original sizes of applications. <a href="#comparisonChart">See detailed metrics below</a>.</span></p>

## We offer

### Gold Standard

This means that the process of interaction with the template language occurs in a combined format, when, unlike almost completely ignoring JS, focused only on working in the layout, you use a minimal amount of code to fully customize the request to the server. This allows you to handle a huge number of use cases.

### <span class="offer-title"><img class="offer-icon" src="/images/feature_1.svg" alt="" aria-hidden="true">Flexibility</span>

Get all the benefits of SSR without robots, regardless of the platform (be it Tilda, Vue, etc.).

### <span class="offer-title"><img class="offer-icon" src="/images/feature_2.svg" alt="" aria-hidden="true">Easy to use</span>

Get ready HTML from the server by describing only a couple of properties in the object.

### <span class="offer-title"><img class="offer-icon" src="/images/feature_3.svg" alt="" aria-hidden="true">Reliability</span>

Code coverage is [100%](https://app.codecov.io/github/hmpl-language/hmpl), which minimizes the risk of unexpected errors. HMPL.js has functionality against XSS vulnerabilities ([DOMPurify](https://npmjs.com/package/dompurify) and more).

### <span class="offer-title"><img class="offer-icon" src="/images/feature_4.svg" alt="" aria-hidden="true">Small size</span>

Get extensive server functionality stored in just about [~24 kilobytes](https://bundlephobia.com/package/hmpl-js).

## Bundle size at a glance

<figure id="comparisonChart" class="bundle-chart">
	<figcaption>Original sample application values from the comparison repository. Lower values are smaller; the source does not specify a unit.</figcaption>
	<ol class="bundle-chart-list" aria-label="Original sample application comparison values">
		<li><span class="bundle-label">HMPL</span><span class="bundle-track" aria-hidden="true"><span class="bundle-bar" style="--bar-width: 60.4%"></span></span><data class="bundle-value" value="198">198</data></li>
		<li><span class="bundle-label">Alpine</span><span class="bundle-track" aria-hidden="true"><span class="bundle-bar" style="--bar-width: 68.3%"></span></span><data class="bundle-value" value="224">224</data></li>
		<li><span class="bundle-label">Vue</span><span class="bundle-track" aria-hidden="true"><span class="bundle-bar" style="--bar-width: 71.6%"></span></span><data class="bundle-value" value="235">235</data></li>
		<li><span class="bundle-label">Angular</span><span class="bundle-track" aria-hidden="true"><span class="bundle-bar" style="--bar-width: 95.7%"></span></span><data class="bundle-value" value="314">314</data></li>
		<li><span class="bundle-label">Vanilla</span><span class="bundle-track" aria-hidden="true"><span class="bundle-bar" style="--bar-width: 100%"></span></span><data class="bundle-value" value="328">328</data></li>
	</ol>
</figure>

<p class="bundle-summary"><strong>~1.67x</strong> smaller than Vanilla · <strong>~1.14x</strong> smaller than Alpine</p>

The results are based on a comparison of the sizes of small applications presented in [this repository](https://github.com/hmpl-language/app-size-comparison).

(When the project is closer to reality, the difference increases many times over.)

## Articles

### [Differences between HMPL and HTMX](https://blog-hmpl-lang.vercel.app/blog/2024/08/10/differences-between-hmpl-and-htmx.html)

Hello everyone! In this post I would like to tell you about the differences between the HMPL template language and the HTMX library. This question often arises when first getting to know the language, so I will try to describe the differences as fully as possible...

[Read more](https://blog-hmpl-lang.vercel.app/blog/2024/08/10/differences-between-hmpl-and-htmx.html)

### [Creating a Gallery App in JavaScript with HMPL](https://blog-hmpl-lang.vercel.app/blog/2024/12/18/creating-a-gallery-app-in-javascript-with-hmpl.html)

Hello everyone! In this article I will describe the process of creating a Gallery application. You can safely take this application and edit it as you wish (you can only change the pictures there, because there is a license). It is small in functionality, but, in my opinion...

[Read more](https://blog-hmpl-lang.vercel.app/blog/2024/12/18/creating-a-gallery-app-in-javascript-with-hmpl.html)

## Contributors

<p class="contributors-status" data-contributors-status role="status" aria-live="polite">Loading contributors…</p>
<div class="contributors-grid" data-github-contributors aria-label="HMPL GitHub contributors">
	<a class="contributor-card" data-featured-contributor href="https://github.com/hmpl-language/hmpl/discussions/2">
		<img src="/images/old-contributors.png" alt="">
		<span>Old contributors</span>
	</a>
	<a class="contributor-card" data-featured-contributor href="https://github.com/hmpl-language/hmpl/issues">
		<img src="/images/you_contributor.png" alt="">
		<span>And you</span>
	</a>
</div>

<p class="contributors-cta"><a class="contributor-button" href="https://github.com/hmpl-language/hmpl/issues">Become a contributor</a></p>

## Ready to get started?

### Create modern apps much smaller

[Get started](/getting-started/)

```sh
npm i hmpl-js
```

## Example Apps

- [Gallery App](https://github.com/hmpl-language/examples/tree/main/gallery-app)
- [Landing Page](https://github.com/hmpl-language/examples/tree/main/landing)
- [Game](https://github.com/aanthonymax/ant-and-apples)

## Resources

- [Docs](/introduction/)
- [Examples](/examples/)
- [Community projects](/projects/)
- [Changelog](/changelog/)

## Follow HMPL

[X / Twitter](https://x.com/hmpljs) · [Discord](https://discord.com/invite/KFunMep36n) · [GitHub](https://github.com/hmpl-language/hmpl)

HMPL.js is a templating language, along with its official modules, distributed in an open source model. HMPL.js, together with its official modules, is not affiliated with any company registered in any country in the world.

This project has been developed with contributions from many amazing community 🌱 developers!

MIT Licensed | © 2024-2026 HMPL.js

<p class="product-hunt-badge"><a href="https://www.producthunt.com/products/hmpl-js?embed=true&amp;utm_source=badge-top-post-badge&amp;utm_medium=badge&amp;utm_campaign=badge-hmpl-3" target="_blank" rel="noopener noreferrer"><img alt="HMPL - Lightweight server-oriented template language for JavaScript | Product Hunt" width="250" height="54" src="https://api.producthunt.com/widgets/embed-image/v1/top-post-badge.svg?post_id=1053802&amp;theme=light&amp;period=daily&amp;t=1797095882781"></a></p>
