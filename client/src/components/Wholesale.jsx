import { Percent, Truck, Handshake, Package } from "lucide-react";
const ICONS = [Truck, Handshake, Package];

export default function Wholesale({ t }) {
  return (
    <section className="ws" id="wholesale">
      <div className="container">
        <div className="ws__box">
          <div className="ws__text">
            <span className="eyebrow eyebrow--light"><Percent className="ico" aria-hidden="true" /> {t.wholesaleBadge}</span>
            <h2>{t.wsTitle}</h2>
            <p>{t.wsText}</p>
            <p className="ws__bulk">{t.wsBulk}</p>
          </div>
          <ul className="ws__points">
            {t.wsPoints.map((p, i) => (
              <li key={p}>
                <span className="ws__icon" aria-hidden="true">
                  {(() => { const Icon = ICONS[i]; return <Icon size={20} />; })()}
                </span>
                {p}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
