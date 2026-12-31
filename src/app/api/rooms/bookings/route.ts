import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { asBool, getD1 } from "@/lib/d1";
import { isSameOrigin } from "@/lib/auth";
import { generateManageToken, hashToken } from "@/lib/crypto";
import { checkRateLimit, clientIp } from "@/lib/rate-limit";
import { normalizeIndianPhone } from "@/lib/booking-rules";
import { validateStayWindow } from "@/lib/lodging-rules";

function generateRoomRefCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "HJ-RM-";
  const bytes = crypto.randomBytes(5);
  for (let i = 0; i < 5; i++) {
    out += chars[(bytes[i] ?? 0) % chars.length];
  }
  return out;
}
import { getPublicSettings } from "@/lib/reservations-service";
import { buildWhatsAppUrl, formatRoomBookingMessage } from "@/lib/whatsapp";

const roomBookingSchema = z.object({
  roomId: z.number().int().positive(),
  guestName: z.string().trim().min(2, "Enter your full name.").max(80),
  guestPhone: z.string().trim().min(10, "Enter a valid 10-digit mobile number.").max(15),
  guestsCount: z.number().int().min(1).max(12),
  checkInDate: z.string().trim(),
  checkOutDate: z.string().trim(),
  notes: z.string().trim().max(240).optional().default(""),
  website: z.string().optional().default(""), // honeypot
});

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const ip = clientIp(request);
  if (!checkRateLimit(`room-book:${ip}`, 6, 10 * 60_000)) {
    return NextResponse.json(
      { error: "Too many booking requests. Please wait a few minutes." },
      { status: 429 }
    );
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = roomBookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Please check your booking details." },
      { status: 400 }
    );
  }

  if (parsed.data.website.trim().length > 0) {
    return NextResponse.json({ error: "Request blocked." }, { status: 400 });
  }

  const phone = normalizeIndianPhone(parsed.data.guestPhone);
  if (!phone) {
    return NextResponse.json(
      { error: "Enter a valid 10-digit Indian mobile number." },
      { status: 400 }
    );
  }

  const db = await getD1();
  const room = await db
    .prepare("SELECT * FROM LodgingRoom WHERE id = ? LIMIT 1")
    .bind(parsed.data.roomId)
    .first<Record<string, unknown>>();

  if (!room || !asBool(room.isAvailable)) {
    return NextResponse.json(
      { error: "Selected room is currently unavailable." },
      { status: 404 }
    );
  }

  const maxRoomNights = Number(room.maxStayNights ?? 14);
  const stay = validateStayWindow(
    parsed.data.checkInDate,
    parsed.data.checkOutDate,
    new Date(),
    maxRoomNights
  );
  if (!stay.ok) {
    return NextResponse.json({ error: stay.error }, { status: 400 });
  }

  const maxGuests = Number(room.maxGuests);
  if (parsed.data.guestsCount > maxGuests) {
    return NextResponse.json(
      { error: `This room accommodates up to ${maxGuests} guests.` },
      { status: 400 }
    );
  }

  const roomPrice = Number(room.pricePerNightInr);
  const estimatedTotalInr = roomPrice * stay.nights;
  const id = crypto.randomUUID();
  const refCode = generateRoomRefCode();
  const manageTokenHash = hashToken(generateManageToken());
  const nowIso = new Date().toISOString();

  // Atomic conditional insert prevents concurrent double-booking and overlapping stays per phone.
  const insertRes = await db
    .prepare(
      `INSERT INTO RoomBooking (
        id, refCode, roomId, guestName, guestPhone, guestsCount,
        checkInDate, checkOutDate, nights, estimatedTotalInr,
        status, manageTokenHash, notes, createdAt, updatedAt
      )
      SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?, ?, ?, ?
      WHERE NOT EXISTS (
        SELECT 1 FROM RoomBooking
        WHERE roomId = ?
          AND status IN ('PENDING', 'CONFIRMED', 'CHECKED_IN')
          AND checkInDate < ? AND checkOutDate > ?
      )
      AND NOT EXISTS (
        SELECT 1 FROM RoomBooking
        WHERE guestPhone = ?
          AND status IN ('PENDING', 'CONFIRMED', 'CHECKED_IN')
          AND checkInDate < ? AND checkOutDate > ?
      )`
    )
    .bind(
      id,
      refCode,
      parsed.data.roomId,
      parsed.data.guestName,
      phone,
      parsed.data.guestsCount,
      parsed.data.checkInDate,
      parsed.data.checkOutDate,
      stay.nights,
      estimatedTotalInr,
      manageTokenHash,
      parsed.data.notes,
      nowIso,
      nowIso,
      parsed.data.roomId,
      parsed.data.checkOutDate,
      parsed.data.checkInDate,
      phone,
      parsed.data.checkOutDate,
      parsed.data.checkInDate
    )
    .run();

  if ((insertRes.meta?.changes ?? 0) === 0) {
    return NextResponse.json(
      {
        error:
          "This room is already reserved for those dates, or your mobile number already has an active stay overlapping these dates.",
      },
      { status: 409 }
    );
  }

  const settings = await getPublicSettings();
  const whatsappUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    formatRoomBookingMessage({
      restaurantName: settings.name,
      refCode,
      roomCode: String(room.code),
      roomName: String(room.name),
      guestName: parsed.data.guestName,
      guestPhone: phone,
      guestsCount: parsed.data.guestsCount,
      checkInDate: parsed.data.checkInDate,
      checkOutDate: parsed.data.checkOutDate,
      nights: stay.nights,
      estimatedTotalInr,
      notes: parsed.data.notes || undefined,
    })
  );

  return NextResponse.json(
    {
      refCode,
      whatsappUrl,
      booking: {
        refCode,
        roomCode: String(room.code),
        roomName: String(room.name),
        guestName: parsed.data.guestName,
        guestsCount: parsed.data.guestsCount,
        checkInDate: parsed.data.checkInDate,
        checkOutDate: parsed.data.checkOutDate,
        nights: stay.nights,
        estimatedTotalInr,
        status: "PENDING",
      },
    },
    { status: 201 }
  );
}
