"use client";

import { useState } from "react";
import { Check, Copy, ExternalLink, Star } from "lucide-react";
import type { PublicSiteSettings } from "./SiteShell";

const HIGHLIGHTS = [
  {
    title: "Authentic Mutton & Chicken Thalis",
    marathi: "स्पेशल गावरान थाळी",
    note: "Frequently praised in local directory listings for bold kala masala rassa, sukka & hot bhakri.",
  },
  {
    title: "Family Dining Until Midnight",
    marathi: "कुटुंबासाठी सोयीस्कर वेळ",
    note: "Popular evening & weekend stop along Parner Road (MH SH 51) near Molika Devi College.",
  },
  {
    title: "Convenient Nighoj Landmark",
    marathi: "निघोज रांजणखळगे मार्ग",
    note: "Ideal meal break for families visiting Nighoj Potholes and Malganga Devi Temple.",
  },
];

export function GoogleReviewCard({ settings }: { settings: PublicSiteSettings }) {
  const [copied, setCopied] = useState(false);
  const [selectedStars, setSelectedStars] = useState(5);
  const [draft, setDraft] = useState("");

  async function copyDraft() {
    const text =
      draft.trim() ||
      `Great Maharashtrian food and family hospitality at ${settings.name}, Nighoj! Loved the thali.`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <div className="flex gap-3 overflow-x-auto pb-2 snap-x snap-mandatory sm:grid sm:grid-cols-3 sm:overflow-visible sm:pb-0 lg:col-span-7">
        {HIGHLIGHTS.map((h) => (
          <div
            key={h.title}
            className="min-w-[78%] snap-start flex flex-col justify-between rounded-2xl border border-border-warm bg-card p-4 shadow-sm transition hover:-translate-y-1 hover:border-brass sm:min-w-0 sm:p-5"
          >
            <div>
              <div className="flex gap-0.5 text-brass">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-current" aria-hidden="true" />
                ))}
              </div>
              <h3 className="mt-3 font-display text-lg font-bold text-ink">{h.title}</h3>
              <p className="mt-0.5 font-marathi text-xs font-semibold text-crimson">{h.marathi}</p>
              <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">{h.note}</p>
            </div>
            <p className="mt-4 border-t border-border-warm/70 pt-3 text-[11px] font-bold uppercase tracking-wider text-ink-muted">
              Verified Public Listing Theme
            </p>
          </div>
        ))}
      </div>

      <div className="rounded-3xl border border-brass-light/35 bg-espresso p-6 text-ivory shadow-xl lg:col-span-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-brass-light">
              Direct Google Maps Review
            </p>
            <h3 className="mt-1 font-display text-2xl font-bold text-white">
              {settings.rating} ★ ({settings.reviewCount} Reviews)
            </h3>
          </div>
          <Star className="h-9 w-9 fill-brass-light text-brass-light" aria-hidden="true" />
        </div>

        <p className="mt-3 text-sm text-ivory/80">
          Google only accepts public reviews posted directly on Google Maps. Pick your rating, write a quick line, copy it, and open our Google Maps page in one tap!
        </p>

        <div className="mt-4 flex items-center gap-1" role="group" aria-label="Select star rating">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setSelectedStars(n)}
              aria-label={`${n} stars`}
              aria-pressed={selectedStars === n}
              className="rounded-full p-1 transition hover:scale-110"
            >
              <Star
                className={`h-6 w-6 ${n <= selectedStars ? "fill-brass-light text-brass-light" : "text-ivory/30"}`}
              />
            </button>
          ))}
        </div>

        <label htmlFor="reviewDraft" className="mt-3 block text-xs font-bold text-ivory/80">
          Your Review Draft (Optional)
        </label>
        <textarea
          id="reviewDraft"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          rows={2}
          placeholder="उदा. अप्रतिम मटण थाळी आणि छान फॅमिली वातावरण!"
          className="mt-1.5 w-full rounded-xl border border-ivory/20 bg-espresso-soft px-3 py-2 text-sm text-ivory placeholder:text-ivory/45 focus:border-brass-light focus:outline-none"
        />

        <div className="mt-4 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={copyDraft}
            className="inline-flex min-h-10 items-center gap-2 rounded-full border border-ivory/30 px-4 text-xs font-bold text-ivory transition hover:border-brass-light hover:text-brass-light"
          >
            {copied ? <Check className="h-4 w-4 text-[#6ee7a0]" /> : <Copy className="h-4 w-4" />}
            {copied ? "Copied!" : "Copy Text"}
          </button>
          <a
            href={settings.googleReviewUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-full bg-brass-light px-4 text-xs font-bold text-espresso transition hover:bg-[#f2ca7d]"
          >
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
            Post on Google Maps
          </a>
        </div>
      </div>
    </div>
  );
}
