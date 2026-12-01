import { Tag, Nut, Apple, Sprout, Plus, HelpCircle, ChevronDown } from "lucide-react";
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
      <div className="soon__art" aria-hidden="true">
        <Sprout size={44} strokeWidth={1.6} />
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

// "Which cashew should I buy?" — compares the cashew types in simple words.
function CashewGuide({ t, lang, products }) {
  const items = products.filter((p) => p.guide);
  if (items.length < 2) return null;
  const kn = lang === "kn";
  const show = (id) => {
    const el = document.getElementById(`p-${id}`);
    if (!el) return;
    el.scrollIntoView({ block: "center" });
    el.classList.add("card--flash");
    setTimeout(() => el.classList.remove("card--flash"), 1600);
  };
  return (
    <div className="guide">
      <div className="guide__head">
        <span className="guide__icon" aria-hidden="true">
          <HelpCircle size={20} />
        </span>
        <div>
          <h3>{t.guideTitle}</h3>
          <p>{t.guideText}</p>
        </div>
      </div>
      <ol className="guide__list">
        {items.map((p) => (
          <li key={p.id}>
            <button type="button" className="guide__item" onClick={() => show(p.id)}>
              <img src={p.image} alt="" width="56" height="56" loading="lazy" decoding="async" />
              <span className="guide__info">
                <strong>{kn ? p.nameKn : p.name}</strong>
                <span className="guide__shape">{kn ? p.guide.shapeKn : p.guide.shape}</span>
                <span className="guide__use">
                  {t.guideBestFor}: <b>{kn ? p.guide.useKn : p.guide.use}</b>
                </span>
              </span>
              <span className="guide__price">
                {p.pricePerKg != null && (
                  <>
                    <b>{formatPrice(p.pricePerKg)}</b>
                    <small>{t.perKg}</small>
                  </>
                )}
                <ChevronDown className="guide__go" aria-label={t.guideTap} />
              </span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Section({ id, icon, title, text, children, tone, intro }) {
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
        {intro}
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
        intro={config && <CashewGuide t={t} lang={lang} products={products} />}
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
