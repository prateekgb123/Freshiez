import express from "express";
import {
  COMING_SOON,
  DELIVERY,
  HOLIDAY,
  MAX_KG,
  MIN_KG,
  GOOGLE_MAPS_KEY,
  ORDER_HOURS,
  SHOP,
  STEP_KG,
  WHATSAPP_NUMBER,
  rateFor,
} from "./config.js";
import { getProducts } from "./sheet.js";

const app = express();
app.use(express.json({ limit: "20kb" }));

const money = (n) =>
  `₹${Number(n).toLocaleString("en-IN", Number.isInteger(Number(n)) ? {} : { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const kg = (n) => `${n} kg`;
const hourLabel = (h) => `${((h + 11) % 12) + 1} ${h < 12 ? "AM" : "PM"}`;

const isValidQty = (q) =>
  typeof q === "number" && q >= MIN_KG && q <= MAX_KG && Number.isInteger((q - MIN_KG) / STEP_KG);

// Straight-line distance between two map points in km.
function distanceKm(a, b) {
  const rad = (d) => (d * Math.PI) / 180;
  const x =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(x));
}

// Time the order was placed, e.g. "7:42 PM" (helps the shop plan delivery).
const placedAt = () =>
  new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" })
    .format(new Date())
    .toUpperCase();

// What to tell the shop about an "as soon as possible" order.
function asapNote() {
  if (HOLIDAY.closedToday) return "Shop closed today – deliver on next working day.";
  return `Please deliver within ${DELIVERY.promiseHours} hours.`;
}

// Delivery charge for an order subtotal (free at or above DELIVERY.freeAbove).
const deliveryCharge = (subtotal) =>
  subtotal == null || typeof DELIVERY.charge !== "number"
    ? null
    : DELIVERY.freeAbove != null && subtotal >= DELIVERY.freeAbove
      ? 0
      : DELIVERY.charge;

app.get("/api/health", (_req, res) => res.json({ ok: true }));

app.get("/api/config", async (_req, res) => {
  const products = await getProducts();
  res.set("Cache-Control", "no-store");
  res.json({
    products,
    comingSoon: COMING_SOON,
    orderHours: ORDER_HOURS,
    holiday: HOLIDAY,
    delivery: DELIVERY,
    shop: SHOP,
    quantity: { min: MIN_KG, step: STEP_KG, max: MAX_KG },
    whatsappNumber: WHATSAPP_NUMBER,
    googleMapsKey: GOOGLE_MAPS_KEY,
  });
});

function makeOrderId() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `FZ${pad(d.getDate())}${pad(d.getMonth() + 1)}-${rand}`;
}

app.post("/api/orders", async (req, res) => {
  const PRODUCTS = await getProducts();
  const { items, customer } = req.body || {};
  const errors = {};

  // --- customer ---
  const name = String(customer?.name || "").trim();
  const cleanPhone = (v) => String(v || "").replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
  const phone = cleanPhone(customer?.phone);
  const altPhone = cleanPhone(customer?.altPhone);
  const house = String(customer?.house || "").trim();
  const area = String(customer?.area || customer?.address || "").trim(); // locality
  const street = String(customer?.street || "").trim();
  const landmark = String(customer?.landmark || "").trim();
  const pincode = String(customer?.pincode || "").trim();
  const addressType = customer?.addressType === "shop" ? "Shop" : "Home";

  // Optional map pin: { lat, lng } → Google Maps link in the WhatsApp message.
  const lat = Number(customer?.location?.lat);
  const lng = Number(customer?.location?.lng);
  const mapLink =
    Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180
      ? `https://maps.google.com/?q=${lat.toFixed(6)},${lng.toFixed(6)}`
      : null;

  // Delivery time: as soon as possible, or a chosen 1-hour slot today/tomorrow.
  const when = customer?.when || {};
  let whenText = `As soon as possible – ${asapNote()}`;
  if (when.type === "slot") {
    const h = Number(when.hour);
    const day = when.day === "tomorrow" ? "Tomorrow" : "Today";
    if (!Number.isInteger(h) || h < ORDER_HOURS.open || h >= ORDER_HOURS.close) errors.when = "when";
    else whenText = `${day}, ${hourLabel(h)} – ${hourLabel(h + 1)}`;
  }

  if (name.length < 2) errors.name = "name";
  if (!/^[6-9]\d{9}$/.test(phone)) errors.phone = "phone";
  if (altPhone && !/^[6-9]\d{9}$/.test(altPhone)) errors.altPhone = "altPhone";
  if (house.length < 1) errors.house = "house";
  if (area.length < 3) errors.area = "area";
  if (!DELIVERY.pincodes.includes(pincode)) errors.pincode = "pincode";
  // Map pin must be inside the delivery area (Ranebennur city).
  if (mapLink && DELIVERY.center && distanceKm(DELIVERY.center, { lat, lng }) > (DELIVERY.radiusKm ?? 8)) {
    errors.location = "outside";
  }

  // --- items (prices always taken from the server, never the browser) ---
  const lines = [];
  if (!Array.isArray(items) || items.length === 0) {
    errors.items = "empty";
  } else {
    for (const it of items) {
      const product = PRODUCTS.find((p) => p.id === it?.id);
      const qty = Number(it?.qty);
      if (!product || !isValidQty(qty)) {
        errors.items = "invalid";
        break;
      }
      if (product.inStock === false) {
        errors.items = "outOfStock";
        break;
      }
      const rate = product.pricePerKg == null ? null : rateFor(product, qty);
      // Amount rounded UP to the next rupee (half-kg prices can end in 50 paise).
      lines.push({ product, qty, rate, amount: rate == null ? null : Math.ceil(rate * qty - 1e-9) });
    }
  }

  const allPriced = lines.length > 0 && lines.every((l) => l.amount != null);
  const subtotal = allPriced ? lines.reduce((s, l) => s + l.amount, 0) : null;

  if (Object.keys(errors).length) {
    return res.status(400).json({ ok: false, errors });
  }

  const charge = deliveryCharge(subtotal);
  const total = subtotal == null ? null : subtotal + (charge || 0);
  const orderId = makeOrderId();

  const itemText = lines
    .map((l, i) => {
      const price = l.amount == null ? "price to confirm" : `${money(l.rate)}/kg = ${money(l.amount)}`;
      return `${i + 1}. ${l.product.name} (${l.product.local}) – ${kg(l.qty)} – ${price}`;
    })
    .join("\n");

  const message = [
    `*New Freshiez Order* 🛒`,
    `Order ID: ${orderId}`,
    ``,
    `*Items*`,
    itemText,
    ``,
    subtotal != null ? `Subtotal: ${money(subtotal)}` : null,
    charge != null ? `Delivery: ${charge === 0 ? "Free" : money(charge)}` : null,
    `*Total:* ${total == null ? "To be confirmed" : money(total)}`,
    `*Payment:* Cash / UPI on delivery`,
    ``,
    `*Customer*`,
    `Name: ${name}`,
    `Phone: ${phone}`,
    altPhone ? `Alternate phone: ${altPhone}` : null,
    `Deliver to (${addressType}):`,
    house,
    area,
    street || null,
    landmark ? `Landmark: ${landmark}` : null,
    `${DELIVERY.city}, ${DELIVERY.state} – ${pincode}`,
    mapLink ? `📍 Location on map: ${mapLink}` : `📍 Location on map: not shared`,
    ``,
    `*Delivery time:* ${whenText}`,
    `Placed at: ${placedAt()}`,
  ]
    .filter((l) => l !== null)
    .join("\n");

  const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

  res.json({ ok: true, orderId, total, message, whatsappUrl });
});

export default app;
