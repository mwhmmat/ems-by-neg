import { jalaaliMonthLength } from 'jalaali-js';
import {
  JALALI_MONTH_NAMES,
  isoToJalaaliParts,
  jalaaliPartsToIso,
  toPersianDigits,
} from '../utils/jalali';

interface JalaliDateInputProps {
  label?: string;
  value: string; // ISO YYYY-MM-DD
  onChange: (isoDate: string) => void;
}

export function JalaliDateInput({ label, value, onChange }: JalaliDateInputProps) {
  const { jy, jm, jd } = isoToJalaaliParts(value);
  const maxDay = jalaaliMonthLength(jy, jm);
  const years = Array.from({ length: 11 }, (_, i) => jy - 5 + i);
  const days = Array.from({ length: maxDay }, (_, i) => i + 1);

  return (
    <div className="field">
      {label && <label>{label}</label>}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.3fr 1fr', gap: 8 }}>
        <select
          className="select"
          aria-label="روز"
          value={jd}
          onChange={(e) => onChange(jalaaliPartsToIso(jy, jm, Number(e.target.value)))}
        >
          {days.map((d) => (
            <option key={d} value={d}>
              {toPersianDigits(d)}
            </option>
          ))}
        </select>

        <select
          className="select"
          aria-label="ماه"
          value={jm}
          onChange={(e) => onChange(jalaaliPartsToIso(jy, Number(e.target.value), jd))}
        >
          {JALALI_MONTH_NAMES.map((name, idx) => (
            <option key={name} value={idx + 1}>
              {name}
            </option>
          ))}
        </select>

        <select
          className="select"
          aria-label="سال"
          value={jy}
          onChange={(e) => onChange(jalaaliPartsToIso(Number(e.target.value), jm, jd))}
        >
          {years.map((y) => (
            <option key={y} value={y}>
              {toPersianDigits(y)}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
