import type { PaymentRecord, Trainee, TraineePackage } from '../types/models';
import { computeTraineeFinancials } from '../utils/domain';
import { formatToman, getPaymentMethodLabel } from '../utils/format';
import { formatIsoToJalali, toPersianDigits } from '../utils/jalali';

interface PaymentsOverviewViewProps {
  trainees: Trainee[];
  traineePackages: TraineePackage[];
  payments: PaymentRecord[];
  onSelectTrainee: (traineeId: string) => void;
}

export function PaymentsOverviewView({
  trainees,
  traineePackages,
  payments,
  onSelectTrainee,
}: PaymentsOverviewViewProps) {
  const totalReceived = payments.reduce((sum, p) => sum + p.amount, 0);

  const debtors = trainees
    .map((t) => {
      const pkgs = traineePackages.filter((p) => p.traineeId === t.id);
      const pays = payments.filter((p) => p.traineeId === t.id);
      return {
        trainee: t,
        financials: computeTraineeFinancials(pkgs, pays),
      };
    })
    .filter((item) => item.financials.balance > 0)
    .sort((a, b) => b.financials.balance - a.financials.balance);

  const totalBalance = debtors.reduce((s, d) => s + d.financials.balance, 0);

  const recentPayments = [...payments]
    .sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return b.createdAt.localeCompare(a.createdAt);
    })
    .slice(0, 30);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">گزارش مالی و پرداختی‌ها</h1>
          <p className="page-subtitle">نمای کلی دریافتی‌ها و مانده‌حساب شاگردان</p>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card highlight">
          <div className="stat-label">کل دریافتی ثبت‌شده</div>
          <div className="stat-value" style={{ fontSize: 19 }}>
            {formatToman(totalReceived)}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">کل مانده‌حساب (طلب)</div>
          <div className="stat-value" style={{ fontSize: 19, color: 'var(--danger-text)' }}>
            {formatToman(totalBalance)}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">تعداد پرداخت‌های ثبت‌شده</div>
          <div className="stat-value">{toPersianDigits(payments.length)}</div>
        </div>
      </div>

      {debtors.length > 0 && (
        <div className="card" style={{ marginBottom: 16 }}>
          <div className="card-header">
            <strong>شاگردان دارای مانده‌حساب ({toPersianDigits(debtors.length)} نفر)</strong>
          </div>
          <div className="list-stack">
            {debtors.map(({ trainee, financials }) => (
              <div
                key={trainee.id}
                className="trainee-row"
                onClick={() => onSelectTrainee(trainee.id)}
              >
                <div>
                  <div style={{ fontWeight: 700, color: 'var(--royal-900)' }}>{trainee.fullName}</div>
                  <div style={{ fontSize: 12.5, color: 'var(--gray-500)' }}>
                    پرداخت‌شده: {formatToman(financials.totalPaid)} از{' '}
                    {formatToman(financials.totalPackagePrice)}
                  </div>
                </div>
                <span className="badge badge-danger">
                  مانده: {formatToman(financials.balance)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <strong>آخرین پرداخت‌های ثبت‌شده</strong>
        </div>
        {recentPayments.length === 0 ? (
          <div className="empty-state">هنوز پرداختی ثبت نشده است.</div>
        ) : (
          <div className="list-stack">
            {recentPayments.map((pay) => {
              const t = trainees.find((tr) => tr.id === pay.traineeId);
              return (
                <div
                  key={pay.id}
                  className="trainee-row"
                  onClick={() => t && onSelectTrainee(t.id)}
                >
                  <div>
                    <div style={{ fontWeight: 700, color: 'var(--royal-900)' }}>
                      {t?.fullName ?? 'شاگرد حذف‌شده'}
                    </div>
                    <div style={{ fontSize: 12.5, color: 'var(--gray-500)' }}>
                      {formatIsoToJalali(pay.date, true)} • {getPaymentMethodLabel(pay.method)}
                      {pay.notes ? ` • ${pay.notes}` : ''}
                    </div>
                  </div>
                  <strong style={{ color: 'var(--success-text)' }}>
                    {formatToman(pay.amount)}
                  </strong>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
