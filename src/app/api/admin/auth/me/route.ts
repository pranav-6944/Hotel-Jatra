import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ authenticated: false }, { headers: { "Cache-Control": "no-store" } });
  }
  return NextResponse.json(
    { authenticated: true, name: session.name, role: session.role },
    { headers: { "Cache-Control": "no-store" } }
  );
}
