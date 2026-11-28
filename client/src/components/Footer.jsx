import { Logo } from "./Header.jsx";

const pretty = (n) => (n?.length === 12 ? `+${n.slice(0, 2)} ${n.slice(2, 7)} ${n.slice(7)}` : n);

export default function Footer({ t, config }) {
  const number = config?.whatsappNumber;
  return (
    <footer className="footer">
      <div className="container footer__grid">
        <div className="footer__brand">
          <Logo light />
          <p>{t.footerTag}</p>
        </div>

        <div>
          <h4>{t.footerShop}</h4>
          <ul>
            <li>
              <a href="#dry-fruits">{t.navDry}</a>
            </li>
            <li>
              <a href="#fresh-fruits">{t.navFresh}</a>
            </li>
            <li>
              <a href="#wholesale">{t.navWholesale}</a>
            </li>
            <li>
              <a href="#how">{t.navHow}</a>
            </li>
          </ul>
        </div>

        <div>
          <h4>{t.footerInfo}</h4>
          <ul className="footer__info">
            <li>🛵 {t.deliveryBadge}</li>
            <li>🕙 {t.footerHours}</li>
            <li>📍 {t.footerArea}</li>
            <li>💵 {t.payNote}</li>
          </ul>
        </div>

        <div>
          <h4>{t.footerContact}</h4>
          {number && (
            <>
              <p className="footer__phone">{pretty(number)}</p>
              <a className="btn btn--whatsapp" href={`https://wa.me/${number}`} target="_blank" rel="noreferrer">
                {t.chatNow}
              </a>
            </>
          )}
        </div>
      </div>
      <div className="container footer__bottom">
        <span>© {new Date().getFullYear()} Freshiez</span>
        <span>freshiez.in</span>
      </div>
    </footer>
  );
}
