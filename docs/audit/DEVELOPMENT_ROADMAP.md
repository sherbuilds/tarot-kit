# tarot-kit Development Roadmap

> **Status (2026-12-29):** point-in-time audit record. Its findings stand as
> written. The single maintained roadmap and progress log is
> `docs/MASTER_ROADMAP.md` in the Arcana Nyx repository (sherbuilds/arcana-nyx),
> which carries every `TK-`, `WI-` and `DEC-` id forward. The package audit
> report (`AUDIT_REPORT.md`, the source of the `TK-0xx` findings) is kept
> outside this repository; references to it below are by name only.

Audit date: 2026-12-28. This is the single source of truth for the work that
comes out of the audit. The evidence is in the package audit report (`AUDIT_REPORT.md`, not published)
(`TK-0xx`) and [INTEGRATION_REVIEW.md](INTEGRATION_REVIEW.md) (`TK-1xx`).
`AN:` ids refer to the existing Arcana Nyx audit. Where an Arcana Nyx work
item already exists there, this roadmap references it and does not
duplicate it.

**Nothing here is implemented. Every item waits for your approval (§9).**

Effort (one developer who knows the code, including tests and docs):
**XS** < 2 h · **S** ≤ 1 day · **M** 2–4 days · **L** 1–2 weeks · **XL** > 2 weeks.

---

## 1. Recommended strategic direction

1. **Harden before extending.** The packages are small and mostly correct.
   The highest value now is to fix the verified defects (TK-001, TK-005,
   TK-006), resolve the content licence question (TK-012) and make releases
   verifiable (TK-016). These are cheap, and they protect every later release.
2. **Keep tarot-kit generic and framework-free.** Add only the abstractions
   that the app already re-implements (constants, guards, phrase splitting)
   or that a planned feature makes a correctness requirement (deck state).
   Leave product policy, copy, persistence and layout in Arcana Nyx.
3. **Keep the two-repository split.** Add a documented local link workflow
   and a CI guard (`AN:D-01` option C). Deck state (WI-12) is the first real
   cross-repository feature, and it should use that workflow.
4. **Treat 0.4.0 as the API-hardening release.** It collects the small
   breaking-in-0.x changes (readonly data, count errors, removing the
   vestigial field) in one release. Consider **1.0.0** only after deck state
   has been used by a shipped spread feature and the content licence is
   settled.

---

## 2. Top five priorities

| #   | Work item                                                                                                          | Why first                                                                                                              | Priority      | Effort                  |
| --- | ------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- | ------------- | ----------------------- |
| 1   | **WI-01** Resolve content provenance and add LICENSE files                                                         | The package is already public under MIT with no LICENSE file and no source credit. The outcome may change content work | P0 (decision) | XS (+ conditional L–XL) |
| 2   | **WI-02** Correctness and distribution patch                                                                       | Three verified public-API defects. Each is a one- or two-line fix with tests                                           | P1            | S                       |
| 3   | **WI-13 + WI-04** Release workflow and artefact checks                                                             | Makes the WI-02 release, and every later one, traceable and verified. The artefact check would have caught TK-005      | P1/P2         | S + S                   |
| 4   | **WI-09 + WI-11** (app) Robust daily restore and contract test                                                     | The only integration weakness found (TK-102). Needs no package release                                                 | P2            | S + XS                  |
| 5   | **WI-06 + WI-07** 0.4.0 hardening (constants, guards, readonly data), then **WI-12** deck state when spreads start | Removes app duplication and gives spreads a tested, duplicate-free deck model                                          | P2            | S + S, then M           |

---

## 3. Consolidated findings and recommendations register

Scope: **PKG** = package only · **APP** = Arcana Nyx only · **CO** =
coordinated · **DOC/TEST** = documentation or testing.

