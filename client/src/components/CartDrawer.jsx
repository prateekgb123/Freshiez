import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import QtyStepper from "./QtyStepper.jsx";
import { formatPrice, lineAmount, rateFor } from "./ProductGrid.jsx";
import LocationPicker from "./LocationPicker.jsx";
import { googleReverseGeocode } from "../googleMaps.js";
import { asapStatus, clearPending, deliveryCharge, deliverySlots, hourLabel, readPending, savePending } from "../timing.js";

const EMPTY = {
  name: "",
  phone: "",
  altPhone: "",
  addressType: "home",
  pincode: "",
  house: "", // flat / house no., building, shop name
  area: "", // area, street, colony
  landmark: "",
  location: null,
  when: { type: "asap" },
};

const STEPS = ["cart", "details", "send", "done"];

// Turn a map point into address parts: Google (if a key is set), else OpenStreetMap.
async function reverseGeocode(loc, googleKey) {
  if (googleKey) {
    try {
      const found = await googleReverseGeocode(googleKey, loc);
      if (found.area || found.pincode) return found;
    } catch {
      /* fall back to OpenStreetMap below */
    }
  }
  return osmReverseGeocode(loc);
}

async function osmReverseGeocode({ lat, lng }) {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1&accept-language=en`;
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error("geocode failed");
  const a = (await res.json()).address || {};
  const locality = a.neighbourhood || a.suburb || a.quarter || a.residential || a.hamlet || a.village || "";
  // "SH57" / "NH48" style codes read better as "State Highway 57" etc.
  const road = String(a.road || "")
    .replace(/^SH\s?(\d+)$/i, "State Highway $1")
    .replace(/^NH\s?(\d+)$/i, "National Highway $1");
  const place = a.amenity || a.shop || a.building || a.tourism || a.office || "";
  return {
    house: a.house_number || "",
    area: [road, locality].filter(Boolean).join(", "),
    landmark: place ? `Near ${place}` : "",
    pincode: String(a.postcode || "").replace(/\D/g, "").slice(0, 6),
  };
}

const prettyPhone = (n) => (n?.length === 12 ? `+${n.slice(0, 2)} ${n.slice(2, 7)} ${n.slice(7)}` : n);

function loadCustomer() {
  try {
    const saved = { ...EMPTY, ...JSON.parse(localStorage.getItem("fz-customer")) };
    if (saved.addressType !== "shop") saved.addressType = "home"; // old saved value "office"
    if (saved.address && !saved.area) saved.area = saved.address; // old single address box
    delete saved.address;
    saved.when = { type: "asap" }; // delivery time is chosen fresh every order
    return saved;
  } catch {
    return EMPTY;
  }
}

export default function CartDrawer({ open, onClose, t, lang, config, cart, q, setQty, clearCart }) {
  const [view, setView] = useState("cart"); // cart | details | send | done
  const [form, setForm] = useState(loadCustomer);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null); // { orderId, whatsappUrl }
  const [opened, setOpened] = useState(false); // customer tapped "Open WhatsApp"
  const [geo, setGeo] = useState(""); // "" | loading | done | fail
  const autoFilled = useRef({}); // values we filled in, so we never overwrite the customer's own typing
  const geoSeq = useRef(0);

  // ---------- Phone "Back" button support (#6) ----------
  // Each step is a browser-history entry, so Back goes to the previous step
  // and finally closes the popup instead of leaving the website.
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const pending = readPending();
    const first = pending ? "send" : "cart";
    if (pending) {
      setResult(pending);
      setOpened(true);
    }
    setView(first);
    history.pushState({ fz: first, depth: 1 }, "");
    const onPop = (e) => {
      const s = e.state?.fz;
      if (!s) closeRef.current();
      else setView(s);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [open]);

  const go = (next) => {
    const cur = history.state?.fz ? history.state : null;
    if (next === "details") {
      history.pushState({ fz: "details", depth: (cur?.depth || 1) + 1 }, "");
      setView("details");
    } else if (next === "cart" && cur?.fz === "details") {
      history.back(); // popstate shows the cart
    } else {
      history.replaceState({ fz: next, depth: cur?.depth || 1 }, "");
      setView(next);
    }
  };

  const close = () => {
    const depth = history.state?.fz ? history.state.depth : 0;
    if (depth) history.go(-depth); // popstate (with no state) closes the popup
    else onClose();
  };

  // Lock page scroll + close on Escape while open.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const fillFromLocation = async (loc) => {
    if (!loc) return setGeo("");
    const seq = ++geoSeq.current;
    setGeo("loading");
    try {
      const found = await reverseGeocode(loc, config?.googleMapsKey);
      if (seq !== geoSeq.current) return; // a newer pin was placed meanwhile
      setForm((f) => {
        const next = { ...f };
        for (const key of ["pincode", "area", "house", "landmark"]) {
          const v = found[key];
          if (v && (!f[key] || f[key] === autoFilled.current[key])) {
            next[key] = v;
            autoFilled.current[key] = v;
          }
        }
        return next;
      });
      setErrors((er) => ({ ...er, pincode: undefined, area: undefined, house: undefined }));
      setGeo(found.area || found.pincode ? "done" : "fail");
    } catch {
      if (seq === geoSeq.current) setGeo("fail");
    }
  };

  if (!open) return null;

  // ---------- Cart maths ----------
  const products = config?.products ?? [];
  const lines = Object.entries(cart)
    .map(([id, qty]) => ({ p: products.find((x) => x.id === id), qty }))
    .filter((l) => l.p && l.p.inStock !== false)
    .map((l) => ({ ...l, rate: l.p.pricePerKg == null ? null : rateFor(l.p, l.qty) }));
  const allPriced = lines.length > 0 && lines.every((l) => l.rate != null);
  const subtotal = lines.reduce((s, l) => s + (l.rate == null ? 0 : lineAmount(l.rate, l.qty)), 0);
  const totalKg = lines.reduce((s, l) => s + l.qty, 0);
  const delivery = config?.delivery ?? {};
  const charge = allPriced ? deliveryCharge(delivery, subtotal) : null;
  const total = subtotal + (charge || 0);
  // How much more to add for free delivery (shown as a hint in the cart).
  const toFree = charge > 0 && delivery.freeAbove != null ? delivery.freeAbove - subtotal : 0;
  const pincodes = delivery.pincodes ?? [];
  const city = lang === "kn" ? delivery.cityKn : delivery.city;
  const phones = config?.shop?.phones ?? [];
  const status = asapStatus(config);
  const slots = deliverySlots(config);

  const update = (field) => (e) => {
    const value = e.target.value;
    setForm((f) => ({ ...f, [field]: value }));
    if (errors[field]) setErrors((er) => ({ ...er, [field]: undefined }));
  };
  const digits = (field) => (e) => update(field)({ target: { value: e.target.value.replace(/\D/g, "") } });

  const setWhen = (when) => {
    setForm((f) => ({ ...f, when }));
    if (errors.when) setErrors((er) => ({ ...er, when: undefined }));
  };

  const validate = () => {
    const er = {};
    if (form.name.trim().length < 2) er.name = true;
    if (!/^[6-9]\d{9}$/.test(form.phone)) er.phone = true;
    if (form.altPhone && !/^[6-9]\d{9}$/.test(form.altPhone)) er.altPhone = true;
    if (form.house.trim().length < 1) er.house = true;
    if (form.area.trim().length < 3) er.area = true;
    if (!pincodes.includes(form.pincode.trim())) er.pincode = true;
    if (form.when.type === "slot" && form.when.hour == null) er.when = true;
    return er;
  };

  // Build the order on the server, then show the "Send on WhatsApp" step.
  const submit = async (e) => {
    e.preventDefault();
    const er = validate();
    setErrors(er);
    if (Object.keys(er).length) {
      const first = Object.keys(er)[0];
      document.querySelector(`[name="${first}"]`)?.focus();
      document.querySelector(`[data-field="${first}"]`)?.scrollIntoView({ block: "center" });
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: lines.map((l) => ({ id: l.p.id, qty: l.qty })), customer: form }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErrors(data.errors ? Object.fromEntries(Object.keys(data.errors).map((k) => [k, true])) : { network: true });
        return;
      }
      const { when, ...keep } = form; // remember details for next time (not the delivery time)
      localStorage.setItem("fz-customer", JSON.stringify(keep));
      const slotText =
        form.when.type === "slot"
          ? `${t[form.when.day]}, ${hourLabel(form.when.hour)} – ${hourLabel(form.when.hour + 1)}`
          : null;
      const pending = { orderId: data.orderId, whatsappUrl: data.whatsappUrl, slotText };
      savePending(pending);
      setResult(pending);
      setOpened(false);
      go("send");
    } catch {
      setErrors({ network: true });
    } finally {
      setSubmitting(false);
    }
  };

  // Customer confirms they pressed Send in WhatsApp (#2).
  const confirmSent = () => {
    clearPending();
    clearCart();
    go("done");
  };

  const changeOrder = () => {
    clearPending();
    setResult(null);
    history.replaceState({ fz: "details", depth: history.state?.depth || 1 }, "");
    setView("details");
  };

  const titles = { cart: t.yourCart, details: t.detailsTitle, send: t.sendTitle, done: t.steps[3] };
  const at = STEPS.indexOf(view);

  return createPortal(
    <div className="overlay" onClick={close}>
      <aside
        className="drawer"
        role="dialog"
        aria-modal="true"
        aria-label={titles[view]}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="drawer__head">
          {view === "details" ? (
            <button className="icon-btn" onClick={() => go("cart")} aria-label={t.back}>
              ←
            </button>
          ) : (
            <span className="drawer__spacer" />
          )}
          <h2>{titles[view]}</h2>
          <button className="icon-btn" onClick={close} aria-label="Close">
            ✕
          </button>
        </div>

        {(lines.length > 0 || view === "send" || view === "done") && (
          <ol className="steps" aria-label="Order steps">
            {t.steps.map((s, i) => (
              <li key={s} className={i < at ? "is-done" : i === at ? "is-on" : ""}>
                {i === 0 && view === "details" ? (
                  // Tapping "Cart" goes back to change items / quantities.
                  <button type="button" className="steps__back" onClick={() => go("cart")}>
                    <span>✓</span> {s}
                  </button>
                ) : (
                  <>
                    <span>{i < at ? "✓" : i + 1}</span> {s}
                  </>
                )}
              </li>
            ))}
          </ol>
        )}

        {/* ---------------- 1. CART ---------------- */}
        {view === "cart" && (
          <>
            <div className="drawer__body">
              {lines.length === 0 ? (
                <div className="empty">
                  <img src="/logo-mark.svg" alt="" width="64" height="64" />
                  <p>{t.emptyCart}</p>
                </div>
              ) : (
                <>
                  <ul className="lines">
                    {lines.map(({ p, qty, rate }) => (
                      <li key={p.id} className="line">
                        <img src={p.image} alt="" width="76" height="76" />
                        <div className="line__info">
                          <div className="line__top">
                            <strong>{lang === "kn" ? p.nameKn : p.name}</strong>
                            <button
                              type="button"
                              className="line__remove"
                              onClick={() => setQty(p.id, null)}
                              aria-label={t.remove}
                              title={t.remove}
                            >
                              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                                <path fill="currentColor" d="M9 3h6l1 2h4v2H4V5h4l1-2Zm-3 6h12l-1 12H7L6 9Z" />
                              </svg>
                            </button>
                          </div>
                          <span className="line__price">
                            {rate == null ? (
                              t.priceSoon
                            ) : (
                              <>
                                {formatPrice(rate)} {t.perKg} · <b>{formatPrice(lineAmount(rate, qty))}</b>
                                {rate < p.pricePerKg && <span className="card__saved"> ({t.bulkApplied})</span>}
                              </>
                            )}
                          </span>
                          <QtyStepper
                            value={qty}
                            q={q}
                            onChange={(v) => setQty(p.id, v)}
                            removeLabel={t.remove}
                            unit={t.kg}
                            label={t.qty}
                            t={t}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                  <p className="qty-hint">✏️ {t.qtyHint}</p>
                </>
              )}
            </div>
            {lines.length > 0 && (
              <div className="drawer__foot">
                <dl className="summary">
                  <div>
                    <dt>
                      {t.itemsLabel} ({lines.length}) · {totalKg} {t.kg}
                    </dt>
                    <dd>{allPriced ? formatPrice(subtotal) : t.toConfirm}</dd>
                  </div>
                  {charge != null && (
                    <div>
                      <dt>{t.deliveryLabel}</dt>
                      <dd className={charge === 0 ? "is-free" : ""}>{charge === 0 ? t.free : formatPrice(charge)}</dd>
                    </div>
                  )}
                  <div className="summary__total">
                    <dt>{t.total}</dt>
                    <dd>{allPriced ? formatPrice(total) : t.toConfirm}</dd>
                  </div>
                </dl>
                {toFree > 0 && (
                  <p className="free-hint">
                    🛵 {t.freeHint.replace("{n}", formatPrice(toFree)).replace("{min}", formatPrice(delivery.freeAbove))}
                  </p>
                )}
                {charge === 0 && delivery.freeAbove != null && <p className="free-hint free-hint--ok">🎉 {t.freeOk}</p>}
                <button className="btn btn--dark btn--block btn--lg" onClick={() => go("details")}>
                  {t.checkout} →
                </button>
              </div>
            )}
          </>
        )}

        {/* ---------------- 2. DETAILS ---------------- */}
        {view === "details" && (
          <form className="form" onSubmit={submit} noValidate>
            <div className="drawer__body">
              <div className="order-strip">
                <div className="order-strip__thumbs" aria-hidden="true">
                  {lines.slice(0, 3).map(({ p }) => (
                    <img key={p.id} src={p.image} alt="" width="36" height="36" />
                  ))}
                </div>
                <div className="order-strip__info">
                  <strong>
                    {lines.length} {lines.length === 1 ? t.item : t.items}
                  </strong>
                  <span>
                    {totalKg} {t.kg} · {allPriced ? formatPrice(total) : t.toConfirm}
                  </span>
                </div>
                <button type="button" className="order-strip__edit" onClick={() => go("cart")}>
                  ✏️ {t.editCart}
                </button>
              </div>

              <h4 className="form-section">👤 {t.secContact}</h4>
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
                    onChange={digits("phone")}
                  />
                </div>
              </Field>

              <Field label={t.altPhone} error={errors.altPhone && t.errors.phone}>
                <div className="input-prefix">
                  <span>+91</span>
                  <input
                    name="altPhone"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder={t.altPhonePh}
                    value={form.altPhone}
                    onChange={digits("altPhone")}
                  />
                </div>
              </Field>

              <h4 className="form-section">📍 {t.secAddress}</h4>

              <div className="field">
                <LocationPicker
                  t={t}
                  googleKey={config?.googleMapsKey}
                  value={form.location}
                  onChange={(location) => {
                    setForm((f) => ({ ...f, location }));
                    fillFromLocation(location);
                  }}
                />
                {geo && <p className={`geo-note geo-note--${geo}`}>{t[`geo_${geo}`]}</p>}
              </div>

              <div className="field-row">
                <Field label={t.pincode} error={errors.pincode && t.errors.pincode}>
                  <input
                    name="pincode"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder={pincodes[0]}
                    autoComplete="postal-code"
                    value={form.pincode}
                    onChange={digits("pincode")}
                  />
                </Field>
                <Field label={t.city}>
                  <input value={city ?? "Ranebennur"} readOnly className="is-readonly" />
                </Field>
              </div>

              <Field label={t.house} error={errors.house && t.errors.house}>
                <input
                  name="house"
                  autoComplete="address-line1"
                  placeholder={t.housePh}
                  value={form.house}
                  onChange={update("house")}
                />
              </Field>

              <Field label={t.area} error={errors.area && t.errors.area}>
                <input
                  name="area"
                  autoComplete="address-line2"
                  placeholder={t.areaPh}
                  value={form.area}
                  onChange={update("area")}
                />
              </Field>

              <Field label={t.landmark}>
                <input name="landmark" placeholder={t.landmarkPh} value={form.landmark} onChange={update("landmark")} />
              </Field>

              <fieldset className="field">
                <legend className="field__label">{t.addressType}</legend>
                <div className="segmented">
                  {["home", "shop"].map((type) => (
                    <label key={type} className={form.addressType === type ? "is-on" : ""}>
                      <input
                        type="radio"
                        name="addressType"
                        value={type}
                        checked={form.addressType === type}
                        onChange={update("addressType")}
                      />
                      {type === "home" ? "🏠" : "🏪"} {t[type]}
                    </label>
                  ))}
                </div>
              </fieldset>

              {/* Delivery time (#14) */}
              <h4 className="form-section">🕙 {t.secWhen}</h4>
              <fieldset className="field" data-field="when">
                <div className="segmented">
                  <label className={form.when.type === "asap" ? "is-on" : ""}>
                    <input type="radio" name="whenType" checked={form.when.type === "asap"} onChange={() => setWhen({ type: "asap" })} />
                    ⚡ {t.whenAsap}
                  </label>
                  <label className={form.when.type === "slot" ? "is-on" : ""}>
                    <input
                      type="radio"
                      name="whenType"
                      checked={form.when.type === "slot"}
                      onChange={() => setWhen({ type: "slot", day: slots.today.length ? "today" : "tomorrow", hour: null })}
                    />
                    📅 {t.whenSlot}
                  </label>
                </div>

                {form.when.type === "asap" && (
                  <p className={`when-note when-note--${status}`}>
                    {status === "holiday"
                      ? (lang === "kn" ? config?.holiday?.noteKn : config?.holiday?.note) || t.when_holiday
                      : t[`when_${status}`]}
                  </p>
                )}

                {form.when.type === "slot" && (
                  <div className="slots">
                    <div className="slots__days">
                      {["today", "tomorrow"].map((d) => (
                        <button
                          key={d}
                          type="button"
                          className={`chip-btn ${form.when.day === d ? "is-on" : ""}`}
                          disabled={slots[d].length === 0}
                          onClick={() => setWhen({ type: "slot", day: d, hour: null })}
                        >
                          {t[d]}
                        </button>
                      ))}
                    </div>
                    <div className="slots__grid">
                      {slots[form.when.day].map((h) => (
                        <button
                          key={h}
                          type="button"
                          className={`slot ${form.when.hour === h ? "is-on" : ""}`}
                          onClick={() => setWhen({ ...form.when, hour: h })}
                        >
                          {hourLabel(h)} – {hourLabel(h + 1)}
                        </button>
                      ))}
                    </div>
                    {errors.when && <span className="field__error">{t.errors.when}</span>}
                  </div>
                )}
              </fieldset>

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

        {/* ---------------- 3. SEND ON WHATSAPP (#2, #3) ---------------- */}
        {view === "send" && result && (
          <>
            <div className="drawer__body send">
              <div className="send__icon" aria-hidden="true">
                <WhatsAppIcon size={40} />
              </div>
              <h3 className="send__title">{t.sendHeading}</h3>
              <ol className="send__steps">
                <li className={opened ? "is-done" : "is-on"}>
                  <span>{opened ? "✓" : "1"}</span> {t.sendStep1}
                </li>
                <li className={opened ? "is-on" : ""}>
                  <span>2</span> {t.sendStep2}
                </li>
                <li>
                  <span>3</span> {t.sendStep3}
                </li>
              </ol>
              {/* A real link the customer taps: works inside Instagram/Facebook too. */}
              <a
                className="btn btn--whatsapp btn--block btn--lg"
                href={result.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setOpened(true)}
              >
                <WhatsAppIcon /> {opened ? t.openWhatsAppAgain : t.openWhatsApp}
              </a>
              <p className="send__id">
                {t.orderId}: <strong>{result.orderId}</strong>
              </p>
              <p className="send__help">
                {t.sendTrouble}{" "}
                {phones[0] && (
                  <a href={`tel:+${phones[0]}`} className="link-btn link-btn--green">
                    {prettyPhone(phones[0])}
                  </a>
                )}
              </p>
            </div>
            <div className="drawer__foot">
              <button className={`btn btn--block btn--lg ${opened ? "btn--dark" : "btn--outline"}`} onClick={confirmSent}>
                ✅ {t.iSentIt}
              </button>
              <button type="button" className="link-btn link-btn--muted" onClick={changeOrder}>
                ← {t.changeOrder}
              </button>
            </div>
          </>
        )}

        {/* ---------------- 4. DONE ---------------- */}
        {view === "done" && (
          <div className="drawer__body done">
            <div className="done__check" aria-hidden="true">
              ✓
            </div>
            <h3 className="done__title">{t.successTitle}</h3>
            <p className="done__text">
              {result?.slotText
                ? t.successSlot.replace("{when}", result.slotText)
                : status === "open"
                  ? t.successText
                  : t[`when_${status}`]}
            </p>
            {result && (
              <p className="done__id">
                {t.orderId}: <strong>{result.orderId}</strong>
              </p>
            )}
            {phones.length > 0 && (
              <div className="done__help">
                <p>{t.lateText}</p>
                {phones.map((n) => (
                  <strong key={n} className="done__phone">
                    {prettyPhone(n)}
                  </strong>
                ))}
                <div className="done__actions">
                  <a className="btn btn--outline" href={`tel:+${phones[0]}`}>
                    📞 {t.call}
                  </a>
                  <a className="btn btn--whatsapp" href={`https://wa.me/${phones[0]}`} target="_blank" rel="noopener noreferrer">
                    <WhatsAppIcon /> {t.whatsapp}
                  </a>
                </div>
              </div>
            )}
            <button className="btn btn--dark btn--block" onClick={close}>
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

function WhatsAppIcon({ size = 20 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <path
        fill="currentColor"
        d="M12.04 2a9.9 9.9 0 0 0-8.5 15l-1.4 5 5.1-1.3A9.9 9.9 0 1 0 12.04 2Zm0 18.1a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3a8.2 8.2 0 1 1 6.9 3.8Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2c0 1.3.9 2.5 1 2.7.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z"
      />
    </svg>
  );
}
