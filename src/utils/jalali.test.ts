import { describe, expect, it } from 'vitest';
import {
  formatIsoToJalali,
  jalaaliPartsToIso,
  parseJalaliStringToAge,
  toEnglishDigits,
  toPersianDigits,
} from './jalali';

describe('Jalali utilities', () => {
  it('converts Jalali parts to ISO and formats back', () => {
    const iso = jalaaliPartsToIso(1405, 9, 10);
    expect(iso).toBe('2026-12-01');
    expect(formatIsoToJalali(iso)).toBe('۱۴۰۵/۰۹/۱۰');
  });

  it('normalizes Persian and English digits', () => {
    expect(toPersianDigits('09123456789')).toBe('۰۹۱۲۳۴۵۶۷۸۹');
    expect(toEnglishDigits('۱۳۷۵/۰۵/۱۲')).toBe('1375/05/12');
  });

  it('returns undefined for invalid Jalali birthdates', () => {
    expect(parseJalaliStringToAge('invalid')).toBeUndefined();
    expect(parseJalaliStringToAge('1375/13/40')).toBeUndefined();
  });
});
