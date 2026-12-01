import { describe, expect, it } from 'vitest';
import {
  computePackageStats,
  computeTraineeFinancials,
  computeWeightProgress,
} from './domain';
import type { PaymentRecord, SessionRecord, WeightRecord } from '../types/models';

describe('EMS domain calculations', () => {
  it('calculates remaining sessions accurately with completed and both cancellation types', () => {
    const pkg = { id: 'pkg1', totalSessions: 8 };
    const sessions: SessionRecord[] = [
      { id: 's1', traineeId: 't1', traineePackageId: 'pkg1', type: 'completed', date: '2026-01-01', createdAt: '1' },
      { id: 's2', traineeId: 't1', traineePackageId: 'pkg1', type: 'completed', date: '2026-01-03', createdAt: '2' },
      { id: 's3', traineeId: 't1', traineePackageId: 'pkg1', type: 'cancelled_deducted', date: '2026-01-05', createdAt: '3' },
      { id: 's4', traineeId: 't1', traineePackageId: 'pkg1', type: 'cancelled_free', date: '2026-01-07', createdAt: '4' },
      { id: 's5', traineeId: 't1', traineePackageId: 'other', type: 'completed', date: '2026-01-09', createdAt: '5' },
    ];

    const stats = computePackageStats(pkg, sessions);
    expect(stats.completedCount).toBe(2);
    expect(stats.cancelledDeductedCount).toBe(1);
    expect(stats.cancelledFreeCount).toBe(1);
    expect(stats.consumedSessions).toBe(3);
    expect(stats.remainingSessions).toBe(5);
  });

  it('computes trainee financial balance correctly', () => {
    const pkgs = [{ price: 4800000 }, { price: 6800000 }];
    const payments: Pick<PaymentRecord, 'amount'>[] = [
      { amount: 4800000 },
      { amount: 3000000 },
    ];

    const financials = computeTraineeFinancials(pkgs, payments);
    expect(financials.totalPackagePrice).toBe(11600000);
    expect(financials.totalPaid).toBe(7800000);
    expect(financials.balance).toBe(3800000);
  });

  it('computes weight progress sorted by date', () => {
    const weights: WeightRecord[] = [
      { id: 'w2', traineeId: 't1', weightKg: 74.2, date: '2026-02-01', createdAt: '2' },
      { id: 'w1', traineeId: 't1', weightKg: 78.0, date: '2026-01-01', createdAt: '1' },
      { id: 'w3', traineeId: 't1', weightKg: 72.5, date: '2026-03-01', createdAt: '3' },
    ];

    const progress = computeWeightProgress(weights);
    expect(progress.initialWeight).toBe(78.0);
    expect(progress.latestWeight).toBe(72.5);
    expect(progress.deltaKg).toBe(-5.5);
  });
});
