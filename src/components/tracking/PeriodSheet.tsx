import React, { useEffect, useState } from 'react';
import { Check, Droplets, Trash2 } from 'lucide-react';
import { useLuna } from '@/src/context/LunaContext';
import { FLOW_OPTIONS } from '@/src/data/catalog';
import { BottomSheet } from '@/src/components/common/BottomSheet';
import { formatDaysRu, diffDaysISO, isValidISODate } from '@/src/engine/dateUtils';
import type { ComputedCycle, FlowIntensity } from '@/src/types/luna';

interface PeriodSheetProps {
  isOpen: boolean;
  onClose: () => void;
  editingCycle?: ComputedCycle | null;
  initialStartDate?: string;
  onRequestDelete?: (cycle: ComputedCycle) => void;
}

export function PeriodSheet({
  isOpen,
  onClose,
  editingCycle,
  initialStartDate,
  onRequestDelete,
}: PeriodSheetProps) {
  const { today, saveCycle, getDailyLog, upsertDailyLog } = useLuna();

  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState('');
  const [flow, setFlow] = useState<FlowIntensity | undefined>('medium');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (editingCycle) {
      setStartDate(editingCycle.startDate);
      setEndDate(editingCycle.endDate ?? '');
      setNote(editingCycle.note);
      const startLog = getDailyLog(editingCycle.startDate);
      setFlow(startLog.flow ?? 'medium');
    } else {
      const targetStart = initialStartDate ?? today;
      setStartDate(targetStart);
      setEndDate('');
      setNote('');
      const startLog = getDailyLog(targetStart);
      setFlow(startLog.flow ?? 'medium');
    }
  }, [isOpen, editingCycle, initialStartDate, today, getDailyLog]);

  const computedDuration =
    isValidISODate(startDate) &&
    endDate !== '' &&
    isValidISODate(endDate) &&
    endDate >= startDate
      ? diffDaysISO(endDate, startDate) + 1
      : null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const result = saveCycle({
      id: editingCycle?.id,
      startDate,
      endDate: endDate || undefined,
      note,
    });

    if (!result.valid) {
      setError(result.error ?? 'Проверьте корректность выбранных дат.');
      return;
    }

    if (flow) {
      const existingLog = getDailyLog(startDate);
      upsertDailyLog({ ...existingLog, flow });
    }

    onClose();
  };

  const handleFinishToday = () => {
    setEndDate(today);
    setError('');
  };

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title={editingCycle ? 'Редактировать месячные' : 'Отметить месячные'}
      subtitle="История всех прошлых циклов сохраняется. Прогнозы пересчитаются автоматически."
      footer={
        <div className="flex flex-col sm:flex-row gap-2.5 sm:justify-between">
          {editingCycle && onRequestDelete ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onRequestDelete(editingCycle);
              }}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-luna-period/30 bg-luna-period-soft px-4 py-2.5 text-sm font-medium text-luna-period hover:opacity-90 transition-opacity"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>Удалить запись</span>
            </button>
          ) : (
            <div />
          )}

          <div className="flex flex-col-reverse sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl border border-luna-border bg-luna-surface px-5 py-2.5 text-sm font-medium text-luna-text hover:bg-luna-surface-muted transition-colors"
            >
              Отмена
            </button>
            <button
              type="submit"
              form="luna-period-form"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-luna-period px-5 py-2.5 text-sm font-medium text-white hover:opacity-92 transition-opacity"
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              <span>{editingCycle ? 'Сохранить изменения' : 'Сохранить'}</span>
            </button>
          </div>
        </div>
      }
    >
      <form id="luna-period-form" onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-luna-text-muted">
              Дата начала
            </span>
            <input
              type="date"
              value={startDate}
              max={today}
              required
              onChange={(e) => {
                setStartDate(e.target.value);
                setError('');
              }}
              className="min-h-[46px] w-full rounded-xl border border-luna-border bg-luna-bg px-3.5 py-2 text-sm text-luna-text tabular-nums"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-luna-text-muted">
              Дата окончания (если закончились)
            </span>
            <input
              type="date"
              value={endDate}
              min={startDate}
              max={today}
              onChange={(e) => {
                setEndDate(e.target.value);
                setError('');
              }}
              className="min-h-[46px] w-full rounded-xl border border-luna-border bg-luna-bg px-3.5 py-2 text-sm text-luna-text tabular-nums"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          {computedDuration !== null ? (
            <span className="text-luna-text-muted tabular-nums">
              Продолжительность: <strong className="text-luna-text">{formatDaysRu(computedDuration)}</strong>
            </span>
          ) : (
            <span className="text-luna-text-muted">
              Можно указать дату окончания позже
            </span>
          )}

          {endDate === '' && startDate <= today && (
            <button
              type="button"
              onClick={handleFinishToday}
              className="min-h-[36px] font-medium text-luna-accent hover:underline"
            >
              Завершить сегодняшним днём
            </button>
          )}
        </div>

        <div className="space-y-2.5 border-t border-luna-border pt-4">
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-luna-text-muted">
            <Droplets className="h-3.5 w-3.5 text-luna-period" aria-hidden="true" />
            <span>Интенсивность кровотечения (для дня начала)</span>
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {FLOW_OPTIONS.map((opt) => {
              const active = flow === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFlow(active ? undefined : opt.id)}
                  aria-pressed={active}
                  className={`flex min-h-[46px] items-center justify-between rounded-xl border px-3.5 py-2 text-left text-sm transition-colors ${
                    active
                      ? 'border-luna-period bg-luna-period-soft text-luna-period font-medium'
                      : 'border-luna-border bg-luna-bg text-luna-text hover:bg-luna-surface-muted'
                  }`}
                >
                  <span>{opt.label}</span>
                  <span className="flex items-center gap-1" aria-hidden="true">
                    {[1, 2, 3, 4].map((dot) => (
                      <span
                        key={dot}
                        className={`h-2 w-2 rounded-full ${
                          dot <= opt.level
                            ? active
                              ? 'bg-luna-period'
                              : 'bg-luna-period/50'
                            : 'bg-luna-border'
                        }`}
                      />
                    ))}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-luna-text-muted">
            Заметка к циклу (необязательно)
          </span>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            maxLength={500}
            placeholder="Например, начались раньше обычного после перелёта..."
            className="w-full rounded-xl border border-luna-border bg-luna-bg px-3.5 py-2.5 text-sm text-luna-text placeholder:text-luna-text-muted/60 resize-none"
          />
        </label>

        {error && (
          <p
            role="alert"
            className="rounded-xl bg-luna-period-soft px-3.5 py-2.5 text-xs text-luna-period leading-snug"
          >
            {error}
          </p>
        )}
      </form>
    </BottomSheet>
  );
}
