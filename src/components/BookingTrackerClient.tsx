"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Clock, MessageCircle } from "lucide-react";
import { HoldToConfirmButton } from "./MotionPrimitives";

interface GuestBookingView {
  refCode: string;
  status: string;
  guestName: string;
  maskedPhone: string;
  partySize: number;
  startAt: string;
  endAt: string;
  kidsMildOption: boolean;
  celebrationSetup: boolean;
  notes: string;
  table: { code: string; label: string; zone: string; capacity: number };
}

export function BookingTrackerClient({
  initialBooking,
  whatsappUrl,
  rawToken,
  gracePeriodMin,
}: {
  initialBooking: GuestBookingView;
  whatsappUrl: string;
  rawToken: string;
  gracePeriodMin: number;
}) {
  const [booking, setBooking] = useState(initialBooking);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function cancelBooking() {
    setBusy(true);
    setErr("");
    try {
      const res = await fetch(
        `/api/reservations/${encodeURIComponent(booking.refCode)}/cancel?t=${encodeURIComponent(rawToken)}`,
        { method: "PATCH" }
      );
      const data = (await res.json()) as { status?: string; error?: string };
      if (!res.ok) {
        setErr(data.error ?? "Could not cancel booking.");
        return;
      }
      setBooking((prev) => ({ ...prev, status: data.status ?? "CANCELLED" }));
    } finally {
      setBusy(false);
    }
  }

  const canCancel = booking.status === "PENDING" || booking.status === "CONFIRMED";
  const when = new Date(booking.startAt).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-border-warm bg-card p-7 shadow-xl sm:p-9">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wider text-crimson">
            Private Booking Status (No Login)
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-ink">{booking.refCode}</h1>
        </div>
        <span
          className={`rounded-full px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider ${
            booking.status === "CONFIRMED" || booking.status === "SEATED"
              ? "bg-emerald-100 text-emerald-900"
              : booking.status === "CANCELLED" || booking.status === "NO_SHOW"
                ? "bg-red-100 text-red-900"
                : "bg-brass-soft text-[#6d4506]"
          }`}
        >
          {booking.status}
        </span>
      </div>

      <dl className="mt-6 grid gap-4 rounded-2xl bg-ivory p-5 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-xs font-bold uppercase text-ink-muted">Guest</dt>
          <dd className="mt-0.5 font-bold text-ink">
            {booking.guestName} ({booking.maskedPhone})
          </dd>
        </div>
        <div>
          <dt className="text-xs font-bold uppercase text-ink-muted">Table</dt>
          <dd className="mt-0.5 font-bold text-ink">
            {booking.table.code} — {booking.table.zone}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-bold uppercase text-ink-muted">Arrival Slot</dt>
          <dd className="mt-0.5 inline-flex items-center gap-1.5 font-bold text-ink">
            <Clock className="h-4 w-4 text-crimson" aria-hidden="true" />
            {when}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-bold uppercase text-ink-muted">Party Size</dt>
          <dd className="mt-0.5 font-bold text-ink">{booking.partySize} guests</dd>
        </div>
      </dl>

      <p className="mt-4 text-xs text-ink-muted">
        {booking.status === "PENDING"
          ? `Held for your arrival. Please arrive within ${gracePeriodMin} minutes of your slot or tap WhatsApp below so our staff confirms immediately.`
          : booking.status === "CANCELLED"
            ? "This booking is cancelled and the table has been released for other families."
            : "Thank you for dining with Hotel Jatra, Nighoj."}
      </p>

      {err && <p className="mt-3 text-xs font-bold text-red-700">{err}</p>}

      <div className="mt-6 flex flex-wrap gap-3">
        {canCancel && (
          <>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-whatsapp px-5 text-sm font-bold text-white hover:bg-whatsapp-hover"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Confirm on WhatsApp
            </a>
            <HoldToConfirmButton
              disabled={busy}
              onConfirm={() => void cancelBooking()}
              label={busy ? "Cancelling..." : "Hold to Cancel & Free Table"}
              holdingLabel="Keep holding to cancel..."
              className="inline-flex min-h-11 items-center rounded-full border border-red-300 px-5 text-sm font-bold text-red-800 hover:bg-red-50 disabled:opacity-60"
            />
          </>
        )}
        <Link
          href="/book"
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border-warm px-5 text-sm font-bold text-ink hover:bg-sand"
        >
          <CheckCircle2 className="h-4 w-4 text-crimson" aria-hidden="true" />
          Back to Live Floor Map
        </Link>
      </div>
    </div>
  );
}
