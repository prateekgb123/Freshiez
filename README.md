# Freshiez

Dry fruits and fresh fruits delivered within 2–3 hours at wholesale prices in Ranebennur. Customers order on the website and the order is sent to WhatsApp. There is no online payment: customers pay cash or UPI on delivery.

Built with React (Vite) and Express. There is no database.

## Things you will edit

Everything is in **`server/config.js`**:

| What | Where |
|---|---|
| Products, prices (per kg), descriptions, photos | `PRODUCTS` |
| Out of stock | set `inStock: false` on a product |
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

## Google Maps (optional)

Set `GOOGLE_MAPS_KEY` in Vercel → Project → Settings → Environment Variables, then redeploy. The checkout map and address auto-fill then use Google. Without a key (or if Google rejects it) the free OpenStreetMap map is used.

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
Product photos: Unsplash.
