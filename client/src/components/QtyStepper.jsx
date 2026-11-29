import { useEffect, useState } from "react";

// Quantity control: − [ 4 ] kg +
// The number can be typed directly (e.g. 4 or 5.5). It is rounded to the
// nearest 0.5 kg and kept between the minimum (1 kg) and maximum.
export default function QtyStepper({ value, q, onChange, removeLabel, unit = "kg", label = "Quantity" }) {
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);

  const clamp = (n) => Math.min(q.max, Math.max(q.min, Math.round(n / q.step) * q.step));

  const commit = () => {
    const n = parseFloat(text.replace(",", "."));
    if (!Number.isFinite(n) || n <= 0) return setText(String(value));
    const v = clamp(n);
    setText(String(v));
    if (v !== value) onChange(v);
  };

  const atMin = value <= q.min;
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button
        type="button"
        className="stepper__btn"
        onClick={() => onChange(atMin ? null : clamp(value - q.step))}
        aria-label={atMin ? removeLabel : "Decrease"}
      >
        {atMin ? (
          <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true">
            <path fill="currentColor" d="M9 3h6l1 2h4v2H4V5h4l1-2Zm-3 6h12l-1 12H7L6 9Z" />
          </svg>
        ) : (
          "−"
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
        onClick={() => onChange(clamp(value + q.step))}
        disabled={value >= q.max}
        aria-label="Increase"
      >
        +
      </button>
    </div>
  );
}
