---
title: Introduction
description: Learn about HMPL
keywords: >-
  hmpl introduction, lightweight template language, server driven ui, hmpl vs
  htmx, json5 integration, dompurify support
---

🌐 HMPL (/ˈhæmpəl/ portmanteau of the words Cample and HTML) is a small template language for displaying UI from server to client. It is based on <em>customizable</em> requests sent to the server via <a href="https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API">fetch</a> and processed into ready-made HTML. The language is syntactically object-based and integrated with <a href="https://www.npmjs.com/package/json5">JSON5</a> and <a href="https://www.npmjs.com/package/dompurify">DOMPurify</a>. Reduce the size of your javascript files and display the same UI as if it was written in a modern framework!

<div style="margin:2rem 0; height:400px;">
  <iframe
    width="1920"
    height="1080"
    src="https://www.youtube.com/embed/2Md6S9Cb1Q0"
    style="height:100%;width:100%;"
    title="HMPL Promo"
    frameborder="0"
    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
    allowfullscreen
  ></iframe>
</div>

## How it works?

The HTML you use on your site is enhanced by adding special blocks that resemble components in syntax, but are more like "helper blocks" like in Handlebars.

In these blocks you describe the request that will be sent to the server to get the finished components from there. This includes HTTP methods, request frequency and many other things that are [used](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch) when talking about fetch.

To describe it more briefly, it is something in between HTMX and EJS 👀.

## Why HMPL?

Unlike other similar modules, the template language provides more complete customization due to a well-thought-out balance between HTML and JS. HMPL supports modern EcmaScript standards - thanks to its well-thought-out functionality, you will not depend on versions.

Also, the template language format itself allows you to work with `.hmpl` extension files if you use [Vite](/vite-plugin) or [WebPack](/webpack).

## Official Tools

HMPL provides a set of tools to streamline development and integration with popular editors and build systems. These tools are designed to simplify working with .hmpl files, enabling developers to write, compile, and manage HMPL projects efficiently and consistently.
<br></br>
The official HMPL tools include support for VSCode, Vite, and Webpack, offering features such as syntax highlighting, autocompletion, hot module replacement, and seamless compilation. Together, they ensure a smooth development experience and help maintain high-quality code across projects.

<div style="display:flex; justify-content:space-between; gap:1rem; flex-wrap:wrap;">

  <div style="flex:1; display:flex; align-items:flex-start; gap:1rem; min-width:100px;margin-top:16px;">
    <img src="/images/vscode.png" alt="VSCode Logo" width="100" />
    <div style="display:flex; flex-direction:column;">
      <a href="https://marketplace.visualstudio.com/items?itemName=hmpl-language.hmpl-vscode" style="color:#0066cc; text-decoration:underline; font-weight:600;">VS Code Extension</a>
      <span style="color:#000; font-style:italic; font-size:0.9rem;">Official HMPL language support for VS Code.</span>
    </div>
  </div>

  <div style="flex:1; display:flex; align-items:flex-start; gap:1rem; min-width:100px;">
    <img src="/images/vite_plugin.png" alt="Vite Logo" width="100" />
    <div style="display:flex; flex-direction:column;">
      <a href="https://www.npmjs.com/package/vite-plugin-hmpl" style="color:#0066cc; text-decoration:underline; font-weight:600;">Vite Plugin</a>
      <span style="color:#000; font-style:italic; font-size:0.9rem;">Seamless .hmpl integration with Vite.</span>
    </div>
  </div>

  <div style="flex:1; display:flex; align-items:flex-start; gap:1rem; min-width:100px;">
    <img src="/images/webpack.png" alt="Webpack Logo" width="100" />
    <div style="display:flex; flex-direction:column;">
      <a href="https://www.npmjs.com/package/hmpl-loader" style="color:#0066cc; text-decoration:underline; font-weight:600;">Webpack Loader</a>
      <span style="color:#000; font-style:italic; font-size:0.9rem;">Compile .hmpl files inside Webpack.</span>
    </div>
  </div>
</div>

## Most Frequently Asked Questions

You may have questions about the template language, here is a short list of those that were asked throughout the development cycle:

<details>
<summary>Is it necessary to use JavaScript?</summary>

No, you don't have to use it with the [hmpl-dom](/dom) module, but the template language itself is fully configured for this.

</details>

<details>
<summary>Is it safe?</summary>

Yes, the template language is completely safe, as it only accepts `text/html` by default. If you are working with an uncontrolled API, the module also provides protection against XSS attacks. See more [information about security](/about/security).

</details>

<details>
<summary>What is the difference between HTMX and Alpine.js?</summary>

We have written several articles on this topic, specifically about the differences from [HTMX](https://blog-hmpl-lang.vercel.app/blog/2024/08/10/differences-between-hmpl-and-htmx.html) and [Alpine.js](https://blog-hmpl-lang.vercel.app/blog/2025/05/03/best-alpinejs-alternative.html)

</details>

<details>
<summary>Can I use HMPL with modern frameworks?</summary>

Yes! HMPL is designed to work alongside modern frameworks. It's something in between HTMX and EJS, providing a lightweight alternative for server-client communication without the overhead of full framework implementations.

</details>

## Usage Examples

### Example 1

#### HTML before

```html
<template data-hmpl data-config-id="clicker-config">
  <div>
    <button data-action="increment" id="btn">Click!</button>
    <div>
      Clicks: {{#request src="/api/clicks" after="click:#btn"}}{{/request}}
    </div>
  </div>
</template>
<script src="https://unpkg.com/json5/dist/index.min.js"></script>
<script src="https://unpkg.com/dompurify/dist/purify.min.js"></script>
<script src="https://unpkg.com/hmpl-js/dist/hmpl.min.js"></script>
<script src="https://unpkg.com/hmpl-dom/dist/hmpl-dom.min.js"></script>
```

##### API route - /api/clicks

```php
<span class="counts"><?php $clicks ?></span>
```

##### HTML after

```html
<div>
  <button data-action="increment" id="btn">Click!</button>
  <div>Clicks: <span class="counts">0</span></div>
</div>
```

### Example 2

```javascript
import { compile } from "hmpl-js";

const templateFn = compile(
  `<div>
  <form onsubmit="function prevent(e){e.preventDefault();};return prevent(event);" id="form">
    <div class="form-example">
      <label for="login">Login: </label>
      <input type="login" name="login" id="login" required />
    </div>
    <div class="form-example">
      <input type="submit" value="Register!" />
    </div>
  </form>
  <p>
    {{#request
      src="/api/register"
      after="submit:#form"
      repeat=false
      indicators=[
        {
          trigger: "pending",
          content: "<p>Loading...</p>"
        }
      ]
    }}
    {{/request}}
  </p>
</div>`
);
const initFn = (ctx) => {
  const event = ctx.request.event;

  return {
    body: new FormData(event.target, event.submitter),
    credentials: "same-origin"
  };
};
const obj = templateFn(initFn);
const wrapper = document.getElementById("wrapper");
wrapper.appendChild(obj.response);
```
