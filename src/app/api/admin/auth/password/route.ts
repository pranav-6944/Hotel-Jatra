import { NextResponse } from "next/server";
import { z } from "zod";
import { getD1 } from "@/lib/d1";
import { getAdminSession, isSameOrigin } from "@/lib/auth";
import { hashPassword, verifyPassword } from "@/lib/crypto";

const passwordSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password."),
  newPassword: z.string().min(8, "New password must be at least 8 characters.").max(128),
});

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Invalid origin." }, { status: 403 });
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body: unknown = await request.json().catch(() => null);
  const parsed = passwordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid password input." },
      { status: 400 }
    );
  }

  const db = await getD1();
  const user = await db
    .prepare("SELECT id, passwordHash FROM AdminUser WHERE id = ? LIMIT 1")
    .bind(session.userId)
    .first<{ id: number; passwordHash: string }>();

  if (!user || !verifyPassword(parsed.data.currentPassword, user.passwordHash)) {
    return NextResponse.json({ error: "Current password is incorrect." }, { status: 401 });
  }

  const nextHash = hashPassword(parsed.data.newPassword);
  await db
    .prepare("UPDATE AdminUser SET passwordHash = ? WHERE id = ?")
    .bind(nextHash, user.id)
    .run();

  return NextResponse.json({ ok: true });
}
