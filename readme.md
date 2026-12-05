# hast-util-to-dom

[![Build][badge-build-image]][badge-build-url]
[![Coverage][badge-coverage-image]][badge-coverage-url]
[![Downloads][badge-downloads-image]][badge-downloads-url]
[![Size][badge-size-image]][badge-size-url]

**[hast][github-hast]** utility to transform to a [DOM][mozilla-dom] tree.

## Contents

* [What is this?](#what-is-this)
* [When should I use this?](#when-should-i-use-this)
* [Install](#install)
* [Use](#use)
* [API](#api)
  * [`AfterTransform`](#aftertransform)
  * [`Options`](#options)
  * [`toDom(tree[, options])`](#todomtree-options)
* [Syntax tree](#syntax-tree)
* [Compatibility](#compatibility)
* [Security](#security)
* [Related](#related)
* [Contribute](#contribute)
* [License](#license)

## What is this?

This package is a utility that creates a DOM tree
(defaulting to the actual DOM but also supporting things like
[`jsdom`][github-jsdom])
from a [hast][github-hast] (HTML) syntax tree.

## When should I use this?

You can use this project when you want to turn hast into a DOM in browsers,
either to use it directly on a page,
or to enable the use of DOM APIs
(such as `querySelector` to find things or `innerHTML` to serialize stuff).

The hast utility [`hast-util-from-dom`][github-hast-util-from-dom] does the
inverse of this utility.
It turns DOM trees into hast.

The rehype plugin [`rehype-dom-stringify`][github-rehype-dom-stringify] wraps
this utility to serialize as HTML with DOM APIs.

## Install

This package is [ESM only][github-gist-esm].
In Node.js (version 16+),
install with [npm][npmjs-install]:

```sh
npm install hast-util-to-dom
```

In browsers with [`esm.sh`][esmsh]:

```html
<script type="module">
  import {toDom} from 'https://esm.sh/hast-util-to-dom@4?bundle'
</script>
```

## Use

Say our page `example.html` looks as follows:

```html
<!doctype html>
<title>Example</title>
<body>
  <script type="module">
    import {h} from 'https://esm.sh/hastscript@9?bundle'
    import {toDom} from 'https://esm.sh/hast-util-to-dom@4?bundle'

    const tree = h('main', [
      h('h1', 'Hi'),
      h('p', [h('em', 'Hello'), ', world!'])
    ])

    document.body.append(toDom(tree))
  </script>
```

…now running `open example.html` shows the
`main`,
`h1`,
and
`p`
elements on the page.

## API

This package exports the identifier [`toDom`][api-to-dom].
There is no default export.
It exports the additional [TypeScript][] types
[`AfterTransform`][api-after-transform]
and
[`Options`][api-options].

### `AfterTransform`

Callback called when each node is transformed (TypeScript type).

###### Parameters

* `hastNode` ([`HastNode`][github-hast-nodes])
  — hast node that was handled
* `domNode` ([`Node`][mozilla-node])
  — corresponding DOM node

###### Returns

Nothing (`undefined`).

### `Options`

Configuration (TypeScript type).

###### Fields

* `afterTransform` ([`AfterTransform`][api-after-transform], optional)
  — callback called when each node is transformed
* `allowDangerousHtml` (`boolean`, default: `false`)
  — whether to parse `raw` nodes as HTML;
  normally they become text
* `document` ([`Document`][mozilla-document], default: `globalThis.document`)
  — document interface to use
* `fragment` (`boolean`, default: `false`)
  — whether to create a DOM fragment (`true`) or an `html` element (`false`)
  for a root without an `html` element;
  roots that are empty or have an `html` element always create a document
* `namespace` (`string`, default: `xmlns` of an `html` element, if any)
  — namespace to use to create elements;
  `svg` and `math` elements in HTML switch to SVG and MathML,
  and integration points in them (such as `foreignObject`) switch back

### `toDom(tree[, options])`

Turn a hast tree into a DOM tree.

###### Parameters

* `tree` ([`HastNode`][github-hast-nodes], required)
  — tree to transform
* `options` ([`Options`][api-options], optional)
  — configuration

###### Returns

Equivalent DOM node
([`Comment`][mozilla-comment],
[`Document`][mozilla-document],
[`DocumentFragment`][mozilla-document-fragment],
[`DocumentType`][mozilla-document-type],
[`Element`][mozilla-element],
or
[`Text`][mozilla-text]).

## Syntax tree

The syntax tree is [hast][github-hast].

## Compatibility

Projects maintained by the unified collective are compatible with maintained
versions of Node.js.

When we cut a new major release,
we drop support for unmaintained versions of Node.
This means we try to keep the current release line,
`hast-util-to-dom@4`,
compatible with Node.js 16.

## Security

Use of `hast-util-to-dom` can open you up to a
[cross-site scripting (XSS)][wikipedia-xss] attack if the hast tree is unsafe.
Use [`hast-util-sanitize`][github-hast-util-sanitize] to make the hast tree
safe.
`allowDangerousHtml: true` makes this worse,
as `raw` nodes are not sanitized:
use [`hast-util-raw`][github-hast-util-raw] to parse them into the tree
before sanitizing instead.

## Related

* [`syntax-tree/hast-util-from-dom`][github-hast-util-from-dom]
  — create a hast tree from a DOM tree
* [`syntax-tree/hast-util-sanitize`][github-hast-util-sanitize]
  — sanitize hast nodes
* [`syntax-tree/hast-util-to-html`][github-hast-util-to-html]
  — serialize as HTML
* [`rehypejs/rehype-dom`][github-rehype-dom]
  — use rehype in browsers through the DOM

## Contribute

See
[`contributing.md`][health-contributing]
in
[`syntax-tree/.github`][health]
for ways to get started.
See [`support.md`][health-support] for ways to get help.

This project has a [code of conduct][health-coc].
By interacting with this repository,
organization,
or community you agree to abide by its terms.

## License

[ISC][file-license] © [Keith McKnight][keith-mcknight]

<!-- Definitions -->

[api-after-transform]: #aftertransform

[api-options]: #options

[api-to-dom]: #todomtree-options

[badge-build-image]: https://github.com/syntax-tree/hast-util-to-dom/workflows/main/badge.svg

[badge-build-url]: https://github.com/syntax-tree/hast-util-to-dom/actions

[badge-coverage-image]: https://img.shields.io/codecov/c/github/syntax-tree/hast-util-to-dom.svg

[badge-coverage-url]: https://codecov.io/github/syntax-tree/hast-util-to-dom

[badge-downloads-image]: https://img.shields.io/npm/dm/hast-util-to-dom.svg

[badge-downloads-url]: https://www.npmjs.com/package/hast-util-to-dom

[badge-size-image]: https://img.shields.io/bundlejs/size/hast-util-to-dom

[badge-size-url]: https://bundlejs.com/?q=hast-util-to-dom

[esmsh]: https://esm.sh

[file-license]: license

[github-gist-esm]: https://gist.github.com/sindresorhus/a39789f98801d908bbc7ff3ecc99d99c

[github-hast]: https://github.com/syntax-tree/hast

[github-hast-nodes]: https://github.com/syntax-tree/hast#nodes

[github-hast-util-from-dom]: https://github.com/syntax-tree/hast-util-from-dom

[github-hast-util-raw]: https://github.com/syntax-tree/hast-util-raw

[github-hast-util-sanitize]: https://github.com/syntax-tree/hast-util-sanitize

[github-hast-util-to-html]: https://github.com/syntax-tree/hast-util-to-html

[github-jsdom]: https://github.com/jsdom/jsdom

[github-rehype-dom]: https://github.com/rehypejs/rehype-dom

[github-rehype-dom-stringify]: https://github.com/rehypejs/rehype-dom/tree/main/packages/rehype-dom-stringify

[health]: https://github.com/syntax-tree/.github

[health-coc]: https://github.com/syntax-tree/.github/blob/main/code-of-conduct.md

[health-contributing]: https://github.com/syntax-tree/.github/blob/main/contributing.md

[health-support]: https://github.com/syntax-tree/.github/blob/main/support.md

[keith-mcknight]: https://keith.mcknig.ht

[mozilla-comment]: https://developer.mozilla.org/docs/Web/API/Comment

[mozilla-document]: https://developer.mozilla.org/docs/Web/API/Document

[mozilla-document-fragment]: https://developer.mozilla.org/docs/Web/API/DocumentFragment

[mozilla-document-type]: https://developer.mozilla.org/docs/Web/API/DocumentType

[mozilla-dom]: https://developer.mozilla.org/docs/Web/API/Document_Object_Model

[mozilla-element]: https://developer.mozilla.org/docs/Web/API/Element

[mozilla-node]: https://developer.mozilla.org/docs/Web/API/Node

[mozilla-text]: https://developer.mozilla.org/docs/Web/API/Text

[npmjs-install]: https://docs.npmjs.com/cli/install

[typescript]: https://www.typescriptlang.org

[wikipedia-xss]: https://en.wikipedia.org/wiki/Cross-site_scripting
