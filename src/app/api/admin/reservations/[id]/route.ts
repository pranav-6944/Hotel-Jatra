import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getD1 } from "@/lib/d1";
import { getAdminSession, isSameOrigin } from "@/lib/auth";
import { adminReservationPatchSchema } from "@/lib/validators";
import { invalidateFloorCache } from "@/lib/reservations-service";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body: unknown = await request.json().catch(() => null);
  const parsed = adminReservationPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input." }, { status: 400 });
  }

  const db = await getD1();
  const existing = await db
    .prepare("SELECT id, status, tableId FROM Reservation WHERE id = ? LIMIT 1")
    .bind(id)
    .first<{ id: string; status: string; tableId: number }>();

  if (!existing) return NextResponse.json({ error: "Reservation not found." }, { status: 404 });

  const nextStatus = parsed.data.status ?? existing.status;
  const nextTableId = parsed.data.tableId ?? existing.tableId;
  const nowIso = new Date().toISOString();

  await db.batch([
    db
      .prepare("UPDATE Reservation SET status = ?, tableId = ?, updatedAt = ? WHERE id = ?")
      .bind(nextStatus, nextTableId, nowIso, id),
    db
      .prepare(
        "INSERT INTO BookingEvent (id, reservationId, actor, fromStatus, toStatus, note, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)"
      )
      .bind(
        crypto.randomUUID(),
        id,
        session.email,
        existing.status,
        nextStatus,
        parsed.data.note ?? "",
        nowIso
      ),
  ]);
  invalidateFloorCache();

  return NextResponse.json({ ok: true, id, status: nextStatus, tableId: nextTableId });
}
