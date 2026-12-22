import { ChevronLeft, ChevronRight, Flower2, Heart } from 'lucide-react';
import { useMemo } from 'react';
import { useLuna } from '@/src/context/LunaContext';
import { MOOD_OPTIONS } from '@/src/data/catalog';
import { getDayCycleInfo } from '@/src/engine/cycleEngine';
import {
  formatDateByPreference,
  formatMonthTitle,
  getMonthGridDates,
  getWeekdayHeaders,
} from '@/src/engine/dateUtils';
import type { ISODateString } from '@/src/types/luna';

interface MonthGridProps {
  year: number;
  monthIndex: number;
  selectedDate: ISODateString;
  onSelectDate: (date: ISODateString) => void;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onGoToday: () => void;
}

export function MonthGrid({
  year,
  monthIndex,
  selectedDate,
  onSelectDate,
  onPrevMonth,
  onNextMonth,
  onGoToday,
}: MonthGridProps) {
  const { state, prediction, today } = useLuna();
  const { settings, dailyLogs } = state;
  const { calendar } = settings;

  const weekdays = useMemo(
    () => getWeekdayHeaders(settings.firstDayOfWeek),
    [settings.firstDayOfWeek]
  );

  const cells = useMemo(
    () => getMonthGridDates(year, monthIndex, settings.firstDayOfWeek),
    [year, monthIndex, settings.firstDayOfWeek]
  );

  const monthTitle = formatMonthTitle(year, monthIndex);
  const [todayY, todayM] = today.split('-').map(Number);
  const isCurrentMonth = year === todayY && monthIndex === todayM - 1;

  return (
    <section
      className="luna-card rounded-3xl p-4 sm:p-6 space-y-5"
      aria-label={`Календарь: ${monthTitle}`}
    >
      {/* Шапка переключения месяцев */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onPrevMonth}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-luna-border bg-luna-bg text-luna-text hover:bg-luna-surface-muted transition-colors"
            aria-label="Предыдущий месяц"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onNextMonth}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-luna-border bg-luna-bg text-luna-text hover:bg-luna-surface-muted transition-colors"
            aria-label="Следующий месяц"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <h2 className="font-display text-2xl sm:text-3xl font-semibold text-luna-text text-center truncate px-2">
          {monthTitle}
        </h2>

        <button
          type="button"
          onClick={onGoToday}
          disabled={isCurrentMonth && selectedDate === today}
          className="min-h-[44px] rounded-xl border border-luna-border bg-luna-bg px-3.5 py-2 text-xs sm:text-sm font-medium text-luna-text hover:bg-luna-surface-muted disabled:opacity-45 disabled:cursor-default transition-colors whitespace-nowrap"
        >
          Сегодня
        </button>
      </div>

      {/* Дни недели */}
      <div className="grid grid-cols-7 gap-1 sm:gap-1.5 text-center">
        {weekdays.map((day) => (
          <span
            key={day}
            className="py-1.5 text-xs font-medium text-luna-text-muted"
          >
            {day}
          </span>
        ))}
      </div>

      {/* Сетка дат */}
      <div
        key={`${year}-${monthIndex}`}
        className="grid grid-cols-7 gap-1 sm:gap-1.5 luna-fade-in"
      >
        {cells.map((cell) => {
          const info = getDayCycleInfo(
            cell.date,
            prediction,
            settings,
            dailyLogs,
            today
          );
          const log = dailyLogs[cell.date];
          const isSelected = cell.date === selectedDate;

          const showPredicted =
            info.status === 'predicted_period' && calendar.showPredictedPeriod;
          const showFertile =
            info.status === 'fertile' && calendar.showFertileWindow;
          const showOvulation =
            info.status === 'ovulation' && calendar.showOvulation;

          const hasNoteOrSymptoms = Boolean(
            log &&
              (log.note.trim() ||
                log.symptoms.length > 0 ||
                log.customSymptomIds.length > 0 ||
                Object.values(log.metrics).some((v) => v !== undefined))
          );
          const hasMood = Boolean(log && log.moods.length > 0);
          const firstMoodEmoji =
            hasMood && calendar.showMoodDots
              ? MOOD_OPTIONS.find((m) => m.id === log?.moods[0])?.emoji
              : undefined;
          const hasIntimacy = Boolean(
            calendar.showIntimacyMarkers &&
              log?.intimacy &&
              log.intimacy.events.length > 0
          );

          let cellVisualClass =
            'bg-transparent text-luna-text hover:bg-luna-surface-muted border border-transparent';

          if (info.status === 'actual_period') {
            cellVisualClass =
              'bg-luna-period text-white border border-luna-period hover:opacity-92';
          } else if (showPredicted) {
            cellVisualClass =
              'bg-luna-period-soft text-luna-period border border-dashed border-luna-period/70 hover:border-luna-period';
          } else if (showOvulation) {
            cellVisualClass =
              'bg-luna-fertile-soft text-luna-ovulation border border-luna-ovulation/50 hover:border-luna-ovulation';
          } else if (showFertile) {
            cellVisualClass =
              'bg-luna-fertile-soft text-luna-fertile border border-luna-fertile/20 hover:border-luna-fertile/40';
          }

          if (!cell.inCurrentMonth) {
            cellVisualClass += ' opacity-38';
          }

          const statusDesc =
            info.status === 'actual_period'
              ? 'фактические месячные'
              : showPredicted
                ? 'прогнозируемые месячные'
                : showOvulation
                  ? 'предполагаемая овуляция'
                  : showFertile
                    ? 'фертильное окно'
                    : '';

          return (
            <button
              key={cell.date}
              type="button"
              onClick={() => onSelectDate(cell.date)}
              aria-label={`${formatDateByPreference(
                cell.date,
                settings.dateFormat
              )}${statusDesc ? `, ${statusDesc}` : ''}${
                info.isToday ? ', сегодня' : ''
              }${hasNoteOrSymptoms || hasMood ? ', есть записи' : ''}`}
              aria-pressed={isSelected}
              className={`relative flex min-h-[52px] sm:min-h-[68px] flex-col items-center justify-between rounded-2xl p-1.5 sm:p-2 transition-colors ${cellVisualClass} ${
                isSelected
                  ? 'ring-2 ring-luna-accent ring-offset-2 ring-offset-luna-surface'
                  : info.isToday
                    ? 'ring-1 ring-luna-text/45'
                    : ''
              }`}
            >
              <div className="flex w-full items-start justify-between gap-0.5">
                <span
                  className={`text-xs sm:text-sm font-semibold tabular-nums leading-none ${
                    info.isToday && info.status !== 'actual_period'
                      ? 'underline underline-offset-2'
                      : ''
                  }`}
                >
                  {cell.dayNumber}
                </span>

                {showOvulation && (
                  <Flower2
                    className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0 text-luna-ovulation"
                    aria-hidden="true"
                  />
                )}
              </div>

              <div className="flex items-center justify-center gap-1 min-h-[14px]">
                {firstMoodEmoji && (
                  <span
                    className="hidden sm:inline text-[11px] leading-none"
                    aria-hidden="true"
                  >
                    {firstMoodEmoji}
                  </span>
                )}
                {hasIntimacy && (
                  <Heart
                    className={`h-2.5 w-2.5 shrink-0 ${
                      info.status === 'actual_period'
                        ? 'text-white'
                        : 'text-luna-secondary'
                    }`}
                    fill="currentColor"
                    aria-hidden="true"
                  />
                )}
                {(hasNoteOrSymptoms || (hasMood && !firstMoodEmoji)) && (
                  <span
                    className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                      info.status === 'actual_period'
                        ? 'bg-white'
                        : 'bg-luna-accent'
                    }`}
                    aria-hidden="true"
                  />
                )}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
