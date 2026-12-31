export const ACTIVE_ROOM_STATUSES = ["PENDING", "CONFIRMED", "CHECKED_IN"] as const;
export type ActiveRoomStatus = (typeof ACTIVE_ROOM_STATUSES)[number];

export type RoomBookingStatus =
  | "PENDING"
  | "CONFIRMED"
  | "CHECKED_IN"
  | "CHECKED_OUT"
  | "CANCELLED";

export type RoomType = "AC" | "NON_AC" | "FAMILY" | (string & {});

export const MAX_STAY_NIGHTS = 14;
export const MAX_LODGING_ADVANCE_DAYS = 90;

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Formats a Date as YYYY-MM-DD in IST (UTC+05:30). */
export function todayIstIsoDate(now: Date = new Date()): string {
  const ist = new Date(now.getTime() + 5.5 * 60 * 60_000);
  return ist.toISOString().slice(0, 10);
}

/** Adds whole calendar days to a YYYY-MM-DD date string. */
export function addDaysIsoDate(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1));
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

export function isValidIsoDate(dateStr: string): boolean {
  if (!ISO_DATE_RE.test(dateStr)) return false;
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y ?? 0, (m ?? 0) - 1, d ?? 0));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === (m ?? 0) - 1 &&
    dt.getUTCDate() === d
  );
}

/** Whole nights between YYYY-MM-DD checkIn and checkOut dates. */
export function nightsBetween(checkIn: string, checkOut: string): number {
  const [y1, m1, d1] = checkIn.split("-").map(Number);
  const [y2, m2, d2] = checkOut.split("-").map(Number);
  const a = Date.UTC(y1 ?? 0, (m1 ?? 1) - 1, d1 ?? 1);
  const b = Date.UTC(y2 ?? 0, (m2 ?? 1) - 1, d2 ?? 1);
  return Math.round((b - a) / 86_400_000);
}

/** Half-open date range overlap: [aIn, aOut) intersects [bIn, bOut). */
export function dateRangesOverlap(
  aIn: string,
  aOut: string,
  bIn: string,
  bOut: string
): boolean {
  return aIn < bOut && bIn < aOut;
}

export function validateStayWindow(
  checkIn: string,
  checkOut: string,
  now: Date = new Date(),
  maxNights: number = MAX_STAY_NIGHTS
): { ok: true; nights: number } | { ok: false; error: string } {
  if (!isValidIsoDate(checkIn) || !isValidIsoDate(checkOut)) {
    return { ok: false, error: "Select valid check-in and check-out dates." };
  }
  const today = todayIstIsoDate(now);
  if (checkIn < today) {
    return { ok: false, error: "Check-in date cannot be in the past." };
  }
  const maxDate = addDaysIsoDate(today, MAX_LODGING_ADVANCE_DAYS);
  if (checkIn > maxDate) {
    return {
      ok: false,
      error: `Rooms can be booked up to ${MAX_LODGING_ADVANCE_DAYS} days in advance.`,
    };
  }
  const nights = nightsBetween(checkIn, checkOut);
  if (nights <= 0) {
    return { ok: false, error: "Check-out date must be after check-in date." };
  }
  if (nights > maxNights) {
    return {
      ok: false,
      error: `This room allows up to ${maxNights} ${maxNights === 1 ? "night" : "nights"} online. Call us for longer stays.`,
    };
  }
  return { ok: true, nights };
}
