import { readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  getAllImagePaths,
  getImagePath,
  hasImage,
  imageMap,
} from "../src/index.js";

const imagesDir = join(dirname(fileURLToPath(import.meta.url)), "../images");
const imageFiles = readdirSync(imagesDir).filter((f) => f.endsWith(".png"));

describe("image map", () => {
  it("maps 78 cards to 78 distinct files", () => {
    const files = Object.values(imageMap);
    expect(Object.keys(imageMap)).toHaveLength(78);
    expect(new Set(files).size).toBe(78);
    expect(getAllImagePaths()).toEqual(files);
  });

  it("matches the shipped image files exactly", () => {
    expect([...Object.values(imageMap)].sort()).toEqual([...imageFiles].sort());
  });
});

describe("lookups", () => {
  it("finds valid card ids", () => {
    expect(getImagePath("the-fool")).toBe("00-TheFool.png");
    expect(getImagePath("king-of-wands")).toBe("Wands14.png");
    expect(hasImage("the-fool")).toBe(true);
  });

  it("rejects unknown ids", () => {
    for (const id of ["", "not-a-card", "The-Fool", "the fool"]) {
      expect(getImagePath(id)).toBeUndefined();
      expect(hasImage(id)).toBe(false);
    }
  });

  it("ignores inherited object properties", () => {
    for (const id of [
      "toString",
      "constructor",
      "hasOwnProperty",
      "valueOf",
      "__proto__",
      "isPrototypeOf",
    ]) {
      expect(getImagePath(id), id).toBeUndefined();
      expect(hasImage(id), id).toBe(false);
    }
  });
});
