---
title: Types
description: About HMPL Types
keywords: >-
  hmpl types, request interfaces, template typing, hmplrequestinit, hmpl
  instance types, compile options
---

## HMPLRequestInit

```ts
interface HMPLRequestInit {
  mode?: RequestMode;
  cache?: RequestCache;
  redirect?: RequestRedirect;
  referrerPolicy?: ReferrerPolicy;
  integrity?: string;
  referrer?: string;
  get?: HMPLRequestGet;
  body?: BodyInit | null;
  signal?: AbortSignal | null;
  window?: any;
  credentials?: RequestCredentials;
  headers?: HMPLHeadersInit;
  timeout?: number;
}
```

## HMPLInstance

```ts
interface HMPLInstance {
  response: undefined | Element | null;
  status?: HMPLRequestStatus;
  requests?: HMPLRequest[];
}
```

## HMPLInstanceContext

```ts
interface HMPLInstanceContext {
  request: HMPLRequestContext;
}

interface HMPLRequestContext {
  event?: Event;
  clearInterval?: () => void;
}
```

## HMPLRequest

```ts
interface HMPLRequest {
  response: undefined | Element | null | ChildNode[];
  status: number;
  id?: string;
}
```

## HMPLRequestGet

```ts
type HMPLRequestGet = (params: HMPLRequestGetParams) => void;
```

## HMPLRequestGetParams

```ts
interface HMPLRequestGetParams {
  prop: string;
  value: any;
  context: HMPLInstanceContext;
  request?: HMPLRequest;
}
```

## HMPLRequestInfo

```ts
interface HMPLRequestInfo {
  src: string;
  method?: string;
  initId?: string | number;
  after?: string;
  repeat?: boolean;
  memo?: boolean;
  interval?: number;
  allowedContentTypes?: HMPLContentTypes;
  indicators?: HMPLIndicator[];
  sanitize?: HMPLSanitize;
  disallowedTags?: HMPLDisallowedTags;
  autoBody?: boolean | HMPLAutoBodyOptions;
  bind?: string | HMPLBindOptions;
}
```

## HMPLCompile

```ts
type HMPLCompile = (
  template: string,
  options?: HMPLCompileOptions
) => HMPLTemplateFunction;
```

## HMPLCompileOptions

```ts
interface HMPLCompileOptions {
  memo?: boolean;
  autoBody?: boolean | HMPLAutoBodyOptions;
  allowedContentTypes?: HMPLContentTypes;
  sanitize?: HMPLSanitize;
  disallowedTags?: HMPLDisallowedTags;
  sanitizeConfig?: Config;
}
```

## HMPLTemplateFunctionOptions

```ts
type HMPLTemplateFunctionOptions =
  HMPLIdentificationRequestInit[] | HMPLRequestInit | HMPLRequestInitFunction;
```

## HMPLTemplateFunction

```ts
type HMPLTemplateFunction = (
  options?: HMPLTemplateFunctionOptions
) => HMPLInstance;
```

## HMPLClearInterval

```ts
type HMPLClearInterval = () => void;
```

## HMPLAutoBodyOptions

```ts
interface HMPLAutoBodyOptions {
  formData?: boolean;
}
```

## HMPLBindOptions

```ts
interface HMPLBindOptions {
  target: string;
  prefix?: string;
}
```

<span id="hmplinitialstatus"></span>

## HMPLInitalStatus

```ts
type HMPLInitalStatus =
  | "pending"
  | "rejected"
  | 100
  | 101
  | 102
  | 103
  | 300
  | 301
  | 302
  | 303
  | 304
  | 305
  | 306
  | 307
  | 308
  | 400
  | 401
  | 402
  | 403
  | 404
  | 405
  | 406
  | 407
  | 408
  | 409
  | 410
  | 411
  | 412
  | 413
  | 414
  | 415
  | 416
  | 417
  | 418
  | 421
  | 422
  | 423
  | 424
  | 425
  | 426
  | 428
  | 429
  | 431
  | 451
  | 500
  | 501
  | 502
  | 503
  | 504
  | 505
  | 506
  | 507
  | 508
  | 510
  | 511;
```

## HMPLIndicatorTrigger

```ts
type HMPLIndicatorTrigger = HMPLInitalStatus | "error";
```

## HMPLRequestStatus

```ts
type HMPLRequestStatus =
  HMPLInitalStatus | 200 | 201 | 202 | 203 | 204 | 205 | 206 | 207 | 208 | 226;
```

## HMPLContentTypes

```ts
type HMPLContentTypes = string[] | "*";
```

## HMPLDisallowedTag

```ts
type HMPLDisallowedTag = "script" | "style" | "iframe";
```

## HMPLDisallowedTags

```ts
type HMPLDisallowedTags = HMPLDisallowedTag[];
```

## HMPLSanitize

```ts
type HMPLSanitize = boolean;
```

## HMPLIndicator

```ts
interface HMPLIndicator {
  trigger: HMPLIndicatorTrigger;
  content: string;
}
```

## HMPLHeadersInit

```ts
interface HMPLHeadersInit {
  [key: string]: string;
}
```

## HMPLIdentificationRequestInit

```ts
interface HMPLIdentificationRequestInit {
  value: HMPLRequestInit | HMPLRequestInitFunction;
  id: string | number;
}
```

## HMPLRequestInitFunction

```ts
type HMPLRequestInitFunction = (
  context: HMPLInstanceContext
) => HMPLRequestInit;
```

## Standard Fetch API Types

These are built-in browser types used by the Fetch API, not HMPL-specific types.

### RequestMode

Controls whether a request uses CORS, same-origin, or no-CORS mode. See [Request.mode](https://developer.mozilla.org/en-US/docs/Web/API/Request/mode).

### RequestCache

Controls how the request interacts with the browser HTTP cache. See [Request.cache](https://developer.mozilla.org/en-US/docs/Web/API/Request/cache).

### RequestRedirect

Controls how redirects are handled. See [Request.redirect](https://developer.mozilla.org/en-US/docs/Web/API/Request/redirect).

### ReferrerPolicy

Controls which referrer information is sent with the request. See [Request.referrerPolicy](https://developer.mozilla.org/en-US/docs/Web/API/Request/referrerPolicy).

### BodyInit

The set of values accepted as a Fetch request body, such as strings, `FormData`, and `Blob`. See [RequestInit.body](https://developer.mozilla.org/en-US/docs/Web/API/RequestInit#body).

### AbortSignal

Signals cancellation of an in-progress request. See [AbortSignal](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal).

### RequestCredentials

Controls whether credentials such as cookies are sent with the request. See [Request.credentials](https://developer.mozilla.org/en-US/docs/Web/API/Request/credentials).
