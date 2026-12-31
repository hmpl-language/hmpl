"use strict";

import { Config } from "dompurify";

/**
 * A set of parameters that arrive during the request and after its finalization
 */

interface HMPLRequestGetParams {
  prop: string; // The name of the updated property
  value: any; // The new property value
  context: HMPLInstanceContext; // The context of the current request sent to the HMPLInstance
  request?: HMPLRequest; // The associated request block helper (for multi-request templates)
}

/**
 * get function in options object
 */
type HMPLRequestGet = (params: HMPLRequestGetParams) => void;

/**
 * headers object in options object
 */
interface HMPLHeadersInit {
  [key: string]: string; // Key-value pairs representing HTTP headers
}

/**
 * A set of parameters that apply to fetch. Based almost entirely on [RequestInit](https://developer.mozilla.org/en-US/docs/Web/API/RequestInit).
 */
interface HMPLRequestInit {
  mode?: RequestMode; // The mode of the request (cors, no-cors, same-origin)
  cache?: RequestCache; // The cache mode for the request (default, no-store, reload, etc.)
  redirect?: RequestRedirect; // How to handle redirects (follow, error, manual)
  referrerPolicy?: ReferrerPolicy; // Policy for the referrer header (no-referrer, same-origin, etc.)
  integrity?: string; // Subresource integrity value for the request
  referrer?: string; // The referrer URL for the request
  get?: HMPLRequestGet; // Optional function to retrieve properties from the request
  body?: BodyInit | null; // The body of the request (can be a string, FormData, etc.)
  signal?: AbortSignal | null; // An AbortSignal to abort the request if needed
  window?: any; // Reference to the window object (if applicable)
  credentials?: RequestCredentials; // Credentials mode for the request (omit, same-origin, include)
  headers?: HMPLHeadersInit; // Custom headers for the request
  timeout?: number; // Optional timeout duration for the request in milliseconds
}

/**
 * The context of the current request sent to the HMPLInstance.
 */
interface HMPLRequestContext {
  event?: Event;
  clearInterval?: HMPLClearInterval;
}

/**
 * The HMPLInstance context contains information about requests sent to the server.
 */
interface HMPLInstanceContext {
  request: HMPLRequestContext;
}

/**
 * HMPLRequestInit generation function. Needed to work with context.
 */
type HMPLRequestInitFunction = (
  context: HMPLInstanceContext
) => HMPLRequestInit;

/**
 * An object containing information about a request and optionally related DOM elements or metadata.
 */
interface HMPLRequestsObject extends HMPLRequestInfo {
  arrId?: number; // Needed to replace the block helper with a comment
  el?: Comment; // Optional comment node related to the request
  nodeId?: number; // Optional ID of the node associated with this request
}

/**
 * Socket settings with optional template node metadata.
 */
interface HMPLSocketsObject extends HMPLSocketInfo {
  arrId?: number; // Needed to replace the block helper with a comment
  el?: Comment; // Optional comment node related to the socket
  nodeId?: number; // Optional ID of the node associated with this request
}

/**
 * Statuses based on the [Promise](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise) state, as well as those based on HTTP codes without success.
 */
type HMPLInitalStatus =
  | "pending" // Indicates that a promise is pending
  | "rejected" // Indicates that a promise has been rejected
  | 100 // Continue
  | 101 // Switching Protocols
  | 102 // Processing
  | 103 // Early Hints
  | 300 // Multiple Choices
  | 301 // Moved Permanently
  | 302 // Found (Previously "Moved Temporarily")
  | 303 // See Other
  | 304 // Not Modified
  | 305 // Use Proxy
  | 306 // Switch Proxy (Unused)
  | 307 // Temporary Redirect
  | 308 // Permanent Redirect
  | 400 // Bad Request
  | 401 // Unauthorized
  | 402 // Payment Required
  | 403 // Forbidden
  | 404 // Not Found
  | 405 // Method Not Allowed
  | 406 // Not Acceptable
  | 407 // Proxy Authentication Required
  | 408 // Request Timeout
  | 409 // Conflict
  | 410 // Gone
  | 411 // Length Required
  | 412 // Precondition Failed
  | 413 // Payload Too Large
  | 414 // URI Too Long
  | 415 // Unsupported Media Type
  | 416 // Range Not Satisfiable
  | 417 // Expectation Failed
  | 418 // I'm a teapot (RFC2324)
  | 421 // Misdirected Request
  | 422 // Unprocessable Entity
  | 423 // Locked
  | 424 // Failed Dependency
  | 425 // Too Early
  | 426 // Upgrade Required
  | 428 // Precondition Required
  | 429 // Too Many Requests
  | 431 // Request Header Fields Too Large
  | 451 // Unavailable For Legal Reasons
  | 500 // Internal Server Error
  | 501 // Not Implemented
  | 502 // Bad Gateway
  | 503 // Service Unavailable
  | 504 // Gateway Timeout
  | 505 // HTTP Version Not Supported
  | 506 // Variant Also Negotiates
  | 507 // Insufficient Storage
  | 508 // Loop Detected
  | 510 // Not Extended
  | 511; // Network Authentication Required

