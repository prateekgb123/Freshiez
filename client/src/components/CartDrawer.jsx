import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import QtyStepper from "./QtyStepper.jsx";
import { formatPrice } from "./ProductGrid.jsx";
import LocationPicker from "./LocationPicker.jsx";

const EMPTY = { name: "", phone: "", addressType: "home", address: "", landmark: "", pincode: "", location: null };

// True outside order hours (Indian time), e.g. before 10 AM or after 8 PM.
export function isClosedNow(hours) {
  if (!hours) return false;
  const h = Number(
    new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }).format(new Date())
  );
  return h < hours.open || h >= hours.close;
}

export default function CartDrawer({ open, onClose, t, lang, config, cart, q, setQty, clearCart }) {
  const [view, setView] = useState("cart"); // cart | details | done
  const [form, setForm] = useState(() => {
    try {
      return { ...EMPTY, ...JSON.parse(localStorage.getItem("fz-customer")) };
    } catch {
      return EMPTY;
    }
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  // Lock page scroll + close on Escape while open.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open && view === "done") setView("cart");
  }, [open, view]);

  if (!open) return null;

  const products = config?.products ?? [];
  const lines = Object.entries(cart)
    .map(([id, qty]) => ({ p: products.find((x) => x.id === id), qty }))
    .filter((l) => l.p);
  const allPriced = lines.every((l) => l.p.pricePerKg != null);
  const total = lines.reduce((s, l) => s + (l.p.pricePerKg ?? 0) * l.qty, 0);
  const pincodes = config?.delivery?.pincodes ?? [];
  const city = lang === "kn" ? config?.delivery?.cityKn : config?.delivery?.city;

  const update = (field) => (e) => {
    const value = e.target.value;
    setForm((f) => ({ ...f, [field]: value }));
    if (errors[field]) setErrors((er) => ({ ...er, [field]: undefined }));
  };

  const validate = () => {
    const er = {};
    if (form.name.trim().length < 2) er.name = true;
    if (!/^[6-9]\d{9}$/.test(form.phone.replace(/\D/g, ""))) er.phone = true;
    if (form.address.trim().length < 10) er.address = true;
    if (!pincodes.includes(form.pincode.trim())) er.pincode = true;
    return er;
  };

  const submit = async (e) => {
    e.preventDefault();
    const er = validate();
    setErrors(er);
    if (Object.keys(er).length) {
      document.querySelector(`[name="${Object.keys(er)[0]}"]`)?.focus();
      return;
    }
    setSubmitting(true);
    // Open the tab now (inside the click) so pop-up blockers allow it.
    const waTab = window.open("", "_blank");
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: lines.map((l) => ({ id: l.p.id, qty: l.qty })),
          customer: { ...form, phone: form.phone.replace(/\D/g, "") },
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        waTab?.close();
        setErrors(data.errors ? Object.fromEntries(Object.keys(data.errors).map((k) => [k, true])) : { network: true });
        return;
      }
      localStorage.setItem("fz-customer", JSON.stringify(form));
      if (waTab) waTab.location.href = data.whatsappUrl;
      else window.location.href = data.whatsappUrl;
      setResult(data);
      clearCart();
      setView("done");
    } catch {
      waTab?.close();
      setErrors({ network: true });
    } finally {
      setSubmitting(false);
    }
  };

  const title = view === "details" ? t.detailsTitle : view === "done" ? t.successTitle : t.yourCart;

  return createPortal(
    <div className="overlay" onClick={onClose}>
      <aside
        className="drawer"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="drawer__head">
          {view === "details" ? (
            <button className="icon-btn" onClick={() => setView("cart")} aria-label={t.back}>
              ←
            </button>
          ) : (
            <span className="drawer__spacer" />
          )}
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        {view === "cart" && (
          <>
            <div className="drawer__body">
              {lines.length === 0 ? (
                <div className="empty">
                  <img src="/logo-mark.svg" alt="" width="64" height="64" />
                  <p>{t.emptyCart}</p>
                </div>
              ) : (
                <ul className="lines">
                  {lines.map(({ p, qty }) => (
                    <li key={p.id} className="line">
                      <img src={p.image} alt="" width="64" height="64" />
                      <div className="line__info">
                        <strong>{lang === "kn" ? p.nameKn : p.name}</strong>
                        <span className="muted">
                          {p.pricePerKg == null
                            ? t.priceSoon
                            : `${formatPrice(p.pricePerKg)} ${t.perKg} · ${formatPrice(p.pricePerKg * qty)}`}
                        </span>
                        <QtyStepper value={qty} q={q} onChange={(v) => setQty(p.id, v)} removeLabel={t.remove} unit={t.kg} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {lines.length > 0 && (
              <div className="drawer__foot">
                <div className="total">
                  <span>{t.total}</span>
                  <strong>{allPriced ? formatPrice(total) : t.toConfirm}</strong>
                </div>
                {!allPriced && <p className="muted small">{t.priceNote}</p>}
                <button className="btn btn--primary btn--block btn--lg" onClick={() => setView("details")}>
                  {t.checkout} →
                </button>
              </div>
            )}
          </>
        )}

        {view === "details" && (
          <form className="form" onSubmit={submit} noValidate>
            <div className="drawer__body">
              <Field label={t.name} error={errors.name && t.errors.name}>
                <input name="name" autoComplete="name" value={form.name} onChange={update("name")} />
              </Field>

              <Field label={t.phone} error={errors.phone && t.errors.phone}>
                <div className="input-prefix">
                  <span>+91</span>
                  <input
                    name="phone"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    maxLength={10}
                    value={form.phone}
                    onChange={(e) => update("phone")({ target: { value: e.target.value.replace(/\D/g, "") } })}
                  />
                </div>
              </Field>

              <fieldset className="field">
                <legend className="field__label">{t.addressType}</legend>
                <div className="segmented">
                  {["home", "office"].map((type) => (
                    <label key={type} className={form.addressType === type ? "is-on" : ""}>
                      <input
                        type="radio"
                        name="addressType"
                        value={type}
                        checked={form.addressType === type}
                        onChange={update("addressType")}
                      />
                      {type === "home" ? "🏠" : "🏢"} {t[type]}
                    </label>
                  ))}
                </div>
              </fieldset>

              <Field label={t.address} error={errors.address && t.errors.address}>
                <textarea
                  name="address"
                  rows={3}
                  autoComplete="street-address"
                  value={form.address}
                  onChange={update("address")}
                />
              </Field>

              <div className="field">
                <span className="field__label">
                  {t.locLabel} <span className="muted">({t.optional})</span>
                </span>
                <LocationPicker
                  t={t}
                  value={form.location}
                  onChange={(location) => setForm((f) => ({ ...f, location }))}
                />
              </div>

              <Field label={t.landmark}>
                <input name="landmark" value={form.landmark} onChange={update("landmark")} />
              </Field>

              <div className="field-row">
                <Field label={t.city}>
                  <input value={city ?? "Ranebennur"} readOnly className="is-readonly" />
                </Field>
                <Field label={t.pincode} error={errors.pincode && t.errors.pincode}>
                  <input
                    name="pincode"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder={pincodes[0]}
                    autoComplete="postal-code"
                    value={form.pincode}
                    onChange={(e) => update("pincode")({ target: { value: e.target.value.replace(/\D/g, "") } })}
                  />
                </Field>
              </div>

              {isClosedNow(config?.orderHours) && <p className="notice notice--info">🕙 {t.closedNote}</p>}
              <p className="notice">💵 {t.payNote}</p>
              {(errors.network || errors.items) && (
                <p className="notice notice--error">{errors.items ? t.errors.items : t.errors.network}</p>
              )}
            </div>
            <div className="drawer__foot">
              <div className="total">
                <span>{t.total}</span>
                <strong>{allPriced ? formatPrice(total) : t.toConfirm}</strong>
              </div>
              <button className="btn btn--whatsapp btn--block btn--lg" type="submit" disabled={submitting}>
                <WhatsAppIcon /> {submitting ? t.placing : t.placeOrder}
              </button>
            </div>
          </form>
        )}

        {view === "done" && result && (
          <div className="drawer__body done">
            <div className="done__check" aria-hidden="true">
              ✓
            </div>
            <p>{t.successText}</p>
            <p className="done__id">
              {t.orderId}: <strong>{result.orderId}</strong>
            </p>
            <a className="btn btn--whatsapp btn--block" href={result.whatsappUrl} target="_blank" rel="noreferrer">
              <WhatsAppIcon /> {t.openWhatsApp}
            </a>
            <button className="btn btn--ghost btn--block" onClick={onClose}>
              {t.continueShopping}
            </button>
          </div>
        )}
      </aside>
    </div>,
    document.body
  );
}

function Field({ label, error, children }) {
  return (
    <label className={`field ${error ? "has-error" : ""}`}>
      <span className="field__label">{label}</span>
      {children}
      {error && <span className="field__error">{error}</span>}
    </label>
  );
}

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12.04 2a9.9 9.9 0 0 0-8.5 15l-1.4 5 5.1-1.3A9.9 9.9 0 1 0 12.04 2Zm0 18.1a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3a8.2 8.2 0 1 1 6.9 3.8Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2c0 1.3.9 2.5 1 2.7.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z"
      />
    </svg>
  );
}
