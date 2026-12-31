---
title: Template Function
description: About Template Function
keywords: >-
  hmpl template function, compile templates, request configuration, instance
  object, dynamic html, template options
---
The template function instantiates template executions, managing server requests and DOM updates. Each invocation creates a unique [instance](/objects/instance).

| Argument | Type                                                                                                                                                                              | Description                                            | Required |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ | -------- |
| options  | [HMPLIdentificationRequestInit](/types#hmplidentificationrequestinit)[] \| [HMPLRequestInit](/types#hmplrequestinit) \| [HMPLRequestInitFunction](/types#hmplrequestinitfunction) | Configuration for request initialization and execution | No       |

```javascript
const instance1 = templateFn();
// Returns: { response: null, status: 403 }
const instance2 = templateFn({
  credentials: "omit"
});
// Returns: { response: div, status: 200 }
```

## options

The value of this argument is of three types:

### RequestInit

This type describes the configuration for the `fetch` sent with each request in the template. The HMPLRequestInit interface extends the standard [RequestInit](https://developer.mozilla.org/en-US/docs/Web/API/RequestInit) with HMPL-specific properties.

| Property       | Type                                            | Description                                               |
| -------------- | ----------------------------------------------- | --------------------------------------------------------- |
| mode           | [RequestMode](/types#requestmode)               | The mode of the request (cors, no-cors, same-origin)      |
| cache          | [RequestCache](/types#requestcache)             | The cache mode for the request                            |
| redirect       | [RequestRedirect](/types#requestredirect)       | How to handle redirects (follow, error, manual)           |
| referrerPolicy | [ReferrerPolicy](/types#referrerpolicy)         | Policy for the referrer header                            |
| integrity      | string                                          | Subresource integrity value for the request               |
| referrer       | string                                          | The referrer URL for the request                          |
| get            | [HMPLRequestGet](/types#hmplrequestget)         | Optional function to retrieve properties from the request |
| body           | [BodyInit](/types#bodyinit) \| null             | The body of the request (can be a string, FormData, etc.) |
| signal         | [AbortSignal](/types#abortsignal) \| null       | An AbortSignal to abort the request if needed             |
| window         | any                                             | Reference to the window object (if applicable)            |
| credentials    | [RequestCredentials](/types#requestcredentials) | Credentials mode for the request                          |
| headers        | [HMPLHeadersInit](/types#hmplheadersinit)       | Custom headers for the request                            |
| timeout        | number                                          | Optional timeout duration for the request in ms           |

```js
const elementObj = templateFn({
  mode: "cors",
  cache: "no-cache",
  credentials: "same-origin",
  headers: {
    "Content-Type": "text/html"
  },
  redirect: "follow",
  get: (prop, value) => {},
  referrerPolicy: "no-referrer",
  body: JSON.stringify(data),
  signal: new AbortController().signal,
  integrity: "...",
  window: null,
  referrer: "about:client"
});
```

#### get

The get property specifies a callback function that executes on property updates within the HMPLInstance.

| Argument | Type                                                | Description        |
| -------- | --------------------------------------------------- | ------------------ |
| params   | [HMPLRequestGetParams](/types#hmplrequestgetparams) | List of parameters |

The list includes the following parameters:

| Property | Type               | Description                                                       |
| -------- | ------------------ | ----------------------------------------------------------------- |
| prop     | string             | The name of the updated property                                  |
| value    | any                | The new property value                                            |
| context  | HMPLRequestContext | The context of the current request sent to the HMPLInstance       |
| request  | HMPLRequest        | The associated request block helper (for multi-request templates) |

```js
const elementObj = templateFn({
  get: ({ prop, value, context, request }) => {
    switch (prop) {
      case "response":
        if (!request) console.log(request);
        console.log("Response:");
        console.log(value);
        break;
      case "status":
        console.log("Status:");
        console.log(value);
        break;
    }
  }
});
```

:::note
The `get` callback does not trigger for changes to individual array elements within the `requests` property. This design prevents excessive callbacks during batch updates.
:::

Also, this function is great for implementing with `Promise` in JavaScript:

```js
const val = await new Promise((res, rej) => {
  templateFn({
    get: ({ prop, value, context, request }) => {
      switch (prop) {
        case "response":
          if (!value) return;
          res(value);
          break;
      }
    }
  });
});
```

:::note
Since version `3.1.0`, the only argument to the function is an object
:::

## RequestInit Function

This type is intended for the function for dynamic generation of RequestInit. This is necessary when, for example, `event` is processed.

| Argument | Type                                              | Description                                      |
| -------- | ------------------------------------------------- | ------------------------------------------------ |
| context  | [HMPLInstanceContext](/types#hmplinstancecontext) | Execution context containing request information |

```javascript
const elementObj = templateFn(({ request: { event, clearInterval } }) => {
  clearInterval?.();
  return {
    mode: "cors",
    cache: "no-cache",
    credentials: "same-origin",
    headers: {
      "Content-Type": "text/html"
    },
    redirect: "follow",
    get: ({ prop, value }) => {},
    referrerPolicy: "no-referrer",
    body: new FormatData(event.target, event.submitter)
  };
});
```

## An array consisting of Identification RequestInit

The last type is for cases where you want to specify which request RequestInit or the function that returns it applies to.

```javascript
const instance = templateFn([
  {
    id: "1",
    value: {
      mode: "cors",
      cache: "no-cache",
      credentials: "same-origin",
      headers: {
        "Content-Type": "text/html"
      },
      redirect: "follow",
      get: ({ prop, value }) => {},
      referrerPolicy: "no-referrer",
      body: JSON.stringify(data)
    }
  }
]);
```

### Identification RequestInit

This object is necessary for associating RequestInit or the function that returns it with a specific request, since we specify the `id` in it. The relationship between Identification RequestInit and requests is one-to-many.

| Property | Type                                                                                                   | Description                                              | Required |
| -------- | ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------- | -------- |
| id       | string \| number                                                                                       | Unique identifier matching template request's initId     | Yes      |
| value    | [HMPLRequestInit](/types#hmplrequestinit) \| [HMPLRequestInitFunction](/types#hmplrequestinitfunction) | The initialization parameters for the referenced request | Yes      |

```js
const mySpecificInit = {
  id: 1,
  value: ({ request: { event } }) => {
    return {
      body: new FormatData(event.target, event.submitter)
    };
  }
};
```

and what the request itself looks like:

```hmpl ins={4}
{{#request
  src="/api/registration"
  after="submit:form"
  initId=1
}}{{/request}}
```
