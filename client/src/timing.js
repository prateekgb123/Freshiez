// Shop timing helpers (Indian time).

export const istHour = () =>
  Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }).format(new Date()));

export const hourLabel = (h) => `${((h + 11) % 12) + 1} ${h < 12 ? "AM" : "PM"}`;

/**
 * What to promise for an "as soon as possible" order:
 *  "holiday" – shop closed today (only when the holiday switch is on)
 *  "open"    – within 2–3 hours (late orders are handled by the delivery person)
 */
export function asapStatus(config) {
  return config?.holiday?.closedToday ? "holiday" : "open";
}

/** Delivery charge for an order subtotal: 0 at or above "freeAbove", else "charge". */
export function deliveryCharge(delivery, subtotal) {
  if (!delivery || typeof delivery.charge !== "number") return null;
  if (delivery.freeAbove != null && subtotal >= delivery.freeAbove) return 0;
  return delivery.charge;
}

/** "500 g" for half a kilo, otherwise "1.5 kg". */
export const qtyLabel = (kg, t) => (kg < 1 ? `${Math.round(kg * 1000)} ${t.g}` : `${kg} ${t.kg}`);

/** One-hour delivery slots for today (at least 2 hours from now) and tomorrow. */
export function deliverySlots(config) {
  const hours = config?.orderHours || { open: 10, close: 20 };
  const all = [];
  for (let h = hours.open; h < hours.close; h++) all.push(h);
  const now = istHour();
  const today = config?.holiday?.closedToday ? [] : all.filter((h) => h >= now + 2);
  return { today, tomorrow: all };
}

// An order waiting for the customer to press Send in WhatsApp.
const PENDING_KEY = "fz-pending";
export function readPending() {
  try {
    const p = JSON.parse(localStorage.getItem(PENDING_KEY));
    if (p && Date.now() - p.at < 3 * 60 * 60 * 1000) return p; // keep for 3 hours
  } catch {
    /* ignore */
  }
  localStorage.removeItem(PENDING_KEY);
  return null;
}
export const savePending = (p) => localStorage.setItem(PENDING_KEY, JSON.stringify({ ...p, at: Date.now() }));
export const clearPending = () => localStorage.removeItem(PENDING_KEY);
