import { ShoppingBasket, ClipboardPen, MessageCircle } from "lucide-react";
const ICONS = [ShoppingBasket, ClipboardPen, MessageCircle];

export default function HowItWorks({ t }) {
  return (
    <section className="how" id="how">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow">01 · 02 · 03</span>
          <h2 className="section-title">{t.howTitle}</h2>
        </div>
        <ol className="how__list">
          {t.how.map(([title, text], i) => (
            <li key={i} className="how__item">
              <div className="how__top">
                <span className="how__num">{String(i + 1).padStart(2, "0")}</span>
                <span className="how__icon" aria-hidden="true">
                  {(() => { const Icon = ICONS[i]; return <Icon size={22} />; })()}
                </span>
              </div>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
