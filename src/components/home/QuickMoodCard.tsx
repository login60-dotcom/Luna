import { useState } from 'react';
import { Check, Droplets, MessageSquare, SlidersHorizontal } from 'lucide-react';
import { useLuna } from '@/src/context/LunaContext';
import { FLOW_OPTIONS, MOOD_OPTIONS } from '@/src/data/catalog';
import { WellnessSheet } from '@/src/components/tracking/WellnessSheet';
import type { FlowIntensity, MoodId } from '@/src/types/luna';

const QUICK_MOODS: MoodId[] = [
  'happy',
  'calm',
  'in_love',
  'neutral',
  'tired',
  'irritable',
  'sad',
  'anxious',
];

export function QuickMoodCard() {
  const { today, getDailyLog, upsertDailyLog, pushToast } = useLuna();
  const todayLog = getDailyLog(today);
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState(todayLog.note);
  const [wellnessOpen, setWellnessOpen] = useState(false);

  const symptomCount =
    todayLog.symptoms.length + todayLog.customSymptomIds.length;
  const metricsCount = Object.values(todayLog.metrics).filter(
    (v) => v !== undefined
  ).length;

  const toggleMood = (moodId: MoodId) => {
    const exists = todayLog.moods.includes(moodId);
    const nextMoods = exists
      ? todayLog.moods.filter((m) => m !== moodId)
      : [...todayLog.moods, moodId];
    upsertDailyLog({ ...todayLog, moods: nextMoods });
    const meta = MOOD_OPTIONS.find((item) => item.id === moodId);
    pushToast(
      exists
        ? `Настроение «${meta?.label ?? ''}» снято`
        : `Отмечено: ${meta?.label ?? ''}`
    );
  };

  const toggleFlow = (flow: FlowIntensity) => {
    const nextFlow = todayLog.flow === flow ? undefined : flow;
    upsertDailyLog({ ...todayLog, flow: nextFlow });
    const meta = FLOW_OPTIONS.find((item) => item.id === flow);
    pushToast(
      nextFlow
        ? `Выделения: ${meta?.label ?? ''}`
        : 'Отметка выделений за сегодня снята'
    );
  };

  const saveQuickNote = () => {
    upsertDailyLog({ ...todayLog, note: noteDraft.trim() });
    setNoteOpen(false);
    pushToast(noteDraft.trim() ? 'Заметка сохранена' : 'Заметка очищена');
  };

  const openNoteEditor = () => {
    setNoteDraft(todayLog.note);
    setNoteOpen((prev) => !prev);
  };

  return (
    <section
      className="luna-card rounded-3xl p-5 sm:p-6 space-y-5"
      aria-label="Как ты сегодня?"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 className="font-display text-2xl font-semibold text-luna-text leading-tight">
            Как ты сегодня?
          </h2>
          <p className="text-xs text-luna-text-muted">
            Выберите настроение и самочувствие — всё сохраняется мгновенно.
          </p>
        </div>
        <button
          type="button"
          onClick={openNoteEditor}
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
            todayLog.note.trim() || noteOpen
              ? 'bg-luna-accent-soft text-luna-accent'
              : 'text-luna-text-muted hover:bg-luna-surface-muted hover:text-luna-text'
          }`}
          aria-label="Добавить или изменить заметку за сегодня"
          aria-expanded={noteOpen}
        >
          <MessageSquare className="h-[18px] w-[18px]" aria-hidden="true" />
        </button>
      </div>

      {/* Быстрый выбор настроения */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {QUICK_MOODS.map((moodId) => {
          const option = MOOD_OPTIONS.find((item) => item.id === moodId);
          if (!option) return null;
          const active = todayLog.moods.includes(moodId);
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => toggleMood(option.id)}
              aria-pressed={active}
              className={`flex min-h-[46px] items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-medium transition-colors ${
                active
                  ? 'border-luna-accent bg-luna-accent-soft text-luna-text'
                  : 'border-luna-border bg-luna-bg text-luna-text-muted hover:bg-luna-surface-muted hover:text-luna-text'
              }`}
            >
              <span className="text-base leading-none shrink-0" aria-hidden="true">
                {option.emoji}
              </span>
              <span className="truncate flex-1">{option.label}</span>
              {active && (
                <Check className="h-3.5 w-3.5 shrink-0 text-luna-accent" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>

      {/* Быстрая отметка интенсивности выделений */}
      <div className="space-y-2 border-t border-luna-border pt-4">
        <p className="inline-flex items-center gap-1.5 text-xs font-medium text-luna-text-muted">
          <Droplets className="h-3.5 w-3.5 text-luna-period" aria-hidden="true" />
          <span>Интенсивность выделений сегодня</span>
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {FLOW_OPTIONS.map((opt) => {
            const active = todayLog.flow === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => toggleFlow(opt.id)}
                aria-pressed={active}
                className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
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
      </div>

      {/* Раскрывающаяся быстрая заметка */}
      {noteOpen ? (
        <div className="space-y-2.5 border-t border-luna-border pt-4 luna-fade-in">
          <textarea
            value={noteDraft}
            onChange={(e) => setNoteDraft(e.target.value)}
            rows={3}
            maxLength={500}
            placeholder="Короткая заметка о сегодняшнем дне..."
            className="w-full rounded-xl border border-luna-border bg-luna-bg px-3.5 py-2.5 text-sm text-luna-text placeholder:text-luna-text-muted/60 resize-none"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setNoteOpen(false)}
              className="min-h-[40px] rounded-xl border border-luna-border px-4 py-2 text-xs font-medium text-luna-text hover:bg-luna-surface-muted transition-colors"
            >
              Отмена
            </button>
            <button
              type="button"
              onClick={saveQuickNote}
              className="min-h-[40px] rounded-xl bg-luna-accent px-4 py-2 text-xs font-medium text-white hover:bg-luna-accent-hover transition-colors"
            >
              Сохранить заметку
            </button>
          </div>
        </div>
      ) : (
        todayLog.note.trim() !== '' && (
          <button
            type="button"
            onClick={openNoteEditor}
            className="w-full rounded-xl bg-luna-surface-muted/70 px-3.5 py-2.5 text-left text-xs text-luna-text leading-relaxed hover:bg-luna-surface-muted transition-colors"
          >
            «{todayLog.note.trim()}»
          </button>
        )
      )}

      <div className="border-t border-luna-border pt-3.5">
        <button
          type="button"
          onClick={() => setWellnessOpen(true)}
          className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl bg-luna-bg px-3.5 py-2.5 text-left text-xs sm:text-sm font-medium text-luna-text hover:bg-luna-surface-muted transition-colors"
        >
          <span className="inline-flex items-center gap-2 min-w-0">
            <SlidersHorizontal
              className="h-4 w-4 shrink-0 text-luna-accent"
              aria-hidden="true"
            />
            <span className="truncate">Симптомы, энергия, сон и свои отметки</span>
          </span>
          {(symptomCount > 0 || metricsCount > 0) && (
            <span className="shrink-0 text-xs text-luna-text-muted tabular-nums">
              {symptomCount > 0 ? `симпт.: ${symptomCount}` : ''}
              {symptomCount > 0 && metricsCount > 0 ? ' · ' : ''}
              {metricsCount > 0 ? `шкалы: ${metricsCount}/5` : ''}
            </span>
          )}
        </button>
      </div>

      <WellnessSheet
        isOpen={wellnessOpen}
        onClose={() => setWellnessOpen(false)}
        date={today}
      />
    </section>
  );
}
