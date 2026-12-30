import type { MetadataRoute } from "next";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://hotel-jatra.pranavlamkhade21.workers.dev";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/api/", "/booking/"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
