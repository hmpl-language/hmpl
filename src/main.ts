"use strict";
import JSON5 from "json5";
import DOMPurify, { Config } from "dompurify";

import {
  HMPLNodeObj,
  HMPLRequest,
  HMPLRequestInit,
  HMPLInstance,
  HMPLIdentificationRequestInit,
  HMPLCompile,
  HMPLTemplateFunction,
  HMPLData,
  HMPLElement,
  HMPLRequestsObject,
  HMPLRequestInfo,
  HMPLIndicator,
  HMPLIndicatorTrigger,
  HMPLRequestStatus,
  HMPLCompileOptions,
  HMPLRequestInitFunction,
  HMPLRequestContext,
  HMPLInstanceContext,
  HMPLAutoBodyOptions,
  HMPLContentTypes,
  HMPLDisallowedTag,
  HMPLClearInterval,
  HMPLRequestGetParams,
  HMPLStatusAttr,
  HMPLStatusValues,
  HMPLDynamicValues,
  HMPLStatusValue,
  HMPLBindOptions,
  HMPLStatusValuesGenerator,
  HMPLTemplateFunctionOptions,
  BlockHelperFunctionParams,
  BlockHelperFunction,
  RenderFunction,
  RenderTemplateParams,
  HMPLSocketsObject,
  MakeRequestParams,
  ConnectWebSocketParams
} from "./types";

/**
 * Constants representing various property names and error messages.
 */
const SOURCE = `src`;
const METHOD = `method`;
const ID = `initId`;
const AFTER = `after`;
const REPEAT = `repeat`;
const MEMO = `memo`;
const INDICATORS = `indicators`;
const AUTO_BODY = `autoBody`;
const COMMENT = `hmpl`;
const FORM_DATA = `formData`;
const DISALLOWED_TAGS = `disallowedTags`;
const SANITIZE = `sanitize`;
const SANITIZE_CONFIG = "sanitizeConfig";
const ALLOWED_CONTENT_TYPES = "allowedContentTypes";
const REQUEST_INIT_GET = `get`;
const INTERVAL = `interval`;
const BIND = `bind`;
const BIND_TARGET = `target`;
const BIND_PREFIX = `prefix`;
const RESPONSE_ERROR = `BadResponseError`;
const REQUEST_INIT_ERROR = `RequestInitError`;
const RENDER_ERROR = `RenderError`;
const REQUEST_ERROR = `RequestError`;
const SOCKET_ERROR = `SocketError`;
const COMPILE_OPTIONS_ERROR = `CompileOptionsError`;
const PARSE_ERROR = `ParseError`;
const COMPILE_ERROR = `CompileError`;
const DEFAULT_AUTO_BODY = {
  formData: true
};
const DEFAULT_FALSE_AUTO_BODY = {
  formData: false
};
const DEFAULT_BIND_PREFIX = `hmpl-status-`;

/**
 * List of request options that are allowed.
 */
const REQUEST_OPTIONS = [
  SOURCE,
  METHOD,
  ID,
  AFTER,
  REPEAT,
  INDICATORS,
  MEMO,
  AUTO_BODY,
  ALLOWED_CONTENT_TYPES,
  DISALLOWED_TAGS,
  SANITIZE,
  INTERVAL,
  BIND
];

/**
 * List of request options that are allowed.
 */
const SOCKET_OPTIONS = [
  SOURCE,
  INDICATORS,
  ALLOWED_CONTENT_TYPES,
  DISALLOWED_TAGS,
  SANITIZE,
  BIND
];

/**
 * List of valid HTTP methods
 */
const VALID_METHODS = [
  "get",
  "post",
  "put",
  "delete",
  "patch",
  "trace",
  "options"
];

/**
 * HTTP status codes without successful responses.
 * See: https://developer.mozilla.org/en-US/docs/Web/HTTP/Status for more details.
 */
const CODES = [
  100, 101, 102, 103, 300, 301, 302, 303, 304, 305, 306, 307, 308, 400, 401,
  402, 403, 404, 405, 406, 407, 408, 409, 410, 411, 412, 413, 414, 415, 416,
  417, 418, 421, 422, 423, 424, 425, 426, 428, 429, 431, 451, 500, 501, 502,
  503, 504, 505, 506, 507, 508, 510, 511
];

/**
 * WebSocket connection states and error event used as indicator triggers.
 */
const SOCKET_INDICATOR_TRIGGERS = [
  "connecting",
  "open",
  "closing",
  "closed",
  "error"
];

/**
 * Tags available for deletion from response
 */
const DISALLOWED_TAGS_VALUES = ["script", "style", "iframe"];

/**
 * Default value for sanitize response settings. Plans to add config for DOMPurify
 */
const DEFAULT_SANITIZE = false;

/**
 * Default value for the processed response content type
 */
const DEFAULT_ALLOWED_CONTENT_TYPES: HMPLContentTypes = ["text/html"];

/**
 * Default value for tags to remove from response
 */
const DEFAULT_DISALLOWED_TAGS: HMPLDisallowedTag[] = [];

/**
 * Checks if the provided value is an object (excluding arrays and null).
 * @param val - The value to check.
 * @returns True if val is an object, false otherwise.
 */
const checkObject = (val: any) => {
  return typeof val === "object" && !Array.isArray(val) && val !== null;
};

/**
 * Checks whether a value contains options for a request or socket block helper.
 * @param value - The value to check.
 * @returns True if the value has its own request or socket property.
 */
const isBlockHelperOptions = (
  value: unknown
): value is { request?: unknown; socket?: unknown } =>
  checkObject(value) &&
  (Object.prototype.hasOwnProperty.call(value, "request") ||
    Object.prototype.hasOwnProperty.call(value, "socket"));

/**
 * Selects an option for a block helper or returns the shared option.
 * @param value - The shared option or options grouped by block helper.
 * @param blockHelper - The block helper whose option should be selected.
 * @returns The selected option, or undefined if it is not provided.
 */
const getBlockHelperOption = <T>(
  value: T | { request?: T; socket?: T } | undefined,
  blockHelper: "request" | "socket"
): T | undefined => {
  if (isBlockHelperOptions(value)) {
    return value[blockHelper] as T | undefined;
  }
  return value as T | undefined;
};

/**
 * Validates a shared compile option or each block-helper-specific option.
 * @param value - The compile option to validate.
 * @param validate - The validator called with compile-time error handling enabled.
 * @throws An error for an unexpected block helper or an invalid option.
 */
const validateCompileBlockHelperOption = (
  value: unknown,
  validate: (value: any, isCompile: boolean) => void
) => {
  if (isBlockHelperOptions(value)) {
    for (const key of Object.keys(value)) {
      if (key !== "request" && key !== "socket") {
        createError(`${COMPILE_OPTIONS_ERROR}: Unexpected property "${key}"`);
      }
      validate(value[key], true);
    }
  } else {
    validate(value, true);
  }
};

/**
 * Validates whether the provided value is an array of strings.
 * @param arr - The value to check, expected to be an array.
 * @param currentError - The error message prefix for non-string elements.
 * @returns `true` if the value is an array of strings, `false` otherwise.
 *          If an element is found that is not of the string type, an error is created with details.
 */
const checkIsStringArray = (arr: any, currentError: string) => {
  if (!Array.isArray(arr)) return false;
  let isArrString = true;
  for (let i = 0; i < arr.length; i++) {
    const arrItem = arr[i];
    if (typeof arrItem !== "string") {
      createError(
        `${currentError}: In the array, the element with index ${i} is not a string`
      );
      isArrString = false;
      break;
    }
  }

  return isArrString;
};

/**
 * Checks if the provided value is a function.
 * @param val - The value to check.
 * @returns True if val is a function, false otherwise.
 */
const checkFunction = (val: any) => {
  return Object.prototype.toString.call(val) === "[object Function]";
};

/**
 * Throws a new error with the provided message.
 * @param text - The error message.
 */
export const createError = (text: string) => {
  throw new Error(text);
};

/**
 * Logs a warning message to the console.
 * @param text - The warning message.
 */
export const createWarning = (text: string) => {
  console.warn(text);
};

/**
 * Validates the HTTP method.
 * @param method - The HTTP method to validate.
 * @returns False if the method is valid, true otherwise.
 */
const getIsMethodValid = (method: string) => {
  return VALID_METHODS.includes(method.toLowerCase());
};

/**
 * Parses a string into a HTML template element.
 * @param str - The string to parse.
 * @returns The first child node of the parsed template.
 */
const getTemplateWrapper = (
  str: string,
  sanitize: boolean = false,
  sanitizeConfig?: Config
) => {
  let sanitizedStr = str;
  if (sanitize) {
    sanitizedStr = sanitizeConfig
      ? (window as any).DOMPurify.sanitize(str, sanitizeConfig)
      : (window as any).DOMPurify.sanitize(str);
  }

  const elementDocument = new DOMParser().parseFromString(
    `<template>${sanitizedStr}</template>`,
    "text/html"
  );
  const elWrapper = elementDocument.childNodes[0].childNodes[0].firstChild;
  return elWrapper;
};

/**
 * Parses the response string into DOM elements, excluding scripts.
 * @param response - The response string to parse.
 * @param disallowedTags - A list of HTML tags that should be removed from the response.
 * @param sanitize - Sanitize the response content, ensuring it is safe to render.
 * @returns The parsed template wrapper.
 */
