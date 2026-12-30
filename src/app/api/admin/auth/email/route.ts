import { NextResponse } from "next/server";
import { z } from "zod";
import { asBool, getD1 } from "@/lib/d1";
import { getAdminSession, isSameOrigin, setAdminSessionCookie } from "@/lib/auth";
import { verifyPassword } from "@/lib/crypto";
import { checkRateLimit } from "@/lib/rate-limit";

const emailSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password."),
  newEmail: z.string().trim().toLowerCase().email("Enter a valid email address.").max(160),
});

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  }
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!checkRateLimit(`admin-email:${session.userId}`, 6, 15 * 60_000)) {
    return NextResponse.json(
      { error: "Too many email update attempts. Try again later." },
      { status: 429 }
    );
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = emailSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid email input." },
      { status: 400 }
    );
  }

  const db = await getD1();
  const user = await db
    .prepare("SELECT id, email, name, role, passwordHash, isActive FROM AdminUser WHERE id = ? LIMIT 1")
    .bind(session.userId)
    .first<{
      id: number;
      email: string;
      name: string;
      role: string;
      passwordHash: string;
      isActive: number | boolean;
    }>();

  if (!user || !asBool(user.isActive) || !verifyPassword(parsed.data.currentPassword, user.passwordHash)) {
    return NextResponse.json({ error: "Current password is incorrect." }, { status: 401 });
  }

  if (parsed.data.newEmail === user.email.toLowerCase()) {
    return NextResponse.json({ error: "That is already your current login email." }, { status: 400 });
  }

  const existing = await db
    .prepare("SELECT id FROM AdminUser WHERE email = ? AND id != ? LIMIT 1")
    .bind(parsed.data.newEmail, user.id)
    .first<{ id: number }>();

  if (existing) {
    return NextResponse.json(
      { error: "That email is already used by another staff account." },
      { status: 409 }
    );
  }

  try {
    await db
      .prepare("UPDATE AdminUser SET email = ? WHERE id = ?")
      .bind(parsed.data.newEmail, user.id)
      .run();
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.toLowerCase().includes("unique")) {
      return NextResponse.json(
        { error: "That email is already used by another staff account." },
        { status: 409 }
      );
    }
    throw err;
  }

  await setAdminSessionCookie({
    userId: user.id,
    email: parsed.data.newEmail,
    name: user.name,
    role: user.role,
  });

  return NextResponse.json({ ok: true, email: parsed.data.newEmail });
}
