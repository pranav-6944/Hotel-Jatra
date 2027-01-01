import { NextResponse } from "next/server";
import { asBool, getD1 } from "@/lib/d1";
import { getAdminSession, isSameOrigin } from "@/lib/auth";
import { adminTableCreateSchema } from "@/lib/validators";
import { invalidateFloorCache } from "@/lib/reservations-service";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const db = await getD1();
  const res = await db
    .prepare("SELECT * FROM DiningTable ORDER BY zone ASC, code ASC")
    .all<Record<string, unknown>>();
  return NextResponse.json(
    {
      tables: (res.results ?? []).map((t) => ({
        id: Number(t.id),
        code: String(t.code),
        label: String(t.label),
        zone: String(t.zone),
        capacity: Number(t.capacity),
        isActive: asBool(t.isActive),
        manualStatus: String(t.manualStatus),
      })),
    },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body: unknown = await request.json().catch(() => null);
  const parsed = adminTableCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid table data." }, { status: 400 });
  }

  const db = await getD1();
  try {
    const out = await db
      .prepare(
        "INSERT INTO DiningTable (code, label, zone, capacity, updatedAt) VALUES (?, ?, ?, ?, ?)"
      )
      .bind(parsed.data.code, parsed.data.label, parsed.data.zone, parsed.data.capacity, new Date().toISOString())
      .run();
    invalidateFloorCache();
    return NextResponse.json({ id: out.meta?.last_row_id, ...parsed.data }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Table code already exists." }, { status: 409 });
  }
}
