import { useState } from 'react';
import { Download, Upload, Database, CheckCircle2, Cloud } from 'lucide-react';
import type { AppBackupPayload } from '../types/models';
import { toPersianDigits } from '../utils/jalali';

interface BackupSettingsViewProps {
  stats: {
    trainees: number;
    packages: number;
    sessions: number;
    payments: number;
    weights: number;
    forms: number;
  };
  onExportBackup: () => Promise<AppBackupPayload>;
  onImportBackup: (payload: AppBackupPayload) => Promise<void>;
}

export function BackupSettingsView({
  stats,
  onExportBackup,
  onImportBackup,
}: BackupSettingsViewProps) {
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleDownloadBackup = async () => {
    setErrorMsg('');
    setStatusMsg('');
    try {
      const data = await onExportBackup();
      const json = JSON.stringify(data, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const stamp = new Date().toISOString().slice(0, 10);
      a.href = url;
      a.download = `ems-coach-backup-${stamp}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setStatusMsg('فایل پشتیبان با موفقیت آماده و دانلود شد.');
    } catch {
      setErrorMsg('خطا در تهیه فایل پشتیبان.');
    }
  };

  const handleRestoreFile = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setErrorMsg('');
    setStatusMsg('');
    if (
      !confirm(
        'با بازگردانی فایل پشتیبان، اطلاعات فعلی جایگزین اطلاعات داخل فایل می‌شوند. ادامه می‌دهید؟'
      )
    ) {
      return;
    }

    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as AppBackupPayload;
      await onImportBackup(parsed);
      setStatusMsg('اطلاعات با موفقیت از فایل پشتیبان بازگردانی شد.');
    } catch {
      setErrorMsg('فایل انتخاب‌شده معتبر نیست یا آسیب دیده است.');
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">پشتیبان‌گیری و ذخیره‌سازی</h1>
          <p className="page-subtitle">
            مدیریت اطلاعات محلی تبلت و تهیه نسخه پشتیبان کامل (شامل فرم‌های آپلودشده)
          </p>
        </div>
      </div>

      {statusMsg && (
        <div
          style={{
            background: 'var(--success-bg)',
            color: 'var(--success-text)',
            padding: '12px 14px',
            borderRadius: 12,
            marginBottom: 14,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <CheckCircle2 size={18} />
          <span>{statusMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div
          style={{
            background: 'var(--danger-bg)',
            color: 'var(--danger-text)',
            padding: '12px 14px',
            borderRadius: 12,
            marginBottom: 14,
          }}
        >
          {errorMsg}
        </div>
      )}

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Database size={19} color="#1E3A8A" />
            <strong>وضعیت دیتابیس محلی (روی همین دستگاه)</strong>
          </div>
          <span className="badge badge-success">ذخیره آفلاین فعال</span>
        </div>

        <div className="form-grid cols-2" style={{ fontSize: 14 }}>
          <div>شاگردان: <strong>{toPersianDigits(stats.trainees)}</strong></div>
          <div>پکیج‌های تعریف‌شده: <strong>{toPersianDigits(stats.packages)}</strong></div>
          <div>رکوردهای جلسه و کنسلی: <strong>{toPersianDigits(stats.sessions)}</strong></div>
          <div>رکوردهای پرداخت: <strong>{toPersianDigits(stats.payments)}</strong></div>
          <div>رکوردهای وزن: <strong>{toPersianDigits(stats.weights)}</strong></div>
          <div>فرم‌های سلامت آرشیوشده: <strong>{toPersianDigits(stats.forms)}</strong></div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 18 }}>
          <button type="button" className="btn btn-primary" onClick={() => void handleDownloadBackup()}>
            <Download size={18} />
            دریافت فایل پشتیبان (Backup JSON)
          </button>

          <label className="btn btn-outline">
            <Upload size={18} />
            <span>بازگردانی از فایل پشتیبان</span>
            <input
              type="file"
              accept="application/json,.json"
              style={{ display: 'none' }}
              onChange={(e) => void handleRestoreFile(e.target.files)}
            />
          </label>
        </div>
      </div>

      <div className="card" style={{ background: 'var(--royal-50)', borderColor: 'var(--royal-100)' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
          <Cloud size={22} color="#1E3A8A" style={{ flexShrink: 0, marginTop: 2 }} />
          <div style={{ fontSize: 13.5, color: 'var(--royal-900)' }}>
            <strong>آماده برای انتقال به فضای ابری و پنل شاگردان:</strong>
            <div style={{ marginTop: 4, color: 'var(--gray-800)' }}>
              تمامی داده‌ها با ساختار استاندارد ذخیره می‌شوند. هر زمان بخواهید نسخه آنلاین با اکانت شاگردان اضافه شود، با همین فایل پشتیبان بدون از دست رفتن اطلاعات به سرور منتقل خواهید شد. توصیه می‌شود هفته‌ای یک بار دکمه «دریافت فایل پشتیبان» را بزنید.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
