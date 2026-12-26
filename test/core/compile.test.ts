import {
  AUTO_BODY,
  COMPILE_ERROR,
  FORM_DATA,
  ID,
  INDICATORS,
  MEMO,
  MODE,
  ALLOWED_CONTENT_TYPES,
  PARSE_ERROR,
  RENDER_ERROR,
  REQUEST_ERROR,
  COMPILE_OPTIONS_ERROR,
  SOURCE,
  AFTER,
  DISALLOWED_TAGS,
  SANITIZE,
  BIND,
  BIND_TARGET,
  BIND_PREFIX
} from "../config/config";

import { checkFunction } from "../shared/utils";
import { compile } from "../../src/main";
import { e, eq, createTestObj1, createTestObj2 } from "./functions";
import { strict as assert } from "node:assert";

describe("block helper compile options", () => {
  it("uses request settings instead of socket settings", async () => {
    const originalFetch = globalThis.fetch;
    const purifier = (window as any).DOMPurify;
    const originalSanitize = purifier.sanitize;
    const sanitizeConfig = { ALLOWED_TAGS: ["p"] };
    let receivedConfig: unknown;
    globalThis.fetch = async () =>
      new Response("<p>Result</p><script>bad()</script>", {
        headers: { "Content-Type": "text/html" }
      });
    purifier.sanitize = (html: string, config: unknown) => {
      receivedConfig = config;
      return html;
    };

    try {
      let resolveResponse!: () => void;
      const response = new Promise<void>((resolve) => {
        resolveResponse = resolve;
      });
      const instance = compile(
        '<div><button id="load">Load</button>{{#request src="/test" after="click:#load"}}{{/request}}</div>',
        {
          autoBody: { request: false, socket: true },
          allowedContentTypes: { request: ["text/html"], socket: ["other"] },
          sanitize: { request: true, socket: false },
          disallowedTags: { request: ["script"], socket: ["iframe"] },
          sanitizeConfig: { request: sanitizeConfig, socket: {} }
        }
      )({
        get: ({ prop }) => {
          if (prop === "response") resolveResponse();
        }
      });
      instance.response!.querySelector("button")!.click();
      await response;
      assert.equal(instance.response!.querySelector("p")!.textContent, "Result");
      assert.equal(instance.response!.querySelector("script"), null);
      assert.equal(receivedConfig, sanitizeConfig);
    } finally {
      globalThis.fetch = originalFetch;
      purifier.sanitize = originalSanitize;
    }
  });

  it("lets request settings override block-specific compile options", async () => {
    const originalFetch = globalThis.fetch;
    const purifier = (window as any).DOMPurify;
    const originalSanitize = purifier.sanitize;
    let sanitizeCalled = false;
    globalThis.fetch = async () =>
      new Response("<p>Result</p><script>kept()</script>", {
        headers: { "Content-Type": "text/html" }
      });
    purifier.sanitize = (html: string) => {
      sanitizeCalled = true;
      return html;
    };

    try {
      let resolveResponse!: () => void;
      const response = new Promise<void>((resolve) => {
        resolveResponse = resolve;
      });
      const instance = compile(
        '<div><button id="load">Load</button>{{#request src="/test" after="click:#load" sanitize=false disallowedTags=[] allowedContentTypes=["text/html"]}}{{/request}}</div>',
        {
          sanitize: { request: true },
          disallowedTags: { request: ["script"] },
          allowedContentTypes: { request: ["application/json"] }
        }
      )({
        get: ({ prop }) => {
          if (prop === "response") resolveResponse();
        }
      });
      instance.response!.querySelector("button")!.click();
      await response;
      assert.equal(sanitizeCalled, false);
      assert.notEqual(instance.response!.querySelector("script"), null);
    } finally {
      globalThis.fetch = originalFetch;
      purifier.sanitize = originalSanitize;
    }
  });

  it("validates socket-specific settings", () => {
    const template = '<div>{{#request src="/test"}}{{/request}}</div>';
    assert.throws(
      () => compile(template, { sanitize: { socket: "yes" } as any }),
      /CompileOptionsError:.*sanitize.*boolean/
    );
    assert.throws(
      () => compile(template, { autoBody: { socket: { formData: 1 } } as any }),
      /CompileOptionsError:.*formData.*boolean/
    );
    assert.throws(
      () => compile(template, { sanitizeConfig: { socket: null } as any }),
      /CompileOptionsError: sanitizeConfig must be an object/
    );
    assert.throws(
      () => compile(template, { allowedContentTypes: { socket: [1] } as any }),
      /CompileOptionsError:.*not a string/
    );
    assert.throws(
      () => compile(template, { disallowedTags: { socket: ["div"] } as any }),
      /CompileOptionsError:.*div.*not processed/
    );
  });
});

