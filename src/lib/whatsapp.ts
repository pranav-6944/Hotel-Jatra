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
    `Arrival: ${when} (90-min slot)`,
    prefs.length ? `Preferences: ${prefs.join(", ")}` : "",
    input.notes ? `Notes: ${input.notes}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

export function formatOrderBagMessage(input: {
  restaurantName: string;
  orderType: "Home Delivery" | "Takeaway / Parcel" | "Dine-In Pre-Order";
  items: { name: string; qty: number; priceInr: number }[];
  deliveryAddress?: string;
  guestPhone?: string;
  isSamplePricing: boolean;
}): string {
  const lines = input.items.map(
    (i) => `• ${i.name} × ${i.qty} (${formatINR(i.priceInr * i.qty)})`
  );
  const total = input.items.reduce((sum, i) => sum + i.priceInr * i.qty, 0);
  return [
    `Namaskar ${input.restaurantName}!`,
    `Order Type: ${input.orderType}`,
    input.guestPhone ? `Contact: ${input.guestPhone}` : "",
    input.deliveryAddress ? `Delivery Location: ${input.deliveryAddress}` : "",
    "",
    ...lines,
    "",
    `Estimated Total: ${formatINR(total)}${input.isSamplePricing ? " (please confirm final rates)" : ""}`,
  ]
    .filter(Boolean)
    .join("\n");
}
