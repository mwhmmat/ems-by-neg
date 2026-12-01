import type {
  PackageTemplate,
  PaymentRecord,
  SessionRecord,
  TraineePackage,
  WeightRecord,
} from '../types/models';

export interface PackageStats {
  totalSessions: number;
  completedCount: number;
  cancelledDeductedCount: number;
  cancelledFreeCount: number;
  consumedSessions: number;
  remainingSessions: number;
}

export function computePackageStats(
  pkg: Pick<TraineePackage, 'id' | 'totalSessions'>,
  sessions: SessionRecord[]
): PackageStats {
  const pkgSessions = sessions.filter((s) => s.traineePackageId === pkg.id);
  let completedCount = 0;
  let cancelledDeductedCount = 0;
  let cancelledFreeCount = 0;

  for (const s of pkgSessions) {
    if (s.type === 'completed') completedCount += 1;
    else if (s.type === 'cancelled_deducted') cancelledDeductedCount += 1;
    else if (s.type === 'cancelled_free') cancelledFreeCount += 1;
  }

  const consumedSessions = completedCount + cancelledDeductedCount;
  const remainingSessions = Math.max(0, pkg.totalSessions - consumedSessions);

  return {
    totalSessions: pkg.totalSessions,
    completedCount,
    cancelledDeductedCount,
    cancelledFreeCount,
    consumedSessions,
    remainingSessions,
  };
}

export interface TraineeFinancials {
  totalPackagePrice: number;
  totalPaid: number;
  balance: number; // positive means debt remaining
}

export function computeTraineeFinancials(
  packages: Pick<TraineePackage, 'price'>[],
  payments: Pick<PaymentRecord, 'amount'>[]
): TraineeFinancials {
  const totalPackagePrice = packages.reduce((sum, p) => sum + (p.price || 0), 0);
  const totalPaid = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
  return {
    totalPackagePrice,
    totalPaid,
    balance: totalPackagePrice - totalPaid,
  };
}

export interface WeightProgress {
  initialWeight?: number;
  latestWeight?: number;
  deltaKg?: number;
  sortedRecords: WeightRecord[];
}

export function computeWeightProgress(
  records: WeightRecord[],
  initialWeightFallback?: number
): WeightProgress {
  const sorted = [...records].sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return a.createdAt.localeCompare(b.createdAt);
  });

  if (sorted.length === 0) {
    return {
      initialWeight: initialWeightFallback,
      latestWeight: initialWeightFallback,
      deltaKg: undefined,
      sortedRecords: [],
    };
  }

  const first = sorted[0].weightKg;
  const latest = sorted[sorted.length - 1].weightKg;
  const deltaKg = Number((latest - first).toFixed(1));

  return {
    initialWeight: first,
    latestWeight: latest,
    deltaKg,
    sortedRecords: sorted,
  };
}

export const DEFAULT_PACKAGE_TEMPLATES: Omit<PackageTemplate, 'id' | 'createdAt' | 'updatedAt'>[] = [
  {
    name: 'پکیج ۸ جلسه‌ای EMS',
    totalSessions: 8,
    price: 4800000,
    validityDays: 35,
    description: '۲ جلسه در هفته — مناسب شروع یا تثبیت',
    isActive: true,
  },
  {
    name: 'پکیج ۱۲ جلسه‌ای EMS',
    totalSessions: 12,
    price: 6800000,
    validityDays: 50,
    description: '۲ تا ۳ جلسه در هفته — پکیج استاندارد چربی‌سوزی و فرم‌دهی',
    isActive: true,
  },
  {
    name: 'پکیج ۱۶ جلسه‌ای ویژه',
    totalSessions: 16,
    price: 8800000,
    validityDays: 65,
    description: 'پکیج کامل دوماهه همراه با پیگیری وزن و برنامه',
    isActive: true,
  },
];
