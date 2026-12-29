# Working on tarot-kit

The development plan, batches and progress log live in the Arcana Nyx
repository: `docs/MASTER_ROADMAP.md` in sherbuilds/arcana-nyx. Audit context
is in `docs/audit/`.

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

## Constraints

- Licensing and provenance are deferred: do not change licence files or
  licensing notices.
- Keep the existing card content. Only approved, targeted data corrections.
- Do not claim module-format support beyond what has been tested (README
  "Module format").
