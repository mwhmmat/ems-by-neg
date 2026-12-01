import { CalendarCheck, CalendarX, Plus, Users, AlertCircle, Wallet } from 'lucide-react';
import type {
  PaymentRecord,
  SessionRecord,
  SessionType,
  Trainee,
  TraineePackage,
} from '../types/models';
import { computePackageStats, computeTraineeFinancials } from '../utils/domain';
import { formatToman, generateId } from '../utils/format';
import { formatIsoToJalali, todayIsoDate, toPersianDigits } from '../utils/jalali';

interface DashboardViewProps {
  trainees: Trainee[];
  traineePackages: TraineePackage[];
  sessions: SessionRecord[];
  payments: PaymentRecord[];
  onOpenNewTrainee: () => void;
  onSelectTrainee: (traineeId: string) => void;
  onQuickLogSession: (session: SessionRecord) => Promise<void>;
}

export function DashboardView({
  trainees,
  traineePackages,
  sessions,
  payments,
  onOpenNewTrainee,
  onSelectTrainee,
  onQuickLogSession,
}: DashboardViewProps) {
  const today = todayIsoDate();
  const todaySessions = sessions.filter((s) => s.date === today && s.type === 'completed');

  const traineeSummaries = trainees.map((t) => {
    const tPkgs = traineePackages
      .filter((p) => p.traineeId === t.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const tSessions = sessions.filter((s) => s.traineeId === t.id);
    const tPayments = payments.filter((p) => p.traineeId === t.id);

    const activePkg =
      tPkgs.find((p) => computePackageStats(p, tSessions).remainingSessions > 0) ?? tPkgs[0];
    const pkgStats = activePkg ? computePackageStats(activePkg, tSessions) : null;
    const financials = computeTraineeFinancials(tPkgs, tPayments);

    return {
      trainee: t,
      activePkg,
      pkgStats,
      financials,
    };
  });

  const totalDebt = traineeSummaries.reduce(
    (sum, item) => sum + Math.max(0, item.financials.balance),
    0
  );

  const lowSessionTrainees = traineeSummaries.filter(
    (item) => item.pkgStats && item.pkgStats.remainingSessions > 0 && item.pkgStats.remainingSessions <= 2
  );

  const quickLog = async (
    traineeId: string,
    traineePackageId: string | undefined,
    type: SessionType,
    name: string
  ) => {
    const label =
      type === 'completed'
        ? `ثبت جلسه انجام‌شده امروز برای «${name}»؟`
        : `ثبت کنسلی بدون کسر جلسه امروز برای «${name}»؟`;
    if (!confirm(label)) return;
    await onQuickLogSession({
      id: generateId('ses'),
      traineeId,
      traineePackageId,
      type,
      date: today,
      createdAt: new Date().toISOString(),
    });
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title" dir="ltr" style={{ textAlign: 'right' }}>
            EMS by NEG
          </h1>
          <p className="page-subtitle">داشبورد مربی • امروز {formatIsoToJalali(today, true)}</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={onOpenNewTrainee}>
          <Plus size={18} />
          ثبت‌نام شاگرد جدید
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card highlight">
          <div className="stat-label">
            <span>تعداد شاگردان</span>
            <Users size={18} />
          </div>
          <div className="stat-value">{toPersianDigits(trainees.length)} نفر</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">
            <span>جلسات امروز</span>
            <CalendarCheck size={18} color="#1E3A8A" />
          </div>
          <div className="stat-value">{toPersianDigits(todaySessions.length)} جلسه</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">
            <span>پکیج‌های رو به اتمام</span>
            <AlertCircle size={18} color="#B45309" />
          </div>
          <div className="stat-value">{toPersianDigits(lowSessionTrainees.length)} نفر</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">
            <span>کل مانده‌حساب شاگردان</span>
            <Wallet size={18} color="#1E3A8A" />
          </div>
          <div className="stat-value" style={{ fontSize: 17 }}>
            {formatToman(totalDebt)}
          </div>
        </div>
      </div>

      {lowSessionTrainees.length > 0 && (
        <div className="card" style={{ marginBottom: 16, borderColor: '#FDE68A', background: '#FFFDF5' }}>
          <div className="card-header" style={{ marginBottom: 10 }}>
            <strong style={{ color: 'var(--warning-text)' }}>
              هشدار اتمام پکیج (۲ جلسه یا کمتر باقی‌مانده)
            </strong>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {lowSessionTrainees.map(({ trainee, pkgStats }) => (
              <button
                key={trainee.id}
                type="button"
                className="btn btn-warning btn-sm"
                onClick={() => onSelectTrainee(trainee.id)}
              >
                {trainee.fullName} ({toPersianDigits(pkgStats?.remainingSessions ?? 0)} جلسه)
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <strong>ثبت سریع جلسه و کنسلی امروز</strong>
          <span style={{ fontSize: 12.5, color: 'var(--gray-500)' }}>
            برای مشاهده جزئیات کامل، روی نام شاگرد بزنید
          </span>
        </div>

        {traineeSummaries.length === 0 ? (
          <div className="empty-state">
            هنوز شاگردی ثبت‌نام نشده است. برای شروع روی «ثبت‌نام شاگرد جدید» بزنید.
          </div>
        ) : (
          <div className="list-stack">
            {traineeSummaries.map(({ trainee, activePkg, pkgStats, financials }) => (
              <div
                key={trainee.id}
                style={{
                  border: '1px solid var(--gray-200)',
                  borderRadius: 12,
                  padding: '12px 14px',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                }}
              >
                <div
                  style={{ cursor: 'pointer', flex: 1, minWidth: 180 }}
                  onClick={() => onSelectTrainee(trainee.id)}
                >
                  <div style={{ fontWeight: 800, color: 'var(--royal-900)', fontSize: 15 }}>
                    {trainee.fullName}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                    {pkgStats ? (
                      <span className="badge badge-royal">
                        باقی‌مانده: {toPersianDigits(pkgStats.remainingSessions)} از{' '}
                        {toPersianDigits(pkgStats.totalSessions)}
                      </span>
                    ) : (
                      <span className="badge badge-gray">بدون پکیج</span>
                    )}

                    {financials.balance > 0 && (
                      <span className="badge badge-danger">
                        بدهی: {formatToman(financials.balance)}
                      </span>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() =>
                      void quickLog(trainee.id, activePkg?.id, 'completed', trainee.fullName)
                    }
                  >
                    <CalendarCheck size={15} />
                    حضور امروز
                  </button>
                  <button
                    type="button"
                    className="btn btn-warning btn-sm"
                    onClick={() =>
                      void quickLog(
                        trainee.id,
                        activePkg?.id,
                        'cancelled_free',
                        trainee.fullName
                      )
                    }
                  >
                    <CalendarX size={15} />
                    کنسلی
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
