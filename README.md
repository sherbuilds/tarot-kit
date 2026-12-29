# tarot-kit

Rider-Waite tarot card data and images for building tarot applications,
published to npm as two independent packages:

| Package                                                                                        | Responsibility                                                                                                                                                               | Docs                                          |
| ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| [`@cometpisces/tarot-kit`](https://www.npmjs.com/package/@cometpisces/tarot-kit)               | The 78 cards with English and Traditional Chinese texts (meanings, reading aspects, contextual meanings), and stateless helpers for lookup, filtering, shuffling and drawing | [README](packages/tarot-kit/README.md)        |
| [`@cometpisces/tarot-kit-images`](https://www.npmjs.com/package/@cometpisces/tarot-kit-images) | The 78 card images (PNG) and a card id → file name map with lookup helpers                                                                                                   | [README](packages/tarot-kit-images/README.md) |

The two packages share the same card ids (such as `"the-fool"`), but neither
depends on the other: they are installed, versioned and released
separately.

## Which package to install

| You need                                   | Install                                                      |
| ------------------------------------------ | ------------------------------------------------------------ |
| Card data, meanings, shuffling and drawing | `@cometpisces/tarot-kit`                                     |
| Card images for card ids you already have  | `@cometpisces/tarot-kit-images`                              |
| Both: draw cards and show their images     | `@cometpisces/tarot-kit` and `@cometpisces/tarot-kit-images` |

```bash
npm install @cometpisces/tarot-kit @cometpisces/tarot-kit-images
```

```ts
import { drawRandomCard, getCardMeaning } from "@cometpisces/tarot-kit";
import { getImagePath } from "@cometpisces/tarot-kit-images";

const drawn = drawRandomCard();
drawn.card.name.en; // e.g. "The Star"
drawn.orientation; // "upright" or "reversed"
getCardMeaning(drawn, "zh"); // the meaning in Traditional Chinese
getImagePath(drawn.card.id); // e.g. "17-TheStar.png"
```

Both packages are ESM-only, include TypeScript declarations, and have no
runtime dependencies. Each package README lists the tested Node.js and
TypeScript environments, including how `require()` behaves.

## Development

```bash
pnpm install
pnpm check            # format, build, typecheck and unit tests
pnpm check:packages   # pack both packages and test the tarballs as a consumer
pnpm export:json      # write tools/python/cards.generated.json from the card data
```

`tools/python` validates the exported card data (CI runs it on every push):

```bash
cd tools/python
python scripts/validate_cards.py
python -m pytest -q
```

A change to a package's public behaviour (exports, types, input validation,
errors, supported environments, deprecations) updates that package's README
and changelog in the same pull request.

## Releasing

Releases are manual and lightweight: two packages, one changelog each, one
tag per published version. Publishing needs the maintainer's explicit
go-ahead; the plan and the release log live in the Arcana Nyx repository
(`docs/MASTER_ROADMAP.md`).

**Versioning.** Semantic versioning. While a package is 0.x, a patch
(0.x.**y**) holds fixes and additive changes only, and a minor (0.**x**.0)
may hold breaking changes, which the changelog lists with migration notes.
The two packages are versioned independently and neither depends on the
other at runtime.

**Changelog.** Each package has a `CHANGELOG.md`. Changes are added under
`## Unreleased` as they merge, grouped as Added, Changed, Deprecated,
Removed or Fixed. At release, that heading becomes `## <version> - <date>`,
where the date is the day of publication: `release:check` fails if it is
not today's date.

**Documentation.** Each package README describes the version it ships with.
It is updated together with the change it describes, and checked against
the release before publishing.

**Tags.** One tag per published version, named after the unscoped package:
`tarot-kit@0.3.1`, `tarot-kit-images@0.2.2`. Tags are created on the
commit that was published, and pushed after `pnpm publish` succeeds.

**Validation.**

```bash
pnpm check            # format, build, typecheck, unit tests
pnpm check:packages   # pack both packages and check the tarballs (CI, every PR)
pnpm release:check    # the same, plus release rules (run by prepublishOnly)
```

`check:packages` packs each package and installs both tarballs together in a
temporary folder outside the repository. It then checks:

- tarball contents and every `exports` target;
- ESM imports and the expected named exports;
- `require.resolve`, and `require()` as documented under "Module format";
- strict TypeScript checks (bundler, nodenext ESM and CJS);
- the 78 cards and the image map against the installed images (PNG,
  uniform size);
- versions and changelog entries.

`release:check` also requires:

- a clean working tree;
- a changelog entry for the version being published, dated today;
- a version not yet on npm;
- no existing tag.

Add `--keep` to either check to inspect the fixture.

**Checklist** (per release):

1. Scope approved; all changes merged to `main` with CI green.
2. On a release branch, bump `version`, turn `## Unreleased` into
   `## <version> - <date>` for each package being released, and check that
   each README matches the release. Merge it.
3. Consumer check: in an Arcana Nyx worktree (not committed), point the
   packages at the packed tarballs with `pnpm.overrides` in the root
   `package.json` (`"@cometpisces/tarot-kit": "file:<tarball>"`), which keeps
   the app's own version ranges, then run `pnpm install`, `pnpm check`,
   `pnpm build` and `pnpm test:e2e`. (`pnpm add <tarball>` replaces the
   ranges with file paths, so the app's version-range tests fail by design.)
4. With publication approved: if the publication day differs from the
   changelog date, update the date on a branch and merge it first. Then,
   from `main`, in each package folder, run
   `pnpm publish` (its `prepublishOnly` runs the build, typecheck, tests and
   `release:check`). Use `pnpm publish`, not `npm publish`, so `workspace:`
   specifiers are replaced.
5. Check the published package: install it from npm in an empty folder and
   compare it with the tarball that was checked.
6. Tag the published commit and push the tag:
   `git tag tarot-kit@<version> && git push origin tarot-kit@<version>`.
   Never tag a version that did not publish.
7. Record the release in the master roadmap. Arcana Nyx adopts it in its own
   PR.

**When something fails.**

- If a check fails before publishing, do not publish: fix it on a branch and
  start again from step 1.
- If `pnpm publish` fails part-way, check `npm view <package> versions`.
  - If the version is not listed, fix the problem and publish again.
  - If it is listed, treat it as published: tag it, and fix forward.
- If a published version is broken, publish a fixed patch. Deprecating the
  broken version (`npm deprecate`) needs the same approval as publishing.
  Never reuse a version number.
