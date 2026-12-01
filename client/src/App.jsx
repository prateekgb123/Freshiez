import { useEffect, useMemo, useState } from "react";
import { T } from "./i18n.js";
import Header from "./components/Header.jsx";
import Hero from "./components/Hero.jsx";
import HowItWorks from "./components/HowItWorks.jsx";
import ProductSections from "./components/ProductGrid.jsx";
import Wholesale from "./components/Wholesale.jsx";
import CartDrawer, { WhatsAppIcon } from "./components/CartDrawer.jsx";
import Footer from "./components/Footer.jsx";
import Policies from "./components/Policies.jsx";
import Visit from "./components/Visit.jsx";
import { formatPrice, lineAmount, rateFor } from "./components/ProductGrid.jsx";

// After a page reload the browser may still hold our old cart-popup history
// entry; clear it so the phone's Back button behaves normally (#6).
if (typeof history !== "undefined" && history.state?.fz) history.replaceState(null, "");

const load = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};

export default function App() {
  const [lang, setLang] = useState(() => load("fz-lang", "en"));
  const [cart, setCart] = useState(() => load("fz-cart", {})); // { productId: kg }
  const [config, setConfig] = useState(null);
  const [loadError, setLoadError] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [sent, setSent] = useState(null); // WhatsApp link of the order just placed (for the small note)
  const [policy, setPolicy] = useState(null); // which policy popup is open

  const t = T[lang];

  useEffect(() => {
    fetch("/api/config")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setConfig)
      .catch(() => setLoadError(true));
  }, []);

  useEffect(() => localStorage.setItem("fz-cart", JSON.stringify(cart)), [cart]);
  useEffect(() => localStorage.removeItem("fz-pending"), []); // old "send" step data, no longer used

  // Hide the "Opening WhatsApp" note after a while.
  useEffect(() => {
    if (!sent) return;
    const id = setTimeout(() => setSent(null), 30000);
    return () => clearTimeout(id);
  }, [sent]);
  useEffect(() => {
    localStorage.setItem("fz-lang", JSON.stringify(lang));
    document.documentElement.lang = lang;
  }, [lang]);

  // Drop cart entries for products that no longer exist or are out of stock.
  useEffect(() => {
    if (!config) return;
    setCart((c) =>
      Object.fromEntries(
        Object.entries(c).filter(([id]) => config.products.some((p) => p.id === id && p.inStock !== false))
      )
    );
  }, [config]);

  const q = config?.quantity ?? { min: 1, step: 0.5, max: 10 };
  const setQty = (id, kg) =>
    setCart((c) => {
      const next = { ...c };
      if (kg == null || kg < q.min) delete next[id];
      else next[id] = Math.min(q.max, kg);
      return next;
    });

  const itemCount = Object.keys(cart).length;
  const totalKg = useMemo(() => Object.values(cart).reduce((s, v) => s + v, 0), [cart]);
  // Cart total in rupees, or null while any item has no price yet.
  const cartTotal = useMemo(() => {
    if (!config) return null;
    let sum = 0;
    for (const [id, kg] of Object.entries(cart)) {
      const product = config.products.find((p) => p.id === id);
      if (!product || product.pricePerKg == null) return null;
      sum += lineAmount(rateFor(product, kg), kg);
    }
    return sum;
  }, [cart, config]);

  return (
    <>
      <Header
        t={t}
        lang={lang}
        setLang={setLang}
        count={itemCount}
        onOpenCart={() => setCartOpen(true)}
      />
      <main>
        <Hero t={t} config={config} lang={lang} />
        <HowItWorks t={t} />
        <Wholesale t={t} />
        <ProductSections
          t={t}
          lang={lang}
          config={config}
          loadError={loadError}
          cart={cart}
          q={q}
          setQty={setQty}
        />
        <Visit t={t} lang={lang} config={config} />
      </main>
      <Footer t={t} lang={lang} config={config} onPolicy={setPolicy} />
      <Policies which={policy} onClose={() => setPolicy(null)} t={t} lang={lang} config={config} />
      {itemCount > 0 && <div className="cart-spacer" aria-hidden="true" />}

      {itemCount > 0 && !cartOpen && (
        <button className="cart-bar" onClick={() => setCartOpen(true)} aria-label={t.viewCart}>
          <span className="cart-bar__icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22">
              <path
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 6h15l-1.5 8.5a2 2 0 0 1-2 1.5H9.2a2 2 0 0 1-2-1.6L5 3H2m7 18.5a.5.5 0 1 1 0-1 .5.5 0 0 1 0 1Zm9 0a.5.5 0 1 1 0-1 .5.5 0 0 1 0 1Z"
              />
            </svg>
            <span className="badge">{itemCount}</span>
          </span>
          <span className="cart-bar__info">
            <strong>
              {itemCount} {itemCount === 1 ? t.item : t.items}
            </strong>
            <small>
              {totalKg} {t.kg} · {cartTotal == null ? t.toConfirm : formatPrice(cartTotal)}
            </small>
          </span>
          <span className="cart-bar__cta">
            {t.viewCart} <span aria-hidden="true">→</span>
          </span>
        </button>
      )}

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        t={t}
        lang={lang}
        config={config}
        cart={cart}
        q={q}
        setQty={setQty}
        onOrdered={(url) => {
          setCart({});
          setSent(url);
        }}
      />
      {sent && (
        <div className="sent-note" role="status">
          <span className="sent-note__icon" aria-hidden="true">
            <WhatsAppIcon size={22} />
          </span>
          <div className="sent-note__text">
            <strong>{t.sentTitle}</strong>
            <span>
              {t.sentText}{" "}
              <a href={sent} target="_blank" rel="noopener noreferrer">
                {t.sentAgain}
              </a>
            </span>
          </div>
          <button className="sent-note__close" onClick={() => setSent(null)} aria-label="Close">
            ✕
          </button>
        </div>
      )}
    </>
  );
}