const getResponseElements = (
  response: string,
  disallowedTags: HMPLDisallowedTag[] = [],
  sanitize: boolean,
  sanitizeConfig?: Config
) => {
  const elWrapper = getTemplateWrapper(response, sanitize, sanitizeConfig);
  const elContent = elWrapper!["content"];

  for (let i = 0; i < disallowedTags.length; i++) {
    const tag = disallowedTags[i];
    const elements = elContent.querySelectorAll(tag);
    for (let j = 0; j < elements.length; j++) {
      elContent.removeChild(elements[j]);
    }
  }

  return elWrapper;
};

/**
 * Checks if the provided content type is not allowed.
 * @param contentType - The content type to check (e.g., "text/html" or "application/json").
 * @param allowedContentTypes - An array of allowed content type substrings.
 * @returns `true` if the content type is not allowed, `false` otherwise.
 */
const getIsNotAllowedContentType = (
  contentType: string | null,
  allowedContentTypes: string[]
) => {
  if (!contentType) return true;
  let isContain = false;
  for (let i = 0; i < allowedContentTypes.length; i++) {
    const allowedContentType = allowedContentTypes[i];
    if (contentType.includes(allowedContentType)) {
      isContain = true;
      break;
    }
  }

  return !isContain;
};

/**
 * Creates parameters for HMPLRequestGet function
 * @param prop - The name of the updated property
 * @param value - The new property value
 * @param context - The context of the current request sent to the HMPLInstance
 * @param request - The associated request block helper (for multi-request templates)
 * @returns HMPLRequestGetParams object
 */
const createGetParams = (
  prop: string,
  value: any,
  context: HMPLInstanceContext,
  request?: HMPLRequest
): HMPLRequestGetParams => {
  return {
    prop,
    value,
    context,
    request
  };
};

/**
 * Makes an HTTP request and handles the response.
 * @param params - Request settings and rendering state.
 */
const makeRequest = ({
  el,
  mainEl,
  dataObj,
  method,
  source,
  isBlockHelperOnly,
  isRequests,
  isMemo,
  options = {},
  templateObject,
  allowedContentTypes,
  disallowedTags,
  sanitize,
  statusValue,
  sanitizeConfig,
  reqObject,
  indicators,
  currentClearInterval
}: MakeRequestParams) => {
  const {
    mode,
    cache,
    redirect,
    get,
    referrerPolicy,
    signal,
    credentials,
    timeout,
    referrer,
    headers,
    body,
    window: windowOption,
    integrity
  } = options;

  const initRequest: RequestInit = {
    method: method.toUpperCase()
  };

  // Assign optional properties if they are provided
  if (credentials !== undefined) {
    initRequest.credentials = credentials;
  }
  if (body !== undefined) {
    initRequest.body = body;
  }
  if (mode !== undefined) {
    initRequest.mode = mode;
  }
  if (cache !== undefined) {
    initRequest.cache = cache;
  }
  if (redirect !== undefined) {
    initRequest.redirect = redirect;
  }
  if (referrerPolicy !== undefined) {
    initRequest.referrerPolicy = referrerPolicy;
  }
  if (integrity !== undefined) {
    initRequest.integrity = integrity;
  }
  if (referrer !== undefined) {
    initRequest.referrer = referrer;
  }

  const isHaveSignal = signal !== undefined;
  if (isHaveSignal) {
    initRequest.signal = signal;
  }

  if (windowOption !== undefined) {
    initRequest.window = windowOption;
  }
  if ((options as any).keepalive !== undefined) {
    createWarning(
      `${REQUEST_INIT_ERROR}: The "keepalive" property is not yet supported`
    );
  }

  // Handle headers if provided
  if (headers) {
    if (checkObject(headers)) {
      const newHeaders = new Headers();
      for (const key in headers) {
        const value = headers[key];
        const valueType = typeof value;
        if (valueType === "string") {
          newHeaders.set(key, value);
        } else {
          createError(
            `${REQUEST_INIT_ERROR}: Expected type string, but received type ${valueType}`
          );
        }
      }
      initRequest.headers = newHeaders;
    } else {
      createError(
        `${REQUEST_INIT_ERROR}: The "headers" property must contain a value object`
      );
    }
  }

  // Handle timeout and signal
  if (timeout) {
    if (!isHaveSignal) {
      initRequest.signal = AbortSignal.timeout(timeout);
    } else {
      createWarning(
        `${REQUEST_INIT_ERROR}: The "signal" property overwrote the AbortSignal from "timeout"`
      );
    }
  }

  const isRequestMemo = isMemo && !isBlockHelperOnly && dataObj?.memo;
  const getIsNotFulfilledStatus = (status: string | number) =>
    status === "rejected" ||
    (typeof status === "number" && (status < 200 || status > 299));

  const requestContext: HMPLInstanceContext = getInstanceContext(
    undefined,
    currentClearInterval
  );

  const updateDependentAttrs = (status: HMPLRequestStatus) => {
    if (!statusValue) return;

    const { dependentAttrs } = statusValue;
    statusValue.value = status;
    for (let i = 0; i < dependentAttrs.length; i++) {
      const dependentAttr = dependentAttrs[i];
      dependentAttr.setValue();
    }
  };

  /**
   * Calls the 'get' function with the response if provided.
   * @param reqResponse - The response to pass to the 'get' function.
   */
  const callGetResponse = (
    reqResponse: Element | ChildNode[] | null | undefined
  ) => {
    if (isRequests) {
      reqObject!.response = reqResponse;
      get?.(
        createGetParams("response", reqResponse, requestContext, reqObject)
      );
    }
    get?.(createGetParams("response", mainEl, requestContext));
  };

  /**
   * Updates the DOM nodes with new content.
   * @param content - The content to insert.
   * @param isClone - Whether to clone the content.
   * @param isNodes - Whether to update nodes in dataObj.
   */
  const updateNodes = (
    content: HTMLTemplateElement,
    isClone: boolean = true,
    isNodes: boolean = false
  ) => {
    if (isBlockHelperOnly) {
      (templateObject.response as any) = content!.cloneNode(true);
      get?.(createGetParams("response", content, requestContext));
    } else {
      let reqResponse: ChildNode[] = [];
      const newContent = isClone ? content!.cloneNode(true) : content;
      const nodes = [...(newContent as HTMLTemplateElement).content.childNodes];

      if (dataObj!.nodes) {
        const parentNode = dataObj!.parentNode! as ParentNode;
        const newNodes: ChildNode[] = [];
        const nodesLength = dataObj!.nodes.length;
        for (let i = 0; i < nodesLength; i++) {
          const node = dataObj!.nodes[i];
          if (i === nodesLength - 1) {
            for (let j = 0; j < nodes.length; j++) {
              const reqNode = nodes[j];
              const newNode = parentNode.insertBefore(reqNode, node);
              newNodes.push(newNode);
            }
          }
          parentNode.removeChild(node);
        }
        reqResponse = newNodes.slice();
        dataObj!.nodes = newNodes;
      } else {
        const parentNode = el!.parentNode as ParentNode;
        const newNodes: ChildNode[] = [];
        const nodesLength = nodes.length;
        for (let i = 0; i < nodesLength; i++) {
          const node = nodes[i];
          const newNode = parentNode.insertBefore(node, el!);
          newNodes.push(newNode);
        }
        parentNode.removeChild(el!);
        reqResponse = newNodes.slice();
        dataObj!.nodes = newNodes;
        dataObj!.parentNode = parentNode;
      }

      if (isRequestMemo && isNodes) {
        dataObj!.memo!.nodes = dataObj!.nodes;
        if (dataObj!.memo!.isPending) dataObj!.memo!.isPending = false;
      }

      callGetResponse(reqResponse);
    }
  };

  let isNotHTMLResponse = false;

  /**
   * Replaces nodes with a comment node.
   */
  const setComment = () => {
    if (isBlockHelperOnly) {
      templateObject.response = undefined;
      get?.(createGetParams("response", undefined, requestContext));
    } else {
      if (dataObj?.nodes) {
        const parentNode = dataObj!.parentNode! as ParentNode;
        const nodesLength = dataObj!.nodes.length;
        for (let i = 0; i < nodesLength; i++) {
          const node = dataObj!.nodes[i];
          if (i === nodesLength - 1) {
            parentNode.insertBefore(dataObj!.comment, node);
          }
          parentNode.removeChild(node);
        }
        dataObj!.nodes = null;
        dataObj!.parentNode = null;
        if (isRequests) {
          reqObject!.response = undefined;
          get?.(
            createGetParams("response", undefined, requestContext, reqObject)
          );
        }
        get?.(createGetParams("response", mainEl, requestContext));
      }
    }

    if (isRequestMemo) {
      if (dataObj!.memo!.response !== null) {
        dataObj!.memo!.response = null;
        delete dataObj!.memo!.isPending;
        delete dataObj!.memo!.nodes;
      }
    }
  };

  /**
   * Updates the indicator based on the request status.
   * @param status - The current request status.
   */
  const updateIndicator = (status: HMPLRequestStatus) => {
    if (indicators) {
      if (
        isRequestMemo &&
        status !== "pending" &&
        getIsNotFulfilledStatus(status)
      ) {
        if (dataObj!.memo!.isPending) dataObj!.memo!.isPending = false;
      }
      if (status === "pending") {
        const content = indicators["pending"];
        if (content !== undefined) {
          if (isRequestMemo) {
            dataObj!.memo!.isPending = true;
          }
          updateNodes(content);
        }
      } else if (status === "rejected") {
        const content = indicators["rejected"];
        if (content !== undefined) {
          updateNodes(content);
        } else {
          const errorContent = indicators["error"];
          if (errorContent !== undefined) {
            updateNodes(errorContent);
          } else {
            setComment();
          }
        }
      } else {
        const content = indicators[`${status}`];
        if (status > 399) {
          if (content !== undefined) {
            updateNodes(content);
          } else {
            const errorContent = indicators["error"];
            if (errorContent !== undefined) {
              updateNodes(errorContent);
            } else {
              setComment();
            }
          }
        } else {
          if (status < 200 || status > 299) {
            isNotHTMLResponse = true;
            if (content !== undefined) {
              updateNodes(content);
            } else {
              setComment();
            }
          }
        }
      }
    }
  };

  /**
   * Updates the status and handles dependencies.
   * @param status - The new request status.
   */
  const updateStatusDependencies = (status: HMPLRequestStatus) => {
    if (isRequests) {
      if (reqObject!.status !== status) {
        reqObject!.status = status;
        updateDependentAttrs(status);
        get?.(createGetParams("status", status, requestContext, reqObject));
      }
    } else {
      if (templateObject.status !== status) {
        templateObject.status = status;
        updateDependentAttrs(status);
        get?.(createGetParams("status", status, requestContext));
      }
    }

    if (isRequestMemo && getIsNotFulfilledStatus(status)) {
      dataObj!.memo!.response = null;
      delete dataObj!.memo!.nodes;
    }

    updateIndicator(status);
  };

  /**
   * Uses cached nodes if available.
   */
  const takeNodesFromCache = () => {
    if (dataObj!.memo!.isPending) {
      const parentNode = dataObj!.parentNode! as ParentNode;
      const memoNodes = dataObj!.memo!.nodes!;
      const currentNodes = dataObj!.nodes!;
      const nodesLength = currentNodes!.length;
      const newNodes: ChildNode[] = [];
      for (let i = 0; i < nodesLength; i++) {
        const node = currentNodes[i];
        if (i === nodesLength - 1) {
          for (let j = 0; j < memoNodes.length; j++) {
            const reqNode = memoNodes[j];
            const newNode = parentNode.insertBefore(reqNode, node);
            newNodes.push(newNode);
          }
        }
        parentNode.removeChild(node);
      }
      dataObj!.nodes = newNodes.slice();
      dataObj!.memo!.isPending = false;
      dataObj!.memo!.nodes = newNodes.slice();
    }

    const reqResponse = dataObj!.nodes!.slice();
    callGetResponse(reqResponse);
  };

  let requestStatus: HMPLRequestStatus = 200;
  updateStatusDependencies("pending");
  let isRejectedError = true;
  let isError = true;

  // Perform the fetch request
  fetch(source, initRequest)
    .then((response) => {
      isRejectedError = false;
      requestStatus = response.status as HMPLRequestStatus;
      updateStatusDependencies(requestStatus);
      if (!response.ok) {
        if (indicators) isError = false;
        createError(
          `${RESPONSE_ERROR}: Response with status code ${requestStatus}`
        );
      }

      if (
        Array.isArray(allowedContentTypes) &&
        allowedContentTypes.length !== 0
      ) {
        const contentType = response.headers.get("Content-Type");
        if (getIsNotAllowedContentType(contentType, allowedContentTypes)) {
          createError(
            `${RESPONSE_ERROR}: Expected ${allowedContentTypes
              .map((type) => `"${type}"`)
              .join(", ")}, but received "${contentType}"`
          );
        }
      }

      return response.text();
    })
    .then((data) => {
      if (!isNotHTMLResponse) {
        if (isRequestMemo) {
          const { response } = dataObj.memo!;
          if (response === null) {
            dataObj.memo!.response = data;
          } else {
            if (response === data) {
              takeNodesFromCache();
              return;
            } else {
              dataObj.memo!.response = data;
              delete dataObj.memo!.nodes;
            }
          }
        }

        const templateWrapper = getResponseElements(
          data,
          disallowedTags,
          sanitize,
          sanitizeConfig
        );
        if (isBlockHelperOnly) {
          (templateObject.response as any) = templateWrapper;
          get?.(createGetParams("response", templateWrapper, requestContext));
        } else {
          const reqResponse: ChildNode[] = [];
          const nodes = [
            ...(templateWrapper as HTMLTemplateElement).content.childNodes
          ];
          if (dataObj) {
            updateNodes(templateWrapper as HTMLTemplateElement, false, true);
          } else {
            const parentNode = el!.parentNode as ParentNode;
            for (let i = 0; i < nodes.length; i++) {
              const node = nodes[i];
              const reqNode = parentNode.insertBefore(node, el!);
              if (isRequests) {
                reqResponse.push(reqNode);
              }
            }
            parentNode.removeChild(el!);
            if (isRequests) {
              reqObject!.response = reqResponse;
              get?.(
                createGetParams(
                  "response",
                  reqResponse,
                  requestContext,
                  reqObject
                )
              );
            }
            get?.(createGetParams("response", mainEl, requestContext));
          }
        }
      }
    })
    .catch((error) => {
      // Errors like CORS, timeout and others.
      if (isRejectedError) {
        updateStatusDependencies("rejected");
        if (!indicators) {
          setComment();
        }
      } else {
        if (isError) {
          setComment();
        }
      }
      throw error;
    });
};

