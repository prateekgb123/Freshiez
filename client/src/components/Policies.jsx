import { X } from "lucide-react";
import { useEffect } from "react";
import { createPortal } from "react-dom";

const pretty = (n) => (n?.length === 12 ? `+${n.slice(0, 2)} ${n.slice(2, 7)} ${n.slice(7)}` : n);

// Short, plain-language policies (English + Kannada).
// Please review these and tell us what to change for your shop.
const POLICIES = {
  en: {
    refund: {
      title: "Refund & Replacement Policy",
      points: [
        "Please check your items when they are delivered.",
        "If any item is damaged, spoiled, short in weight or not what you ordered, tell the delivery person or WhatsApp us within 24 hours with a photo.",
        "We will replace the item, or refund the amount for that item.",
        "Fresh fruits: please report any problem on the day of delivery.",
        "To cancel an order, message us on WhatsApp before it leaves our shop.",
      ],
    },
    privacy: {
      title: "Privacy Policy",
      points: [
        "We ask for your name, phone number, address and (optionally) your map location only to deliver your order.",
        "Your order details are sent to our WhatsApp number. We do not sell or share your details with anyone.",
        "This website remembers your details on your own phone so you don't have to type them again. Clearing your browser data removes them.",
        "When you use “Use my current location”, the map point is used to look up your address through OpenStreetMap.",
      ],
    },
    terms: {
      title: "Terms of Service",
      points: [
        "We deliver only within Ranebennur city.",
        "Prices are per kg and may change with the market. Your final bill is confirmed on WhatsApp.",
        "Payment is by Cash or UPI on delivery.",
        "Delivery is usually within 2–3 hours during order timings (10 AM – 8 PM). If your order can't reach you the same day, our delivery person will call and tell you.",
        "Delivery is free on orders of ₹500 or more; smaller orders have a ₹30 delivery charge.",
        "An order is placed only after you send the order message on WhatsApp and we confirm it.",
      ],
    },
  },
  kn: {
    refund: {
      title: "ಮರುಪಾವತಿ ಮತ್ತು ಬದಲಾವಣೆ ನೀತಿ",
      points: [
        "ಡೆಲಿವರಿ ಆದಾಗ ದಯವಿಟ್ಟು ವಸ್ತುಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.",
        "ಯಾವುದೇ ವಸ್ತು ಹಾಳಾಗಿದ್ದರೆ, ಕೆಟ್ಟಿದ್ದರೆ, ತೂಕ ಕಡಿಮೆ ಇದ್ದರೆ ಅಥವಾ ನೀವು ಆರ್ಡರ್ ಮಾಡಿದ್ದಲ್ಲದಿದ್ದರೆ, ಡೆಲಿವರಿ ವ್ಯಕ್ತಿಗೆ ತಿಳಿಸಿ ಅಥವಾ 24 ಗಂಟೆಯೊಳಗೆ ಫೋಟೋದೊಂದಿಗೆ ವಾಟ್ಸಾಪ್ ಮಾಡಿ.",
        "ನಾವು ಆ ವಸ್ತುವನ್ನು ಬದಲಾಯಿಸುತ್ತೇವೆ ಅಥವಾ ಆ ವಸ್ತುವಿನ ಹಣ ಹಿಂತಿರುಗಿಸುತ್ತೇವೆ.",
        "ತಾಜಾ ಹಣ್ಣುಗಳು: ಯಾವುದೇ ಸಮಸ್ಯೆಯನ್ನು ಡೆಲಿವರಿ ದಿನವೇ ತಿಳಿಸಿ.",
        "ಆರ್ಡರ್ ರದ್ದು ಮಾಡಲು, ಅದು ನಮ್ಮ ಅಂಗಡಿಯಿಂದ ಹೊರಡುವ ಮೊದಲು ವಾಟ್ಸಾಪ್‌ನಲ್ಲಿ ತಿಳಿಸಿ.",
      ],
    },
    privacy: {
      title: "ಗೌಪ್ಯತಾ ನೀತಿ",
      points: [
        "ನಿಮ್ಮ ಆರ್ಡರ್ ತಲುಪಿಸಲು ಮಾತ್ರ ನಿಮ್ಮ ಹೆಸರು, ಫೋನ್ ಸಂಖ್ಯೆ, ವಿಳಾಸ ಮತ್ತು (ಬೇಕಿದ್ದರೆ) ನಕ್ಷೆಯ ಸ್ಥಳ ಕೇಳುತ್ತೇವೆ.",
        "ನಿಮ್ಮ ಆರ್ಡರ್ ವಿವರಗಳು ನಮ್ಮ ವಾಟ್ಸಾಪ್ ಸಂಖ್ಯೆಗೆ ಬರುತ್ತವೆ. ನಿಮ್ಮ ವಿವರಗಳನ್ನು ಯಾರಿಗೂ ಮಾರುವುದಿಲ್ಲ ಅಥವಾ ಹಂಚುವುದಿಲ್ಲ.",
        "ಮತ್ತೆ ಟೈಪ್ ಮಾಡಬೇಕಿಲ್ಲದಂತೆ ಈ ವೆಬ್‌ಸೈಟ್ ನಿಮ್ಮ ವಿವರಗಳನ್ನು ನಿಮ್ಮ ಫೋನ್‌ನಲ್ಲೇ ನೆನಪಿಟ್ಟುಕೊಳ್ಳುತ್ತದೆ. ಬ್ರೌಸರ್ ಡೇಟಾ ಅಳಿಸಿದರೆ ಅವು ಹೋಗುತ್ತವೆ.",
        "“ನನ್ನ ಈಗಿನ ಸ್ಥಳ ಬಳಸಿ” ಬಳಸಿದಾಗ, ನಿಮ್ಮ ವಿಳಾಸ ಹುಡುಕಲು ನಕ್ಷೆಯ ಸ್ಥಳವನ್ನು OpenStreetMap ಮೂಲಕ ಬಳಸಲಾಗುತ್ತದೆ.",
      ],
    },
    terms: {
      title: "ಸೇವಾ ನಿಯಮಗಳು",
      points: [
        "ನಾವು ರಾಣೇಬೆನ್ನೂರು ನಗರದೊಳಗೆ ಮಾತ್ರ ತಲುಪಿಸುತ್ತೇವೆ.",
        "ಬೆಲೆಗಳು ಪ್ರತಿ ಕೆಜಿಗೆ ಮತ್ತು ಮಾರುಕಟ್ಟೆಗೆ ತಕ್ಕಂತೆ ಬದಲಾಗಬಹುದು. ಅಂತಿಮ ಬಿಲ್ ವಾಟ್ಸಾಪ್‌ನಲ್ಲಿ ತಿಳಿಸಲಾಗುವುದು.",
        "ಪಾವತಿ ಡೆಲಿವರಿ ವೇಳೆ ನಗದು ಅಥವಾ ಯುಪಿಐ ಮೂಲಕ.",
        "ಆರ್ಡರ್ ಸಮಯದಲ್ಲಿ (ಬೆಳಿಗ್ಗೆ 10 – ರಾತ್ರಿ 8) ಸಾಮಾನ್ಯವಾಗಿ 2–3 ಗಂಟೆಯೊಳಗೆ ಡೆಲಿವರಿ. ಅದೇ ದಿನ ತಲುಪಿಸಲು ಆಗದಿದ್ದರೆ, ನಮ್ಮ ಡೆಲಿವರಿ ವ್ಯಕ್ತಿ ನಿಮಗೆ ಕರೆ ಮಾಡಿ ತಿಳಿಸುತ್ತಾರೆ.",
        "₹500 ಅಥವಾ ಹೆಚ್ಚಿನ ಆರ್ಡರ್‌ಗೆ ಉಚಿತ ಡೆಲಿವರಿ; ಅದಕ್ಕಿಂತ ಕಡಿಮೆ ಆರ್ಡರ್‌ಗೆ ₹30 ಡೆಲಿವರಿ ಶುಲ್ಕ.",
        "ನೀವು ವಾಟ್ಸಾಪ್‌ನಲ್ಲಿ ಆರ್ಡರ್ ಸಂದೇಶ ಕಳುಹಿಸಿ ನಾವು ದೃಢೀಕರಿಸಿದ ನಂತರವೇ ಆರ್ಡರ್ ಆಗುತ್ತದೆ.",
      ],
    },
  },
};

export default function Policies({ which, onClose, t, lang, config }) {
  useEffect(() => {
    if (!which) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [which, onClose]);

  if (!which) return null;
  const p = POLICIES[lang]?.[which] ?? POLICIES.en[which];
  const phones = config?.shop?.phones ?? [];

  return createPortal(
    <div className="overlay" onClick={onClose}>
      <aside className="drawer policy" role="dialog" aria-modal="true" aria-label={p.title} onClick={(e) => e.stopPropagation()}>
        <div className="drawer__head">
          <span className="drawer__spacer" />
          <h2>{p.title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="drawer__body">
          <ul className="policy__list">
            {p.points.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
          {phones.length > 0 && (
            <p className="policy__contact">
              {t.footerContact}: {phones.map(pretty).join(" · ")}
            </p>
          )}
        </div>
      </aside>
    </div>,
    document.body
  );
}
