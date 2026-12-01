import { useEffect, useRef, useState } from "react";
import { Tag, Nut, Apple, Sprout, Plus, Info, X } from "lucide-react";
import QtyStepper from "./QtyStepper.jsx";
import { qtyLabel } from "../timing.js";

// ₹1,025 for whole rupees, ₹2,562.50 when there are paise.
export const formatPrice = (n) =>
  `₹${Number(n).toLocaleString("en-IN", Number.isInteger(Number(n)) ? {} : { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// Amount for one item, rounded UP to the next rupee (e.g. 0.5 kg × ₹1,075 = ₹538).
export const lineAmount = (rate, kg) => Math.ceil(rate * kg - 1e-9);

// Price per kg for a quantity, using the best bulk rate if any (same rule as the server).
export function rateFor(product, kg) {
  let rate = product.pricePerKg;
  for (const tier of product.bulk || []) {
    if (kg >= tier.minKg && tier.pricePerKg < rate) rate = tier.pricePerKg;
  }
  return rate;
}

// Small "What is this?" popup on the photo: shows on hover (laptop) or tap (phone).
function InfoPop({ p, t, lang }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const kn = lang === "kn";
  // Close when tapping anywhere else.
  useEffect(() => {
    if (!open) return;
    const away = (e) => !box.current?.contains(e.target) && !box.current?.previousElementSibling?.contains(e.target) && setOpen(false);
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);
  return (
    <>
      <button
        type="button"
        className={`info-btn ${open ? "is-open" : ""}`}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        {open ? <X size={14} strokeWidth={2.6} /> : <Info size={14} strokeWidth={2.6} />}
        <span>{t.guideWhat}</span>
      </button>
      <div ref={box} className={`info-pop ${open ? "is-open" : ""}`} role="note">
        <div className="info-pop__top">
          <strong className="info-pop__name">{kn ? p.nameKn : p.name}</strong>
          <button type="button" className="info-pop__close" onClick={() => setOpen(false)} aria-label="Close">
            <X size={16} strokeWidth={2.6} />
          </button>
        </div>
        <span className="info-pop__shape">{kn ? p.guide.shapeKn : p.guide.shape}</span>
        <p className="info-pop__use">
          {t.guideBestFor}: <b>{kn ? p.guide.useKn : p.guide.use}</b>
        </p>
        <p className="info-pop__note">{t.guideText}</p>
      </div>
    </>
  );
}

function ProductCard({ p, t, lang, qty, q, setQty }) {
  // One language per page: English page shows English (with the local name
  // written in English letters), Kannada page shows only Kannada.
  const name = lang === "kn" ? p.nameKn : p.name;
  const desc = lang === "kn" ? p.descKn : p.desc;
  const outOfStock = p.inStock === false;
  const bulk = [...(p.bulk || [])].sort((a, b) => a.minKg - b.minKg);
  return (
    <article className={`card ${outOfStock ? "card--out" : ""}`} id={`p-${p.id}`}>
      <div className="card__img">
        <img src={p.image} alt={name} loading="lazy" decoding="async" width="600" height="600" />
        {p.guide && <InfoPop p={p} t={t} lang={lang} />}
        {outOfStock ? (
          <span className="tag tag--out">{t.outOfStock}</span>
        ) : (
          <span className="tag"><Tag className="ico" aria-hidden="true" /> {t.wholesale}</span>
        )}
      </div>
      <div className="card__body">
        <h3 className="card__name">{name}</h3>
        {lang === "en" && p.local !== p.name && <p className="card__sub">{p.local}</p>}
        {desc && <p className="card__desc">{desc}</p>}
        <p className="card__price">
          {p.pricePerKg == null ? (
            <span className="muted">{t.priceSoon}</span>
          ) : (
            <>
              <strong>{formatPrice(p.pricePerKg)}</strong> <span className="muted">{t.perKg}</span>
            </>
          )}
        </p>
        {bulk.length > 0 && (
          <ul className="card__bulk">
            {bulk.map((b) => (
              <li key={b.minKg}>
                {b.minKg}+ {t.kg}: <b>{formatPrice(b.pricePerKg)}</b>
                {t.perKg}
              </li>
            ))}
          </ul>
        )}
        <div className="card__action">
          {outOfStock ? (
            <button className="btn btn--block" disabled>
              {t.outOfStock}
            </button>
          ) : qty ? (
            <QtyStepper
              value={qty}
              q={q}
              onChange={(v) => setQty(p.id, v)}
              removeLabel={t.remove}
              unit={t.kg}
              label={t.qty}
              t={t}
            />
          ) : (
            <button className="btn btn--primary btn--block" onClick={() => setQty(p.id, q.min)}>
              <Plus className="ico" aria-hidden="true" /> {t.add} {qtyLabel(q.min, t)}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

function ComingSoonCard({ t, lang, items }) {
  return (
    <article className="card card--soon">
      <div className="card__img soon__img">
        <img src="/img/coming-soon.webp" alt="" loading="lazy" decoding="async" width="600" height="600" />
        <span className="tag soon__tag">
          <Sprout className="ico" aria-hidden="true" /> {t.soonTag}
        </span>
      </div>
      <div className="card__body">
        <h3 className="card__name">{t.comingTitle}</h3>
        <p className="card__sub">{t.comingText}</p>
        <ul className="soon__list">
          {items.map((f) => (
            <li key={f.en}>{lang === "kn" ? f.kn : f.en}</li>
          ))}
        </ul>
      </div>
    </article>
  );
}

function Section({ id, icon, title, text, children, tone }) {
  return (
    <section className={`shelf shelf--${tone}`} id={id}>
      <div className="container">
        <div className="shelf__head">
          <span className="shelf__icon" aria-hidden="true">
            {icon}
          </span>
          <div>
            <h2 className="section-title">
              {title}
            </h2>
            <p className="muted">{text}</p>
          </div>
        </div>
        <div className="grid">{children}</div>
      </div>
    </section>
  );
}

export default function ProductSections({ t, lang, config, loadError, cart, q, setQty }) {
  const products = config?.products ?? [];
  const skeletons = (n) => Array.from({ length: n }, (_, i) => <div key={i} className="card card--skeleton" />);
  const cards = (cat) =>
    products
      .filter((p) => p.category === cat)
      .map((p) => <ProductCard key={p.id} p={p} t={t} lang={lang} qty={cart[p.id]} q={q} setQty={setQty} />);

  return (
    <>
      {loadError && (
        <div className="container">
          <p className="notice notice--error">{t.errors.network}</p>
        </div>
      )}
      <Section
        id="dry-fruits"
        tone="dry"
        icon={<Nut size={26} />}
        title={t.dryTitle}
        text={t.dryText}
      >
        {config ? cards("dry") : !loadError && skeletons(4)}
      </Section>
      <Section id="fresh-fruits" tone="fresh" icon={<Apple size={26} />} title={t.freshTitle} text={t.freshText}>
        {config ? (
          <>
            {cards("fresh")}
            <ComingSoonCard t={t} lang={lang} items={config.comingSoon ?? []} />
          </>
        ) : (
          !loadError && skeletons(4)
        )}
      </Section>
    </>
  );
}
