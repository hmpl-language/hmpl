---
layout: post
title: "Migrating from HTMX and Alpine.js to HMPL"
date: 2026-12-13 00:00:00 +0000
categories: blog
tags: [HMPL, HTMX, Alpine.js, JavaScript, migration, web-development, HTML]
---

HTMX and Alpine.js make interactive pages possible without a large client-side framework. HMPL shares some of their use cases, but takes a server-oriented approach: a request returns HTML, and a request block determines where that HTML appears.

This guide compares common interactions and shows how to move them to HMPL. It also points out where the tools are different, so you can decide which parts of an application make sense to migrate.

<!--more-->

{% raw %}

## Before you start

Install HMPL with `npm install hmpl-js`. Each HMPL example below is a template: insert it into the `compile` call and mount the resulting instance once.

```html
<div id="app"></div>
```

```javascript
import { compile } from "hmpl-js";

const templateFn = compile(`...`);
document.getElementById("app").appendChild(templateFn().response);
```

Replace `...` with one of the HMPL templates. The examples assume the endpoints return HTML with a `text/html` Content-Type. Requests without an `after` trigger start when the template instance is created, unless an interval is configured.

## Moving from HTMX

Both HTMX and HMPL can request server-rendered HTML in response to an event. HTMX configures the request with attributes on an element; HMPL uses a request block inside a compiled template.

| HTMX | HMPL | What changes |
| --- | --- | --- |
| `hx-get`, `hx-post` | `src` and `method` | The response is rendered at the request block. |
| `hx-trigger="click"` | `after="click:#button"` | The event target must be inside the same HMPL template. |
| `hx-trigger="load"` | Omit `after` | A request without an interval starts on instance creation. |
| `hx-target` and `hx-swap` | Place the request block at the output location | Arbitrary targets and swap strategies are not direct equivalents. |
| `hx-indicator` | `indicator` blocks | HMPL renders request-state markup at the block. |
| `hx-trigger="every 5s"` | `interval=5000` | The interval is specified in milliseconds. |

### Load HTML on click

With HTMX:

```html
<button hx-get="/api/message" hx-target="#result">Load message</button>
<div id="result"></div>
```

With HMPL:

```html
<div>
  <button id="load-message" type="button">Load message</button>
  <div id="result">
    {{#request src="/api/message" after="click:#load-message"}}{{/request}}
  </div>
</div>
```

The button and the request block are in the same template because HMPL scopes `after` selectors to that template. The returned fragment appears inside `#result` at the request block, replacing its previous response.

### Submit a form

HTMX can submit a form and render the response in a target:

```html
<form hx-post="/api/profile" hx-target="#result">
  <input name="name" required>
  <button type="submit">Save</button>
</form>
<div id="result"></div>
```

The equivalent HMPL workflow puts the form and request block in the same template:

```html
<div>
  <form id="profile" onsubmit="event.preventDefault()">
    <input name="name" required>
    <button type="submit">Save</button>
  </form>
  <div id="result">
    {{#request src="/api/profile" method="POST" after="submit:#profile" autoBody=true}}{{/request}}
  </div>
</div>
```

The form handler prevents the browser's default submission; `autoBody=true` creates `FormData` from the form. You can use a JavaScript submit listener instead of an inline handler, particularly if your Content Security Policy disallows inline scripts. Unlike a default HTMX form submission, `FormData` is sent as multipart data, so verify that the endpoint accepts it.

### Poll for updates

An HTMX element can request a fragment every five seconds:

```html
<div hx-get="/api/status" hx-trigger="every 5s"></div>
```

The HMPL template uses an interval in milliseconds:

```html
<div>
  {{#request src="/api/status" interval=5000}}{{/request}}
</div>
```

The timer starts when the instance is created, and the first request is sent after five seconds. HMPL also exposes a function for stopping the interval through the request context.

### HTMX features that do not map directly

HMPL renders at the request block rather than providing HTMX swap modes such as `outerHTML`, `beforeend`, and out-of-band swaps. HTMX trigger modifiers, history management, and extensions also need a separate solution. Keep HTMX for those interactions or implement the required behavior in application code.

## Moving from Alpine.js

Alpine.js is centered on client-side reactive state. HMPL is useful for the subset of interactions where a server can own the state and return the resulting HTML; it does not replace Alpine's general-purpose reactivity.

| Alpine.js | HMPL | What changes |
| --- | --- | --- |
| `@click` with `fetch` | `request` with `after` | HMPL requests and renders an HTML fragment. |
| `@submit.prevent` with `fetch` | `after="submit:#form"`, `method`, and `autoBody` | Prevent the default submit separately and return HTML from the server. |
| `x-show` for loading or errors | `indicator` blocks | Indicators represent request states, not arbitrary conditions. |
| `x-init` fetching data | A `request` without `after` | The request starts when the instance is created. |
| `x-data`, `x-model`, `x-text`, `x-bind`, `x-for`, `x-if` | No direct equivalent | Keep client state in Alpine or JavaScript, or move state and rendering to the server. |

### Replace a fetch-and-render interaction

An Alpine component can fetch an HTML fragment and insert it with `x-html`:

```html
<div x-data="{ html: '' }">
  <button type="button" @click="html = await (await fetch('/api/message')).text()">Load message</button>
  <div x-html="html"></div>
</div>
```

HMPL expresses the same server-driven workflow with a request block:

```html
<div>
  <button id="load-message" type="button">Load message</button>
  <div>
    {{#request src="/api/message" after="click:#load-message"}}{{/request}}
  </div>
</div>
```

The form example above also applies when replacing an Alpine `@submit.prevent` handler that sends `FormData` and renders server-returned HTML. If the Alpine component currently fetches JSON and renders it on the client, the endpoint or an intermediate server route must instead produce HTML.

### Show loading and error states

An Alpine component might set a `loading` property during a fetch and use `x-show` to display a message. In HMPL, request indicators render at the request block:

```html
<div>
  <button id="load" type="button">Load</button>
  {{#request src="/api/message" after="click:#load"}}
    {{#indicator trigger="pending"}}<p>Loading...</p>{{/indicator}}
    {{#indicator trigger="error"}}<p>Could not load the message.</p>{{/indicator}}
  {{/request}}
</div>
```

The `error` indicator covers HTTP errors and rejected requests. These indicators describe request states, not arbitrary reactive conditions or an existing element elsewhere on the page.

### Decide where state belongs

Moving a counter, filter, or list from `x-data` and `x-for` to HMPL is an architectural change. The server must receive the action or form data, determine the state for the user or session, and return the updated HTML. A local dropdown, instant input binding, transition, or client-side store may be better left in Alpine or implemented in JavaScript. Alpine and HMPL can also coexist on the same page.

## Next steps

Start with one server-driven interaction, confirm the endpoint's response and form encoding, and move its output location into a request block. Review response sanitization and trust boundaries before rendering HTML from a server.

For more details, see the [HTMX migration guide](https://hmpl-lang.dev/docs/#migration-from-htmx), the [Alpine.js migration guide](https://hmpl-lang.dev/docs/#migration-from-alpinejs), and the [HMPL security documentation](https://hmpl-lang.dev/docs/#about/security).

{% endraw %}