import { cookies } from "next/headers";
import { getCfEnv } from "./d1";
import { signPayload, verifySignedPayload } from "./crypto";

export const ADMIN_COOKIE_NAME = "hj_admin_session";
const SESSION_TTL_SEC = 60 * 60 * 12;

export interface AdminSession {
  userId: number;
  email: string;
  name: string;
  role: string;
  exp: number;
}

async function resolveSecret(): Promise<string | null> {
  try {
    const env = await getCfEnv();
    if (env.SESSION_SECRET && env.SESSION_SECRET.length >= 24) return env.SESSION_SECRET;
  } catch {
    // Fallback for local Node scripts outside Worker context
  }
  const secret = process.env.SESSION_SECRET;
  if (secret && secret.length >= 24) return secret;
  if (process.env.NODE_ENV === "production") return null;
  return "dev-only-hotel-jatra-insecure-fallback-change-env";
}

export async function createAdminSessionToken(session: Omit<AdminSession, "exp">): Promise<string> {
  const secret = await resolveSecret();
  if (!secret) throw new Error("SESSION_SECRET must be set in production");
  const full: AdminSession = {
    ...session,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SEC,
  };
  const encoded = Buffer.from(JSON.stringify(full)).toString("base64url");
  const sig = signPayload(encoded, secret);
  return `${encoded}.${sig}`;
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return null;
  const secret = await resolveSecret();
  if (!secret) return null;
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;
  if (!verifySignedPayload(encoded, sig, secret)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as AdminSession;
    if (!parsed || typeof parsed.userId !== "number" || typeof parsed.exp !== "number") return null;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function setAdminSessionCookie(session: Omit<AdminSession, "exp">): Promise<void> {
  const token = await createAdminSessionToken(session);
  const store = await cookies();
  store.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SEC,
  });
}

export async function clearAdminSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete(ADMIN_COOKIE_NAME);
}

export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const host = request.headers.get("host");
  if (!host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
