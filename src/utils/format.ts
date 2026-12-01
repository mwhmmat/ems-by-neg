import type { PaymentMethod, SessionType } from '../types/models';
import { toPersianDigits } from './jalali';

export function formatToman(amount: number): string {
  const rounded = Math.round(amount);
  const abs = Math.abs(rounded).toLocaleString('en-US');
  const formatted = toPersianDigits(abs);
  return rounded < 0 ? `${formatted}- تومان` : `${formatted} تومان`;
}

export function formatNumberFa(value: number): string {
  return toPersianDigits(value);
}

export function formatBytesFa(bytes: number): string {
  if (bytes < 1024) return `${toPersianDigits(bytes)} بایت`;
  if (bytes < 1024 * 1024) return `${toPersianDigits((bytes / 1024).toFixed(1))} کیلوبایت`;
  return `${toPersianDigits((bytes / (1024 * 1024)).toFixed(2))} مگابایت`;
}

export function getSessionTypeLabel(type: SessionType): string {
  switch (type) {
    case 'completed':
      return 'جلسه انجام‌شده';
    case 'cancelled_deducted':
      return 'کنسلی با کسر جلسه';
    case 'cancelled_free':
      return 'کنسلی بدون کسر جلسه';
  }
}

export function getPaymentMethodLabel(method: PaymentMethod): string {
  switch (method) {
    case 'card_to_card':
      return 'کارت به کارت';
    case 'pos':
      return 'کارتخوان';
    case 'cash':
      return 'نقدی';
    case 'other':
      return 'سایر';
  }
}

export function generateId(prefix = ''): string {
  const random =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return prefix ? `${prefix}_${random}` : random;
}
