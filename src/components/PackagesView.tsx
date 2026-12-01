import { useState, type FormEvent } from 'react';
import { Edit3, Package, Plus, Trash2 } from 'lucide-react';
import type { PackageTemplate } from '../types/models';
import { formatToman, generateId } from '../utils/format';
import { toEnglishDigits, toPersianDigits } from '../utils/jalali';
import { Modal } from './Modal';

interface PackagesViewProps {
  templates: PackageTemplate[];
  onSaveTemplate: (tpl: PackageTemplate) => Promise<void>;
  onDeleteTemplate: (id: string) => Promise<void>;
}

export function PackagesView({
  templates,
  onSaveTemplate,
  onDeleteTemplate,
}: PackagesViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PackageTemplate | null>(null);

  const [name, setName] = useState('');
  const [totalSessions, setTotalSessions] = useState('8');
  const [price, setPrice] = useState('');
  const [validityDays, setValidityDays] = useState('');
  const [description, setDescription] = useState('');
  const [isActive, setIsActive] = useState(true);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setTotalSessions('8');
    setPrice('');
    setValidityDays('35');
    setDescription('');
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (tpl: PackageTemplate) => {
    setEditing(tpl);
    setName(tpl.name);
    setTotalSessions(String(tpl.totalSessions));
    setPrice(String(tpl.price));
    setValidityDays(tpl.validityDays != null ? String(tpl.validityDays) : '');
    setDescription(tpl.description ?? '');
    setIsActive(tpl.isActive);
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;
    const now = new Date().toISOString();
    await onSaveTemplate({
      id: editing?.id ?? generateId('tpl'),
      name: cleanName,
      totalSessions: Math.max(1, Number(toEnglishDigits(totalSessions)) || 1),
      price: Math.max(0, Number(toEnglishDigits(price)) || 0),
      validityDays: validityDays ? Number(toEnglishDigits(validityDays)) || undefined : undefined,
      description: description.trim() || undefined,
      isActive,
      createdAt: editing?.createdAt ?? now,
      updatedAt: now,
    });
    setModalOpen(false);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">تعریف پکیج‌های EMS</h1>
          <p className="page-subtitle">
            پکیج‌های استاندارد خود را تعریف کنید تا موقع ثبت‌نام یا تمدید شاگرد راحت انتخاب شوند.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>
          <Plus size={18} />
          پکیج جدید
        </button>
      </div>

      {templates.length === 0 ? (
        <div className="empty-state">
          هنوز پکیجی تعریف نکرده‌اید. روی «پکیج جدید» بزنید.
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: 14,
          }}
        >
          {templates.map((tpl) => (
            <div key={tpl.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 10,
                      background: 'var(--royal-50)',
                      color: 'var(--royal-800)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Package size={20} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 800, color: 'var(--royal-900)' }}>{tpl.name}</div>
                    <div style={{ fontSize: 12.5, color: 'var(--gray-500)' }}>
                      {toPersianDigits(tpl.totalSessions)} جلسه
                      {tpl.validityDays ? ` • اعتبار ${toPersianDigits(tpl.validityDays)} روز` : ''}
                    </div>
                  </div>
                </div>

                <span className={`badge ${tpl.isActive ? 'badge-success' : 'badge-gray'}`}>
                  {tpl.isActive ? 'فعال' : 'غیرفعال'}
                </span>
              </div>

              <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--royal-800)' }}>
                {formatToman(tpl.price)}
              </div>

              {tpl.description && (
                <div style={{ fontSize: 13, color: 'var(--gray-600)', flex: 1 }}>
                  {tpl.description}
                </div>
              )}

              <div style={{ display: 'flex', gap: 8, marginTop: 'auto', paddingTop: 6 }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ flex: 1 }}
                  onClick={() => openEdit(tpl)}
                >
                  <Edit3 size={15} />
                  ویرایش
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  aria-label="حذف پکیج"
                  onClick={() => {
                    if (confirm(`پکیج «${tpl.name}» حذف شود؟`)) {
                      void onDeleteTemplate(tpl.id);
                    }
                  }}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        title={editing ? 'ویرایش پکیج' : 'تعریف پکیج جدید'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="form-grid">
          <div className="field">
            <label>نام پکیج *</label>
            <input
              className="input"
              placeholder="مثلاً: پکیج ۱۲ جلسه‌ای VIP"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="form-grid cols-2">
            <div className="field">
              <label>تعداد جلسات *</label>
              <input
                className="input"
                type="number"
                min={1}
                value={totalSessions}
                onChange={(e) => setTotalSessions(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label>قیمت (تومان) *</label>
              <input
                className="input"
                type="number"
                min={0}
                dir="ltr"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-grid cols-2">
            <div className="field">
              <label>مدت اعتبار پیشنهادی (روز)</label>
              <input
                className="input"
                type="number"
                min={1}
                value={validityDays}
                onChange={(e) => setValidityDays(e.target.value)}
              />
            </div>
            <div className="field">
              <label>وضعیت نمایش</label>
              <select
                className="select"
                value={isActive ? '1' : '0'}
                onChange={(e) => setIsActive(e.target.value === '1')}
              >
                <option value="1">فعال (قابل انتخاب)</option>
                <option value="0">غیرفعال</option>
              </select>
            </div>
          </div>

          <div className="field">
            <label>توضیحات</label>
            <textarea
              className="textarea"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="توضیح کوتاه درباره پکیج"
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-outline" onClick={() => setModalOpen(false)}>
              انصراف
            </button>
            <button type="submit" className="btn btn-primary">
              {editing ? 'ذخیره تغییرات' : 'ایجاد پکیج'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
