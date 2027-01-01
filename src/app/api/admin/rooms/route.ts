import { NextResponse } from "next/server";
import { z } from "zod";
import { asBool, getD1 } from "@/lib/d1";
import { getAdminSession, isSameOrigin } from "@/lib/auth";

export const dynamic = "force-dynamic";

const createRoomSchema = z.object({
  code: z.string().trim().toUpperCase().min(2).max(16),
  name: z.string().trim().min(2).max(80),
  marathiName: z.string().trim().max(80).optional().default(""),
  roomType: z.string().trim().min(2, "Room type must be at least 2 characters.").max(40, "Room type is too long.").default("AC"),
  maxGuests: z.number().int().min(1).max(20),
  pricePerNightInr: z.number().int().min(200).max(50000),
  amenities: z.string().trim().max(240).optional().default("AC,WiFi,Hot Water,TV,Parking"),
  availableHours: z.string().trim().min(2).max(100).optional().default("24 hrs (Check-in / Check-out flexible)"),
  maxStayNights: z.number().int().min(1).max(30).optional().default(14),
  description: z.string().trim().max(300).optional().default(""),
});

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = await getD1();
  const [roomsRes, bookingsRes] = await Promise.all([
    db
      .prepare("SELECT * FROM LodgingRoom ORDER BY sortOrder ASC, id ASC")
      .all<Record<string, unknown>>(),
    db
      .prepare(
        `SELECT b.*, r.code AS roomCode, r.name AS roomName
         FROM RoomBooking b
         JOIN LodgingRoom r ON r.id = b.roomId
         ORDER BY b.createdAt DESC
         LIMIT 50`
      )
      .all<Record<string, unknown>>(),
  ]);

  return NextResponse.json({
    rooms: (roomsRes.results ?? []).map((r) => ({
      id: Number(r.id),
      code: String(r.code),
      name: String(r.name),
      marathiName: String(r.marathiName ?? ""),
      roomType: String(r.roomType),
      maxGuests: Number(r.maxGuests),
      pricePerNightInr: Number(r.pricePerNightInr),
      amenities: String(r.amenities ?? ""),
      availableHours: String(r.availableHours ?? "24 hrs (Check-in / Check-out flexible)"),
      maxStayNights: Number(r.maxStayNights ?? 14),
      description: String(r.description ?? ""),
      isAvailable: asBool(r.isAvailable),
    })),
    bookings: (bookingsRes.results ?? []).map((b) => ({
      id: String(b.id),
      refCode: String(b.refCode),
      roomCode: String(b.roomCode),
      roomName: String(b.roomName),
      guestName: String(b.guestName),
      guestPhone: String(b.guestPhone),
      guestsCount: Number(b.guestsCount),
      checkInDate: String(b.checkInDate),
      checkOutDate: String(b.checkOutDate),
      nights: Number(b.nights),
      estimatedTotalInr: Number(b.estimatedTotalInr),
      status: String(b.status),
      notes: String(b.notes ?? ""),
    })),
  }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body: unknown = await request.json().catch(() => null);
  const parsed = createRoomSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid room details." },
      { status: 400 }
    );
  }

  const db = await getD1();
  const d = parsed.data;
  try {
    const out = await db
      .prepare(
        `INSERT INTO LodgingRoom (code, name, marathiName, roomType, maxGuests, pricePerNightInr, amenities, availableHours, maxStayNights, description, isAvailable, updatedAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`
      )
      .bind(
        d.code,
        d.name,
        d.marathiName,
        d.roomType,
        d.maxGuests,
        d.pricePerNightInr,
        d.amenities,
        d.availableHours,
        d.maxStayNights,
        d.description,
        new Date().toISOString()
      )
      .run();
    return NextResponse.json({ id: out.meta?.last_row_id, ...d, isAvailable: true }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Room code already exists." }, { status: 409 });
  }
}
