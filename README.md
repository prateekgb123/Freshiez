# Freshiez

Dry fruits and fresh fruits delivered within 2–3 hours at wholesale prices in Ranebennur. Customers order on the website and the order is sent to WhatsApp. There is no online payment: customers pay cash or UPI on delivery.

Built with React (Vite) and Express. There is no database.

## Things you will edit

Everything is in **`server/config.js`**:

| What | Where |
|---|---|
| Products, prices (per kg), descriptions, photos | `PRODUCTS` (prices & stock can also come from a Google Sheet — see below) |
| Out of stock | set `inStock: false` on a product, or `no` in the sheet |
| Bulk prices | `bulk: [{ minKg: 5, pricePerKg: 1000 }]` on a product |
| Delivery charge | `DELIVERY.charge` (₹30) applies below `DELIVERY.freeAbove` (₹500) |
| Delivery pincodes | `DELIVERY.pincodes` |
| Order hours | `ORDER_HOURS` |
| Holiday / shop closed today | `HOLIDAY.closedToday: true` |
| Shop address, phone numbers, FSSAI number | `SHOP` |
| WhatsApp number that receives orders | `WHATSAPP_NUMBER` |
| "More fruits coming soon" list | `COMING_SOON` |

Product photos live in `client/public/img/`. Policy text is in `client/src/components/Policies.jsx`; all other on-screen text (English + Kannada) is in `client/src/i18n.js`.

After editing, run `git add -A`, `git commit -m "..."`, `git push` and the live site updates in about a minute.

## Change prices and stock from a Google Sheet

No code needed: edit a Google Sheet on your phone and the website updates within about a minute.

One-time setup:

1. Open sheets.google.com → **Blank spreadsheet**. Name it "Freshiez prices".
2. **File → Import → Upload** `docs/prices-sheet.csv` → "Replace current sheet".
3. **File → Share → Publish to web** → choose the sheet, pick **Comma-separated values (.csv)** → **Publish**. Copy the link.
4. In Vercel → Project → Settings → Environment Variables, add `PRICES_SHEET_URL` = that link. Then **Deployments → ⋯ → Redeploy**.

Daily use: change `price_per_kg` (e.g. `1050`) or `in_stock` (`yes` / `no`). Don't change the `id` column.
Blank cells keep the price from `server/config.js`; if the sheet can't be read, those prices are used too.
New products still need to be added in `server/config.js` (with a photo), then added as a row in the sheet.

## Google Maps (optional)

1. Go to console.cloud.google.com, create a project "Freshiez", and add a billing account (Google gives a free monthly allowance; a small shop normally pays ₹0).
2. **APIs & Services → Library**: enable **Maps JavaScript API** and **Geocoding API**.
3. **APIs & Services → Credentials → Create credentials → API key**. Edit the key:
   - Application restrictions: **Websites** → add `https://freshiez.in/*` and `https://www.freshiez.in/*`.
   - API restrictions: **Restrict key** → Maps JavaScript API + Geocoding API.
4. (Recommended) **Billing → Budgets & alerts**: set a ₹500 budget alert.
5. In Vercel → Environment Variables add `GOOGLE_MAPS_KEY` = the key, then redeploy.

The checkout map and address auto-fill then use Google. Without a key (or if Google rejects it) the free OpenStreetMap map is used.

## Run on your computer

```bash
npm install
npm run dev      # site at http://localhost:5173 (API on :5000)
```

To test the production build: `npm run build` then `npm start`, and open http://localhost:5000.

## Deploy (Vercel + freshiez.in)

1. Push this folder to a GitHub repository.
2. On vercel.com, choose **Add New → Project**, import the repository, and deploy. The settings come from `vercel.json`.
3. Under Project → Settings → Environment Variables, add `WHATSAPP_NUMBER`, then redeploy.
4. Under Project → Settings → Domains, add `freshiez.in`, then add the DNS records Vercel shows in GoDaddy (My Products → freshiez.in → DNS).

Logo concept: Canva (`docs/canva-logo-v2.png`). Site version: `client/public/logo-mark.svg`.
Product photos: Unsplash (Two-piece cashew: Oren Yomtov; Four-piece cashew: Unsplash photo 0KeHQLvaoWM; "coming soon": Don Ricardo). Link preview image: `client/public/og-image.jpg`.
