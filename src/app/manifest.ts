import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Hotel Jatra — Nighoj Family Restaurant",
    short_name: "Hotel Jatra",
    description:
      "Authentic Maharashtrian thalis, zero-login live table booking, 3D menu book, and WhatsApp home delivery in Nighoj, Parner, Ahilyanagar.",
    start_url: "/",
    display: "standalone",
    background_color: "#fbf6ee",
    theme_color: "#1c120e",
    lang: "en-IN",
    icons: [
      {
        src: "/images/hotel-jatra-icon.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
