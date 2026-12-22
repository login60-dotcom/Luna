import { useEffect, useState } from 'react';
import {
  CalendarPlus,
  Droplets,
  Flower2,
  Heart,
  Lock,
  Pencil,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { useLuna } from '@/src/context/LunaContext';
import {
  FLOW_OPTIONS,
  MOOD_OPTIONS,
  PHASE_META,
  SCALE_LABELS,
  SYMPTOM_OPTIONS,
} from '@/src/data/catalog';
import { getDayCycleInfo } from '@/src/engine/cycleEngine';
import {
  addDaysISO,
  compareISO,
  formatDateByPreference,
  formatWeekdayLong,
} from '@/src/engine/dateUtils';
import { WellnessSheet } from '@/src/components/tracking/WellnessSheet';
import { IntimacySheet } from '@/src/components/tracking/IntimacySheet';
import type {
  ComputedCycle,
  FlowIntensity,
  ISODateString,
  MoodId,
  SymptomId,
} from '@/src/types/luna';

interface DayDetailContentProps {
  date: ISODateString;
  onAddPeriodForDate: (date: ISODateString) => void;
  onEditCycle: (cycle: ComputedCycle) => void;
}

const STATUS_LABELS = {
  actual_period: 'Фактические месячные',
  predicted_period: 'Прогнозируемые месячные',
  ovulation: 'Предполагаемая овуляция',
  fertile: 'Предполагаемое фертильное окно',
  regular: 'Обычный день цикла',
} as const;

export function DayDetailContent({
  date,
  onAddPeriodForDate,
  onEditCycle,
}: DayDetailContentProps) {
  const {
    state,
    prediction,
    today,
    getDailyLog,
    upsertDailyLog,
    deleteDailyLog,
    pushToast,
  } = useLuna();

  const log = getDailyLog(date);
  const info = getDayCycleInfo(
    date,
    prediction,
    state.settings,
    state.dailyLogs,
    today
  );
  const isFuture = compareISO(date, today) > 0;

  const [noteDraft, setNoteDraft] = useState(log.note);
  const [wellnessOpen, setWellnessOpen] = useState(false);
  const [intimacyOpen, setIntimacyOpen] = useState(false);

  useEffect(() => {
    setNoteDraft(log.note);
  }, [date, log.note]);

  const matchingCycle = prediction.computedCycles.find((cycle) => {
    const end =
      cycle.endDate ??
      addDaysISO(cycle.startDate, prediction.averagePeriodLength - 1);
    return compareISO(date, cycle.startDate) >= 0 && compareISO(date, end) <= 0;
  });

  const metricEntries = (
    ['energy', 'sleepQuality', 'libido', 'appetite', 'activity'] as const
  )
    .map((key) => ({
      key,
      label: SCALE_LABELS[key].title,
      value: log.metrics[key],
      text: log.metrics[key]
        ? SCALE_LABELS[key].levels[log.metrics[key]!]
        : null,
    }))
    .filter((item) => item.value !== undefined);

  const hasAnyLog = Boolean(
    log.flow ||
      log.moods.length > 0 ||
      log.symptoms.length > 0 ||
      log.customSymptomIds.length > 0 ||
      metricEntries.length > 0 ||
      (log.intimacy &&
        (log.intimacy.events.length > 0 || log.intimacy.note.trim())) ||
      log.note.trim()
  );

  const toggleFlow = (flow: FlowIntensity) => {
    const next = log.flow === flow ? undefined : flow;
    upsertDailyLog({ ...log, flow: next });
    pushToast(next ? 'Интенсивность сохранена' : 'Отметка выделений снята');
  };

  const toggleMood = (moodId: MoodId) => {
    const exists = log.moods.includes(moodId);
    const nextMoods = exists
      ? log.moods.filter((m) => m !== moodId)
      : [...log.moods, moodId];
    upsertDailyLog({ ...log, moods: nextMoods });
  };

  const toggleSymptom = (symptomId: SymptomId) => {
    const exists = log.symptoms.includes(symptomId);
    const nextSymptoms = exists
      ? log.symptoms.filter((s) => s !== symptomId)
      : [...log.symptoms, symptomId];
    upsertDailyLog({ ...log, symptoms: nextSymptoms });
  };

  const handleSaveNote = () => {
    upsertDailyLog({ ...log, note: noteDraft.trim() });
    pushToast(noteDraft.trim() ? 'Заметка сохранена' : 'Заметка очищена');
  };

  const phaseMeta = info.phase ? PHASE_META[info.phase] : null;
  const intimacyCount = log.intimacy?.events.length ?? 0;

  return (
    <div className="space-y-5">
      {/* Сводка дня */}
      <div className="space-y-1">
        <p className="text-xs text-luna-text-muted capitalize">
          {formatWeekdayLong(date)}
          {info.isToday ? ' · сегодня' : ''}
        </p>
        <h3 className="font-display text-2xl font-semibold text-luna-text leading-tight">
          {formatDateByPreference(date, state.settings.dateFormat)}
        </h3>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-luna-text-muted pt-0.5">
          {info.cycleDay !== null && (
            <span className="font-medium text-luna-text tabular-nums">
              {info.cycleDay}-й день цикла
            </span>
          )}
          {info.cycleDay !== null && phaseMeta && (
            <span aria-hidden="true">·</span>
          )}
          {phaseMeta && <span>{phaseMeta.shortLabel}</span>}
          {info.status !== 'regular' && (
            <>
              <span aria-hidden="true">·</span>
              <span
                className={`inline-flex items-center gap-1 font-medium ${
                  info.status === 'actual_period' ||
                  info.status === 'predicted_period'
                    ? 'text-luna-period'
                    : 'text-luna-ovulation'
                }`}
              >
                {info.status === 'ovulation' && (
                  <Flower2 className="h-3 w-3" aria-hidden="true" />
                )}
                {STATUS_LABELS[info.status]}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Управление циклом / месячными */}
      <div className="space-y-3 border-t border-luna-border pt-4">
        <div className="flex items-center justify-between gap-2">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-luna-text">
            <Droplets
              className="h-3.5 w-3.5 text-luna-period"
              aria-hidden="true"
            />
            <span>Месячные</span>
          </p>

          {!isFuture &&
            (matchingCycle ? (
              <button
                type="button"
                onClick={() => onEditCycle(matchingCycle)}
                className="inline-flex items-center gap-1 text-xs font-medium text-luna-accent hover:underline"
              >
                <Pencil className="h-3 w-3" aria-hidden="true" />
                <span>Изменить цикл</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onAddPeriodForDate(date)}
                className="inline-flex items-center gap-1 text-xs font-medium text-luna-accent hover:underline"
              >
                <CalendarPlus className="h-3 w-3" aria-hidden="true" />
                <span>Начало цикла здесь</span>
              </button>
            ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-1.5">
          {FLOW_OPTIONS.map((opt) => {
            const active = log.flow === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                disabled={isFuture}
                onClick={() => toggleFlow(opt.id)}
                aria-pressed={active}
                className={`min-h-[42px] rounded-xl border px-2.5 py-2 text-xs font-medium transition-colors disabled:opacity-45 disabled:cursor-not-allowed ${
                  active
                    ? 'border-luna-period bg-luna-period-soft text-luna-period'
                    : 'border-luna-border bg-luna-bg text-luna-text-muted hover:bg-luna-surface-muted hover:text-luna-text'
                }`}
              >
                {opt.shortLabel}
              </button>
            );
          })}
        </div>
        {isFuture && (
          <p className="text-[11px] text-luna-text-muted">
            Фактические выделения можно отмечать для текущей или прошедших дат.
          </p>
        )}
      </div>

      {/* Настроение */}
      <div className="space-y-2.5 border-t border-luna-border pt-4">
        <p className="text-xs font-semibold text-luna-text">Настроение</p>
        <div className="grid grid-cols-2 gap-1.5">
          {MOOD_OPTIONS.map((opt) => {
            const active = log.moods.includes(opt.id);
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => toggleMood(opt.id)}
                aria-pressed={active}
                className={`flex min-h-[40px] items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left text-xs transition-colors ${
                  active
                    ? 'border-luna-accent bg-luna-accent-soft text-luna-text font-medium'
                    : 'border-luna-border bg-luna-bg text-luna-text-muted hover:bg-luna-surface-muted hover:text-luna-text'
                }`}
              >
                <span aria-hidden="true">{opt.emoji}</span>
                <span className="truncate">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Симптомы и показатели самочувствия */}
      <div className="space-y-2.5 border-t border-luna-border pt-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold text-luna-text">
            Симптомы и самочувствие
          </p>
          <button
            type="button"
            onClick={() => setWellnessOpen(true)}
            className="inline-flex items-center gap-1 text-xs font-medium text-luna-accent hover:underline"
          >
            <SlidersHorizontal className="h-3 w-3" aria-hidden="true" />
            <span>Подробнее</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {SYMPTOM_OPTIONS.slice(0, 6).map((sym) => {
            const active = log.symptoms.includes(sym.id);
            return (
              <button
                key={sym.id}
                type="button"
                onClick={() => toggleSymptom(sym.id)}
                aria-pressed={active}
                className={`min-h-[38px] rounded-xl border px-2.5 py-1.5 text-xs transition-colors ${
                  active
                    ? 'border-luna-accent bg-luna-accent-soft text-luna-accent font-medium'
                    : 'border-luna-border bg-luna-bg text-luna-text-muted hover:bg-luna-surface-muted hover:text-luna-text'
                }`}
              >
                {sym.label}
              </button>
            );
          })}
          {state.customSymptoms.map((sym) => {
            const active = log.customSymptomIds.includes(sym.id);
            return (
              <button
                key={sym.id}
                type="button"
                onClick={() => {
                  const next = active
                    ? log.customSymptomIds.filter((id) => id !== sym.id)
                    : [...log.customSymptomIds, sym.id];
                  upsertDailyLog({ ...log, customSymptomIds: next });
                }}
                aria-pressed={active}
                className={`min-h-[38px] rounded-xl border px-2.5 py-1.5 text-xs transition-colors ${
                  active
                    ? 'border-luna-secondary bg-luna-secondary-soft text-luna-secondary font-medium'
                    : 'border-luna-border bg-luna-bg text-luna-text-muted hover:bg-luna-surface-muted hover:text-luna-text'
                }`}
              >
                {sym.label}
              </button>
            );
          })}
        </div>

        {metricEntries.length > 0 && (
          <div className="space-y-1 pt-1 text-xs text-luna-text-muted">
            {metricEntries.map((item) => (
              <p key={item.key} className="flex justify-between gap-2">
                <span>{item.label}</span>
                <span className="font-medium text-luna-text tabular-nums">
                  {item.value}/5 · {item.text}
                </span>
              </p>
            ))}
          </div>
        )}
      </div>

      {/* Сексуальная активность (отдельная конфиденциальная шторка) */}
      <div className="space-y-2 border-t border-luna-border pt-4">
        <button
          type="button"
          onClick={() => setIntimacyOpen(true)}
          className="flex min-h-[46px] w-full items-center justify-between gap-2 rounded-xl border border-luna-border bg-luna-bg px-3.5 py-2.5 text-left text-xs font-medium text-luna-text hover:bg-luna-surface-muted transition-colors"
        >
          <span className="inline-flex items-center gap-2 min-w-0">
            <Heart
              className="h-3.5 w-3.5 shrink-0 text-luna-secondary"
              aria-hidden="true"
            />
            <span className="truncate">Сексуальная активность</span>
          </span>
          <span className="inline-flex items-center gap-1.5 shrink-0 text-[11px] text-luna-text-muted">
            <Lock className="h-3 w-3" aria-hidden="true" />
            <span>
              {intimacyCount > 0 ? `отметок: ${intimacyCount}` : 'Открыть'}
            </span>
          </span>
        </button>
      </div>

      {/* Заметка */}
      <div className="space-y-2 border-t border-luna-border pt-4">
        <p className="text-xs font-semibold text-luna-text">Заметка за день</p>
        <textarea
          value={noteDraft}
          onChange={(e) => setNoteDraft(e.target.value)}
          rows={3}
          maxLength={1000}
          placeholder="Запишите важные ощущения, мысли или события..."
          className="w-full rounded-xl border border-luna-border bg-luna-bg px-3.5 py-2.5 text-sm text-luna-text placeholder:text-luna-text-muted/60 resize-none"
        />
        <div className="flex items-center justify-between gap-2">
          {hasAnyLog ? (
            <button
              type="button"
              onClick={() => deleteDailyLog(date)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium text-luna-period hover:bg-luna-period-soft transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Очистить день</span>
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={handleSaveNote}
            className="min-h-[40px] rounded-xl bg-luna-accent px-4 py-2 text-xs font-medium text-white hover:bg-luna-accent-hover transition-colors"
          >
            Сохранить заметку
          </button>
        </div>
      </div>

      <WellnessSheet
        isOpen={wellnessOpen}
        onClose={() => setWellnessOpen(false)}
        date={date}
      />

      <IntimacySheet
        isOpen={intimacyOpen}
        onClose={() => setIntimacyOpen(false)}
        date={date}
      />
    </div>
  );
}
