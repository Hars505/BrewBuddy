import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { clampProgress, computeSteepHours } from "./scrollProgress.ts";

describe("scrollProgress utilities", () => {
  it("clamps scroll progress cleanly between 0 and 1", () => {
    assert.equal(clampProgress(-50, 1000), 0);
    assert.equal(clampProgress(500, 1000), 0.5);
    assert.equal(clampProgress(1400, 1000), 1);
    assert.equal(clampProgress(100, 0), 0);
  });

  it("maps progress 0..1 to 0..16 steep hours", () => {
    assert.equal(computeSteepHours(0), 0);
    assert.equal(computeSteepHours(0.5), 8);
    assert.equal(computeSteepHours(1), 16);
  });
});
