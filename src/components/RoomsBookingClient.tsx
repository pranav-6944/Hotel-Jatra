"use client";

import { useCallback, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BedDouble,
  Calendar,
  Car,
  CheckCircle2,
  Droplets,
  MessageCircle,
  RefreshCw,
  Tv,
  Users,
  Wifi,
  Wind,
  X,
} from "lucide-react";
import { addDaysIsoDate, todayIstIsoDate } from "@/lib/lodging-rules";
import { formatINR } from "@/lib/whatsapp";

export interface PublicRoom {
  id: number;
  code: string;
  name: string;
  marathiName: string;
  roomType: string;
  maxGuests: number;
  pricePerNightInr: number;
  amenities: string[];
  availableHours?: string;
  maxStayNights?: number;
  description: string;
  liveStatus: "AVAILABLE" | "BOOKED";
  nextBookedFrom?: string | null;
}

interface RoomsPayload {
  checkIn: string;
  checkOut: string;
  nights: number;
  summary: { total: number; available: number; booked: number };
  rooms: PublicRoom[];
}

interface RoomBookingConfirmation {
  refCode: string;
  whatsappUrl: string;
  booking: {
    refCode: string;
    roomCode: string;
    roomName: string;
    guestName: string;
    guestsCount: number;
    checkInDate: string;
    checkOutDate: string;
    nights: number;
    estimatedTotalInr: number;
  };
}

function amenityIcon(label: string) {
  const lower = label.toLowerCase();
  if (lower.includes("ac")) return Wind;
  if (lower.includes("wifi")) return Wifi;
  if (lower.includes("parking")) return Car;
  if (lower.includes("tv")) return Tv;
  if (lower.includes("water")) return Droplets;
  return BedDouble;
}

function roomTypeLabel(roomType: string): string {
  if (roomType === "AC") return "AC Room";
  if (roomType === "NON_AC") return "Non-AC";
  if (roomType === "FAMILY") return "Family Suite";
  return roomType;
}

