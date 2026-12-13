const test = require("node:test");
const assert = require("node:assert/strict");
const { safeTokenEqual } = require("../auth/security");

test("accepts an identical non-empty CSRF token", () => {
  assert.equal(safeTokenEqual("a".repeat(64), "a".repeat(64)), true);
});

test("rejects a token with different contents", () => {
  assert.equal(safeTokenEqual("a".repeat(64), "b".repeat(64)), false);
});

test("rejects different-length tokens without throwing", () => {
  assert.equal(safeTokenEqual("short", "a".repeat(64)), false);
});

test("rejects missing, empty, or non-string tokens", () => {
  assert.equal(safeTokenEqual(undefined, "expected"), false);
  assert.equal(safeTokenEqual("", ""), false);
  assert.equal(safeTokenEqual(123, "123"), false);
});