| ID     | Scope    | Finding                                                                  | Action                                                                    | Priority                       | Effort     | Evidence                               | Dependencies              |
| ------ | -------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------- | ------------------------------ | ---------- | -------------------------------------- | ------------------------- |
| TK-012 | PKG      | Content provenance unresolved; no LICENSE file in the tarot-kit tarball  | ENHANCE (WI-01): decide, add LICENSE and NOTICE; content work if required | P0 decision / P1               | XS (+L–XL) | V: `npm pack`; U: source (`AN:CNT-01`) | DEC-01                    |
| TK-001 | PKG      | `drawCardsFrom` count not validated (−2 → 76 cards)                      | ENHANCE (WI-02)                                                           | P1                             | XS         | V; `draw.ts:72`                        | DEC-02                    |
| TK-005 | PKG      | Exports lack a `default` condition; `require` and `require.resolve` fail | ENHANCE (WI-02)                                                           | P1                             | XS         | V: Node 24                             | —                         |
| TK-006 | PKG      | `hasImage` / `getImagePath` true for prototype keys                      | ENHANCE (WI-02)                                                           | P1                             | XS         | V                                      | —                         |
| TK-016 | PKG      | Manual releases; no tags, changelog or artefact checks                   | ENHANCE (WI-13)                                                           | P2                             | S          | V: `git tag` empty                     | DEC-08                    |
| TK-018 | TEST     | Test gaps: invalid input, images API, exports, artefact, parity          | ENHANCE (WI-04)                                                           | P2                             | S          | V: coverage table                      | WI-02                     |
| TK-015 | DOC      | Images README inaccurate; examples do not compile                        | ENHANCE (WI-03)                                                           | P2                             | XS         | A                                      | —                         |
| TK-019 | PKG/DOC  | Undocumented data order and id stability; Node types in library code     | ENHANCE (WI-03, WI-07)                                                    | P3                             | XS         | A                                      | —                         |
| TK-017 | TEST     | Python validator duplicates and under-checks Vitest                      | CONSOLIDATE (WI-05)                                                       | P2                             | S          | V                                      | DEC-05                    |
| TK-008 | PKG      | Vestigial `TarotCard.image?`                                             | DEPRECATE then remove (WI-05, WI-07)                                      | P3                             | XS         | V                                      | WI-05, DEC-04             |
| TK-009 | PKG      | No runtime domain constants or guards                                    | EXTEND (WI-06)                                                            | P2                             | S          | A                                      | —                         |
| TK-011 | PKG      | `/`-phrases; 33 EN/ZH count mismatches                                   | ENHANCE helper (WI-06); content parity (WI-14)                            | P2 / P2                        | XS / M     | V                                      | DEC-07; WI-01             |
| TK-002 | PKG      | Shared mutable dataset                                                   | ENHANCE (WI-07)                                                           | P2                             | S          | V                                      | DEC-03                    |
| TK-007 | PKG      | Inconsistent signatures and empty-input behaviour                        | CONSOLIDATE (WI-07)                                                       | P3                             | S          | A                                      | WI-02                     |
| TK-010 | PKG      | Untyped card ids                                                         | ENHANCE (WI-07, optional)                                                 | P3                             | S          | A                                      | —                         |
| TK-004 | PKG      | No injectable RNG; fixed 50/50 reversals                                 | ENHANCE (WI-08)                                                           | P3 (P2 if DEC-07b is approved) | S          | A                                      | `AN:D-07`                 |
| TK-003 | CO       | No deck-state model; shuffle mode 2 unsupported                          | EXTEND (WI-12)                                                            | P2 (P1 when spreads start)     | M          | A                                      | DEC-06, WI-02, WI-08      |
| TK-020 | PKG      | Four shared core keywords                                                | ENHANCE content (WI-14)                                                   | P3                             | S          | V                                      | WI-01                     |
| TK-013 | PKG      | Monolithic data import; no `sideEffects` flag                            | DEFER (measure first)                                                     | P3                             | —          | V/U                                    | `AN:ARC-01` app fix first |
| TK-014 | PKG      | 21.9 MB PNG; no modern formats                                           | DEFER (to the hosting decision `AN:D-08`)                                 | P3                             | —          | V                                      | `AN:D-08`                 |
| TK-102 | APP      | Daily restore trusts the stored card; orientation not validated          | INTEGRATE (WI-09)                                                         | P2 (P1 before saved readings)  | S          | A; `storage.ts:86,100,110`             | (WI-06 optional)          |
| TK-101 | APP/TEST | No consumer contract test                                                | INTEGRATE (WI-11)                                                         | P2                             | XS         | V                                      | —                         |
| TK-103 | APP      | Domain enums redeclared                                                  | REPLACE (WI-10)                                                           | P3                             | S          | A                                      | WI-06 released            |
| TK-104 | APP      | Phrase splitting duplicated                                              | REPLACE (WI-10)                                                           | P3                             | XS         | A                                      | WI-06 released            |
| TK-105 | APP      | Home imports the dataset to count; filters re-implemented                | REPLACE / RETAIN (WI-10)                                                  | P3                             | XS         | A                                      | —                         |
| TK-106 | APP      | Mixed localisation access                                                | CONSOLIDATE (WI-10)                                                       | P3                             | XS         | A                                      | —                         |
| TK-107 | APP      | Image prefix duplicated; copy script never prunes                        | CONSOLIDATE (WI-10)                                                       | P3                             | XS         | A                                      | —                         |
| TK-108 | APP      | Version range policy                                                     | Decide (DEC-09)                                                           | P3                             | XS         | V                                      | —                         |
| TK-109 | APP      | Library order inherits package order                                     | INTEGRATE (WI-10)                                                         | P3                             | XS         | A                                      | WI-03 / WI-06             |
| TK-110 | APP      | Shuffle mode 1 used correctly (positive)                                 | RETAIN                                                                    | —                              | —          | A                                      | —                         |
| —      | CO/DOC   | No co-development workflow or link guard (`AN:PKG-02`)                   | ENHANCE (WI-15)                                                           | P2                             | XS         | A                                      | `AN:D-01`                 |