/**
 * Sets which trigger the indicator will be shown on
 */
type HMPLIndicatorTrigger = HMPLInitalStatus | "error";

/**
 * Interface for indicator object.
 */
interface HMPLIndicator {
  trigger: HMPLIndicatorTrigger; // The status that triggers this indicator.
  content: string; // The content/message displayed by this indicator.
}

interface HMPLSocketIndicator {
  trigger: HMPLIndicatorTrigger; // The status that triggers this indicator.
  content: string; // The content/message displayed by this indicator.
}

/**
 * Represents the allowed content types for a request or response.
 * Can be either an array of strings specifying content type substrings (e.g., ["text/html", "application/json"])
 * or a wildcard "*" indicating that all content types are allowed.
 */
type HMPLContentTypes = string[] | "*";

/**
 * Valid tags to remove from response.
 */
type HMPLDisallowedTag = "script" | "style" | "iframe";

/**
 * Options for binding an attribute with a request status
 */
interface HMPLBindOptions {
  target: string; // A value that specifies which specific attribute to bind to
  prefix?: string; // a string that is added to the attribute value before target-status
}

/**
 * An object that defines the properties of a request.
 */
interface HMPLRequestInfo {
  src: string; // The source URL of the request.
  method?: string; // The HTTP method used for the request (GET, POST, etc.).
  initId?: string | number; // Optional identifier for initializing this request.
  after?: string; // Optional identifier for actions to perform after this request.
  repeat?: boolean; // Indicates if this request should be repeated.
  memo?: boolean; // Indicates if this request should be memoized.
  interval?: number; // Optional interval for repeated requests (in milliseconds)
  allowedContentTypes?: HMPLContentTypes; // Allowed Content-Types for response processing.
  indicators?: HMPLIndicator[]; // Array of indicators related to this request.
  sanitize?: boolean; // Sanitize the response content, ensuring it is safe to render.
  disallowedTags?: HMPLDisallowedTag[]; // Tags to remove from response.
  autoBody?: boolean | HMPLAutoBodyOptions; // Automatic generation of body for request.
  bind?: string | HMPLBindOptions; // Binding an attribute with a request status
}

/**
 * An object that defines the properties of a socket.
 */
interface HMPLSocketInfo {
  src: string;
  initId?: string | number;
  allowedContentTypes?: HMPLContentTypes;
  indicators?: HMPLIndicator[];
  after?: string;
  sanitize?: boolean;
  disallowedTags?: HMPLDisallowedTag[];
  bind?: string | HMPLBindOptions;
}

/**
 * Settings and rendering state used to make an HTTP request.
 */
interface MakeRequestParams {
  el: Element | undefined;
  mainEl: Element | undefined;
  dataObj: HMPLNodeObj | undefined;
  method: string;
  source: string;
  isBlockHelperOnly: boolean;
  isRequests: boolean;
  isMemo: boolean;
  options?: HMPLRequestInit;
  templateObject: HMPLInstance;
  allowedContentTypes: HMPLContentTypes;
  disallowedTags: HMPLDisallowedTag[];
  sanitize: boolean;
  statusValue?: HMPLStatusValue;
  sanitizeConfig?: Config;
  reqObject?: HMPLRequest;
  indicators?: HMPLParsedIndicators;
  currentClearInterval?: HMPLClearInterval;
}

