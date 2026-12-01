// ============================================================
//  FRESHIEZ — BUSINESS SETTINGS
//  Edit this file to change products, prices, stock, delivery
//  charges, timings and contact details. No database is needed.
//  After editing: git add -A, git commit, git push (site updates).
// ============================================================

// Google Maps browser key (for the map + address auto-fill at checkout).
// Set GOOGLE_MAPS_KEY as an environment variable on Vercel. Without it the
// site uses the free OpenStreetMap map instead.
export const GOOGLE_MAPS_KEY = process.env.GOOGLE_MAPS_KEY || "";

// WhatsApp number that receives orders: country code + number, digits only.
// Set it here, or as the WHATSAPP_NUMBER environment variable on Vercel.
export const WHATSAPP_NUMBER = (process.env.WHATSAPP_NUMBER || "918861437069").replace(/\D/g, "");

// Shop details shown in the footer and on the order-success screen.
export const SHOP = {
  name: "Freshiez",
  addressLines: ["Hunasikatti Road", "Opp. Khannur College", "J C Vani Aramane", "Ranebennur – 581115"],
  addressLinesKn: ["ಹುಣಸಿಕಟ್ಟಿ ರಸ್ತೆ", "ಖನ್ನೂರ ಕಾಲೇಜು ಎದುರು", "ಜೆ ಸಿ ವಾಣಿ ಅರಮನೆ", "ರಾಣೇಬೆನ್ನೂರು – 581115"],
  // Exact shop location (from the shop's Google Maps link https://maps.app.goo.gl/6LY7ZzD9G8BNtNK16).
  lat: 14.6017775,
  lng: 75.6721078,
  // "Get directions" opens Google Maps navigation to the shop.
  mapsUrl: "https://www.google.com/maps/dir/?api=1&destination=14.6017775,75.6721078",
  // Contact numbers (country code + number). First one is the main WhatsApp number.
  phones: ["918861437069", "919483629047"],
  // FSSAI licence / registration number (14 digits). Shown in the footer when set.
  fssai: null,
};

// Delivery area: Ranebennur main city only.
export const DELIVERY = {
  city: "Ranebennur",
  cityKn: "ರಾಣೇಬೆನ್ನೂರು",
  state: "Karnataka",
  stateKn: "ಕರ್ನಾಟಕ",
  // Delivery area for map pins: orders whose pin is farther than radiusKm
  // from this point (Ranebennur city centre) are blocked.
  center: { lat: 14.618, lng: 75.634 },
  radiusKm: 8,
  district: "Haveri",
  // Pincodes we deliver to. Add more if needed.
  pincodes: ["581115"],
  promiseHours: "2–3",
  // Delivery is free when the order total (before delivery) is at least
  // freeAbove rupees; smaller orders pay "charge" rupees for delivery.
  freeAbove: 500,
  charge: 30,
};

// Order hours (Indian time, 24-hour clock): 10 = 10 AM, 20 = 8 PM.
export const ORDER_HOURS = {
  open: 10,
  close: 20,
  label: "10 AM – 8 PM",
};

// Holiday switch: set closedToday to true on days the shop is closed.
// Orders are still accepted and marked "deliver on next working day".
export const HOLIDAY = {
  closedToday: false,
  note: "We are closed today. Orders placed now will be delivered on the next working day.",
  noteKn: "ಇಂದು ನಮಗೆ ರಜೆ. ಈಗ ಮಾಡಿದ ಆರ್ಡರ್ ಮುಂದಿನ ಕೆಲಸದ ದಿನ ತಲುಪಿಸಲಾಗುವುದು.",
};

// Quantity options in kg: 0.5 (500 g), 1, 1.5, 2 ... up to MAX_KG.
export const MIN_KG = 0.5;
export const STEP_KG = 0.5;
export const MAX_KG = 50;

// Fruits we plan to add later — shown on a "More fruits coming soon" card.
export const COMING_SOON = [
  { en: "Mango", kn: "ಮಾವು", emoji: "🥭" },
  { en: "Banana", kn: "ಬಾಳೆಹಣ್ಣು", emoji: "🍌" },
  { en: "Grapes", kn: "ದ್ರಾಕ್ಷಿ", emoji: "🍇" },
  { en: "Orange", kn: "ಕಿತ್ತಳೆ", emoji: "🍊" },
  { en: "Guava", kn: "ಸೀಬೆ", emoji: "🍐" },
  { en: "Watermelon", kn: "ಕಲ್ಲಂಗಡಿ", emoji: "🍉" },
];