---

## 4. Quick wins

Each is XS, low-risk and independent.

- **LICENSE file** in `packages/tarot-kit` and at the repository root (part of WI-01). This is independent of the content decision for the code itself.
- **`"default"` export condition** and `"./package.json"` export (WI-02).
- **`Object.hasOwn`** in `hasImage` and `getImagePath` (WI-02).
- **Images README** corrections (WI-03).
- **App:** use the package's `CardOrientation` in `OrientationChip.tsx:4` and `MinorArcanaSuit` in `CardsFilterValue` (part of WI-10, possible before WI-06).
- **App:** remove the dataset import from Home (WI-10, `AN:ARC-01`).
- **App:** contract test (WI-11).
- **Manual git tags and a CHANGELOG** for the existing published versions (the first step of WI-13). This needs your approval because it writes to the remote.

---

## 5. Prioritised implementation phases

### Phase 0: Decisions (no code)

DEC-01 to DEC-10 (§9). DEC-01 gates WI-01's content branch and WI-14.
DEC-02, DEC-03 and DEC-04 determine the release types in Phase 2. DEC-06
gates WI-12.

### Phase 1: Package correctness and release hygiene (package-only; 0.3.1 / 0.2.2)

#### WI-01: Content provenance and licence files

- **Objective:** make the published licence accurate and defensible.
- **Findings:** TK-012 (`AN:CNT-01`, `AN:D-02`).
- **Affected:** `packages/tarot-kit` (LICENSE, README, possibly `src/data/*`). Root LICENSE.
- **Changes:** add LICENSE (MIT) for the code. Record the content's origin in the README or a NOTICE file. If the content is derived from a copyrighted work, follow DEC-01 (permission, rewrite, or a separate content licence).
- **Benefits:** legal clarity for the public package and app. A correct tarball.
- **Dependencies:** DEC-01.
- **Risks:** a rewrite is large and affects every card. Ids and shape stay the same.
- **Effort:** XS for the files. L–XL if the content needs rewriting.
- **Compatibility:** none for the files. A content rewrite does not change the API but changes the text.
- **Release:** patch (0.3.1) for the files. A content rewrite would be a minor release, flagged in the changelog.
- **App migration:** none.
- **Acceptance:** `npm pack` lists LICENSE. README states the licence and source of the content.
- **Done:** published, and DEC-01 recorded.

#### WI-02: Correctness and distribution fixes

- **Objective:** remove the verified public-API defects.
- **Findings:** TK-001, TK-005, TK-006.
- **Affected:** `packages/tarot-kit/src/helpers/draw.ts`, both `package.json`, `packages/tarot-kit-images/src/index.ts`.
- **Changes:**
  - `drawCardsFrom`: reject (DEC-02a) or clamp to zero (DEC-02b) any count that is not a non-negative integer. Use the same rule for `drawCards`.
  - `exports["."]` gains `"default": "./dist/index.js"`. tarot-kit also exports `"./package.json"`.
  - `hasImage` / `getImagePath` use `Object.hasOwn(imageMap, id)`.
  - Add tests for each change.
