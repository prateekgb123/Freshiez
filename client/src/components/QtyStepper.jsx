// − 1.5 kg + control. Going below the minimum removes the item.
export default function QtyStepper({ value, q, onChange, removeLabel, unit = "kg" }) {
  const atMin = value <= q.min;
  return (
    <div className="stepper" role="group">
      <button
        type="button"
        className="stepper__btn"
        onClick={() => onChange(atMin ? null : value - q.step)}
        aria-label={atMin ? removeLabel : "Decrease"}
      >
        {atMin ? (
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path fill="currentColor" d="M9 3h6l1 2h4v2H4V5h4l1-2Zm-3 6h12l-1 12H7L6 9Z" />
          </svg>
        ) : (
          "−"
        )}
      </button>
      <span className="stepper__value" aria-live="polite">
        {value} {unit}
      </span>
      <button
        type="button"
        className="stepper__btn"
        onClick={() => onChange(value + q.step)}
        disabled={value >= q.max}
        aria-label="Increase"
      >
        +
      </button>
    </div>
  );
}
