"use client";

import { useCallback, useEffect, useState } from "react";
import { MessageCircle } from "lucide-react";
import { buildWhatsAppUrl, formatINR } from "@/lib/whatsapp";
import { HoldToConfirmButton } from "./MotionPrimitives";

interface AdminRoom {
  id: number;
  code: string;
  name: string;
  marathiName: string;
  roomType: string;
  maxGuests: number;
  pricePerNightInr: number;
  amenities: string;
  availableHours: string;
  maxStayNights: number;
  description: string;
  isAvailable: boolean;
}

interface AdminRoomBooking {
  id: string;
  refCode: string;
  roomCode: string;
  roomName: string;
  guestName: string;
  guestPhone: string;
  guestsCount: number;
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  estimatedTotalInr: number;
  status: string;
  notes: string;
}

const DEFAULT_ROOM_TYPES = [
  { value: "AC", label: "AC Room" },
  { value: "NON_AC", label: "Non-AC Room" },
  { value: "FAMILY", label: "Family Suite" },
] as const;

const CUSTOM_OPTION = "__CUSTOM__";

const BOOKING_STATUS_OPTIONS = [
  "PENDING",
  "CONFIRMED",
  "CHECKED_IN",
  "CHECKED_OUT",
  "CANCELLED",
] as const;

