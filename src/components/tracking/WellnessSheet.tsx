import React, { useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { useLuna } from '@/src/context/LunaContext';
import {
  MOOD_OPTIONS,
  SCALE_LABELS,
  SYMPTOM_OPTIONS,
} from '@/src/data/catalog';
import { BottomSheet } from '@/src/components/common/BottomSheet';
import { formatDateByPreference } from '@/src/engine/dateUtils';
import type {
  ISODateString,
  MoodId,
  ScaleLevel,
  SymptomId,
  WellnessMetrics,
} from '@/src/types/luna';

interface WellnessSheetProps {
  isOpen: boolean;
  onClose: () => void;
  date: ISODateString;
}

type MetricKey = keyof typeof SCALE_LABELS;
const METRIC_KEYS: MetricKey[] = [
  'energy',
  'sleepQuality',
  'libido',
  'appetite',
  'activity',
];
const SCALE_VALUES: ScaleLevel[] = [1, 2, 3, 4, 5];

export function WellnessSheet({ isOpen, onClose, date }: WellnessSheetProps) {
  const {
    state,
    getDailyLog,
    upsertDailyLog,
    addCustomSymptom,
    removeCustomSymptom,
    pushToast,
  } = useLuna();

  const log = getDailyLog(date);
  const [newSymptom, setNewSymptom] = useState('');
  const [symptomError, setSymptomError] = useState('');

  const toggleMood = (moodId: MoodId) => {
    const exists = log.moods.includes(moodId);
    const nextMoods = exists
      ? log.moods.filter((item) => item !== moodId)
      : [...log.moods, moodId];
    upsertDailyLog({ ...log, moods: nextMoods });
  };

  const toggleSymptom = (symptomId: SymptomId) => {
    const exists = log.symptoms.includes(symptomId);
    const nextSymptoms = exists
      ? log.symptoms.filter((item) => item !== symptomId)
      : [...log.symptoms, symptomId];
    upsertDailyLog({ ...log, symptoms: nextSymptoms });
  };

  const toggleCustomSymptom = (customId: string) => {
    const exists = log.customSymptomIds.includes(customId);
    const nextIds = exists
      ? log.customSymptomIds.filter((item) => item !== customId)
      : [...log.customSymptomIds, customId];
    upsertDailyLog({ ...log, customSymptomIds: nextIds });
  };

  const setMetric = (key: MetricKey, level: ScaleLevel) => {
    const nextValue = log.metrics[key] === level ? undefined : level;
    const nextMetrics: WellnessMetrics = {
      ...log.metrics,
      [key]: nextValue,
    };
    upsertDailyLog({ ...log, metrics: nextMetrics });
  };

  const handleAddCustomSymptom = (e: React.FormEvent) => {
    e.preventDefault();
    setSymptomError('');
    const result = addCustomSymptom(newSymptom);
    if (!result.valid) {
      setSymptomError(result.error ?? 'Не удалось добавить симптом.');
      return;
    }
    setNewSymptom('');
  };

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title="Самочувствие и симптомы"
      subtitle={`Дата: ${formatDateByPreference(date, state.settings.dateFormat)} · всё сохраняется автоматически`}
      maxWidthClass="sm:max-w-2xl"
      footer={
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => {
              pushToast('Записи о самочувствии сохранены');
              onClose();
            }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-luna-accent px-6 py-2.5 text-sm font-medium text-white hover:bg-luna-accent-hover transition-colors"
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            <span>Готово</span>
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Настроение (все 10 вариантов) */}
        <section className="space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-sm font-semibold text-luna-text">Настроение</h3>
            <span className="text-xs text-luna-text-muted tabular-nums">
              {log.moods.length > 0 ? `Выбрано: ${log.moods.length}` : 'Можно выбрать несколько'}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {MOOD_OPTIONS.map((opt) => {
              const active = log.moods.includes(opt.id);
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => toggleMood(opt.id)}
                  aria-pressed={active}
                  className={`flex min-h-[44px] items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-medium transition-colors ${
                    active
                      ? 'border-luna-accent bg-luna-accent-soft text-luna-text'
                      : 'border-luna-border bg-luna-bg text-luna-text-muted hover:bg-luna-surface-muted hover:text-luna-text'
                  }`}
                >
                  <span className="text-base leading-none shrink-0" aria-hidden="true">
                    {opt.emoji}
                  </span>
                  <span className="truncate">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Симптомы (11 стандартных + свои) */}
        <section className="space-y-3 border-t border-luna-border pt-5">
          <h3 className="text-sm font-semibold text-luna-text">Симптомы</h3>
          <div className="flex flex-wrap gap-2">
            {SYMPTOM_OPTIONS.map((sym) => {
              const active = log.symptoms.includes(sym.id);
              return (
                <button
                  key={sym.id}
                  type="button"
                  onClick={() => toggleSymptom(sym.id)}
                  aria-pressed={active}
                  className={`min-h-[40px] rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors ${
                    active
                      ? 'border-luna-accent bg-luna-accent-soft text-luna-accent'
                      : 'border-luna-border bg-luna-bg text-luna-text-muted hover:bg-luna-surface-muted hover:text-luna-text'
                  }`}
                >
                  {sym.label}
                </button>
              );
            })}
          </div>

          {/* Пользовательские симптомы */}
          <div className="space-y-2.5 pt-2">
            <p className="text-xs font-medium text-luna-text-muted">
              Собственные симптомы
            </p>
            {state.customSymptoms.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {state.customSymptoms.map((sym) => {
                  const active = log.customSymptomIds.includes(sym.id);
                  return (
                    <div
                      key={sym.id}
                      className={`inline-flex items-center rounded-xl border transition-colors ${
                        active
                          ? 'border-luna-secondary bg-luna-secondary-soft text-luna-secondary'
                          : 'border-luna-border bg-luna-bg text-luna-text'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleCustomSymptom(sym.id)}
                        aria-pressed={active}
                        className="min-h-[38px] pl-3 pr-2 py-1.5 text-xs font-medium"
                      >
                        {sym.label}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeCustomSymptom(sym.id)}
                        className="flex h-[38px] w-8 items-center justify-center rounded-r-xl text-luna-text-muted hover:text-luna-period transition-colors"
                        aria-label={`Удалить симптом ${sym.label}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            <form onSubmit={handleAddCustomSymptom} className="flex gap-2">
              <input
                type="text"
                value={newSymptom}
                maxLength={40}
                onChange={(e) => {
                  setNewSymptom(e.target.value);
                  setSymptomError('');
                }}
                placeholder="Добавить свой симптом..."
                className="min-h-[42px] flex-1 rounded-xl border border-luna-border bg-luna-bg px-3.5 py-2 text-xs sm:text-sm text-luna-text placeholder:text-luna-text-muted/60"
              />
              <button
                type="submit"
                className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-xl bg-luna-surface-muted px-3.5 py-2 text-xs font-medium text-luna-text hover:bg-luna-accent-soft hover:text-luna-accent transition-colors whitespace-nowrap"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Добавить</span>
              </button>
            </form>
            {symptomError && (
              <p role="alert" className="text-xs text-luna-period">
                {symptomError}
              </p>
            )}
          </div>
        </section>

        {/* Показатели самочувствия 1–5 */}
        <section className="space-y-4 border-t border-luna-border pt-5">
          <h3 className="text-sm font-semibold text-luna-text">
            Дополнительные показатели
          </h3>
          <div className="space-y-4">
            {METRIC_KEYS.map((key) => {
              const meta = SCALE_LABELS[key];
              const current = log.metrics[key];
              return (
                <div key={key} className="space-y-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs font-medium text-luna-text">
                      {meta.title}
                    </span>
                    <span className="text-xs text-luna-text-muted">
                      {current ? meta.levels[current] : 'Не отмечено'}
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {SCALE_VALUES.map((level) => {
                      const active = current === level;
                      return (
                        <button
                          key={level}
                          type="button"
                          onClick={() => setMetric(key, level)}
                          aria-pressed={active}
                          title={meta.levels[level]}
                          className={`min-h-[42px] rounded-xl border text-sm font-semibold tabular-nums transition-colors ${
                            active
                              ? 'border-luna-accent bg-luna-accent text-white'
                              : 'border-luna-border bg-luna-bg text-luna-text-muted hover:bg-luna-surface-muted hover:text-luna-text'
                          }`}
                        >
                          {level}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </BottomSheet>
  );
}
