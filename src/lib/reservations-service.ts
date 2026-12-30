import crypto from "node:crypto";
import { asBool, asIso, getD1, mapSettings, type SettingsRow } from "./d1";
import {
  deriveTableLiveStatus,
  isReservationExpired,
  type BookingPolicy,
  type LiveTableStatus,
} from "./booking-rules";

export interface MenuCategoryDTO {
  id: number;
  slug: string;
  name: string;
  marathiName: string;
  sortOrder: number;
}

export interface MenuItemDTO {
  id: number;
  slug: string;
  categoryId: number;
  category: { id: number; slug: string; name: string };
  name: string;
  marathiName: string;
  description: string;
  priceInr: number;
  dietType: string;
  spiceLevel: number;
  isSignature: boolean;
  isAvailable: boolean;
  sortOrder: number;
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

export async function getPublicSettings(): Promise<SettingsRow> {
  const db = await getD1();
  const row = await db
    .prepare("SELECT * FROM RestaurantSettings WHERE id = 1 LIMIT 1")
    .first<Record<string, unknown>>();
  if (row) return mapSettings(row);
  await db.prepare("INSERT OR IGNORE INTO RestaurantSettings (id) VALUES (1)").run();
  const fresh = await db
    .prepare("SELECT * FROM RestaurantSettings WHERE id = 1 LIMIT 1")
    .first<Record<string, unknown>>();
  return mapSettings(fresh ?? {});
}

export async function getMenuCatalog(options?: { onlyAvailable?: boolean; onlySignature?: boolean }) {
  const db = await getD1();
  const catRes = await db
    .prepare("SELECT id, slug, name, marathiName, sortOrder FROM MenuCategory ORDER BY sortOrder ASC")
    .all<Record<string, unknown>>();

  const conditions: string[] = [];
  if (options?.onlyAvailable) conditions.push("m.isAvailable = 1");
  if (options?.onlySignature) conditions.push("m.isSignature = 1");
  const whereSql = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  const itemRes = await db
    .prepare(
      `SELECT m.*, c.slug AS catSlug, c.name AS catName
       FROM MenuItem m
       INNER JOIN MenuCategory c ON c.id = m.categoryId
       ${whereSql}
       ORDER BY m.sortOrder ASC, m.name ASC`
    )
    .all<Record<string, unknown>>();

  const categories: MenuCategoryDTO[] = (catRes.results ?? []).map((r) => ({
    id: Number(r.id),
    slug: String(r.slug),
    name: String(r.name),
    marathiName: String(r.marathiName),
    sortOrder: Number(r.sortOrder),
  }));

  const items: MenuItemDTO[] = (itemRes.results ?? []).map((r) => ({
    id: Number(r.id),
    slug: String(r.slug),
    categoryId: Number(r.categoryId),
    category: {
      id: Number(r.categoryId),
      slug: String(r.catSlug),
      name: String(r.catName),
    },
    name: String(r.name),
    marathiName: String(r.marathiName ?? ""),
    description: String(r.description ?? ""),
    priceInr: Number(r.priceInr),
    dietType: String(r.dietType),
    spiceLevel: Number(r.spiceLevel ?? 1),
    isSignature: asBool(r.isSignature),
    isAvailable: asBool(r.isAvailable),
    sortOrder: Number(r.sortOrder ?? 0),
  }));

  return { categories, items };
}

/** Auto-releases unseated reservations whose arrival + grace period has passed. */
export async function releaseExpiredReservations(gracePeriodMin: number): Promise<number> {
  const db = await getD1();
  const now = new Date();
  const cutoffIso = new Date(now.getTime() - gracePeriodMin * 60_000).toISOString();

  const candidates = await db
    .prepare(
      `SELECT id, status, startAt FROM Reservation
       WHERE status IN ('PENDING', 'CONFIRMED') AND startAt < ?`
    )
    .bind(cutoffIso)
    .all<{ id: string; status: string; startAt: string }>();

  const expired = (candidates.results ?? []).filter((r) =>
    isReservationExpired({ status: r.status, startAt: new Date(asIso(r.startAt)) }, now, gracePeriodMin)
  );
  if (expired.length === 0) {
    await cleanupOldReservations(7);
    return 0;
  }

  const nowIso = now.toISOString();
  const stmts = expired.flatMap((r) => [
    db
      .prepare("UPDATE Reservation SET status = 'NO_SHOW', updatedAt = ? WHERE id = ?")
      .bind(nowIso, r.id),
    db
      .prepare(
        "INSERT INTO BookingEvent (id, reservationId, actor, fromStatus, toStatus, note, createdAt) VALUES (?, ?, 'SYSTEM', ?, 'NO_SHOW', ?, ?)"
      )
      .bind(
        crypto.randomUUID(),
        r.id,
        r.status,
        `Auto-released after ${gracePeriodMin}-minute grace period.`,
        nowIso
      ),
  ]);
  await db.batch(stmts);
  await cleanupOldReservations(7);
  return expired.length;
}

/** Deletes finished (COMPLETED, CANCELLED, NO_SHOW) bookings older than retentionDays to keep D1 lean. */
export async function cleanupOldReservations(retentionDays = 7): Promise<number> {
  const db = await getD1();
  const cutoffIso = new Date(Date.now() - retentionDays * 24 * 60 * 60_000).toISOString();
  const res = await db
    .prepare(
      `DELETE FROM Reservation
       WHERE status IN ('COMPLETED', 'CANCELLED', 'NO_SHOW')
         AND updatedAt < ?`
    )
    .bind(cutoffIso)
    .run();
  return Number(res.meta?.changes ?? 0);
}

export async function getLiveFloorStatus(requestedStart?: Date) {
  const settings = await getPublicSettings();
  await releaseExpiredReservations(settings.gracePeriodMin);

  const db = await getD1();
  const now = new Date();
  const policy: BookingPolicy = {
    maxAdvanceHours: settings.maxAdvanceHours,
    slotDurationMin: settings.slotDurationMin,
    gracePeriodMin: settings.gracePeriodMin,
  };

  const windowStart =
    requestedStart && !Number.isNaN(requestedStart.getTime()) ? requestedStart : now;
  const windowEnd = new Date(windowStart.getTime() + policy.slotDurationMin * 60_000);

  const [tablesRes, activeRes] = await Promise.all([
    db
      .prepare(
        "SELECT * FROM DiningTable WHERE isActive = 1 ORDER BY zone ASC, gridRow ASC, gridCol ASC"
      )
      .all<Record<string, unknown>>(),
    db
      .prepare(
        `SELECT tableId, startAt, endAt, status FROM Reservation
         WHERE status IN ('PENDING', 'CONFIRMED', 'SEATED')
           AND startAt < ? AND endAt > ?`
      )
      .bind(windowEnd.toISOString(), windowStart.toISOString())
      .all<{ tableId: number; startAt: string; endAt: string; status: string }>(),
  ]);

  const byTable = new Map<number, { tableId: number; startAt: Date; endAt: Date; status: string }[]>();
  for (const r of activeRes.results ?? []) {
    const tid = Number(r.tableId);
    const list = byTable.get(tid) ?? [];
    list.push({
      tableId: tid,
      startAt: new Date(asIso(r.startAt)),
      endAt: new Date(asIso(r.endAt)),
      status: String(r.status),
    });
    byTable.set(tid, list);
  }

  const floorTables: PublicFloorTable[] = (tablesRes.results ?? []).map((t) => {
    const tid = Number(t.id);
    const derived = deriveTableLiveStatus(
      String(t.manualStatus ?? "OPEN"),
      byTable.get(tid) ?? [],
      windowStart,
      windowEnd
    );
    return {
      id: tid,
      code: String(t.code),
      label: String(t.label),
      zone: String(t.zone),
      capacity: Number(t.capacity),
      gridRow: Number(t.gridRow ?? 1),
      gridCol: Number(t.gridCol ?? 1),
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
