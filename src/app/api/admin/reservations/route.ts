import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { getLiveFloorStatus, getPublicSettings } from "@/lib/reservations-service";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const settings = await getPublicSettings();
  const floor = await getLiveFloorStatus(new Date());
  const reservations = await prisma.reservation.findMany({
    where: {
      startAt: { gte: new Date(Date.now() - 12 * 60 * 60_000) },
    },
    include: {
      table: true,
      events: { orderBy: { createdAt: "desc" }, take: 5 },
    },
    orderBy: [{ startAt: "asc" }],
    take: 100,
  });

  return NextResponse.json({
    session: { name: session.name, email: session.email, role: session.role },
    settings,
    floor,
    reservations: reservations.map((r) => ({
      id: r.id,
      refCode: r.refCode,
      guestName: r.guestName,
      guestPhone: r.guestPhone,
      partySize: r.partySize,
      startAt: r.startAt.toISOString(),
      endAt: r.endAt.toISOString(),
      status: r.status,
      kidsMildOption: r.kidsMildOption,
      celebrationSetup: r.celebrationSetup,
      notes: r.notes,
      tableId: r.tableId,
      table: r.table,
      events: r.events,
    })),
  });
}
