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

## Publishing

1. Bump `version` in the package's `package.json`.
2. From the package folder, run `pnpm publish`. It builds and tests first.
   Use `pnpm publish` rather than `npm publish`, so `workspace:*`
   dependencies are replaced with real versions.
