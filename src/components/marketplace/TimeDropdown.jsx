import { useId, useState } from "react";
import { formatTimeLabel, parseTime, splitTime } from "../../utils/timeInput";
import "../../styles/bookings.css";

export default function TimeDropdown({
  value = "",
  onChange,
  placeholder = "e.g. 9:30",
  required = false,
  disabled = false,
  minTime = "",
}) {
  const hintId = useId();
  const [draft, setDraft] = useState(() => ({ ...splitTime(value), emitted: value }));

  if (value !== draft.emitted) {
    setDraft({ ...splitTime(value, draft.period), emitted: value });
  }

  function update(text, period) {
    const parsed = parseTime(text, period);
    const valid = parsed && (!minTime || parsed > minTime) ? parsed : "";
    setDraft({ text, period: parsed && Number(text.split(/[:.]/)[0]) > 12 ? splitTime(parsed).period : period, emitted: valid });
    onChange?.(valid);
  }

  function tidy() {
    const parsed = parseTime(draft.text, draft.period);
    if (parsed) setDraft({ ...splitTime(parsed), emitted: draft.emitted });
  }

  const parsed = parseTime(draft.text, draft.period);
  let hint = "";
  if (draft.text && !parsed) hint = "Enter a time such as 9:30.";
  else if (parsed && minTime && parsed <= minTime) hint = `Choose a time after ${formatTimeLabel(minTime)}.`;

  return (
    <span className="bk-time">
      <span className="bk-time-fields">
        <input
          type="text"
          inputMode="numeric"
          autoComplete="off"
          aria-label="Time"
          aria-describedby={hint ? hintId : undefined}
          aria-invalid={Boolean(hint)}
          value={draft.text}
          placeholder={placeholder}
          maxLength={5}
          required={required}
          disabled={disabled}
          onChange={(event) => update(event.target.value, draft.period)}
          onBlur={tidy}
        />
        <select aria-label="AM or PM" value={draft.period} disabled={disabled} onChange={(event) => update(draft.text, event.target.value)}>
          <option value="AM">AM</option>
          <option value="PM">PM</option>
        </select>
      </span>
      {hint && <small id={hintId} className="bk-error">{hint}</small>}
    </span>
  );
}
