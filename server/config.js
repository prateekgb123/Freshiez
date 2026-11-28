// ============================================================
//  FRESHIEZ — BUSINESS SETTINGS
//  Edit this file to change prices, products, delivery area
//  and the WhatsApp number. No database is needed.
// ============================================================

// WhatsApp number that receives orders: country code + number, digits only.
// Example: "919876543210". Set it here, or as the WHATSAPP_NUMBER
// environment variable on Vercel (that one wins if both are set).
export const WHATSAPP_NUMBER = (process.env.WHATSAPP_NUMBER || "918861437069").replace(/\D/g, "");

// Delivery area: Ranebennur main city only.
export const DELIVERY = {
  city: "Ranebennur",
  cityKn: "ರಾಣೇಬೆನ್ನೂರು",
  district: "Haveri",
  // Pincodes we deliver to. Add more if needed.
  pincodes: ["581115"],
  promiseHours: "2–3",
};

// Order hours (Indian time, 24-hour clock): 10 = 10 AM, 20 = 8 PM.
export const ORDER_HOURS = { open: 10, close: 20, label: "10 AM – 8 PM" };

// Quantity options in kg: 1, 1.5, 2 ... up to MAX_KG.
export const MIN_KG = 1;
export const STEP_KG = 0.5;
export const MAX_KG = 10;

// pricePerKg = your WHOLESALE price per kg in rupees. mrpPerKg (optional) = normal
// shop price, shown crossed out so customers see the saving.
// Leave pricePerKg as null until it's decided: the site shows "Price coming soon"
// and still accepts the order (you confirm the price on WhatsApp).

// Fruits we plan to add later — shown on a "More fruits coming soon" card.
export const COMING_SOON = [
  { en: "Mango", kn: "ಮಾವು", emoji: "🥭" },
  { en: "Banana", kn: "ಬಾಳೆಹಣ್ಣು", emoji: "🍌" },
  { en: "Grapes", kn: "ದ್ರಾಕ್ಷಿ", emoji: "🍇" },
  { en: "Orange", kn: "ಕಿತ್ತಳೆ", emoji: "🍊" },
  { en: "Guava", kn: "ಸೀಬೆ", emoji: "🍐" },
  { en: "Watermelon", kn: "ಕಲ್ಲಂಗಡಿ", emoji: "🍉" },
];
const unsplash = (id) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=600&h=600&q=75`;

export const PRODUCTS = [
  {
    id: "cashew",
    category: "dry",
    name: "Cashew",
    nameKn: "ಗೋಡಂಬಿ",
    local: "Godambi",
    pricePerKg: null, // wholesale price per kg
    mrpPerKg: null, // optional: shop (MRP) price, shown crossed out
    image: unsplash("photo-1726771517475-e7acdd34cd8a"),
  },
  {
    id: "badam",
    category: "dry",
    name: "Almond (Badam)",
    nameKn: "ಬಾದಾಮಿ",
    local: "Badami",
    pricePerKg: null, // wholesale price per kg
    mrpPerKg: null, // optional: shop (MRP) price, shown crossed out
    image: unsplash("photo-1602948750761-97ea79ee42ec"),
  },
  {
    id: "dry-grapes",
    category: "dry",
    name: "Dry Grapes (Raisins)",
    nameKn: "ಒಣ ದ್ರಾಕ್ಷಿ",
    local: "Vana Drakshi",
    pricePerKg: null, // wholesale price per kg
    mrpPerKg: null, // optional: shop (MRP) price, shown crossed out
    image: unsplash("photo-1598111388756-b2285cca0458"),
  },
  {
    id: "dates",
    category: "dry",
    name: "Dates",
    nameKn: "ಉತ್ತತ್ತಿ",
    local: "Uttati",
    pricePerKg: null, // wholesale price per kg
    mrpPerKg: null, // optional: shop (MRP) price, shown crossed out
    image: unsplash("photo-1691657917109-c6e027eac44a"),
  },
  {
    id: "apple",
    category: "fresh",
    name: "Apple",
    nameKn: "ಸೇಬು",
    local: "Sebu",
    pricePerKg: null, // wholesale price per kg
    mrpPerKg: null, // optional: shop (MRP) price, shown crossed out
    image: unsplash("photo-1568579029378-d2cc4074f57c"),
  },
  {
    id: "pomegranate",
    category: "fresh",
    name: "Pomegranate",
    nameKn: "ದಾಳಿಂಬೆ",
    local: "Dalimbe",
    pricePerKg: null, // wholesale price per kg
    mrpPerKg: null, // optional: shop (MRP) price, shown crossed out
    image: unsplash("photo-1623012904861-55b324454dec"),
  },
  {
    id: "papaya",
    category: "fresh",
    name: "Papaya",
    nameKn: "ಪಪ್ಪಾಯಿ",
    local: "Pappayi",
    pricePerKg: null, // wholesale price per kg
    mrpPerKg: null, // optional: shop (MRP) price, shown crossed out
    image: unsplash("photo-1541472596887-494ee5c0fe30"),
  },
];
