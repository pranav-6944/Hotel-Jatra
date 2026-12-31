import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  ALLOWED_DELIVERY_PIN,
  MAX_DELIVERY_ITEMS,
  MIN_DELIVERY_ORDER_INR,
  NIGHOJ_LOCALITIES,
  OUTSIDE_NIGHOJ_OPTION,
  validateHomeDeliveryOrder,
} from "../src/lib/delivery-rules";

describe("Hotel Jatra Nighoj delivery restrictions", () => {
  const baseValid = {
    orderType: "Home Delivery" as const,
    locality: NIGHOJ_LOCALITIES[0],
    pinCode: ALLOWED_DELIVERY_PIN,
    address: "Near main chowk, shop no. 4",
    subtotalInr: 400,
    itemsCount: 2,
    confirmedInsideNighoj: true,
  };

  it("allows valid Nighoj Home Delivery orders within limits", () => {
    assert.equal(validateHomeDeliveryOrder(baseValid).ok, true);
  });

  it("rejects orders from outside Nighoj or wrong PIN codes", () => {
    assert.equal(
      validateHomeDeliveryOrder({ ...baseValid, locality: OUTSIDE_NIGHOJ_OPTION }).ok,
      false
    );
    assert.equal(validateHomeDeliveryOrder({ ...baseValid, pinCode: "411001" }).ok, false);
    assert.equal(validateHomeDeliveryOrder({ ...baseValid, pinCode: "414302" }).ok, false);
  });

  it("enforces minimum order value and max item limits", () => {
    assert.equal(
      validateHomeDeliveryOrder({ ...baseValid, subtotalInr: MIN_DELIVERY_ORDER_INR - 1 }).ok,
      false
    );
    assert.equal(
      validateHomeDeliveryOrder({ ...baseValid, itemsCount: MAX_DELIVERY_ITEMS + 1 }).ok,
      false
    );
  });

  it("always allows Takeaway / Self-Pickup orders from any village", () => {
    assert.equal(
      validateHomeDeliveryOrder({
        orderType: "Takeaway / Parcel",
        locality: OUTSIDE_NIGHOJ_OPTION,
        pinCode: "411001",
        address: "",
        subtotalInr: 120,
        itemsCount: 1,
        confirmedInsideNighoj: false,
      }).ok,
      true
    );
  });
});