- **Benefits:** correct behaviour for computed counts (spreads). CommonJS and tooling compatibility. No function values typed as strings.
- **Dependencies:** DEC-02.
- **Risks:** throwing (DEC-02a) changes behaviour for callers that rely on clamping of invalid input. None are known.
- **Effort:** S.
- **Compatibility:** the export and `hasOwn` changes are non-breaking. Count validation is a patch if it clamps and a minor release if it throws.
- **Release:** images 0.2.2 (patch). Kit 0.3.1, or the throw goes into 0.4.0.
- **App migration:** none (V: the app passes no counts and only real ids).
- **Acceptance:** `drawCardsFrom(x, -1)`, `NaN` and `2.5` behave as decided. `require.resolve("@cometpisces/tarot-kit")` succeeds from a CJS script. `hasImage("constructor") === false`.
- **Done:** tests in CI, published, and the changelog entry written.

#### WI-03: Documentation corrections

- **Objective:** make the docs accurate and compile under `strict`.
- **Findings:** TK-015, TK-019 (docs part).
- **Changes:** fix the images README (aspect names, emoji, strict-safe examples, sizes, remove `import type {}`). In the kit README, document the data order, the id stability promise ("ids are stable; renames are breaking"), `zh` = Traditional Chinese (`zh-Hant`), and the behaviour for empty or over-length input.
- **Effort:** XS. **Release:** ships with the next patch (npm shows the README from the tarball). **Acceptance:** each example type-checks when pasted into a strict TS file.

#### WI-04: Test and artefact validation

- **Objective:** make CI catch API, export and packaging regressions.
- **Findings:** TK-018 (and TK-005 detection).
- **Changes:** add tests for invalid counts, unknown scopes, duplicate input, input that must stay unmutated, and the images API (including prototype keys). Add an export-surface snapshot (`Object.keys(await import(...))`). Add a **pack-and-consume smoke test** in CI: `pnpm pack` both packages, install them into a temporary fixture, then ESM-import, `require` and type-check. Optionally add `publint` and `@arethetypeswrong/cli` (new devDependencies, so DEC-08). Add an EN/ZH phrase-parity test as a reported, allowed failure until WI-14.
- **Dependencies:** WI-02 (to assert the fixes).
- **Effort:** S. **Release:** none. **Acceptance:** with WI-02 reverted, the smoke test fails on `require`. **Done:** CI green with the new jobs.

#### WI-05: Consolidate data validation

- **Objective:** one validation toolchain that checks the source data.
- **Findings:** TK-017, TK-008 (Python part).
- **Changes (if DEC-05 = consolidate):** port every Python rule into a Vitest schema test over `cards`. Add the rules it lacks: (suit, number) uniqueness, a 22/56 split, integers that are not booleans, slug equal to name, non-empty trimmed strings. Remove `tools/python`, `cards.generated.json`, `src/scripts/export-json.ts`, the `export:json` script and the two CI steps. Otherwise keep the Python tooling, but drop its `image` requirement.
- **Risks:** losing a Python consumer of the JSON. None was found; the app's Python tooling is for font subsetting.
- **Effort:** S. **Release:** none. **Acceptance:** each removed Python rule has a Vitest equivalent that fails on a crafted bad card.

#### WI-13: Release workflow

- **Objective:** traceable and repeatable releases.
- **Findings:** TK-016 (`AN:PKG-01`).
- **Changes (DEC-08):** Changesets (recommended) or manual `CHANGELOG.md` plus `git tag <pkg>@<version>`. Make `prepublishOnly` run the full check including typecheck. Optionally add a CI publish on tag with npm provenance. Backfill tags for 0.3.0 and 0.2.1 at `ed54fcc`.
- **Effort:** S. **Release:** none by itself. **Acceptance:** every published version has a tag and changelog entry, and the release steps are documented in `README.md`.

### Phase 2: API hardening (package; tarot-kit 0.4.0)

