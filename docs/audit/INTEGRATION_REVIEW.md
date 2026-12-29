# tarot-kit × Arcana Nyx Integration Review

> **Status (2026-12-29):** point-in-time audit record. Its findings stand as
> written. The single maintained roadmap and progress log is
> `docs/MASTER_ROADMAP.md` in the Arcana Nyx repository (sherbuilds/arcana-nyx),
> which carries every `TK-`, `WI-` and `DEC-` id forward. The package audit
> report (`AUDIT_REPORT.md`, the source of the `TK-0xx` findings) is kept
> outside this repository; references to it below are by name only.

Audit date: 2026-12-28. Package state: tarot-kit `ed54fcc`. App state:
arcana-nyx `8d0076c` (`apps/web`).

This document covers how Arcana Nyx consumes the two packages. Package
internals and the `TK-0xx` findings are in the package audit report (`AUDIT_REPORT.md`, not published).
The work items (`WI-xx`) and decisions (`DEC-xx`) are in
[DEVELOPMENT_ROADMAP.md](DEVELOPMENT_ROADMAP.md). Integration findings are
`TK-1xx`. `AN:XXX-nn` refers to the existing Arcana Nyx audit
(`arcana-nyx/docs/audit/`). I verified the parts of it that this review
relies on and do not repeat its app-only findings.

App paths below are relative to `arcana-nyx/apps/web/`.

---

## 1. Current integration architecture

```mermaid
graph TD
  NPM[(npm registry)] -->|"@cometpisces/tarot-kit 0.3.0"| PNPM[pnpm store<br/>node_modules/.pnpm]
  NPM -->|"@cometpisces/tarot-kit-images 0.2.1"| PNPM
  PNPM -->|symlink| WEB[apps/web/node_modules/@cometpisces/*]
  WEB -->|"postinstall / predev / prebuild:<br/>scripts/copy-card-images.mjs"| PUB[public/images/rider-waite/*.png<br/>git-ignored copy]
  subgraph "apps/web/src (all client components)"
    HOME["[lang]/HomeView.tsx<br/>getAllCards (counts)"]
    DAILY["[lang]/daily/DailyView.tsx<br/>getAllCards, getDeckByScope,<br/>shuffleCards, getRandomOrientation"]
    LIB["[lang]/cards/CardsView.tsx<br/>getAllCards, getLocalizedText"]
    HIST["daily/components/DailyHistoryPanel.tsx<br/>getCardById, getLocalizedText"]
    STORE["lib/storage.ts<br/>getCardById"]
    IMG["lib/cardImages.ts<br/>getImagePath"]
    COMP["components/*Section.tsx, CardDetails*<br/>types + direct field access"]
    GLOSS["lib/glossary.ts, lib/i18n.ts<br/>types only"]
  end
  WEB --> HOME & DAILY & LIB & HIST & STORE & IMG & COMP & GLOSS
  IMG -->|"/images/rider-waite/&lt;file&gt;"| PUB
```

- **Consumption mode:** published npm packages only. There are no
  `workspace:`, `link:`, `file:` or git specifiers, no TypeScript path aliases
  to package source (`tsconfig.json` aliases only `@/*` → `./src/*`), and no
  direct source imports.
- **No wrappers, adapters or custom hooks** around the packages. Components
  call the helpers directly. Two app modules sit next to the package:
  `lib/cardImages.ts` (URL building and the card back) and `lib/storage.ts`
  (persistence).
- **Imports by kind:** 17 source files import tarot-kit (plus
  `test/storage.test.ts`). Eleven import types only and six import runtime
  helpers. One source file and the copy script use
  tarot-kit-images. Import counts are given for orientation only and are
  **not** used as a utilisation measure (§3).

---

## 2. Declared and resolved package versions

| Package             | Declared (`apps/web/package.json`) | Lockfile (`pnpm-lock.yaml:39-44,162-166`) | Installed (real path)                                      | Installed = published?               | Published = tarot-kit source? |
| ------------------- | ---------------------------------- | ----------------------------------------- | ---------------------------------------------------------- | ------------------------------------ | ----------------------------- |
| tarot-kit           | `^0.3.0`                           | `0.3.0` + sha512 integrity                | `node_modules/.pnpm/@cometpisces+tarot-kit@0.3.0/…`        | ✅ `diff -r` identical               | ✅ (AUDIT_REPORT §11)         |
| tarot-kit-images    | `^0.2.1`                           | `0.2.1` + sha512 integrity                | `node_modules/.pnpm/@cometpisces+tarot-kit-images@0.2.1/…` | ✅ identical                         | ✅                            |
| Images in `public/` | —                                  | —                                         | `public/images/rider-waite/` (78 files, git-ignored)       | ✅ `diff -rq` identical to installed | —                             |

