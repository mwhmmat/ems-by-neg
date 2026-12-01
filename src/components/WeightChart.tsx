import type { WeightRecord } from '../types/models';
import { formatIsoToJalali, toPersianDigits } from '../utils/jalali';

interface WeightChartProps {
  records: WeightRecord[];
}

export function WeightChart({ records }: WeightChartProps) {
  if (records.length === 0) {
    return (
      <div className="empty-state" style={{ padding: '24px 12px' }}>
        هنوز وزنی ثبت نشده است.
      </div>
    );
  }

  if (records.length === 1) {
    return (
      <div
        style={{
          background: 'var(--royal-50)',
          border: '1px solid var(--royal-100)',
          borderRadius: 12,
          padding: 16,
          textAlign: 'center',
          color: 'var(--royal-900)',
        }}
      >
        اولین وزن ثبت‌شده: <strong>{toPersianDigits(records[0].weightKg)} کیلوگرم</strong> (
        {formatIsoToJalali(records[0].date)}) — با ثبت وزن‌های بعدی نمودار رسم می‌شود.
      </div>
    );
  }

  const width = 560;
  const height = 210;
  const padX = 44;
  const padTop = 22;
  const padBottom = 38;
  const plotW = width - padX * 2;
  const plotH = height - padTop - padBottom;

  const weights = records.map((r) => r.weightKg);
  const minW = Math.min(...weights);
  const maxW = Math.max(...weights);
  const span = Math.max(2, maxW - minW);
  const yMin = minW - span * 0.15;
  const yMax = maxW + span * 0.15;

  const points = records.map((r, i) => {
    const x = padX + (i / (records.length - 1)) * plotW;
    const y = padTop + ((yMax - r.weightKg) / (yMax - yMin)) * plotH;
    return { x, y, record: r };
  });

  const linePath = points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(
    padTop + plotH
  ).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`;

  return (
    <div style={{ width: '100%', overflowX: 'auto' }}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: '100%', minWidth: 320, height: 'auto', display: 'block' }}
        role="img"
        aria-label="نمودار تغییرات وزن"
      >
        <defs>
          <linearGradient id="weightAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1E3A8A" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#1E3A8A" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {/* Grid lines */}
        {[0, 0.5, 1].map((ratio) => {
          const y = padTop + ratio * plotH;
          const labelVal = (yMax - ratio * (yMax - yMin)).toFixed(1);
          return (
            <g key={ratio}>
              <line
                x1={padX}
                y1={y}
                x2={width - padX}
                y2={y}
                stroke="#E5E7EB"
                strokeDasharray="4 4"
              />
              <text
                x={padX - 6}
                y={y + 4}
                textAnchor="end"
                fontSize="11"
                fill="#6B7280"
              >
                {toPersianDigits(labelVal)}
              </text>
            </g>
          );
        })}

        <path d={areaPath} fill="url(#weightAreaGrad)" />
        <path d={linePath} fill="none" stroke="#1E3A8A" strokeWidth="3" strokeLinecap="round" />

        {points.map((p, idx) => {
          const showDateLabel =
            idx === 0 || idx === points.length - 1 || points.length <= 6;
          return (
            <g key={p.record.id}>
              <circle cx={p.x} cy={p.y} r="5" fill="#FFFFFF" stroke="#1E3A8A" strokeWidth="2.5" />
              <text
                x={p.x}
                y={p.y - 10}
                textAnchor="middle"
                fontSize="11"
                fontWeight="700"
                fill="#1E3A8A"
              >
                {toPersianDigits(p.record.weightKg)}
              </text>
              {showDateLabel && (
                <text
                  x={p.x}
                  y={height - 10}
                  textAnchor="middle"
                  fontSize="10.5"
                  fill="#6B7280"
                >
                  {formatIsoToJalali(p.record.date)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