export function RoomsBookingClient({
  initialData,
  isSamplePricing,
}: {
  initialData: RoomsPayload;
  isSamplePricing: boolean;
}) {
  const today = todayIstIsoDate();
  const [data, setData] = useState<RoomsPayload>(initialData);
  const [checkIn, setCheckIn] = useState(initialData.checkIn);
  const [checkOut, setCheckOut] = useState(initialData.checkOut);
  const [minGuests, setMinGuests] = useState(1);
  const [loading, setLoading] = useState(false);
  const [filterErr, setFilterErr] = useState("");

  const [selectedRoom, setSelectedRoom] = useState<PublicRoom | null>(null);
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [guestsCount, setGuestsCount] = useState(2);
  const [notes, setNotes] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [submitting, setSubmitting] = useState(false);
  const [formErr, setFormErr] = useState("");
  const [confirmation, setConfirmation] = useState<RoomBookingConfirmation | null>(null);

  const loadAvailability = useCallback(async (inDate: string, outDate: string) => {
    setFilterErr("");
    setLoading(true);
    try {
      const res = await fetch(
        `/api/rooms?checkIn=${encodeURIComponent(inDate)}&checkOut=${encodeURIComponent(outDate)}`,
        { cache: "no-store" }
      );
      const body = (await res.json()) as RoomsPayload & { error?: string };
      if (!res.ok) {
        setFilterErr(body.error ?? "Could not check availability for those dates.");
        return;
      }
      setData(body);
    } catch {
      setFilterErr("Network error while checking rooms. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  function openRoomModal(room: PublicRoom) {
    if (room.liveStatus !== "AVAILABLE") return;
    setSelectedRoom(room);
    setGuestsCount(Math.min(Math.max(minGuests, 1), room.maxGuests));
    setFormErr("");
  }

  async function submitBooking(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedRoom) return;
    setFormErr("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/rooms/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomId: selectedRoom.id,
          guestName,
          guestPhone,
          guestsCount,
          checkInDate: data.checkIn,
          checkOutDate: data.checkOut,
          notes,
          website,
        }),
      });
      const body = (await res.json()) as RoomBookingConfirmation & { error?: string };
      if (!res.ok) {
        setFormErr(body.error ?? "Could not submit your room request.");
        return;
      }
      setConfirmation(body);
      setSelectedRoom(null);
      setGuestName("");
      setGuestPhone("");
      setNotes("");
      void loadAvailability(data.checkIn, data.checkOut);
    } catch {
      setFormErr("Network error. Please try again or message us on WhatsApp.");
    } finally {
      setSubmitting(false);
    }
  }

  const visibleRooms = data.rooms.filter((r) => r.maxGuests >= minGuests);

  return (
    <div className="space-y-6">
      {/* Date & Guest Filter Bar */}
      <div className="rounded-3xl border border-border-warm bg-card p-4 shadow-sm sm:p-5">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:items-end">
          <div>
            <label htmlFor="roomCheckIn" className="block text-xs font-bold text-ink">
              Check-in Date
            </label>
            <input
              id="roomCheckIn"
              type="date"
              min={today}
              value={checkIn}
              onChange={(e) => {
                const nextIn = e.target.value;
                setCheckIn(nextIn);
                if (nextIn >= checkOut) {
                  setCheckOut(addDaysIsoDate(nextIn, 1));
                }
              }}
              className="mt-1 min-h-10 w-full rounded-xl border border-border-warm bg-white px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="roomCheckOut" className="block text-xs font-bold text-ink">
              Check-out Date
            </label>
            <input
              id="roomCheckOut"
              type="date"
              min={addDaysIsoDate(checkIn, 1)}
              value={checkOut}
              onChange={(e) => setCheckOut(e.target.value)}
              className="mt-1 min-h-10 w-full rounded-xl border border-border-warm bg-white px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="roomGuestsFilter" className="block text-xs font-bold text-ink">
              Guests
            </label>
            <select
              id="roomGuestsFilter"
              value={minGuests}
              onChange={(e) => setMinGuests(Number(e.target.value))}
              className="mt-1 min-h-10 w-full rounded-xl border border-border-warm bg-white px-3 text-sm"
            >
              {[1, 2, 3, 4, 5, 6].map((g) => (
                <option key={g} value={g}>
                  {g}+ {g === 1 ? "Guest" : "Guests"}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadAvailability(checkIn, checkOut)}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-espresso px-5 text-sm font-bold text-brass-light transition hover:bg-crimson hover:text-white disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
            Check Rooms
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-border-warm pt-3 text-xs text-ink-muted">
          <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
            <Calendar className="h-3.5 w-3.5 text-crimson" aria-hidden="true" />
            {data.checkIn} → {data.checkOut} ({data.nights} {data.nights === 1 ? "night" : "nights"})
          </span>
          <span className="font-bold text-emerald-700">
            {data.summary.available} of {data.summary.total} rooms available
          </span>
        </div>

        {filterErr && (
          <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-red-800">
            {filterErr}
          </p>
        )}
      </div>

      {/* Confirmation Banner */}
      <AnimatePresence>
        {confirmation && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            role="status"
            className="space-y-3 rounded-3xl border-2 border-emerald-500/50 bg-emerald-50 p-5 text-emerald-950 shadow-sm"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
                <div>
                  <h2 className="font-display text-xl font-bold">
                    Room Request Received ({confirmation.refCode})
                  </h2>
                  <p className="mt-1 text-sm">
                    {confirmation.booking.roomName} · {confirmation.booking.checkInDate} →{" "}
                    {confirmation.booking.checkOutDate} ({confirmation.booking.nights}{" "}
                    {confirmation.booking.nights === 1 ? "night" : "nights"}) · Estimated{" "}
                    <strong>{formatINR(confirmation.booking.estimatedTotalInr)}</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Dismiss confirmation"
                onClick={() => setConfirmation(null)}
                className="rounded-full p-1 hover:bg-emerald-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-emerald-900/80">
              No online payment taken — send this request on WhatsApp for quick confirmation and check-in details.
            </p>
            <a
              href={confirmation.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-10 items-center gap-2 rounded-full bg-whatsapp px-5 text-xs font-bold text-white hover:bg-whatsapp-hover"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Confirm Stay on WhatsApp
            </a>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Rooms Grid */}
      <div className="grid gap-4 md:grid-cols-2">
        {visibleRooms.map((room) => {
          const available = room.liveStatus === "AVAILABLE";
          const stayTotal = room.pricePerNightInr * data.nights;
          return (
            <article
              key={room.id}
              className={`flex h-full flex-col overflow-hidden rounded-3xl border bg-card shadow-sm transition ${
                available ? "border-border-warm hover:border-brass hover:shadow-md" : "border-border-warm opacity-75"
              }`}
            >
              {/* Clean architectural header band (no placeholder photos pretending to be rooms) */}
              <div className="flex items-center justify-between gap-3 bg-gradient-to-r from-[#281913] via-espresso to-[#160d09] px-5 py-4 text-ivory">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-brass/50 bg-white/5 text-brass-light">
                    <BedDouble className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-brass-light">
                      {room.code} · {roomTypeLabel(room.roomType)}
                    </div>
                    <h2 className="font-display text-lg font-bold leading-snug text-white sm:text-xl">
                      {room.name}
                    </h2>
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold ${
                    available
                      ? "bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/40"
                      : "bg-red-500/20 text-red-200 ring-1 ring-red-400/40"
                  }`}
                >
                  {available ? "Available" : "Booked"}
                </span>
              </div>

              <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                <div>
                  {room.marathiName && (
                    <p className="font-marathi text-xs font-bold text-crimson">{room.marathiName}</p>
                  )}
                  {room.description && (
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                      {room.description}
                    </p>
                  )}
                  <p className="mt-2 text-xs font-semibold text-ink">
                    Availability: <span className="text-crimson">{room.availableHours ?? "24 hrs (Flexible)"}</span>{" "}
                    <span className="text-ink-muted">· Up to {room.maxStayNights ?? 14} nights</span>
                  </p>
                  {available && room.nextBookedFrom && (
                    <p className="mt-2 inline-flex rounded-full bg-amber-100 px-3 py-1 text-[11px] font-bold text-amber-900">
                      Free for selected dates · Next booked from {room.nextBookedFrom}
                    </p>
                  )}

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full border border-border-warm bg-ivory px-2.5 py-1 text-[11px] font-semibold text-ink">
                      <Users className="h-3 w-3 text-crimson" aria-hidden="true" />
                      Up to {room.maxGuests} guests
                    </span>
                    {room.amenities.map((amenity) => {
                      const Icon = amenityIcon(amenity);
                      return (
                        <span
                          key={amenity}
                          className="inline-flex items-center gap-1 rounded-full border border-border-warm bg-ivory px-2.5 py-1 text-[11px] font-semibold text-ink-muted"
                        >
                          <Icon className="h-3 w-3 text-brass" aria-hidden="true" />
                          {amenity}
                        </span>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-border-warm pt-4">
                  <div>
                    <div className="text-xl font-extrabold text-ink tabular-nums">
                      {formatINR(room.pricePerNightInr)}
                      <span className="text-xs font-semibold text-ink-muted"> / night</span>
                    </div>
                    <div className="text-[11px] font-medium text-ink-muted tabular-nums">
                      Est. {formatINR(stayTotal)} for {data.nights}{" "}
                      {data.nights === 1 ? "night" : "nights"}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!available}
                    onClick={() => openRoomModal(room)}
                    className="inline-flex min-h-10 items-center rounded-full bg-crimson px-5 text-xs font-bold text-white transition hover:bg-crimson-hover disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600 sm:text-sm"
                  >
                    {available ? "Book Room" : "Unavailable"}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {visibleRooms.length === 0 && (
        <div className="rounded-2xl border border-dashed border-border-warm bg-card p-10 text-center text-sm text-ink-muted">
          No single room fits {minGuests}+ guests. Lower the guest filter or call us for multiple rooms together.
        </div>
      )}

      <p className="text-center text-xs text-ink-muted">
        {isSamplePricing
          ? "Sample room tariffs shown — confirm final stay rate, check-in timing & valid government ID requirement at reception or on WhatsApp."
          : "Confirm final room tariff, check-in timing & valid government photo ID at reception or on WhatsApp. No online payment required to reserve."}
      </p>

      {/* Zero-Login Room Booking Modal */}
      <AnimatePresence>
        {selectedRoom && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-[#140c08]/70 p-4 backdrop-blur-sm"
            onClick={() => setSelectedRoom(null)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={`Book ${selectedRoom.name}`}
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md overflow-hidden rounded-3xl border border-border-warm bg-ivory shadow-2xl"
            >
              <div className="flex items-center justify-between bg-espresso px-5 py-4 text-ivory">
                <div>
                  <h2 className="font-display text-xl font-bold">{selectedRoom.name}</h2>
                  <p className="text-[11px] text-brass-light">
                    {data.checkIn} → {data.checkOut} · {data.nights}{" "}
                    {data.nights === 1 ? "night" : "nights"} ·{" "}
                    {formatINR(selectedRoom.pricePerNightInr * data.nights)} est.
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close booking dialog"
                  onClick={() => setSelectedRoom(null)}
                  className="rounded-full p-1.5 hover:bg-white/15"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={(e) => void submitBooking(e)} className="space-y-3 p-5">
                <input
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  className="hidden"
                  aria-hidden="true"
                />

                <div>
                  <label htmlFor="rmGuestName" className="block text-xs font-bold text-ink">
                    Your Full Name *
                  </label>
                  <input
                    id="rmGuestName"
                    required
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="e.g. Rajesh Pawar"
                    className="mt-1 min-h-10 w-full rounded-xl border border-border-warm bg-white px-3 text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="rmGuestPhone" className="block text-xs font-bold text-ink">
                    Mobile Number *
                  </label>
                  <input
                    id="rmGuestPhone"
                    type="tel"
                    inputMode="numeric"
                    required
                    value={guestPhone}
                    onChange={(e) => setGuestPhone(e.target.value)}
                    placeholder="10-digit mobile number"
                    className="mt-1 min-h-10 w-full rounded-xl border border-border-warm bg-white px-3 text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="rmGuestsCount" className="block text-xs font-bold text-ink">
                    Number of Guests * (Max {selectedRoom.maxGuests})
                  </label>
                  <input
                    id="rmGuestsCount"
                    type="number"
                    min={1}
                    max={selectedRoom.maxGuests}
                    required
                    value={guestsCount}
                    onChange={(e) => setGuestsCount(Number(e.target.value))}
                    className="mt-1 min-h-10 w-full rounded-xl border border-border-warm bg-white px-3 text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="rmNotes" className="block text-xs font-bold text-ink">
                    Arrival Time / Special Request (Optional)
                  </label>
                  <input
                    id="rmNotes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. Arriving around 9 PM, extra pillow..."
                    className="mt-1 min-h-10 w-full rounded-xl border border-border-warm bg-white px-3 text-sm"
                  />
                </div>

                {formErr && (
                  <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-red-800">
                    {formErr}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-1 inline-flex min-h-11 w-full items-center justify-center rounded-full bg-crimson text-sm font-bold text-white transition hover:bg-crimson-hover disabled:opacity-60"
                >
                  {submitting ? "Reserving Room..." : "Reserve Room (No Login Needed)"}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