- There is a single copy of each package (V: only one `.pnpm` entry each),
  with no duplication or conflicting implementations.
- **Reproducibility:** CI runs `pnpm install --frozen-lockfile`. Under 0.x
  semantics `^0.3.0` means `>=0.3.0 <0.4.0`, so a breaking 0.4.0 cannot be
  picked up unintentionally. A 0.3.x patch could be, but only when the
  lockfile is regenerated (TK-108).
- **Dev vs production:** the same ESM entry is used in Next (dev and build)
  and in Vitest. There is no environment-specific resolution. The packages'
  missing `default` export condition (TK-005) does not affect this app
  (V: ESM import from `apps/web` works and finds all 78 images in `public/`).
- **Stale builds:** not possible in the current arrangement, because the app
  never builds package source. The copy script (`scripts/copy-card-images.mjs:24`)
  uses `cpSync` without pruning, so renamed or removed images would linger in
  the ignored `public/` copy (TK-107).

**Is the two-repository arrangement effective?** For the current workload,
yes. Package and app changes in December were mostly independent, and the
app pins tested, published artefacts. The cost appears when a feature spans
both, such as deck state for spreads (WI-12): it needs publish → bump →
install, with no documented local link workflow (`AN:PKG-02`, `AN:D-01`).
I agree with the existing audit's option C (keep the split, document a
local link and add a CI guard against committed `link:` and `file:`
specifiers). I found no evidence that justifies moving back to a monorepo.

---

## 3. Package utilisation summary

**Methodology.** I listed the package capabilities from the AUDIT_REPORT
inventory and grouped closely related functions where the app's choice
between them is a single decision (for example `drawRandomCard` and
`drawRandomCardFrom`). For each group I traced the call sites through to
user-visible behaviour (Daily Draw, Library, History, restore). Each group is
then classified as:

- **Relevant**: it maps to a shipped feature or to a documented plan in
  `IMPLEMENTATION_PLAN.md`. Only relevant groups count towards utilisation.
- **Fully utilised**: used wherever the app needs that behaviour, and used
  correctly.
- **Partially utilised**: used in some places while equivalent app code is
  used in others, or used with a gap in the surrounding logic.
- **Reimplemented**: the app has its own equivalent code instead of using it.

Capabilities the package does not have are counted separately and do not
lower the utilisation score.

| Package          | Relevant groups | Fully        | Partially | Reimplemented | Incorrect | Not relevant (excluded) |
| ---------------- | --------------- | ------------ | --------- | ------------- | --------- | ----------------------- |
| tarot-kit        | 10              | 6            | 2         | 2             | 0         | 2                       |
| tarot-kit-images | 2               | 2            | 0         | 0             | 0         | 1                       |
| **Total**        | **12**          | **8 (67 %)** | **2**     | **2**         | **0**     | **3**                   |

Missing capabilities: **3 needed by existing features** (domain constants and
guards, phrase splitting, drawn-card record and restore), all of which the
app works around. **3 relevant only to planned features** (deck state,
configurable randomness and reversals, spread templates).

**Conclusion.** Arcana Nyx makes **appropriate** use of tarot-kit. Every
capability that its shipped features need is used, and none is misused. The
gaps are small duplications (TK-103 to TK-105) and one integration weakness
around persisted data (TK-102). The unused draw helpers are unused for a good
reason: the app lets the user choose the card (§5).

---

## 4. Detailed utilisation matrix

