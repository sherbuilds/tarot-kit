# Changelog

All notable changes to `@cometpisces/tarot-kit-images`. The format is
described in the repository README ("Releasing").

## Unreleased

Planned as 0.2.2.

### Fixed

- `hasImage` and `getImagePath` only accept the package's own card ids.
  Inherited object property names such as `"toString"` or `"constructor"`
  now return `false` and `undefined`.

### Added

- `exports["."]` has a `default` condition, so `require()` works on Node.js
  versions that can load ES modules with `require()` (tested: 22.24 and
  24.13). The package stays ESM-only.

## 0.2.1 - 2026-12-23

Published before this changelog was kept. Earlier versions: 0.2.0 and 0.1.0
(both 2026-05-24). See the git history for details.
