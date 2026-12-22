import React, { useEffect, useState } from 'react';
import { Check, Trash2 } from 'lucide-react';
import { useLuna } from '@/src/context/LunaContext';
import { BottomSheet } from '@/src/components/common/BottomSheet';
import { getDayCycleInfo } from '@/src/engine/cycleEngine';
import { PHASE_META } from '@/src/data/catalog';
import type { ISODateString } from '@/src/types/luna';

interface JournalEditorProps {
  isOpen: boolean;
  onClose: () => void;
  initialDate: ISODateString;
  onRequestDelete?: (date: ISODateString) => void;
}

export function JournalEditor({
  isOpen,
  onClose,
  initialDate,
  onRequestDelete,
}: JournalEditorProps) {
  const {
    state,
    prediction,
    today,
    getDailyLog,
    upsertDailyLog,
    pushToast,
  } = useLuna();

  const [date, setDate] = useState<ISODateString>(initialDate);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setDate(initialDate);
    setNote(getDailyLog(initialDate).note);
    setError('');
  }, [isOpen, initialDate, getDailyLog]);

  const handleDateChange = (nextDate: ISODateString) => {
    setDate(nextDate);
    setError('');
    if (nextDate) {
      setNote(getDailyLog(nextDate).note);
    }
  };

  const dayInfo = date
    ? getDayCycleInfo(date, prediction, state.settings, state.dailyLogs, today)
    : null;
  const phaseLabel = dayInfo?.phase ? PHASE_META[dayInfo.phase].shortLabel : null;
  const existingNote = date ? getDailyLog(date).note.trim() : '';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = note.trim();
    if (!date) {
      setError('Выберите дату для записи.');
      return;
    }
    if (!trimmed) {
      setError('Введите текст заметки.');
      return;
    }

    const currentLog = getDailyLog(date);
    upsertDailyLog({ ...currentLog, note: trimmed });
    pushToast('Запись дневника сохранена');
    onClose();
  };

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title={existingNote ? 'Редактировать запись' : 'Новая запись в дневнике'}
      subtitle="Заметка привязывается к выбранной дате и отображается в календаре."
      footer={
        <div className="flex flex-col sm:flex-row gap-2.5 sm:justify-between">
          {existingNote && onRequestDelete ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onRequestDelete(date);
              }}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-luna-period/30 bg-luna-period-soft px-4 py-2.5 text-sm font-medium text-luna-period hover:opacity-90 transition-opacity"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>Удалить заметку</span>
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
              form="luna-journal-form"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-luna-accent px-5 py-2.5 text-sm font-medium text-white hover:bg-luna-accent-hover transition-colors"
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              <span>Сохранить</span>
            </button>
          </div>
        </div>
      }
    >
      <form id="luna-journal-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-luna-text-muted">
              Дата записи
            </span>
            <input
              type="date"
              value={date}
              onChange={(e) => handleDateChange(e.target.value)}
              required
              className="min-h-[46px] w-full rounded-xl border border-luna-border bg-luna-bg px-3.5 py-2 text-sm text-luna-text tabular-nums"
            />
          </label>
          {dayInfo?.cycleDay !== null && dayInfo?.cycleDay !== undefined && (
            <p className="text-xs text-luna-text-muted tabular-nums">
              {dayInfo.cycleDay}-й день цикла
              {phaseLabel ? ` · ${phaseLabel}` : ''}
            </p>
          )}
        </div>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-luna-text-muted">
            Ваша запись
          </span>
          <textarea
            value={note}
            onChange={(e) => {
              setNote(e.target.value);
              setError('');
            }}
            rows={7}
            maxLength={2000}
            placeholder="Как прошёл ваш день? Что вы чувствовали, какие мысли или события важно запомнить?"
            className="w-full rounded-xl border border-luna-border bg-luna-bg px-3.5 py-3 text-sm text-luna-text placeholder:text-luna-text-muted/60 leading-relaxed resize-y"
          />
          <p className="text-right text-[11px] text-luna-text-muted tabular-nums">
            {note.length} / 2000
          </p>
        </label>

        {error && (
          <p
            role="alert"
            className="rounded-xl bg-luna-period-soft px-3.5 py-2.5 text-xs text-luna-period"
          >
            {error}
          </p>
        )}
      </form>
    </BottomSheet>
  );
}
