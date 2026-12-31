import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  addDaysIsoDate,
  dateRangesOverlap,
  isValidIsoDate,
  nightsBetween,
  validateStayWindow,
} from "../src/lib/lodging-rules";

describe("Hotel Jatra lodging rules", () => {
  const fixedNow = new Date("2026-12-31T06:00:00Z"); // 2026-12-31 11:30 IST

  it("validates calendar ISO dates accurately", () => {
    assert.equal(isValidIsoDate("2026-12-31"), true);
    assert.equal(isValidIsoDate("2027-02-29"), false);
    assert.equal(isValidIsoDate("31-12-2026"), false);
  });

  it("calculates stay nights and rejects invalid/past stays", () => {
    assert.equal(nightsBetween("2027-01-01", "2027-01-04"), 3);
    assert.equal(validateStayWindow("2026-12-30", "2027-01-01", fixedNow).ok, false);
    assert.equal(validateStayWindow("2027-01-02", "2027-01-02", fixedNow).ok, false);
    assert.equal(validateStayWindow("2027-01-01", "2027-01-20", fixedNow).ok, false);
  });

  it("enforces the 90-day advance limit and accepts valid stays", () => {
    const okStay = validateStayWindow("2027-01-05", "2027-01-07", fixedNow);
    assert.equal(okStay.ok, true);
    if (okStay.ok) assert.equal(okStay.nights, 2);

    const tooFar = addDaysIsoDate("2026-12-31", 95);
    assert.equal(validateStayWindow(tooFar, addDaysIsoDate(tooFar, 1), fixedNow).ok, false);
  });

  it("treats stay intervals as half-open so checkout and next check-in can share a day", () => {
    assert.equal(dateRangesOverlap("2027-01-01", "2027-01-03", "2027-01-03", "2027-01-05"), false);
    assert.equal(dateRangesOverlap("2027-01-01", "2027-01-04", "2027-01-03", "2027-01-05"), true);
  });
});