export function AdminRoomsTab({
  restaurantName,
  flash,
}: {
  restaurantName: string;
  flash: (msg: string) => void;
}) {
  const [rooms, setRooms] = useState<AdminRoom[]>([]);
  const [bookings, setBookings] = useState<AdminRoomBooking[]>([]);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [marathiName, setMarathiName] = useState("");
  const [roomType, setRoomType] = useState<string>("AC");
  const [customRoomType, setCustomRoomType] = useState("");
  const [maxGuests, setMaxGuests] = useState("2");
  const [price, setPrice] = useState("1500");
  const [amenities, setAmenities] = useState("AC,WiFi,Hot Water,TV,Parking");
  const [availableHours, setAvailableHours] = useState("24 hrs (Check-in / Check-out flexible)");
  const [maxStayNights, setMaxStayNights] = useState("14");

  const loadRooms = useCallback(async () => {
    const res = await fetch("/api/admin/rooms", { cache: "no-store" });
    if (!res.ok) return;
    const d = (await res.json()) as { rooms: AdminRoom[]; bookings: AdminRoomBooking[] };
    setRooms(d.rooms);
    setBookings(d.bookings);
  }, []);

  useEffect(() => {
    void loadRooms();
  }, [loadRooms]);

  async function addRoom(e: React.FormEvent) {
    e.preventDefault();
    const resolvedRoomType = roomType === CUSTOM_OPTION ? customRoomType.trim() : roomType;
    if (resolvedRoomType.length < 2) {
      flash("Enter a custom room type (at least 2 characters).");
      return;
    }
    const res = await fetch("/api/admin/rooms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: code.trim().toUpperCase(),
        name: name.trim(),
        marathiName: marathiName.trim(),
        roomType: resolvedRoomType,
        maxGuests: Number(maxGuests),
        pricePerNightInr: Number(price),
        amenities: amenities.trim(),
        availableHours: availableHours.trim(),
        maxStayNights: Number(maxStayNights),
      }),
    });
    const d = (await res.json()) as { error?: string };
    if (res.ok) {
      setCode("");
      setName("");
      setMarathiName("");
      setCustomRoomType("");
      flash("Room added!");
      await loadRooms();
      setRoomType(resolvedRoomType);
    } else {
      flash(d.error ?? "Could not add room.");
    }
  }

  async function updateRoom(id: number, payload: Partial<AdminRoom>, msg: string) {
    const res = await fetch(`/api/admin/rooms/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      flash(msg);
      await loadRooms();
    } else {
      flash("Could not update room.");
    }
  }

  async function deleteRoom(id: number) {
    const res = await fetch(`/api/admin/rooms/${id}`, { method: "DELETE" });
    if (res.ok) {
      flash("Room deleted.");
      await loadRooms();
    }
  }

  async function updateBookingStatus(id: string, status: string) {
    const res = await fetch(`/api/admin/rooms/bookings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      flash(`Room booking marked ${status}.`);
      await loadRooms();
    }
  }

  return (
    <div className="space-y-6">
      {/* Add Room Form */}
      <form
        onSubmit={(e) => void addRoom(e)}
        className="grid gap-3 rounded-3xl border border-border-warm bg-card p-5 sm:grid-cols-4"
      >
        <h2 className="font-display text-lg font-bold text-ink sm:col-span-4">
          Add New Lodging Room
        </h2>
        <input
          required
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Code (e.g. R-203)"
          className="min-h-10 rounded-xl border border-border-warm px-3 text-sm"
        />
        <input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Room Name (English)"
          className="min-h-10 rounded-xl border border-border-warm px-3 text-sm"
        />
        <input
          value={marathiName}
          onChange={(e) => setMarathiName(e.target.value)}
          placeholder="मराठी नाव (optional)"
          className="min-h-10 rounded-xl border border-border-warm px-3 text-sm"
        />
        <select
          aria-label="Room type"
          value={roomType}
          onChange={(e) => setRoomType(e.target.value)}
          className="min-h-10 rounded-xl border border-border-warm px-3 text-sm"
        >
          {DEFAULT_ROOM_TYPES.map((t) => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
          {Array.from(
            new Set(
              rooms
                .map((r) => r.roomType)
                .filter((t) => t && !DEFAULT_ROOM_TYPES.some((d) => d.value === t))
            )
          ).map((custom) => (
            <option key={custom} value={custom}>{custom}</option>
          ))}
          <option value={CUSTOM_OPTION}>+ Add Custom Room Type…</option>
        </select>
        {roomType === CUSTOM_OPTION && (
          <input
            required
            minLength={2}
            maxLength={40}
            aria-label="Custom room type name"
            value={customRoomType}
            onChange={(e) => setCustomRoomType(e.target.value)}
            placeholder="Custom type (e.g. VIP Suite, Dormitory, Tent Stay)"
            className="min-h-10 rounded-xl border border-crimson/50 bg-ivory px-3 text-sm sm:col-span-4"
          />
        )}
        <input
          type="number"
          min={1}
          max={20}
          required
          value={maxGuests}
          onChange={(e) => setMaxGuests(e.target.value)}
          placeholder="Max Guests"
          className="min-h-10 rounded-xl border border-border-warm px-3 text-sm"
        />
        <input
          type="number"
          min={200}
          max={50000}
          required
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          placeholder="₹ per night"
          className="min-h-10 rounded-xl border border-border-warm px-3 text-sm"
        />
        <input
          value={amenities}
          onChange={(e) => setAmenities(e.target.value)}
          placeholder="AC,WiFi,TV,Hot Water,Parking"
          className="min-h-10 rounded-xl border border-border-warm px-3 text-sm sm:col-span-2"
        />
        <input
          value={availableHours}
          onChange={(e) => setAvailableHours(e.target.value)}
          placeholder="Available hours (e.g. 24 hrs / 12 PM–11 AM)"
          className="min-h-10 rounded-xl border border-border-warm px-3 text-sm sm:col-span-3"
        />
        <input
          type="number"
          min={1}
          max={30}
          value={maxStayNights}
          onChange={(e) => setMaxStayNights(e.target.value)}
          placeholder="Max nights"
          className="min-h-10 rounded-xl border border-border-warm px-3 text-sm"
        />
        <div className="sm:col-span-4">
          <button
            type="submit"
            className="min-h-10 rounded-full bg-espresso px-6 text-xs font-bold text-brass-light"
          >
            + Add Room
          </button>
        </div>
      </form>

      {/* Room Inventory */}
      <div className="space-y-2.5">
        <h2 className="font-display text-lg font-bold text-ink">
          Rooms &amp; Nightly Tariffs ({rooms.length})
        </h2>
        {rooms.map((room) => (
          <div
            key={room.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border-warm bg-card p-4"
          >
            <div>
              <div className="font-bold text-ink">
                {room.code} — {room.name}{" "}
                <span className="text-xs font-normal text-ink-muted">
                  ({room.roomType} · up to {room.maxGuests} guests)
                </span>
              </div>
              {room.marathiName && (
                <div className="font-marathi text-xs text-crimson">{room.marathiName}</div>
              )}
              <div className="mt-0.5 text-xs font-semibold text-ink-muted tabular-nums">
                {formatINR(room.pricePerNightInr)} / night · {room.availableHours} · Max {room.maxStayNights} nights
              </div>
              <div className="text-[11px] text-ink-muted">{room.amenities}</div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const raw = window.prompt(
                    `Availability hours for ${room.name} (e.g. "24 hrs", "12 PM – 11 AM", "Day stay 10 AM – 6 PM"):`,
                    room.availableHours
                  );
                  if (raw !== null && raw.trim().length >= 2) {
                    void updateRoom(room.id, { availableHours: raw.trim() }, "Availability hours updated!");
                  }
                }}
                className="rounded-full border border-border-warm px-3 py-1 text-xs font-bold text-ink hover:border-brass"
              >
                Edit Hours
              </button>
              <button
                type="button"
                onClick={() => {
                  const raw = window.prompt(
                    `Max online stay nights (1–30) for ${room.name}:`,
                    String(room.maxStayNights)
                  );
                  const val = Number(raw);
                  if (raw !== null && Number.isInteger(val) && val >= 1 && val <= 30) {
                    void updateRoom(room.id, { maxStayNights: val }, "Max stay updated!");
                  }
                }}
                className="rounded-full border border-border-warm px-3 py-1 text-xs font-bold text-ink hover:border-brass"
              >
                Max Nights
              </button>
              <button
                type="button"
                onClick={() => {
                  const raw = window.prompt(
                    `New nightly tariff (INR) for ${room.name}:`,
                    String(room.pricePerNightInr)
                  );
                  const val = Number(raw);
                  if (raw !== null && Number.isFinite(val) && val >= 200) {
                    void updateRoom(room.id, { pricePerNightInr: Math.round(val) }, "Tariff updated!");
                  }
                }}
                className="rounded-full border border-border-warm px-3 py-1 text-xs font-bold text-ink hover:border-brass"
              >
                Edit ₹
              </button>
              <button
                type="button"
                onClick={() =>
                  void updateRoom(
                    room.id,
                    { isAvailable: !room.isAvailable },
                    room.isAvailable ? "Room paused." : "Room reopened!"
                  )
                }
                className={`rounded-full px-3 py-1 text-xs font-bold ${
                  room.isAvailable ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"
                }`}
              >
                {room.isAvailable ? "Open" : "Paused"}
              </button>
              <HoldToConfirmButton
                onConfirm={() => void deleteRoom(room.id)}
                label="Hold to Delete"
                holdingLabel="Keep holding..."
                className="rounded-full border border-red-200 px-3 py-1 text-xs font-bold text-red-700 hover:bg-red-50"
              />
            </div>
          </div>
        ))}
      </div>

      {/* Room Bookings */}
      <div className="space-y-3">
        <h2 className="font-display text-lg font-bold text-ink">
          Recent Room Bookings ({bookings.length})
        </h2>
        {bookings.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border-warm bg-card p-8 text-center text-sm text-ink-muted">
            No lodging bookings yet. Guest stay requests appear here immediately.
          </div>
        ) : (
          bookings.map((b) => (
            <div
              key={b.id}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-border-warm bg-card p-4 lg:flex-row lg:items-center"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-crimson">{b.refCode}</span>
                  <span className="rounded-full bg-sand px-2.5 py-0.5 text-[11px] font-bold text-ink">
                    {b.status}
                  </span>
                </div>
                <div className="mt-1 font-bold text-ink">
                  {b.guestName} · {b.roomCode} ({b.roomName})
                </div>
                <div className="text-xs text-ink-muted tabular-nums">
                  {b.checkInDate} → {b.checkOutDate} ({b.nights}{" "}
                  {b.nights === 1 ? "night" : "nights"}) · {b.guestsCount} guests · Est.{" "}
                  <strong>{formatINR(b.estimatedTotalInr)}</strong>
                </div>
                <div className="mt-0.5 text-xs">
                  <a href={`tel:+91${b.guestPhone}`} className="font-semibold text-crimson underline">
                    +91 {b.guestPhone}
                  </a>
                  {b.notes && <span className="ml-2 text-ink-muted">“{b.notes}”</span>}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={buildWhatsAppUrl(
                    `91${b.guestPhone}`,
                    `Namaskar ${b.guestName}! Regarding your ${restaurantName} room booking ${b.refCode} (${b.checkInDate} to ${b.checkOutDate}) — `
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-9 items-center gap-1 rounded-full bg-whatsapp px-3 text-xs font-bold text-white"
                >
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  WhatsApp
                </a>
                <select
                  aria-label={`Status for ${b.refCode}`}
                  value={b.status}
                  onChange={(e) => void updateBookingStatus(b.id, e.target.value)}
                  className="min-h-9 rounded-full border border-border-warm bg-white px-3 text-xs font-bold"
                >
                  {BOOKING_STATUS_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
