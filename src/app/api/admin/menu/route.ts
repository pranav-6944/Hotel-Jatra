import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession, isSameOrigin } from "@/lib/auth";
import { adminMenuCreateSchema } from "@/lib/validators";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const [categories, items] = await Promise.all([
    prisma.menuCategory.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.menuItem.findMany({ orderBy: [{ categoryId: "asc" }, { sortOrder: "asc" }], include: { category: true } }),
  ]);
  return NextResponse.json({ categories, items });
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body: unknown = await request.json().catch(() => null);
  const parsed = adminMenuCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid dish details." }, { status: 400 });
  }

  const slugBase = parsed.data.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const slug = `${slugBase}-${Date.now().toString(36)}`;
  const item = await prisma.menuItem.create({
    data: { ...parsed.data, slug },
    include: { category: true },
  });
  return NextResponse.json({ item }, { status: 201 });
}
