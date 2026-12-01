import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  CalendarCheck,
  CalendarX,
  CreditCard,
  Edit3,
  FileText,
  PackagePlus,
  Phone,
  Plus,
  Scale,
  Trash2,
  Upload,
  User,
  Eye,
  AlertTriangle,
} from 'lucide-react';
import type {
  ConsentFormFile,
  PackageTemplate,
  PaymentMethod,
  PaymentRecord,
  SessionRecord,
  SessionType,
  Trainee,
  TraineePackage,
  WeightRecord,
} from '../types/models';
import {
  computePackageStats,
  computeTraineeFinancials,
  computeWeightProgress,
} from '../utils/domain';
import { processFormFile } from '../utils/files';
import {
  formatBytesFa,
  formatToman,
  generateId,
  getPaymentMethodLabel,
  getSessionTypeLabel,
} from '../utils/format';
import { formatIsoToJalali, todayIsoDate, toEnglishDigits, toPersianDigits } from '../utils/jalali';
import { JalaliDateInput } from './JalaliDateInput';
import { Modal } from './Modal';
import { WeightChart } from './WeightChart';

type DetailTab = 'sessions' | 'payments' | 'weights' | 'forms' | 'profile';

interface TraineeDetailViewProps {
  trainee: Trainee;
  packageTemplates: PackageTemplate[];
  packages: TraineePackage[];
  sessions: SessionRecord[];
  payments: PaymentRecord[];
  weights: WeightRecord[];
  forms: ConsentFormFile[];
  onBack: () => void;
  onEditTrainee: () => void;
  onDeleteTrainee: (traineeId: string) => Promise<void>;
  onAssignPackage: (pkg: TraineePackage) => Promise<void>;
  onDeletePackage: (pkgId: string) => Promise<void>;
  onAddSession: (session: SessionRecord) => Promise<void>;
  onDeleteSession: (sessionId: string) => Promise<void>;
  onAddPayment: (payment: PaymentRecord) => Promise<void>;
  onDeletePayment: (paymentId: string) => Promise<void>;
  onAddWeight: (weight: WeightRecord) => Promise<void>;
  onDeleteWeight: (weightId: string) => Promise<void>;
  onAddForm: (form: ConsentFormFile) => Promise<void>;
  onDeleteForm: (formId: string) => Promise<void>;
}

