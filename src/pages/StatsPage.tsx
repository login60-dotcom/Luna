import { useMemo, useState } from 'react';
import { CalendarPlus, Pencil, Trash2 } from 'lucide-react';
import { useLuna } from '@/src/context/LunaContext';
import { buildStatsReport } from '@/src/engine/statsEngine';
import { formatDateByPreference, formatDaysRu } from '@/src/engine/dateUtils';
import { StatsSummary } from '@/src/components/stats/StatsSummary';
import { StatsCharts } from '@/src/components/stats/StatsCharts';
import { PeriodSheet } from '@/src/components/tracking/PeriodSheet';
import { ConfirmDialog } from '@/src/components/common/ConfirmDialog';
import type { ComputedCycle } from '@/src/types/luna';

const RANGE_OPTIONS: Array<{ value: 3 | 6 | 12; label: string }> = [
  { value: 3, label: '3 месяца' },
  { value: 6, label: '6 месяцев' },
  { value: 12, label: '12 месяцев' },
];

export function StatsPage() {
  const { state, prediction, today, deleteCycle } = useLuna();
  const [rangeMonths, setRangeMonths] = useState<3 | 6 | 12>(6);

  const [periodSheetOpen, setPeriodSheetOpen] = useState(false);
  const [editingCycle, setEditingCycle] = useState<ComputedCycle | null>(null);
  const [cycleToDelete, setCycleToDelete] = useState<ComputedCycle | null>(null);

  const report = useMemo(
    () =>
      buildStatsReport(
        prediction,
        state.dailyLogs,
        state.customSymptoms,
        rangeMonths,
        today
      ),
    [prediction, state.dailyLogs, state.customSymptoms, rangeMonths, today]
  );

  const allCyclesDesc = useMemo(
    () => [...prediction.computedCycles].reverse(),
    [prediction.computedCycles]
  );

  return (
    <div className="luna-fade-in space-y-6 lg:space-y-8">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-luna-text leading-tight">
            Статистика
          </h1>
          <p className="text-sm text-luna-text-muted">
            Изменения длины цикла, длительности месячных, симптомов и настроения.
          </p>
        </div>

        <div
          className="inline-flex items-center gap-1 p-1 rounded-2xl bg-luna-surface-muted self-start sm:self-auto"
          role="group"
          aria-label="Период статистики"
        >
          {RANGE_OPTIONS.map((opt) => {
            const active = rangeMonths === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setRangeMonths(opt.value)}
                aria-pressed={active}
                className={`min-h-[40px] rounded-xl px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-luna-surface text-luna-text shadow-sm'
                    : 'text-luna-text-muted hover:text-luna-text'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </header>

      <StatsSummary report={report} />

      <StatsCharts report={report} />

      {/* Полная история циклов */}
      <section className="luna-card rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h2 className="text-base font-semibold text-luna-text">
              История месячных
            </h2>
            <p className="text-xs text-luna-text-muted">
              Все сохранённые циклы на этом устройстве
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingCycle(null);
              setPeriodSheetOpen(true);
            }}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-luna-accent px-4 py-2 text-xs sm:text-sm font-medium text-white hover:bg-luna-accent-hover transition-colors whitespace-nowrap"
          >
            <CalendarPlus className="h-4 w-4" aria-hidden="true" />
            <span>Добавить цикл</span>
          </button>
        </div>

        {allCyclesDesc.length === 0 ? (
          <p className="text-sm text-luna-text-muted py-3">
            История циклов пока пуста. Добавьте первую запись, и LUNA начнёт строить статистику.
          </p>
        ) : (
          <div className="divide-y divide-luna-border">
            {allCyclesDesc.map((cycle) => (
              <div
                key={cycle.id}
                className="flex items-center justify-between gap-4 py-3.5"
              >
                <div className="space-y-0.5 min-w-0">
                  <p className="text-sm font-medium text-luna-text tabular-nums">
                    {formatDateByPreference(
                      cycle.startDate,
                      state.settings.dateFormat
                    )}
                    {cycle.endDate
                      ? ` — ${formatDateByPreference(
                          cycle.endDate,
                          state.settings.dateFormat
                        )}`
                      : ' — дата окончания не указана'}
                  </p>
                  <p className="text-xs text-luna-text-muted tabular-nums">
                    {cycle.cycleLength !== undefined
                      ? `Длина цикла: ${formatDaysRu(cycle.cycleLength)}${
                          cycle.isOutlier ? ' (вне типичного диапазона)' : ''
                        }`
                      : 'Текущий цикл'}
                    {cycle.periodLength !== undefined
                      ? ` · месячные ${formatDaysRu(cycle.periodLength)}`
                      : ''}
                  </p>
                  {cycle.note.trim() && (
                    <p className="text-xs text-luna-text-muted/85 italic pt-0.5">
                      «{cycle.note.trim()}»
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCycle(cycle);
                      setPeriodSheetOpen(true);
                    }}
                    className="flex h-10 w-10 items-center justify-center rounded-xl text-luna-text-muted hover:bg-luna-surface-muted hover:text-luna-text transition-colors"
                    aria-label={`Редактировать цикл от ${cycle.startDate}`}
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setCycleToDelete(cycle)}
                    className="flex h-10 w-10 items-center justify-center rounded-xl text-luna-text-muted hover:bg-luna-period-soft hover:text-luna-period transition-colors"
                    aria-label={`Удалить цикл от ${cycle.startDate}`}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <PeriodSheet
        isOpen={periodSheetOpen}
        onClose={() => setPeriodSheetOpen(false)}
        editingCycle={editingCycle}
        onRequestDelete={(c) => setCycleToDelete(c)}
      />

      <ConfirmDialog
        isOpen={Boolean(cycleToDelete)}
        onClose={() => setCycleToDelete(null)}
        onConfirm={() => {
          if (cycleToDelete) deleteCycle(cycleToDelete.id);
        }}
        title="Удалить запись о цикле?"
        description={
          cycleToDelete
            ? `Цикл от ${formatDateByPreference(
                cycleToDelete.startDate,
                state.settings.dateFormat
              )} будет удалён из истории.`
            : ''
        }
        confirmLabel="Удалить"
        cancelLabel="Оставить"
        isDestructive
      />
    </div>
  );
}