describe("socket block", () => {
  it("renders successive messages and closes on disposal", () => {
    const originalWebSocket = globalThis.WebSocket;
    let socket: FakeSocket;
    class FakeSocket {
      onmessage: ((event: { data: string }) => void) | null = null;
      closed = false;
      constructor(public url: string) {
        socket = this;
      }
      close() {
        this.closed = true;
      }
    }
    globalThis.WebSocket = FakeSocket as unknown as typeof WebSocket;
    try {
      const instance = compile(
        '<div>{{#socket src="ws://localhost:8000/socket"}}{{/socket}}</div>'
      )();
      assert.equal(socket!.url, "ws://localhost:8000/socket");
      socket!.onmessage!({ data: "<p>First</p>" });
      assert.equal(instance.response!.textContent, "First");
      socket!.onmessage!({ data: "<p>Second</p>" });
      assert.equal(instance.response!.textContent, "Second");
      (instance as any).dispose();
      assert.equal(socket!.closed, true);
    } finally {
      globalThis.WebSocket = originalWebSocket;
    }
  });

  it("keeps sockets independent, renders indicators and filters nested tags", () => {
    const originalWebSocket = globalThis.WebSocket;
    const sockets: FakeSocket[] = [];
    class FakeSocket {
      onopen: (() => void) | null = null;
      onmessage: ((event: { data: unknown }) => void) | null = null;
      closed = false;
      constructor() {
        sockets.push(this);
      }
      close() {
        this.closed = true;
      }
    }
    globalThis.WebSocket = FakeSocket as unknown as typeof WebSocket;
    try {
      const instance = compile(`<div>
        {{#socket src="ws://localhost/one" disallowedTags=["script"]}}
          {{#indicator trigger="connecting"}}<p title="it's connecting">Connecting</p>{{/indicator}}
        {{/socket}}
        {{#socket src="ws://localhost/two"}}{{/socket}}
      </div>`)();
      assert.equal(
        instance.response!.querySelector("p")!.getAttribute("title"),
        "it's connecting"
      );
      sockets[0].onmessage!({ data: "<div>First<script>bad()</script></div>" });
      sockets[1].onmessage!({ data: "<p>Second</p>" });
      assert.equal(instance.response!.textContent, "FirstSecond");
      assert.equal(instance.response!.querySelector("script"), null);
      sockets[0].onmessage!({ data: new ArrayBuffer(4) });
      assert.equal(instance.response!.textContent, "FirstSecond");
      instance.dispose!();
      assert.ok(sockets.every((socket) => socket.closed));
      sockets[0].onmessage!({ data: "<p>Ignored</p>" });
      assert.equal(instance.response!.textContent, "FirstSecond");
    } finally {
      globalThis.WebSocket = originalWebSocket;
    }
  });

  it("supports socket and request blocks in the same template", async () => {
    const originalWebSocket = globalThis.WebSocket;
    const originalFetch = globalThis.fetch;
    let socket: FakeSocket;
    class FakeSocket {
      onmessage: ((event: { data: string }) => void) | null = null;
      constructor() {
        socket = this;
      }
      close() {}
    }
    globalThis.WebSocket = FakeSocket as unknown as typeof WebSocket;
    globalThis.fetch = async () =>
      new Response('<p id="http-response">HTTP content</p>', {
        headers: { "Content-Type": "text/html" }
      });
    try {
      let resolveRequest!: () => void;
      const requestComplete = new Promise<void>((resolve) => {
        resolveRequest = resolve;
      });
      const instance = compile(`<div>
        <button id="load">Load</button>
        {{#request src="/api/test" after="click:#load"}}{{/request}}
        {{#socket src="ws://localhost/socket"}}{{/socket}}
      </div>`)({
        get: ({ prop, request }) => {
          if (prop === "response" && request?.status === 200) resolveRequest();
        }
      });
      socket!.onmessage!({
        data: '<p id="socket-response">Socket content</p>'
      });
      assert.equal(
        instance.response!.querySelector("button")!.textContent,
        "Load"
      );
      assert.equal(
        instance.response!.querySelector("#socket-response")!.textContent,
        "Socket content"
      );
      instance.response!.querySelector("button")!.click();
      await requestComplete;
      assert.equal(
        instance.response!.querySelector("#http-response")!.textContent,
        "HTTP content"
      );
      socket!.onmessage!({
        data: '<p id="socket-response">Updated socket</p>'
      });
      assert.equal(
        instance.response!.querySelector("#socket-response")!.textContent,
        "Updated socket"
      );
      assert.equal(
        instance.response!.querySelector("#http-response")!.textContent,
        "HTTP content"
      );
      assert.equal(instance.requests!.length, 2);
      instance.dispose!();
    } finally {
      globalThis.WebSocket = originalWebSocket;
      globalThis.fetch = originalFetch;
    }
  });
});

