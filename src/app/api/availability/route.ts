import { NextResponse } from "next/server";
import { getLiveFloorStatus } from "@/lib/reservations-service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const startParam = searchParams.get("startAt");
  const durParam = searchParams.get("durationMin");
  const requestedStart = startParam ? new Date(startParam) : undefined;
  const requestedDuration = durParam ? Number(durParam) : undefined;
  const isDefault = !startParam && !durParam;
  const floor = await getLiveFloorStatus(
    requestedStart,
    Number.isFinite(requestedDuration) ? requestedDuration : undefined
  );
  return NextResponse.json(floor, {
    headers: isDefault
      ? {
          "Cache-Control": "public, max-age=3, s-maxage=5, stale-while-revalidate=15",
          "CDN-Cache-Control": "public, max-age=5, stale-while-revalidate=15",
        }
      : { "Cache-Control": "no-store" },
  });
}
