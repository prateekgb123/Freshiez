import express from "express";
import {
  COMING_SOON,
  DELIVERY,
  MAX_KG,
  MIN_KG,
  ORDER_HOURS,
  PRODUCTS,
  STEP_KG,
  WHATSAPP_NUMBER,
} from "./config.js";

const app = express();

function isOpenNow() {
  const h = Number(
    new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }).format(new Date())
  );
  return h >= ORDER_HOURS.open && h < ORDER_HOURS.close;
}
app.use(express.json({ limit: "20kb" }));

const money = (n) => `₹${Number(n).toLocaleString("en-IN")}`;
const kg = (n) => `${n} kg`;

const isValidQty = (q) =>
  typeof q === "number" &&
  q >= MIN_KG &&
  q <= MAX_KG &&
  Number.isInteger((q - MIN_KG) / STEP_KG);

app.get("/api/health", (_req, res) => res.json({ ok: true }));

app.get("/api/config", (_req, res) => {
  res.json({
    products: PRODUCTS,
    comingSoon: COMING_SOON,
    orderHours: ORDER_HOURS,
    delivery: DELIVERY,
    quantity: { min: MIN_KG, step: STEP_KG, max: MAX_KG },
    whatsappReady: WHATSAPP_NUMBER.length >= 10,
    whatsappNumber: WHATSAPP_NUMBER,
  });
});

function makeOrderId() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `FZ${pad(d.getDate())}${pad(d.getMonth() + 1)}-${rand}`;
}

app.post("/api/orders", (req, res) => {
  const { items, customer } = req.body || {};
  const errors = {};

  // --- customer ---
  const name = String(customer?.name || "").trim();
  const phone = String(customer?.phone || "").replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
  // Address parts (like Flipkart/Amazon): house/flat/shop + area/street.
  const house = String(customer?.house || "").trim();
  const area = String(customer?.area || customer?.address || "").trim();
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

  if (name.length < 2) errors.name = "name";
  if (!/^[6-9]\d{9}$/.test(phone)) errors.phone = "phone";
  if (house.length < 1) errors.house = "house";
  if (area.length < 3) errors.area = "area";
  if (!DELIVERY.pincodes.includes(pincode)) errors.pincode = "pincode";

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
      lines.push({
        product,
        qty,
        amount: product.pricePerKg == null ? null : product.pricePerKg * qty,
      });
    }
  }

  if (Object.keys(errors).length) {
    return res.status(400).json({ ok: false, errors });
  }

  const allPriced = lines.every((l) => l.amount != null);
  const total = allPriced ? lines.reduce((s, l) => s + l.amount, 0) : null;
  const orderId = makeOrderId();

  const itemText = lines
    .map((l, i) => {
      const price = l.amount == null ? "price to confirm" : money(l.amount);
      return `${i + 1}. ${l.product.name} (${l.product.nameKn}) – ${kg(l.qty)} – ${price}`;
    })
    .join("\n");

  const message = [
    `*New Freshiez Order* 🍎`,
    `Order ID: ${orderId}`,
    ``,
    `*Items*`,
    itemText,
    ``,
    `*Total:* ${total == null ? "To be confirmed" : money(total)}`,
    `*Payment:* Cash / UPI on delivery`,
    ``,
    `*Customer*`,
    `Name: ${name}`,
    `Phone: ${phone}`,
    `Deliver to (${addressType}):`,
    `${house}`,
    `${area}`,
    landmark ? `Landmark: ${landmark}` : null,
    `${DELIVERY.city} – ${pincode}`,
    mapLink ? `📍 Location on map: ${mapLink}` : `📍 Location on map: not shared`,
    ``,
    isOpenNow()
      ? `Please deliver within ${DELIVERY.promiseHours} hours. Thank you!`
      : `(Placed outside order hours ${ORDER_HOURS.label} – deliver after opening.)`,
  ]
    .filter((l) => l !== null)
    .join("\n");

  // If the number isn't set yet, wa.me/?text= lets the sender pick a chat.
  const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

  res.json({ ok: true, orderId, total, message, whatsappUrl });
});

export default app;
