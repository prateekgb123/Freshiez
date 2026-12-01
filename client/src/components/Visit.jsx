import { MapPin, Store, Clock, Phone, Navigation } from "lucide-react";
import { WhatsAppIcon } from "./CartDrawer.jsx";
const pretty = (n) => (n?.length === 12 ? `+${n.slice(0, 2)} ${n.slice(2, 7)} ${n.slice(7)}` : n);

// "Visit our shop" section on the home page (address, map, timings, contact).
export default function Visit({ t, lang, config }) {
  const shop = config?.shop;
  const phones = shop?.phones ?? [];
  const address = (lang === "kn" ? shop?.addressLinesKn : shop?.addressLines) ?? [];
  // Exact shop pin when known, otherwise the address text.
  const mapQuery =
    shop?.lat != null ? `${shop.lat},${shop.lng}` : encodeURIComponent((shop?.addressLines ?? ["Ranebennur"]).join(", "));

  return (
    <section className="visit" id="visit">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow"><MapPin className="ico" aria-hidden="true" /> {t.navVisit}</span>
          <h2 className="section-title">{t.visitShop}</h2>
          <p className="muted visit__lead">{t.visitLead}</p>
        </div>

        <div className="visit__grid">
          <div className="visit__card">
            <div className="visit__row">
              <span className="visit__icon" aria-hidden="true"><Store size={20} /></span>
              <div>
                <h3>{t.visitAddress}</h3>
                <address>
                  {address.map((l) => (
                    <span key={l}>{l}</span>
                  ))}
                </address>
              </div>
            </div>

            <div className="visit__row">
              <span className="visit__icon" aria-hidden="true"><Clock size={20} /></span>
              <div>
                <h3>{t.visitTimings}</h3>
                <p>{t.visitTimingsText}</p>
              </div>
            </div>

            <div className="visit__row">
              <span className="visit__icon" aria-hidden="true"><Phone size={20} /></span>
              <div>
                <h3>{t.footerContact}</h3>
                {phones.map((n) => (
                  <a key={n} href={`tel:+${n}`} className="visit__phone">
                    {pretty(n)}
                  </a>
                ))}
              </div>
            </div>

            <div className="visit__actions">
              {shop?.mapsUrl && (
                <a className="btn btn--dark" href={shop.mapsUrl} target="_blank" rel="noopener noreferrer">
                  <Navigation className="ico" aria-hidden="true" /> {t.getDirections}
                </a>
              )}
              {phones[0] && (
                <a className="btn btn--whatsapp" href={`https://wa.me/${phones[0]}`} target="_blank" rel="noopener noreferrer">
                  <WhatsAppIcon size={18} /> {t.chatNow}
                </a>
              )}
            </div>
          </div>

          <div className="visit__map">
            <iframe
              title={t.visitShop}
              src={`https://www.google.com/maps?q=${mapQuery}&z=16&output=embed`}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          </div>
        </div>
      </div>
    </section>
  );
}
