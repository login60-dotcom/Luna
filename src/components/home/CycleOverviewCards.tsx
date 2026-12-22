import { useMemo } from 'react';
import {
  Activity,
  CalendarDays,
  Flower2,
  HeartPulse,
  Pencil,
  Trash2,
} from 'lucide-react';
import { useLuna } from '@/src/context/LunaContext';
import {
  FLOW_OPTIONS,
  MEDICAL_DISCLAIMER,
  MOOD_OPTIONS,
  PHASE_META,
  SYMPTOM_OPTIONS,
} from '@/src/data/catalog';
import {
  formatDateByPreference,
  formatDayMonth,
  formatDaysRu,
} from '@/src/engine/dateUtils';
import type { ComputedCycle } from '@/src/types/luna';

interface CycleOverviewCardsProps {
  onEditCycle: (cycle: ComputedCycle) => void;
  onRequestDeleteCycle: (cycle: ComputedCycle) => void;
}

const CONFIDENCE_TEXT = {
  low: 'Низкая точность · предварительный прогноз',
  medium: 'Средняя точность · уточняется по истории',
  high: 'Высокая точность · стабильный цикл',
} as const;

export function CycleOverviewCards({
  onEditCycle,
  onRequestDeleteCycle,
}: CycleOverviewCardsProps) {
  const { state, prediction } = useLuna();
  const { settings, dailyLogs, customSymptoms } = state;

  const recentEntries = useMemo(() => {
    const items: Array<{
      id: string;
      date: string;
      title: string;
      detail: string;
      kind: 'log' | 'cycle';
      cycle?: ComputedCycle;
    }> = [];

    const logs = Object.values(dailyLogs).sort((a, b) =>
      b.date.localeCompare(a.date)
    );

    for (const log of logs) {
      const parts: string[] = [];
      if (log.flow) {
        const flowMeta = FLOW_OPTIONS.find((f) => f.id === log.flow);
        if (flowMeta) parts.push(`Выделения: ${flowMeta.shortLabel.toLowerCase()}`);
      }
      if (log.moods.length > 0) {
        const moodNames = log.moods
          .slice(0, 3)
          .map((id) => {
            const m = MOOD_OPTIONS.find((item) => item.id === id);
            return m ? `${m.emoji} ${m.label}` : '';
          })
          .filter(Boolean);
        if (moodNames.length > 0) parts.push(moodNames.join(', '));
      }
      if (log.symptoms.length > 0 || log.customSymptomIds.length > 0) {
        const labels = [
          ...log.symptoms.map(
            (id) => SYMPTOM_OPTIONS.find((s) => s.id === id)?.label ?? ''
          ),
          ...log.customSymptomIds.map(
            (id) => customSymptoms.find((s) => s.id === id)?.label ?? ''
          ),
        ].filter(Boolean);
        if (labels.length > 0) {
          parts.push(
            labels.length > 2
              ? `${labels.slice(0, 2).join(', ')} и ещё ${labels.length - 2}`
              : labels.join(', ')
          );
        }
      }
      if (log.note.trim()) {
        parts.push(`«${log.note.trim().slice(0, 60)}${log.note.trim().length > 60 ? '…' : ''}»`);
      }

      // Интимные отметки строго не выводятся на главном экране при включённой защите приватности
      if (!settings.hideIntimateOnHome && log.intimacy && log.intimacy.events.length > 0) {
        parts.push('Есть личная отметка');
      }

      if (parts.length > 0) {
        items.push({
          id: `log_${log.date}`,
          date: log.date,
          title: formatDateByPreference(log.date, settings.dateFormat),
          detail: parts.join(' · '),
          kind: 'log',
        });
      }
      if (items.length >= 4) break;
    }

    const recentCycles = [...prediction.computedCycles].reverse().slice(0, 3);
    for (const cycle of recentCycles) {
      const lengthLabel =
        cycle.cycleLength !== undefined
          ? `Цикл ${formatDaysRu(cycle.cycleLength)}`
          : 'Текущий цикл';
      const periodLabel =
        cycle.periodLength !== undefined
          ? `месячные ${formatDaysRu(cycle.periodLength)}`
          : 'дата окончания не указана';
      items.push({
        id: `cyc_${cycle.id}`,
        date: cycle.startDate,
        title: `Начало цикла · ${formatDateByPreference(
          cycle.startDate,
          settings.dateFormat
        )}`,
        detail: `${lengthLabel} · ${periodLabel}`,
        kind: 'cycle',
        cycle,
      });
    }

    return items.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
  }, [
    dailyLogs,
    customSymptoms,
    prediction.computedCycles,
    settings.dateFormat,
    settings.hideIntimateOnHome,
  ]);

  const phaseMeta = prediction.currentPhase
    ? PHASE_META[prediction.currentPhase]
    : null;

  return (
    <div className="space-y-5 lg:space-y-6">
      {/* Четыре ключевые карточки прогноза */}
      <section
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        aria-label="Ключевые показатели цикла"
      >
        <article className="luna-card rounded-3xl p-5 space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-luna-period">
            <span className="text-xs font-medium text-luna-text-muted">
              Следующие месячные
            </span>
            <CalendarDays className="h-4 w-4 shrink-0" aria-hidden="true" />
          </div>
          <p className="font-display text-3xl font-semibold text-luna-text tabular-nums leading-tight">
            {prediction.nextPeriodStart
              ? formatDayMonth(prediction.nextPeriodStart)
              : '—'}
          </p>
          <p className="text-xs text-luna-text-muted">
            {prediction.hasHistory
              ? prediction.isLate
                ? `Прогнозируемая задержка ${formatDaysRu(prediction.daysLate)}`
                : `Через ${formatDaysRu(prediction.daysUntilNextPeriod ?? 0)}`
              : 'Появится после первой записи'}
          </p>
        </article>

        <article className="luna-card rounded-3xl p-5 space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-luna-ovulation">
            <span className="text-xs font-medium text-luna-text-muted">
              Овуляция
            </span>
            <Flower2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          </div>
          <p className="font-display text-3xl font-semibold text-luna-text tabular-nums leading-tight">
            {prediction.ovulationDate
              ? formatDayMonth(prediction.ovulationDate)
              : '—'}
          </p>
          <p className="text-xs text-luna-text-muted">
            Приблизительная дата середины цикла
          </p>
        </article>

        <article className="luna-card rounded-3xl p-5 space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-luna-fertile">
            <span className="text-xs font-medium text-luna-text-muted">
              Фертильное окно
            </span>
            <HeartPulse className="h-4 w-4 shrink-0" aria-hidden="true" />
          </div>
          <p className="font-display text-2xl sm:text-[26px] font-semibold text-luna-text tabular-nums leading-tight">
            {prediction.fertileWindowStart && prediction.fertileWindowEnd
              ? `${formatDayMonth(prediction.fertileWindowStart)} – ${formatDayMonth(
                  prediction.fertileWindowEnd
                )}`
              : '—'}
          </p>
          <p className="text-xs text-luna-text-muted">
            Ориентировочный период цикла
          </p>
        </article>

        <article className="luna-card rounded-3xl p-5 space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-luna-accent">
            <span className="text-xs font-medium text-luna-text-muted">
              Продолжительность
            </span>
            <Activity className="h-4 w-4 shrink-0" aria-hidden="true" />
          </div>
          <p className="font-display text-3xl font-semibold text-luna-text tabular-nums leading-tight">
            {formatDaysRu(prediction.averageCycleLength)}
          </p>
          <p className="text-xs text-luna-text-muted tabular-nums">
            Месячные в среднем {formatDaysRu(prediction.averagePeriodLength)}
            {prediction.minCycleLength !== null &&
              prediction.maxCycleLength !== null &&
              ` · ${prediction.minCycleLength}–${prediction.maxCycleLength}`}
          </p>
        </article>
      </section>

      {/* Пояснение фазы и степени уверенности + Последние записи */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="luna-card rounded-3xl p-5 sm:p-6 lg:col-span-5 space-y-3">
          <p className="text-xs font-medium text-luna-accent">
            {CONFIDENCE_TEXT[prediction.confidence]}
          </p>
          {phaseMeta && (
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-luna-text">
                {phaseMeta.label}
              </h2>
              <p className="text-sm text-luna-text-muted leading-relaxed">
                {phaseMeta.summary}
              </p>
            </div>
          )}
          <p className="text-sm text-luna-text-muted leading-relaxed">
            {prediction.statusMessage}
          </p>
          <p className="text-xs text-luna-text-muted leading-relaxed border-t border-luna-border pt-3">
            {MEDICAL_DISCLAIMER}
          </p>
        </section>

        <section
          className="luna-card rounded-3xl p-5 sm:p-6 lg:col-span-7 space-y-4"
          aria-label="Последние записи"
        >
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-base font-semibold text-luna-text">
              Последние записи
            </h2>
            <span className="text-xs text-luna-text-muted tabular-nums">
              {prediction.computedCycles.length > 0
                ? `Всего циклов: ${prediction.computedCycles.length}`
                : 'Начните вести историю'}
            </span>
          </div>

          {recentEntries.length === 0 ? (
            <p className="text-sm text-luna-text-muted py-2 leading-relaxed">
              Здесь будут появляться ваши отмеченные циклы, настроение и заметки о самочувствии. Интимные записи по умолчанию скрыты с главного экрана.
            </p>
          ) : (
            <div className="divide-y divide-luna-border">
              {recentEntries.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-sm font-medium text-luna-text truncate tabular-nums">
                      {item.title}
                    </p>
                    <p className="text-xs text-luna-text-muted leading-snug">
                      {item.detail}
                    </p>
                  </div>

                  {item.kind === 'cycle' && item.cycle && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onEditCycle(item.cycle!)}
                        className="flex h-10 w-10 items-center justify-center rounded-xl text-luna-text-muted hover:bg-luna-surface-muted hover:text-luna-text transition-colors"
                        aria-label={`Редактировать цикл от ${item.cycle.startDate}`}
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRequestDeleteCycle(item.cycle!)}
                        className="flex h-10 w-10 items-center justify-center rounded-xl text-luna-text-muted hover:bg-luna-period-soft hover:text-luna-period transition-colors"
                        aria-label={`Удалить цикл от ${item.cycle.startDate}`}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
