import { NextResponse } from "next/server";
import { getLiveFloorStatus } from "@/lib/reservations-service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const startParam = searchParams.get("startAt");
  const durParam = searchParams.get("durationMin");
  const requestedStart = startParam ? new Date(startParam) : undefined;
  const requestedDuration = durParam ? Number(durParam) : undefined;
  const floor = await getLiveFloorStatus(
    requestedStart,
    Number.isFinite(requestedDuration) ? requestedDuration : undefined
  );
  return NextResponse.json(floor);
}
