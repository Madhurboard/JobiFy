import { Select } from "./Select";

const pad = (n: number) => String(n).padStart(2, "0");
const HOURS = Array.from({ length: 24 }, (_, h) => ({ value: pad(h), label: pad(h) }));
const MINUTES = [0, 15, 30, 45].map((m) => ({ value: pad(m), label: pad(m) }));

/** A time of day as "HH:MM", picked from two dropdowns instead of the browser's native time input. */
export function TimeSelect({ value, onChange, "aria-label": ariaLabel }: { value: string; onChange: (v: string) => void; "aria-label": string }) {
  const [h = "09", m = "00"] = value.split(":");
  const minutes = MINUTES.some((o) => o.value === m) ? MINUTES : [...MINUTES, { value: m, label: m }].sort((a, b) => a.value.localeCompare(b.value));
  return (
    <div className="time-select">
      <Select aria-label={`${ariaLabel} hour`} value={h} onValueChange={(v) => onChange(`${v}:${m}`)} options={HOURS} />
      <span aria-hidden="true">:</span>
      <Select aria-label={`${ariaLabel} minute`} value={m} onValueChange={(v) => onChange(`${h}:${v}`)} options={minutes} />
    </div>
  );
}
