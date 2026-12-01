import { ArrowLeft, Check, Pencil, Bike, PartyPopper, ArrowRight, User, MapPin, CircleCheck, House, Store, Clock, Zap, CalendarDays, Banknote, Ban , X, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import QtyStepper from "./QtyStepper.jsx";
import { formatPrice, lineAmount, rateFor } from "./ProductGrid.jsx";
import LocationPicker, { distanceKm } from "./LocationPicker.jsx";
import { googleReverseGeocode } from "../googleMaps.js";
import { asapStatus, deliveryCharge, deliverySlots, hourLabel } from "../timing.js";

const EMPTY = {
  name: "",
  phone: "",
  altPhone: "",
  addressType: "home",
  pincode: "",
  area: "", // locality / area / colony
  house: "", // flat / house no., building, shop name
  street: "", // road / street
  landmark: "",
  location: null,
  when: { type: "asap" },
};

const STEPS = ["cart", "details"];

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
  const locality =
    a.neighbourhood || a.suburb || a.quarter || a.residential || a.city_district || a.hamlet || a.village || "";
  // "SH57" / "NH48" style codes read better as "State Highway 57" etc.
  const road = String(a.road || "")
    .replace(/^SH\s?(\d+)$/i, "State Highway $1")
    .replace(/^NH\s?(\d+)$/i, "National Highway $1");
  const place = a.amenity || a.shop || a.building || a.tourism || a.office || "";
  return {
    house: a.house_number || "",
    // Locality / area name; if the map has none, use the road name instead.
    area: locality || road,
    street: locality ? road : "",
    landmark: place ? `Near ${place}` : "",
    pincode: String(a.postcode || "").replace(/\D/g, "").slice(0, 6),
  };
}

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

// Open WhatsApp with the order message. On phones we go straight to the app.
function openWhatsApp(url) {
  const mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  if (!mobile) {
    const w = window.open(url, "_blank");
    if (w) {
      w.opener = null;
      return;
    }
  }
  window.location.href = url;
}

