export const ALLOWED_DELIVERY_PIN = "414306";
export const MIN_DELIVERY_ORDER_INR = 250;
export const MAX_DELIVERY_ITEMS = 25;
export const OUTSIDE_NIGHOJ_OPTION = "OUTSIDE_NIGHOJ";

export const NIGHOJ_LOCALITIES = [
  "Nighoj Gavthan / Main Market",
  "Molika Devi College Area (Parner Rd)",
  "Malganga Devi Temple Area",
  "Ranjankhalge / Potholes Road",
  "Parner Road (SH 51 — Nighoj)",
  "Other Locality Inside Nighoj",
] as const;

export interface DeliveryCheckInput {
  orderType: "Home Delivery" | "Takeaway / Parcel";
  locality: string;
  pinCode: string;
  address: string;
  subtotalInr: number;
  itemsCount: number;
  confirmedInsideNighoj: boolean;
}

export function validateHomeDeliveryOrder(
  input: DeliveryCheckInput
): { ok: true } | { ok: false; error: string } {
  if (input.itemsCount <= 0) {
    return { ok: false, error: "Please add at least one dish first." };
  }
  if (input.orderType === "Takeaway / Parcel") {
    return { ok: true };
  }
  if (
    input.locality === OUTSIDE_NIGHOJ_OPTION ||
    !(NIGHOJ_LOCALITIES as readonly string[]).includes(input.locality)
  ) {
    return {
      ok: false,
      error:
        "Home Delivery is available ONLY inside Nighoj village. Orders from outside villages are rejected — please switch to Takeaway / Self-Pickup Parcel.",
    };
  }
  const cleanPin = input.pinCode.replace(/\D/g, "");
  if (cleanPin !== ALLOWED_DELIVERY_PIN) {
    return {
      ok: false,
      error: `Home Delivery is restricted strictly to Nighoj (PIN ${ALLOWED_DELIVERY_PIN}). Please switch to Takeaway / Self-Pickup Parcel.`,
    };
  }
  if (input.subtotalInr < MIN_DELIVERY_ORDER_INR) {
    const shortBy = MIN_DELIVERY_ORDER_INR - input.subtotalInr;
    return {
      ok: false,
      error: `Minimum order for Home Delivery is ₹${MIN_DELIVERY_ORDER_INR}. Add ₹${shortBy} more or switch to Takeaway.`,
    };
  }
  if (input.itemsCount > MAX_DELIVERY_ITEMS) {
    return {
      ok: false,
      error: `Online Home Delivery limit is ${MAX_DELIVERY_ITEMS} items per order. Please call us for bulk or catering orders.`,
    };
  }
  if (input.address.trim().length < 5) {
    return {
      ok: false,
      error: "Enter your house/shop name or nearby landmark inside Nighoj.",
    };
  }
  if (!input.confirmedInsideNighoj) {
    return {
      ok: false,
      error: `Please confirm your delivery address is inside Nighoj (PIN ${ALLOWED_DELIVERY_PIN}).`,
    };
  }
  return { ok: true };
}
