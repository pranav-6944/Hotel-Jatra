import { NextResponse } from "next/server";
import { asBool, getD1 } from "@/lib/d1";
import {
  addDaysIsoDate,
  dateRangesOverlap,
  todayIstIsoDate,
  validateStayWindow,
} from "@/lib/lodging-rules";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const today = todayIstIsoDate();
  const checkIn = searchParams.get("checkIn") ?? today;
  const checkOut = searchParams.get("checkOut") ?? addDaysIsoDate(checkIn, 1);

  const check = validateStayWindow(checkIn, checkOut);
  if (!check.ok) {
    return NextResponse.json({ error: check.error }, { status: 400 });
  }

  const db = await getD1();
  const [roomsRes, bookingsRes] = await Promise.all([
    db
      .prepare(
        "SELECT * FROM LodgingRoom WHERE isAvailable = 1 ORDER BY sortOrder ASC, pricePerNightInr ASC"
      )
      .all<Record<string, unknown>>(),
    db
      .prepare(
        `SELECT roomId, checkInDate, checkOutDate
         FROM RoomBooking
         WHERE status IN ('PENDING', 'CONFIRMED', 'CHECKED_IN')
           AND checkInDate < ? AND checkOutDate > ?`
      )
      .bind(checkOut, checkIn)
      .all<{ roomId: number; checkInDate: string; checkOutDate: string }>(),
  ]);

  const busy = bookingsRes.results ?? [];
  const rooms = (roomsRes.results ?? []).map((r) => {
    const id = Number(r.id);
    const isBooked = busy.some(
      (b) => Number(b.roomId) === id && dateRangesOverlap(checkIn, checkOut, b.checkInDate, b.checkOutDate)
    );
    return {
      id,
      code: String(r.code),
      name: String(r.name),
      marathiName: String(r.marathiName ?? ""),
      roomType: String(r.roomType),
      maxGuests: Number(r.maxGuests),
      pricePerNightInr: Number(r.pricePerNightInr),
      amenities: String(r.amenities ?? "")
        .split(",")
        .map((a) => a.trim())
        .filter(Boolean),
      description: String(r.description ?? ""),
      isAvailable: asBool(r.isAvailable),
      liveStatus: isBooked ? "BOOKED" : "AVAILABLE",
    };
  });

  return NextResponse.json({
    checkIn,
    checkOut,
    nights: check.nights,
    summary: {
      total: rooms.length,
      available: rooms.filter((r) => r.liveStatus === "AVAILABLE").length,
      booked: rooms.filter((r) => r.liveStatus === "BOOKED").length,
    },
    rooms,
  });
}
