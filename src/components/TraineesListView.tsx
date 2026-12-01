import { useState } from 'react';
import { Plus, Search, ChevronLeft, FileText } from 'lucide-react';
import type {
  ConsentFormFile,
  PaymentRecord,
  SessionRecord,
  Trainee,
  TraineePackage,
} from '../types/models';
import { computePackageStats, computeTraineeFinancials } from '../utils/domain';
import { formatToman } from '../utils/format';
import { toPersianDigits } from '../utils/jalali';

interface TraineesListViewProps {
  trainees: Trainee[];
  traineePackages: TraineePackage[];
  sessions: SessionRecord[];
  payments: PaymentRecord[];
  consentForms: ConsentFormFile[];
  onOpenNewTrainee: () => void;
  onSelectTrainee: (id: string) => void;
}

export function TraineesListView({
  trainees,
  traineePackages,
  sessions,
  payments,
  consentForms,
  onOpenNewTrainee,
  onSelectTrainee,
}: TraineesListViewProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'low' | 'debt'>('all');

  const enriched = trainees
    .map((t) => {
      const tPkgs = traineePackages
        .filter((p) => p.traineeId === t.id)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      const tSessions = sessions.filter((s) => s.traineeId === t.id);
      const tPayments = payments.filter((p) => p.traineeId === t.id);
      const tForms = consentForms.filter((f) => f.traineeId === t.id);

      const activePkg =
        tPkgs.find((p) => computePackageStats(p, tSessions).remainingSessions > 0) ?? tPkgs[0];
      const pkgStats = activePkg ? computePackageStats(activePkg, tSessions) : null;
      const financials = computeTraineeFinancials(tPkgs, tPayments);

      return {
        trainee: t,
        activePkg,
        pkgStats,
        financials,
        formsCount: tForms.length,
      };
    })
    .filter(({ trainee, pkgStats, financials }) => {
      const q = search.trim().toLowerCase();
      if (q) {
        const matchName = trainee.fullName.toLowerCase().includes(q);
        const matchPhone = trainee.phone.includes(q);
        if (!matchName && !matchPhone) return false;
      }
      if (filter === 'low') {
        return pkgStats != null && pkgStats.remainingSessions <= 2;
      }
      if (filter === 'debt') {
        return financials.balance > 0;
      }
      return true;
    })
    .sort((a, b) => a.trainee.fullName.localeCompare(b.trainee.fullName, 'fa'));

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">لیست شاگردان</h1>
          <p className="page-subtitle">مجموع {toPersianDigits(trainees.length)} شاگرد ثبت‌شده</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={onOpenNewTrainee}>
          <Plus size={18} />
          ثبت‌نام شاگرد جدید
        </button>
      </div>

      <div className="card" style={{ marginBottom: 14 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          <div className="search-box">
            <Search size={18} />
            <input
              className="input"
              placeholder="جستجو با نام یا شماره موبایل..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`tab-btn ${filter === 'all' ? 'active' : ''}`}
              onClick={() => setFilter('all')}
            >
              همه
            </button>
            <button
              type="button"
              className={`tab-btn ${filter === 'low' ? 'active' : ''}`}
              onClick={() => setFilter('low')}
            >
              پکیج رو به اتمام
            </button>
            <button
              type="button"
              className={`tab-btn ${filter === 'debt' ? 'active' : ''}`}
              onClick={() => setFilter('debt')}
            >
              بدهکار
            </button>
          </div>
        </div>
      </div>

      {enriched.length === 0 ? (
        <div className="empty-state">
          {trainees.length === 0
            ? 'هنوز شاگردی ثبت نشده است.'
            : 'شاگردی با این مشخصات پیدا نشد.'}
        </div>
      ) : (
        <div className="list-stack">
          {enriched.map(({ trainee, activePkg, pkgStats, financials, formsCount }) => (
            <div
              key={trainee.id}
              className="trainee-row"
              onClick={() => onSelectTrainee(trainee.id)}
            >
              <div>
                <div style={{ fontWeight: 800, fontSize: 15.5, color: 'var(--royal-900)' }}>
                  {trainee.fullName}
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--gray-500)', marginTop: 2 }}>
                  {toPersianDigits(trainee.phone)}
                  {activePkg ? ` • ${activePkg.packageName}` : ''}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                  {pkgStats ? (
                    <span
                      className={`badge ${
                        pkgStats.remainingSessions === 0
                          ? 'badge-danger'
                          : pkgStats.remainingSessions <= 2
                          ? 'badge-warning'
                          : 'badge-royal'
                      }`}
                    >
                      باقی‌مانده: {toPersianDigits(pkgStats.remainingSessions)} از{' '}
                      {toPersianDigits(pkgStats.totalSessions)}
                    </span>
                  ) : (
                    <span className="badge badge-gray">بدون پکیج</span>
                  )}

                  {financials.balance > 0 ? (
                    <span className="badge badge-danger">
                      مانده: {formatToman(financials.balance)}
                    </span>
                  ) : financials.totalPackagePrice > 0 ? (
                    <span className="badge badge-success">تسویه</span>
                  ) : null}

                  {formsCount > 0 && (
                    <span className="badge badge-gray">
                      <FileText size={12} />
                      {toPersianDigits(formsCount)} فرم
                    </span>
                  )}
                </div>
              </div>

              <ChevronLeft size={20} color="#6B7280" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
