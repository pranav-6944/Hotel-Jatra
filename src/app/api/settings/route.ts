import { NextResponse } from "next/server";
import { getPublicSettings } from "@/lib/reservations-service";

export const dynamic = "force-dynamic";

export async function GET() {
  const settings = await getPublicSettings();
  return NextResponse.json(
    { settings },
    {
      headers: {
        "Cache-Control": "public, max-age=30, s-maxage=60, stale-while-revalidate=300",
        "CDN-Cache-Control": "public, max-age=60, stale-while-revalidate=300",
      },
    }
  );
}
