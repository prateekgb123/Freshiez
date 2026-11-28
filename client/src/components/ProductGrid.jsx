import QtyStepper from "./QtyStepper.jsx";

export const formatPrice = (n) => `₹${Number(n).toLocaleString("en-IN")}`;

function ProductCard({ p, t, lang, qty, q, setQty }) {
  // One language per page: English page shows English (with the local name
  // written in English letters), Kannada page shows only Kannada.
  const name = lang === "kn" ? p.nameKn : p.name;
  const saving = p.pricePerKg != null && p.mrpPerKg > p.pricePerKg;
  return (
    <article className="card">
      <div className="card__img">
        <img src={p.image} alt={name} loading="lazy" width="600" height="600" />
        <span className="tag">🏷️ {t.wholesale}</span>
      </div>
      <div className="card__body">
        <h3 className="card__name">{name}</h3>
        {lang === "en" && <p className="card__sub">{p.local}</p>}
        <p className="card__price">
          {p.pricePerKg == null ? (
            <span className="muted">{t.priceSoon}</span>
          ) : (
            <>
              <strong>{formatPrice(p.pricePerKg)}</strong> <span className="muted">{t.perKg}</span>
              {saving && <s className="card__mrp">{formatPrice(p.mrpPerKg)}</s>}
            </>
          )}
        </p>
        <div className="card__action">
          {qty ? (
            <QtyStepper value={qty} q={q} onChange={(v) => setQty(p.id, v)} removeLabel={t.remove} unit={t.kg} />
          ) : (
            <button className="btn btn--primary btn--block" onClick={() => setQty(p.id, q.min)}>
              + {t.add} {q.min} {t.kg}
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
      <div className="soon__emojis" aria-hidden="true">
        {items.map((f) => (
          <span key={f.en}>{f.emoji}</span>
        ))}
      </div>
      <div className="card__body">
        <h3 className="card__name">{t.comingTitle}</h3>
        <p className="card__sub">{t.comingText}</p>
        <p className="soon__list">{items.map((f) => (lang === "kn" ? f.kn : f.en)).join(" · ")}</p>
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
      <Section id="dry-fruits" tone="dry" icon="🥜" title={t.dryTitle} text={t.dryText}>
        {config ? cards("dry") : !loadError && skeletons(4)}
      </Section>
      <Section id="fresh-fruits" tone="fresh" icon="🍎" title={t.freshTitle} text={t.freshText}>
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
