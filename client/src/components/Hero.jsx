const img = (id, w, h = w) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&h=${h}&q=75`;

export default function Hero({ t }) {
  const stats = [
    ["2–3", t.hrs, t.statFast],
    ["₹", t.wholesale, t.statPrice],
    ["1", t.kg, t.statMin],
  ];
  return (
    <section className="hero">
      <div className="container hero__inner">
        <div className="hero__text">
          <div className="chips">
            <span className="chip chip--orange">🏷️ {t.wholesaleBadge}</span>
            <span className="chip">
              <span className="dot" /> {t.deliveryBadge}
            </span>
            <span className="chip">🕙 {t.hoursBadge}</span>
          </div>
          <h1>{t.heroTitle}</h1>
          <p className="hero__sub">{t.heroSub}</p>
          <p className="hero__lead">{t.heroText}</p>
          <div className="hero__cta">
            <a href="#dry-fruits" className="btn btn--dark btn--lg">
              {t.shopDry} <span aria-hidden="true">→</span>
            </a>
            <a href="#fresh-fruits" className="btn btn--outline btn--lg">
              {t.shopFresh}
            </a>
          </div>
          <dl className="stats">
            {stats.map(([big, unit, label]) => (
              <div key={label} className="stat">
                <dt>{label}</dt>
                <dd>
                  <strong>{big}</strong> <span>{unit}</span>
                </dd>
              </div>
            ))}
          </dl>
          <p className="hero__area">📍 {t.onlyIn}</p>
        </div>

        <div className="bento" aria-hidden="true">
          <img className="bento__a" src={img("photo-1726771517475-e7acdd34cd8a", 640, 800)} alt="" />
          <img className="bento__b" src={img("photo-1568579029378-d2cc4074f57c", 480)} alt="" />
          <img className="bento__c" src={img("photo-1623012904861-55b324454dec", 480)} alt="" />
          <div className="bento__badge">
            <strong>2–3</strong>
            <span>{t.hrs}</span>
          </div>
          <div className="bento__tag">🏷️ {t.wholesale}</div>
        </div>
      </div>
    </section>
  );
}
