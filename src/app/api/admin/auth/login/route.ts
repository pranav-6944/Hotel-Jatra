import { NextResponse } from "next/server";
import { asBool, getD1 } from "@/lib/d1";
import { verifyPassword } from "@/lib/crypto";
import { isSameOrigin, setAdminSessionCookie } from "@/lib/auth";
import { checkRateLimit, clientIp } from "@/lib/rate-limit";
import { adminLoginSchema } from "@/lib/validators";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }
  const ip = clientIp(request);
  if (!checkRateLimit(`admin-login:${ip}`, 8, 15 * 60_000)) {
    return NextResponse.json({ error: "Too many login attempts. Try again later." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = adminLoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a valid email and password." }, { status: 400 });
  }

  const db = await getD1();
  const email = parsed.data.email.toLowerCase();
  const user = await db
    .prepare("SELECT id, email, name, role, passwordHash, isActive FROM AdminUser WHERE email = ? LIMIT 1")
    .bind(email)
    .first<Record<string, unknown>>();

  if (!user || !asBool(user.isActive) || !verifyPassword(parsed.data.password, String(user.passwordHash))) {
    return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
  }

  await setAdminSessionCookie({
    userId: Number(user.id),
    email: String(user.email),
    name: String(user.name),
    role: String(user.role),
  });

  return NextResponse.json({
    user: {
      id: Number(user.id),
      email: String(user.email),
      name: String(user.name),
      role: String(user.role),
    },
  });
}
