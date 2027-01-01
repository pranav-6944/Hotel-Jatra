import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getD1 } from "@/lib/d1";
import { validateBookingWindow } from "@/lib/booking-rules";
import { generateManageToken, generateRefCode, hashToken } from "@/lib/crypto";
import { checkRateLimit, clientIp } from "@/lib/rate-limit";
import { getPublicSettings, invalidateFloorCache, releaseExpiredReservations } from "@/lib/reservations-service";
import { createReservationSchema } from "@/lib/validators";
import { buildWhatsAppUrl, formatReservationMessage } from "@/lib/whatsapp";

export async function POST(request: Request) {
  const ip = clientIp(request);
  if (!checkRateLimit(`reserve-ip:${ip}`, 10, 10 * 60_000)) {
    return NextResponse.json(
      { error: "Too many booking attempts. Please wait a few minutes or call us directly." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = createReservationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Please check your booking details." },
      { status: 400 }
    );
  }

  const input = parsed.data;
  if (!checkRateLimit(`reserve-phone:${input.guestPhone}`, 4, 15 * 60_000)) {
    return NextResponse.json(
      { error: "Too many attempts for this mobile number. Please wait or call Hotel Jatra." },
      { status: 429 }
    );
  }

  const settings = await getPublicSettings();
  await releaseExpiredReservations(settings.gracePeriodMin, true);

  const startAt = new Date(input.startAt);
  const now = new Date();
  const chosenDuration = input.durationMin ?? settings.slotDurationMin;
  const windowCheck = validateBookingWindow(startAt, now, {
    maxAdvanceHours: settings.maxAdvanceHours,
    slotDurationMin: chosenDuration,
    gracePeriodMin: settings.gracePeriodMin,
  });
  if (!windowCheck.ok) {
    return NextResponse.json({ error: windowCheck.error }, { status: 400 });
  }
  const { endAt } = windowCheck;

  const db = await getD1();
  const table = await db
    .prepare("SELECT id, code, label, zone, capacity, isActive, manualStatus FROM DiningTable WHERE id = ?")
    .bind(input.tableId)
    .first<{
      id: number;
      code: string;
      label: string;
      zone: string;
      capacity: number;
      isActive: number;
      manualStatus: string;
    }>();

  if (!table || Number(table.isActive) !== 1) {
    return NextResponse.json({ error: "Selected table is unavailable." }, { status: 404 });
  }
  if (table.manualStatus === "HOLD" || table.manualStatus === "CLEANING") {
    return NextResponse.json(
      { error: "This table is temporarily held or being cleaned." },
      { status: 409 }
    );
  }
  if (input.partySize > Number(table.capacity)) {
    return NextResponse.json(
      { error: `This table seats up to ${table.capacity} guests. Please pick a larger family table.` },
      { status: 400 }
    );
  }

  const lower24 = new Date(now.getTime() - 24 * 60 * 60_000).toISOString();
  const upper24 = new Date(now.getTime() + settings.maxAdvanceHours * 60 * 60_000).toISOString();

  const existingPhone = await db
    .prepare(
      `SELECT refCode FROM Reservation
       WHERE guestPhone = ?
         AND status IN ('PENDING', 'CONFIRMED', 'SEATED')
         AND startAt >= ? AND startAt <= ?
       LIMIT 1`
    )
    .bind(input.guestPhone, lower24, upper24)
    .first<{ refCode: string }>();

  if (existingPhone) {
    return NextResponse.json(
      {
        error: `You already have an active booking (${existingPhone.refCode}) within the 24-hour window. Cancel it first or call Hotel Jatra.`,
      },
      { status: 409 }
    );
  }

  const id = crypto.randomUUID();
  const refCode = generateRefCode();
  const rawToken = generateManageToken();
  const manageTokenHash = hashToken(rawToken);
  const startIso = startAt.toISOString();
  const endIso = endAt.toISOString();
  const nowIso = now.toISOString();

  // Single atomic conditional INSERT in SQLite/D1 prevents concurrent double-booking & phone hoarding
  const insertResult = await db
    .prepare(
      `INSERT INTO Reservation (
        id, refCode, tableId, guestName, guestPhone, partySize, startAt, endAt,
        status, manageTokenHash, kidsMildOption, celebrationSetup, notes, createdAt, updatedAt
      )
      SELECT ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?, ?, ?, ?, ?, ?
      WHERE NOT EXISTS (
        SELECT 1 FROM Reservation
        WHERE tableId = ?
          AND status IN ('PENDING', 'CONFIRMED', 'SEATED')
          AND startAt < ? AND endAt > ?
      )
      AND NOT EXISTS (
        SELECT 1 FROM Reservation
        WHERE guestPhone = ?
          AND status IN ('PENDING', 'CONFIRMED', 'SEATED')
          AND startAt >= ? AND startAt <= ?
      )`
    )
    .bind(
      id,
      refCode,
      table.id,
      input.guestName,
      input.guestPhone,
      input.partySize,
      startIso,
      endIso,
      manageTokenHash,
      input.kidsMildOption ? 1 : 0,
      input.celebrationSetup ? 1 : 0,
      input.notes,
      nowIso,
      nowIso,
      table.id,
      endIso,
      startIso,
      input.guestPhone,
      lower24,
      upper24
    )
    .run();

  if (!insertResult.meta?.changes) {
    return NextResponse.json(
      { error: "Someone just booked this table (or your phone already has an active 24h booking). Please refresh." },
      { status: 409 }
    );
  }

  await db
    .prepare(
      "INSERT INTO BookingEvent (id, reservationId, actor, fromStatus, toStatus, note, createdAt) VALUES (?, ?, 'GUEST', 'NONE', 'PENDING', ?, ?)"
    )
    .bind(crypto.randomUUID(), id, `Guest booked table ${table.code} without login.`, nowIso)
    .run();
  invalidateFloorCache();

  const message = formatReservationMessage({
    restaurantName: settings.name,
    refCode,
    tableCode: table.code,
    zone: table.zone,
    guestName: input.guestName,
    guestPhone: input.guestPhone,
    partySize: input.partySize,
    startAtIso: startIso,
    durationMin: chosenDuration,
    kidsMildOption: input.kidsMildOption,
    celebrationSetup: input.celebrationSetup,
    notes: input.notes,
  });

  return NextResponse.json(
    {
      refCode,
      manageToken: rawToken,
      managePath: `/booking/${refCode}?t=${encodeURIComponent(rawToken)}`,
      whatsappUrl: buildWhatsAppUrl(settings.whatsappNumber, message),
      reservation: {
        refCode,
        status: "PENDING",
        guestName: input.guestName,
        partySize: input.partySize,
        startAt: startIso,
        endAt: endIso,
        table: {
          code: table.code,
          label: table.label,
          zone: table.zone,
          capacity: Number(table.capacity),
        },
      },
    },
    { status: 201 }
  );
}
