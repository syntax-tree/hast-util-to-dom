/**
 * @import {
 *   Comment as HastComment,
 *   Doctype as HastDoctype,
 *   Element as HastElement,
 *   Nodes as HastNodes,
 *   Properties as HastProperties,
 *   RootContent as HastRootContent,
 *   Root as HastRoot,
 *   Text as HastText
 * } from 'hast'
 * @import {Raw} from 'mdast-util-to-hast'
 * @import {Schema} from 'property-information'
 */

/**
 * @callback AfterTransform
 *   Callback called when each node is transformed.
 * @param {HastNodes} hastNode
 *   hast node that was handled.
 * @param {Node} domNode
 *   Corresponding DOM node.
 * @returns {undefined | void}
 *   Nothing.
 *
 *   Note: `void` included until TS infers `undefined` fine.
 */

/**
 * @typedef {'annotation' | 'html' | 'text'} IntegrationKind
 */

/**
 * @typedef Options
 *   Configuration.
 * @property {AfterTransform | null | undefined} [afterTransform]
 *   Callback called when each node is transformed (optional).
 * @property {boolean | null | undefined} [allowDangerousHtml=false]
 *   Whether to parse `raw` nodes as HTML (default: `false`);
 *   normally they become text.
 * @property {Document | null | undefined} [document]
 *   Document interface to use (default: `globalThis.document`).
 * @property {boolean | null | undefined} [fragment=false]
 *   Whether to create a DOM fragment (`true`) or an `html` element (`false`)
 *   for a root without an `html` element (default: `false`);
 *   roots that are empty or have an `html` element always create a document.
 * @property {string | null | undefined} [namespace]
 *   Namespace to use to create elements
 *   (default: `xmlns` of an `html` element, if any);
 *   `svg` and `math` elements in HTML switch to SVG and MathML,
 *   and integration points in them (such as `foreignObject`) switch back.
 */

/**
 * @typedef State
 *   Info passed around about the current state.
 * @property {boolean} allowDangerousHtml
 *   Whether to parse `raw` nodes as HTML.
 * @property {Document} doc
 *   Document interface to use.
 * @property {boolean} fragment
 *   Whether a fragment (`true`) or whole document (`false`) is built.
 * @property {string | undefined} namespace
 *   Explicit namespace to use.
 * @property {string | undefined} impliedNamespace
 *   Namespace of the parent element, or the root.
 * @property {IntegrationKind | undefined} integration
 *   Kind of integration point the parent element is:
 *   HTML (`'html'`), MathML text (`'text'`), or `annotation-xml` without an
 *   HTML encoding (`'annotation'`).
 * @property {AfterTransform | undefined} afterTransform
 *   Callback called after each hast node is transformed.
 */

import {html, find, svg} from 'property-information'
import {webNamespaces} from 'web-namespaces'

const own = {}.hasOwnProperty

/**
 * SVG elements that are HTML integration points: their children are HTML.
 *
 * @type {ReadonlySet<string>}
 */
const htmlIntegrationPoints = new Set(['desc', 'foreignObject', 'title'])

/**
 * MathML text integration points: their children are HTML,
 * except `mglyph` and `malignmark`, which stay MathML.
 *
 * @type {ReadonlySet<string>}
 */
const mathmlTextIntegrationPoints = new Set(['mi', 'mn', 'mo', 'ms', 'mtext'])

/**
 * Turn a hast tree into a DOM tree.
 *
 * @param {HastNodes} tree
 *   Tree to transform.
 * @param {Options | null | undefined} [options]
 *   Configuration (optional).
 * @returns {Comment | Document | DocumentFragment | DocumentType | Element | Text}
 *   Equivalent DOM node.
 */
export function toDom(tree, options) {
  const config = options || {}
  return transform(tree, {
    allowDangerousHtml: config.allowDangerousHtml || false,
    doc: config.document || document,
    fragment: config.fragment || false,
    namespace: config.namespace || undefined,
    impliedNamespace: undefined,
    integration: undefined,
    afterTransform: config.afterTransform || undefined
  })
}

