import { useEffect, useMemo, useState } from "react";
import { T } from "./i18n.js";
import Header from "./components/Header.jsx";
import Hero from "./components/Hero.jsx";
import HowItWorks from "./components/HowItWorks.jsx";
import ProductSections from "./components/ProductGrid.jsx";
import Wholesale from "./components/Wholesale.jsx";
import CartDrawer from "./components/CartDrawer.jsx";
import Footer from "./components/Footer.jsx";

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

  const t = T[lang];

  useEffect(() => {
    fetch("/api/config")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setConfig)
      .catch(() => setLoadError(true));
  }, []);

  useEffect(() => localStorage.setItem("fz-cart", JSON.stringify(cart)), [cart]);
  useEffect(() => {
    localStorage.setItem("fz-lang", JSON.stringify(lang));
    document.documentElement.lang = lang;
  }, [lang]);

  // Drop cart entries for products that no longer exist.
  useEffect(() => {
    if (!config) return;
    setCart((c) =>
      Object.fromEntries(Object.entries(c).filter(([id]) => config.products.some((p) => p.id === id)))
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
      const price = config.products.find((p) => p.id === id)?.pricePerKg;
      if (price == null) return null;
      sum += price * kg;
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
        <Hero t={t} />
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
      </main>
      <Footer t={t} config={config} />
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
              {totalKg} {t.kg} · {cartTotal == null ? t.toConfirm : `₹${cartTotal.toLocaleString("en-IN")}`}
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
        clearCart={() => setCart({})}
      />
    </>
  );
}
