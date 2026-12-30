import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCfEnv, getD1 } from "@/lib/d1";
import { hashPassword, verifyPassword } from "@/lib/crypto";
import { isSameOrigin, setAdminSessionCookie } from "@/lib/auth";
import { checkRateLimit, clientIp } from "@/lib/rate-limit";

const registerSchema = z.object({
  name: z.string().trim().min(2, "Enter staff member name.").max(60),
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters.").max(128),
  inviteCode: z.string().trim().min(4, "Owner invite code is required.").max(128),
});

function timingSafeMatch(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const ip = clientIp(request);
  if (!checkRateLimit(`admin-reg:${ip}`, 5, 30 * 60_000)) {
    return NextResponse.json({ error: "Too many attempts. Try again later." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Check your registration fields." },
      { status: 400 }
    );
  }

  const db = await getD1();
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS "StaffInviteCode" (
        "id" INTEGER NOT NULL PRIMARY KEY CHECK (id = 1),
        "codeHash" TEXT NOT NULL,
        "updatedBy" INTEGER NOT NULL,
        "updatedAt" DATETIME NOT NULL
      )`
    )
    .run();

  // Prefer the owner's dashboard-managed salted scrypt code hash; fall back to env/secret if unset.
  const dbInvite = await db
    .prepare("SELECT codeHash FROM StaffInviteCode WHERE id = 1 LIMIT 1")
    .first<{ codeHash: string }>();

  if (dbInvite?.codeHash) {
    if (!verifyPassword(parsed.data.inviteCode, dbInvite.codeHash)) {
      return NextResponse.json({ error: "Invalid owner invite code." }, { status: 403 });
    }
  } else {
    let expectedCode: string | undefined;
    try {
      const env = await getCfEnv();
      expectedCode = (env as unknown as Record<string, string | undefined>).OWNER_INVITE_CODE;
    } catch {
      expectedCode = undefined;
    }
    expectedCode = expectedCode ?? process.env.OWNER_INVITE_CODE;

    if (!expectedCode || expectedCode.length < 6) {
      return NextResponse.json(
        {
          error:
            "Staff signup is currently closed. Please ask the hotel owner to generate an invite code from their dashboard.",
        },
        { status: 403 }
      );
    }

    if (!timingSafeMatch(parsed.data.inviteCode, expectedCode)) {
      return NextResponse.json({ error: "Invalid owner invite code." }, { status: 403 });
    }
  }

  const email = parsed.data.email.toLowerCase();
  const exists = await db
    .prepare("SELECT id FROM AdminUser WHERE email = ? LIMIT 1")
    .bind(email)
    .first<{ id: number }>();

  if (exists) {
    return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
  }

  const passwordHash = hashPassword(parsed.data.password);
  const created = await db
    .prepare(
      "INSERT INTO AdminUser (email, name, role, passwordHash, isActive, createdAt) VALUES (?, ?, 'STAFF', ?, 1, ?)"
    )
    .bind(email, parsed.data.name, passwordHash, new Date().toISOString())
    .run();

  const userId = Number(created.meta?.last_row_id);
  await setAdminSessionCookie({
    userId,
    email,
    name: parsed.data.name,
    role: "STAFF",
  });

  return NextResponse.json(
    { user: { id: userId, email, name: parsed.data.name, role: "STAFF" } },
    { status: 201 }
  );
}
