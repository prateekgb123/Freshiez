// Prices and stock from a Google Sheet (optional).
//
// The shop owner edits a Google Sheet on their phone; the website reads it.
// Set PRICES_SHEET_URL to the sheet's "Publish to web → CSV" link.
// Sheet columns (first row = headings):
//   id | product | price_per_kg | in_stock
//   cashew-a240 | A240 Cashew | 1025 | yes
// Only price_per_kg and in_stock are read; "product" is just for the owner.
// If the sheet can't be read, the prices in config.js are used.

import { PRODUCTS } from "./config.js";

const SHEET_URL = process.env.PRICES_SHEET_URL || "";
const FRESH_MS = 60 * 1000; // re-read the sheet at most once a minute
const TIMEOUT_MS = 4000;

let cache = { at: 0, products: PRODUCTS };
let inFlight = null;

/** Parse CSV text (handles quoted cells with commas). */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell !== "" || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

const key = (s) => String(s).trim().toLowerCase().replace(/[^a-z0-9]+/g, "_");

/** Turn "yes" / "no" / "1" / "out of stock" … into true / false (null = not given). */
function stockValue(v) {
  const s = String(v ?? "").trim().toLowerCase();
  if (!s) return null;
  if (/^(no|n|0|false|out|out of stock|sold out|illa|ಇಲ್ಲ)$/.test(s)) return false;
  if (/^(yes|y|1|true|in|in stock|available|ide|ಇದೆ)$/.test(s)) return true;
  return null;
}

/** Apply sheet rows on top of the products in config.js. */
export function mergeSheet(rows, base = PRODUCTS) {
  if (rows.length < 2) return base;
  const head = rows[0].map(key);
  const col = (...names) => head.findIndex((h) => names.includes(h));
  const iId = col("id", "product_id", "code");
  const iPrice = col("price_per_kg", "price", "rate", "price_kg");
  const iStock = col("in_stock", "stock", "available");
  if (iId < 0) return base;

  const byId = new Map();
  for (const r of rows.slice(1)) {
    const id = String(r[iId] ?? "").trim();
    if (id) byId.set(id, r);
  }
  return base.map((p) => {
    const r = byId.get(p.id);
    if (!r) return p;
    const next = { ...p };
    if (iPrice >= 0) {
      const price = Number(String(r[iPrice] ?? "").replace(/[₹,\s]/g, ""));
      if (Number.isFinite(price) && price > 0) next.pricePerKg = price;
    }
    if (iStock >= 0) {
      const stock = stockValue(r[iStock]);
      if (stock != null) next.inStock = stock;
    }
    return next;
  });
}

async function readSheet() {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(SHEET_URL, { signal: ctrl.signal, redirect: "follow" });
    if (!res.ok) throw new Error(`sheet ${res.status}`);
    return mergeSheet(parseCsv(await res.text()));
  } finally {
    clearTimeout(timer);
  }
}

/** Current products (prices/stock from the sheet when set up). */
export async function getProducts() {
  if (!SHEET_URL) return PRODUCTS;
  if (Date.now() - cache.at < FRESH_MS) return cache.products;
  if (!inFlight) {
    inFlight = readSheet()
      .then((products) => {
        cache = { at: Date.now(), products };
        return products;
      })
      .catch((err) => {
        console.error("Could not read prices sheet:", err.message);
        cache = { ...cache, at: Date.now() - FRESH_MS + 15000 }; // retry in 15 s
        return cache.products;
      })
      .finally(() => {
        inFlight = null;
      });
  }
  return inFlight;
}
