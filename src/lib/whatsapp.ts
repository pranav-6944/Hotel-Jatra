export function buildWhatsAppUrl(whatsappNumber: string, message: string): string {
  const digits = whatsappNumber.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

export function formatReservationMessage(input: {
  restaurantName: string;
  refCode: string;
  tableCode: string;
  zone: string;
  guestName: string;
  guestPhone: string;
  partySize: number;
  startAtIso: string;
  durationMin?: number;
  kidsMildOption: boolean;
  celebrationSetup: boolean;
  notes?: string;
}): string {
  const when = new Date(input.startAtIso).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
  const prefs = [
    input.kidsMildOption ? "Kids / Less Spicy" : "",
    input.celebrationSetup ? "Birthday / Celebration Setup" : "",
  ].filter(Boolean);

  return [
    `Namaskar ${input.restaurantName}! Table Booking Request:`,
    `Ref: ${input.refCode}`,
    `Table: ${input.tableCode} (${input.zone})`,
    `Name: ${input.guestName}`,
    `Mobile: +91 ${input.guestPhone}`,
    `Guests: ${input.partySize}`,
    `Arrival: ${when} (${input.durationMin ?? 90}-min slot)`,
    prefs.length ? `Preferences: ${prefs.join(", ")}` : "",
    input.notes ? `Notes: ${input.notes}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

export function formatOrderBagMessage(input: {
  restaurantName: string;
  orderRef?: string;
  orderType: "Home Delivery" | "Takeaway / Parcel";
  guestName?: string;
  guestPhone?: string;
  deliveryLocality?: string;
  deliveryPin?: string;
  deliveryAddress?: string;
  paymentMethod?: "Cash on Delivery" | "UPI on Delivery";
  notes?: string;
  items: { name: string; qty: number; priceInr: number }[];
  isSamplePricing: boolean;
}): string {
  const lines = input.items.map(
    (i) => `• ${i.name} × ${i.qty} = ${formatINR(i.priceInr * i.qty)}`
  );
  const total = input.items.reduce((sum, i) => sum + i.priceInr * i.qty, 0);
  return [
    `Namaskar ${input.restaurantName}! New ${input.orderType} Order:`,
    input.orderRef ? `Order Ref: ${input.orderRef}` : "",
    input.guestName ? `Customer: ${input.guestName}` : "",
    input.guestPhone ? `Mobile: +91 ${input.guestPhone}` : "",
    input.deliveryLocality ? `Area: ${input.deliveryLocality}${input.deliveryPin ? ` (PIN ${input.deliveryPin})` : ""}` : "",
    input.deliveryAddress ? `Delivery Address: ${input.deliveryAddress}` : "",
    input.paymentMethod ? `Payment: ${input.paymentMethod}` : "",
    "",
    "Items:",
    ...lines,
    "",
    `Estimated Subtotal: ${formatINR(total)}${input.isSamplePricing ? " (please confirm final bill & delivery charge)" : " (plus applicable delivery charge)"}`,
    input.notes ? `Notes: ${input.notes}` : "",
  ]
    .filter((line, idx, arr) => line !== "" || (idx > 0 && arr[idx - 1] !== ""))
    .join("\n");
}

export function formatRoomBookingMessage(input: {
  restaurantName: string;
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
  notes?: string;
}): string {
  return [
    `Namaskar ${input.restaurantName}! Room / Lodging Booking Request:`,
    `Ref: ${input.refCode}`,
    `Room: ${input.roomCode} — ${input.roomName}`,
    `Name: ${input.guestName}`,
    `Mobile: +91 ${input.guestPhone}`,
    `Guests: ${input.guestsCount}`,
    `Check-in: ${input.checkInDate}`,
    `Check-out: ${input.checkOutDate} (${input.nights} ${input.nights === 1 ? "night" : "nights"})`,
    `Estimated Total: ${formatINR(input.estimatedTotalInr)} (confirm final tariff at desk)`,
    input.notes ? `Notes: ${input.notes}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}
