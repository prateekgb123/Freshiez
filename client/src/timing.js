// Shop timing helpers (Indian time).

export const istHour = () =>
  Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }).format(new Date()));

export const hourLabel = (h) => `${((h + 11) % 12) + 1} ${h < 12 ? "AM" : "PM"}`;

/**
 * When an "as soon as possible" order placed now will arrive:
 *  "holiday"    – shop closed today (next working day)
 *  "beforeOpen" – before opening (after opening time today)
 *  "evening"    – after the same-day cut-off (tomorrow morning)
 *  "open"       – within 2–3 hours
 */
export function asapStatus(config) {
  const hours = config?.orderHours;
  if (config?.holiday?.closedToday) return "holiday";
  if (!hours) return "open";
  const h = istHour();
  if (h < hours.open) return "beforeOpen";
  if (h >= (hours.sameDayCutoff ?? hours.close)) return "evening";
  return "open";
}

/** One-hour delivery slots for today (at least 3 hours from now) and tomorrow. */
export function deliverySlots(config) {
  const hours = config?.orderHours || { open: 10, close: 20 };
  const all = [];
  for (let h = hours.open; h < hours.close; h++) all.push(h);
  const now = istHour();
  const today = config?.holiday?.closedToday ? [] : all.filter((h) => h >= now + 3);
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