#### WI-06: Domain constants, guards and phrase helper

- **Objective:** give consumers runtime counterparts to the public types.
- **Findings:** TK-009, TK-011 (helper), TK-103, TK-104.
- **Changes:** add `SUITS` (in canonical order), `ARCANA`, `DECK_SCOPES`, `ORIENTATIONS`, `SUPPORTED_LANGUAGES`, `READING_ASPECT_KEYS` and `CONTEXT_KEYS` as `readonly … as const`, with the types derived from them. Add guards `isCardOrientation`, `isDeckScope`, `isSupportedLanguage`, `isMinorArcanaSuit`, and `getPhrases(text: LocalizedText | string, lang?) → string[]` (trimmed, empty items dropped).
- **Benefits:** removes four app duplications. Storage and URL validation become one-liners.
- **Effort:** S. **Compatibility:** additive. **Release:** minor (with 0.4.0) or 0.3.x if released alone.
- **Acceptance:** each type equals `(typeof CONST)[number]` (type test). Guards reject `"Upright"`, `null` and `"constructor"`.

#### WI-07: Immutability and API consistency

- **Objective:** make the outputs predictable and safe to share.
- **Findings:** TK-002, TK-007, TK-008 (removal), TK-010 (optional), TK-019 (tsconfig).
- **Changes:**
  - Deep-freeze `cards` at module load. Type it and `getAllCards()` as `readonly TarotCard[]`, and accept `readonly` inputs everywhere.
  - `getCardsByScope` always returns a new array. An unknown scope throws.
  - Add `getDeck({ cards?, scope?, shuffle?, random? })` and deprecate `getDeckByScope` (kept).
  - Use `SupportedLanguage` and `ArcanaType` in signatures. Make `shuffleCards` generic (`<T>(items: readonly T[]) => T[]`).
  - Make an empty list in `drawCardsFrom` consistent with `drawRandomCardFrom`.
  - Remove `image?` from `TarotCard` (DEC-04).
  - Make `validateUniqueCardIds` internal, or have it take a list.
  - Library tsconfig without Node types; a separate tsconfig for scripts.
  - Optional: a `CardId` literal union generated from the data.
- **Risks:** consumers that typed results as mutable `TarotCard[]` get type errors. In the app, `useState<TarotCard[]>` receives a copy from `getDeckByScope`, so it is unaffected (A).
- **Effort:** S (M with `CardId`). **Release:** **minor 0.4.0** (breaking in 0.x). **App migration:** a type check after the bump. No code change is expected.
- **Acceptance:** `Object.isFrozen(getAllCards()[0].meaning.upright)` is true. Type tests show that `.push` on `getAllCards()` fails to compile. Every changed signature is covered by a test.

#### WI-08: Configurable randomness

- **Objective:** deterministic tests, an "upright only" option and seeded replay later.
- **Findings:** TK-004 (`AN:DOM-04`, `AN:D-07`).
- **Changes:** add an optional `{ random?: () => number; reversedProbability?: number }` to `shuffleCards`, `getRandomOrientation` and the draw functions, with the default unchanged. Do not ship a seeded PRNG unless replay is approved. Document how to pass one.
- **Effort:** S. **Compatibility:** additive. **Release:** minor.
- **Acceptance:** with a fixed `random`, outputs are deterministic. `reversedProbability: 0` never yields reversed. Values outside `[0, 1]` throw.

### Phase 3: Arcana Nyx adoption (app-only; can start before Phase 2 where marked)

#### WI-09: Robust daily-draw persistence (app; no package dependency)

