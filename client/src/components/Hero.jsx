import { Ban, Clock, MapPin, Weight, ShoppingBasket, ClipboardPen, MessageCircle, ChevronRight } from "lucide-react";

const STEP_ICONS = [ShoppingBasket, ClipboardPen, MessageCircle];

// Short top section: each fact once, then the products start right below.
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
          <div className="hero__text">
            <h1>{t.heroTitle}</h1>
            <p className="hero__sub">{t.heroSub}</p>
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

          <div className="hero__how" id="how">
            <h2>{t.howTitle}</h2>
            <ol>
              {t.how.map(([title], i) => {
                const Icon = STEP_ICONS[i];
                return (
                  <li key={i}>
                    <span className="hero__step-icon" aria-hidden="true">
                      <Icon size={18} />
                    </span>
                    <span className="hero__step-text">
                      <small>{i + 1}</small>
                      {title}
                    </span>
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
