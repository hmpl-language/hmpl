---
title: Examples
description: Real-world examples and use cases for HMPL
keywords: >-
  hmpl examples, template examples, request block demo, form example, dynamic
  components, hmpl code samples
---

## Main example

<div class="docs-demo" data-demo="main-example">
  <button type="button" data-demo-action="request">Get HTML!</button>
  <p class="demo-output" data-demo-output role="status" aria-live="polite"></p>
</div>

### Source

```js v-pre
import { compile } from "hmpl-js";

const templateFn = compile(
  `
  <div>
    <button class="getHTML">Get HTML!</button>
    {{#request
      src="/api/test"
      after="click:.getHTML"
      repeat=false
    }}
      {{#indicator trigger="pending"}}
        <p>Loading...</p>
      {{/indicator}}
    {{/request}}
  </div>`
);

const wrapper = document.getElementById("wrapper");

const elementObj = templateFn();

wrapper.appendChild(elementObj.response);
```

## Registration form

<div class="docs-demo" data-demo="registration-form">
  <form>
    <label for="registration-login">Login:
      <input id="registration-login" name="login" type="text" required>
    </label>
    <label for="registration-password">Password:
      <input id="registration-password" name="password" type="password" required>
    </label>
    <button type="submit">Register!</button>
  </form>
  <p class="demo-output" data-demo-output role="status" aria-live="polite"></p>
</div>

### Source

```js v-pre
import { compile } from "hmpl-js";

const templateFn = compile(
  `<div>
  <form onsubmit="function prevent(e){e.preventDefault();};return prevent(event);" id="form">
    <div class="form-example">
      <label for="login">Login: </label>
      <input type="text" name="login" id="login" required /><br/>
      <label for="password">Password: </label>
      <input type="password" name="password" id="password" required />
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

## Working with a table

<div class="docs-demo" data-demo="product-table">
  <div class="demo-table-wrap">
    <table>
      <caption>List of products in the store</caption>
      <thead>
        <tr><th scope="col">Product name</th><th scope="col">Quantity</th></tr>
      </thead>
      <tbody>
        <tr><td>Coca Cola</td><td>10</td></tr>
        <tr><td>Lays</td><td>4</td></tr>
        <tr data-demo-loading hidden><td colspan="2">Loading...</td></tr>
      </tbody>
    </table>
  </div>
  <form>
    <label for="demo-product">Product name:
      <input id="demo-product" name="product" type="text" required>
    </label>
    <label for="demo-quantity">Quantity:
      <input id="demo-quantity" name="quantity" type="number" min="1" required>
    </label>
    <button type="submit">Add product</button>
  </form>
</div>

## Source

```js v-pre
import { compile } from "hmpl-js";

const templateFn = compile(
  `<div>
  <table>
    <caption>
      List of products in the store
    </caption>
    <thead>
      <tr>
        <th scope="col">Product name</th>
        <th scope="col">Quantity</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>Coca Cola</td>
        <td>10</td>
      </tr>
      <tr>
        <td>Lays</td>
        <td>4</td>
      </tr>
      {{#request
        src="/api/products"
        after="submit:#form"
        autoBody=true
        indicators=[
          {
            trigger: "pending",
            content: "<tr><td>Loading...</td><td>Loading...</td></tr>"
          }
        ]
      }}
      {{/request}}
    </tbody>
  </table>
  <form id="form">
    <div class="form-example">
      <label>Product name: </label>
      <input type="text" name="product" id="product" required /><br/>
      <label>Quantity: </label>
      <input type="number" name="quantity" id="quantity" required />
    </div>
    <div class="form-example">
      <input type="submit" value="Add product" />
    </div>
  </form>
</div>
  `
);
const obj = templateFn({ credentials: "same-origin" });
const wrapper = document.getElementById("wrapper");
wrapper.appendChild(obj.response);
```

## A repository of simple projects examples on hmpl

[Examples](https://github.com/hmpl-language/examples)
