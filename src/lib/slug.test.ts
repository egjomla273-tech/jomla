import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { slugify } from "./slug";

describe("slugify", () => {
  test("transliterates Arabic product names", () => {
    assert.equal(slugify("باليت ظلال ناعم"), "balyt-zlal-naam");
  });

  test("normalizes latin text, spaces and punctuation", () => {
    assert.equal(slugify("  Soft  Shadow — Palette!  "), "soft-shadow-palette");
  });

  test("removes diacritics and Arabic digits", () => {
    assert.equal(slugify("عطر ١٢٣"), "atr-123");
  });

  test("falls back for unsupported-only input", () => {
    assert.equal(slugify("!!!"), "product");
    assert.equal(slugify("!!!", "category"), "category");
  });
});
