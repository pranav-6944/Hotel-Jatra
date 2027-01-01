import { NextResponse } from "next/server";
import { getMenuCatalog } from "@/lib/reservations-service";

export const dynamic = "force-dynamic";

export async function GET() {
  const catalog = await getMenuCatalog({ onlyAvailable: true });
  return NextResponse.json(catalog, {
    headers: {
      "Cache-Control": "public, max-age=30, s-maxage=60, stale-while-revalidate=300",
      "CDN-Cache-Control": "public, max-age=60, stale-while-revalidate=300",
    },
  });
}
