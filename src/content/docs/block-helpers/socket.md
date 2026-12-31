---
title: socket
description: Render HTML messages from a WebSocket connection
keywords: hmpl, socket, websocket, html, realtime
---

The `socket` block opens a WebSocket when a template instance is created. Each text message is treated as HTML and replaces the previous content at the block's position. Place the block inside an element.

```javascript
import { compile } from "hmpl-js";

const template = compile(`<div>
  {{#socket src="wss://example.com/updates"}}
    {{#indicator trigger="connecting"}}<p>Connecting...</p>{{/indicator}}
    {{#indicator trigger="error"}}<p>Connection error.</p>{{/indicator}}
    {{#indicator trigger="closed"}}<p>Connection closed.</p>{{/indicator}}
  {{/socket}}
</div>`);

const instance = template();
document.getElementById("app").appendChild(instance.response);

instance.dispose();
```

| Attribute | Type | Description |
| --- | --- | --- |
| `src` | string | WebSocket URL. Required. |
| `sanitize` | boolean | Apply DOMPurify to received HTML. |
| `disallowedTags` | string[] | Remove `script`, `style`, or `iframe` elements from received HTML. |

Compile-level `sanitize`, `sanitizeConfig`, and `disallowedTags` also apply. Sanitization requires `window.DOMPurify`; see [security](/about/security). WebSocket messages do not have an HTTP Content-Type, so `allowedContentTypes` does not apply. Binary messages are ignored.

Indicators support `connecting`, `open`, `error`, and `closed`. They replace the current content when the corresponding event occurs; received text messages replace the indicator. Reconnection is not automatic.

Each instance has a `sockets` array in block order. Use the native WebSocket API to send data, checking that the connection is open first:

```javascript
const socket = instance.sockets[0];
if (socket.readyState === WebSocket.OPEN) socket.send("refresh");
```

Call `instance.dispose()` when finished to close all sockets. Removing the DOM element alone does not close them. Instances without a `socket` block do not have these properties. In templates with multiple request or socket blocks, `requests` contains an entry for each block; socket entries expose their most recent rendered nodes, not an HTTP status.