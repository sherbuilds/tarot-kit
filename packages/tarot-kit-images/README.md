# @cometpisces/tarot-kit-images

The 78 Rider-Waite tarot card images as PNG files, with a map from card id to
file name and small lookup helpers.

It is the companion to
[`@cometpisces/tarot-kit`](https://www.npmjs.com/package/@cometpisces/tarot-kit),
which holds the card data and uses the same card ids. Neither package depends
on the other: install this one when you need the images.

## Installation

```bash
npm install @cometpisces/tarot-kit-images
# or
pnpm add @cometpisces/tarot-kit-images
# or
yarn add @cometpisces/tarot-kit-images
```

The package has no runtime dependencies. It is an ES module with TypeScript
declarations included; see [Module format](#module-format).

## What is included

- `images/`: 78 PNG files, one per card, all 300 × 527 pixels (about 160 to
  365 KB each, 21 MB in total). Card backs are not included.
- `imageMap`: card id → file name, for exactly those 78 files.
- `getImagePath`, `hasImage` and `getAllImagePaths`.

File names:

| Cards        | Files                                                                           |
| ------------ | ------------------------------------------------------------------------------- |
| Major Arcana | `00-TheFool.png` … `21-TheWorld.png`                                            |
| Minor Arcana | `Cups01.png` … `Cups14.png`, and the same for `Pentacles`, `Swords` and `Wands` |

In the Minor Arcana, `01` is the Ace, `02`–`10` the numbered cards, and
`11`–`14` the Page, Knight, Queen and King.

## Usage

```ts
import { getImagePath, hasImage } from "@cometpisces/tarot-kit-images";

getImagePath("the-fool"); // "00-TheFool.png"
getImagePath("knight-of-swords"); // "Swords12.png"
getImagePath("not-a-card"); // undefined
hasImage("the-star"); // true
```

With `@cometpisces/tarot-kit`:

```ts
import { drawRandomCard } from "@cometpisces/tarot-kit";
import { getImagePath } from "@cometpisces/tarot-kit-images";

const drawn = drawRandomCard();
const file = getImagePath(drawn.card.id); // defined for every card id
```

## API

| Export                 | Returns                  | Notes                                                                           |
| ---------------------- | ------------------------ | ------------------------------------------------------------------------------- |
| `getImagePath(cardId)` | `string \| undefined`    | The file name for a card id; `undefined` for any other string.                  |
| `hasImage(cardId)`     | `boolean`                | `true` only for a card id in `imageMap`.                                        |
| `getAllImagePaths()`   | `string[]`               | All 78 file names, in `imageMap` order (a new array).                           |
| `imageMap`             | `Record<string, string>` | Card id → file name. It is the package's own object: read it, do not change it. |

`cardId` is a `@cometpisces/tarot-kit` card id such as `"the-fool"` or
`"five-of-cups"`. Lookups are exact (case-sensitive) and never throw.

Only the package's own card ids are recognised (from 0.2.2). Names that every
JavaScript object inherits, such as `"toString"` or `"constructor"`, are not
card ids: `hasImage` returns `false` for them and `getImagePath` returns
`undefined`. In 0.2.1 and earlier they were treated as card ids.

```ts
hasImage("toString"); // false
getImagePath("constructor"); // undefined
```

## Serving the images

The package returns file names; making the files available to your
application is up to you. The images are in the package's `images` folder,
and are also exported as `@cometpisces/tarot-kit-images/images/<file>`.

Common approaches (examples, not requirements):

- **Copy them into your static files** as part of your build, and build URLs
  from the file name:

  ```bash
  cp -r node_modules/@cometpisces/tarot-kit-images/images public/tarot
  ```

  ```ts
  const src = `/tarot/${getImagePath(card.id)}`;
  ```

- **Resolve a file path in Node.js**, for example to copy or process images:

  ```js
  import { createRequire } from "node:module";
  const require = createRequire(import.meta.url);
  require.resolve("@cometpisces/tarot-kit-images/images/00-TheFool.png");
  ```

- **Import an image through your bundler**, if it supports importing image
  files (many do, with their own configuration). This is a feature of the
  bundler, not of this package:

  ```ts
  import foolImage from "@cometpisces/tarot-kit-images/images/00-TheFool.png";
  ```

When you display the images, give each one an `alt` text, for example the
card name from `@cometpisces/tarot-kit`. For a reversed card, rotate the
image (for example with CSS `transform: rotate(180deg)`).

## Module format

This package is ESM-only: it ships ES modules, with no separate CommonJS
build. Its `exports` map has `types`, `import` and `default` conditions,
exposes `@cometpisces/tarot-kit-images/package.json`, and exposes the image
files as `@cometpisces/tarot-kit-images/images/*`.

Loading it from CommonJS relies on Node.js's own support for `require()` of
ES modules, which Node.js 20 does not have:

| Environment                                        | Result                                                                            |
| -------------------------------------------------- | --------------------------------------------------------------------------------- |
| `import` on Node.js 20.11, 22.24, 24.13            | Works                                                                             |
| `require()` on Node.js 22.24 and 24.13             | Works, through Node's built-in `require()` of ES modules                          |
| `require()` on Node.js 20.11                       | Fails with `ERR_REQUIRE_ESM`: use `import` or `await import()`                    |
| `require.resolve()` on Node.js 20.11, 22.24, 24.13 | Works, for the package and for its image files                                    |
| TypeScript 6.0, `moduleResolution: "bundler"`      | Types resolve                                                                     |
| TypeScript 6.0, `"nodenext"`                       | Types resolve for ES modules and for `.cts` files that use `import x = require()` |
| TypeScript 6.0, `"node16"`                         | Types resolve for ES modules only                                                 |

These are the environments that were tested. Other runtimes, bundlers and
versions may work but are not claimed. Image files are not modules: resolve
them as paths, or let a bundler handle them.

## Versions and changes

Semantic versioning, independent of `@cometpisces/tarot-kit`. While the
package is 0.x, a minor release (0.**x**.0) may contain breaking changes,
listed with migration notes. See the
[changelog](https://github.com/sherbuilds/tarot-kit/blob/main/packages/tarot-kit-images/CHANGELOG.md).

## License

### Code & Mappings

The TypeScript code and image mappings are licensed under the **MIT License**.

### Rider-Waite Images

⚠️ **Important**: The Rider-Waite tarot card images are believed to be in the **public domain** in many jurisdictions due to their age (original publication 1909). However:

- Copyright status may vary by country
- Some jurisdictions may have different rules for commercial use
- Derivative works may have additional restrictions

**Before using commercially:**

1. Verify public domain status in your jurisdiction
2. Consult with a legal professional if needed
3. Consider using your own artwork for commercial projects

This package distributor makes no warranties regarding the copyright status of the images and assumes no liability for their use.
