#!/usr/bin/env node
// Packs both packages and checks the tarballs as a consumer would receive
// them: contents, entry points, a clean install outside the repository, ESM
// imports, documented require() behaviour, TypeScript declarations, image
// files and the image map, and version and changelog consistency.
//
//   node tools/release/check-packages.mjs            # every PR (CI)
//   node tools/release/check-packages.mjs --release [--package <name>]
//       before publishing. The package being published is taken from
//       --package or, inside `pnpm publish`, from npm_package_name; without
//       either, every package whose version is not yet on npm is a target.
//   add --keep to leave the temporary fixture on disk for inspection
//
// Exits 1 and lists every failure if any check fails. Needs only the
// repository's own dev dependencies, plus npm and tar on the PATH.

import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const args = new Set(process.argv.slice(2));
const RELEASE = args.has("--release");
const argv = process.argv.slice(2);
const packageArg = argv.includes("--package")
  ? argv[argv.indexOf("--package") + 1]
  : undefined;
const KEEP = args.has("--keep");

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
// `pnpm release:check` at the root sets npm_package_name to the monorepo's own
// name, which is not a package: ignore it there so every unpublished package
// becomes a target.
const rootName = JSON.parse(
  readFileSync(join(root, "package.json"), "utf8"),
).name;
const envTarget = process.env.npm_package_name;
const releaseTarget =
  packageArg ?? (envTarget && envTarget !== rootName ? envTarget : undefined);
const tsc = createRequire(
  join(root, "packages/tarot-kit/package.json"),
).resolve("typescript/bin/tsc");

const CARD_COUNT = 78;

const localDate = (date) =>
  [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");

// Named exports consumers rely on. Removing one is a breaking change: update
// this list only together with a changelog entry and the right version bump.
const EXPECTED_EXPORTS = {
  "@cometpisces/tarot-kit": [
    "cards",
    "drawCards",
    "drawCardsFrom",
    "drawRandomCard",
    "drawRandomCardFrom",
    "getAllCards",
    "getCardById",
    "getCardMeaning",
    "getCardsByArcana",
    "getCardsByScope",
    "getDeckByScope",
    "getLocalizedText",
    "getRandomOrientation",
    "shuffleCards",
    "validateUniqueCardIds",
  ],
  "@cometpisces/tarot-kit-images": [
    "getAllImagePaths",
    "getImagePath",
    "hasImage",
    "imageMap",
  ],
};

const packages = [
  {
    dir: "packages/tarot-kit",
    tagPrefix: "tarot-kit",
    required: ["package.json", "README.md", "dist/index.js", "dist/index.d.ts"],
    forbidden: [
      /^src\//,
      /^test\//,
      /^dist\/scripts\//,
      /tsconfig/,
      /\.tsbuildinfo$/,
      /\.DS_Store$/,
    ],
  },
  {
    dir: "packages/tarot-kit-images",
    tagPrefix: "tarot-kit-images",
    required: [
      "package.json",
      "README.md",
      "LICENSE.md",
      "dist/index.js",
      "dist/index.d.ts",
    ],
    forbidden: [
      /^src\//,
      /^test\//,
      /tsconfig/,
      /\.tsbuildinfo$/,
      /\.DS_Store$/,
    ],
  },
];

const failures = [];
const releaseTargets = [];
const passes = [];
const check = (ok, message) => (ok ? passes : failures).push(message);
// Inside `pnpm publish` (prepublishOnly), the package manager exports its
// options as npm_config_* variables, such as npm_config_dry_run for
// `--dry-run`. Child commands must not inherit them: the consumer install
// would otherwise run with those options (and install nothing). Settings in
// .npmrc files still apply.
const childEnv = Object.fromEntries(
  Object.entries(process.env).filter(([key]) => !/^npm_config_/i.test(key)),
);
const run = (cmd, argv, opts = {}) =>
  execFileSync(cmd, argv, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    env: childEnv,
    ...opts,
  });

const work = mkdtempSync(join(tmpdir(), "tarot-kit-artefacts-"));
const packDir = join(work, "packs");
const fixture = join(work, "consumer");
mkdirSync(packDir);
mkdirSync(fixture);