| Capability                                                      | Package | Arcana Nyx Consumer                                                                                                   | Utilisation Status                                   | Evidence                                                                                                                                            | Recommended Action                                                                                             |
| --------------------------------------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Card data fields (CAP-01)                                       | kit     | `components/ImageDescriptionSection.tsx`, `ReadingAspectSection.tsx`, `ContextualMeaningSection.tsx`, `CardsView.tsx` | Fully utilised                                       | Every content field is rendered: name, description, coreKeyword, meaning, 5 aspects, 4 contexts, suit and arcana. `number` is unused (not relevant) | RETAIN                                                                                                         |
| `getAllCards` (CAP-02)                                          | kit     | `CardsView.tsx:27`, `HomeView.tsx:16`, `DailyView.tsx:66,91,105`                                                      | Fully utilised                                       | Never mutated by the app (A)                                                                                                                        | RETAIN. Benefits from WI-07 (freeze)                                                                           |
| `getCardById` (CAP-03)                                          | kit     | `lib/storage.ts:110`, `DailyHistoryPanel.tsx:50`, tests                                                               | Fully utilised                                       | It is the source of truth on restore ("so saved draws pick up data fixes"). The fallback around it is TK-102                                        | RETAIN. Fix the fallback (WI-09)                                                                               |
| `getCardsByArcana` / `getCardsByScope` (CAP-04, CAP-05)         | kit     | `HomeView.tsx:17-18`, `CardsView.tsx:61-65`                                                                           | Available but reimplemented                          | Inline `.filter(c => c.arcana === …)`. The suit filter has no package equivalent                                                                    | Home: remove the dataset import (`AN:ARC-01`, WI-10). Library: RETAIN the inline filter (simpler than any API) |
| `getDeckByScope` (CAP-06)                                       | kit     | `DailyView.tsx:66,91,105`                                                                                             | Fully utilised                                       | Shuffle mode 1 on mount, on scope change and on dev reset                                                                                           | RETAIN. Later replaced by deck state if WI-12 lands                                                            |
| `shuffleCards` (CAP-07)                                         | kit     | `DailyView.tsx:134` (Shuffle button)                                                                                  | Fully utilised                                       | Reshuffles the current scoped deck before the draw                                                                                                  | RETAIN                                                                                                         |
| `getRandomOrientation` (CAP-08)                                 | kit     | `DailyView.tsx:77-80`                                                                                                 | Fully utilised                                       | Orientation is set when the user taps a card. This is correct for a user-chosen card                                                                | RETAIN. Adopt the reversal option if DEC-07 (= `AN:D-07`) is approved (WI-08)                                  |
| `drawRandomCard(From)` / `drawCards(From)` (CAP-09 to CAP-11)   | kit     | —                                                                                                                     | Available but not relevant                           | The user picks the card. A random draw would contradict "the card the user chooses is the card they receive" (`AN:03` §C)                           | No action. Do not adopt for the sake of adoption                                                               |
| `getCardMeaning` (CAP-12)                                       | kit     | `ImageDescriptionSection.tsx:145` uses `card.meaning[activeOrientation][language]`                                    | Available but reimplemented (equivalent)             | Behaviour is identical. The dialog lets the user switch orientation independently of the draw, so a `DrawnCard`-based helper fits awkwardly         | RETAIN direct access. Include it in the one-convention cleanup (WI-10)                                         |
| `getLocalizedText` (CAP-13)                                     | kit     | `CardsView.tsx`, `DailyHistoryPanel.tsx`, `ImageDescriptionSection.tsx` vs direct `[language]` in 3 components        | Partially utilised                                   | `AN:ARC-04` verified                                                                                                                                | Pick one convention (WI-10)                                                                                    |
| `validateUniqueCardIds` (CAP-14), raw `cards` export            | kit     | —                                                                                                                     | Not relevant                                         | Package-internal invariant                                                                                                                          | Internalise in the package (WI-07)                                                                             |
| Public types (CAP-15)                                           | kit     | 17 files                                                                                                              | Partially utilised                                   | `MinorArcanaSuit` and `CardOrientation` exist but the app redeclares them (`glossary.ts:14-20`, `OrientationChip.tsx:4`)                            | REPLACE with package types now (XS), and with constants after WI-06 (WI-10)                                    |
| `getImagePath` (CAP-18)                                         | images  | `lib/cardImages.ts:9-12`                                                                                              | Fully utilised                                       | An unknown id falls back to the card back. This is acceptable, but it hides data errors                                                             | RETAIN. Benefits from WI-02 (prototype-key fix)                                                                |
| Image assets (CAP-21)                                           | images  | `scripts/copy-card-images.mjs` → `public/images/rider-waite`                                                          | Fully utilised                                       | Resolved through the exported `./package.json` (V)                                                                                                  | RETAIN. Optionally prune on copy (TK-107)                                                                      |
| `hasImage`, `getAllImagePaths`, `imageMap`, `./images/*` import | images  | —                                                                                                                     | Not relevant                                         | `getImagePath`'s `undefined` covers `hasImage`. Static serving from `public/` suits `next/image` better than bundler imports                        | No action                                                                                                      |
| Runtime constants and guards                                    | kit     | `glossary.ts:252`, `i18n.ts:3-6,22-26`, `storage.ts:64`                                                               | Unavailable but needed by an existing feature        | The app hand-writes scope lists, language lists and orientation checks                                                                              | ENHANCE (WI-06), then REPLACE (WI-10)                                                                          |
| Phrase splitting                                                | kit     | `ReadingAspectSection.tsx:75-76`, `ContextualMeaningSection.tsx:83-84`                                                | Unavailable but needed by an existing feature        | The README tells consumers to split on `/`                                                                                                          | ENHANCE (WI-06), then REPLACE (WI-10)                                                                          |
| Drawn-card record and restore                                   | kit     | `lib/storage.ts:86,96-112`                                                                                            | Unavailable but needed by an existing feature        | The app stores the full `DrawnCard` and restores it ad hoc                                                                                          | Handle in the app with guards (WI-09). Package helper only alongside deck state (WI-12)                        |
| Deck state (shuffle mode 2, incremental draws)                  | kit     | —                                                                                                                     | Unavailable, relevant only to a proposed enhancement | Spreads and clarifiers (`IMPLEMENTATION_PLAN.md:352-374`)                                                                                           | EXTEND when spreads start (WI-12)                                                                              |
| Injectable randomness, reversal probability                     | kit     | —                                                                                                                     | Unavailable, relevant only to a proposed enhancement | `AN:D-07`. Deterministic tests                                                                                                                      | ENHANCE (WI-08)                                                                                                |
| Spread templates and reading model                              | kit     | —                                                                                                                     | Unavailable, relevant only to a proposed enhancement | Plan only                                                                                                                                           | DEFER (build in the app first, §11)                                                                            |

