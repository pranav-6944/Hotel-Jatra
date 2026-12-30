import { NextResponse } from "next/server";
import { asBool, asIso, getD1 } from "@/lib/d1";
import { getAdminSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

// Neutralizes spreadsheet formula injection (CWE-1236) and properly quotes RFC 4180 CSV cells.
function csvCell(value: unknown): string {
  const raw = String(value ?? "");
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replaceAll('"', '""')}"`;
}

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const db = await getD1();
  const res = await db
    .prepare(
      `SELECT r.refCode, r.status, r.guestName, r.guestPhone, r.partySize,
              r.startAt, r.endAt, r.kidsMildOption, r.celebrationSetup, r.notes,
              t.code AS tableCode, t.zone AS tableZone
       FROM Reservation r
       INNER JOIN DiningTable t ON t.id = r.tableId
       ORDER BY r.startAt DESC
       LIMIT 500`
    )
    .all<Record<string, unknown>>();

  const header = [
    "Ref Code",
    "Status",
    "Guest Name",
    "Mobile",
    "Party Size",
    "Table Code",
    "Zone",
    "Arrival (IST)",
    "Kids/Mild",
    "Celebration",
    "Notes",
  ];

  const rows = (res.results ?? []).map((r) => [
    r.refCode,
    r.status,
    r.guestName,
    `+91 ${String(r.guestPhone ?? "")}`,
    r.partySize,
    r.tableCode,
    r.tableZone,
    new Date(asIso(r.startAt)).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }),
    asBool(r.kidsMildOption) ? "Yes" : "No",
    asBool(r.celebrationSetup) ? "Yes" : "No",
    r.notes,
  ]);

  // UTF-8 BOM ensures Excel opens Marathi & Unicode characters cleanly
  const csv = "\uFEFF" + [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
  const stamp = new Date().toISOString().slice(0, 10);

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="hotel-jatra-bookings-${stamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