const connectWebSocket = ({
  el,
  mainEl,
  source,
  isBlockHelperOnly,
  templateObject,
  allowedContentTypes,
  disallowedTags,
  sanitize,
  statusValue,
  sanitizeConfig,
  protocols
}: ConnectWebSocketParams) => {
  const updateDependentAttrs = (status: HMPLRequestStatus) => {
    if (!statusValue) return;

    const { dependentAttrs } = statusValue;
    statusValue.value = status;
    for (let i = 0; i < dependentAttrs.length; i++) {
      const dependentAttr = dependentAttrs[i];
      dependentAttr.setValue();
    }
  };

  const updateNodes = (
    content: HTMLTemplateElement,
    isClone: boolean = true,
    isNodes: boolean = false
  ) => {
    if (isBlockHelperOnly) {
      (templateObject.response as any) = content!.cloneNode(true);
      // get?.(createGetParams("response", content, requestContext));
    }
  };
  // const connection = new WebSocket(source);
};

/**
 * Creates a context object for HMPL instance with optional event and clearInterval function.
 * @param event - Optional event object.
 * @param currentClearInterval - Optional function to clear interval.
 * @returns HMPLInstanceContext object with request context.
 */
const getInstanceContext = (
  event?: Event,
  currentClearInterval?: HMPLClearInterval
): HMPLInstanceContext => {
  const request: HMPLRequestContext = {};
  if (event !== undefined) {
    request.event = event;
  }
  if (currentClearInterval) {
    request.clearInterval = currentClearInterval;
  }

  return {
    request
  };
};

/**
 * Executes a HMPLRequestInitFunction to obtain request initialization options.
 * @param fn - The function to execute.
 * @param event - The event object (if any).
 * @returns The HMPLRequestInit object.
 */
const getRequestInitFromFn = (
  fn: HMPLRequestInitFunction,
  event?: Event,
  currentClearInterval?: HMPLClearInterval
): HMPLRequestInit | undefined => {
  const context: HMPLInstanceContext = getInstanceContext(
    event,
    currentClearInterval
  );

  const result = fn(context);
  return result;
};

/**
 * Renders the template by processing requests and applying options.
 */
