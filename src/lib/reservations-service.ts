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
  nextBooking: { startAt: string; endAt: string } | null;
}

// Per-isolate micro-cache + in-flight dedupe eliminates D1 round-trips & thundering herds
const SETTINGS_TTL_MS = 60_000;
const MENU_TTL_MS = 60_000;
const FLOOR_TTL_MS = 5_000;
const EXPIRE_SWEEP_MS = 30_000;
const CLEANUP_SWEEP_MS = 6 * 60 * 60_000;

export interface LiveFloorPayload {
  settings: {
    maxAdvanceHours: number;
    slotDurationMin: number;
    gracePeriodMin: number;
  };
  windowStart: string;
  windowEnd: string;
  summary: {
    total: number;
    empty: number;
    reserved: number;
    seated: number;
    hold: number;
  };
  tables: PublicFloorTable[];
}

let cachedSettings: { data: SettingsRow; exp: number } | null = null;
let inFlightSettings: Promise<SettingsRow> | null = null;
let cachedMenu: { categories: MenuCategoryDTO[]; items: MenuItemDTO[]; exp: number } | null = null;
let inFlightMenu: Promise<{ categories: MenuCategoryDTO[]; items: MenuItemDTO[] }> | null = null;
let cachedDefaultFloor: { data: LiveFloorPayload; exp: number } | null = null;
let inFlightDefaultFloor: Promise<LiveFloorPayload> | null = null;
let lastExpireSweepMs = 0;
let lastCleanupSweepMs = 0;

export function invalidateSettingsCache() {
  cachedSettings = null;
  cachedDefaultFloor = null;
}

export function invalidateMenuCache() {
  cachedMenu = null;
}

export function invalidateFloorCache() {
  cachedDefaultFloor = null;
}

export async function getPublicSettings(): Promise<SettingsRow> {
  const now = Date.now();
  if (cachedSettings && cachedSettings.exp > now) {
    return cachedSettings.data;
  }
  if (inFlightSettings) return inFlightSettings;

  inFlightSettings = (async () => {
    const db = await getD1();
    const row = await db
      .prepare("SELECT * FROM RestaurantSettings WHERE id = 1 LIMIT 1")
      .first<Record<string, unknown>>();
    if (row) {
      const mapped = mapSettings(row);
      cachedSettings = { data: mapped, exp: Date.now() + SETTINGS_TTL_MS };
      return mapped;
    }
    await db.prepare("INSERT OR IGNORE INTO RestaurantSettings (id) VALUES (1)").run();
    const fresh = await db
      .prepare("SELECT * FROM RestaurantSettings WHERE id = 1 LIMIT 1")
      .first<Record<string, unknown>>();
    const mapped = mapSettings(fresh ?? {});
    cachedSettings = { data: mapped, exp: Date.now() + SETTINGS_TTL_MS };
    return mapped;
  })();

  try {
    return await inFlightSettings;
  } finally {
    inFlightSettings = null;
  }
}

