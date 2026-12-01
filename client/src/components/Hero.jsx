import { Ban, Tag, Clock, ArrowRight, MapPin } from "lucide-react";
export default function Hero({ t, config, lang }) {
  const holiday = config?.holiday?.closedToday ? (lang === "kn" ? config.holiday.noteKn : config.holiday.note) : null;
  const stats = [
    ["2–3", t.hrs, t.statFast],
    ["₹", t.wholesale, t.statPrice],
    ["500", t.g, t.statMin],
  ];
  return (
    <section className="hero">
      <div className="container hero__inner">
        <div className="hero__text">
          {holiday && <p className="holiday-banner"><Ban className="ico" aria-hidden="true" /> {holiday}</p>}
          <div className="chips">
            <span className="chip chip--orange"><Tag className="ico" aria-hidden="true" /> {t.wholesaleBadge}</span>
            <span className="chip">
              <span className="dot" /> {t.deliveryBadge}
            </span>
            <span className="chip"><Clock className="ico" aria-hidden="true" /> {t.hoursBadge}</span>
          </div>
          <h1>{t.heroTitle}</h1>
          <p className="hero__sub">{t.heroSub}</p>
          <p className="hero__lead">{t.heroText}</p>
          <div className="hero__cta">
            <a href="#dry-fruits" className="btn btn--dark btn--lg">
              {t.shopDry} <ArrowRight className="ico" aria-hidden="true" />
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
          <p className="hero__area"><MapPin className="ico" aria-hidden="true" /> {t.onlyIn}</p>
        </div>

        <div className="bento" aria-hidden="true">
          <img className="bento__a" src="/img/hero-cashew.webp" alt="" width="640" height="800" fetchPriority="high" />
          <img className="bento__b" src="/img/hero-pista.webp" alt="" width="480" height="480" loading="lazy" decoding="async" />
          <img className="bento__c" src="/img/hero-dalambi.webp" alt="" width="480" height="480" loading="lazy" decoding="async" />
          <div className="bento__badge">
            <strong>2–3</strong>
            <span>{t.hrs}</span>
          </div>
          <div className="bento__tag"><Tag className="ico" aria-hidden="true" /> {t.wholesale}</div>
        </div>
      </div>
    </section>
  );
}
