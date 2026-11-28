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
        <HowItWorks t={t} />
      </main>
      <Footer t={t} config={config} />
      {itemCount > 0 && <div className="cart-spacer" aria-hidden="true" />}

      {itemCount > 0 && !cartOpen && (
        <button className="cart-bar" onClick={() => setCartOpen(true)}>
          <span>
            🛒 {itemCount} · {totalKg} {t.kg}
          </span>
          <strong>{t.checkout} →</strong>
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
