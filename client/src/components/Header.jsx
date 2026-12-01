import { ShoppingCart, MapPin } from "lucide-react";
export function Logo({ light = false }) {
  return (
    <a href="#top" className={`logo ${light ? "logo--light" : ""}`} aria-label="Freshiez home">
      <img src="/logo-mark.svg" alt="" width="38" height="38" />
      <span>
        Fresh<b>iez</b>
      </span>
    </a>
  );
}

function CartIcon() {
  return <ShoppingCart size={20} aria-hidden="true" />;
}

export default function Header({ t, lang, setLang, count, onOpenCart }) {
  return (
    <>
      <header className="nav" id="top">
        <div className="container nav__inner">
          <Logo />
          <nav className="nav__links" aria-label="Sections">
            <a href="#dry-fruits">{t.navDry}</a>
            <a href="#fresh-fruits">{t.navFresh}</a>
            <a href="#how">{t.navHow}</a>
            <a href="#visit"><MapPin className="ico" aria-hidden="true" /> {t.navVisit}</a>
          </nav>
          <div className="nav__actions">
            <a className="nav__visit" href="#visit" aria-label={t.navVisit} title={t.navVisit}>
              <MapPin size={20} aria-hidden="true" />
            </a>
            <div className="lang" role="group" aria-label="Language">
              <button className={lang === "en" ? "is-on" : ""} onClick={() => setLang("en")} aria-pressed={lang === "en"}>
                EN
              </button>
              <button
                className={lang === "kn" ? "is-on" : ""}
                onClick={() => setLang("kn")}
                aria-pressed={lang === "kn"}
                lang="kn"
              >
                ಕನ್ನಡ
              </button>
            </div>
            <button className="nav__cart" onClick={onOpenCart} aria-label={`${t.cart} (${count})`}>
              <CartIcon />
              <span className="nav__cart-label">{t.cart}</span>
              {count > 0 && <span className="badge">{count}</span>}
            </button>
          </div>
        </div>
      </header>
    </>
  );
}