// ------------------------------------------------------------
//  PRODUCTS
//  pricePerKg : price per kg in rupees
//  inStock    : false = shows "Out of stock" and can't be ordered
//  bulk       : optional cheaper rates for bigger orders, e.g.
//               bulk: [{ minKg: 5, pricePerKg: 1000 }, { minKg: 10, pricePerKg: 980 }]
//  image      : photo in client/public/img/
// ------------------------------------------------------------
export const PRODUCTS = [
  {
    id: "cashew-a240",
    category: "dry",
    name: "A240 Cashew",
    nameKn: "A240 ಗೋಡಂಬಿ",
    local: "A240 Godambi",
    desc: "The biggest whole cashews. Looks rich — best for gifting, festivals and guests.",
    descKn: "ಅತಿ ದೊಡ್ಡ ಸಂಪೂರ್ಣ ಗೋಡಂಬಿ. ನೋಡಲು ಶ್ರೀಮಂತ — ಉಡುಗೊರೆ, ಹಬ್ಬ ಮತ್ತು ಅತಿಥಿಗಳಿಗೆ ಉತ್ತಮ.",
    pricePerKg: 1025,
    inStock: true,
    bulk: [],
    // Shown in the "Which cashew should I buy?" guide
    guide: {shape: "Whole · Biggest", shapeKn: "ಸಂಪೂರ್ಣ · ಅತಿ ದೊಡ್ಡದು", use: "Gifting, festivals, guests", useKn: "ಉಡುಗೊರೆ, ಹಬ್ಬ, ಅತಿಥಿಗಳು"},
    image: "/img/cashew-a240.webp",
  },
  {
    id: "cashew-w320",
    category: "dry",
    name: "W320 Cashew",
    nameKn: "W320 ಗೋಡಂಬಿ",
    local: "W320 Godambi",
    desc: "Whole cashews, medium size. Same taste, a little cheaper — best for eating daily.",
    descKn: "ಮಧ್ಯಮ ಗಾತ್ರದ ಸಂಪೂರ್ಣ ಗೋಡಂಬಿ. ಅದೇ ರುಚಿ, ಸ್ವಲ್ಪ ಕಡಿಮೆ ಬೆಲೆ — ದಿನನಿತ್ಯ ತಿನ್ನಲು ಉತ್ತಮ.",
    pricePerKg: 960,
    inStock: true,
    bulk: [],
    // Shown in the "Which cashew should I buy?" guide
    guide: {shape: "Whole · Medium", shapeKn: "ಸಂಪೂರ್ಣ · ಮಧ್ಯಮ", use: "Daily eating, snacks", useKn: "ದಿನನಿತ್ಯ ತಿನ್ನಲು, ತಿಂಡಿ"},
    image: "/img/cashew-w320.webp",
  },
  {
    id: "cashew-two-piece",
    category: "dry",
    name: "Two Piece Cashew",
    nameKn: "ಎರಡು ಪೀಸ್ ಗೋಡಂಬಿ",
    local: "Two Piece Godambi",
    desc: "Each cashew split into 2 halves. Same taste, lower price — best for sweets and payasa.",
    descKn: "ಪ್ರತಿ ಗೋಡಂಬಿ 2 ಹೋಳು. ಅದೇ ರುಚಿ, ಕಡಿಮೆ ಬೆಲೆ — ಸಿಹಿತಿಂಡಿ ಮತ್ತು ಪಾಯಸಕ್ಕೆ ಉತ್ತಮ.",
    pricePerKg: 900,
    inStock: true,
    bulk: [],
    // Shown in the "Which cashew should I buy?" guide
    guide: {shape: "Split in 2 halves", shapeKn: "2 ಹೋಳು", use: "Sweets, payasa, kheer", useKn: "ಸಿಹಿತಿಂಡಿ, ಪಾಯಸ"},
    image: "/img/cashew-two-piece.webp",
  },
  {
    id: "cashew-four-piece",
    category: "dry",
    name: "Four Piece Cashew",
    nameKn: "ನಾಲ್ಕು ಪೀಸ್ ಗೋಡಂಬಿ",
    local: "Four Piece Godambi",
    desc: "Cashews broken into small pieces. Lowest price — best for cooking: upma, curry, biryani.",
    descKn: "ಸಣ್ಣ ತುಂಡುಗಳಾಗಿ ಒಡೆದ ಗೋಡಂಬಿ. ಅತಿ ಕಡಿಮೆ ಬೆಲೆ — ಅಡುಗೆಗೆ: ಉಪ್ಪಿಟ್ಟು, ಪಲ್ಯ, ಬಿರಿಯಾನಿ.",
    pricePerKg: 865,
    inStock: true,
    bulk: [],
    // Shown in the "Which cashew should I buy?" guide
    guide: {shape: "Small pieces", shapeKn: "ಸಣ್ಣ ತುಂಡುಗಳು", use: "Cooking: upma, curry, biryani", useKn: "ಅಡುಗೆ: ಉಪ್ಪಿಟ್ಟು, ಪಲ್ಯ, ಬಿರಿಯಾನಿ"},
    image: "/img/cashew-four-piece.webp",
  },
  {
    id: "badami",
    category: "dry",
    name: "Almond",
    nameKn: "ಬಾದಾಮಿ",
    local: "Badami",
    desc: "Crunchy, healthy almonds for daily soaking and snacking.",
    descKn: "ನೆನೆಸಿ ತಿನ್ನಲು ಮತ್ತು ತಿಂಡಿಗೆ ಉತ್ತಮ ಗರಿಗರಿ ಬಾದಾಮಿ.",
    pricePerKg: 1075,
    inStock: true,
    bulk: [],
    image: "/img/badami.webp",
  },
  {
    id: "drakshi",
    category: "dry",
    name: "Dry Grapes (Raisins)",
    nameKn: "ಒಣ ದ್ರಾಕ್ಷಿ",
    local: "Drakshi",
    desc: "Sweet dry grapes for sweets, kheer and snacking.",
    descKn: "ಸಿಹಿ, ಪಾಯಸ ಮತ್ತು ತಿಂಡಿಗೆ ರುಚಿಯಾದ ಒಣ ದ್ರಾಕ್ಷಿ.",
    pricePerKg: 480,
    inStock: true,
    bulk: [],
    image: "/img/drakshi.webp",
  },
  {
    id: "pista",
    category: "dry",
    name: "Pistachio",
    nameKn: "ಪಿಸ್ತಾ",
    local: "Pista",
    desc: "Premium pistachios — a tasty, healthy snack and great for sweets.",
    descKn: "ಉತ್ತಮ ಗುಣಮಟ್ಟದ ಪಿಸ್ತಾ — ರುಚಿಯಾದ ಆರೋಗ್ಯಕರ ತಿಂಡಿ, ಸಿಹಿಗೂ ಉತ್ತಮ.",
    pricePerKg: 2000,
    inStock: true,
    bulk: [],
    image: "/img/pista.webp",
  },
  {
    id: "anjur",
    category: "dry",
    name: "Dried Fig",
    nameKn: "ಅಂಜೂರ",
    local: "Anjur",
    desc: "Soft dried figs, rich in fibre — soak overnight and eat.",
    descKn: "ನಾರಿನಂಶ ಹೆಚ್ಚಿರುವ ಮೃದುವಾದ ಅಂಜೂರ — ರಾತ್ರಿ ನೆನೆಸಿ ತಿನ್ನಿ.",
    pricePerKg: 1100,
    inStock: true,
    bulk: [],
    image: "/img/anjur.webp",
  },
  {
    id: "dalambi-big",
    category: "fresh",
    name: "Pomegranate – Big",
    nameKn: "ದಾಳಿಂಬೆ – ದೊಡ್ಡ ಗಾತ್ರ",
    local: "Dalambi (Big size)",
    desc: "Big, juicy red pomegranates — sweet and fresh.",
    descKn: "ದೊಡ್ಡ ಗಾತ್ರದ ರಸಭರಿತ ಕೆಂಪು ದಾಳಿಂಬೆ — ಸಿಹಿ ಮತ್ತು ತಾಜಾ.",
    pricePerKg: 220,
    inStock: true,
    bulk: [],
    image: "/img/dalambi-big.webp",
  },
  {
    id: "dalambi-medium",
    category: "fresh",
    name: "Pomegranate – Medium",
    nameKn: "ದಾಳಿಂಬೆ – ಮಧ್ಯಮ ಗಾತ್ರ",
    local: "Dalambi (Medium size)",
    desc: "Medium-size fresh pomegranates — great value for daily juice.",
    descKn: "ಮಧ್ಯಮ ಗಾತ್ರದ ತಾಜಾ ದಾಳಿಂಬೆ — ದಿನನಿತ್ಯ ಜ್ಯೂಸ್‌ಗೆ ಉತ್ತಮ ಬೆಲೆ.",
    pricePerKg: 170,
    inStock: true,
    bulk: [],
    image: "/img/dalambi-medium.webp",
  },
];

// Price per kg for a quantity, using the best matching bulk rate if any.
export function rateFor(product, kg) {
  let rate = product.pricePerKg;
  for (const tier of product.bulk || []) {
    if (kg >= tier.minKg && tier.pricePerKg < rate) rate = tier.pricePerKg;
  }
  return rate;
}
