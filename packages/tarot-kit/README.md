# @cometpisces/tarot-kit

Rider-Waite tarot card data and stateless helpers for building tarot
applications: all 78 cards with English and Traditional Chinese texts, card
lookup and filtering, shuffling, drawing and random orientation.

The package holds data and pure helpers only. It keeps no deck state: it does
not track which cards have been drawn or remain. Card images are in the
companion package
[`@cometpisces/tarot-kit-images`](https://www.npmjs.com/package/@cometpisces/tarot-kit-images).

## Installation

```bash
npm install @cometpisces/tarot-kit
# or
pnpm add @cometpisces/tarot-kit
# or
yarn add @cometpisces/tarot-kit
```

The package has no runtime dependencies. It is an ES module with TypeScript
declarations included; see [Module format](#module-format) for the tested
Node.js and TypeScript environments.

## Quick start

```ts
import { drawCards, getCardById, getCardMeaning } from "@cometpisces/tarot-kit";

const fool = getCardById("the-fool");
console.log(fool?.name.en); // "The Fool"
console.log(fool?.name.zh); // "愚者"

// Three different cards, each upright or reversed at random
for (const drawn of drawCards(3)) {
  console.log(drawn.card.name.en, drawn.orientation, getCardMeaning(drawn));
}
```

## What a card contains

Every card has an `id`, its `name`, `arcana`, `suit` and `number`, a
`description`, a `coreKeyword`, and upright and reversed texts for its
`meaning`, five `readingAspects` and four `contextualMeanings`. Every text is
a `LocalizedText`: `{ en: string; zh: string }`.

```ts
interface TarotCard {
  id: string; // a slug, e.g. "the-fool", "wheel-of-fortune", "ace-of-cups"
  name: LocalizedText;
  arcana: "major" | "minor";
  suit: "wands" | "cups" | "swords" | "pentacles" | null; // null for Major Arcana
  number: number; // 0–21 for Major Arcana; 1–14 (Ace … King) for Minor Arcana
  description: LocalizedText;
  coreKeyword: LocalizedText;
  meaning: { upright: LocalizedText; reversed: LocalizedText };
  readingAspects: Record<
    "currentSituation" | "innerState" | "rootCause" | "development" | "advice",
    { upright: LocalizedText; reversed: LocalizedText }
  >;
  contextualMeanings: Record<
    "love" | "work" | "interpersonal" | "others",
    { upright: LocalizedText; reversed: LocalizedText }
  >;
  image?: { url: string }; // optional and not set by this package
}

interface DrawnCard {
  card: TarotCard;
  orientation: "upright" | "reversed";
}
```

Card ids are lowercase slugs of the English name: `the-fool`,
`the-high-priestess`, `strength`, `wheel-of-fortune`, `ace-of-wands`,
`two-of-cups`, `page-of-swords`, `king-of-pentacles` and so on. The deck has
22 Major Arcana and 14 cards in each of the four suits.

Reading-aspect and contextual-meaning texts are short phrases separated by
`/`, so they can be split into tags. The optional `image` field is not set
on any card; use `@cometpisces/tarot-kit-images` for images.

## API

All functions are named exports of `@cometpisces/tarot-kit`.

### Cards

| Export                               | Returns                  | Notes                                                                                                                    |
| ------------------------------------ | ------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| `cards`                              | `TarotCard[]`            | The 78 cards: Major Arcana first, then Cups, Pentacles, Swords and Wands.                                                |
| `getAllCards()`                      | `TarotCard[]`            | The same array as `cards` (not a copy).                                                                                  |
| `getCardById(id: string)`            | `TarotCard \| undefined` | `undefined` for an unknown id.                                                                                           |
| `getCardsByArcana(cardList, arcana)` | `TarotCard[]`            | A new array with the `"major"` or `"minor"` cards of `cardList`.                                                         |
| `getCardsByScope(cardList, scope)`   | `TarotCard[]`            | `scope` is `"full"`, `"major"` or `"minor"`. For `"full"` it returns `cardList` itself; otherwise a new, filtered array. |
| `validateUniqueCardIds()`            | `void`                   | Throws an `Error` if two cards share an id (a self-check of the package data).                                           |

The arrays and card objects returned are the package's own. Treat them as
read-only: changing them changes them for all code using the package in the
same program. Copy before changing (for example `[...getAllCards()]`).

### Decks and shuffling

| Export                                      | Returns       | Notes                                                                                                                                                       |
| ------------------------------------------- | ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `getDeckByScope(cardList, scope, shuffle?)` | `TarotCard[]` | A new array with the cards of `cardList` in `scope`, shuffled when `shuffle` is `true` (default `false`). Pass `undefined` as `cardList` for the full deck. |
| `shuffleCards(cardList)`                    | `TarotCard[]` | A shuffled copy (Fisher–Yates). `cardList` is not changed.                                                                                                  |

### Drawing

| Export                           | Returns           | Notes                                                                                            |
| -------------------------------- | ----------------- | ------------------------------------------------------------------------------------------------ |
| `drawRandomCard()`               | `DrawnCard`       | One card from the full deck, with a random orientation.                                          |
| `drawRandomCardFrom(cardList)`   | `DrawnCard`       | One card from `cardList`. Throws an `Error` if `cardList` is empty.                              |
| `drawCards(count)`               | `DrawnCard[]`     | `count` different cards from the full deck. See [Draw counts](#draw-counts).                     |
| `drawCardsFrom(cardList, count)` | `DrawnCard[]`     | `count` cards from `cardList` without replacement, in shuffled order. `cardList` is not changed. |
| `getRandomOrientation()`         | `CardOrientation` | `"upright"` or `"reversed"`, each with probability ½.                                            |

Randomness comes from `Math.random()`: suitable for readings and games, not
for anything that must be unpredictable to an attacker.

### Draw counts

`drawCards(count)` and `drawCardsFrom(cardList, count)` validate `count`
(from 0.3.1):

| `count`                                      | Result                                             |
| -------------------------------------------- | -------------------------------------------------- |
| `0`                                          | `[]`                                               |
| A positive integer up to the number of cards | That many different cards                          |
| A positive integer above the number of cards | All the cards (clamped). **Deprecated**, see below |
| Negative, such as `-1`                       | Throws `RangeError`                                |
| Fractional, such as `1.5`                    | Throws `RangeError`                                |
| `NaN`, `Infinity` or `-Infinity`             | Throws `RangeError`                                |
| Not a number, such as `"3"` or `undefined`   | Throws `RangeError`                                |

```ts
import {
  drawCards,
  drawCardsFrom,
  getDeckByScope,
} from "@cometpisces/tarot-kit";

drawCards(0); // []
drawCards(3).length; // 3

try {
  drawCards(-1);
} catch (error) {
  console.log(error instanceof RangeError); // true
}

// Clamping is deprecated: compare the count with the deck length first.
const major = getDeckByScope(undefined, "major");
const wanted = 30;
const drawn = drawCardsFrom(major, Math.min(wanted, major.length)); // 22 cards
```

**Deprecation:** a count larger than the number of cards is clamped in
0.3.x. From 0.4.0 it is planned to throw a `RangeError`. Compare the count
with the deck length before drawing, as above.

Before 0.3.1, invalid counts were not checked and returned unpredictable
results (for example 77 cards for `-1`).

### Meanings and languages

| Export                          | Returns  | Notes                                                                        |
| ------------------------------- | -------- | ---------------------------------------------------------------------------- |
| `getCardMeaning(drawn, lang?)`  | `string` | The meaning for the drawn orientation. `lang` is `"en"` (default) or `"zh"`. |
| `getLocalizedText(text, lang?)` | `string` | `text[lang]` for any `LocalizedText`. `lang` defaults to `"en"`.             |

```ts
import {
  drawRandomCard,
  getCardMeaning,
  getLocalizedText,
} from "@cometpisces/tarot-kit";

const drawn = drawRandomCard();
const { card, orientation } = drawn;

getCardMeaning(drawn, "zh");
getLocalizedText(card.coreKeyword, "zh");
getLocalizedText(card.readingAspects.advice[orientation]);
getLocalizedText(card.contextualMeanings.love[orientation], "zh");
```

`zh` is Traditional Chinese. Both languages are present for every text.

### Types

All types are exported: `TarotCard`, `DrawnCard`, `CardOrientation`
(`"upright" | "reversed"`), `DeckScope` (`"full" | "major" | "minor"`),
`ArcanaType`, `MinorArcanaSuit`, `TarotCardMeaning`,
`TarotCardReadingAspects`, `TarotCardContextualMeanings`, `LocalizedText` and
`SupportedLanguage` (`"en" | "zh"`).

```ts
import type {
  DeckScope,
  DrawnCard,
  SupportedLanguage,
} from "@cometpisces/tarot-kit";
```

## Automatic drawing and letting the user choose

There are two ways to produce a drawn card:

- **Automatic:** `drawRandomCard()`, `drawCards(n)` and their `…From`
  variants pick the cards and orientations for you.
- **The user chooses:** show a shuffled deck face down and let the user pick
  a card. Build the deck with `getDeckByScope(undefined, scope, true)` (or
  `shuffleCards`), and when the user picks a card, pair it with
  `getRandomOrientation()`:

```ts
import {
  getDeckByScope,
  getRandomOrientation,
  type DrawnCard,
  type TarotCard,
} from "@cometpisces/tarot-kit";

const deck = getDeckByScope(undefined, "full", true); // show these face down

function pick(card: TarotCard): DrawnCard {
  return { card, orientation: getRandomOrientation() };
}
```

Keeping track of which cards have been picked, and which remain, is up to
your application: the package has no stateful deck. A deck-state API is
planned for a future release and is not part of 0.3.x.

## Module format

This package is ESM-only: it ships ES modules, with no separate CommonJS
build. Its `exports` map has `types`, `import` and `default` conditions and
exposes `@cometpisces/tarot-kit/package.json`.

Loading it from CommonJS relies on Node.js's own support for `require()` of
ES modules, which Node.js 20 does not have:

| Environment                                        | Result                                                                            |
| -------------------------------------------------- | --------------------------------------------------------------------------------- |
| `import` on Node.js 20.11, 22.24, 24.13            | Works                                                                             |
| `require()` on Node.js 22.24 and 24.13             | Works, through Node's built-in `require()` of ES modules                          |
| `require()` on Node.js 20.11                       | Fails with `ERR_REQUIRE_ESM`: use `import` or `await import()`                    |
| `require.resolve()` on Node.js 20.11, 22.24, 24.13 | Works                                                                             |
| TypeScript 6.0, `moduleResolution: "bundler"`      | Types resolve                                                                     |
| TypeScript 6.0, `"nodenext"`                       | Types resolve for ES modules and for `.cts` files that use `import x = require()` |
| TypeScript 6.0, `"node16"`                         | Types resolve for ES modules only                                                 |

These are the environments that were tested. Other runtimes, bundlers and
versions may work but are not claimed.

## Card images

```bash
npm install @cometpisces/tarot-kit-images
```

```ts
import { drawRandomCard } from "@cometpisces/tarot-kit";
import { getImagePath } from "@cometpisces/tarot-kit-images";

const drawn = drawRandomCard();
const file = getImagePath(drawn.card.id); // e.g. "17-TheStar.png"
```

Every card id has an image. How the image files are served depends on your
application; see the
[images package](https://www.npmjs.com/package/@cometpisces/tarot-kit-images).

## Versions and changes

Semantic versioning. While the package is 0.x, a minor release (0.**x**.0)
may contain breaking changes, listed with migration notes. See the
[changelog](https://github.com/sherbuilds/tarot-kit/blob/main/packages/tarot-kit/CHANGELOG.md).

## License

MIT
