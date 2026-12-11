import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { getEffectiveDateString, isOfferActive } from "./offerDate.ts";

const sampleOffer = {
  enabled: true,
  code: "BREW15",
  bannerText: "Flat 15% off with code BREW15",
  subtext: "Orders above ₹499",
  startDate: "2026-12-01",
  endDate: "2026-12-31",
};

describe("offerDate utilities", () => {
  it("uses valid ?previewDate=YYYY-MM-DD when provided", () => {
    const resolved = getEffectiveDateString("?previewDate=2026-12-15", new Date("2026-12-11T10:00:00"));
    assert.equal(resolved, "2026-12-15");
  });

  it("falls back safely when ?previewDate is malformed", () => {
    const resolved = getEffectiveDateString("?previewDate=invalid-date", new Date("2026-12-11T10:00:00"));
    assert.equal(resolved, "2026-12-11");
  });

  it("activates inside inclusive start/end range and hides outside", () => {
    assert.equal(isOfferActive(sampleOffer, "2026-12-01"), true);
    assert.equal(isOfferActive(sampleOffer, "2026-12-31"), true);
    assert.equal(isOfferActive(sampleOffer, "2026-11-30"), false);
    assert.equal(isOfferActive(sampleOffer, "2027-01-01"), false);
  });

  it("hides when disabled or missing dates", () => {
    assert.equal(isOfferActive({ ...sampleOffer, enabled: false }, "2026-12-11"), false);
    assert.equal(isOfferActive({ ...sampleOffer, startDate: "" }, "2026-12-11"), false);
  });
});