interface ConnectWebSocketParams {
  el: Element | undefined;
  mainEl: Element | undefined;
  source: string;
  isBlockHelperOnly: boolean;
  templateObject: HMPLInstance;
  allowedContentTypes: HMPLContentTypes;
  disallowedTags: HMPLDisallowedTag[];
  sanitize: boolean;
  statusValue?: HMPLStatusValue;
  sanitizeConfig?: Config;
  indicators?: HMPLParsedIndicators;
  protocols?: string | string[];
}

/**
 * List of options for the autoBody property.
 */
interface HMPLAutoBodyOptions {
  formData?: boolean; // A Boolean variable depending on which FormData will be generated automatically after the submit event.
}

/**
 * Auto-body settings for each block helper type.
 */
interface HMPLAutoBodyBlockHelperOptions {
  request?: boolean | HMPLAutoBodyOptions;
  socket?: boolean | HMPLAutoBodyOptions;
}

/**
 * Shared or block-helper-specific auto-body settings.
 */
type HMPLAutoBody =
  boolean | HMPLAutoBodyOptions | HMPLAutoBodyBlockHelperOptions;

/**
 * Allowed content types for each block helper type.
 */
interface HMPLAllowedContentTypesBlockHelperOptions {
  request?: HMPLContentTypes;
  socket?: HMPLContentTypes;
}

/**
 * Shared or block-helper-specific allowed content types.
 */
type HMPLAllowedContentTypes =
  HMPLContentTypes | HMPLAllowedContentTypesBlockHelperOptions;

/**
 * Sanitization settings for each block helper type.
 */
interface HMPLSanitizeBlockHelperOptions {
  request?: boolean;
  socket?: boolean;
}

/**
 * Shared or block-helper-specific sanitization settings.
 */
type HMPLSanitize = boolean | HMPLSanitizeBlockHelperOptions;

/**
 * Disallowed HTML tags for each block helper type.
 */
interface HMPLDisallowedTagsBlockHelperOptions {
  request?: HMPLDisallowedTag[];
  socket?: HMPLDisallowedTag[];
}

/**
 * Shared or block-helper-specific disallowed HTML tags.
 */
type HMPLDisallowedTags =
  HMPLDisallowedTag[] | HMPLDisallowedTagsBlockHelperOptions;

/**
 * DOMPurify configurations for each block helper type.
 */
interface HMPLSanitizeConfigBlockHelperOptions {
  request?: Config;
  socket?: Config;
}

/**
 * Shared or block-helper-specific DOMPurify configuration.
 */
type HMPLSanitizeConfig = Config | HMPLSanitizeConfigBlockHelperOptions;

/**
 * Sets options for the compile function.
 */
interface HMPLCompileOptions {
  memo?: boolean; // Indicates if memoization should be applied during compilation.
  autoBody?: HMPLAutoBody; // Automatic generation of body for request.
  allowedContentTypes?: HMPLAllowedContentTypes; // Allowed Content-Types for response processing.
  sanitize?: HMPLSanitize; // Sanitize the response content, ensuring it is safe to render.
  disallowedTags?: HMPLDisallowedTags; // Tags to remove from response.
  sanitizeConfig?: HMPLSanitizeConfig; // Configuration object for the sanitize function from DOMPurify
}

/**
 * A dictionary of parsed indicator templates.
 */
interface HMPLParsedIndicators {
  [key: string]: HTMLTemplateElement; // A dictionary mapping keys to parsed HTML template elements.
}

/**
 * Represents a compiled template, containing associated requests.
 */
interface HMPLTemplate {
  requests: HMPLRequestsObject[]; // Array of requests associated with this template.
}

/**
 * Initializes a reference to a specific [HMPLRequestInit](https://hmpl-lang.github.io/types.html#hmplrequestinit) dictionary using id.
 */
interface HMPLIdentificationRequestInit {
  value: HMPLRequestInit | HMPLRequestInitFunction; // The initialization parameters for a specific request.
  id: string | number; // Unique identifier for this initialization reference.
}

/**
 * Represents a node and its associated data in the DOM.
 */
interface HMPLNodeObj {
  id: number; // Unique identifier for this node object.
  nodes: null | ChildNode[]; // Child nodes associated with this node object or null if none exist.
  parentNode: null | ParentNode; // Parent node associated with this node object or null if it has no parent.
  comment: Comment; // Comment node associated with this node object.
  memo?: {
    response: null | string; // Cached response data or null if not cached.
    isPending?: boolean; // Indicates if a response is still pending.
    nodes?: ChildNode[]; // Cached child nodes or null if not cached.
  };
  interval?: {
    value: ReturnType<typeof setInterval>; // Interval timer instance.
    clearInterval: HMPLClearInterval; // Function to clear this interval.
  };
}

