import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession, isSameOrigin } from "@/lib/auth";
import { adminTableCreateSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tables = await prisma.diningTable.findMany({
    orderBy: [{ zone: "asc" }, { code: "asc" }],
  });
  return NextResponse.json({ tables });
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

  try {
    const table = await prisma.diningTable.create({ data: parsed.data });
    return NextResponse.json({ table }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Table code already exists." }, { status: 409 });
  }
}
