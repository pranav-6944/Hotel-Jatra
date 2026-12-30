import { NextResponse } from "next/server";
import { getMenuCatalog } from "@/lib/reservations-service";

export const dynamic = "force-dynamic";

export async function GET() {
  const catalog = await getMenuCatalog({ onlyAvailable: true });
  return NextResponse.json(catalog);
}
