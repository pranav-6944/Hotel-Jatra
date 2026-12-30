import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  deriveTableLiveStatus,
  intervalsOverlap,
  isReservationExpired,
  normalizeIndianPhone,
  validateBookingWindow,
} from "../src/lib/booking-rules";

const POLICY = { maxAdvanceHours: 24, slotDurationMin: 90, gracePeriodMin: 20 };

describe("Hotel Jatra booking rules", () => {
  it("normalizes valid Indian mobile numbers and rejects invalid ones", () => {
    assert.equal(normalizeIndianPhone("9876543210"), "9876543210");
    assert.equal(normalizeIndianPhone("+91 98765-43210"), "9876543210");
    assert.equal(normalizeIndianPhone("911234567890"), null); // starts with 1 after 91
    assert.equal(normalizeIndianPhone("12345"), null);
  });

  it("enforces the strict 24-hour advance booking limit", () => {
    const now = new Date("2026-12-30T10:00:00Z");
    const valid = validateBookingWindow(new Date("2026-12-31T08:00:00Z"), now, POLICY);
    assert.equal(valid.ok, true);
    if (valid.ok) {
      assert.equal(valid.endAt.getTime() - new Date("2026-12-31T08:00:00Z").getTime(), 90 * 60_000);
    }

    const tooFar = validateBookingWindow(new Date("2026-12-31T10:01:00Z"), now, POLICY);
    assert.equal(tooFar.ok, false);

    const past = validateBookingWindow(new Date("2026-12-30T09:00:00Z"), now, POLICY);
    assert.equal(past.ok, false);
  });

  it("detects overlapping half-open time slots properly", () => {
    const a1 = new Date("2026-12-30T13:00:00Z");
    const a2 = new Date("2026-12-30T14:30:00Z");
    const backToBack1 = new Date("2026-12-30T14:30:00Z");
    const backToBack2 = new Date("2026-12-30T16:00:00Z");
    const overlap1 = new Date("2026-12-30T14:00:00Z");
    const overlap2 = new Date("2026-12-30T15:30:00Z");

    assert.equal(intervalsOverlap(a1, a2, backToBack1, backToBack2), false);
    assert.equal(intervalsOverlap(a1, a2, overlap1, overlap2), true);
  });

  it("auto-expires unseated bookings after the grace period without expiring seated tables", () => {
    const start = new Date("2026-12-30T13:00:00Z");
    assert.equal(isReservationExpired({ status: "PENDING", startAt: start }, new Date("2026-12-30T13:19:00Z"), 20), false);
    assert.equal(isReservationExpired({ status: "CONFIRMED", startAt: start }, new Date("2026-12-30T13:21:00Z"), 20), true);
    assert.equal(isReservationExpired({ status: "SEATED", startAt: start }, new Date("2026-12-30T14:00:00Z"), 20), false);
  });

  it("derives live floor table statuses cleanly", () => {
    const s = new Date("2026-12-30T14:00:00Z");
    const e = new Date("2026-12-30T15:30:00Z");
    assert.equal(deriveTableLiveStatus("HOLD", [], s, e).status, "HOLD");
    assert.equal(deriveTableLiveStatus("CLEANING", [], s, e).status, "CLEANING");
    assert.equal(deriveTableLiveStatus("OPEN", [], s, e).status, "EMPTY");
    assert.equal(
      deriveTableLiveStatus("OPEN", [{ tableId: 1, startAt: s, endAt: e, status: "CONFIRMED" }], s, e).status,
      "RESERVED"
    );
    assert.equal(
      deriveTableLiveStatus("OPEN", [{ tableId: 1, startAt: s, endAt: e, status: "SEATED" }], s, e).status,
      "SEATED"
    );
  });
});
