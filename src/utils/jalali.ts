import { isValidJalaaliDate, jalaaliMonthLength, toGregorian, toJalaali } from 'jalaali-js';

export const JALALI_MONTH_NAMES = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
];

export function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isoToJalaaliParts(isoDate: string): { jy: number; jm: number; jd: number } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) {
    return toJalaali(new Date());
  }
  const gy = Number(match[1]);
  const gm = Number(match[2]);
  const gd = Number(match[3]);
  return toJalaali(gy, gm, gd);
}

export function jalaaliPartsToIso(jy: number, jm: number, jd: number): string {
  const maxDays = jalaaliMonthLength(jy, jm);
  const safeDay = Math.min(Math.max(1, jd), maxDays);
  const { gy, gm, gd } = toGregorian(jy, jm, safeDay);
  return `${gy}-${String(gm).padStart(2, '0')}-${String(gd).padStart(2, '0')}`;
}

export function formatIsoToJalali(isoDate?: string, withMonthName = false): string {
  if (!isoDate) return '—';
  const { jy, jm, jd } = isoToJalaaliParts(isoDate);
  if (withMonthName) {
    return toPersianDigits(`${jd} ${JALALI_MONTH_NAMES[jm - 1]} ${jy}`);
  }
  return toPersianDigits(`${jy}/${String(jm).padStart(2, '0')}/${String(jd).padStart(2, '0')}`);
}

export function parseJalaliStringToAge(birthDateJalali?: string): number | undefined {
  if (!birthDateJalali) return undefined;
  const normalized = toEnglishDigits(birthDateJalali).trim();
  const match = /^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/.exec(normalized);
  if (!match) return undefined;
  const jy = Number(match[1]);
  const jm = Number(match[2]);
  const jd = Number(match[3]);
  if (!isValidJalaaliDate(jy, jm, jd)) return undefined;

  const today = toJalaali(new Date());
  let age = today.jy - jy;
  if (today.jm < jm || (today.jm === jm && today.jd < jd)) {
    age -= 1;
  }
  return age >= 0 && age <= 120 ? age : undefined;
}

export function toPersianDigits(input: string | number): string {
  const str = String(input);
  const persianDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return str.replace(/\d/g, (d) => persianDigits[Number(d)]);
}

export function toEnglishDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632));
}
