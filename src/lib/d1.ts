import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { D1Database, R2Bucket } from "@cloudflare/workers-types";

export interface CloudflareEnv {
  DB: D1Database;
  SESSION_SECRET?: string;
  GALLERY_BUCKET?: R2Bucket;
}

export async function getCfEnv(): Promise<CloudflareEnv> {
  const { env } = await getCloudflareContext({ async: true });
  return env as unknown as CloudflareEnv;
}

export async function getD1(): Promise<D1Database> {
  const env = await getCfEnv();
  if (!env.DB) {
    throw new Error("Cloudflare D1 binding 'DB' is missing.");
  }
  return env.DB;
}

export function asBool(v: unknown): boolean {
  return v === 1 || v === true || v === "1" || v === "true";
}

export function asIso(v: unknown): string {
  if (typeof v === "string") {
    const parsed = new Date(v.includes("T") ? v : v.replace(" ", "T") + "Z");
    return Number.isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString();
  }
  if (v instanceof Date) return v.toISOString();
  return new Date().toISOString();
}

export interface SettingsRow {
  id: number;
  name: string;
  marathiName: string;
  tagline: string;
  ownerName: string;
  phoneDisplay: string;
  phoneTel: string;
  whatsappNumber: string;
  addressLine1: string;
  addressLine2: string;
  hoursDisplay: string;
  homeDeliveryNote: string;
  logoUrl: string;
  rating: string;
  reviewCount: string;
  googleMapsUrl: string;
  googleMapsEmbedUrl: string;
  googleReviewUrl: string;
  isSamplePricing: boolean;
  maxAdvanceHours: number;
  slotDurationMin: number;
  gracePeriodMin: number;
}

export function mapSettings(row: Record<string, unknown>): SettingsRow {
  return {
    id: Number(row.id ?? 1),
    name: String(row.name ?? "Hotel Jatra"),
    marathiName: String(row.marathiName ?? "हॉटेल जत्रा"),
    tagline: String(row.tagline ?? "Authentic Maharashtrian Family Kitchen & Thali House"),
    ownerName: String(row.ownerName ?? "Hotel Jatra Management"),
    phoneDisplay: String(row.phoneDisplay ?? "+91 88055 67456"),
    phoneTel: String(row.phoneTel ?? "+918805567456"),
    whatsappNumber: String(row.whatsappNumber ?? "918805567456"),
    addressLine1: String(row.addressLine1 ?? "Near Mulika Devi College, Parner Road (MH SH 51)"),
    addressLine2: String(row.addressLine2 ?? "Nighoj, Tal. Parner, Dist. Ahilyanagar, Maharashtra"),
    hoursDisplay: String(row.hoursDisplay ?? "Open Daily · 11:00 AM – 12:00 AM"),
    homeDeliveryNote: String(row.homeDeliveryNote ?? "Home Delivery available around Nighoj via WhatsApp"),
    logoUrl: String(row.logoUrl ?? "/images/hotel-jatra-logo.webp"),
    rating: String(row.rating ?? "4.4"),
    reviewCount: String(row.reviewCount ?? "400+"),
    googleMapsUrl: String(row.googleMapsUrl ?? "https://www.google.com/maps/search/?api=1&query=Hotel+Jatra+Nighoj+Parner+Ahilyanagar+Maharashtra"),
    googleMapsEmbedUrl: String(row.googleMapsEmbedUrl ?? "https://maps.google.com/maps?q=Hotel+Jatra+Nighoj+Parner+Ahilyanagar+Maharashtra&t=&z=15&ie=UTF8&iwloc=&output=embed"),
    googleReviewUrl: String(row.googleReviewUrl ?? "https://www.google.com/maps/search/?api=1&query=Hotel+Jatra+Nighoj+Parner+Ahilyanagar+Maharashtra"),
    isSamplePricing: asBool(row.isSamplePricing),
    maxAdvanceHours: Number(row.maxAdvanceHours ?? 24),
    slotDurationMin: Number(row.slotDurationMin ?? 90),
    gracePeriodMin: Number(row.gracePeriodMin ?? 20),
  };
}