const renderTemplate = ({
  currentEl,
  fn,
  requests,
  sockets,
  socketBlockHelderIndexes,
  statusValuesGenerator,
  compileOptions,
  isMemoUndefined,
  isAutoBodyUndefined,
  isAllowedContentTypesUndefined,
  isDisallowedTagsUndefined,
  isSanitizeUndefined,
  isBlockHelperOnly = false
}: RenderTemplateParams) => {
  const renderRequest = (req: HMPLRequestsObject, mainEl?: Element) => {
    const source = req[SOURCE];
    if (source) {
      const method = (req[METHOD] || "GET").toLowerCase();
      if (!getIsMethodValid(method)) {
        createError(
          `${REQUEST_ERROR}: The "${METHOD}" property has only GET, POST, PUT, PATCH, TRACE, OPTIONS or DELETE values`
        );
      } else {
        const after = req[AFTER];
        let bindStatus = req[BIND];
        if (after && isBlockHelperOnly)
          createError(`${RENDER_ERROR}: EventTarget is undefined`);
        if (bindStatus && isBlockHelperOnly)
          createError(`${RENDER_ERROR}: Binding target is undefined`);

        if (bindStatus) {
          let bindPrefix: string | undefined;
          const isBindStatusObject = checkObject(bindStatus);
          validateBindStatus(bindStatus, isBindStatusObject);
          if (isBindStatusObject) {
            const newPrefix = (bindStatus as HMPLBindOptions)[BIND_PREFIX];
            if (newPrefix !== undefined) bindPrefix = newPrefix;
            bindStatus = (bindStatus as HMPLBindOptions)[BIND_TARGET];
          }

          if (statusValuesGenerator.hasOwnProperty(bindStatus as string)) {
            createError(
              `${REQUEST_ERROR}: Duplicate binding target value "${bindStatus}"`
            );
          } else {
            statusValuesGenerator[bindStatus as string] =
              bindPrefix !== undefined ? bindPrefix : null;
          }
        }

        const isModeUndefined = !req.hasOwnProperty(REPEAT);
        const oldMode = isModeUndefined ? true : req[REPEAT];
        const modeAttr = oldMode ? "all" : "one";
        const isAll = modeAttr === "all";
        const interval = req[INTERVAL];
        const isReqMemoUndefined = !req.hasOwnProperty(MEMO);
        const isReqIntervalUndefined = !req.hasOwnProperty(INTERVAL);
        const sanitizeConfig = getBlockHelperOption<Config>(
          compileOptions[SANITIZE_CONFIG],
          "request"
        );
        let isMemo = isMemoUndefined ? false : compileOptions[MEMO];

        if (!isReqMemoUndefined) {
          if (after) {
            if (req[MEMO]) {
              if (!isAll) {
                createError(
                  `${REQUEST_ERROR}: Memoization works in the enabled repetition mode`
                );
              } else {
                isMemo = true;
              }
            } else {
              isMemo = false;
            }
          } else {
            createError(
              `${REQUEST_ERROR}: Memoization works in the enabled repetition mode`
            );
          }
        } else {
          if (isMemo) {
            if (after) {
              if (!isAll) {
                isMemo = false;
              }
            } else {
              isMemo = false;
            }
          }
        }

        if (!isReqIntervalUndefined) {
          if (isAll && after) {
            createError(
              `${REQUEST_ERROR}: The "${INTERVAL}" property does not work with repetition mode yet`
            );
          }
        }

        const isReqAutoBodyUndefined = !req.hasOwnProperty(AUTO_BODY);
        let autoBody = isAutoBodyUndefined
          ? false
          : (getBlockHelperOption<boolean | HMPLAutoBodyOptions>(
              compileOptions[AUTO_BODY],
              "request"
            ) ?? false);
        if (!isReqAutoBodyUndefined) {
          if (after) {
            let reqAutoBody = req[AUTO_BODY];
            validateAutoBody(reqAutoBody!);
            if (autoBody === true) {
              autoBody = DEFAULT_AUTO_BODY;
            }
            if (reqAutoBody === true) {
              reqAutoBody = DEFAULT_AUTO_BODY;
            }
            if (reqAutoBody === false) {
              autoBody = false;
            } else {
              const newAutoBody: HMPLAutoBodyOptions | undefined = {
                ...(autoBody === false ? DEFAULT_FALSE_AUTO_BODY : autoBody),
                ...reqAutoBody
              };
              autoBody = newAutoBody!;
            }
          } else {
            autoBody = false;
            createError(
              `${REQUEST_ERROR}: The "${AUTO_BODY}" property does not work without the "${AFTER}" property`
            );
          }
        } else {
          if (autoBody === true) {
            autoBody = DEFAULT_AUTO_BODY;
          }
          if (!after) {
            autoBody = false;
          }
        }

        const isReqAllowedContentTypesUndefined = !req.hasOwnProperty(
          ALLOWED_CONTENT_TYPES
        );
        let allowedContentTypes = isAllowedContentTypesUndefined
          ? DEFAULT_ALLOWED_CONTENT_TYPES
          : (getBlockHelperOption<HMPLContentTypes>(
              compileOptions[ALLOWED_CONTENT_TYPES],
              "request"
            ) ?? DEFAULT_ALLOWED_CONTENT_TYPES);
        if (!isReqAllowedContentTypesUndefined) {
          const currentAllowedContentTypes = req[ALLOWED_CONTENT_TYPES]!;
          validateAllowedContentTypes(currentAllowedContentTypes);
          allowedContentTypes = currentAllowedContentTypes;
        }

        const isReqDisallowedTagsUndefined =
          !req.hasOwnProperty(DISALLOWED_TAGS);
        let disallowedTags = isDisallowedTagsUndefined
          ? DEFAULT_DISALLOWED_TAGS
          : (getBlockHelperOption<HMPLDisallowedTag[]>(
              compileOptions[DISALLOWED_TAGS],
              "request"
            ) ?? DEFAULT_DISALLOWED_TAGS);
        if (!isReqDisallowedTagsUndefined) {
          const currentDisallowedTags = req[DISALLOWED_TAGS]!;
          validateDisallowedTags(currentDisallowedTags);
          disallowedTags = currentDisallowedTags;
        }

        const isReqSanitizeUndefined = !req.hasOwnProperty(SANITIZE);
        let sanitize = isSanitizeUndefined
          ? DEFAULT_SANITIZE
          : (getBlockHelperOption<boolean>(
              compileOptions[SANITIZE],
              "request"
            ) ?? DEFAULT_SANITIZE);
        if (!isReqSanitizeUndefined) {
          const currentSanitize = req[SANITIZE]!;
          validateSanitize(currentSanitize);
          sanitize = currentSanitize;
        }

        const initId = req[ID];
        const nodeId = req.nodeId;
        let indicators: any = req.indicators;
        if (indicators) {
          const parseIndicator = (val: HMPLIndicator) => {
            const { trigger, content } = val;
            if (!trigger)
              createError(
                `${REQUEST_ERROR}: Failed to activate or detect the indicator`
              );
            if (!content)
              createError(
                `${REQUEST_ERROR}: Failed to activate or detect the indicator`
              );
            if (
              CODES.indexOf(trigger as number) === -1 &&
              trigger !== "pending" &&
              trigger !== "rejected" &&
              trigger !== "error"
            ) {
              createError(
                `${REQUEST_ERROR}: Failed to activate or detect the indicator`
              );
            }
            const elWrapper = getTemplateWrapper(
              content
            ) as HTMLTemplateElement;
            return {
              ...val,
              content: elWrapper
            };
          };
          const newOn: any = {};
          const uniqueTriggers: HMPLIndicatorTrigger[] = [];
          for (let i = 0; i < indicators.length; i++) {
            const currentIndicator = parseIndicator(indicators[i]);
            const { trigger } = currentIndicator;
            if (uniqueTriggers.indexOf(trigger) === -1) {
              uniqueTriggers.push(trigger);
            } else {
              createError(`${REQUEST_ERROR}: Indicator trigger must be unique`);
            }
            newOn[`${trigger}`] = currentIndicator.content;
          }

          indicators = newOn;
        }

        const getOptions = (
          options:
            | HMPLRequestInitFunction
            | HMPLRequestInit
            | HMPLIdentificationRequestInit[],
          isArray: boolean = false
        ): HMPLRequestInit | HMPLRequestInitFunction => {
          if (isArray) {
            if (initId) {
              let result: HMPLRequestInit | HMPLRequestInitFunction | undefined;
              for (
                let i = 0;
                i < (options as HMPLIdentificationRequestInit[]).length;
                i++
              ) {
                const currentOptions = options[
                  i
                ] as HMPLIdentificationRequestInit;
                if (currentOptions.id === initId) {
                  result = currentOptions.value;
                  break;
                }
              }
              if (!result) {
                createError(
                  `${REQUEST_ERROR}: ID referenced by request not found`
                );
              }

              return result as HMPLRequestInit;
            } else {
              return {};
            }
          } else {
            if (initId)
              createError(
                `${REQUEST_ERROR}: ID referenced by request not found`
              );
            return options as HMPLRequestInit;
          }
        };

        const isInterval = interval !== undefined;
        const isDataObj = (isAll && after) || isInterval;
        const blockHelperFunction: BlockHelperFunction = ({
          blockHelperEl,
          options,
          templateObject,
          data,
          statusValues,
          blockHelperMainEl,
          isArray = false,
          reqObject,
          isRequests = false,
          currentHMPLElement,
          event,
          currentInterval
        }) => {
          const id = data.currentId;
          if (isBlockHelperOnly) {
            if (!blockHelperEl) blockHelperEl = mainEl!;
          } else {
            if (!blockHelperEl) {
              let currentEl: Element | undefined;
              const { els } = data;
              for (let i = 0; i < els.length; i++) {
                const e = els[i];
                if (e.id === nodeId) {
                  currentHMPLElement = e;
                  currentEl = e.el;
                  break;
                }
              }
              blockHelperEl = currentEl!;
            }
          }

          let dataObj: HMPLNodeObj | undefined = undefined;
          if (!isBlockHelperOnly) {
            if (isDataObj || indicators) {
              dataObj = currentHMPLElement!.objNode!;
              if (!dataObj!) {
                dataObj = {
                  id,
                  nodes: null,
                  parentNode: null,
                  comment: blockHelperEl as unknown as Comment
                };
                if (isMemo) {
                  dataObj.memo = {
                    response: null
                  };
                  if (indicators) {
                    dataObj.memo.isPending = false;
                  }
                }

                if (isInterval) {
                  if (currentInterval) {
                    dataObj.interval = {
                      value: currentInterval,
                      clearInterval: () => clearInterval(currentInterval!)
                    };
                  }
                }

                currentHMPLElement!.objNode = dataObj;
                data.dataObjects.push(dataObj);
                data.currentId++;
              }
            }
          }

          let currentOptions = getOptions(options, isArray);
          const isOptionsFunction = checkFunction(currentOptions);
          if (!isOptionsFunction && currentOptions)
            currentOptions = { ...currentOptions };

          if (autoBody && autoBody.formData && event && !isOptionsFunction) {
            const { type, target } = event as SubmitEvent;
            if (
              type === "submit" &&
              target &&
              target instanceof HTMLFormElement &&
              target.nodeName === "FORM"
            ) {
              (currentOptions as HMPLRequestInit).body = new FormData(
                target,
                (event as SubmitEvent).submitter
              );
            }
          }

          const statusValue =
            bindStatus !== undefined
              ? statusValues[bindStatus as string]
              : undefined;

          let currentClearInterval = currentInterval
            ? () => clearInterval(currentInterval!)
            : undefined;
          currentClearInterval = isBlockHelperOnly
            ? currentClearInterval
            : dataObj?.interval?.clearInterval;

          const requestInit: HMPLRequestInit | undefined = isOptionsFunction
            ? getRequestInitFromFn(
                currentOptions as HMPLRequestInitFunction,
                event,
                currentClearInterval
              )
            : (currentOptions as HMPLRequestInit);

          if (!checkObject(requestInit) && requestInit !== undefined)
            createError(
              `${REQUEST_INIT_ERROR}: Expected an object with initialization options`
            );

          makeRequest({
            el: blockHelperEl,
            mainEl: blockHelperMainEl,
            dataObj: dataObj!,
            method,
            source,
            isBlockHelperOnly,
            isRequests,
            isMemo: isMemo!,
            options: requestInit,
            templateObject,
            allowedContentTypes,
            disallowedTags,
            sanitize,
            statusValue,
            sanitizeConfig,
            reqObject,
            indicators,
            currentClearInterval
          });
        };

        let currentBlockHelperFunction = blockHelperFunction;
        if (interval) {
          validateInterval(interval);
          const time = Number(interval);
          currentBlockHelperFunction = ({
            blockHelperEl,
            options,
            templateObject,
            data,
            statusValues,
            blockHelperMainEl,
            isArray = false,
            reqObject,
            isRequests = false,
            currentHMPLElement,
            event
          }) => {
            let interval: ReturnType<typeof setInterval> | null = null;
            interval = setInterval(() => {
              blockHelperFunction({
                blockHelperEl,
                options,
                templateObject,
                data,
                statusValues,
                blockHelperMainEl,
                isArray,
                reqObject,
                isRequests,
                currentHMPLElement,
                event,
                currentInterval: interval
              });
            }, time);
          };
        }

        let configuredBlockHelperFunction = currentBlockHelperFunction;
        if (after) {
          const setEvents = ({
            event,
            selector,
            request
          }: {
            event: string;
            selector: string;
            request: BlockHelperFunctionParams;
          }) => {
            const { blockHelperMainEl } = request;
            const els = blockHelperMainEl!.querySelectorAll(selector);
            if (els.length === 0) {
              createError(`${RENDER_ERROR}: Selectors nodes not found`);
            }

            const afterFn = isAll
              ? (evt: Event) => {
                  currentBlockHelperFunction({ ...request, event: evt });
                }
              : (evt: Event) => {
                  currentBlockHelperFunction({ ...request, event: evt });
                  for (let j = 0; j < els.length; j++) {
                    const currentAfterEl = els[j];
                    currentAfterEl.removeEventListener(event, afterFn);
                  }
                };

            for (let i = 0; i < els.length; i++) {
              const afterEl = els[i];
              afterEl.addEventListener(event, afterFn);
            }
          };

          if (after.indexOf(":") > 0) {
            const afterArr = after.split(":");
            const event = afterArr[0];
            const selector = afterArr.slice(1).join(":");
            configuredBlockHelperFunction = ({
              blockHelperEl,
              options,
              templateObject,
              data,
              statusValues,
              blockHelperMainEl,
              isArray = false,
              reqObject,
              isRequests = false,
              currentHMPLElement
            }) => {
              setEvents({
                event,
                selector,
                request: {
                  blockHelperEl,
                  options,
                  templateObject,
                  data,
                  statusValues,
                  isArray,
                  isRequests,
                  blockHelperMainEl,
                  reqObject,
                  currentHMPLElement
                }
              });
            };
          } else {
            createError(
              `${REQUEST_ERROR}: The "${AFTER}" property doesn't work without EventTargets`
            );
          }
        } else {
          if (!isModeUndefined) {
            createError(
              `${REQUEST_ERROR}: The "${REPEAT}" property doesn't work without "${AFTER}" property`
            );
          }
        }

        return configuredBlockHelperFunction;
      }
    } else {
      createError(
        `${REQUEST_ERROR}: The "${SOURCE}" property are not found or empty`
      );
    }
  };

  const renderSocket = (
    socket: HMPLSocketsObject,
    mainEl?: Element
  ): BlockHelperFunction => {
    const source = socket[SOURCE];
    if (!source || typeof source !== "string") {
      createError(`${SOCKET_ERROR}: The "src" property is required for socket`);
    }

    const after = socket[AFTER];
    let bindStatus = socket[BIND];
    if (after && isBlockHelperOnly)
      createError(`${RENDER_ERROR}: EventTarget is undefined`);
    if (bindStatus && isBlockHelperOnly)
      createError(`${RENDER_ERROR}: Binding target is undefined`);

    const sanitize =
      socket.sanitize ??
      getBlockHelperOption<boolean>(compileOptions.sanitize, "socket") ??
      DEFAULT_SANITIZE;
    const disallowedTags =
      socket.disallowedTags ??
      getBlockHelperOption<HMPLDisallowedTag[]>(
        compileOptions.disallowedTags,
        "socket"
      ) ??
      DEFAULT_DISALLOWED_TAGS;
    const sanitizeConfig = getBlockHelperOption<Config>(
      compileOptions.sanitizeConfig,
      "socket"
    );
    const isReqAllowedContentTypesUndefined = !socket.hasOwnProperty(
      ALLOWED_CONTENT_TYPES
    );
    let allowedContentTypes = isAllowedContentTypesUndefined
      ? DEFAULT_ALLOWED_CONTENT_TYPES
      : (getBlockHelperOption<HMPLContentTypes>(
          compileOptions[ALLOWED_CONTENT_TYPES],
          "socket"
        ) ?? DEFAULT_ALLOWED_CONTENT_TYPES);
    if (!isReqAllowedContentTypesUndefined) {
      const currentAllowedContentTypes = socket[ALLOWED_CONTENT_TYPES]!;
      validateAllowedContentTypes(currentAllowedContentTypes);
      allowedContentTypes = currentAllowedContentTypes;
    }
    const initId = socket[ID];

    let indicators: any = socket.indicators;
    if (indicators) {
      const parseIndicator = (val: HMPLIndicator) => {
        const { trigger, content } = val;
        if (!trigger)
          createError(
            `${REQUEST_ERROR}: Failed to activate or detect the indicator`
          );
        if (!content)
          createError(
            `${REQUEST_ERROR}: Failed to activate or detect the indicator`
          );
        if (!SOCKET_INDICATOR_TRIGGERS.includes(trigger)) {
          createError(
            `${REQUEST_ERROR}: Failed to activate or detect the indicator`
          );
        }
        const elWrapper = getTemplateWrapper(content) as HTMLTemplateElement;
        return {
          ...val,
          content: elWrapper
        };
      };
      const newOn: any = {};
      const uniqueTriggers: HMPLIndicatorTrigger[] = [];
      for (let i = 0; i < indicators.length; i++) {
        const currentIndicator = parseIndicator(indicators[i]);
        const { trigger } = currentIndicator;
        if (uniqueTriggers.indexOf(trigger) === -1) {
          uniqueTriggers.push(trigger);
        } else {
          createError(`${REQUEST_ERROR}: Indicator trigger must be unique`);
        }
        newOn[`${trigger}`] = currentIndicator.content;
      }

      indicators = newOn;
    }

    const getOptions = (
      options:
        | HMPLRequestInitFunction
        | HMPLRequestInit
        | HMPLIdentificationRequestInit[],
      isArray: boolean = false
    ): HMPLRequestInit | HMPLRequestInitFunction => {
      if (isArray) {
        if (initId) {
          let result: HMPLRequestInit | HMPLRequestInitFunction | undefined;
          for (
            let i = 0;
            i < (options as HMPLIdentificationRequestInit[]).length;
            i++
          ) {
            const currentOptions = options[i] as HMPLIdentificationRequestInit;
            if (currentOptions.id === initId) {
              result = currentOptions.value;
              break;
            }
          }
          if (!result) {
            createError(`${REQUEST_ERROR}: ID referenced by request not found`);
          }

          return result as HMPLRequestInit;
        } else {
          return {};
        }
      } else {
        if (initId)
          createError(`${REQUEST_ERROR}: ID referenced by request not found`);
        return options as HMPLRequestInit;
      }
    };

    let currentBlockHelperFunction: BlockHelperFunction = (opt) => {
      let {
        blockHelperEl,
        blockHelperMainEl,
        options,
        isArray,
        statusValues,
        templateObject
      } = opt;
      if (isBlockHelperOnly) {
        if (!blockHelperEl) blockHelperEl = mainEl!;
      }

      let currentOptions = getOptions(options, isArray);
      const isOptionsFunction = checkFunction(currentOptions);

      if (!isOptionsFunction && currentOptions)
        currentOptions = { ...currentOptions };

      const statusValue =
        bindStatus !== undefined
          ? statusValues[bindStatus as string]
          : undefined;
      connectWebSocket({
        el: blockHelperEl,
        mainEl: blockHelperMainEl,
        source,
        isBlockHelperOnly,
        templateObject,
        allowedContentTypes,
        disallowedTags,
        sanitize,
        statusValue,
        sanitizeConfig,
        indicators
      });
      // const marker = (blockHelperEl ??
      //   data.els.find((element) => element.id === socket.nodeId)
      //     ?.el) as unknown as Comment;
      // if (!marker?.parentNode) {
      //   createError(`${RENDER_ERROR}: Socket block not found`);
      // }

      // let nodes: ChildNode[] = [];
      // let disposed = false;
      // const render = (html: string) => {
      //   if (disposed || !marker.parentNode) return;
      //   const wrapper = getResponseElements(
      //     html,
      //     [],
      //     sanitize,
      //     sanitizeConfig
      //   ) as HTMLTemplateElement;
      //   for (const tag of disallowedTags) {
      //     wrapper.content
      //       .querySelectorAll(tag)
      //       .forEach((element) => element.remove());
      //   }
      //   const nextNodes = Array.from(wrapper.content.childNodes);
      //   for (const node of nodes) node.parentNode?.removeChild(node);
      //   marker.parentNode.insertBefore(wrapper.content, marker);
      //   nodes = nextNodes;
      //   if (isRequests && reqObject) reqObject.response = nodes;
      // };
      // const renderIndicator = (state: string) => {
      //   if (Object.prototype.hasOwnProperty.call(indicators, state)) {
      //     render(indicators[state]);
      //   }
      // };

      // const connection = new WebSocket(source);
      // (templateObject.sockets ??= []).push(connection);
      // const previousDispose = templateObject.dispose;
      // templateObject.dispose = () => {
      //   if (disposed) return;
      //   disposed = true;
      //   connection.close();
      //   previousDispose?.();
      // };
      // renderIndicator("connecting");
      // connection.onopen = () => renderIndicator("open");
      // connection.onmessage = (event) => {
      //   if (typeof event.data === "string") render(event.data);
      // };
      // connection.onerror = () => renderIndicator("error");
      // connection.onclose = () => renderIndicator("closed");
    };

    return currentBlockHelperFunction;
  };
  let blockHelpersFn: BlockHelperFunction | undefined;
  if (isBlockHelperOnly) {
    const isSocket = socketBlockHelderIndexes.length > 0;
    (isSocket ? sockets : requests)[0].el = currentEl as Comment;
    blockHelpersFn = isSocket
      ? renderSocket(sockets[0])
      : renderRequest(requests[0]);
  } else {
    let id = -2;
    const getRequests = (currentElement: ChildNode) => {
      id++;
      if (currentElement.nodeType == 8) {
        let value = currentElement.nodeValue;
        if (value && value.startsWith(COMMENT)) {
          value = value.slice(4);
          const currentIndex = Number(value);
          const currentRequest = requests[currentIndex];
          if (Number.isNaN(currentIndex) || currentRequest === undefined) {
            createError(
              `${PARSE_ERROR}: Block helper with id "${currentIndex}" not found`
            );
          }
          currentRequest.el = currentElement as Comment;
          currentRequest.nodeId = id;
        }
      }
      if (currentElement.hasChildNodes()) {
        const chNodes = currentElement.childNodes;
        for (let i = 0; i < chNodes.length; i++) {
          getRequests(chNodes[i]);
        }
      }
    };

    getRequests(currentEl);

    if (requests.length > 1) {
      const algorithm: BlockHelperFunction[] = [];
      for (let i = 0; i < requests.length; i++) {
        const currentRequest = requests[i];
        algorithm.push(renderRequest(currentRequest, currentEl as Element)!);
      }

      blockHelpersFn = ({
        blockHelperEl,
        options,
        templateObject,
        data,
        statusValues,
        blockHelperMainEl,
        isArray = false
      }: BlockHelperFunctionParams) => {
        if (!blockHelperEl) {
          blockHelperEl = blockHelperMainEl;
        }

        const requests: HMPLRequest[] = [];
        const els = data.els;
        for (let i = 0; i < els.length; i++) {
          const hmplElement = els[i];
          const currentBlockHelperEl = hmplElement.el;
          const currentBlockHelperFn = algorithm[i];
          const currentReq: HMPLRequest = {
            response: undefined
          };
          currentBlockHelperFn!({
            blockHelperEl: currentBlockHelperEl,
            options,
            templateObject,
            data,
            statusValues,
            blockHelperMainEl: blockHelperEl,
            isArray,
            reqObject: currentReq,
            isRequests: true,
            currentHMPLElement: hmplElement
          });
          requests.push(currentReq);
        }

        templateObject.requests = requests;
      };
    } else {
      const currentRequest = requests[0];
      blockHelpersFn = renderRequest(currentRequest, currentEl as Element);
    }
  }

  return fn(blockHelpersFn!);
};