---

## 5. Incorrect or incomplete integration

No **incorrect** use of a package API was found. The incomplete or fragile
points are below.

**TK-110: shuffle modes, verified usage (positive).**

- _Mode 1 (recombine and shuffle everything)_ is the only mode the app uses.
  It is used correctly: every scope change, reset and initial load rebuilds
  the pool from `getAllCards()` (`DailyView.tsx:66,91,105`), and Shuffle
  reorders the whole current pool (`:134`).
- _Mode 2 (keep drawn cards aside)_ is **not needed today**. Daily Draw draws
  exactly one card and then hides the deck (`setDeckCards([])`, `:85`), and the
  per-day lock prevents a second draw. There is **no application workaround**
  for it. The first feature that needs it is spreads and clarifiers
  (`IMPLEMENTATION_PLAN.md:366-374`), where the package gap TK-003 becomes a
  correctness requirement (duplicate prevention across incremental taps).

**TK-102: Daily restore trusts persisted data (Medium, A).** Confirms and
extends `AN:DAT-01`.

- `saveDailyDraw` stores the whole `DrawnCard`, a few KB of bilingual text
  (`storage.ts:86`).
- `loadDailyDraw` rebuilds the card with
  `getCardById(id) ?? stored.card.card` (`:110`). For an id the package does
  not know (stale after an id change such as 0.2.0, or tampered), the app
  renders the stored object, which may not match the current `TarotCard`
  shape. It also does not validate `orientation` (`:100`).
- Fix in the app: store `{v, date, cardId, orientation, deckScope}`, restore
  only through `getCardById`, and reject unknown ids or orientations. This
  needs no package change. The guards from WI-06 would make it shorter.

**TK-101: no consumer contract test (Low, V).** Confirms `AN:TST-02`. App
tests touch the package only through `storage.test.ts`. No app test asserts
78 cards, an image per card or the expected exports. Such a test would catch
a bad package release at the `pnpm install` stage.

**TK-108: version range (Low).** `^0.x` with a lockfile is safe. Whether to
pin exactly is a policy choice (DEC-09).

---

## 6. Relevant unused capabilities

Only two groups of relevant capabilities are unused, and both are
appropriate to leave unused:

- `getCardsByArcana` / `getCardsByScope` in Home and Library. Adopting them
  would save one line each. The Home case is better solved by not importing
  the dataset at all (`AN:ARC-01`: Home ships 160 KB gzip of text just to
  print "78 / 22 / 56").
