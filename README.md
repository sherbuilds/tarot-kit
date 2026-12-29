# tarot-kit

Rider-Waite tarot data and images for building tarot apps, published to npm
as two packages:

| Package                                                      | What it holds                                                                                  |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| [`@cometpisces/tarot-kit`](packages/tarot-kit)               | All 78 cards with English and Traditional Chinese meanings, plus shuffling and drawing helpers |
| [`@cometpisces/tarot-kit-images`](packages/tarot-kit-images) | The 78 card images and a card id → filename map                                                |

## Development

```bash
pnpm install
pnpm check        # format, build, typecheck and test
pnpm export:json  # write tools/python/cards.generated.json from the card data
```

`tools/python` validates the exported card data (CI runs it on every push):

```bash
cd tools/python
python scripts/validate_cards.py
python -m pytest -q
```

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
Removed or Fixed. At release, that heading becomes `## <version> - <date>`.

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
- a changelog entry for the version being published;
- a version not yet on npm;
- no existing tag.

Add `--keep` to either check to inspect the fixture.

**Checklist** (per release):

1. Scope approved; all changes merged to `main` with CI green.
2. On a release branch, bump `version`, and turn `## Unreleased` into
   `## <version> - <date>` for each package being released. Merge it.
3. Consumer check: install the packed tarballs in an Arcana Nyx worktree
   (`pnpm add ./<tarball>` in `apps/web`, not committed) and run its
   `pnpm check`, `pnpm build` and `pnpm test:e2e`.
4. With publication approved: from `main`, in each package folder, run
   `pnpm publish` (its `prepublishOnly` runs the build, typecheck, tests and
   `release:check`). Use `pnpm publish`, not `npm publish`, so `workspace:`
   specifiers are replaced.
5. Tag and push: `git tag tarot-kit@<version> && git push origin tarot-kit@<version>`.
6. Record the release in the master roadmap. Arcana Nyx adopts it in its own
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
