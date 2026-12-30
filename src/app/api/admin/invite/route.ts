import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getD1 } from "@/lib/d1";
import { getAdminSession, isSameOrigin } from "@/lib/auth";
import { hashPassword } from "@/lib/crypto";
import { checkRateLimit } from "@/lib/rate-limit";

const ENSURE_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS "StaffInviteCode" (
  "id" INTEGER NOT NULL PRIMARY KEY CHECK (id = 1),
  "codeHash" TEXT NOT NULL,
  "updatedBy" INTEGER NOT NULL,
  "updatedAt" DATETIME NOT NULL
)`;

const inviteBodySchema = z.object({
  customCode: z.string().trim().min(6, "Custom code must be at least 6 characters.").max(64).optional(),
});

function generateInviteCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // unambiguous characters
  const bytes = crypto.randomBytes(8);
  let part1 = "";
  let part2 = "";
  for (let i = 0; i < 4; i++) {
    part1 += chars[(bytes[i] ?? 0) % chars.length];
    part2 += chars[(bytes[i + 4] ?? 0) % chars.length];
  }
  return `JATRA-${part1}-${part2}`;
}

async function requireOwner(request?: Request) {
  if (request && !isSameOrigin(request)) {
    return { error: NextResponse.json({ error: "Invalid origin." }, { status: 403 }) };
  }
  const session = await getAdminSession();
  if (!session) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  if (session.role !== "OWNER") {
    return {
      error: NextResponse.json(
        { error: "Only the hotel owner can manage the staff invite code." },
        { status: 403 }
      ),
    };
  }
  return { session };
}

export async function GET() {
  const auth = await requireOwner();
  if (auth.error) return auth.error;

  const db = await getD1();
  await db.prepare(ENSURE_TABLE_SQL).run();
  const row = await db
    .prepare("SELECT updatedAt FROM StaffInviteCode WHERE id = 1 LIMIT 1")
    .first<{ updatedAt: string }>();

  return NextResponse.json({
    isActive: Boolean(row),
    updatedAt: row?.updatedAt ?? null,
  });
}

export async function POST(request: Request) {
  const auth = await requireOwner(request);
  if (auth.error) return auth.error;

  if (!checkRateLimit(`admin-invite:${auth.session.userId}`, 10, 15 * 60_000)) {
    return NextResponse.json(
      { error: "Too many invite code updates. Try again later." },
      { status: 429 }
    );
  }

  const rawBody: unknown = await request.json().catch(() => ({}));
  const parsed = inviteBodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid invite code." },
      { status: 400 }
    );
  }

  const code = parsed.data.customCode ?? generateInviteCode();
  const codeHash = hashPassword(code);
  const now = new Date().toISOString();

  const db = await getD1();
  await db.prepare(ENSURE_TABLE_SQL).run();
  await db
    .prepare(
      `INSERT INTO StaffInviteCode (id, codeHash, updatedBy, updatedAt)
       VALUES (1, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET codeHash = excluded.codeHash, updatedBy = excluded.updatedBy, updatedAt = excluded.updatedAt`
    )
    .bind(codeHash, auth.session.userId, now)
    .run();

  // Plaintext code is returned once so the owner can share it; only its salted scrypt hash is stored.
  return NextResponse.json({ ok: true, isActive: true, code, updatedAt: now });
}

export async function DELETE(request: Request) {
  const auth = await requireOwner(request);
  if (auth.error) return auth.error;

  const db = await getD1();
  await db.prepare(ENSURE_TABLE_SQL).run();
  await db.prepare("DELETE FROM StaffInviteCode WHERE id = 1").run();

  return NextResponse.json({ ok: true, isActive: false, updatedAt: null });
}