- `getCardMeaning`. The direct index is equivalent, and the dialog's
  orientation is independent of the drawn orientation. Leaving it unused is
  acceptable.

Unused but **not relevant**: the random-draw helpers (the user picks the
card), `validateUniqueCardIds`, `hasImage`, `getAllImagePaths`, `imageMap`
and the `./images/*` subpath. **I do not recommend adopting any of these.**

---

## 7. Duplicated functionality

| ID     | Duplication                                                                                                                                                                                              | Locations                                                                                            | Intentional?                             | Equivalent?                                                                | Source of truth                                 | Consolidate?                                           |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ---------------------------------------- | -------------------------------------------------------------------------- | ----------------------------------------------- | ------------------------------------------------------ |
| TK-103 | Domain enums: suit list (`CardsFilterValue`), scope list `["full","major","minor"]`, languages `["en","zh"]` and `isSupportedLanguage`, orientation check, `OrientationChip`'s `"upright" \| "reversed"` | `glossary.ts:14-20,252`, `i18n.ts:3-6,22-26`, `storage.ts:64`, `components/OrientationChip.tsx:4`    | No. The package has no runtime constants | Yes today. They will diverge if the package adds a scope, suit or language | Package (types already are)                     | Yes: WI-06 then WI-10                                  |
| TK-104 | `/`-phrase splitting and trimming                                                                                                                                                                        | `ReadingAspectSection.tsx:75-76`, `ContextualMeaningSection.tsx:83-84`                               | No                                       | Yes (identical). Neither filters out empty segments                        | Package (it defines the format)                 | Yes: WI-06 helper. App-local helper as an interim step |
| TK-105 | Arcana filtering and counting                                                                                                                                                                            | `HomeView.tsx:17-18`, `CardsView.tsx:61-65`                                                          | Probably incidental                      | Yes                                                                        | Package for filters. App for the Home stat text | Home: remove (WI-10). Library: retain                  |
| TK-106 | Localised-text access: `getLocalizedText` vs `x[language]`                                                                                                                                               | 3 + 3 files (`AN:ARC-04`)                                                                            | No                                       | Yes                                                                        | Either way                                      | Pick one (WI-10)                                       |
| TK-107 | Image URL prefix `/images/rider-waite/`                                                                                                                                                                  | `lib/cardImages.ts:11`, `scripts/copy-card-images.mjs:17`; tarot-kit `src/scripts/export-json.ts:14` | Yes, but the kit copy is internal        | Yes                                                                        | App (the app chooses where it serves files)     | App: one shared constant (XS). Kit: unaffected         |
| —      | Storage validation vs package types                                                                                                                                                                      | `storage.ts:56-66`                                                                                   | —                                        | —                                                                          | —                                               | Covered by TK-102 and TK-103                           |
| —      | Card data across the two packages (ids in data and in `imageMap`)                                                                                                                                        | kit `src/data/*`, images `src/index.ts`                                                              | Yes (decoupled packages)                 | Yes (V: test)                                                              | Kit ids                                         | RETAIN. Keep the sync test (WI-04 strengthens it)      |

There are no duplicated tarot datasets, shuffle algorithms or draw logic in
the app. The app's components are presentation code and belong in the app.

---

## 8. Recommended responsibility boundaries

