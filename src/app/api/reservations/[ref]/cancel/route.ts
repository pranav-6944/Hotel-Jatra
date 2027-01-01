import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getD1 } from "@/lib/d1";
import { hashToken, safeEqualHex } from "@/lib/crypto";
import { invalidateFloorCache } from "@/lib/reservations-service";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ ref: string }> }
) {
  const { ref } = await params;
  const { searchParams } = new URL(request.url);
  const rawToken = searchParams.get("t");
  if (!rawToken) {
    return NextResponse.json({ error: "Missing booking access token." }, { status: 401 });
  }

  const db = await getD1();
  const row = await db
    .prepare("SELECT id, refCode, status, manageTokenHash FROM Reservation WHERE refCode = ? LIMIT 1")
    .bind(ref.toUpperCase())
    .first<{ id: string; refCode: string; status: string; manageTokenHash: string }>();

  if (!row || !safeEqualHex(hashToken(rawToken), row.manageTokenHash)) {
    return NextResponse.json({ error: "Booking not found or invalid link." }, { status: 404 });
  }
  if (row.status !== "PENDING" && row.status !== "CONFIRMED") {
    return NextResponse.json(
      { error: `Booking cannot be cancelled while status is ${row.status}.` },
      { status: 409 }
    );
  }

  const nowIso = new Date().toISOString();
  await db.batch([
    db.prepare("UPDATE Reservation SET status = 'CANCELLED', updatedAt = ? WHERE id = ?").bind(nowIso, row.id),
    db
      .prepare(
        "INSERT INTO BookingEvent (id, reservationId, actor, fromStatus, toStatus, note, createdAt) VALUES (?, ?, 'GUEST', ?, 'CANCELLED', 'Guest cancelled via private status link.', ?)"
      )
      .bind(crypto.randomUUID(), row.id, row.status, nowIso),
  ]);
  invalidateFloorCache();

  return NextResponse.json({ refCode: row.refCode, status: "CANCELLED" });
}