/**
 * Validates the options provided for a request.
 * @param currentOptions - The options to validate.
 */
const validateOptions = (
  currentOptions: HMPLRequestInit | HMPLRequestInitFunction
) => {
  const isObject = checkObject(currentOptions);
  if (
    isObject &&
    (currentOptions as HMPLRequestInit).hasOwnProperty(`${REQUEST_INIT_GET}`)
  ) {
    if (!checkFunction((currentOptions as HMPLRequestInit)[REQUEST_INIT_GET])) {
      createError(
        `${REQUEST_INIT_ERROR}: The "${REQUEST_INIT_GET}" property has a function value`
      );
    }
  }
};

/**
 * Validates the allowed content types for a request or response.
 * Ensures the value is either "*" (indicating all types are allowed) or an array of strings.
 * @param allowedContentTypes - The content types to validate, expected to be "*" or an array of strings.
 * @param isCompile - A flag indicating whether the validation is for compile-time options (default: `false`).
 * @throws An error if the input is not a "*" or a string array.
 */
const validateAllowedContentTypes = (
  allowedContentTypes: any,
  isCompile = false
) => {
  const currentError = isCompile ? COMPILE_OPTIONS_ERROR : REQUEST_ERROR;
  if (
    allowedContentTypes !== "*" &&
    !checkIsStringArray(allowedContentTypes, currentError)
  ) {
    createError(
      `${currentError}: Expected "*" or string array, but got neither`
    );
  }
};