| Functionality                                                       | Current Owner                            | Recommended Owner                       | Rationale                                                                                                                 | Required Changes                                                                  |
| ------------------------------------------------------------------- | ---------------------------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Card dataset, types, lookup, arcana/scope filters                   | tarot-kit                                | tarot-kit                               | Generic domain data                                                                                                       | Freeze and readonly (WI-07)                                                       |
| Shuffle, orientation, one-shot draws                                | tarot-kit                                | tarot-kit                               | Generic                                                                                                                   | Count validation (WI-02), RNG option (WI-08)                                      |
| Domain enum constants and guards                                    | app (re-declared)                        | **tarot-kit**                           | They mirror package types exactly, and validation of persisted or URL input needs them                                    | WI-06, then app WI-10                                                             |
| Phrase splitting                                                    | app ×2                                   | **tarot-kit**                           | The package defines the `/` format                                                                                        | WI-06, then WI-10                                                                 |
| Deck state: drawn/remaining, shuffle remaining, draw at index       | nobody                                   | **tarot-kit** (when needed)             | Pure, framework-free and generic. Both shuffle modes belong next to `shuffleCards`                                        | WI-12 (after DEC-06)                                                              |
| Persistence schema and storage (localStorage, versions, daily lock) | app                                      | app                                     | Product policy (one draw per day, history cap)                                                                            | WI-09                                                                             |
| Drawn-card ↔ record (`{cardId, orientation}`) conversion            | app (ad hoc)                             | app now; package helper with deck state | Trivial with guards. A package helper pays off only once deck records exist                                               | WI-09; optional part of WI-12                                                     |
| Spread templates (positions, labels) and reading model              | nobody (planned)                         | app first, then **DEFER** extraction    | Layout coordinates and product copy are app-specific. Extract position sets once they are stable and a second use appears | None now                                                                          |
| UI labels for suits, aspects and contexts (`glossary.ts`)           | app                                      | app                                     | Product wording ("Love & Relationships") is copy, not data                                                                | None                                                                              |
| Image id → file map and assets                                      | images                                   | images                                  | Correct split                                                                                                             | Prototype-key fix (WI-02)                                                         |
| Image URL prefix and serving strategy                               | app                                      | app                                     | Hosting concern                                                                                                           | One shared constant (WI-10)                                                       |
| Card back art                                                       | app (`/images/arcananyx-tarotlight.png`) | app                                     | Branding                                                                                                                  | None                                                                              |
| Data validation tooling                                             | kit Vitest + Python                      | kit Vitest only                         | One toolchain, validating the source rather than an export                                                                | WI-05 (DEC-05)                                                                    |
| Bundle strategy (where the data loads)                              | app (client components)                  | app                                     | Server vs client rendering is a framework concern (`AN:ARC-01`)                                                           | App roadmap. The package needs nothing unless measurements say otherwise (TK-013) |

Nothing should move **between** the two packages, and nothing in the app
needs to be **extracted** into tarot-kit today. The two "move to tarot-kit"
rows are _replacements_ of small app duplications with new, generic package
exports.

---

## 9. Opportunities to enhance existing Arcana Nyx features (no package change)

| #   | Feature    | Current limitation                                                                                                                        | Improvement                                                                                                    | Package capability | User value                                  | Dev value                   | Effort | Risk                                      |
| --- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ------------------ | ------------------------------------------- | --------------------------- | ------ | ----------------------------------------- |
| 1   | Daily Draw | Restore trusts stale or tampered card objects (TK-102)                                                                                    | Store ids only, versioned. Restore only through `getCardById`                                                  | `getCardById`      | Never shows a malformed card after upgrades | Smaller, migratable records | S      | Needs a one-time migration of the old key |
| 2   | Home       | Imports 160 KB gzip of data to print counts (`AN:ARC-01`)                                                                                 | Use constants, or render the counts on the server                                                              | (none needed)      | Faster first load                           | —                           | XS     | None                                      |
| 3   | Library    | Library order is Major, cups, pentacles, swords, wands (package order) while the filter chips are wands, cups, swords, pentacles (TK-019) | Sort with an app constant now. Use the package's `SUITS` order after WI-06                                     | Data order         | Consistent order                            | —                           | XS     | None                                      |
| 4   | All        | Mixed localisation access (TK-106)                                                                                                        | One convention                                                                                                 | `getLocalizedText` | —                                           | Consistency                 | XS     | None                                      |
| 5   | Tests      | No contract test (TK-101)                                                                                                                 | App Vitest: 78 cards, 22/56, every `getCardImageUrl` resolves to a file in `public/`, expected exports present | All                | Catches bad releases                        | Confidence when bumping     | XS     | None                                      |

---

## 10. Opportunities requiring package improvements