/**
 * Type for the full list of http codes, as well as for [Promise](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise) states without fulfilled. Used in the [HMPLRequest](https://hmpl-lang.github.io/types.html#hmplrequest) object to indicate the status of the request.
 */
type HMPLRequestStatus =
  | HMPLInitalStatus // Includes initial statuses and HTTP error codes without success.
  | 200 // OK - Request succeeded.
  | 201 // Created - Request succeeded and a resource was created.
  | 202 // Accepted - Request accepted but not yet processed.
  | 203 // Non-Authoritative Information - Returned meta-information from a different source.
  | 204 // No Content - Server successfully processed but returns no content.
  | 205 // Reset Content - Instructs client to reset document view.
  | 206 // Partial Content - Partial data returned due to range header.
  | 207 // Multi-Status - Provides status for multiple independent operations.
  | 208 // Already Reported - Members of a collection have already been enumerated.
  | 226; // IM Used - Server has fulfilled a GET request and is delivering an instance-manipulation result.

/**
 * The returned object for each request, if there are several in the template.
 */
interface HMPLRequest {
  response: undefined | Element | null | ChildNode[]; // Response data from the server or undefined/null if not available.
  status?: HMPLRequestStatus; // Status code or state of the current request.
}

/**
 * An object containing information about the response from the server to the request.
 */
interface HMPLInstance {
  response: undefined | Element | null; // Response element or null if not available.
  status?: HMPLRequestStatus; // Status code or state of the current instance.
  requests?: HMPLRequest[]; // Array of requests associated with this instance.
  sockets?: WebSocket[];
  dispose?: () => void;
}

/**
 * Represents an element and its association with instance-specific data.
 */
interface HMPLElement {
  el: Element; // DOM element associated with this instance.
  id: number; // Unique identifier for every block hepler.
  objNode?: HMPLNodeObj; // Optional reference to an associated node object.
}

/**
 * Describes the status attribute object for binding usage. Used to store a function for setting the bound status value.
 */
interface HMPLStatusAttr {
  setValue: (...args: any[]) => void; // Function for setting the bound attribute value. Can be called with any arguments (usually none).
}

/**
 * Structure of a stored request status value. Contains the status value, related attributes, and an optional prefix.
 */
interface HMPLStatusValue {
  value?: HMPLRequestStatus; // Status value (e.g., "pending" or "success"). Optional field.
  dependentAttrs: HMPLStatusAttr[]; // Array of attributes associated with this value that should be updated upon status change.
  prefix?: string; // Prefix to be added to the result (for example, for formatting the value). Optional field.
}

/**
 * Dictionary of all current status values by name. Key is the name, value is a HMPLStatusValue object.
 */
type HMPLStatusValues = Record<string, HMPLStatusValue>;

/**
 * Generator type for status values: key is a name, value is null or a string (generated value).
 */
type HMPLStatusValuesGenerator = Record<string, null | string>;

/**
 * Contains data storage objects related to requests and nodes.
 */
interface HMPLData {
  dataObjects: HMPLNodeObj[]; // Array of node objects containing data related to requests.
  els: HMPLElement[]; // Array of elements associated with these requests.
  currentId: number; // Current ID used in processing requests and elements.
}

/**
 * Type for interval clearing function.
 */
type HMPLClearInterval = () => void;

/**
 * Parameters passed to a request or socket rendering function.
 */
interface BlockHelperFunctionParams {
  blockHelperEl: Element | undefined;
  options: HMPLTemplateFunctionOptions;
  templateObject: HMPLInstance;
  data: HMPLData;
  statusValues: HMPLStatusValues;
  blockHelperMainEl?: Element;
  isArray?: boolean;
  reqObject?: HMPLRequest;
  isRequests?: boolean;
  currentHMPLElement?: HMPLElement;
  event?: Event;
  currentInterval?: ReturnType<typeof setInterval> | null;
}

/**
 * Processes a request or socket using its rendering parameters.
 */
type BlockHelperFunction = (params: BlockHelperFunctionParams) => void;

/**
 * Creates a template function from a request or socket processor.
 */
