---
title: Migration from Alpine.js to HMPL
description: Migrate server-driven Alpine.js interactions to HMPL
keywords: alpine.js migration, hmpl, server rendered html, forms, loading state
---

Alpine.js manages client-side state and behavior in HTML. HMPL instead requests server-rendered HTML and inserts it at a request block. You can migrate interactions where the server owns the state and renders the result, but HMPL is not a fully replacement for Alpine's reactive directives.

The HMPL examples assume `compile` is imported from `hmpl-js` and an element with `id="app"` exists. Compile and mount each example once:

```js
import { compile } from "hmpl-js";

const templateFn = compile(`...`);
document.getElementById("app").appendChild(templateFn().response);
```

Replace `...` with an HMPL template below. The endpoints must return HTML with a `text/html` Content-Type.

## Feature mapping

| Alpine.js | HMPL | Difference |
| --- | --- | --- |
| `@click` with `fetch` | `request` with `after="click:#button"` | HMPL requests and renders an HTML response; selectors are scoped to the template. |
| `@submit.prevent` with `fetch` | `after="submit:#form"`, `method`, and `autoBody` | HMPL can send form data and render the returned HTML. |
| `x-show` for loading or errors | `indicator` blocks | Indicators represent request states, not arbitrary reactive conditions. |
| `x-init` fetching data | A `request` without `after` | The request starts when the template instance is created. |
| `x-data`, `x-model`, `x-text`, `x-bind`, `x-for`, `x-if` | No direct equivalent | Keep client-side state in Alpine or JavaScript, or move state and rendering to the server. |

## Load server-rendered content

Alpine.js, using an HTML endpoint:

```html
<div x-data="{ html: '' }">
  <button type="button" @click="html = await (await fetch('/api/message')).text()">Load message</button>
  <div x-html="html"></div>
</div>
```

HMPL template:

```html
<div>
  <button id="load-message" type="button">Load message</button>
  <div>
    {{#request src="/api/message" after="click:#load-message"}}{{/request}}
  </div>
</div>
```

Both examples insert server-provided HTML. The button and the request block must be in the same compiled HMPL template. Omit `after` to request the fragment on initialization instead of on click.

## Submit form data and render the result

Alpine.js:

```html
<div x-data="{ html: '' }">
  <form @submit.prevent="html = await (await fetch('/api/profile', { method: 'POST', body: new FormData($el) })).text()">
    <input name="name" required>
    <button type="submit">Save</button>
  </form>
  <div x-html="html"></div>
</div>
```

HMPL template:

```html
<div>
  <form id="profile" onsubmit="event.preventDefault()">
    <input name="name" required>
    <button type="submit">Save</button>
  </form>
  <div>
    {{#request src="/api/profile" method="POST" after="submit:#profile" autoBody=true}}{{/request}}
  </div>
</div>
```

The form handler prevents the default submission; HMPL builds `FormData` from the form. You can use a JavaScript submit listener instead of an inline handler, particularly when your Content Security Policy disallows inline scripts. The endpoint must accept multipart form data and return an HTML fragment. Use a [request initialization function](/types#hmplrequestinitfunction) for a custom body or headers.

## Show request states

An Alpine component might set a `loading` property around a fetch and use `x-show` to display a message. HMPL provides request-specific indicators:

```html
<div>
  <button id="load" type="button">Load</button>
  {{#request src="/api/message" after="click:#load"}}
    {{#indicator trigger="pending"}}<p>Loading...</p>{{/indicator}}
    {{#indicator trigger="error"}}<p>Could not load the message.</p>{{/indicator}}
  {{/request}}
</div>
```

Indicators render at the request block and cannot replace arbitrary `x-show` conditions. See [indicator](/block-helpers/indicator) for supported states.

## Move reactive UI to the server

For a counter, filter, or list currently rendered with `x-text`, `x-model`, or `x-for`, migration requires an architectural change: send the action or form data to an endpoint, persist or derive the state there, and return the updated HTML. Place the HMPL request block where that HTML should appear. The server must also define how state is associated with a user or session.

Purely local interactions such as a dropdown, instant input binding, transitions, and client-side stores do not have direct HMPL equivalents. Keep Alpine.js alongside HMPL or implement those behaviors in JavaScript when a server round trip is unnecessary.

Review [server configuration](/server-configuration) and [security](/about/security) before rendering server-provided HTML.