/**
 * Transform a hast node and call `afterTransform`.
 *
 * @param {HastNodes} node
 *   Node to transform.
 * @param {State} state
 *   Info passed around about the current state.
 * @returns {Comment | Document | DocumentFragment | DocumentType | Element | Text}
 *   Equivalent DOM node.
 */
function transform(node, state) {
  const transformed = one(node, state)
  if (state.afterTransform) state.afterTransform(node, transformed)
  return transformed
}

/**
 * Transform any hast node.
 *
 * @param {HastNodes} node
 *   Node to transform.
 * @param {State} state
 *   Info passed around about the current state.
 * @returns {Comment | Document | DocumentFragment | DocumentType | Element | Text}
 *   Equivalent DOM node.
 */
function one(node, state) {
  switch (node.type) {
    case 'root': {
      return root(node, state)
    }

    case 'text': {
      return text(node, state)
    }

    case 'doctype': {
      return doctype(node, state)
    }

    case 'comment': {
      return comment(node, state)
    }

    case 'raw': {
      return raw(node, state)
    }

    default: {
      // Important: unknown nodes are passed to `element`.
      return element(node, state)
    }
  }
}

/**
 * Create a document.
 *
 * @param {HastRoot} node
 *   Node to transform.
 * @param {State} state
 *   Info passed around about the current state.
 * @returns {Document | DocumentFragment | HTMLHtmlElement}
 *   Equivalent DOM node.
 */
function root(node, state) {
  const children = node.children || []
  let rootIsDocument = children.length === 0
  let index = -1
  /** @type {string | undefined} */
  let foundNamespace

  while (++index < children.length) {
    const child = children[index]

    if (child.type === 'element' && child.tagName === 'html') {
      // If we have a root HTML node, we don’t need to render as a fragment.
      rootIsDocument = true

      // Take namespace.
      foundNamespace =
        String((child.properties && child.properties.xmlns) || '') ||
        webNamespaces.html

      break
    }
  }

  const namespace = state.namespace || foundNamespace
  // The root node will be `Document`, `DocumentFragment`, or `HTMLElement`.
  /** @type {Document | DocumentFragment | HTMLHtmlElement} */
  let result

  if (rootIsDocument) {
    result = state.doc.implementation.createDocument(
      // Note: `null` is different from `undefined`.
      namespace || null,
      ''
    )
  } else if (state.fragment) {
    result = state.doc.createDocumentFragment()
  } else {
    result = state.doc.createElement('html')
  }

  appendAll(result, children, {
    ...state,
    namespace,
    impliedNamespace: namespace
  })

  return result
}

/**
 * Create a `doctype`.
 *
 * @param {HastDoctype} _
 *   Node to transform.
 * @param {State} state
 *   Info passed around about the current state.
 * @returns {DocumentType}
 *   DOM document type.
 */
function doctype(_, state) {
  return state.doc.implementation.createDocumentType('html', '', '')
}

/**
 * Create a `text`.
 *
 * @param {HastText} node
 *   Node to transform.
 * @param {State} state
 *   Info passed around about the current state.
 * @returns {Text}
 *   DOM text.
 */
function text(node, state) {
  return state.doc.createTextNode(node.value)
}

/**
 * Create a `comment`.
 *
 * @param {HastComment} node
 *   Node to transform.
 * @param {State} state
 *   Info passed around about the current state.
 * @returns {Comment}
 *   DOM comment.
 */
function comment(node, state) {
  return state.doc.createComment(node.value)
}

/**
 * Create a `raw`.
 *
 * @param {Raw} node
 *   Node to transform.
 * @param {State} state
 *   Info passed around about the current state.
 * @returns {DocumentFragment | Text}
 *   Text normally or fragment if `allowDangerousHtml` is on.
 */
function raw(node, state) {
  if (!state.allowDangerousHtml) return state.doc.createTextNode(node.value)
  const template = state.doc.createElement('template')
  template.innerHTML = node.value
  return template.content
}

/**
 * Create an `element`.
 *
 * @param {HastElement} node
 *   Node to transform.
 * @param {State} state
 *   Info passed around about the current state.
 * @returns {Element}
 *   DOM element.
 */
