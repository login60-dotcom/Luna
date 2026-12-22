import { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useLuna } from '@/src/context/LunaContext';
import { MOOD_OPTIONS, PHASE_META, SYMPTOM_OPTIONS } from '@/src/data/catalog';
import { getDayCycleInfo } from '@/src/engine/cycleEngine';
import {
  addDaysISO,
  compareISO,
  formatDateByPreference,
  formatWeekdayLong,
} from '@/src/engine/dateUtils';
import { JournalEditor } from '@/src/components/journal/JournalEditor';
import { ConfirmDialog } from '@/src/components/common/ConfirmDialog';
import type { ISODateString } from '@/src/types/luna';

type FilterRange = 'all' | '30' | '90';

export function JournalPage() {
  const { state, prediction, today, getDailyLog, upsertDailyLog, pushToast } =
    useLuna();

  const [query, setQuery] = useState('');
  const [range, setRange] = useState<FilterRange>('all');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorDate, setEditorDate] = useState<ISODateString>(today);
  const [dateToDelete, setDateToDelete] = useState<ISODateString | null>(null);

  const entries = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const minDate =
      range === 'all' ? null : addDaysISO(today, -Number(range));

    return Object.values(state.dailyLogs)
      .filter((log) => log.note.trim().length > 0)
      .filter((log) => (!minDate ? true : compareISO(log.date, minDate) >= 0))
      .filter((log) =>
        normalizedQuery
          ? log.note.toLowerCase().includes(normalizedQuery) ||
            log.date.includes(normalizedQuery)
          : true
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [state.dailyLogs, query, range, today]);

  const handleOpenNew = () => {
    setEditorDate(today);
    setEditorOpen(true);
  };

  const handleEdit = (date: ISODateString) => {
    setEditorDate(date);
    setEditorOpen(true);
  };

  const handleConfirmDeleteNote = (date: ISODateString) => {
    const existing = getDailyLog(date);
    upsertDailyLog({ ...existing, note: '' });
    pushToast('Заметка удалена', 'info');
  };

  return (
    <div className="luna-fade-in max-w-4xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-luna-text leading-tight">
            Персональный дневник
          </h1>
          <p className="text-sm text-luna-text-muted">
            Ваши личные мысли и наблюдения по датам. Всё хранится только локально.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenNew}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-luna-accent px-4 py-2.5 text-sm font-medium text-white hover:bg-luna-accent-hover transition-colors whitespace-nowrap"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Новая запись</span>
        </button>
      </header>

      {/* Поиск и фильтр периода */}
      <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
        <label className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-luna-text-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Поиск по тексту записей..."
            className="min-h-[44px] w-full rounded-xl border border-luna-border bg-luna-surface pl-10 pr-4 py-2 text-sm text-luna-text placeholder:text-luna-text-muted/60"
          />
        </label>

        <div
          className="inline-flex items-center gap-1 p-1 rounded-2xl bg-luna-surface-muted self-start sm:self-auto"
          role="group"
          aria-label="Фильтр по времени"
        >
          {(
            [
              { id: 'all', label: 'Все' },
              { id: '30', label: '30 дней' },
              { id: '90', label: '90 дней' },
            ] as const
          ).map((opt) => {
            const active = range === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRange(opt.id)}
                aria-pressed={active}
                className={`min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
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
      </div>

      {/* Список записей */}
      {entries.length === 0 ? (
        <section className="luna-card rounded-3xl p-8 text-center space-y-3">
          <h2 className="font-display text-2xl font-semibold text-luna-text">
            {query.trim() ? 'Ничего не найдено' : 'Дневник пока пуст'}
          </h2>
          <p className="text-sm text-luna-text-muted max-w-md mx-auto leading-relaxed">
            {query.trim()
              ? 'Попробуйте изменить поисковый запрос или выбрать другой период.'
              : 'Создайте первую запись, чтобы сохранять самочувствие, события и наблюдения в привязке к дням цикла.'}
          </p>
          {!query.trim() && (
            <button
              type="button"
              onClick={handleOpenNew}
              className="mt-2 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-luna-accent px-5 py-2.5 text-sm font-medium text-white hover:bg-luna-accent-hover transition-colors"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Добавить запись</span>
            </button>
          )}
        </section>
      ) : (
        <div className="space-y-4">
          {entries.map((entry) => {
            const info = getDayCycleInfo(
              entry.date,
              prediction,
              state.settings,
              state.dailyLogs,
              today
            );
            const phaseLabel = info.phase
              ? PHASE_META[info.phase].shortLabel
              : null;
            const moodLabels = entry.moods
              .map((id) => {
                const m = MOOD_OPTIONS.find((item) => item.id === id);
                return m ? `${m.emoji} ${m.label}` : '';
              })
              .filter(Boolean);
            const symptomLabels = [
              ...entry.symptoms.map(
                (id) => SYMPTOM_OPTIONS.find((s) => s.id === id)?.label ?? ''
              ),
              ...entry.customSymptomIds.map(
                (id) =>
                  state.customSymptoms.find((s) => s.id === id)?.label ?? ''
              ),
            ].filter(Boolean);

            return (
              <article
                key={entry.date}
                className="luna-card rounded-3xl p-5 sm:p-6 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-0.5 min-w-0">
                    <h2 className="font-display text-2xl font-semibold text-luna-text leading-tight tabular-nums">
                      {formatDateByPreference(
                        entry.date,
                        state.settings.dateFormat
                      )}
                    </h2>
                    <p className="text-xs text-luna-text-muted capitalize">
                      {formatWeekdayLong(entry.date)}
                      {info.cycleDay !== null
                        ? ` · ${info.cycleDay}-й день цикла`
                        : ''}
                      {phaseLabel ? ` · ${phaseLabel}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleEdit(entry.date)}
                      className="flex h-10 w-10 items-center justify-center rounded-xl text-luna-text-muted hover:bg-luna-surface-muted hover:text-luna-text transition-colors"
                      aria-label={`Редактировать запись за ${entry.date}`}
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDateToDelete(entry.date)}
                      className="flex h-10 w-10 items-center justify-center rounded-xl text-luna-text-muted hover:bg-luna-period-soft hover:text-luna-period transition-colors"
                      aria-label={`Удалить запись за ${entry.date}`}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <p className="text-sm text-luna-text leading-relaxed whitespace-pre-wrap">
                  {entry.note}
                </p>

                {(moodLabels.length > 0 || symptomLabels.length > 0) && (
                  <p className="text-xs text-luna-text-muted border-t border-luna-border pt-3 leading-relaxed">
                    {[
                      moodLabels.length > 0 ? moodLabels.join(', ') : '',
                      symptomLabels.length > 0
                        ? `Симптомы: ${symptomLabels.join(', ')}`
                        : '',
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}

      <JournalEditor
        isOpen={editorOpen}
        onClose={() => setEditorOpen(false)}
        initialDate={editorDate}
        onRequestDelete={(d) => setDateToDelete(d)}
      />

      <ConfirmDialog
        isOpen={Boolean(dateToDelete)}
        onClose={() => setDateToDelete(null)}
        onConfirm={() => {
          if (dateToDelete) handleConfirmDeleteNote(dateToDelete);
        }}
        title="Удалить заметку?"
        description={
          dateToDelete
            ? `Текст заметки за ${formatDateByPreference(
                dateToDelete,
                state.settings.dateFormat
              )} будет удалён. Отметки месячных, настроения и симптомов сохранятся.`
            : ''
        }
        confirmLabel="Удалить заметку"
        cancelLabel="Оставить"
        isDestructive
      />
    </div>
  );
}