/**
 * Validates the `autoBody` option for a request or compile-time configuration.
 * Ensures the value is either a boolean or an object with specific properties.
 * @param autoBody - The `autoBody` option to validate, expected to be a boolean or an object.
 * @param isCompile - A flag indicating whether the validation is for compile-time options (default: `false`).
 * @throws An error if the input is not a boolean, not a HMPLAutoBodyOptions type object, or contains unexpected properties.
 */
const validateAutoBody = (
  autoBody: boolean | HMPLAutoBodyOptions,
  isCompile = false
) => {
  const isObject = checkObject(autoBody);
  const currentError = isCompile ? COMPILE_OPTIONS_ERROR : REQUEST_ERROR;
  if (typeof autoBody !== "boolean" && !isObject)
    createError(
      `${currentError}: Expected a boolean or object, but got neither`
    );
  if (isObject) {
    for (const key in autoBody as HMPLAutoBodyOptions) {
      switch (key) {
        case FORM_DATA:
          if (typeof autoBody[FORM_DATA] !== "boolean")
            createError(
              `${currentError}: The "${FORM_DATA}" property should be a boolean`
            );
          break;
        default:
          createError(`${currentError}: Unexpected property "${key}"`);
          break;
      }
    }
  }
};

/**
 * Validates the `disallowedTags` option for a request or compile-time configuration.
 * Ensures the value is an array and contains only allowed disallowed tag values.
 * @param disallowedTags - The `disallowedTags` option to validate, expected to be an array.
 * @param isCompile - A flag indicating whether the validation is for compile-time options (default: `false`).
 * @throws An error if the input is not an array or contains unexpected disallowed tag values.
 */
const validateDisallowedTags = (disallowedTags: any, isCompile = false) => {
  const currentError = isCompile ? COMPILE_OPTIONS_ERROR : REQUEST_ERROR;
  const isArray = Array.isArray(disallowedTags);
  if (!isArray)
    createError(
      `${currentError}: The value of the property "${DISALLOWED_TAGS}" must be an array`
    );
  for (let i = 0; i < (disallowedTags as HMPLDisallowedTag[]).length; i++) {
    const disallowedTag = disallowedTags[i];
    if (!DISALLOWED_TAGS_VALUES.includes(disallowedTag)) {
      createError(
        `${currentError}: The value "${disallowedTag}" is not processed`
      );
    }
  }
};

/**
 * Validates the `sanitize` option for a request or compile-time configuration.
 * Ensures the value is a boolean.
 * @param sanitize - The `sanitize` option to validate, expected to be a boolean.
 * @param isCompile - A flag indicating whether the validation is for compile-time options (default: `false`).
 * @throws An error if the input is not a boolean.
 */
const validateSanitize = (sanitize: any, isCompile = false) => {
  const currentError = isCompile ? COMPILE_OPTIONS_ERROR : REQUEST_ERROR;
  if (typeof sanitize !== "boolean") {
    createError(
      `${currentError}: The value of the property "${SANITIZE}" must be a boolean`
    );
  }
};

/**
 * Validates the HMPLIdentificationRequestInit object.
 * @param currentOptions - The identification options to validate.
 */
const validateIdOptions = (currentOptions: HMPLIdentificationRequestInit) => {
  if (
    !currentOptions.hasOwnProperty("id") ||
    !currentOptions.hasOwnProperty("value")
  ) {
    createError(`${REQUEST_INIT_ERROR}: Missing "id" or "value" property`);
  }
};

/**
 * Validates an array of HMPLIdentificationRequestInit objects.
 * @param currentOptions - The array of identification options to validate.
 */
const validateIdentificationOptionsArray = (
  currentOptions: HMPLIdentificationRequestInit[]
) => {
  const ids: Array<string | number> = [];
  for (let i = 0; i < currentOptions.length; i++) {
    const idOptions = currentOptions[i];
    if (!checkObject(idOptions))
      createError(
        `${REQUEST_INIT_ERROR}: IdentificationRequestInit is of type object`
      );
    validateIdOptions(idOptions);
    const { id } = idOptions;
    const isIdString = typeof idOptions.id === "string";
    if (!isIdString && typeof idOptions.id !== "number")
      createError(`${REQUEST_INIT_ERROR}: ID must be a string or a number`);
    if (ids.indexOf(id) > -1) {
      createError(
        `${REQUEST_INIT_ERROR}: ID with value ${isIdString ? `"${id}"` : id} already exists`
      );
    } else {
      ids.push(id);
    }
  }
};

