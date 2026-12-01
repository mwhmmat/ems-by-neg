import { useEffect, useState, type FormEvent } from 'react';
import { Upload, CheckCircle2 } from 'lucide-react';
import type { PackageTemplate, Trainee } from '../types/models';
import { formatToman, generateId } from '../utils/format';
import { processFormFile } from '../utils/files';
import { parseJalaliStringToAge, toEnglishDigits } from '../utils/jalali';
import { Modal } from './Modal';

export interface TraineeFormSubmitData {
  trainee: Trainee;
  initialPackageTemplateId?: string;
  initialPackagePrice?: number;
  initialFormFile?: {
    title: string;
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    dataUrl: string;
  };
}

interface TraineeFormModalProps {
  open: boolean;
  editingTrainee?: Trainee | null;
  packageTemplates: PackageTemplate[];
  onClose: () => void;
  onSubmit: (data: TraineeFormSubmitData) => Promise<void>;
}

export function TraineeFormModal({
  open,
  editingTrainee,
  packageTemplates,
  onClose,
  onSubmit,
}: TraineeFormModalProps) {
  const isEditing = Boolean(editingTrainee);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [birthDateJalali, setBirthDateJalali] = useState('');
  const [age, setAge] = useState('');
  const [heightCm, setHeightCm] = useState('');
  const [initialWeightKg, setInitialWeightKg] = useState('');
  const [medicalHistory, setMedicalHistory] = useState('');
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [customPackagePrice, setCustomPackagePrice] = useState('');
  const [uploadedForm, setUploadedForm] =
    useState<TraineeFormSubmitData['initialFormFile']>();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingTrainee) {
      setFullName(editingTrainee.fullName);
      setPhone(editingTrainee.phone);
      setBirthDateJalali(editingTrainee.birthDateJalali ?? '');
      setAge(editingTrainee.age != null ? String(editingTrainee.age) : '');
      setHeightCm(editingTrainee.heightCm != null ? String(editingTrainee.heightCm) : '');
      setInitialWeightKg(
        editingTrainee.initialWeightKg != null ? String(editingTrainee.initialWeightKg) : ''
      );
      setMedicalHistory(editingTrainee.medicalHistory ?? '');
      setSelectedTemplateId('');
      setCustomPackagePrice('');
      setUploadedForm(undefined);
    } else {
      setFullName('');
      setPhone('');
      setBirthDateJalali('');
      setAge('');
      setHeightCm('');
      setInitialWeightKg('');
      setMedicalHistory('');
      setSelectedTemplateId('');
      setCustomPackagePrice('');
      setUploadedForm(undefined);
    }
    setError('');
  }, [open, editingTrainee]);

  const handleBirthDateChange = (val: string) => {
    setBirthDateJalali(val);
    const computed = parseJalaliStringToAge(val);
    if (computed !== undefined) {
      setAge(String(computed));
    }
  };

  const handleTemplateSelect = (templateId: string) => {
    setSelectedTemplateId(templateId);
    const tpl = packageTemplates.find((t) => t.id === templateId);
    setCustomPackagePrice(tpl ? String(tpl.price) : '');
  };

  const handleFileChange = async (fileList: FileList | null) => {
    const file = fileList?.[0];
    if (!file) return;
    try {
      const processed = await processFormFile(file);
      setUploadedForm({
        title: 'فرم سلامت و رضایت‌نامه',
        fileName: file.name,
        ...processed,
      });
    } catch {
      setError('خطا در خواندن فایل فرم. لطفاً دوباره امتحان کنید.');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanName = fullName.trim();
    const cleanPhone = toEnglishDigits(phone).trim();
    if (!cleanName) {
      setError('لطفاً نام و نام خانوادگی شاگرد را وارد کنید.');
      return;
    }
    if (!cleanPhone) {
      setError('لطفاً شماره موبایل را وارد کنید.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const now = new Date().toISOString();
      const parsedAge = age ? Number(toEnglishDigits(age)) : undefined;
      const parsedHeight = heightCm ? Number(toEnglishDigits(heightCm)) : undefined;
      const parsedWeight = initialWeightKg ? Number(toEnglishDigits(initialWeightKg)) : undefined;

      const trainee: Trainee = {
        id: editingTrainee?.id ?? generateId('trn'),
        fullName: cleanName,
        phone: cleanPhone,
        birthDateJalali: toEnglishDigits(birthDateJalali).trim() || undefined,
        age: parsedAge && !Number.isNaN(parsedAge) ? parsedAge : undefined,
        heightCm: parsedHeight && !Number.isNaN(parsedHeight) ? parsedHeight : undefined,
        initialWeightKg:
          parsedWeight && !Number.isNaN(parsedWeight) ? parsedWeight : undefined,
        medicalHistory: medicalHistory.trim() || undefined,
        isActive: editingTrainee?.isActive ?? true,
        createdAt: editingTrainee?.createdAt ?? now,
        updatedAt: now,
      };

      const parsedPrice = customPackagePrice
        ? Number(toEnglishDigits(customPackagePrice))
        : undefined;

      await onSubmit({
        trainee,
        initialPackageTemplateId: !isEditing && selectedTemplateId ? selectedTemplateId : undefined,
        initialPackagePrice:
          parsedPrice !== undefined && !Number.isNaN(parsedPrice) ? parsedPrice : undefined,
        initialFormFile: !isEditing ? uploadedForm : undefined,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در ذخیره اطلاعات شاگرد');
    } finally {
      setSaving(false);
    }
  };

  const activeTemplates = packageTemplates.filter((t) => t.isActive);

  return (
    <Modal
      open={open}
      title={isEditing ? 'ویرایش مشخصات شاگرد' : 'ثبت‌نام شاگرد جدید'}
      onClose={onClose}
      maxWidth={640}
    >
      <form onSubmit={handleSubmit} className="form-grid">
        {error && (
          <div
            style={{
              background: 'var(--danger-bg)',
              color: 'var(--danger-text)',
              padding: '10px 12px',
              borderRadius: 10,
              fontSize: 13.5,
            }}
          >
            {error}
          </div>
        )}

        <div className="form-grid cols-2">
          <div className="field">
            <label>نام و نام خانوادگی *</label>
            <input
              className="input"
              placeholder="مثلاً: سارا محمدی"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label>شماره موبایل *</label>
            <input
              className="input"
              type="tel"
              dir="ltr"
              placeholder="09123456789"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="form-grid cols-2">
          <div className="field">
            <label>تاریخ تولد (شمسی)</label>
            <input
              className="input"
              dir="ltr"
              placeholder="1375/05/12"
              value={birthDateJalali}
              onChange={(e) => handleBirthDateChange(e.target.value)}
            />
          </div>

          <div className="field">
            <label>سن (سال)</label>
            <input
              className="input"
              type="number"
              min={5}
              max={100}
              placeholder="مثلاً: ۳۰"
              value={age}
              onChange={(e) => setAge(e.target.value)}
            />
          </div>
        </div>

        <div className="form-grid cols-2">
          <div className="field">
            <label>وزن اولیه (کیلوگرم)</label>
            <input
              className="input"
              type="number"
              step="0.1"
              min={20}
              max={300}
              placeholder="مثلاً: ۷۲.۵"
              value={initialWeightKg}
              onChange={(e) => setInitialWeightKg(e.target.value)}
            />
          </div>

          <div className="field">
            <label>قد (سانتی‌متر)</label>
            <input
              className="input"
              type="number"
              min={80}
              max={240}
              placeholder="مثلاً: ۱۶۸"
              value={heightCm}
              onChange={(e) => setHeightCm(e.target.value)}
            />
          </div>
        </div>

        <div className="field">
          <label>سابقه آسیب یا بیماری (مهم برای EMS)</label>
          <textarea
            className="textarea"
            placeholder="مثلاً: دیسک کمر خفیف، جراحی زانو، فشار خون، ضربان‌ساز قلب و..."
            value={medicalHistory}
            onChange={(e) => setMedicalHistory(e.target.value)}
          />
        </div>

        {!isEditing && (
          <>
            <div
              style={{
                borderTop: '1px solid var(--gray-200)',
                paddingTop: 14,
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
              }}
            >
              <div className="form-grid cols-2">
                <div className="field">
                  <label>انتخاب پکیج اولیه (اختیاری)</label>
                  <select
                    className="select"
                    value={selectedTemplateId}
                    onChange={(e) => handleTemplateSelect(e.target.value)}
                  >
                    <option value="">فعلاً بدون پکیج</option>
                    {activeTemplates.map((tpl) => (
                      <option key={tpl.id} value={tpl.id}>
                        {tpl.name} ({tpl.totalSessions} جلسه - {formatToman(tpl.price)})
                      </option>
                    ))}
                  </select>
                </div>

                {selectedTemplateId && (
                  <div className="field">
                    <label>مبلغ پکیج برای این شاگرد (تومان)</label>
                    <input
                      className="input"
                      type="number"
                      dir="ltr"
                      value={customPackagePrice}
                      onChange={(e) => setCustomPackagePrice(e.target.value)}
                    />
                  </div>
                )}
              </div>

              <div className="field">
                <label>آپلود فرم سلامت / رضایت‌نامه امضاشده (اختیاری)</label>
                <label
                  className="btn btn-outline"
                  style={{
                    justifyContent: 'flex-start',
                    borderStyle: 'dashed',
                    background: uploadedForm ? 'var(--success-bg)' : 'var(--gray-50)',
                    color: uploadedForm ? 'var(--success-text)' : 'var(--gray-800)',
                  }}
                >
                  {uploadedForm ? <CheckCircle2 size={18} /> : <Upload size={18} />}
                  <span>
                    {uploadedForm
                      ? `فایل انتخاب شد: ${uploadedForm.fileName}`
                      : 'گرفتن عکس با دوربین یا انتخاب فایل فرم (تصویر / PDF)'}
                  </span>
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    style={{ display: 'none' }}
                    onChange={(e) => void handleFileChange(e.target.files)}
                  />
                </label>
              </div>
            </div>
          </>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
          <button type="button" className="btn btn-outline" onClick={onClose}>
            انصراف
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'در حال ذخیره...' : isEditing ? 'ذخیره تغییرات' : 'ثبت‌نام شاگرد'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
