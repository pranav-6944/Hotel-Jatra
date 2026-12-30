import { NextResponse } from "next/server";
import { asBool, asIso, getD1 } from "@/lib/d1";
import { getAdminSession } from "@/lib/auth";
import { getLiveFloorStatus, getPublicSettings } from "@/lib/reservations-service";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const settings = await getPublicSettings();
  const floor = await getLiveFloorStatus(new Date());
  const db = await getD1();
  const sinceIso = new Date(Date.now() - 12 * 60 * 60_000).toISOString();

  const res = await db
    .prepare(
      `SELECT r.*, t.code AS tableCode, t.zone AS tableZone, t.capacity AS tableCapacity
       FROM Reservation r
       INNER JOIN DiningTable t ON t.id = r.tableId
       WHERE r.startAt >= ?
       ORDER BY r.startAt ASC
       LIMIT 100`
    )
    .bind(sinceIso)
    .all<Record<string, unknown>>();

  return NextResponse.json({
    session: { name: session.name, email: session.email, role: session.role },
    settings,
    floor,
    reservations: (res.results ?? []).map((r) => ({
      id: String(r.id),
      refCode: String(r.refCode),
      guestName: String(r.guestName),
      guestPhone: String(r.guestPhone),
      partySize: Number(r.partySize),
      startAt: asIso(r.startAt),
      endAt: asIso(r.endAt),
      status: String(r.status),
      kidsMildOption: asBool(r.kidsMildOption),
      celebrationSetup: asBool(r.celebrationSetup),
      notes: String(r.notes ?? ""),
      tableId: Number(r.tableId),
      table: {
        id: Number(r.tableId),
        code: String(r.tableCode),
        zone: String(r.tableZone),
        capacity: Number(r.tableCapacity),
      },
    })),
  });
}