/**
 * Validates the interval time value against a number
 * @param time - The HMPLRequestInfo object.
 */
const validateInterval = (time: any) => {
  if (typeof time !== "number") {
    createError(`${REQUEST_ERROR}: The "${INTERVAL}" value must be number`);
  }
};

/**
 * Validates the target of the status binding
 * @param value - The value to validate (expected to be a string or an object).
 */
const validateBindStatus = (value: any, isObject?: boolean) => {
  const validateBindTarget = (val: string) => {
    if (val.includes(" ")) {
      createError(
        `${REQUEST_ERROR}: The binding target "${val}" must not contain spaces`
      );
    }
  };
  if (isObject === undefined) isObject = checkObject(value);
  if (typeof value !== "string" && !isObject)
    createError(
      `${REQUEST_ERROR}: The "${BIND}" value must be a string or an object`
    );
  if (isObject) {
    if (!value.hasOwnProperty(BIND_TARGET))
      createError(`${REQUEST_ERROR}: The "${BIND_TARGET}" property is missing`);
    for (const key in value as HMPLBindOptions) {
      switch (key) {
        case BIND_TARGET:
        case BIND_PREFIX:
          const isBindTarget = BIND_TARGET === key;
          const currentKey = isBindTarget ? BIND_TARGET : BIND_PREFIX;
          if (typeof value[key] !== "string")
            createError(
              `${REQUEST_ERROR}: The "${currentKey}" property should be a string`
            );
          if (isBindTarget) validateBindTarget(value[key]);
          break;
        default:
          createError(`${REQUEST_ERROR}: Unexpected property "${key}"`);
          break;
      }
    }
  } else {
    validateBindTarget(value);
  }
};

/**
 * Converts a HMPLRequestInfo object to a JSON string.
 * @param info - The HMPLRequestInfo object.
 * @returns Request block.
 */
export const stringify = (info: HMPLRequestInfo) => {
  const formatValue = (value: any): string => {
    if (typeof value === "string") {
      return `"${value}"`;
    }
    if (typeof value === "number" || typeof value === "boolean") {
      return `${value}`;
    }
    if (Array.isArray(value)) {
      return `[${value.map((item) => formatValue(item)).join(",")}]`;
    }
    if (typeof value === "object" && value !== null) {
      return `{${Object.entries(value)
        .map(([k, v]) => `${k}:${formatValue(v)}`)
        .join(",")}}`;
    }
    return "";
  };

  let body = Object.entries(info)
    .map(([key, value]) => `${key}=${formatValue(value)}`)
    .join(" ");

  if (body.endsWith("}")) {
    body += " ";
  }

  return `{{#request ${body}}}{{/request}}`;
};

/**
 * Compiles a template string into a HMPLTemplateFunction.
 * @param template - The template string.
 * @param options - The compilation options.
 * @returns A function that creates template instances.
 */