export function TraineeDetailView({
  trainee,
  packageTemplates,
  packages,
  sessions,
  payments,
  weights,
  forms,
  onBack,
  onEditTrainee,
  onDeleteTrainee,
  onAssignPackage,
  onDeletePackage,
  onAddSession,
  onDeleteSession,
  onAddPayment,
  onDeletePayment,
  onAddWeight,
  onDeleteWeight,
  onAddForm,
  onDeleteForm,
}: TraineeDetailViewProps) {
  const [tab, setTab] = useState<DetailTab>('sessions');

  // Modals state
  const [assignPkgOpen, setAssignPkgOpen] = useState(false);
  const [sessionModalType, setSessionModalType] = useState<SessionType | null>(null);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [weightModalOpen, setWeightModalOpen] = useState(false);
  const [previewForm, setPreviewForm] = useState<ConsentFormFile | null>(null);

  // Assign Package Form
  const activeTemplates = packageTemplates.filter((t) => t.isActive);
  const [selectedTplId, setSelectedTplId] = useState(activeTemplates[0]?.id ?? '');
  const [pkgName, setPkgName] = useState(activeTemplates[0]?.name ?? '');
  const [pkgSessions, setPkgSessions] = useState(
    activeTemplates[0] ? String(activeTemplates[0].totalSessions) : '8'
  );
  const [pkgPrice, setPkgPrice] = useState(
    activeTemplates[0] ? String(activeTemplates[0].price) : '0'
  );
  const [pkgStartDate, setPkgStartDate] = useState(todayIsoDate());
  const [pkgNotes, setPkgNotes] = useState('');

  // Session / Cancellation Form
  const sortedPackages = [...packages].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const activePackage =
    sortedPackages.find((p) => {
      const st = computePackageStats(p, sessions);
      return p.status === 'active' && st.remainingSessions > 0;
    }) ?? sortedPackages[0];

  const [sessionPkgId, setSessionPkgId] = useState(activePackage?.id ?? '');
  const [sessionDate, setSessionDate] = useState(todayIsoDate());
  const [sessionCancelMode, setSessionCancelMode] = useState<'cancelled_deducted' | 'cancelled_free'>(
    'cancelled_free'
  );
  const [sessionNotes, setSessionNotes] = useState('');

  // Payment Form
  const [payAmount, setPayAmount] = useState('');
  const [payDate, setPayDate] = useState(todayIsoDate());
  const [payMethod, setPayMethod] = useState<PaymentMethod>('card_to_card');
  const [payPkgId, setPayPkgId] = useState(activePackage?.id ?? '');
  const [payNotes, setPayNotes] = useState('');

  // Weight Form
  const [weightValue, setWeightValue] = useState('');
  const [weightDate, setWeightDate] = useState(todayIsoDate());
  const [weightNotes, setWeightNotes] = useState('');

  // Forms Archive upload title
  const [formTitle, setFormTitle] = useState('فرم سلامت و رضایت‌نامه');
  const [uploadingForm, setUploadingForm] = useState(false);

  const financials = computeTraineeFinancials(packages, payments);
  const weightProgress = computeWeightProgress(weights, trainee.initialWeightKg);

  const activePkgStats = activePackage ? computePackageStats(activePackage, sessions) : null;

  const openAssignPkg = () => {
    const first = activeTemplates[0];
    setSelectedTplId(first?.id ?? '');
    setPkgName(first?.name ?? '');
    setPkgSessions(first ? String(first.totalSessions) : '8');
    setPkgPrice(first ? String(first.price) : '0');
    setPkgStartDate(todayIsoDate());
    setPkgNotes('');
    setAssignPkgOpen(true);
  };

  const handleSelectTpl = (tplId: string) => {
    setSelectedTplId(tplId);
    const found = packageTemplates.find((t) => t.id === tplId);
    if (found) {
      setPkgName(found.name);
      setPkgSessions(String(found.totalSessions));
      setPkgPrice(String(found.price));
    }
  };

  const handleSavePackage = async (e: FormEvent) => {
    e.preventDefault();
    const now = new Date().toISOString();
    const total = Math.max(1, Number(toEnglishDigits(pkgSessions)) || 1);
    const price = Math.max(0, Number(toEnglishDigits(pkgPrice)) || 0);
    await onAssignPackage({
      id: generateId('tpkg'),
      traineeId: trainee.id,
      templateId: selectedTplId || undefined,
      packageName: pkgName.trim() || `پکیج ${total} جلسه‌ای`,
      totalSessions: total,
      price,
      startDate: pkgStartDate,
      notes: pkgNotes.trim() || undefined,
      status: 'active',
      createdAt: now,
      updatedAt: now,
    });
    setAssignPkgOpen(false);
  };

  const openSessionModal = (type: SessionType) => {
    setSessionPkgId(activePackage?.id ?? '');
    setSessionDate(todayIsoDate());
    setSessionNotes('');
    if (type !== 'completed') {
      setSessionCancelMode(type);
    }
    setSessionModalType(type);
  };

  const handleSaveSession = async (e: FormEvent) => {
    e.preventDefault();
    if (!sessionModalType) return;
    const finalType: SessionType =
      sessionModalType === 'completed' ? 'completed' : sessionCancelMode;

    await onAddSession({
      id: generateId('ses'),
      traineeId: trainee.id,
      traineePackageId: sessionPkgId || undefined,
      type: finalType,
      date: sessionDate,
      notes: sessionNotes.trim() || undefined,
      createdAt: new Date().toISOString(),
    });
    setSessionModalType(null);
  };

  const openPaymentModal = () => {
    setPayAmount(financials.balance > 0 ? String(financials.balance) : '');
    setPayDate(todayIsoDate());
    setPayMethod('card_to_card');
    setPayPkgId(activePackage?.id ?? '');
    setPayNotes('');
    setPaymentModalOpen(true);
  };

  const handleSavePayment = async (e: FormEvent) => {
    e.preventDefault();
    const amt = Number(toEnglishDigits(payAmount));
    if (!amt || amt <= 0) return;
    await onAddPayment({
      id: generateId('pay'),
      traineeId: trainee.id,
      traineePackageId: payPkgId || undefined,
      amount: amt,
      date: payDate,
      method: payMethod,
      notes: payNotes.trim() || undefined,
      createdAt: new Date().toISOString(),
    });
    setPaymentModalOpen(false);
  };

  const openWeightModal = () => {
    setWeightValue(
      weightProgress.latestWeight != null ? String(weightProgress.latestWeight) : ''
    );
    setWeightDate(todayIsoDate());
    setWeightNotes('');
    setWeightModalOpen(true);
  };

  const handleSaveWeight = async (e: FormEvent) => {
    e.preventDefault();
    const w = Number(toEnglishDigits(weightValue));
    if (!w || w <= 0) return;
    await onAddWeight({
      id: generateId('wgt'),
      traineeId: trainee.id,
      weightKg: w,
      date: weightDate,
      notes: weightNotes.trim() || undefined,
      createdAt: new Date().toISOString(),
    });
    setWeightModalOpen(false);
  };

  const handleUploadForm = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setUploadingForm(true);
    try {
      const processed = await processFormFile(file);
      await onAddForm({
        id: generateId('frm'),
        traineeId: trainee.id,
        title: formTitle.trim() || 'فرم سلامت و رضایت‌نامه',
        fileName: file.name,
        mimeType: processed.mimeType,
        sizeBytes: processed.sizeBytes,
        dataUrl: processed.dataUrl,
        uploadedAt: new Date().toISOString(),
      });
    } finally {
      setUploadingForm(false);
    }
  };

  const sortedSessions = [...sessions].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return b.createdAt.localeCompare(a.createdAt);
  });

  const sortedPayments = [...payments].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return b.createdAt.localeCompare(a.createdAt);
  });

  const sortedWeightsDesc = [...weightProgress.sortedRecords].reverse();

  return (
    <div>
      {/* Top header */}
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button type="button" className="btn btn-outline btn-sm" onClick={onBack}>
            <ArrowRight size={17} />
            بازگشت
          </button>
          <div>
            <h1 className="page-title">{trainee.fullName}</h1>
            <p className="page-subtitle" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <a
                href={`tel:${trainee.phone}`}
                style={{ color: 'var(--royal-700)', textDecoration: 'none', fontWeight: 600 }}
              >
                {toPersianDigits(trainee.phone)}
              </a>
              {trainee.age != null && <span>• {toPersianDigits(trainee.age)} سال</span>}
              {trainee.heightCm != null && <span>• قد {toPersianDigits(trainee.heightCm)} سم</span>}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onEditTrainee}>
            <Edit3 size={16} />
            ویرایش مشخصات
          </button>
        </div>
      </div>

      {/* Medical Alert if present */}
      {trainee.medicalHistory && (
        <div
          style={{
            background: 'var(--warning-bg)',
            border: '1px solid #FDE68A',
            color: 'var(--warning-text)',
            borderRadius: 12,
            padding: '10px 14px',
            marginBottom: 14,
            display: 'flex',
            alignItems: 'flex-start',
            gap: 8,
            fontSize: 13.5,
          }}
        >
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>سابقه آسیب / بیماری:</strong> {trainee.medicalHistory}
          </div>
        </div>
      )}

      {/* Quick summary strip */}
      <div className="stats-grid">
        <div className="stat-card highlight">
          <div className="stat-label">جلسات باقی‌مانده</div>
          <div className="stat-value">
            {activePkgStats
              ? `${toPersianDigits(activePkgStats.remainingSessions)} از ${toPersianDigits(
                  activePkgStats.totalSessions
                )}`
              : 'بدون پکیج'}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">مانده حساب</div>
          <div
            className="stat-value"
            style={{
              fontSize: 18,
              color: financials.balance > 0 ? 'var(--danger-text)' : 'var(--success-text)',
            }}
          >
            {financials.balance > 0 ? formatToman(financials.balance) : 'تسویه شده'}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">آخرین وزن</div>
          <div className="stat-value" style={{ fontSize: 19 }}>
            {weightProgress.latestWeight != null
              ? `${toPersianDigits(weightProgress.latestWeight)} کیلو`
              : 'ثبت نشده'}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">تغییر وزن کل</div>
          <div
            className="stat-value"
            style={{
              fontSize: 19,
              color:
                weightProgress.deltaKg == null
                  ? 'var(--gray-500)'
                  : weightProgress.deltaKg <= 0
                  ? 'var(--success-text)'
                  : 'var(--royal-800)',
            }}
          >
            {weightProgress.deltaKg != null
              ? `${weightProgress.deltaKg > 0 ? '+' : ''}${toPersianDigits(
                  weightProgress.deltaKg
                )} کیلو`
              : '—'}
          </div>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${tab === 'sessions' ? 'active' : ''}`}
          onClick={() => setTab('sessions')}
        >
          <CalendarCheck size={16} />
          جلسات و کنسلی
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'payments' ? 'active' : ''}`}
          onClick={() => setTab('payments')}
        >
          <CreditCard size={16} />
          پرداختی‌ها
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'weights' ? 'active' : ''}`}
          onClick={() => setTab('weights')}
        >
          <Scale size={16} />
          تغییرات وزنی
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'forms' ? 'active' : ''}`}
          onClick={() => setTab('forms')}
        >
          <FileText size={16} />
          فرم‌های سلامت ({toPersianDigits(forms.length)})
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'profile' ? 'active' : ''}`}
          onClick={() => setTab('profile')}
        >
          <User size={16} />
          مشخصات
        </button>
      </div>

      {/* TAB 1: SESSIONS & PACKAGES */}
      {tab === 'sessions' && (
        <div className="list-stack" style={{ gap: 16 }}>
          <div className="card">
            <div className="card-header">
              <strong>ثبت سریع جلسه و مدیریت پکیج</strong>
              <button type="button" className="btn btn-secondary btn-sm" onClick={openAssignPkg}>
                <PackagePlus size={16} />
                اختصاص پکیج جدید
              </button>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => openSessionModal('completed')}
              >
                <CalendarCheck size={18} />
                ثبت جلسه انجام‌شده
              </button>
              <button
                type="button"
                className="btn btn-warning"
                onClick={() => openSessionModal('cancelled_free')}
              >
                <CalendarX size={18} />
                ثبت کنسلی
              </button>
            </div>

            {/* Active / Assigned Packages */}
            <div style={{ marginTop: 16 }}>
              <div style={{ fontSize: 13, color: 'var(--gray-500)', marginBottom: 8 }}>
                پکیج‌های ثبت‌شده شاگرد:
              </div>
              {sortedPackages.length === 0 ? (
                <div className="empty-state" style={{ padding: 18 }}>
                  هنوز پکیجی برای این شاگرد انتخاب نشده است. روی «اختصاص پکیج جدید» بزنید.
                </div>
              ) : (
                <div className="list-stack">
                  {sortedPackages.map((pkg) => {
                    const stats = computePackageStats(pkg, sessions);
                    return (
                      <div
                        key={pkg.id}
                        style={{
                          border: '1px solid var(--gray-200)',
                          background: 'var(--gray-50)',
                          borderRadius: 12,
                          padding: 12,
                          display: 'flex',
                          flexWrap: 'wrap',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 10,
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 700, color: 'var(--royal-900)' }}>
                            {pkg.packageName}
                          </div>
                          <div style={{ fontSize: 12.5, color: 'var(--gray-600)', marginTop: 3 }}>
                            شروع: {formatIsoToJalali(pkg.startDate)} • مبلغ:{' '}
                            {formatToman(pkg.price)}
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <span className="badge badge-royal">
                            باقی‌مانده: {toPersianDigits(stats.remainingSessions)} از{' '}
                            {toPersianDigits(stats.totalSessions)}
                          </span>
                          <span className="badge badge-success">
                            انجام: {toPersianDigits(stats.completedCount)}
                          </span>
                          {stats.cancelledDeductedCount + stats.cancelledFreeCount > 0 && (
                            <span className="badge badge-warning">
                              کنسلی:{' '}
                              {toPersianDigits(
                                stats.cancelledDeductedCount + stats.cancelledFreeCount
                              )}
                            </span>
                          )}
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            aria-label="حذف پکیج"
                            onClick={() => {
                              if (confirm('این پکیج از لیست شاگرد حذف شود؟')) {
                                void onDeletePackage(pkg.id);
                              }
                            }}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Session History */}
          <div className="card">
            <div className="card-header">
              <strong>تاریخچه جلسات و کنسلی‌ها ({toPersianDigits(sortedSessions.length)})</strong>
            </div>

            {sortedSessions.length === 0 ? (
              <div className="empty-state">هنوز جلسه‌ای برای این شاگرد ثبت نشده است.</div>
            ) : (
              <div className="list-stack">
                {sortedSessions.map((ses) => {
                  const relatedPkg = packages.find((p) => p.id === ses.traineePackageId);
                  const badgeClass =
                    ses.type === 'completed'
                      ? 'badge-success'
                      : ses.type === 'cancelled_deducted'
                      ? 'badge-danger'
                      : 'badge-warning';
                  return (
                    <div
                      key={ses.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 10,
                        padding: '10px 12px',
                        border: '1px solid var(--gray-200)',
                        borderRadius: 10,
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <span className={`badge ${badgeClass}`}>
                            {getSessionTypeLabel(ses.type)}
                          </span>
                          <span style={{ fontWeight: 700, fontSize: 14 }}>
                            {formatIsoToJalali(ses.date, true)}
                          </span>
                          {relatedPkg && (
                            <span style={{ fontSize: 12, color: 'var(--gray-500)' }}>
                              ({relatedPkg.packageName})
                            </span>
                          )}
                        </div>
                        {ses.notes && (
                          <div style={{ fontSize: 13, color: 'var(--gray-600)', marginTop: 4 }}>
                            {ses.notes}
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        aria-label="حذف رکورد"
                        onClick={() => {
                          if (confirm('این رکورد جلسه حذف شود؟')) {
                            void onDeleteSession(ses.id);
                          }
                        }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: PAYMENTS */}
      {tab === 'payments' && (
        <div className="card">
          <div className="card-header">
            <div>
              <strong>سوابق پرداخت و حساب مالی</strong>
              <div style={{ fontSize: 13, color: 'var(--gray-500)', marginTop: 2 }}>
                جمع پکیج‌ها: {formatToman(financials.totalPackagePrice)} | پرداخت‌شده:{' '}
                {formatToman(financials.totalPaid)}
              </div>
            </div>
            <button type="button" className="btn btn-primary btn-sm" onClick={openPaymentModal}>
              <Plus size={16} />
              ثبت پرداخت
            </button>
          </div>

          {sortedPayments.length === 0 ? (
            <div className="empty-state">هنوز پرداختی ثبت نشده است.</div>
          ) : (
            <div className="list-stack">
              {sortedPayments.map((pay) => (
                <div
                  key={pay.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '12px 14px',
                    border: '1px solid var(--gray-200)',
                    borderRadius: 10,
                    gap: 10,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 800, color: 'var(--royal-900)', fontSize: 15 }}>
                      {formatToman(pay.amount)}
                    </div>
                    <div style={{ fontSize: 12.5, color: 'var(--gray-600)', marginTop: 3 }}>
                      {formatIsoToJalali(pay.date, true)} • {getPaymentMethodLabel(pay.method)}
                    </div>
                    {pay.notes && (
                      <div style={{ fontSize: 12.5, color: 'var(--gray-500)', marginTop: 2 }}>
                        {pay.notes}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    aria-label="حذف پرداخت"
                    onClick={() => {
                      if (confirm('این پرداخت حذف شود؟')) {
                        void onDeletePayment(pay.id);
                      }
                    }}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: WEIGHTS */}
      {tab === 'weights' && (
        <div className="list-stack" style={{ gap: 16 }}>
          <div className="card">
            <div className="card-header">
              <strong>نمودار تغییرات وزن</strong>
              <button type="button" className="btn btn-primary btn-sm" onClick={openWeightModal}>
                <Plus size={16} />
                ثبت وزن جدید
              </button>
            </div>
            <WeightChart records={weightProgress.sortedRecords} />
          </div>

          <div className="card">
            <div className="card-header">
              <strong>جدول وزن‌های ثبت‌شده ({toPersianDigits(sortedWeightsDesc.length)})</strong>
            </div>
            {sortedWeightsDesc.length === 0 ? (
              <div className="empty-state">هنوز وزنی ثبت نشده است.</div>
            ) : (
              <div className="list-stack">
                {sortedWeightsDesc.map((w) => (
                  <div
                    key={w.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '10px 12px',
                      border: '1px solid var(--gray-200)',
                      borderRadius: 10,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, color: 'var(--royal-900)' }}>
                        {toPersianDigits(w.weightKg)} کیلوگرم
                      </div>
                      <div style={{ fontSize: 12.5, color: 'var(--gray-500)' }}>
                        {formatIsoToJalali(w.date, true)}
                        {w.notes ? ` • ${w.notes}` : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      aria-label="حذف وزن"
                      onClick={() => {
                        if (confirm('این رکورد وزن حذف شود؟')) {
                          void onDeleteWeight(w.id);
                        }
                      }}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: CONSENT & HEALTH FORMS */}
      {tab === 'forms' && (
        <div className="card">
          <div className="card-header">
            <strong>آرشیو فرم‌های سلامت و رضایت‌نامه</strong>
          </div>

          <div
            style={{
              background: 'var(--royal-50)',
              border: '1px solid var(--royal-100)',
              borderRadius: 12,
              padding: 14,
              marginBottom: 16,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div className="field">
              <label>عنوان فرم</label>
              <input
                className="input"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                placeholder="مثلاً: فرم سلامت امضاشده"
              />
            </div>

            <label className="btn btn-primary" style={{ alignSelf: 'flex-start' }}>
              <Upload size={18} />
              <span>
                {uploadingForm
                  ? 'در حال ذخیره‌سازی...'
                  : 'آپلود عکس فرم / فایل PDF (یا گرفتن عکس با دوربین)'}
              </span>
              <input
                type="file"
                accept="image/*,application/pdf"
                disabled={uploadingForm}
                style={{ display: 'none' }}
                onChange={(e) => void handleUploadForm(e.target.files)}
              />
            </label>
          </div>

          {forms.length === 0 ? (
            <div className="empty-state">
              هنوز فرمی برای این شاگرد آپلود نشده است.
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                gap: 12,
              }}
            >
              {forms.map((frm) => {
                const isImage = frm.mimeType.startsWith('image/');
                return (
                  <div
                    key={frm.id}
                    style={{
                      border: '1px solid var(--gray-200)',
                      borderRadius: 12,
                      overflow: 'hidden',
                      background: 'var(--white)',
                      display: 'flex',
                      flexDirection: 'column',
                    }}
                  >
                    {isImage ? (
                      <img
                        src={frm.dataUrl}
                        alt={frm.title}
                        style={{
                          width: '100%',
                          height: 150,
                          objectFit: 'cover',
                          cursor: 'pointer',
                          background: 'var(--gray-100)',
                        }}
                        onClick={() => setPreviewForm(frm)}
                      />
                    ) : (
                      <div
                        style={{
                          height: 150,
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          background: 'var(--gray-50)',
                          color: 'var(--royal-800)',
                          cursor: 'pointer',
                        }}
                        onClick={() => setPreviewForm(frm)}
                      >
                        <FileText size={40} />
                        <span style={{ fontSize: 12, marginTop: 6 }}>فایل PDF</span>
                      </div>
                    )}

                    <div style={{ padding: 10, flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: 13.5 }}>{frm.title}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--gray-500)', marginTop: 2 }}>
                        {frm.fileName} • {formatBytesFa(frm.sizeBytes)}
                      </div>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        gap: 6,
                        padding: '8px 10px',
                        borderTop: '1px solid var(--gray-100)',
                      }}
                    >
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        style={{ flex: 1 }}
                        onClick={() => setPreviewForm(frm)}
                      >
                        <Eye size={15} />
                        مشاهده
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        aria-label="حذف فرم"
                        onClick={() => {
                          if (confirm('این فرم آرشیوشده حذف شود؟')) {
                            void onDeleteForm(frm.id);
                          }
                        }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: PROFILE */}
      {tab === 'profile' && (
        <div className="card">
          <div className="card-header">
            <strong>مشخصات فردی و سوابق شاگرد</strong>
            <button type="button" className="btn btn-secondary btn-sm" onClick={onEditTrainee}>
              <Edit3 size={15} />
              ویرایش
            </button>
          </div>

          <div className="form-grid cols-2" style={{ fontSize: 14 }}>
            <div>
              <span style={{ color: 'var(--gray-500)' }}>نام و نام خانوادگی: </span>
              <strong>{trainee.fullName}</strong>
            </div>
            <div>
              <span style={{ color: 'var(--gray-500)' }}>موبایل: </span>
              <a href={`tel:${trainee.phone}`} style={{ color: 'var(--royal-700)', fontWeight: 700 }}>
                <Phone size={14} style={{ verticalAlign: 'middle', marginLeft: 4 }} />
                {toPersianDigits(trainee.phone)}
              </a>
            </div>
            <div>
              <span style={{ color: 'var(--gray-500)' }}>تاریخ تولد: </span>
              <strong>
                {trainee.birthDateJalali ? toPersianDigits(trainee.birthDateJalali) : '—'}
              </strong>
            </div>
            <div>
              <span style={{ color: 'var(--gray-500)' }}>سن: </span>
              <strong>{trainee.age != null ? `${toPersianDigits(trainee.age)} سال` : '—'}</strong>
            </div>
            <div>
              <span style={{ color: 'var(--gray-500)' }}>قد: </span>
              <strong>
                {trainee.heightCm != null ? `${toPersianDigits(trainee.heightCm)} سانتی‌متر` : '—'}
              </strong>
            </div>
            <div>
              <span style={{ color: 'var(--gray-500)' }}>وزن اولیه: </span>
              <strong>
                {trainee.initialWeightKg != null
                  ? `${toPersianDigits(trainee.initialWeightKg)} کیلوگرم`
                  : '—'}
              </strong>
            </div>
          </div>

          <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--gray-200)' }}>
            <div style={{ color: 'var(--gray-500)', fontSize: 13, marginBottom: 4 }}>
              سابقه آسیب یا بیماری:
            </div>
            <div>{trainee.medicalHistory || 'موردی ثبت نشده است.'}</div>
          </div>

          <div style={{ marginTop: 22, paddingTop: 14, borderTop: '1px solid var(--gray-200)' }}>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => {
                if (
                  confirm(
                    `آیا مطمئنید می‌خواهید پرونده «${trainee.fullName}» و تمام جلسات و پرداخت‌هایش را حذف کنید؟`
                  )
                ) {
                  void onDeleteTrainee(trainee.id);
                }
              }}
            >
              <Trash2 size={15} />
              حذف کامل پرونده شاگرد
            </button>
          </div>
        </div>
      )}

      {/* MODAL: Assign Package */}
      <Modal
        open={assignPkgOpen}
        title="اختصاص پکیج به شاگرد"
        onClose={() => setAssignPkgOpen(false)}
      >
        <form onSubmit={handleSavePackage} className="form-grid">
          <div className="field">
            <label>انتخاب از پکیج‌های تعریف‌شده</label>
            <select
              className="select"
              value={selectedTplId}
              onChange={(e) => handleSelectTpl(e.target.value)}
            >
              <option value="">پکیج دلخواه (تنظیم دستی)</option>
              {activeTemplates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({toPersianDigits(t.totalSessions)} جلسه - {formatToman(t.price)})
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label>عنوان پکیج</label>
            <input
              className="input"
              value={pkgName}
              onChange={(e) => setPkgName(e.target.value)}
              required
            />
          </div>

          <div className="form-grid cols-2">
            <div className="field">
              <label>تعداد جلسات</label>
              <input
                className="input"
                type="number"
                min={1}
                value={pkgSessions}
                onChange={(e) => setPkgSessions(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label>مبلغ پکیج (تومان)</label>
              <input
                className="input"
                type="number"
                min={0}
                dir="ltr"
                value={pkgPrice}
                onChange={(e) => setPkgPrice(e.target.value)}
                required
              />
            </div>
          </div>

          <JalaliDateInput label="تاریخ شروع" value={pkgStartDate} onChange={setPkgStartDate} />

          <div className="field">
            <label>یادداشت (اختیاری)</label>
            <input
              className="input"
              value={pkgNotes}
              onChange={(e) => setPkgNotes(e.target.value)}
              placeholder="مثلاً: تخفیف یا شرایط خاص"
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setAssignPkgOpen(false)}
            >
              انصراف
            </button>
            <button type="submit" className="btn btn-primary">
              ثبت پکیج
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL: Add Session / Cancellation */}
      <Modal
        open={sessionModalType !== null}
        title={sessionModalType === 'completed' ? 'ثبت جلسه انجام‌شده' : 'ثبت کنسلی جلسه'}
        onClose={() => setSessionModalType(null)}
      >
        <form onSubmit={handleSaveSession} className="form-grid">
          {sortedPackages.length > 0 && (
            <div className="field">
              <label>مرتبط با پکیج</label>
              <select
                className="select"
                value={sessionPkgId}
                onChange={(e) => setSessionPkgId(e.target.value)}
              >
                <option value="">بدون اتصال به پکیج</option>
                {sortedPackages.map((p) => {
                  const st = computePackageStats(p, sessions);
                  return (
                    <option key={p.id} value={p.id}>
                      {p.packageName} (باقی‌مانده: {toPersianDigits(st.remainingSessions)})
                    </option>
                  );
                })}
              </select>
            </div>
          )}

          {sessionModalType !== 'completed' && (
            <div className="field">
              <label>نوع کنسلی</label>
              <select
                className="select"
                value={sessionCancelMode}
                onChange={(e) =>
                  setSessionCancelMode(e.target.value as 'cancelled_deducted' | 'cancelled_free')
                }
              >
                <option value="cancelled_free">کنسلی موجه (بدون کسر از پکیج)</option>
                <option value="cancelled_deducted">کنسلی دیرهنگام / غیرموجه (کسر از پکیج)</option>
              </select>
            </div>
          )}

          <JalaliDateInput label="تاریخ" value={sessionDate} onChange={setSessionDate} />

          <div className="field">
            <label>
              {sessionModalType === 'completed'
                ? 'توضیحات جلسه (شدت دستگاه EMS، تمرینات...)'
                : 'علت کنسلی (اختیاری)'}
            </label>
            <textarea
              className="textarea"
              value={sessionNotes}
              onChange={(e) => setSessionNotes(e.target.value)}
              placeholder={
                sessionModalType === 'completed'
                  ? 'مثلاً: شدت ۶۵٪، تمرکز پایین‌تنه و شکم'
                  : 'مثلاً: اطلاع ۲۴ ساعت قبل'
              }
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setSessionModalType(null)}
            >
              انصراف
            </button>
            <button type="submit" className="btn btn-primary">
              ثبت
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL: Add Payment */}
      <Modal
        open={paymentModalOpen}
        title="ثبت پرداخت جدید"
        onClose={() => setPaymentModalOpen(false)}
      >
        <form onSubmit={handleSavePayment} className="form-grid">
          <div className="field">
            <label>مبلغ پرداختی (تومان) *</label>
            <input
              className="input"
              type="number"
              min={1}
              dir="ltr"
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
              required
            />
          </div>

          <JalaliDateInput label="تاریخ پرداخت" value={payDate} onChange={setPayDate} />

          <div className="form-grid cols-2">
            <div className="field">
              <label>روش پرداخت</label>
              <select
                className="select"
                value={payMethod}
                onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
              >
                <option value="card_to_card">کارت به کارت</option>
                <option value="pos">کارتخوان</option>
                <option value="cash">نقدی</option>
                <option value="other">سایر</option>
              </select>
            </div>

            {sortedPackages.length > 0 && (
              <div className="field">
                <label>بابت پکیج</label>
                <select
                  className="select"
                  value={payPkgId}
                  onChange={(e) => setPayPkgId(e.target.value)}
                >
                  <option value="">پرداخت عمومی</option>
                  {sortedPackages.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.packageName}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="field">
            <label>یادداشت (اختیاری)</label>
            <input
              className="input"
              value={payNotes}
              onChange={(e) => setPayNotes(e.target.value)}
              placeholder="مثلاً: قسط اول"
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setPaymentModalOpen(false)}
            >
              انصراف
            </button>
            <button type="submit" className="btn btn-primary">
              ذخیره پرداخت
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL: Add Weight */}
      <Modal
        open={weightModalOpen}
        title="ثبت وزن جدید"
        onClose={() => setWeightModalOpen(false)}
      >
        <form onSubmit={handleSaveWeight} className="form-grid">
          <div className="field">
            <label>وزن (کیلوگرم) *</label>
            <input
              className="input"
              type="number"
              step="0.1"
              min={20}
              max={300}
              value={weightValue}
              onChange={(e) => setWeightValue(e.target.value)}
              required
            />
          </div>

          <JalaliDateInput label="تاریخ وزن‌کشی" value={weightDate} onChange={setWeightDate} />

          <div className="field">
            <label>یادداشت / سایز (اختیاری)</label>
            <input
              className="input"
              value={weightNotes}
              onChange={(e) => setWeightNotes(e.target.value)}
              placeholder="مثلاً: دور کمر ۸۲ سانتی‌متر"
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setWeightModalOpen(false)}
            >
              انصراف
            </button>
            <button type="submit" className="btn btn-primary">
              ثبت وزن
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL: Preview Uploaded Form */}
      <Modal
        open={previewForm !== null}
        title={previewForm?.title ?? 'مشاهده فرم'}
        onClose={() => setPreviewForm(null)}
        maxWidth={760}
      >
        {previewForm && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {previewForm.mimeType.startsWith('image/') ? (
              <img
                src={previewForm.dataUrl}
                alt={previewForm.title}
                style={{ width: '100%', maxHeight: '70vh', objectFit: 'contain', borderRadius: 10 }}
              />
            ) : (
              <iframe
                src={previewForm.dataUrl}
                title={previewForm.title}
                style={{ width: '100%', height: '65vh', border: '1px solid var(--gray-200)', borderRadius: 10 }}
              />
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 12.5, color: 'var(--gray-500)' }}>{previewForm.fileName}</span>
              <a
                href={previewForm.dataUrl}
                download={previewForm.fileName}
                className="btn btn-secondary btn-sm"
              >
                دانلود فایل
              </a>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