try {
  console.log(`Node ${process.version}. Working in ${work}`);
  run("pnpm", ["-r", "build"], { cwd: root });

  // 1. Pack, then inspect each tarball.
  const tarballs = [];
  for (const pkg of packages) {
    const source = JSON.parse(
      readFileSync(join(root, pkg.dir, "package.json"), "utf8"),
    );
    pkg.name = source.name;
    pkg.version = source.version;
    const label = `${pkg.name}@${pkg.version}`;

    check(
      /^\d+\.\d+\.\d+$/.test(pkg.version),
      `${label}: version is plain semver`,
    );

    run("pnpm", ["pack", "--pack-destination", packDir], {
      cwd: join(root, pkg.dir),
    });
    const file = readdirSync(packDir).find(
      (f) =>
        f.endsWith(`-${pkg.version}.tgz`) &&
        f.startsWith(pkg.name.replace("@", "").replace("/", "-")),
    );
    check(!!file, `${label}: tarball created`);
    if (!file) continue;
    pkg.tarball = join(packDir, file);
    tarballs.push(pkg.tarball);

    const entries = run("tar", ["-tzf", pkg.tarball])
      .split("\n")
      .filter(Boolean)
      .map((e) => e.replace(/^package\//, ""));
    const has = (p) => entries.includes(p);
    for (const req of pkg.required)
      check(has(req), `${label}: tarball contains ${req}`);
    for (const pattern of pkg.forbidden) {
      const bad = entries.filter((e) => pattern.test(e));
      check(
        bad.length === 0,
        `${label}: tarball has no ${pattern} files${bad.length ? ` (found ${bad.slice(0, 3).join(", ")})` : ""}`,
      );
    }

    const packed = JSON.parse(
      run("tar", ["-xzOf", pkg.tarball, "package/package.json"]),
    );
    check(
      packed.version === pkg.version,
      `${label}: packed version matches source`,
    );
    check(
      !JSON.stringify(packed).includes("workspace:"),
      `${label}: packed manifest has no workspace: specifiers`,
    );

    // Every concrete export target, plus main and types, is in the tarball.
    const targets = new Set([packed.main, packed.types].filter(Boolean));
    for (const [key, value] of Object.entries(packed.exports ?? {})) {
      if (key.includes("*")) continue;
      const values = typeof value === "string" ? [value] : Object.values(value);
      values.forEach((v) => targets.add(v));
      if (typeof value === "object") {
        check(
          "default" in value,
          `${label}: exports["${key}"] has a default condition`,
        );
      }
    }
    for (const t of targets)
      check(
        has(t.replace(/^\.\//, "")),
        `${label}: export target ${t} is packed`,
      );
    check(
      "./package.json" in (packed.exports ?? {}),
      `${label}: exports ./package.json`,
    );

    if (pkg.dir.endsWith("images")) {
      const pngs = entries.filter((e) => /^images\/[^/]+\.png$/.test(e));
      check(
        pngs.length === CARD_COUNT,
        `${label}: tarball has ${CARD_COUNT} card images (found ${pngs.length})`,
      );
    }

    // Version and changelog consistency.
    const changelogPath = join(root, pkg.dir, "CHANGELOG.md");
    const changelog = existsSync(changelogPath)
      ? readFileSync(changelogPath, "utf8")
      : "";
    check(!!changelog, `${label}: CHANGELOG.md exists`);
    const headings = [...changelog.matchAll(/^## (\S+)/gm)].map((m) => m[1]);
    if (RELEASE) {
      let published = [];
      try {
        published = JSON.parse(
          run("npm", ["view", pkg.name, "versions", "--json"]),
        );
      } catch (error) {
        failures.push(
          `${label}: could not read published versions from npm (${error.message.split("\n")[0]})`,
        );
      }
      const isTarget = releaseTarget
        ? releaseTarget === pkg.name
        : !published.includes(pkg.version);
      if (isTarget) {
        releaseTargets.push(label);
        check(
          headings[0] === pkg.version,
          `${label}: CHANGELOG's first entry is ${pkg.version} (found ${headings[0] ?? "none"})`,
        );
        // The entry is dated with the publication day (local date of the
        // machine publishing). Publishing on another day than the one in the
        // changelog fails here: update the date on a branch first.
        const today = localDate(new Date());
        const version = pkg.version.replace(/[.+]/g, "\\$&");
        const dated = changelog.match(
          new RegExp(`^## ${version} - (\\d{4}-\\d{2}-\\d{2})\\s*$`, "m"),
        )?.[1];
        check(
          dated === today,
          `${label}: CHANGELOG entry is dated today, ${today} (found ${dated ?? "no date"})`,
        );
        check(
          !published.includes(pkg.version),
          `${label}: version is not already published`,
        );
        const tag = `${pkg.tagPrefix}@${pkg.version}`;
        const tags = run("git", ["tag", "--list", tag], { cwd: root }).trim();
        check(tags === "", `${label}: tag ${tag} does not exist yet`);
      } else {
        check(
          headings[0] === "Unreleased" || headings[0] === pkg.version,
          `${label}: not being released; CHANGELOG starts with "Unreleased" or ${pkg.version}`,
        );
      }
    } else {
      check(
        headings[0] === "Unreleased" || headings[0] === pkg.version,
        `${label}: CHANGELOG starts with "Unreleased" or ${pkg.version} (found ${headings[0] ?? "none"})`,
      );
      check(
        headings.includes(pkg.version) || headings[0] === "Unreleased",
        `${label}: current version has a changelog entry or is pending release`,
      );
    }
  }

  if (RELEASE) {
    check(
      releaseTargets.length > 0,
      `release: at least one package to release${releaseTarget ? ` (${releaseTarget})` : ""}`,
    );
    const dirty = run("git", ["status", "--porcelain"], { cwd: root }).trim();
    check(dirty === "", "release: working tree is clean");
  }

  // 2. Clean install of both tarballs, outside the repository.
  writeFileSync(
    join(fixture, "package.json"),
    JSON.stringify({ name: "consumer", private: true, type: "module" }),
  );
  run(
    "npm",
    ["install", "--no-audit", "--no-fund", "--no-package-lock", ...tarballs],
    { cwd: fixture },
  );
  passes.push(
    "consumer: both tarballs install together outside the repository",
  );

  // 3. Runtime checks in the consumer (ESM, require, images).
  writeFileSync(
    join(fixture, "runtime.mjs"),
    `
import { createRequire } from "node:module";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const expected = ${JSON.stringify(EXPECTED_EXPORTS)};
const results = [];
const check = (ok, message) => results.push([!!ok, message]);
const require = createRequire(import.meta.url);

const kit = await import("@cometpisces/tarot-kit");
const images = await import("@cometpisces/tarot-kit-images");
for (const [name, mod] of [["@cometpisces/tarot-kit", kit], ["@cometpisces/tarot-kit-images", images]]) {
  const missing = expected[name].filter((e) => !(e in mod));
  check(missing.length === 0, name + ": ESM import exposes the expected exports" + (missing.length ? " (missing " + missing.join(", ") + ")" : ""));
  for (const spec of [name, name + "/package.json"]) {
    let ok = true; try { require.resolve(spec); } catch { ok = false; }
    check(ok, "require.resolve(" + JSON.stringify(spec) + ")");
  }
  // Documented: require() works where Node can require ES modules, and fails otherwise.
  let outcome;
  try { require(name); outcome = "loaded"; } catch (e) { outcome = e.code ?? e.name; }
  const supported = !!process.features.require_module;
  check(supported ? outcome === "loaded" : outcome === "ERR_REQUIRE_ESM",
    name + ": require() " + outcome + (supported ? " (require(esm) supported)" : " (require(esm) unsupported, as documented)"));
}

const cards = kit.getAllCards();
check(cards.length === ${CARD_COUNT}, "kit: " + cards.length + " cards");
check(new Set(cards.map((c) => c.id)).size === cards.length, "kit: card ids are unique");
let threw = false; try { kit.drawCards(-1); } catch (e) { threw = e instanceof RangeError; }
check(threw, "kit: drawCards(-1) throws RangeError (0.3.1 contract)");

const imagesDir = join(dirname(require.resolve("@cometpisces/tarot-kit-images/package.json")), "images");
const files = readdirSync(imagesDir).filter((f) => f.endsWith(".png")).sort();
const mapped = Object.values(images.imageMap).sort();
check(JSON.stringify(files) === JSON.stringify(mapped), "images: image map matches the installed files exactly");
const unmapped = cards.filter((c) => !images.hasImage(c.id) || !existsSync(join(imagesDir, images.getImagePath(c.id))));
check(unmapped.length === 0, "images: every card id resolves to an installed image" + (unmapped.length ? " (missing " + unmapped.map((c) => c.id).join(", ") + ")" : ""));
check(images.hasImage("toString") === false, "images: inherited keys are not card ids");
const sizes = new Set();
let badPng = [];
for (const f of files) {
  const b = readFileSync(join(imagesDir, f));
  if (b.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a") { badPng.push(f); continue; }
  sizes.add(b.readUInt32BE(16) + "x" + b.readUInt32BE(20));
}
check(badPng.length === 0, "images: every file is a PNG" + (badPng.length ? " (bad: " + badPng.join(", ") + ")" : ""));
check(sizes.size === 1, "images: uniform dimensions (" + [...sizes].join(", ") + ")");
try {
  require.resolve("@cometpisces/tarot-kit-images/images/" + files[0]);
  check(true, "images: image files resolve through the ./images/* export");
} catch { check(false, "images: image files resolve through the ./images/* export"); }
console.log(JSON.stringify(results));
`,
  );
  const runtime = JSON.parse(
    run(process.execPath, ["runtime.mjs"], { cwd: fixture })
      .trim()
      .split("\n")
      .pop(),
  );
  for (const [ok, message] of runtime) check(ok, `consumer: ${message}`);

  // 4. TypeScript declarations, resolved from the installed packages.
  const typeSource = `import { drawCards, getAllCards, type DrawnCard, type TarotCard } from "@cometpisces/tarot-kit";
import { getImagePath, hasImage } from "@cometpisces/tarot-kit-images";
const all: TarotCard[] = getAllCards();
const drawn: DrawnCard[] = drawCards(1);
const path: string | undefined = getImagePath(drawn[0].card.id);
const ok: boolean = hasImage(all[0].id);
export { path, ok };
`;
  writeFileSync(join(fixture, "bundler.ts"), typeSource);
  writeFileSync(join(fixture, "esm.mts"), typeSource);
  writeFileSync(
    join(fixture, "cjs.cts"),
    `import kit = require("@cometpisces/tarot-kit");
import images = require("@cometpisces/tarot-kit-images");
const drawn: kit.DrawnCard[] = kit.drawCards(1);
export const path: string | undefined = images.getImagePath(drawn[0].card.id);
`,
  );
  const tsModes = [
    ["bundler", "esnext", "bundler.ts"],
    ["nodenext", "nodenext", "esm.mts"],
    ["nodenext", "nodenext", "cjs.cts"],
  ];
  for (const [resolution, module, file] of tsModes) {
    let output = "";
    try {
      run(
        process.execPath,
        [
          tsc,
          "--noEmit",
          "--strict",
          "--skipLibCheck",
          "false",
          "--target",
          "es2022",
          "--moduleResolution",
          resolution,
          "--module",
          module,
          file,
        ],
        { cwd: fixture },
      );
    } catch (error) {
      output = `${error.stdout ?? ""}${error.stderr ?? ""}`
        .trim()
        .split("\n")[0];
    }
    check(
      output === "",
      `types: ${file} type-checks with moduleResolution ${resolution}${output ? ` (${output})` : ""}`,
    );
  }
} catch (error) {
  failures.push(
    `unexpected error: ${error.message.split("\n")[0]}${error.stderr ? `\n${error.stderr}` : ""}`,
  );
} finally {
  if (!KEEP) rmSync(work, { recursive: true, force: true });
}

for (const p of passes) console.log(`  ok    ${p}`);
for (const f of failures) console.log(`  FAIL  ${f}`);
console.log(
  `\n${passes.length} passed, ${failures.length} failed${RELEASE ? " (release mode)" : ""}${KEEP ? `. Fixture kept at ${work}` : ""}`,
);
process.exitCode = failures.length ? 1 : 0;
