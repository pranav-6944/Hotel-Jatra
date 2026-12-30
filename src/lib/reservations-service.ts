import { prisma } from "./prisma";
import {
  ACTIVE_STATUSES,
  deriveTableLiveStatus,
  isReservationExpired,
  type BookingPolicy,
  type LiveTableStatus,
} from "./booking-rules";

export async function getPublicSettings() {
  const existing = await prisma.restaurantSettings.findUnique({ where: { id: 1 } });
  if (existing) return existing;
  return prisma.restaurantSettings.create({ data: { id: 1 } });
}

/** Auto-releases unseated reservations whose arrival + grace period has passed. */
export async function releaseExpiredReservations(gracePeriodMin: number): Promise<number> {
  const now = new Date();
  const candidates = await prisma.reservation.findMany({
    where: {
      status: { in: ["PENDING", "CONFIRMED"] },
      startAt: { lt: new Date(now.getTime() - gracePeriodMin * 60_000) },
    },
    select: { id: true, status: true, startAt: true },
  });

  const expired = candidates.filter((r) => isReservationExpired(r, now, gracePeriodMin));
  if (expired.length === 0) return 0;

  await prisma.$transaction(
    expired.flatMap((r) => [
      prisma.reservation.update({
        where: { id: r.id },
        data: { status: "NO_SHOW" },
      }),
      prisma.bookingEvent.create({
        data: {
          reservationId: r.id,
          actor: "SYSTEM",
          fromStatus: r.status,
          toStatus: "NO_SHOW",
          note: `Auto-released after ${gracePeriodMin}-minute grace period.`,
        },
      }),
    ])
  );

  return expired.length;
}

export interface PublicFloorTable {
  id: number;
  code: string;
  label: string;
  zone: string;
  capacity: number;
  gridRow: number;
  gridCol: number;
  liveStatus: LiveTableStatus;
}

export async function getLiveFloorStatus(requestedStart?: Date) {
  const settings = await getPublicSettings();
  await releaseExpiredReservations(settings.gracePeriodMin);

  const now = new Date();
  const policy: BookingPolicy = {
    maxAdvanceHours: settings.maxAdvanceHours,
    slotDurationMin: settings.slotDurationMin,
    gracePeriodMin: settings.gracePeriodMin,
  };

  const windowStart = requestedStart && !Number.isNaN(requestedStart.getTime()) ? requestedStart : now;
  const windowEnd = new Date(windowStart.getTime() + policy.slotDurationMin * 60_000);

  const [tables, activeReservations] = await Promise.all([
    prisma.diningTable.findMany({
      where: { isActive: true },
      orderBy: [{ zone: "asc" }, { gridRow: "asc" }, { gridCol: "asc" }],
    }),
    prisma.reservation.findMany({
      where: {
        status: { in: [...ACTIVE_STATUSES] },
        startAt: { lt: windowEnd },
        endAt: { gt: windowStart },
      },
      select: { tableId: true, startAt: true, endAt: true, status: true },
    }),
  ]);

  const byTable = new Map<number, typeof activeReservations>();
  for (const r of activeReservations) {
    const list = byTable.get(r.tableId) ?? [];
    list.push(r);
    byTable.set(r.tableId, list);
  }

  const floorTables: PublicFloorTable[] = tables.map((t) => {
    const derived = deriveTableLiveStatus(
      t.manualStatus,
      byTable.get(t.id) ?? [],
      windowStart,
      windowEnd
    );
    return {
      id: t.id,
      code: t.code,
      label: t.label,
      zone: t.zone,
      capacity: t.capacity,
      gridRow: t.gridRow,
      gridCol: t.gridCol,
      liveStatus: derived.status,
    };
  });

  const summary = {
    total: floorTables.length,
    empty: floorTables.filter((t) => t.liveStatus === "EMPTY").length,
    reserved: floorTables.filter((t) => t.liveStatus === "RESERVED").length,
    seated: floorTables.filter((t) => t.liveStatus === "SEATED").length,
    hold: floorTables.filter((t) => t.liveStatus === "HOLD" || t.liveStatus === "CLEANING").length,
  };

  return {
    settings: {
      maxAdvanceHours: policy.maxAdvanceHours,
      slotDurationMin: policy.slotDurationMin,
      gracePeriodMin: policy.gracePeriodMin,
    },
    windowStart: windowStart.toISOString(),
    windowEnd: windowEnd.toISOString(),
    summary,
    tables: floorTables,
  };
}
