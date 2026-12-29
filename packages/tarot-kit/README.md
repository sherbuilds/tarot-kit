# @cometpisces/tarot-kit

Rider-Waite tarot card data and helper utilities for building tarot applications.

## Installation

```bash
npm install @cometpisces/tarot-kit
# or
pnpm add @cometpisces/tarot-kit
# or
yarn add @cometpisces/tarot-kit
```

## Features

- 📇 The complete Rider-Waite deck: 22 Major and 56 Minor Arcana
- 🌍 Every text in English (`en`) and Traditional Chinese (`zh`)
- 📖 For each card: description, core keyword, and upright and reversed meanings
- 📊 Reading aspects (current situation, inner state, root cause, development, advice)
- 💕 Contextual meanings (love, work, interpersonal, others)
- 🔀 Shuffling and drawing helpers, with random upright or reversed orientation

## Usage

### Get cards

```typescript
import { getAllCards, getCardById } from "@cometpisces/tarot-kit";

const allCards = getAllCards(); // 78 cards

const fool = getCardById("the-fool");
console.log(fool?.name.en); // "The Fool"
console.log(fool?.name.zh); // "愚者"
```

Card ids are readable slugs: `the-fool`, `wheel-of-fortune`, `ace-of-cups`,
`knight-of-swords`, `king-of-pentacles` and so on.

### Draw cards

```typescript
import { drawCards, drawRandomCard } from "@cometpisces/tarot-kit";

const single = drawRandomCard();
console.log(single.card.name.en, single.orientation); // e.g. "The Star" "reversed"

// Three cards without repeats, e.g. for a past/present/future spread
const spread = drawCards(3);
```

`drawCards(count)` and `drawCardsFrom(cards, count)` take a non-negative
integer:

- A count of `0` returns `[]`.
- A negative, fractional, `NaN` or infinite count throws a `RangeError`
  (from 0.3.1; 0.3.0 and earlier returned unpredictable results, such as 77
  cards for `-1`).
- A count larger than the deck is clamped to the deck size. This is
  deprecated: from 0.4.0 it will throw a `RangeError`, so compare the count
  with the deck length before drawing.

### Draw from part of the deck

```typescript
import {
  drawCardsFrom,
  drawRandomCardFrom,
  getAllCards,
  getDeckByScope,
} from "@cometpisces/tarot-kit";

// "full", "major" or "minor"; pass true to shuffle
const majorDeck = getDeckByScope(getAllCards(), "major", true);

const one = drawRandomCardFrom(majorDeck);
const three = drawCardsFrom(majorDeck, 3);
```

`getCardsByScope(cards, scope)` and `getCardsByArcana(cards, "major" | "minor")`
filter without copying or shuffling. `shuffleCards(cards)` returns a shuffled
copy, and `getRandomOrientation()` returns `"upright"` or `"reversed"`.

### Read meanings

```typescript
import {
  drawRandomCard,
  getCardMeaning,
  getLocalizedText,
} from "@cometpisces/tarot-kit";

const drawn = drawRandomCard();

// Meaning for the drawn orientation, in English (default) or Chinese
getCardMeaning(drawn); // string
getCardMeaning(drawn, "zh");

const { card, orientation } = drawn;
getLocalizedText(card.coreKeyword, "zh");
card.readingAspects.advice[orientation].en;
card.contextualMeanings.love[orientation].zh;
```

Reading-aspect and contextual-meaning texts are short phrases separated by
`/`, so they can be split into tags.

## Module format

This package is ESM-only: there is no CommonJS build. Its `exports` map has
`types`, `import` and `default` conditions, and exposes
`@cometpisces/tarot-kit/package.json`.

| Environment                                        | Result                                                                            |
| -------------------------------------------------- | --------------------------------------------------------------------------------- |
| `import` on Node.js 20.11, 22.24, 24.13            | Works                                                                             |
| `require()` on Node.js 22.24 and 24.13             | Works, through Node's built-in `require()` of ES modules                          |
| `require()` on Node.js 20.11                       | Fails with `ERR_REQUIRE_ESM`: use `import` or `await import()`                    |
| `require.resolve()` on Node.js 20.11, 22.24, 24.13 | Works                                                                             |
| TypeScript 6.0, `moduleResolution: "bundler"`      | Types resolve                                                                     |
| TypeScript 6.0, `"nodenext"`                       | Types resolve for ES modules and for `.cts` files that use `import x = require()` |
| TypeScript 6.0, `"node16"`                         | Types resolve for ES modules only                                                 |

These are the environments that were tested. Other runtimes and versions
may work but are not claimed.

## Card data

```typescript
interface TarotCard {
  id: string;
  name: LocalizedText; // { en: string; zh: string }
  arcana: "major" | "minor";
  suit: "wands" | "cups" | "swords" | "pentacles" | null; // null for Major Arcana
  number: number; // 0–21 for Major Arcana, 1–14 (Ace to King) for Minor Arcana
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
}
```

All types are exported: `TarotCard`, `DrawnCard`, `CardOrientation`,
`DeckScope`, `ArcanaType`, `MinorArcanaSuit`, `TarotCardMeaning`,
`TarotCardReadingAspects`, `TarotCardContextualMeanings`, `LocalizedText`
and `SupportedLanguage`.

## Card images

This package contains data only. For the Rider-Waite card images, install
the companion package:

```bash
npm install @cometpisces/tarot-kit-images
```

```tsx
import { drawRandomCard } from "@cometpisces/tarot-kit";
import { getImagePath } from "@cometpisces/tarot-kit-images";

const drawn = drawRandomCard();
const file = getImagePath(drawn.card.id); // e.g. "17-TheStar.png"

<img src={`/images/${file}`} alt={drawn.card.name.en} />;
```

See [@cometpisces/tarot-kit-images](https://www.npmjs.com/package/@cometpisces/tarot-kit-images)
for how to serve the images.

## License

MIT
