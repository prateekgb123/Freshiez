# Freshiez

Dry fruits and fresh fruits delivered within 2–3 hours at wholesale prices in Ranebennur. Customers order on the website and the order is sent to WhatsApp. There is no online payment: customers pay cash or UPI on delivery.

Built with React (Vite) and Express. There is no database.

## Things you will edit

Everything is in **`server/config.js`**:

| What | Where |
|---|---|
| WhatsApp number that receives orders | `WHATSAPP_NUMBER` (or the `WHATSAPP_NUMBER` environment variable on Vercel), e.g. `919876543210` |
| Prices | `pricePerKg` = wholesale price per kg (`null` shows "Price coming soon"); optional `mrpPerKg` shows the normal shop price crossed out |
| "More fruits coming soon" list | `COMING_SOON` |
| Delivery pincodes | `DELIVERY.pincodes` |
| Quantity steps | `MIN_KG`, `STEP_KG`, `MAX_KG` |
| Order hours | `ORDER_HOURS` (10 AM – 8 PM). Orders outside these hours show a note and are marked in the WhatsApp message |

You can change the footer text and order hours in `client/src/i18n.js`. That file holds all on-screen text, in English and Kannada.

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