/**
 * Function "compile"
 */

describe("compile function", () => {
  e(
    "throws an error if the TEMPLATE is not a string",
    () => compile(123 as any),
    `${COMPILE_ERROR}: Template was not found or the type of the passed value is not string`
  );
  e(
    "throws an error if the TEMPLATE is an empty string",
    () => compile(""),
    `${COMPILE_ERROR}: Template must not be a falsy value`
  );
  e(
    "only accepts COMPILES OPTIONS as an object",
    () => compile("some template", "some text" as any),
    `${COMPILE_OPTIONS_ERROR}: Options must be an object`
  );
  e(
    `only accepts the '${MEMO}' property in the COMPILE OPTIONS as a boolean`,
    () => compile("some template", { memo: 123 as unknown as boolean }),
    `${COMPILE_OPTIONS_ERROR}: The value of the property ${MEMO} must be a boolean`
  );
  e(
    "throws an error if the TEMPLATE string doesn't contain a block helper",
    () => compile("<div></div>"),
    `${PARSE_ERROR}: Block helper not found`
  );
  e(
    "Should throw parse error for unclosed block with no ending '}}'",
    () => compile("<div>{{#request src='test'</div>"),
    `${PARSE_ERROR}: Unclosed block (no ending '}}') for {{#request`
  );
  e(
    "Should throw parse error for missing closing {{/request}} block",
    () => compile("<div>{{#request src='test'}}Some content</div>"),
    `${PARSE_ERROR}: No closing '{{/request}}' found for {{#request}}`
  );
  e(
    "Should throw parse error when indicator blocks are nested inside each other",
    () =>
      compile(`<div><button id="increment">Click</button>{{#r src="/api/test" after="click:#increment"}}
    {{#indicator trigger="pending"}}
      <p>Loading...</p>
      {{#indicator trigger="error"}}
        Error
      {{/indicator}}
    {{/indicator}}
    {{/r}}</div>`),
    `${PARSE_ERROR}: Nested {{#indicator}} blocks are not supported`
  );
  e(
    "Should throw parse error for unsupported nested {{#request}} blocks",
    () =>
      compile(
        "<div>{{#request src='test'}}{{#request src='inner'}}{{/request}}{{/request}}</div>"
      ),
    `${PARSE_ERROR}: Nested {{#request}} blocks are not supported`
  );
  e(
    "Should throw request component error when autoBody is used without after",
    () =>
      compile(
        "<div>{{#request src='test', autoBody=true, }}</div>{{/request}}"
      ),
    `${REQUEST_ERROR}: The "${AUTO_BODY}" property does not work without the "${AFTER}" property`
  );
  e(
    "Should throw parse error when block helper with specified id is not found",
    () => compile(`<div>{{#r src="123"}}{{/r}}<!--hmpl1--></div>`),
    `${PARSE_ERROR}: Block helper with id "1" not found`
  );
  e(
    "Should throw an error when there is no target for binding the status",
    () => compile(`{{#r src="123" bind="123"}}{{/r}}`),
    `${RENDER_ERROR}: Binding target is undefined`
  );
  e(
    `throws an error if the REQUEST COMPONENT doesn't contain the '${SOURCE}' property`,
    () => compile(createTestObj2(`{{#r repeat=true}}{{/r}}`)),
    `${REQUEST_ERROR}: The "${SOURCE}" property are not found or empty`
  );
  e(
    "throws an error if the REQUEST COMPONENT contains invalid properties",
    () => compile(createTestObj1({ a: "" })),
    `${REQUEST_ERROR}: Property "a" is not processed`
  );
  e(
    `only accepts the '${INDICATORS}' property in the REQUEST COMPONENT as an array`,
    () => compile(createTestObj1({ [INDICATORS]: "" })),
    `${REQUEST_ERROR}: The value of the property "${INDICATORS}" must be an array`
  );
  e(
    `only accepts the '${ID}' property in the REQUEST COMPONENT as a string`,
    () => compile(createTestObj1({ [ID]: [] })),
    `${REQUEST_ERROR}: The value of the property "${ID}" must be a string`
  );
  e(
    `only accepts the '${MEMO}' property in the REQUEST COMPONENT as a boolean`,
    () => compile(createTestObj1({ [MEMO]: [] })),
    `${REQUEST_ERROR}: The value of the property "${MEMO}" must be a boolean value`
  );
  e(
    `only accepts the '${MODE}' property in the REQUEST COMPONENT as a boolean`,
    () => compile(createTestObj1({ [MODE]: [] })),
    `${REQUEST_ERROR}: The value of the property "${MODE}" must be a boolean value`
  );
  e(
    `only accepts the '${AUTO_BODY}' property in the REQUEST COMPONENT as a boolean or an object`,
    () => compile(createTestObj1({ [AUTO_BODY]: [] })),
    `${REQUEST_ERROR}: Expected a boolean or object, but got neither`
  );
  e(
    `throws an error if the '${AUTO_BODY}' property in the REQUEST COMPONENT contains invalid properties`,
    () => compile(createTestObj1({ [AUTO_BODY]: { a: "" } })),
    `${REQUEST_ERROR}: Unexpected property "a"`
  );
  e(
    `only accepts the '${AUTO_BODY}.${FORM_DATA}' property in the REQUEST COMPONENT as a boolean`,
    () => compile(createTestObj1({ [AUTO_BODY]: { [FORM_DATA]: "" } })),
    `${REQUEST_ERROR}: The "${FORM_DATA}" property should be a boolean`
  );
  e(
    `only accepts the '${ALLOWED_CONTENT_TYPES}' property in the REQUEST COMPONENT as a "*" or an array of strings`,
    () => compile(createTestObj1({ [ALLOWED_CONTENT_TYPES]: {} })),
    `${REQUEST_ERROR}: Expected "*" or string array, but got neither`
  );
  e(
    `throws an error if the '${ALLOWED_CONTENT_TYPES}' property in the REQUEST COMPONENT contains non-string element at index 0 of the array`,
    () => compile(createTestObj1({ [ALLOWED_CONTENT_TYPES]: [1] })),
    `${REQUEST_ERROR}: In the array, the element with index 0 is not a string`
  );
  e(
    "only accepts the 'allowedContentTypes' property in the COMPILE OPTIONS as a '*' or an array of strings",
    () =>
      compile(createTestObj2(`{{#r src="/api/test"}}{{/r}}`), {
        allowedContentTypes: {} as any
      }),
    `${COMPILE_OPTIONS_ERROR}: Expected "*" or string array, but got neither`
  );
  e(
    "throws an error if the 'allowedContentTypes' property in the COMPILE OPTIONS contains non-string element at index 0 of the array",
    () =>
      compile(createTestObj2(`{{#r src="/api/test"}}{{/r}}`), {
        allowedContentTypes: [1] as any
      }),
    `${COMPILE_OPTIONS_ERROR}: In the array, the element with index 0 is not a string`
  );
  e(
    `throws an error if the 'disallowedTags' property in the COMPILE OPTIONS is not an array`,
    () =>
      compile(createTestObj2(`{{#r src="/api/test"}}{{/r}}`), {
        disallowedTags: true as any
      }),
    `${COMPILE_OPTIONS_ERROR}: The value of the property "${DISALLOWED_TAGS}" must be an array`
  );
  e(
    `throws an error when the same binding target is used multiple times`,
    () =>
      compile(
        createTestObj2(
          `{{#r src="/api/test" bind="customTarget"}}{{/r}}{{#r src="/api/test" bind="customTarget"}}{{/r}}`
        )
      ),
    `${REQUEST_ERROR}: Duplicate binding target value "customTarget"`
  );
  e(
    `throws an error when bind value is not a string or object`,
    () => compile(createTestObj2(`{{#r src="/api/test" bind=1}}{{/r}}`)),
    `${REQUEST_ERROR}: The "${BIND}" value must be a string or an object`
  );
  e(
    `throws an error when bind object contains unexpected properties`,
    () =>
      compile(
        createTestObj2(
          `{{#r src="/api/test" bind={ target: "status", a:"" } }}{{/r}}`
        )
      ),
    `${REQUEST_ERROR}: Unexpected property "a"`
  );
  e(
    `throws an error when bind object is empty`,
    () => compile(createTestObj2(`{{#r src="/api/test" bind={} }}{{/r}}`)),
    `${REQUEST_ERROR}: The "${BIND_TARGET}" property is missing`
  );
  e(
    `throws an error when bind target property is not a string`,
    () =>
      compile(
        createTestObj2(`{{#r src="/api/test" bind={ target:1 } }}{{/r}}`)
      ),
    `${REQUEST_ERROR}: The "${BIND_TARGET}" property should be a string`
  );
  e(
    `throws an error when bind prefix property is not a string`,
    () =>
      compile(
        createTestObj2(
          `{{#r src="/api/test" bind={ target: "status", prefix:1 } }}{{/r}}`
        )
      ),
    `${REQUEST_ERROR}: The "${BIND_PREFIX}" property should be a string`
  );
  e(
    `throws a render error when binding target is not defined in template`,
    () =>
      compile(
        createTestObj2(`{{#r src="/api/test" bind="customTarget"}}{{/r}}`)
      )(),
    `${RENDER_ERROR}: Binding target "customTarget" not found`
  );
  e(
    `throws an error when binding target string contains spaces`,
    () =>
      compile(
        createTestObj2(`{{#r src="/api/test" bind="custom Target"}}{{/r}}`)
      )(),
    `${REQUEST_ERROR}: The binding target "custom Target" must not contain spaces`
  );
  e(
    `throws an error when binding target object property contains spaces`,
    () =>
      compile(
        createTestObj2(
          `{{#r src="/api/test" bind={ target:"custom Target" } }}{{/r}}`
        )
      ),
    `${REQUEST_ERROR}: The binding target "custom Target" must not contain spaces`
  );
  e(
    `throws a render error when binding source request is not found`,
    () =>
      compile(
        createTestObj2(
          `<div class="{{customTarget}}"></div>{{#r src="/api/test"}}{{/r}}`
        )
      )(),
    `${RENDER_ERROR}: Request with binding source "customTarget" not found`
  );
  e(
    `throws an error if the 'disallowedTags' array contains an unprocessable value`,
    () =>
      compile(createTestObj2(`{{#r src="/api/test"}}{{/r}}`), {
        disallowedTags: ["div" as any]
      }),
    `${COMPILE_OPTIONS_ERROR}: The value "div" is not processed`
  );
  e(
    `throws an error if the 'sanitize' property in the COMPILE OPTIONS is not a boolean`,
    () =>
      compile(createTestObj2(`{{#r src="/api/test"}}{{/r}}`), {
        sanitize: ["div"] as any
      }),
    `${COMPILE_OPTIONS_ERROR}: The value of the property "${SANITIZE}" must be a boolean`
  );
  e(
    `throws an error if the '${SOURCE}' property in the REQUEST COMPONENT is an array instead of a string`,
    () => compile(createTestObj1({ [SOURCE]: [] })),
    `${REQUEST_ERROR}: The value of the property "${SOURCE}" must be a string`
  );
  e(
    "Should throw request component error when the 'src' property is not a string",
    () => compile(createTestObj1({ [SOURCE]: [] })),
    `${REQUEST_ERROR}: The value of the property "${SOURCE}" must be a string`
  );
  e(
    "throws an error if the REQUEST COMPONENT contains invalid property",
    () =>
      compile(
        createTestObj2(`<div>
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
      {{#r src="" c="d" indicators=[{ a:{}, b:{} }] }}{{/r}}
    </p>
  </div>`)
      ),
    `${REQUEST_ERROR}: Property "c" is not processed`
  );
  e(
    `throws an error if the REQUEST COMPONENT doesn't have the ${SOURCE} property is an empty string`,
    () =>
      compile(
        createTestObj2(`<div>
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
      {{#r src="" indicators={a:{d:{}}}, indicators=[{ a:{}, b:{} }] }}{{/r}}
    </p>
  </div>`)
      ),
    `${REQUEST_ERROR}: The "${SOURCE}" property are not found or empty`
  );
  e(
    "throw an error if the TEMPLATE includes more than one top-level node",
    () =>
      compile(`${createTestObj2(`{{#r src="/api/test"}}{{/r}}`)}<div></div>`),
    `${RENDER_ERROR}: Template includes only one node of the Element type or one response object`
  );
  e(
    `throws an error if the '${AUTO_BODY}' property in the REQUEST COMPONENT is true without the '${AFTER}' property`,
    () => compile(createTestObj2(`{{#r src="/api/test" autoBody=true}}{{/r}}`)),
    `${REQUEST_ERROR}: The "${AUTO_BODY}" property does not work without the "${AFTER}" property`
  );
  e(
    `throws an error if the event target is not provided for '${AFTER}' property in the REQUEST COMPONENT`,
    () =>
      compile(
        createTestObj2(
          `<form id="form"></form>{{#r src="/api/test" after="submit"}}{{/r}}`
        )
      ),
    `${REQUEST_ERROR}: The "${AFTER}" property doesn't work without EventTargets`
  );
  e(
    `throws an error if the '${MODE}' property in the REQUEST COMPONENT is true without the '${AFTER}' property`,
    () =>
      compile(
        createTestObj2(
          `<form id="form"></form>{{#r src="/api/test" repeat=true}}{{/r}}`
        )
      ),
    `${REQUEST_ERROR}: The "${MODE}" property doesn't work without "${AFTER}" property`
  );
  e(
    `throws an error if the 'disallowedTags' property in the REQUEST COMPONENT is not an array`,
    () =>
      compile(
        createTestObj2(`{{#r src="/api/test" disallowedTags=true}}{{/r}}`)
      ),
    `${REQUEST_ERROR}: The value of the property "${DISALLOWED_TAGS}" must be an array`
  );
  e(
    `throws an error if the 'disallowedTags' property in the REQUEST COMPONENT contains an unprocessable value`,
    () =>
      compile(
        createTestObj2(`{{#r src="/api/test" disallowedTags=["div"]}}{{/r}}`)
      ),
    `${REQUEST_ERROR}: The value "div" is not processed`
  );
  e(
    `throws an error if the 'sanitize' property in the REQUEST COMPONENT is not a boolean`,
    () =>
      compile(createTestObj2(`{{#r src="/api/test" sanitize=["div"]}}{{/r}}`)),
    `${REQUEST_ERROR}: The value of the property "${SANITIZE}" must be a boolean`
  );
  eq(
    `returns a template function when provided a TEMPLATE with just ${SOURCE} property`,
    checkFunction(compile(createTestObj2(`{{#r src="/api/test"}}{{/r}}`))),
    true
  );
  eq(
    "should override global autoBody = true when inline autoBody = false",
    compile(
      createTestObj2(
        `<form id="form"></form>{{#r src="/api/test" after="submit:#form" autoBody=false}}{{/r}}`
      ),
      {
        autoBody: true
      }
    )().response?.outerHTML,
    '<div><form id="form"></form><!--hmpl0--></div>'
  );
  eq(
    "should override global autoBody = false when inline autoBody = true",
    compile(
      createTestObj2(
        `<form id="form"></form>{{#r src="/api/test" after="submit:#form" autoBody=true}}{{/r}}`
      ),
      {
        autoBody: false
      }
    )().response?.outerHTML,
    '<div><form id="form"></form><!--hmpl0--></div>'
  );
  eq(
    "should apply global autoBody = false when inline autoBody is not specified",
    compile(
      createTestObj2(
        `<form id="form"></form>{{#r src="/api/test" after="submit:#form"}}{{/r}}`
      ),
      {
        autoBody: false
      }
    )().response?.outerHTML,
    '<div><form id="form"></form><!--hmpl0--></div>'
  );
  eq(
    "should apply global autoBody = true when inline autoBody is not specified",
    compile(
      createTestObj2(
        `<form id="form"></form>{{#r src="/api/test" after="submit:#form"}}{{/r}}`
      ),
      {
        autoBody: true
      }
    )().response?.outerHTML,
    '<div><form id="form"></form><!--hmpl0--></div>'
  );
  eq(
    "should apply global autoBody.formData = false when inline autoBody is not specified",
    compile(
      createTestObj2(
        `<form id="form"></form>{{#r src="/api/test" after="submit:#form"}}{{/r}}`
      ),
      {
        autoBody: {
          formData: false
        }
      }
    )().response?.outerHTML,
    '<div><form id="form"></form><!--hmpl0--></div>'
  );
  eq(
    "should apply global autoBody.formData = true when inline autoBody is not specified",
    compile(
      createTestObj2(
        `<form id="form"></form>{{#r src="/api/test" after="submit:#form"}}{{/r}}`
      ),
      {
        autoBody: {
          formData: true
        }
      }
    )().response?.outerHTML,
    '<div><form id="form"></form><!--hmpl0--></div>'
  );
  eq(
    "should override global autoBody = false with inline autoBody = { formData:true }",
    compile(
      createTestObj2(
        `<form id="form"></form>{{#r src="/api/test" after="submit:#form" autoBody={ formData:true } }}{{/r}}`
      ),
      {
        autoBody: false
      }
    )().response?.outerHTML,
    '<div><form id="form"></form><!--hmpl0--></div>'
  );
  eq(
    "should override global autoBody = true with inline autoBody = { formData:true }",
    compile(
      createTestObj2(
        `<form id="form"></form>{{#r src="/api/test" after="submit:#form" autoBody={ formData:true } }}{{/r}}`
      ),
      {
        autoBody: true
      }
    )().response?.outerHTML,
    '<div><form id="form"></form><!--hmpl0--></div>'
  );
  eq(
    "should apply inline autoBody = { formData:true } when no global autoBody is specified",
    compile(
      createTestObj2(
        `<form id="form"></form>{{#r src="/api/test" after="submit:#form" autoBody={ formData:true } }}{{/r}}`
      )
    )().response?.outerHTML,
    '<div><form id="form"></form><!--hmpl0--></div>'
  );
  eq(
    "should apply inline autoBody = { formData:false } when no global autoBody is specified",
    compile(
      createTestObj2(
        `<form id="form"></form>{{#r src="/api/test" after="submit:#form" autoBody={ formData:false } }}{{/r}}`
      )
    )().response?.outerHTML,
    '<div><form id="form"></form><!--hmpl0--></div>'
  );
  eq(
    "should apply inline autoBody = { formData:false } with functional RequestInit",
    compile(
      createTestObj2(
        `<form id="form"></form>{{#r src="/api/test" after="submit:#form" autoBody={ formData:false } }}{{/r}}`
      )
    )(() => ({})).response?.outerHTML,
    '<div><form id="form"></form><!--hmpl0--></div>'
  );
  eq(
    "should apply inline autoBody = { formData:false } and initID-based RequestInit",
    compile(
      createTestObj2(
        `<form id="form"></form>{{#r src="/api/test" after="submit:#form" autoBody={ formData:false } initId="1" }}{{/r}}`
      )
    )([
      {
        id: "1",
        value: {}
      }
    ]).response?.outerHTML,
    '<div><form id="form"></form><!--hmpl0--></div>'
  );
  eq(
    "should sanitize incoming HTML with config",
    compile(
      createTestObj2(
        `<form id="form"></form>{{#r src="/api/test" after="submit:#form" autoBody={ formData:false } initId="1" }}{{/r}}`
      ),
      {
        sanitizeConfig: { USE_PROFILES: { html: true } },
        sanitize: true
      }
    )().response?.outerHTML,
    '<div><form id="form"></form><!--hmpl0--></div>'
  );
  eq(
    "should render multiple request blocks using distinct initID-based RequestInit configurations",
    compile(
      createTestObj2(
        `<form id="form"></form>{{#r src="/api/test" after="submit:#form" initId="1" }}{{/r}} {{#r src="/api/test" after="submit:#form" initId="2" }}{{/r}}`
      )
    )([
      {
        id: "1",
        value: {}
      },
      {
        id: "2",
        value: {}
      }
    ]).response?.outerHTML,
    '<div><form id="form"></form><!--hmpl0--><!--hmpl1--></div>'
  );
});