type RenderFunction = (
  blockHelperFunction: BlockHelperFunction
) => HMPLTemplateFunction;

/**
 * Parameters used to prepare a template for rendering.
 */
interface RenderTemplateParams {
  currentEl: Element | Comment;
  fn: RenderFunction;
  requests: HMPLRequestsObject[];
  sockets: HMPLSocketsObject[];
  socketBlockHelderIndexes: number[];
  statusValuesGenerator: HMPLStatusValuesGenerator;
  compileOptions: HMPLCompileOptions;
  isMemoUndefined: boolean;
  isAutoBodyUndefined: boolean;
  isAllowedContentTypesUndefined: boolean;
  isDisallowedTagsUndefined: boolean;
  isSanitizeUndefined: boolean;
  isBlockHelperOnly?: boolean;
}

/**
 * Type for the function that processes a request.
 */
type HMPLRequestFunction = (
  el: Element,
  options:
    HMPLRequestInitFunction | HMPLRequestInit | HMPLIdentificationRequestInit[],
  templateObject: HMPLInstance,
  data: HMPLData,
  statusValue: HMPLStatusValues,
  mainEl?: Element,
  isArray?: boolean,
  reqObject?: HMPLRequest,
  isRequests?: boolean,
  currentHMPLElement?: HMPLElement,
  event?: Event,
  currentInterval?: ReturnType<typeof setInterval> | null
) => void;

/**
 * Type for a rendering function, which takes a request processor and produces a rendering operation.
 */
type HMPLRenderFunction = (
  requestFunction: HMPLRequestFunction
) => (
  options?:
    HMPLRequestInitFunction | HMPLRequestInit | HMPLIdentificationRequestInit[]
) => HMPLInstance;

/**
 * Creates a template function.
 */
type HMPLCompile = (
  template: string, // Template string that defines how data will be rendered into HTML structure.
  options?: HMPLCompileOptions // Options that control how compilation occurs (e.g., memoization).
) => HMPLTemplateFunction;

/**
 * Sets options for the template function.
 */
type HMPLTemplateFunctionOptions =
  HMPLIdentificationRequestInit[] | HMPLRequestInit | HMPLRequestInitFunction;

/**
 * The function returned in response to the compile function. Creates template instances.
 */
type HMPLTemplateFunction = (
  options?: HMPLTemplateFunctionOptions
) => HMPLInstance;

/**
 * Maps dynamic attribute keys to their positions in an attribute value.
 */
type HMPLDynamicValues = Record<string, number[]>;

// Exports
export {
  HMPLRequestInit,
  HMPLRequestInitFunction,
  HMPLInstanceContext,
  HMPLRequestsObject,
  HMPLSocketsObject,
  HMPLRequestContext,
  HMPLInitalStatus,
  HMPLIndicatorTrigger,
  HMPLIndicator,
  HMPLContentTypes,
  HMPLRequestInfo,
  HMPLCompileOptions,
  HMPLTemplate,
  HMPLIdentificationRequestInit,
  HMPLNodeObj,
  HMPLRequestStatus,
  HMPLRequest,
  HMPLInstance,
  HMPLElement,
  HMPLData,
  HMPLRequestFunction,
  HMPLRenderFunction,
  HMPLCompile,
  HMPLTemplateFunction,
  HMPLTemplateFunctionOptions,
  HMPLAutoBodyOptions,
  HMPLAutoBodyBlockHelperOptions,
  HMPLAutoBody,
  HMPLAllowedContentTypesBlockHelperOptions,
  HMPLAllowedContentTypes,
  HMPLSanitizeBlockHelperOptions,
  HMPLSanitize,
  HMPLDisallowedTagsBlockHelperOptions,
  HMPLDisallowedTags,
  HMPLSanitizeConfigBlockHelperOptions,
  HMPLSanitizeConfig,
  HMPLDisallowedTag,
  HMPLClearInterval,
  HMPLRequestGet,
  HMPLRequestGetParams,
  HMPLHeadersInit,
  HMPLStatusAttr,
  HMPLStatusValue,
  HMPLStatusValues,
  HMPLDynamicValues,
  HMPLBindOptions,
  HMPLStatusValuesGenerator,
  BlockHelperFunctionParams,
  BlockHelperFunction,
  RenderFunction,
  RenderTemplateParams,
  MakeRequestParams,
  ConnectWebSocketParams
};