| #   | Improvement (package)                                                                                               | Arcana Nyx use                                                                      | WI    | Release                 | App change                                                      |
| --- | ------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ----- | ----------------------- | --------------------------------------------------------------- |
| 1   | Domain constants and guards (`SUITS`, `DECK_SCOPES`, `ORIENTATIONS`, `SUPPORTED_LANGUAGES`, `isCardOrientation`, …) | Replace TK-103 duplicates. Validate storage (TK-102) and URL language (`i18n.ts`)   | WI-06 | minor                   | WI-10 (S)                                                       |
| 2   | `getPhrases(text, lang)` helper                                                                                     | Replace TK-104. Removes empty-chip risk                                             | WI-06 | minor                   | WI-10 (XS)                                                      |
| 3   | Reversal probability and injectable `random`                                                                        | "Upright only" preference (`AN:D-07`). Deterministic component tests for Daily Draw | WI-08 | minor                   | Settings UI (app roadmap)                                       |
| 4   | Frozen, readonly data                                                                                               | Protects against accidental mutation as more views share data                       | WI-07 | minor (types)           | None expected (V: the app never mutates). Type check after bump |
| 5   | Count validation                                                                                                    | Required before spreads pass computed counts                                        | WI-02 | patch or minor (DEC-02) | None                                                            |
| 6   | EN/ZH phrase parity (content)                                                                                       | Chip lists match across languages                                                   | WI-14 | patch (data)            | None                                                            |

---

## 11. Opportunities requiring new package capabilities

| Opportunity                                                                              | Status                                                | Recommendation                         | Why                                                                                                                                                              |
| ---------------------------------------------------------------------------------------- | ----------------------------------------------------- | -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Deck state** (both shuffle modes, draw at index, drawn/remaining counts, serialisable) | Planned (spreads, clarifiers; `AN:FE-16`, `AN:FE-32`) | **EXTEND** (WI-12), timed with spreads | Generic and pure. Duplicate prevention is a correctness property that belongs in tested library code. Mode 2 is what physical practice does (`AN:D-06` option A) |
| Spread templates (position ids, bilingual labels)                                        | Planned                                               | **DEFER**                              | Only one consumer, and the layouts are not yet designed. Build them in the app, then extract the position sets if they stabilise                                 |
| Reading record schema                                                                    | Planned (saved readings)                              | **DEFER**                              | Persistence policy is the app's. Deck records from WI-12 cover the generic part                                                                                  |
| Quiz helpers (distractor choice from a pool)                                             | Planned (`/quiz`)                                     | **DEFER**                              | The keyword collisions (TK-020) must be addressed in data first                                                                                                  |
| Search and filter by keyword                                                             | Speculative (`AN:UX-05`)                              | **DEFER** (app-side first)             | A simple `includes` over localised fields does not justify a package API                                                                                         |
| Alternative decks / image sets, card back in the images package                          | Speculative                                           | **DEFER**                              | No second deck exists. The card back is branding                                                                                                                 |
| Additional languages                                                                     | Speculative                                           | **DEFER**                              | Breaking change to `LocalizedText`. No demand                                                                                                                    |

---

## 12. Proposed API and integration examples

These illustrate the direction only. Nothing here is implemented.

**Deck state (WI-12): the Daily Draw today vs with deck state.**

```ts
// Today, DailyView.tsx: an array in state; only mode 1 exists
const [deckCards, setDeckCards] = useState<TarotCard[]>([]);
setDeckCards(getDeckByScope(getAllCards(), scope, true));          // build + shuffle
setDeckCards(shuffleCards);                                        // mode 1 only
const nextCard = { card, orientation: getRandomOrientation() };    // pick
setDeckCards([]);                                                  // discard the deck

// Proposed, tarot-kit (pure, immutable, framework-free)
interface DeckState {
  readonly remaining: readonly TarotCard[];
  readonly drawn: readonly DrawnCard[];
}
createDeck(options?: { cards?: readonly TarotCard[]; scope?: DeckScope; shuffle?: boolean; random?: () => number }): DeckState;
drawAt(deck: DeckState, index: number, options?: DrawOptions): { deck: DeckState; card: DrawnCard }; // user picks
drawTop(deck: DeckState, options?: DrawOptions): { deck: DeckState; card: DrawnCard };              // auto draw
shuffleRemaining(deck: DeckState, options?): DeckState;  // mode 2: drawn cards stay aside
reshuffleAll(deck: DeckState, options?): DeckState;      // mode 1: recombine drawn + remaining, then shuffle
toDeckRecord(deck): { remaining: string[]; drawn: { cardId: string; orientation: CardOrientation }[] };
fromDeckRecord(record): DeckState | undefined;           // rejects unknown ids, duplicates and bad orientations

// Spread with clarifiers (future app code)
let deck = createDeck({ scope: "full", shuffle: true });
({ deck, card: past } = drawAt(deck, tappedIndex));
deck = shuffleRemaining(deck);                           // past stays drawn
({ deck, card: clarifier } = drawTop(deck));             // never a duplicate
deck.remaining.length;                                   // drawn/remaining counts for free
```