function element(node, state) {
  const {integration} = state
  let impliedNamespace = state.impliedNamespace || state.namespace
  // Important: unknown nodes are passed to `element`.
  const tagName =
    node.tagName || (impliedNamespace === webNamespaces.svg ? 'g' : 'div')
  const properties = node.properties || {}
  const children = node.children || []

  // Switch to HTML in integration points, like the HTML parser.
  // See: <https://html.spec.whatwg.org/#tree-construction-dispatcher>.
  if (
    integration === 'html' ||
    (integration === 'text' &&
      tagName !== 'mglyph' &&
      tagName !== 'malignmark') ||
    (integration === 'annotation' && tagName === 'svg')
  ) {
    impliedNamespace = webNamespaces.html
  }

  // Switch automatically from HTML to SVG on `<svg>`, MathML on `<math>`.
  if (
    impliedNamespace === undefined ||
    impliedNamespace === webNamespaces.html
  ) {
    if (tagName === 'svg') impliedNamespace = webNamespaces.svg
    else if (tagName === 'math') impliedNamespace = webNamespaces.mathml
  }

  const result = impliedNamespace
    ? state.doc.createElementNS(impliedNamespace, tagName)
    : state.doc.createElement(tagName)

  addProperties(
    result,
    properties,
    impliedNamespace === webNamespaces.svg ? svg : html
  )

  const currentImpliedNamespace = state.impliedNamespace
  state.impliedNamespace = impliedNamespace
  state.integration = integrationPoint(impliedNamespace, tagName, properties)
  appendAll(result, children, state)

  if (node.content && 'content' in result) {
    appendAll(
      /** @type {HTMLTemplateElement} */ (result).content,
      node.content.children,
      state
    )
  }

  state.impliedNamespace = currentImpliedNamespace
  state.integration = integration

  return result
}

/**
 * Get the kind of integration point an element is.
 *
 * @param {string | undefined} namespace
 *   Namespace of the element.
 * @param {string} tagName
 *   Tag name of the element.
 * @param {HastProperties} properties
 *   Properties of the element.
 * @returns {IntegrationKind | undefined}
 *   Kind of integration point, if any.
 */
function integrationPoint(namespace, tagName, properties) {
  if (namespace === webNamespaces.svg && htmlIntegrationPoints.has(tagName)) {
    return 'html'
  }

  if (namespace === webNamespaces.mathml) {
    if (mathmlTextIntegrationPoints.has(tagName)) return 'text'

    if (tagName === 'annotation-xml') {
      return /^(?:application\/xhtml\+xml|text\/html)$/i.test(
        String(properties.encoding)
      )
        ? 'html'
        : 'annotation'
    }
  }
}

/**
 * Add all properties.
 *
 * @param {Element} result
 *   Element.
 * @param {HastProperties} properties
 *   Properties from hast element.
 * @param {Schema} schema
 *   Schema from `property-information`.
 * @returns {undefined}
 *   Nothing.
 */
function addProperties(result, properties, schema) {
  /** @type {string} */
  let key

  for (key in properties) {
    if (own.call(properties, key)) {
      const info = find(schema, key)
      let value = properties[key]

      if (Array.isArray(value)) {
        value = value.join(info.commaSeparated ? ', ' : ' ')
      }

      if (info.mustUseProperty) {
        // @ts-expect-error: setting the property is fine, according to
        // `property-information`.
        result[info.property] = value
      }

      if (
        info.boolean ||
        (info.overloadedBoolean && typeof value === 'boolean')
      ) {
        if (value) {
          result.setAttribute(info.attribute, '')
        }
      } else if (info.booleanish) {
        result.setAttribute(info.attribute, String(value))
      } else if (value === true) {
        result.setAttribute(info.attribute, '')
      } else if (value || value === 0 || value === '') {
        result.setAttribute(info.attribute, String(value))
      }
    }
  }
}

/**
 * Add all children.
 *
 * @param {Document | DocumentFragment | Element} node
 *   DOM node to append to.
 * @param {Array<HastRootContent>} children
 *   hast children.
 * @param {State} state
 *   Info passed around about the current state.
 * @returns {undefined}
 *   Nothing.
 */
function appendAll(node, children, state) {
  let index = -1

  while (++index < children.length) {
    node.append(transform(children[index], state))
  }
}
