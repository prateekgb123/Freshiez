import { Map as MapIcon, Bike, Gift, Clock, MapPin, Banknote, Phone } from "lucide-react";
import { WhatsAppIcon } from "./CartDrawer.jsx";
import { Logo } from "./Header.jsx";

const pretty = (n) => (n?.length === 12 ? `+${n.slice(0, 2)} ${n.slice(2, 7)} ${n.slice(7)}` : n);

export default function Footer({ t, lang, config, onPolicy }) {
  const shop = config?.shop;
  const phones = shop?.phones ?? [];
  const address = lang === "kn" ? shop?.addressLinesKn : shop?.addressLines;
  return (
    <footer className="footer">
      <div className="container footer__grid">
        <div className="footer__brand">
          <Logo light />
          <p>{t.footerTag}</p>
        </div>

        <div className="footer__visit">
          <h4>{t.visitShop}</h4>
          {address && (
            <address className="footer__address">
              {address.map((l) => (
                <span key={l}>{l}</span>
              ))}
            </address>
          )}
          {shop?.mapsUrl && (
            <a className="footer__map" href={shop.mapsUrl} target="_blank" rel="noopener noreferrer">
              <MapIcon className="ico" aria-hidden="true" /> {t.getDirections}
            </a>
          )}
        </div>

        <div>
          <h4>{t.footerInfo}</h4>
          <ul className="footer__info">
            <li><Bike className="ico" aria-hidden="true" /> {t.deliveryBadge}</li>
            <li><Gift className="ico" aria-hidden="true" /> {t.freeDelivery}</li>
            <li><Clock className="ico" aria-hidden="true" /> {t.footerHours}</li>
            <li><MapPin className="ico" aria-hidden="true" /> {t.footerArea}</li>
            <li><Banknote className="ico" aria-hidden="true" /> {t.payNote}</li>
          </ul>
        </div>

        <div>
          <h4>{t.footerContact}</h4>
          {phones.map((n) => (
            <a key={n} className="footer__phone" href={`tel:+${n}`}>
              <Phone className="ico" aria-hidden="true" /> {pretty(n)}
            </a>
          ))}
          {phones[0] && (
            <a className="btn btn--whatsapp" href={`https://wa.me/${phones[0]}`} target="_blank" rel="noopener noreferrer">
              <WhatsAppIcon size={18} /> {t.chatNow}
            </a>
          )}
        </div>
      </div>

      <div className="container footer__bottom">
        <span>© {new Date().getFullYear()} Freshiez · freshiez.in</span>
        <nav className="footer__policies" aria-label="Policies">
          <button onClick={() => onPolicy("refund")}>{t.polRefund}</button>
          <button onClick={() => onPolicy("privacy")}>{t.polPrivacy}</button>
          <button onClick={() => onPolicy("terms")}>{t.polTerms}</button>
        </nav>
        {shop?.fssai && (
          <span>
            {t.fssai}: {shop.fssai}
          </span>
        )}
      </div>
    </footer>
  );
}
