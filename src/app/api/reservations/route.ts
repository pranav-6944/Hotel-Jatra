import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  ACTIVE_STATUSES,
  validateBookingWindow,
} from "@/lib/booking-rules";
import { generateManageToken, generateRefCode, hashToken } from "@/lib/crypto";
import { checkRateLimit, clientIp } from "@/lib/rate-limit";
import { getPublicSettings, releaseExpiredReservations } from "@/lib/reservations-service";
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
    const firstErr = parsed.error.issues[0]?.message ?? "Please check your booking details.";
    return NextResponse.json({ error: firstErr, issues: parsed.error.issues }, { status: 400 });
  }

  const input = parsed.data;

  // Per-phone burst rate limit (anti-spam without login)
  if (!checkRateLimit(`reserve-phone:${input.guestPhone}`, 4, 15 * 60_000)) {
    return NextResponse.json(
      { error: "Too many attempts for this mobile number. Please wait or call Hotel Jatra." },
      { status: 429 }
    );
  }

  const settings = await getPublicSettings();
  await releaseExpiredReservations(settings.gracePeriodMin);

  const startAt = new Date(input.startAt);
  const now = new Date();
  const windowCheck = validateBookingWindow(startAt, now, {
    maxAdvanceHours: settings.maxAdvanceHours,
    slotDurationMin: settings.slotDurationMin,
    gracePeriodMin: settings.gracePeriodMin,
  });
  if (!windowCheck.ok) {
    return NextResponse.json({ error: windowCheck.error }, { status: 400 });
  }
  const { endAt } = windowCheck;

  const rawToken = generateManageToken();
  const manageTokenHash = hashToken(rawToken);
  const refCode = generateRefCode();

  try {
    const created = await prisma.$transaction(async (tx) => {
      const table = await tx.diningTable.findUnique({ where: { id: input.tableId } });
      if (!table || !table.isActive) {
        throw new Error("TABLE_NOT_FOUND");
      }
      if (table.manualStatus === "HOLD" || table.manualStatus === "CLEANING") {
        throw new Error("TABLE_HOLD");
      }
      if (input.partySize > table.capacity) {
        throw new Error(`CAPACITY:${table.capacity}`);
      }

      // 24-hour fairness limit: max 1 active booking per phone number within rolling 24h
      const existingPhone = await tx.reservation.findFirst({
        where: {
          guestPhone: input.guestPhone,
          status: { in: [...ACTIVE_STATUSES] },
          startAt: {
            gte: new Date(now.getTime() - 24 * 60 * 60_000),
            lte: new Date(now.getTime() + settings.maxAdvanceHours * 60 * 60_000),
          },
        },
        select: { refCode: true, startAt: true },
      });
      if (existingPhone) {
        throw new Error(`PHONE_LIMIT:${existingPhone.refCode}`);
      }

      // Atomic overlap check for selected table
      const conflict = await tx.reservation.findFirst({
        where: {
          tableId: table.id,
          status: { in: [...ACTIVE_STATUSES] },
          startAt: { lt: endAt },
          endAt: { gt: startAt },
        },
        select: { id: true },
      });
      if (conflict) {
        throw new Error("TABLE_BUSY");
      }

      const reservation = await tx.reservation.create({
        data: {
          refCode,
          tableId: table.id,
          guestName: input.guestName,
          guestPhone: input.guestPhone,
          partySize: input.partySize,
          startAt,
          endAt,
          status: "PENDING",
          manageTokenHash,
          kidsMildOption: input.kidsMildOption,
          celebrationSetup: input.celebrationSetup,
          notes: input.notes,
          events: {
            create: {
              actor: "GUEST",
              fromStatus: "NONE",
              toStatus: "PENDING",
              note: `Guest booked table ${table.code} without login.`,
            },
          },
        },
        include: { table: true },
      });
      return reservation;
    });

    const message = formatReservationMessage({
      restaurantName: settings.name,
      refCode: created.refCode,
      tableCode: created.table.code,
      zone: created.table.zone,
      guestName: created.guestName,
      guestPhone: created.guestPhone,
      partySize: created.partySize,
      startAtIso: created.startAt.toISOString(),
      kidsMildOption: created.kidsMildOption,
      celebrationSetup: created.celebrationSetup,
      notes: created.notes,
    });

    return NextResponse.json(
      {
        refCode: created.refCode,
        manageToken: rawToken,
        managePath: `/booking/${created.refCode}?t=${encodeURIComponent(rawToken)}`,
        whatsappUrl: buildWhatsAppUrl(settings.whatsappNumber, message),
        reservation: {
          refCode: created.refCode,
          status: created.status,
          guestName: created.guestName,
          partySize: created.partySize,
          startAt: created.startAt.toISOString(),
          endAt: created.endAt.toISOString(),
          table: {
            code: created.table.code,
            label: created.table.label,
            zone: created.table.zone,
            capacity: created.table.capacity,
          },
        },
      },
      { status: 201 }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "TABLE_NOT_FOUND") {
      return NextResponse.json({ error: "Selected table is unavailable." }, { status: 404 });
    }
    if (msg === "TABLE_HOLD") {
      return NextResponse.json({ error: "This table is temporarily held or being cleaned." }, { status: 409 });
    }
    if (msg === "TABLE_BUSY") {
      return NextResponse.json(
        { error: "Someone just booked this table for that slot! Please tap another green empty table." },
        { status: 409 }
      );
    }
    if (msg.startsWith("CAPACITY:")) {
      const cap = msg.split(":")[1];
      return NextResponse.json(
        { error: `This table seats up to ${cap} guests. Please pick a larger family table.` },
        { status: 400 }
      );
    }
    if (msg.startsWith("PHONE_LIMIT:")) {
      const existingRef = msg.split(":")[1];
      return NextResponse.json(
        {
          error: `You already have an active booking (${existingRef}) within the 24-hour window. Cancel it first or call Hotel Jatra to modify.`,
        },
        { status: 409 }
      );
    }
    console.error("POST /api/reservations failed:", err);
    return NextResponse.json({ error: "Could not complete booking. Please try again." }, { status: 500 });
  }
}
