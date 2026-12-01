import { useEffect, useState } from "react";
import { Trash2, Minus, Plus } from "lucide-react";

// Quantity control: − [ 4 ] kg +
// The number can be typed directly (e.g. 4 or 5.5). It is rounded to the
// nearest 0.5 kg and kept between the minimum (1 kg) and maximum.
export default function QtyStepper({ value, q, onChange, removeLabel, unit = "kg", label = "Quantity", t }) {
  const [text, setText] = useState(String(value));
  const [note, setNote] = useState("");
  useEffect(() => setText(String(value)), [value]);
  useEffect(() => {
    if (!note) return;
    const id = setTimeout(() => setNote(""), 3500);
    return () => clearTimeout(id);
  }, [note]);

  const clamp = (n) => Math.min(q.max, Math.max(q.min, Math.round(n / q.step) * q.step));

  const commit = () => {
    const n = parseFloat(text.replace(",", "."));
    if (!Number.isFinite(n) || n <= 0) {
      setText(String(value));
      if (t && text.trim() !== "") setNote(t.qtyMinNote.replace("{n}", q.min));
      return;
    }
    const v = clamp(n);
    // Tell the customer why the number changed (#12).
    if (t) {
      if (n < q.min) setNote(t.qtyMinNote.replace("{n}", q.min));
      else if (n > q.max) setNote(t.qtyMaxNote.replace("{n}", q.max));
      else if (v !== n) setNote(t.qtyRoundNote.replace("{n}", v));
    }
    setText(String(v));
    if (v !== value) onChange(v);
  };

  const atMin = value <= q.min;
  return (
    <div className="stepper-wrap">
    <div className="stepper" role="group" aria-label={label}>
      <button
        type="button"
        className="stepper__btn"
        onClick={() => onChange(atMin ? null : clamp(value - q.step))}
        aria-label={atMin ? removeLabel : "Decrease"}
      >
        {atMin ? (
          <Trash2 size={16} aria-hidden="true" />
        ) : (
          <Minus size={16} strokeWidth={2.5} aria-hidden="true" />
        )}
      </button>
      <label className="stepper__value">
        <input
          type="text"
          inputMode="decimal"
          aria-label={label}
          value={text}
          onChange={(e) => setText(e.target.value.replace(/[^\d.,]/g, "").slice(0, 5))}
          onFocus={(e) => e.target.select()}
          onBlur={commit}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        />
        <span>{unit}</span>
      </label>
      <button
        type="button"
        className="stepper__btn"
        onClick={() => {
          if (value >= q.max) return t && setNote(t.qtyMaxNote.replace("{n}", q.max));
          onChange(clamp(value + q.step));
        }}
        aria-label="Increase"
      >
        <Plus size={16} strokeWidth={2.5} aria-hidden="true" />
      </button>
    </div>
    {note && (
      <p className="stepper__note" role="status">
        {note}
      </p>
    )}
    </div>
  );
}