- **Findings:** TK-102. Extends `AN:DAT-01` (use that item's scope for history and versioning).
- **Changes:** `arcana-nyx/apps/web/src/lib/storage.ts`: store `{v: 1, date, cardId, orientation, deckScope}`. Restore only through `getCardById`. Reject unknown ids, invalid orientations and invalid scopes. Read and migrate the old `{date, card}` shape once.
- **Effort:** S. **Acceptance:** tests for a tampered id, a bad orientation, the legacy shape, and an unknown scope. **Done:** merged with tests and prettier/eslint clean.

#### WI-10: Replace duplicated domain logic (app)

- **Findings:** TK-103 to TK-107, TK-109.
- **Changes:**
  - _Before WI-06:_ use package types in `OrientationChip.tsx` and `glossary.ts`. Use Home counts that do not import the dataset. One image-prefix constant shared by `cardImages.ts` and the copy script. Prune stale files in the copy script. One localisation convention. Sort the library by a canonical suit order.
  - _After WI-06 is released:_ `DECK_SCOPES`, `SUPPORTED_LANGUAGES`, guards and `getPhrases` replace the app copies.
- **Effort:** S total. **Dependencies:** a package release containing WI-06 for the second part. **Acceptance:** `grep` finds no hand-written scope, language or orientation lists. UI output unchanged (tests and a manual check of both languages).

#### WI-11: Consumer contract test (app)

- **Findings:** TK-101 (`AN:TST-02`).
- **Changes:** one Vitest file that checks 78 cards, the 22/56 split, the exports the app uses, and that every `getCardImageUrl(id)` exists under `public/images/rider-waite` (the copy runs on postinstall).
- **Effort:** XS. **Acceptance:** fails if the package is replaced by a fixture missing one card.

#### WI-15: Co-development workflow (coordinated docs and CI)

- **Findings:** `AN:PKG-02`, `AN:D-01` (option C).
- **Changes:** in the arcana-nyx README, document `pnpm link` or a temporary `pnpm.overrides` with `link:../tarot-kit/packages/tarot-kit`. Add a CI step there that fails if any `link:`, `file:` or `workspace:` specifier or override is committed. Add a pointer in the tarot-kit README.
- **Effort:** XS. **Acceptance:** CI fails on a test branch with a committed link.

### Phase 4: Deck state for spreads (coordinated; tarot-kit 0.5.0)

#### WI-12: Deck-state module

- **Objective:** support both shuffle modes and incremental, duplicate-free draws.
- **Findings:** TK-003, TK-110 (`AN:DOM-02`, `AN:D-06`).
- **Affected:** a new `packages/tarot-kit/src/helpers/deck.ts`, its tests and README. Then the app's Daily Draw (optional) and the spread feature.
- **Changes:** the API in INTEGRATION_REVIEW §12 (`createDeck`, `drawAt`, `drawTop`, `shuffleRemaining` (mode 2), `reshuffleAll` (mode 1), `toDeckRecord`, `fromDeckRecord`). Pure and immutable, with injectable `random` from WI-08.
- **Benefits:** spreads, clarifiers and drawn/remaining counts with a tested no-duplicates guarantee. Serialisable state for saved readings.
- **Dependencies:** DEC-06. WI-02 (validation). WI-08 (RNG) for deterministic tests. Ideally WI-07 (readonly).
- **Risks:** designing ahead of the spread UX. Mitigation: build it with the first spread screen through WI-15 linking, and publish once that screen works.
- **Effort:** M (package), plus the app spread work in the AN roadmap (`AN:R5.1`).
- **Compatibility:** additive. **Release:** minor (0.5.0).
- **App migration:** optional for Daily Draw (it could hold a `DeckState` instead of `TarotCard[]`). Required for spreads.
- **Acceptance:** property tests over random operation sequences: `drawn ∪ remaining` equals the pool, no duplicate ids, `shuffleRemaining` preserves `drawn` exactly, `reshuffleAll` restores the full pool, an out-of-range index or empty deck throws, and `fromDeckRecord(toDeckRecord(d))` deep-equals `d`.
- **Done:** released, adopted by the first spread screen, and verified end to end in the app (draw 3, shuffle remaining, add a clarifier, and confirm no duplicates and correct counts).

### Phase 5: Content quality (package; depends on DEC-01)

#### WI-14: EN/ZH parity and keyword collisions

- **Findings:** TK-011 (data), TK-020 (`AN:CNT-02`).
- **Changes:** make the 33 phrase lists agree in item count (editorial) and decide whether the 4 shared core keywords should be distinct. If DEC-01 requires a rewrite, do this as part of it. Turn the WI-04 parity test into a blocking test.
- **Effort:** M (editorial). **Release:** patch or minor (data-only). **Acceptance:** the parity test passes, and keyword uniqueness is enforced or explicitly allow-listed.

---

## 6. Package and application dependencies

```mermaid
graph LR
  DEC01[DEC-01 content] --> WI01[WI-01 licence]
  DEC01 --> WI14[WI-14 content parity]
  DEC02[DEC-02 count semantics] --> WI02[WI-02 fixes]
  WI02 --> WI04[WI-04 tests + artefact]
  DEC08[DEC-08 release tooling] --> WI13[WI-13 release workflow]
  DEC05[DEC-05 validation] --> WI05[WI-05 consolidate]
  WI05 --> WI07
  WI02 --> WI07[WI-07 immutability, 0.4.0]
  DEC03[DEC-03] --> WI07
  DEC04[DEC-04] --> WI07
  WI06[WI-06 constants/guards] --> WI10[WI-10 app replace]
  WI08[WI-08 RNG] --> WI12[WI-12 deck state]
  WI02 --> WI12
  DEC06[DEC-06 shuffle semantics] --> WI12
  WI15[WI-15 link workflow] --> WI12
  WI12 --> SPREAD[AN:R5.1 spreads]
  WI09[WI-09 app storage]:::app
  WI11[WI-11 app contract test]:::app
  classDef app fill:#eef,stroke:#88a
```

WI-09, WI-11 and the first half of WI-10 have no package dependency and can
run in parallel with Phase 1.

---

## 7. Versioning and release implications

| Release                | Contents                                                                                   | Type (0.x semantics)        | App action                                                     |
| ---------------------- | ------------------------------------------------------------------------------------------ | --------------------------- | -------------------------------------------------------------- |
| tarot-kit-images 0.2.2 | `default` condition, `hasOwn`, README                                                      | patch                       | Optional bump. `^0.2.1` accepts it on the next lockfile update |
| tarot-kit 0.3.1        | `default` condition, `./package.json` export, LICENSE, README, count clamping (if DEC-02b) | patch                       | Optional bump                                                  |
| tarot-kit 0.4.0        | WI-06, WI-07, WI-08, plus count errors (if DEC-02a)                                        | **minor = breaking in 0.x** | Edit `^0.3.0` → `^0.4.0`, type-check, then WI-10 (part 2)      |
| tarot-kit 0.5.0        | WI-12 deck state                                                                           | minor (additive)            | Adopt with spreads                                             |
| 1.0.0 (proposal)       | After WI-12 is proven in production and DEC-01 is resolved                                 | major                       | Declares the API stable (DEC-10)                               |

Not every item needs a release. WI-04, WI-05, WI-13 and WI-15 change only
repositories and CI. WI-09, WI-10 (part 1) and WI-11 are app-only.

---

## 8. Coordinated implementation and adoption sequence

For each coordinated change (WI-06 → WI-10, and WI-12 → spreads):

1. **Implement in tarot-kit** on a branch, with tests (WI-04 harness).
2. **Validate locally against the app** through the WI-15 link (`pnpm link`
   or an override that is not committed). Run the app's `pnpm check` and a
   manual browser pass of the affected screens in both languages.
3. **Release the package:** changeset or changelog entry, version bump, the
   CI pack-and-consume smoke test, publish, tag (WI-13).
4. **Adopt in Arcana Nyx:** remove the link, bump the range, `pnpm install`,
   and commit the lockfile. The WI-15 CI guard confirms no link remains.
5. **End-to-end verification:** app CI including WI-11, and a manual check of
   Daily Draw, Library and (for WI-12) the spread flow.
6. **Close:** mark the WI done in this roadmap and note the published version.

---

## 9. Decisions requiring your approval

| ID     | Decision                                               | Options                                                                                        | Recommendation                                                                    | Blocks       |
| ------ | ------------------------------------------------------ | ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | ------------ |
| DEC-01 | Content provenance and licence (= `AN:D-02`)           | A original/licensed + NOTICE · B obtain permission · C rewrite · D deprecate the package       | Establish the facts first. Add the code LICENSE now regardless                    | WI-01, WI-14 |
| DEC-02 | Invalid `count` semantics                              | **a** throw `RangeError` (0.4.0) · **b** clamp negatives and NaN to 0, floor fractions (0.3.1) | **a**. Errors surface spread bugs. Ship in 0.4.0                                  | WI-02        |
| DEC-03 | Freeze data and use readonly types                     | Yes in 0.4.0 · No                                                                              | Yes                                                                               | WI-07        |
| DEC-04 | Remove `TarotCard.image?`                              | Remove in 0.4.0 · Deprecate only                                                               | Remove (no data uses it)                                                          | WI-07        |
| DEC-05 | Python validation tooling                              | Consolidate into Vitest and delete · Keep and fix                                              | Consolidate                                                                       | WI-05        |
| DEC-06 | Where deck state lives and its semantics (= `AN:D-06`) | Package (WI-12) vs app first · mode A/B/C per `AN:D-06`                                        | Package. Mode A (drawn set aside; "New reading" recombines). Offer both functions | WI-12        |
| DEC-07 | Phrase representation                                  | Keep `/` strings + `getPhrases` · Migrate to `string[]` (breaking, larger data change)         | Keep strings + helper                                                             | WI-06, WI-14 |
| DEC-08 | Release tooling                                        | Changesets · manual tags + CHANGELOG. Also: add `publint` / ATTW devDependencies?              | Changesets + smoke test. ATTW optional                                            | WI-13, WI-04 |
| DEC-09 | App version range policy                               | Exact pins · caret (current)                                                                   | Caret + lockfile is sufficient. Pin exactly only if you skip WI-11                | —            |
| DEC-10 | Target for 1.0.0                                       | After WI-12 + DEC-01 · later                                                                   | After WI-12 is used by a shipped spread and DEC-01 is resolved                    | —            |

Approval of any work item also authorises only that item's commits. Pushing,
tagging and publishing each need your explicit go-ahead at the time.

---

## 10. Deferred or rejected recommendations

| Item                                                           | Status   | Reason                                                                                                                                         |
| -------------------------------------------------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Move back to a monorepo                                        | Rejected | No demonstrated benefit. WI-15 removes most of the friction (`AN:D-01`)                                                                        |
| Dual CJS build                                                 | Rejected | A `default` condition is enough for `require(esm)` and tooling. A CJS build doubles the output for no known consumer                           |
| Use `drawRandomCard(From)` in Daily Draw                       | Rejected | The user chooses the card. Random draw would change the product                                                                                |
| Move UI labels (`glossary.ts`) into the package                | Rejected | They are product copy, not domain data                                                                                                         |
| Spread templates and reading schema in the package             | Deferred | One consumer and no stable layouts. Revisit after `AN:R5.1`                                                                                    |
| Language-split or lazy data entry points; `sideEffects: false` | Deferred | Measure after the app moves data rendering to the server (`AN:ARC-01`). Add `sideEffects: false` with WI-07 only if a bundle test shows a gain |
| WebP or AVIF images, a card back in the images package         | Deferred | Depends on the hosting and optimisation decision (`AN:D-08`). The card back is branding                                                        |
| Rename `zh` to `zh-Hant`                                       | Deferred | Breaking for every consumer. Documentation (WI-03) is enough                                                                                   |
| Quiz helpers, search API, more languages, alternative decks    | Deferred | Speculative. No current feature needs them                                                                                                     |
| Seeded PRNG shipped in the package                             | Deferred | WI-08 makes RNG injectable. Ship a PRNG only if replay of saved readings is approved                                                           |

---

## 11. Acceptance criteria and completion requirements

A work item is **done** when all of these hold:

1. Its acceptance criteria (§5) are met and covered by automated tests where
   they can be automated.
2. tarot-kit: `pnpm check` passes, plus the WI-04 pack-and-consume smoke
   test once it exists. Arcana Nyx: `pnpm check` passes.
3. Docs (README and changelog) reflect the change. API examples compile.
4. Package changes: the version and tag are published per §7 and §8. The
   artefact is verified by installing and importing it from a clean fixture.
5. Coordinated changes: the app adopts the published version (not a link),
   and the end-to-end check in §8 step 5 is recorded.
6. The finding ids it closes are marked as resolved in this roadmap.

**The audit as a whole is complete** when Phases 1 to 3 are done. At that
point every verified defect (TK-001, TK-002, TK-005, TK-006, TK-102) is fixed
and released, DEC-01 is resolved, and releases are tagged and artefact-checked.
Phases 4 and 5 follow the product schedule.
