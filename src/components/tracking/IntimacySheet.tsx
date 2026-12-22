import { useEffect, useState } from 'react';
import { Check, Lock, Trash2 } from 'lucide-react';
import { useLuna } from '@/src/context/LunaContext';
import { INTIMACY_OPTIONS } from '@/src/data/catalog';
import { BottomSheet } from '@/src/components/common/BottomSheet';
import { formatDateByPreference } from '@/src/engine/dateUtils';
import type { ISODateString, IntimacyType } from '@/src/types/luna';

interface IntimacySheetProps {
  isOpen: boolean;
  onClose: () => void;
  date: ISODateString;
}

export function IntimacySheet({ isOpen, onClose, date }: IntimacySheetProps) {
  const { state, getDailyLog, upsertDailyLog, pushToast } = useLuna();
  const log = getDailyLog(date);

  const [events, setEvents] = useState<IntimacyType[]>([]);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setEvents(log.intimacy?.events ?? []);
    setNote(log.intimacy?.note ?? '');
  }, [isOpen, date, log.intimacy]);

  const toggleEvent = (id: IntimacyType) => {
    setEvents((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSave = () => {
    const trimmed = note.trim();
    upsertDailyLog({
      ...log,
      intimacy:
        events.length > 0 || trimmed !== ''
          ? { events, note: trimmed }
          : undefined,
    });
    pushToast(
      events.length > 0 || trimmed !== ''
        ? 'Личная отметка сохранена'
        : 'Личная отметка очищена'
    );
    onClose();
  };

  const handleClear = () => {
    upsertDailyLog({ ...log, intimacy: undefined });
    setEvents([]);
    setNote('');
    pushToast('Личные отметки за этот день удалены', 'info');
    onClose();
  };

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title="Сексуальная активность"
      subtitle={`Дата: ${formatDateByPreference(date, state.settings.dateFormat)}`}
      maxWidthClass="sm:max-w-lg"
      footer={
        <div className="flex flex-col sm:flex-row gap-2.5 sm:justify-between">
          {events.length > 0 || note.trim() !== '' ? (
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-luna-period/30 bg-luna-period-soft px-4 py-2.5 text-sm font-medium text-luna-period hover:opacity-90 transition-opacity"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>Очистить</span>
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
              type="button"
              onClick={handleSave}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-luna-secondary px-5 py-2.5 text-sm font-medium text-white hover:opacity-92 transition-opacity"
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              <span>Сохранить</span>
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-5">
        <div className="flex items-start gap-2.5 rounded-2xl bg-luna-secondary-soft p-3.5 text-xs text-luna-text-muted leading-relaxed">
          <Lock
            className="h-4 w-4 shrink-0 text-luna-secondary mt-0.5"
            aria-hidden="true"
          />
          <span>
            Конфиденциальный раздел. Записи хранятся только локально на вашем устройстве, никуда не отправляются и не отображаются на главном экране.
          </span>
        </div>

        <div className="space-y-2.5">
          {INTIMACY_OPTIONS.map((opt) => {
            const active = events.includes(opt.id);
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => toggleEvent(opt.id)}
                aria-pressed={active}
                className={`flex min-h-[56px] w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition-colors ${
                  active
                    ? 'border-luna-secondary bg-luna-secondary-soft text-luna-text'
                    : 'border-luna-border bg-luna-bg text-luna-text hover:bg-luna-surface-muted'
                }`}
              >
                <div className="space-y-0.5 min-w-0">
                  <p className="text-sm font-medium">{opt.label}</p>
                  <p className="text-xs text-luna-text-muted">
                    {opt.description}
                  </p>
                </div>
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                    active
                      ? 'border-luna-secondary bg-luna-secondary text-white'
                      : 'border-luna-border bg-luna-surface'
                  }`}
                  aria-hidden="true"
                >
                  {active && <Check className="h-3.5 w-3.5" />}
                </span>
              </button>
            );
          })}
        </div>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-luna-text-muted">
            Конфиденциальная заметка (необязательно)
          </span>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            maxLength={500}
            placeholder="Личные детали, напоминание о контрацепции..."
            className="w-full rounded-xl border border-luna-border bg-luna-bg px-3.5 py-2.5 text-sm text-luna-text placeholder:text-luna-text-muted/60 resize-none"
          />
        </label>
      </div>
    </BottomSheet>
  );
}
