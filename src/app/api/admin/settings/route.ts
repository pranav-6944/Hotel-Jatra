import { NextResponse } from "next/server";
import { getD1 } from "@/lib/d1";
import { getAdminSession, isSameOrigin } from "@/lib/auth";
import { invalidateSettingsCache } from "@/lib/reservations-service";
import { getPublicSettings } from "@/lib/reservations-service";
import { adminSettingsPatchSchema } from "@/lib/validators";

export async function PATCH(request: Request) {
  if (!isSameOrigin(request)) return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body: unknown = await request.json().catch(() => null);
  const parsed = adminSettingsPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid settings." }, { status: 400 });
  }

  const fields: string[] = [];
  const vals: unknown[] = [];
  const d = parsed.data;
  if (d.ownerName !== undefined) { fields.push("ownerName = ?"); vals.push(d.ownerName); }
  if (d.phoneDisplay !== undefined) { fields.push("phoneDisplay = ?"); vals.push(d.phoneDisplay); }
  if (d.phoneTel !== undefined) { fields.push("phoneTel = ?"); vals.push(d.phoneTel); }
  if (d.whatsappNumber !== undefined) { fields.push("whatsappNumber = ?"); vals.push(d.whatsappNumber); }
  if (d.addressLine1 !== undefined) { fields.push("addressLine1 = ?"); vals.push(d.addressLine1); }
  if (d.addressLine2 !== undefined) { fields.push("addressLine2 = ?"); vals.push(d.addressLine2); }
  if (d.hoursDisplay !== undefined) { fields.push("hoursDisplay = ?"); vals.push(d.hoursDisplay); }
  if (d.homeDeliveryNote !== undefined) { fields.push("homeDeliveryNote = ?"); vals.push(d.homeDeliveryNote); }
  if (d.logoUrl !== undefined) { fields.push("logoUrl = ?"); vals.push(d.logoUrl); }
  if (d.googleMapsUrl !== undefined) { fields.push("googleMapsUrl = ?"); vals.push(d.googleMapsUrl); }
  if (d.googleReviewUrl !== undefined) { fields.push("googleReviewUrl = ?"); vals.push(d.googleReviewUrl); }
  if (d.isSamplePricing !== undefined) { fields.push("isSamplePricing = ?"); vals.push(d.isSamplePricing ? 1 : 0); }
  if (d.maxAdvanceHours !== undefined) { fields.push("maxAdvanceHours = ?"); vals.push(d.maxAdvanceHours); }
  if (d.slotDurationMin !== undefined) { fields.push("slotDurationMin = ?"); vals.push(d.slotDurationMin); }
  if (d.gracePeriodMin !== undefined) { fields.push("gracePeriodMin = ?"); vals.push(d.gracePeriodMin); }
  fields.push("updatedAt = ?");
  vals.push(new Date().toISOString());

  const db = await getD1();
  await db.prepare(`UPDATE RestaurantSettings SET ${fields.join(", ")} WHERE id = 1`).bind(...vals).run();
  invalidateSettingsCache();
  const settings = await getPublicSettings();
  return NextResponse.json({ settings });
}