export async function getMenuCatalog(options?: { onlyAvailable?: boolean; onlySignature?: boolean }) {
  const now = Date.now();
  let categories: MenuCategoryDTO[];
  let allItems: MenuItemDTO[];

  if (cachedMenu && cachedMenu.exp > now) {
    categories = cachedMenu.categories;
    allItems = cachedMenu.items;
  } else {
    if (!inFlightMenu) {
      inFlightMenu = (async () => {
        const db = await getD1();
        const [catRes, itemRes] = await Promise.all([
          db
            .prepare("SELECT id, slug, name, marathiName, sortOrder FROM MenuCategory ORDER BY sortOrder ASC")
            .all<Record<string, unknown>>(),
          db
            .prepare(
              `SELECT m.*, c.slug AS catSlug, c.name AS catName
               FROM MenuItem m
               INNER JOIN MenuCategory c ON c.id = m.categoryId
               ORDER BY m.sortOrder ASC, m.name ASC`
            )
            .all<Record<string, unknown>>(),
        ]);

        const cats = (catRes.results ?? []).map((r) => ({
          id: Number(r.id),
          slug: String(r.slug),
          name: String(r.name),
          marathiName: String(r.marathiName),
          sortOrder: Number(r.sortOrder),
        }));

        const list = (itemRes.results ?? []).map((r) => ({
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

        cachedMenu = { categories: cats, items: list, exp: Date.now() + MENU_TTL_MS };
        return { categories: cats, items: list };
      })().finally(() => {
        inFlightMenu = null;
      });
    }
    const loaded = await inFlightMenu;
    categories = loaded.categories;
    allItems = loaded.items;
  }

  let items = allItems;
  if (options?.onlyAvailable) items = items.filter((i) => i.isAvailable);
  if (options?.onlySignature) items = items.filter((i) => i.isSignature);
  return { categories, items };
}

/** Auto-releases unseated reservations whose arrival + grace period has passed (throttled for speed). */
export async function releaseExpiredReservations(gracePeriodMin: number, force = false): Promise<number> {
  const nowMs = Date.now();
  if (!force && nowMs - lastExpireSweepMs < EXPIRE_SWEEP_MS) {
    return 0;
  }
  lastExpireSweepMs = nowMs;

  const db = await getD1();
  const now = new Date(nowMs);
  const cutoffIso = new Date(nowMs - gracePeriodMin * 60_000).toISOString();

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

  if (expired.length > 0) {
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
  }

  if (force || nowMs - lastCleanupSweepMs >= CLEANUP_SWEEP_MS) {
    lastCleanupSweepMs = nowMs;
    await cleanupOldReservations(7);
  }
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

export async function getLiveFloorStatus(
  requestedStart?: Date,
  requestedDurationMin?: number
): Promise<LiveFloorPayload> {
  const isDefaultWindow =
    (!requestedStart || Number.isNaN(requestedStart.getTime())) && !requestedDurationMin;

  if (isDefaultWindow) {
    const nowMs = Date.now();
    if (cachedDefaultFloor && cachedDefaultFloor.exp > nowMs) {
      return cachedDefaultFloor.data;
    }
    if (inFlightDefaultFloor) return inFlightDefaultFloor;
  }

  const compute = async (): Promise<LiveFloorPayload> => {
    const settings = await getPublicSettings();
    await releaseExpiredReservations(settings.gracePeriodMin);

    const db = await getD1();
    const now = new Date();
    const allowedDurations = [30, 60, 90, 120, 180, 240, 360, 480, 720, 1440];
    const slotDurationMin =
      requestedDurationMin && allowedDurations.includes(requestedDurationMin)
        ? requestedDurationMin
        : settings.slotDurationMin;
    const policy: BookingPolicy = {
      maxAdvanceHours: settings.maxAdvanceHours,
      slotDurationMin,
      gracePeriodMin: settings.gracePeriodMin,
    };

    const windowStart =
      requestedStart && !Number.isNaN(requestedStart.getTime()) ? requestedStart : now;
    const windowEnd = new Date(windowStart.getTime() + policy.slotDurationMin * 60_000);
    const lookaheadEnd = new Date(now.getTime() + Math.max(settings.maxAdvanceHours, 24) * 60 * 60_000);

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
             AND endAt > ? AND startAt <= ?
           ORDER BY startAt ASC`
        )
        .bind(windowStart.toISOString(), lookaheadEnd.toISOString())
        .all<{ tableId: number; startAt: string; endAt: string; status: string }>(),
    ]);

    const byTable = new Map<number, { tableId: number; startAt: Date; endAt: Date; status: string }[]>();
    const nextByTable = new Map<number, { startAt: string; endAt: string }>();
    for (const r of activeRes.results ?? []) {
      const tid = Number(r.tableId);
      const sDate = new Date(asIso(r.startAt));
      const eDate = new Date(asIso(r.endAt));
      if (sDate.getTime() < windowEnd.getTime() && eDate.getTime() > windowStart.getTime()) {
        const list = byTable.get(tid) ?? [];
        list.push({
          tableId: tid,
          startAt: sDate,
          endAt: eDate,
          status: String(r.status),
        });
        byTable.set(tid, list);
      } else if (sDate.getTime() >= windowEnd.getTime() && !nextByTable.has(tid)) {
        nextByTable.set(tid, { startAt: sDate.toISOString(), endAt: eDate.toISOString() });
      }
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
        nextBooking: nextByTable.get(tid) ?? null,
      };
    });

    const summary = {
      total: floorTables.length,
      empty: floorTables.filter((t) => t.liveStatus === "EMPTY").length,
      reserved: floorTables.filter((t) => t.liveStatus === "RESERVED").length,
      seated: floorTables.filter((t) => t.liveStatus === "SEATED").length,
      hold: floorTables.filter((t) => t.liveStatus === "HOLD" || t.liveStatus === "CLEANING").length,
    };

    const payload: LiveFloorPayload = {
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

    if (isDefaultWindow) {
      cachedDefaultFloor = { data: payload, exp: Date.now() + FLOOR_TTL_MS };
    }
    return payload;
  };

  if (isDefaultWindow) {
    inFlightDefaultFloor = compute().finally(() => {
      inFlightDefaultFloor = null;
    });
    return inFlightDefaultFloor;
  }
  return compute();
}
