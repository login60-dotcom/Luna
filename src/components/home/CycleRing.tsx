import { useMemo } from 'react';
import type { CyclePrediction } from '@/src/types/luna';
import { PHASE_META } from '@/src/data/catalog';
import { diffDaysISO, formatDaysRu } from '@/src/engine/dateUtils';

interface CycleRingProps {
  prediction: CyclePrediction;
  onPrimaryAction: () => void;
  primaryActionLabel: string;
}

const SIZE = 300;
const CENTER = SIZE / 2;
const RADIUS = 122;
const STROKE_WIDTH = 16;

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
): string {
  const safeSpan = Math.max(0.5, Math.min(359.5, endAngle - startAngle));
  const start = polarToCartesian(cx, cy, r, startAngle);
  const end = polarToCartesian(cx, cy, r, startAngle + safeSpan);
  const largeArcFlag = safeSpan <= 180 ? '0' : '1';
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArcFlag} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

export function CycleRing({
  prediction,
  onPrimaryAction,
  primaryActionLabel,
}: CycleRingProps) {
  const geometry = useMemo(() => {
    const cycleLen = Math.max(18, prediction.averageCycleLength);
    const periodDays = Math.min(prediction.averagePeriodLength, cycleLen - 4);
    const periodEndAngle = (periodDays / cycleLen) * 360;

    let fertileStartAngle: number | null = null;
    let fertileEndAngle: number | null = null;
    let ovulationAngle: number | null = null;
    let currentAngle: number | null = null;

    if (
      prediction.hasHistory &&
      prediction.currentCycleStart &&
      prediction.fertileWindowStart &&
      prediction.fertileWindowEnd &&
      prediction.ovulationDate
    ) {
      const fStartDay =
        diffDaysISO(prediction.fertileWindowStart, prediction.currentCycleStart) +
        1;
      const fEndDay =
        diffDaysISO(prediction.fertileWindowEnd, prediction.currentCycleStart) +
        1;
      const ovDay =
        diffDaysISO(prediction.ovulationDate, prediction.currentCycleStart) + 1;

      const clampDay = (d: number) => Math.max(1, Math.min(cycleLen, d));
      fertileStartAngle = ((clampDay(fStartDay) - 1) / cycleLen) * 360;
      fertileEndAngle = (clampDay(fEndDay) / cycleLen) * 360;
      ovulationAngle = ((clampDay(ovDay) - 0.5) / cycleLen) * 360;

      const dayPos = Math.max(
        0.5,
        Math.min(cycleLen, (prediction.currentCycleDay ?? 1) - 0.5)
      );
      currentAngle = (dayPos / cycleLen) * 360;
    }

    const marker =
      currentAngle !== null
        ? polarToCartesian(CENTER, CENTER, RADIUS, currentAngle)
        : null;
    const ovPoint =
      ovulationAngle !== null
        ? polarToCartesian(CENTER, CENTER, RADIUS, ovulationAngle)
        : null;

    return {
      periodPath: describeArc(CENTER, CENTER, RADIUS, 2, Math.max(6, periodEndAngle - 2)),
      fertilePath:
        fertileStartAngle !== null && fertileEndAngle !== null
          ? describeArc(CENTER, CENTER, RADIUS, fertileStartAngle, fertileEndAngle)
          : null,
      progressPath:
        currentAngle !== null
          ? describeArc(CENTER, CENTER, RADIUS, 0, Math.max(3, currentAngle))
          : null,
      marker,
      ovPoint,
    };
  }, [prediction]);

  const phaseLabel = prediction.currentPhase
    ? PHASE_META[prediction.currentPhase].shortLabel
    : 'Начало наблюдения';

  const statusText = !prediction.hasHistory
    ? 'Отметьте дату последних месячных'
    : prediction.isOnPeriodNow
      ? 'Идут отмеченные месячные'
      : prediction.isLate
        ? `Задержка: ${formatDaysRu(prediction.daysLate)}`
        : `До месячных: ${formatDaysRu(prediction.daysUntilNextPeriod ?? 0)}`;

  return (
    <div className="luna-card rounded-3xl p-6 sm:p-8 flex flex-col items-center gap-6">
      <div className="relative w-full max-w-[290px] sm:max-w-[300px] aspect-square flex items-center justify-center">
        <svg
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          className="h-full w-full"
          role="img"
          aria-label={
            prediction.hasHistory
              ? `День цикла ${prediction.currentCycleDay}, фаза ${phaseLabel}, ${statusText}`
              : 'Цикл ещё не отмечен'
          }
        >
          {/* Фоновая дорожка цикла */}
          <circle
            cx={CENTER}
            cy={CENTER}
            r={RADIUS}
            fill="none"
            stroke="var(--luna-ring-track)"
            strokeWidth={STROKE_WIDTH}
          />

          {/* Внутренний деликатный ореол */}
          <circle
            cx={CENTER}
            cy={CENTER}
            r={RADIUS - 24}
            fill="var(--luna-accent-soft)"
            opacity="0.38"
          />

          {prediction.hasHistory && (
            <>
              {/* Пройденная часть цикла */}
              {geometry.progressPath && (
                <path
                  d={geometry.progressPath}
                  fill="none"
                  stroke="var(--luna-accent)"
                  strokeWidth={STROKE_WIDTH}
                  strokeLinecap="round"
                  opacity="0.28"
                  className="transition-opacity duration-300"
                />
              )}

              {/* Отрезок менструации */}
              <path
                d={geometry.periodPath}
                fill="none"
                stroke="var(--luna-period)"
                strokeWidth={STROKE_WIDTH}
                strokeLinecap="round"
              />

              {/* Предполагаемое фертильное окно */}
              {geometry.fertilePath && (
                <path
                  d={geometry.fertilePath}
                  fill="none"
                  stroke="var(--luna-fertile)"
                  strokeWidth={STROKE_WIDTH}
                  strokeLinecap="round"
                  opacity="0.82"
                />
              )}

              {/* Значок предполагаемой овуляции */}
              {geometry.ovPoint && (
                <g>
                  <circle
                    cx={geometry.ovPoint.x}
                    cy={geometry.ovPoint.y}
                    r={6.5}
                    fill="var(--luna-surface)"
                    stroke="var(--luna-ovulation)"
                    strokeWidth={2.5}
                  />
                  <circle
                    cx={geometry.ovPoint.x}
                    cy={geometry.ovPoint.y}
                    r={2.4}
                    fill="var(--luna-ovulation)"
                  />
                </g>
              )}

              {/* Текущий день на дуге */}
              {geometry.marker && (
                <g>
                  <circle
                    cx={geometry.marker.x}
                    cy={geometry.marker.y}
                    r={10}
                    fill="var(--luna-surface)"
                    stroke="var(--luna-accent)"
                    strokeWidth={3.5}
                  />
                </g>
              )}
            </>
          )}
        </svg>

        {/* Центральная типографика */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-10">
          <p className="text-xs font-medium text-luna-text-muted tracking-wide">
            {phaseLabel}
          </p>

          <div className="mt-1 flex flex-col items-center">
            <span className="font-display text-6xl sm:text-[64px] font-semibold leading-none text-luna-text tabular-nums">
              {prediction.currentCycleDay ?? '—'}
            </span>
            <span className="mt-1 text-xs font-medium text-luna-text-muted">
              {prediction.hasHistory ? 'день цикла' : 'цикл не начат'}
            </span>
          </div>

          <p
            className={`mt-3 text-xs sm:text-[13px] font-semibold leading-snug max-w-[165px] ${
              prediction.isOnPeriodNow || prediction.isLate
                ? 'text-luna-period'
                : 'text-luna-accent'
            }`}
          >
            {statusText}
          </p>
        </div>
      </div>

      {/* Легенда дуги без пилюль */}
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[11px] text-luna-text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span
            className="h-2.5 w-2.5 rounded-full bg-luna-period"
            aria-hidden="true"
          />
          <span>Месячные</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="h-2.5 w-2.5 rounded-full bg-luna-fertile"
            aria-hidden="true"
          />
          <span>Фертильное окно</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="h-2.5 w-2.5 rounded-full border-2 border-luna-ovulation bg-luna-surface"
            aria-hidden="true"
          />
          <span>Овуляция</span>
        </span>
      </div>

      <button
        type="button"
        onClick={onPrimaryAction}
        className={`flex min-h-[48px] w-full max-w-[260px] items-center justify-center rounded-2xl px-6 py-3 text-sm font-semibold transition-colors ${
          prediction.isOnPeriodNow
            ? 'bg-luna-period text-white hover:opacity-92'
            : 'bg-luna-accent text-white hover:bg-luna-accent-hover'
        }`}
      >
        {primaryActionLabel}
      </button>
    </div>
  );
}
