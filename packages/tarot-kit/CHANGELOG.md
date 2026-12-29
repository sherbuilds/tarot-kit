# Changelog

All notable changes to `@cometpisces/tarot-kit`. The format is described in
the repository README ("Releasing").

## Unreleased

Planned as 0.3.1.

### Fixed

- `drawCards` and `drawCardsFrom` throw a `RangeError` for a negative,
  fractional, `NaN`, infinite or non-number count. Before, these returned
  unpredictable results (for example 77 cards for `-1`). A count of `0`
  returns `[]`.

### Added

- `exports` has a `default` condition and exposes `./package.json`, so
  `require.resolve` works, and `require()` works on Node.js versions that can
  load ES modules with `require()` (tested: 22.24 and 24.13). The package
  stays ESM-only.

### Deprecated

- Over-length draw counts are still clamped to the deck size. From 0.4.0 they
  will throw a `RangeError`: compare the count with the deck length before
  drawing.

## 0.3.0 - 2026-12-23

Published before this changelog was kept. Earlier versions: 0.2.0, 0.1.2,
0.1.1 and 0.1.0 (all 2026-05-24). See the git history for details.
