export const ACTIVE_STATUSES = ["PENDING", "CONFIRMED", "SEATED"] as const;
export type ActiveStatus = (typeof ACTIVE_STATUSES)[number];

export type ReservationStatus =
  | "PENDING"
  | "CONFIRMED"
  | "SEATED"
  | "COMPLETED"
  | "CANCELLED"
  | "NO_SHOW";

export type LiveTableStatus = "EMPTY" | "RESERVED" | "SEATED" | "HOLD" | "CLEANING";

export interface BookingPolicy {
  maxAdvanceHours: number;
  slotDurationMin: number;
  gracePeriodMin: number;
}

export interface SlotCandidate {
  tableId: number;
  startAt: Date;
  endAt: Date;
  status: string;
}

export function normalizeIndianPhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  const normalized = digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
  return /^[6-9]\d{9}$/.test(normalized) ? normalized : null;
}

export function isActiveStatus(status: string): status is ActiveStatus {
  return (ACTIVE_STATUSES as readonly string[]).includes(status);
}

/** Half-open interval overlap: [aStart, aEnd) intersects [bStart, bEnd). */
export function intervalsOverlap(
  aStart: Date,
  aEnd: Date,
  bStart: Date,
  bEnd: Date
): boolean {
  return aStart.getTime() < bEnd.getTime() && bStart.getTime() < aEnd.getTime();
}

/** Enforces the 24-hour booking window and past-time guard. */
export function validateBookingWindow(
  startAt: Date,
  now: Date,
  policy: BookingPolicy
): { ok: true; endAt: Date } | { ok: false; error: string } {
  if (Number.isNaN(startAt.getTime())) {
    return { ok: false, error: "Invalid arrival date or time." };
  }
  const earliestMs = now.getTime() - 5 * 60_000; // 5-min clock/UI grace
  if (startAt.getTime() < earliestMs) {
    return { ok: false, error: "Please choose the current time or an upcoming time slot." };
  }
  const maxMs = now.getTime() + policy.maxAdvanceHours * 60 * 60_000;
  if (startAt.getTime() > maxMs) {
    return {
      ok: false,
      error: `Tables can only be booked up to ${policy.maxAdvanceHours} hours in advance so everyone gets fair live access.`,
    };
  }
  const endAt = new Date(startAt.getTime() + policy.slotDurationMin * 60_000);
  if (endAt.getTime() - startAt.getTime() > 24 * 60 * 60_000) {
    return { ok: false, error: "A single reservation cannot hold a table for more than 24 hours." };
  }
  return { ok: true, endAt };
}

/** True when an unseated reservation passed arrival + grace period and should auto-release. */
export function isReservationExpired(
  reservation: { status: string; startAt: Date },
  now: Date,
  gracePeriodMin: number
): boolean {
  if (reservation.status !== "PENDING" && reservation.status !== "CONFIRMED") {
    return false;
  }
  const deadlineMs = reservation.startAt.getTime() + gracePeriodMin * 60_000;
  return now.getTime() > deadlineMs;
}

/** Derives what guests see live on the floor plan for a chosen time slot. */
export function deriveTableLiveStatus(
  manualStatus: string,
  tableReservations: SlotCandidate[],
  windowStart: Date,
  windowEnd: Date
): { status: LiveTableStatus; activeRef?: string } {
  if (manualStatus === "HOLD") return { status: "HOLD" };
  if (manualStatus === "CLEANING") return { status: "CLEANING" };

  const seated = tableReservations.find(
    (r) => r.status === "SEATED" && intervalsOverlap(r.startAt, r.endAt, windowStart, windowEnd)
  );
  if (seated) return { status: "SEATED" };

  const reserved = tableReservations.find(
    (r) =>
      (r.status === "PENDING" || r.status === "CONFIRMED") &&
      intervalsOverlap(r.startAt, r.endAt, windowStart, windowEnd)
  );
  if (reserved) return { status: "RESERVED" };

  return { status: "EMPTY" };
}
