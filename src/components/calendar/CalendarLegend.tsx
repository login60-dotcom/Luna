import { Flower2, Heart } from 'lucide-react';
import { useLuna } from '@/src/context/LunaContext';

export function CalendarLegend() {
  const { state } = useLuna();
  const { calendar } = state.settings;

  return (
    <div
      className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-luna-text-muted"
      aria-label="Обозначения в календаре"
    >
      <span className="inline-flex items-center gap-2">
        <span
          className="h-3.5 w-3.5 rounded-full bg-luna-period shrink-0"
          aria-hidden="true"
        />
        <span>Фактические месячные</span>
      </span>

      {calendar.showPredictedPeriod && (
        <span className="inline-flex items-center gap-2">
          <span
            className="h-3.5 w-3.5 rounded-full border border-dashed border-luna-period bg-luna-period-soft shrink-0"
            aria-hidden="true"
          />
          <span>Прогноз месячных</span>
        </span>
      )}

      {calendar.showFertileWindow && (
        <span className="inline-flex items-center gap-2">
          <span
            className="h-3.5 w-3.5 rounded-full bg-luna-fertile-soft border border-luna-fertile/40 shrink-0"
            aria-hidden="true"
          />
          <span>Фертильное окно</span>
        </span>
      )}

      {calendar.showOvulation && (
        <span className="inline-flex items-center gap-2">
          <Flower2
            className="h-3.5 w-3.5 text-luna-ovulation shrink-0"
            aria-hidden="true"
          />
          <span>Предполагаемая овуляция</span>
        </span>
      )}

      {calendar.showIntimacyMarkers && (
        <span className="inline-flex items-center gap-2">
          <Heart
            className="h-3.5 w-3.5 text-luna-secondary shrink-0"
            aria-hidden="true"
          />
          <span>Личная отметка</span>
        </span>
      )}

      <span className="inline-flex items-center gap-2">
        <span
          className="h-1.5 w-1.5 rounded-full bg-luna-accent shrink-0"
          aria-hidden="true"
        />
        <span>Записи и заметки</span>
      </span>
    </div>
  );
}
