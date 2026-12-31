import { getGalleryData } from "@/lib/gallery-service";
import { getPublicSettings } from "@/lib/reservations-service";
import { GalleryGridClient } from "@/components/GalleryGridClient";
import { MobileStickyBar, SiteFooter, SiteHeader, WhatsAppFab } from "@/components/SiteShell";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Photos & Videos Gallery",
  description:
    "Explore Hotel Jatra Nighoj food photos, thalis, family dining ambience, and kitchen reels.",
  alternates: { canonical: "/gallery" },
};

export default async function GalleryPage() {
  const [settings, gallery] = await Promise.all([getPublicSettings(), getGalleryData()]);

  return (
    <>
      <SiteHeader settings={settings} />
      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-crimson">
            Photos &amp; Videos · निघोज, पारनेर
          </p>
          <h1 className="mt-1 font-display text-4xl font-bold text-ink sm:text-5xl">
            Hotel Jatra Gallery
          </h1>
          <p className="mt-2 max-w-2xl text-base text-ink-muted">
            Tap any photo to zoom in, filter by category, or jump straight to live guest-uploaded photos on Google Maps.
          </p>
        </div>
        <GalleryGridClient
          photos={gallery.photos}
          videos={gallery.videos}
          googleMapsUrl={settings.googleMapsUrl}
        />
      </main>
      <SiteFooter settings={settings} />
      <WhatsAppFab settings={settings} />
      <MobileStickyBar settings={settings} />
    </>
  );
}
