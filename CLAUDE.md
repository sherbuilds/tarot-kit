# Working on tarot-kit

The single maintained roadmap and progress log is `docs/MASTER_ROADMAP.md`
in the Arcana Nyx repository (sherbuilds/arcana-nyx). Record batch results,
commits, PRs, releases and deployments there; do not keep a second tracker
here. `docs/audit/` holds point-in-time audit records: leave their findings
unchanged.

## Commands

```bash
pnpm install
pnpm check        # format, build, typecheck, tests (what CI runs)
pnpm export:json  # CI fails if tools/python/cards.generated.json is stale
```

## Workflow (approved 2026-12-29)

- Work in approved batches on feature branches. Validate before committing.
  Keep each package's changes in its own commit.
- Approved feature branches may be pushed, and pull requests opened after
  validation. Merging into `main` needs explicit approval.
- Never push directly to `main` unless specifically authorised.
- **npm publication, version bumps for release, and pushing tags each need
  separate explicit approval.**
- Record results in the roadmap's progress log (§14).

## Documentation is part of done (approved 2026-12-29)

The package READMEs (`packages/*/README.md`) and changelogs
(`packages/*/CHANGELOG.md`) are public documentation for npm and GitHub
users. A batch that changes any of the following is not done until the
affected README and changelog describe the change, in the same pull request:

- public APIs, exports, types or interfaces;
- functionality, or input and output behaviour;
- input validation or error handling;
- supported environments or module compatibility;
- installation, integration or configuration;
- deprecations or breaking changes.

This applies to all upcoming work (R2 constants and type guards,
localisation and phrase utilities, immutable data, modular exports, revised
input contracts, R3 deck state, spreads). Label planned behaviour as future
work; never document something unreleased as available. Keep READMEs concise
and consumer-focused, without Arcana Nyx-specific assumptions, and add no new
documentation files unless the README structure is demonstrably
insufficient. The root `README.md` gives the overview and links to the
package READMEs; keep them consistent.

Before every publication, check that each README and changelog matches the
exact version being released, and run its examples against the packed
tarball. Changelog entries carry the publication date (`release:check`
enforces it).

## Constraints

- Licensing and provenance are deferred: do not change licence files or
  licensing notices.
- Keep the existing card content. Only approved, targeted data corrections.
- Do not claim module-format support beyond what has been tested (README
  "Module format").