Invariants to test (WI-12): `drawn ∪ remaining` equals the pool as a
multiset. No id appears twice. `shuffleRemaining` never changes `drawn`.
`reshuffleAll` empties `drawn`. Drawing from an empty deck throws. An index
outside the range throws.

**Daily storage (WI-09 with WI-06 guards).**

```ts
// Today, storage.ts:86 and :110
writeJson(DAILY_DRAW_KEY, { date, card: draw }); // whole card
const card = getCardById(stored.card.card.id) ?? stored.card.card; // stale fallback

// Proposed
writeJson(DAILY_DRAW_KEY, {
  v: 1,
  date,
  cardId: draw.card.id,
  orientation: draw.orientation,
  deckScope,
});
const card = getCardById(stored.cardId);
if (!card || !isCardOrientation(stored.orientation)) return null;
```

**Enums and phrases (WI-10).**

```ts
// Today, glossary.ts:252 / i18n.ts:3-6 / ReadingAspectSection.tsx:75-76
(["full", "major", "minor"] as const).map(...);
export const LANGUAGES = ["en", "zh"] as const satisfies readonly SupportedLanguage[];
text[language].split("/").map((p) => p.trim());

// Proposed
DECK_SCOPES.map(...);
export { SUPPORTED_LANGUAGES as LANGUAGES, isSupportedLanguage } from "@cometpisces/tarot-kit";
getPhrases(text, language);
```

---

## 13. Integration findings and limitations

| ID     | Finding                                                                                            | Severity | Label | Action (roadmap)         |
| ------ | -------------------------------------------------------------------------------------------------- | -------- | ----- | ------------------------ |
| TK-101 | No consumer contract test for the installed packages                                               | Low      | V     | WI-11                    |
| TK-102 | Daily restore trusts the stored card object and does not validate orientation; full card persisted | Medium   | A     | WI-09                    |
| TK-103 | Domain enums and guards redeclared in the app                                                      | Low      | A     | WI-06 → WI-10            |
| TK-104 | Phrase splitting duplicated in two components                                                      | Low      | A     | WI-06 → WI-10            |
| TK-105 | Arcana filters and counts re-implemented; Home imports the dataset to count                        | Low      | A     | WI-10                    |
| TK-106 | Mixed localisation access conventions                                                              | Low      | A     | WI-10                    |
| TK-107 | Image prefix in two app files; copy script never prunes                                            | Low      | A     | WI-10                    |
| TK-108 | Caret ranges on 0.x (safe with the lockfile); pinning policy undecided                             | Low      | V     | DEC-09                   |
| TK-109 | Library "All" order inherits the undocumented package order                                        | Low      | A     | WI-06 / WI-10            |
| TK-110 | Shuffle mode 1 used correctly; mode 2 not needed yet; no workaround present (positive)             | —        | A     | WI-12 when spreads start |

**Consumer validation run** (in `arcana-nyx`; nothing was written, since
TypeScript's incremental output was disabled):

| Command                                                       | Result                                    |
| ------------------------------------------------------------- | ----------------------------------------- |
| `apps/web: tsc --noEmit --incremental false`                  | ✅ exit 0                                 |
| `apps/web: eslint --max-warnings=0`                           | ✅ exit 0                                 |
| `apps/web: vitest run` (root binary)                          | ✅ 3 files, 20 tests passed               |
| `prettier --check .` (repo root)                              | ✅                                        |
| ESM import of both packages from `apps/web` + image existence | ✅ 78 cards, 0 missing files in `public/` |
| `require()` of both packages from `apps/web`                  | ❌ TK-005 (does not affect the app)       |
| Installed vs published vs source `diff -r`                    | ✅ identical                              |

**Limitations.**

- `next build` and a browser run were not repeated. I relied on
  `AN:ARC-01` (bundle size) and `AN:UX-*` (UI) for those and did not
  re-measure them.
- Passing package tests are not evidence of correct integration. The
  integration conclusions above come from tracing the call sites, not from
  app tests, which cover only `i18n`, `proxy` and `storage`.
- The existing Arcana Nyx audit is untracked in that repository and could
  change. The `AN:` ids refer to its state on 2026-12-28.
