import type { StatsReport } from '@/src/types/luna';
import { formatCyclesRu, formatDaysRu } from '@/src/engine/dateUtils';

interface StatsSummaryProps {
  report: StatsReport;
}

export function StatsSummary({ report }: StatsSummaryProps) {
  const cards = [
    {
      label: 'Средняя длина цикла',
      value:
        report.averageCycleLength !== null
          ? formatDaysRu(report.averageCycleLength)
          : '—',
      hint:
        report.cycleLengthSeries.length > 0
          ? 'По завершённым циклам'
          : 'Нужно минимум 2 начала цикла',
    },
    {
      label: 'Самый короткий цикл',
      value:
        report.minCycleLength !== null
          ? formatDaysRu(report.minCycleLength)
          : '—',
      hint: 'За выбранный период',
    },
    {
      label: 'Самый длинный цикл',
      value:
        report.maxCycleLength !== null
          ? formatDaysRu(report.maxCycleLength)
          : '—',
      hint: 'За выбранный период',
    },
    {
      label: 'Средние месячные',
      value:
        report.averagePeriodLength !== null
          ? `${report.averagePeriodLength} дн.`
          : '—',
      hint: 'По записям с датой окончания',
    },
    {
      label: 'Зарегистрировано циклов',
      value: formatCyclesRu(report.totalLoggedCycles),
      hint: `За ${report.rangeMonths} мес. · дней с записями: ${report.loggedDaysCount}`,
    },
  ];

  return (
    <section
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5"
      aria-label="Сводные показатели за выбранный период"
    >
      {cards.map((card) => (
        <article
          key={card.label}
          className="luna-card rounded-3xl p-5 flex flex-col justify-between gap-2"
        >
          <p className="text-xs font-medium text-luna-text-muted leading-snug">
            {card.label}
          </p>
          <p className="font-display text-3xl font-semibold text-luna-text tabular-nums leading-tight">
            {card.value}
          </p>
          <p className="text-[11px] text-luna-text-muted leading-snug">
            {card.hint}
          </p>
        </article>
      ))}
    </section>
  );
}
