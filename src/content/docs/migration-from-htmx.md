---
title: Migration from HTMX to HMPL
description: Migrate server-rendered interactions from HTMX to HMPL
keywords: htmx migration, hmpl, server rendered html, requests, forms, polling
---

HTMX and HMPL can both request HTML from a server and update a page in response to user actions. HMPL uses request blocks inside a compiled template instead of HTMX attributes. This guide maps common workflows, not every HTMX feature.

The HMPL examples assume `compile` is imported from `hmpl-js` and an element with `id="app"` exists. Compile and mount each example once:

```js
import { compile } from "hmpl-js";

const templateFn = compile(`...`);
document.getElementById("app").appendChild(templateFn().response);
```

Replace `...` with an HMPL template below. The endpoints must return HTML with a `text/html` Content-Type.

## Feature mapping

| HTMX | HMPL | Difference |
| --- | --- | --- |
| `hx-get`, `hx-post`, and other HTTP methods | `src` and `method` on `request` | Responses are rendered at the request block. |
| `hx-trigger="click"` or `hx-trigger="submit"` | `after="click:#button"` or `after="submit:#form"` | The selector must match an element in the same compiled template. |
| `hx-trigger="load"` | Omit `after` | The request starts when the template instance is created. |
| `hx-target` and `hx-swap` | Place the request block at the desired output location | HMPL does not provide equivalent arbitrary targets or swap strategies. |
| Form submission | `method="POST"` and `autoBody=true` | HMPL sends `FormData`; check that the server accepts it. |
| `hx-indicator` | `indicator` blocks or `indicators` | HMPL renders status-specific markup at the request block. |
| `hx-trigger="every 5s"` | `interval=5000` | The interval is in milliseconds and can be stopped through request context. |

## Load a fragment on click

HTMX:

```html
<button hx-get="/api/message" hx-target="#result">Load message</button>
<div id="result"></div>
```

HMPL template:

```html
<div>
  <button id="load-message" type="button">Load message</button>
  <div id="result">
    {{#request src="/api/message" after="click:#load-message"}}{{/request}}
  </div>
</div>
```

The button and request block are in the same template because `after` selectors are scoped to that template. The server response replaces the previous response at the block; the surrounding `#result` remains in place. For an initial request, omit `after`.

## Submit a form

HTMX:

```html
<form hx-post="/api/profile" hx-target="#result">
  <input name="name" required>
  <button type="submit">Save</button>
</form>
<div id="result"></div>
```

HMPL template:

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

The form handler prevents the default submission; HMPL sends the form as `FormData`. You can use a JavaScript submit listener instead of an inline handler, particularly when your Content Security Policy disallows inline scripts. Unlike a default HTMX form submission, this is multipart form data, so update the endpoint if necessary. For custom headers or a different body, use a [request initialization function](/types#hmplrequestinitfunction).

## Loading and error states

HTMX commonly shows an element with `hx-indicator` while a request is in flight. HMPL can render loading and error markup at the response location:

```html
<div>
  <button id="load" type="button">Load</button>
  {{#request src="/api/message" after="click:#load"}}
    {{#indicator trigger="pending"}}<p>Loading...</p>{{/indicator}}
    {{#indicator trigger="error"}}<p>Could not load the message.</p>{{/indicator}}
  {{/request}}
</div>
```

`error` covers failed HTTP responses and rejected requests. Indicators are not the same as toggling an existing element elsewhere; see [indicator](/block-helpers/indicator).

## Poll for updates

HTMX:

```html
<div hx-get="/api/status" hx-trigger="every 5s"></div>
```

HMPL template:

```html
<div>
  {{#request src="/api/status" interval=5000}}{{/request}}
</div>
```

Without `after`, the timer starts when the template instance is created; the first request is sent after the interval. See [interval](/block-helpers/request#interval) for event-triggered polling and stopping an interval.

## What needs a different approach

- HTMX swap modes such as `outerHTML`, `beforeend`, and out-of-band swaps have no direct request-block equivalent. Move the block to the intended location or use application JavaScript for a different update strategy.
- HTMX trigger modifiers, history management, and extensions are not direct HMPL equivalents. Retain HTMX for those interactions or implement them separately.
- Review response handling and security when moving endpoints. HMPL expects HTML by default; see [server configuration](/server-configuration) and [security](/about/security).