export const compile: HMPLCompile = (
  template: string,
  options: HMPLCompileOptions = {}
) => {
  if (typeof template !== "string")
    createError(
      `${COMPILE_ERROR}: Template was not found or the type of the passed value is not string`
    );
  if (!template)
    createError(`${COMPILE_ERROR}: Template must not be a falsy value`);
  if (!checkObject(options))
    createError(`${COMPILE_OPTIONS_ERROR}: Options must be an object`);

  const isMemoUndefined = !options.hasOwnProperty(MEMO);
  if (!isMemoUndefined && typeof options[MEMO] !== "boolean")
    createError(
      `${COMPILE_OPTIONS_ERROR}: The value of the property ${MEMO} must be a boolean`
    );

  const isAutoBodyUndefined = !options.hasOwnProperty(AUTO_BODY);
  if (!isAutoBodyUndefined)
    validateCompileBlockHelperOption(options[AUTO_BODY], validateAutoBody);

  const isAllowedContentTypesUndefined = !options.hasOwnProperty(
    ALLOWED_CONTENT_TYPES
  );
  if (!isAllowedContentTypesUndefined)
    validateCompileBlockHelperOption(
      options[ALLOWED_CONTENT_TYPES],
      validateAllowedContentTypes
    );

  const isDisallowedTagsUndefined = !options.hasOwnProperty(DISALLOWED_TAGS);
  if (!isDisallowedTagsUndefined)
    validateCompileBlockHelperOption(
      options[DISALLOWED_TAGS],
      validateDisallowedTags
    );

  const isSanitizeUndefined = !options.hasOwnProperty(SANITIZE);
  if (!isSanitizeUndefined)
    validateCompileBlockHelperOption(options[SANITIZE], validateSanitize);

  if (isBlockHelperOptions(options[SANITIZE_CONFIG])) {
    validateCompileBlockHelperOption(options[SANITIZE_CONFIG], (value) => {
      if (!checkObject(value)) {
        createError(
          `${COMPILE_OPTIONS_ERROR}: sanitizeConfig must be an object`
        );
      }
    });
  }

  const requests: HMPLRequestsObject[] = [];
  const sockets: HMPLSocketsObject[] = [];
  const requestsIndexes: number[] = [];
  const socketIndexes: number[] = [];

  const parseTemplate = (str: string) => {
    const parts: string[] = [];
    let pos = 0;

    const openTags = [
      { open: "{{#request", close: "{{/request}}" },
      { open: "{{#r", close: "{{/r}}" },
      { open: "{{#socket", close: "{{/socket}}" }
    ];

    while (pos < str.length) {
      const openIndexes = openTags
        .map((tag) => ({ ...tag, index: str.indexOf(tag.open, pos) }))
        .filter((item) => item.index !== -1);

      if (openIndexes.length === 0) {
        parts.push(str.slice(pos));
        break;
      }

      const nextOpen = openIndexes.sort((a, b) => a.index - b.index)[0];

      parts.push(str.slice(pos, nextOpen.index));

      const attrStart = nextOpen.index + nextOpen.open.length;
      const attrEnd = str.indexOf("}}", attrStart);
      if (attrEnd === -1) {
        createError(
          `${PARSE_ERROR}: Unclosed block (no ending '}}') for ${nextOpen.open}`
        );
      }

      const rawAttrs = str.slice(attrStart, attrEnd).trim();

      const blockEnd = str.indexOf(nextOpen.close, attrEnd);
      if (blockEnd === -1) {
        createError(
          `${PARSE_ERROR}: No closing '${nextOpen.close}' found for ${nextOpen.open}}}`
        );
      }

      const innerContent = str.slice(attrEnd + 2, blockEnd);
      if (innerContent.includes(nextOpen.open)) {
        createError(
          `${PARSE_ERROR}: Nested ${nextOpen.open}}} blocks are not supported`
        );
      }

      const transformedAttrs = safeReplaceEquals(rawAttrs);
      if (
        nextOpen.open.startsWith(openTags[0].open) ||
        nextOpen.open.startsWith(openTags[1].open) ||
        nextOpen.open.startsWith(openTags[2].open)
      ) {
        const indicators: string[] = [];
        const indicatorRegex =
          /{{#indicator\s+([^}]*)}}([\s\S]*?){{\/indicator}}/g;
        let match: RegExpExecArray | null;

        while ((match = indicatorRegex.exec(innerContent)) !== null) {
          const attrs = match[1].trim();
          let contentRaw = match[2].trim();
          const indicatorString = "{{#indicator";

          if (contentRaw.includes(indicatorString)) {
            createError(
              `${PARSE_ERROR}: Nested ${indicatorString}}} blocks are not supported`
            );
          }

          const parsedAttrs = safeReplaceEquals(attrs);
          contentRaw = contentRaw
            .replace(/\n/g, " ")
            .replace(/\s+/g, " ")
            .trim();

          const content = contentRaw
            .replace(/\\/g, "\\\\")
            .replace(/`/g, "\\`")
            .replace(/\$/g, "\\$");

          indicators.push(`{${parsedAttrs}, content:'${content}'}`);
        }

        const indicatorsPart =
          indicators.length > 0 ? `,indicators:[${indicators.join(",")}]` : "";

        parts.push(`{${transformedAttrs}${indicatorsPart}}`);
      }

      if (nextOpen.open === openTags[2].open) {
        socketIndexes.push(parts.length - 1);
      } else {
        requestsIndexes.push(parts.length - 1);
      }
      pos = blockEnd + nextOpen.close.length;
    }

    return parts;
  };

  const safeReplaceEquals = (input: string): string => {
    let result = "";

    const regex =
      /\s*([a-zA-Z0-9_-]+)\s*=\s*(("[^"]*"|'[^']*'|`[^`]*`|\[[^\]]*\]|\{[^}]*\}|true|false|\d+)(?=\s|,|$))\s*/g;

    let match: RegExpExecArray | null;
    while ((match = regex.exec(input)) !== null) {
      const key = match[1].trim();
      const value = match[2].trim();

      result += `${key}:${value},`;
    }

    return result.replace(/,$/, "").trim();
  };

  const templateArr = parseTemplate(template);
  if (requestsIndexes.length === 0 && socketIndexes.length === 0)
    createError(`${PARSE_ERROR}: Block helper not found`);

  const setBlockHelper = (text: string, isRequestBlockHelper: boolean) => {
    const parsedData = JSON5.parse(text);
    for (const key in parsedData) {
      const value = parsedData[key];
      if (
        !(isRequestBlockHelper ? REQUEST_OPTIONS : SOCKET_OPTIONS).includes(key)
      )
        createError(
          `${isRequestBlockHelper ? REQUEST_ERROR : SOCKET_ERROR}: Property "${key}" is not processed`
        );
      if (isRequestBlockHelper) {
        switch (key) {
          case INDICATORS:
            if (!Array.isArray(value)) {
              createError(
                `${REQUEST_ERROR}: The value of the property "${key}" must be an array`
              );
            }
            break;
          case ID:
            if (typeof value !== "string" && typeof value !== "number") {
              createError(
                `${REQUEST_ERROR}: The value of the property "${key}" must be a string`
              );
            }
            break;
          case MEMO:
          case REPEAT:
            if (typeof value !== "boolean") {
              createError(
                `${REQUEST_ERROR}: The value of the property "${key}" must be a boolean value`
              );
            }
            break;
          case AUTO_BODY:
            validateAutoBody(value);
            break;
          case ALLOWED_CONTENT_TYPES:
            validateAllowedContentTypes(value);
            break;
          case DISALLOWED_TAGS:
            validateDisallowedTags(value);
            break;
          case SANITIZE:
            validateSanitize(value);
            break;
          case INTERVAL:
            validateInterval(value);
            break;
          case BIND:
            validateBindStatus(value);
            break;
          default:
            if (typeof value !== "string") {
              createError(
                `${REQUEST_ERROR}: The value of the property "${key}" must be a string`
              );
            }
            break;
        }
      } else {
        switch (key) {
          case SOURCE:
            if (typeof value !== "string") {
              createError(
                `${SOCKET_ERROR}: The value of the property "${key}" must be a string`
              );
            }
            break;
          case INDICATORS:
            if (!Array.isArray(value)) {
              createError(
                `${SOCKET_ERROR}: The value of the property "${key}" must be an array`
              );
            }
            break;
          case ALLOWED_CONTENT_TYPES:
            validateAllowedContentTypes(value);
            break;
          case DISALLOWED_TAGS:
            validateDisallowedTags(value);
            break;
          case SANITIZE:
            validateSanitize(value);
            break;
          case BIND:
            validateBindStatus(value);
            break;
        }
      }
    }

    const blockHelperObject = {
      ...parsedData
    };
    (isRequestBlockHelper ? requests : sockets).push(
      blockHelperObject as HMPLRequestsObject | HMPLSocketsObject
    );
  };

  let templateIndex = -1;
  const socketBlockHelderIndexes: number[] = [];

  const processIndexes = (isRequestBlockHelper = false) => {
    const indexes = isRequestBlockHelper ? requestsIndexes : socketIndexes;
    for (const reqId of indexes) {
      const reqVal = templateArr[reqId];
      setBlockHelper(reqVal, isRequestBlockHelper);

      templateIndex++;
      socketBlockHelderIndexes.push(templateIndex);
      templateArr[reqId] = `<!--hmpl${templateIndex}-->`;
    }
  };

  processIndexes(true);
  processIndexes();

  template = templateArr.join("");
  let isBlockHelperOnly = false;

  const getElement = (template: string): Element | Comment | null => {
    const elWrapper = getTemplateWrapper(
      template.trim()
    ) as HTMLTemplateElement;
    if (
      elWrapper.content.childNodes.length > 1 ||
      (elWrapper.content.children.length !== 1 &&
        elWrapper.content.childNodes[0].nodeType !== 8)
    ) {
      createError(
        `${RENDER_ERROR}: Template includes only one node of the Element type or one response object`
      );
    }

    const prepareNode = (node: ChildNode) => {
      switch (node.nodeType) {
        case Node.ELEMENT_NODE:
          if ((node as Element).tagName === "PRE") return;
          break;
        case Node.TEXT_NODE:
          if (!/\S/.test(node.textContent!)) {
            node.remove();
            return;
          }
          break;
      }

      for (let i = 0; i < node.childNodes.length; i++) {
        prepareNode(node.childNodes.item(i));
      }
    };

    prepareNode(elWrapper.content.childNodes[0]);
    let currentEl: Element | Comment | null =
      elWrapper.content.firstElementChild;
    if (!currentEl) {
      const comment = elWrapper.content.firstChild;
      const isComment = comment?.nodeType === 8;
      if (isComment) {
        isBlockHelperOnly = true;
        currentEl = comment as Comment;
      }
    }

    return currentEl;
  };

  const templateEl = getElement(template);
  const statusValuesGenerator: HMPLStatusValuesGenerator = {};
  const createStatusValue = (bindPrefix: string | null) => {
    const newStatusValue: HMPLStatusValue = {
      dependentAttrs: [],
      prefix: bindPrefix !== null ? bindPrefix : DEFAULT_BIND_PREFIX
    };

    return newStatusValue;
  };

  const renderFn: RenderFunction = (blockHelperFunction) => {
    const templateFunction: HMPLTemplateFunction = (
      options: HMPLTemplateFunctionOptions = {}
    ): HMPLInstance => {
      const statusValues: HMPLStatusValues = {};
      for (const key in statusValuesGenerator) {
        const bindPrefix = statusValuesGenerator[key];
        statusValues[key] = createStatusValue(bindPrefix);
      }

      const el = templateEl!.cloneNode(true) as Element;
      const templateObject: HMPLInstance = {
        response: isBlockHelperOnly ? undefined : el
      };
      const data: HMPLData = {
        dataObjects: [],
        els: [],
        currentId: 0
      };

      if (!isBlockHelperOnly) {
        let id = -2;
        const parseSyntax = (currentElement: ChildNode) => {
          id++;
          if (currentElement.nodeType === 1) {
            const element = currentElement as Element;
            for (const { value, name } of Array.from(element.attributes)) {
              const matches = [...value.matchAll(/{{(.*?)}}/g)].map(
                (m) => m[1]
              );
              if (matches) {
                const statusAttr: HMPLStatusAttr = {
                  setValue: () => {}
                };
                const constructorVal = value.split(/(\{\{\s*[^}]+\s*\}\})/);
                const dynamicValues: HMPLDynamicValues = {};
                for (let i = 0; i < constructorVal.length; i++) {
                  const part = constructorVal[i];
                  if (!part.trim()) continue;

                  const match = part.match(/\{\{\s*([^}]+)\s*\}\}/);
                  if (match) {
                    const key = match[1].trim();
                    if (!dynamicValues[key]) {
                      if (!statusValues.hasOwnProperty(key)) {
                        createError(
                          `${RENDER_ERROR}: Request with binding source "${key}" not found`
                        );
                      }
                      statusValues[key].dependentAttrs.push(statusAttr);
                      dynamicValues[key] = [];
                    }
                    dynamicValues[key].push(i);
                  }
                }

                const buildValue = () => {
                  const resultParts = [...constructorVal];
                  for (const key in dynamicValues) {
                    const indexes = dynamicValues[key];

                    const { value, prefix } = statusValues[key];
                    const replaceVal =
                      value !== undefined ? `${prefix}${key}-${value}` : "";

                    for (let i = 0; i < indexes.length; i++) {
                      resultParts[indexes[i]] = replaceVal;
                    }
                  }
                  return resultParts.join("");
                };

                const setValue = () => {
                  const newValue = buildValue();
                  element.setAttribute(name, newValue);
                };

                statusAttr.setValue = setValue;
              }
            }
          }

          if (currentElement.nodeType == 8) {
            const value = currentElement.nodeValue;
            if (value && value.startsWith(COMMENT)) {
              const elObj: HMPLElement = {
                el: currentElement as Element,
                id
              };
              data.els.push(elObj);
            }
          }

          if (currentElement.hasChildNodes()) {
            const chNodes = currentElement.childNodes;
            for (let i = 0; i < chNodes.length; i++) {
              parseSyntax(chNodes[i]);
            }
          }
        };
        parseSyntax(el);
      }

      for (const key in statusValues) {
        const { dependentAttrs } = statusValues[key];
        if (!dependentAttrs.length) {
          createError(`${RENDER_ERROR}: Binding target "${key}" not found`);
          break;
        }
      }

      if (checkObject(options) || checkFunction(options)) {
        validateOptions(options as HMPLRequestInit | HMPLRequestInitFunction);
        blockHelperFunction({
          blockHelperEl: undefined,
          options: options as HMPLRequestInit,
          templateObject,
          data,
          statusValues,
          blockHelperMainEl: el
        });
      } else if (Array.isArray(options)) {
        validateIdentificationOptionsArray(
          options as HMPLIdentificationRequestInit[]
        );
        blockHelperFunction({
          blockHelperEl: undefined,
          options: options as HMPLIdentificationRequestInit[],
          templateObject,
          data,
          statusValues,
          blockHelperMainEl: el,
          isArray: true
        });
      } else {
        createError(
          `${REQUEST_INIT_ERROR}: The type of the value being passed does not match the supported types for RequestInit`
        );
      }

      return templateObject;
    };

    return templateFunction;
  };

  return renderTemplate({
    currentEl: templateEl as Element,
    fn: renderFn,
    requests,
    sockets,
    socketBlockHelderIndexes,
    statusValuesGenerator,
    compileOptions: options,
    isMemoUndefined,
    isAutoBodyUndefined,
    isAllowedContentTypesUndefined,
    isDisallowedTagsUndefined,
    isSanitizeUndefined,
    isBlockHelperOnly
  });
};