export default function CartDrawer({ open, onClose, onOrdered, t, lang, config, cart, q, setQty }) {
  const [view, setView] = useState("cart"); // cart | details
  const [form, setForm] = useState(loadCustomer);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [geo, setGeo] = useState(""); // "" | loading | done | fail
  const autoFilled = useRef({}); // values we filled in, so we never overwrite the customer's own typing
  const geoSeq = useRef(0);

  // ---------- Phone "Back" button support ----------
  // Each step is a browser-history entry, so Back goes to the previous step
  // and finally closes the popup instead of leaving the website.
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    setView("cart");
    history.pushState({ fz: "cart", depth: 1 }, "");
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
        for (const key of ["pincode", "area", "street", "house", "landmark"]) {
          const v = found[key];
          if (v && (!f[key] || f[key] === autoFilled.current[key])) {
            next[key] = v;
            autoFilled.current[key] = v;
          }
        }
        // Don't repeat the locality name as the road name.
        const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();
        if (next.street && next.street === autoFilled.current.street && same(next.street, next.area)) {
          next.street = "";
          autoFilled.current.street = "";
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
  const state = lang === "kn" ? delivery.stateKn : delivery.state;
  const status = asapStatus(config);
  const slots = deliverySlots(config);
  // Is the map pin outside the delivery area?
  const outside =
    form.location && delivery.center ? distanceKm(delivery.center, form.location) > (delivery.radiusKm ?? 8) : false;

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
    if (outside) er.location = true;
    if (form.house.trim().length < 1) er.house = true;
    if (form.area.trim().length < 3) er.area = true;
    if (!pincodes.includes(form.pincode.trim())) er.pincode = true;
    if (form.when.type === "slot" && form.when.hour == null) er.when = true;
    return er;
  };

  // Build the order on the server, then open WhatsApp with the message ready to send.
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
      onOrdered(data.whatsappUrl); // clears the cart and shows a small "Opening WhatsApp" note
      close();
      setTimeout(() => openWhatsApp(data.whatsappUrl), 60);
    } catch {
      setErrors({ network: true });
    } finally {
      setSubmitting(false);
    }
  };

  const titles = { cart: t.yourCart, details: t.detailsTitle };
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
              <ArrowLeft size={18} />
            </button>
          ) : (
            <span className="drawer__spacer" />
          )}
          <h2>
            {titles[view]}
            {view === "cart" && lines.length > 0 && <span className="drawer__count">{lines.length}</span>}
          </h2>
          <button className="icon-btn" onClick={close} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {lines.length > 0 && (
          <ol className="steps" aria-label="Order steps">
            {t.steps.map((s, i) => (
              <li key={s} className={i < at ? "is-done" : i === at ? "is-on" : ""}>
                {i === 0 && view === "details" ? (
                  // Tapping "Cart" goes back to change items / quantities.
                  <button type="button" className="steps__back" onClick={() => go("cart")}>
                    <span><Check size={12} strokeWidth={3} /></span> {s}
                  </button>
                ) : (
                  <>
                    <span>{i < at ? <Check size={12} strokeWidth={3} /> : i + 1}</span> {s}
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
                              <Trash2 size={17} aria-hidden="true" />
                            </button>
                          </div>
                          <span className="line__price">
                            {rate == null ? (
                              t.priceSoon
                            ) : (
                              <>
                                {formatPrice(rate)} {t.perKg}
                                {rate < p.pricePerKg && <span className="card__saved"> ({t.bulkApplied})</span>}
                              </>
                            )}
                          </span>
                          <div className="line__bottom">
                            <QtyStepper
                              value={qty}
                              q={q}
                              onChange={(v) => setQty(p.id, v)}
                              removeLabel={t.remove}
                              unit={t.kg}
                              label={t.qty}
                              t={t}
                            />
                            {rate != null && <b className="line__amount">{formatPrice(lineAmount(rate, qty))}</b>}
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                  <p className="qty-hint"><Pencil className="ico" aria-hidden="true" /> {t.qtyHint}</p>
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
                </dl>
                {delivery.freeAbove != null && allPriced && toFree > 0 && (
                  <div className="free-bar" aria-hidden="true">
                    <span style={{ width: `${Math.min(100, (subtotal / delivery.freeAbove) * 100)}%` }} />
                  </div>
                )}
                {toFree > 0 && (
                  <p className="free-hint">
                    <Bike className="ico" aria-hidden="true" /> {t.freeHint.replace("{n}", formatPrice(toFree)).replace("{min}", formatPrice(delivery.freeAbove))}
                  </p>
                )}
                {charge === 0 && delivery.freeAbove != null && <p className="free-hint free-hint--ok"><PartyPopper className="ico" aria-hidden="true" /> {t.freeOk}</p>}
                <div className="checkout-row">
                  <div className="checkout-row__total">
                    <span>{t.total}</span>
                    <strong>{allPriced ? formatPrice(total) : t.toConfirm}</strong>
                  </div>
                  <button className="btn btn--dark btn--lg" onClick={() => go("details")}>
                    {t.checkout} <ArrowRight className="ico" aria-hidden="true" />
                  </button>
                </div>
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
                  <Pencil className="ico" aria-hidden="true" /> {t.editCart}
                </button>
              </div>

              {/* Contact details */}
              <section className="form-card">
                <h4 className="form-section"><User className="ico" aria-hidden="true" /> {t.secContact}</h4>
                <Field label={t.name} error={errors.name && t.errors.name}>
                  <input name="name" autoComplete="name" value={form.name} onChange={update("name")} />
                </Field>
                <div className="field-row field-row--stack">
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
                </div>
              </section>

              {/* Delivery address (Flipkart / Amazon style) */}
              <section className="form-card">
                <h4 className="form-section"><MapPin className="ico" aria-hidden="true" /> {t.secAddress}</h4>

                <div className="field" data-field="location">
                  <LocationPicker
                    t={t}
                    googleKey={config?.googleMapsKey}
                    center={delivery.center}
                    radiusKm={delivery.radiusKm}
                    value={form.location}
                    onChange={(location) => {
                      setForm((f) => ({ ...f, location }));
                      if (errors.location) setErrors((er) => ({ ...er, location: undefined }));
                      fillFromLocation(location);
                    }}
                  />
                  {geo && !outside && <p className={`geo-note geo-note--${geo}`}>{geo === "done" && <CircleCheck className="ico" aria-hidden="true" />} {t[`geo_${geo}`]}</p>}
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

                <Field label={t.locality} error={errors.area && t.errors.area}>
                  <input
                    name="area"
                    autoComplete="address-level3"
                    placeholder={t.localityPh}
                    value={form.area}
                    onChange={update("area")}
                  />
                </Field>

                <Field label={t.street}>
                  <input
                    name="street"
                    autoComplete="address-line2"
                    placeholder={t.streetPh}
                    value={form.street}
                    onChange={update("street")}
                  />
                </Field>

                <Field label={t.landmark}>
                  <input name="landmark" placeholder={t.landmarkPh} value={form.landmark} onChange={update("landmark")} />
                </Field>

                <div className="field-row field-row--3">
                  <Field label={t.city}>
                    <input value={city ?? "Ranebennur"} readOnly className="is-readonly" />
                  </Field>
                  <Field label={t.state}>
                    <input value={state ?? "Karnataka"} readOnly className="is-readonly" />
                  </Field>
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
                </div>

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
                        {type === "home" ? <House className="ico" aria-hidden="true" /> : <Store className="ico" aria-hidden="true" />} {t[type]}
                      </label>
                    ))}
                  </div>
                </fieldset>
              </section>

              {/* Delivery time */}
              <section className="form-card">
                <h4 className="form-section"><Clock className="ico" aria-hidden="true" /> {t.secWhen}</h4>
                <fieldset className="field" data-field="when">
                  <div className="segmented">
                    <label className={form.when.type === "asap" ? "is-on" : ""}>
                      <input type="radio" name="whenType" checked={form.when.type === "asap"} onChange={() => setWhen({ type: "asap" })} />
                      <Zap className="ico" aria-hidden="true" /> {t.whenAsap}
                    </label>
                    <label className={form.when.type === "slot" ? "is-on" : ""}>
                      <input
                        type="radio"
                        name="whenType"
                        checked={form.when.type === "slot"}
                        onChange={() => setWhen({ type: "slot", day: slots.today.length ? "today" : "tomorrow", hour: null })}
                      />
                      <CalendarDays className="ico" aria-hidden="true" /> {t.whenSlot}
                    </label>
                  </div>

                  {form.when.type === "asap" && (
                    <p className={`when-note when-note--${status}`}>
                      {status === "holiday"
                        ? (lang === "kn" ? config?.holiday?.noteKn : config?.holiday?.note) || t.when_holiday
                        : t.when_open}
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
              </section>

              <p className="notice"><Banknote className="ico" aria-hidden="true" /> {t.payNote}</p>
              {outside && <p className="notice notice--error"><Ban className="ico" aria-hidden="true" /> {t.errors.outside}</p>}
              {(errors.network || errors.items) && (
                <p className="notice notice--error">{errors.items ? t.errors.items : t.errors.network}</p>
              )}
            </div>
            <div className="drawer__foot">
              <div className="checkout-row">
                <div className="checkout-row__total">
                  <span>{t.total}</span>
                  <strong>{allPriced ? formatPrice(total) : t.toConfirm}</strong>
                </div>
                <button className="btn btn--whatsapp btn--lg" type="submit" disabled={submitting || outside}>
                  <WhatsAppIcon /> {submitting ? t.placing : t.placeOrder}
                </button>
              </div>
            </div>
          </form>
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

export function WhatsAppIcon({ size = 20 }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <path
        fill="currentColor"
        d="M12.04 2a9.9 9.9 0 0 0-8.5 15l-1.4 5 5.1-1.3A9.9 9.9 0 1 0 12.04 2Zm0 18.1a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3a8.2 8.2 0 1 1 6.9 3.8Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2c0 1.3.9 2.5 1 2.7.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z"
      />
    </svg>
  );
}
