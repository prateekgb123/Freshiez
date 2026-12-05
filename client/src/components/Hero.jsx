import { Ban, Clock, MapPin, Weight, Bike, ShoppingBasket, ClipboardPen, MessageCircle, ChevronRight } from "lucide-react";

const STEP_ICONS = [ShoppingBasket, ClipboardPen, MessageCircle];
// Product photos shown in the hero collage (already on the site, no extra downloads for the cards).
const PHOTOS = ["/img/cashew-a240.webp", "/img/badami.webp", "/img/dalambi-big.webp"];

// Short, eye-catching top section: each fact once, then the products start right below.
export default function Hero({ t, config, lang }) {
  const holiday = config?.holiday?.closedToday ? (lang === "kn" ? config.holiday.noteKn : config.holiday.note) : null;
  const minG = Math.round((config?.quantity?.min ?? 0.5) * 1000);

  return (
    <section className="hero">
      <div className="container">
        {holiday && (
          <p className="holiday-banner">
            <Ban className="ico" aria-hidden="true" /> {holiday}
          </p>
        )}
        <div className="hero__card">
          <div className="hero__main">
            <div className="hero__art" aria-hidden="true">
              {PHOTOS.map((src, i) => (
                <img key={src} className={`hero__ph hero__ph--${i + 1}`} src={src} alt="" width="300" height="300" />
              ))}
              <div className="hero__badge">
                <strong>2–3</strong>
                <span>{t.hrs}</span>
              </div>
            </div>

            <div className="hero__text">
              <h1>
                {t.heroTitleA}{" "}
                <span className="hero__hl">
                  {t.heroTitleB}
                  <svg viewBox="0 0 300 14" preserveAspectRatio="none" aria-hidden="true">
                    <path d="M3 10 C 60 2, 120 2, 160 7 S 260 12, 297 4" />
                  </svg>
                </span>
              </h1>
              <p className="hero__sub">
                <Bike className="ico" aria-hidden="true" /> {t.heroSub}
              </p>
              <ul className="hero__facts">
                <li>
                  <Clock className="ico" aria-hidden="true" /> {t.hoursBadge}
                </li>
                <li>
                  <MapPin className="ico" aria-hidden="true" /> {t.onlyIn}
                </li>
                <li>
                  <Weight className="ico" aria-hidden="true" /> {t.statMin}: {minG} {t.g}
                </li>
              </ul>
            </div>
          </div>

          <div className="hero__how" id="how">
            <h2>{t.howTitle}</h2>
            <ol>
              {t.how.map(([title], i) => {
                const Icon = STEP_ICONS[i];
                return (
                  <li key={i}>
                    <span className="hero__step-icon" aria-hidden="true">
                      <Icon size={20} />
                      <b>{i + 1}</b>
                    </span>
                    <span className="hero__step-text">{title}</span>
                    {i < t.how.length - 1 && <ChevronRight className="hero__step-arrow" aria-hidden="true" />}
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
