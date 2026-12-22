import { useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { useLuna } from '@/src/context/LunaContext';
import { CycleRing } from '@/src/components/home/CycleRing';
import { QuickMoodCard } from '@/src/components/home/QuickMoodCard';
import { CycleOverviewCards } from '@/src/components/home/CycleOverviewCards';
import { PeriodSheet } from '@/src/components/tracking/PeriodSheet';
import { ConfirmDialog } from '@/src/components/common/ConfirmDialog';
import {
  formatDateByPreference,
  formatWeekdayLong,
} from '@/src/engine/dateUtils';
import type { ComputedCycle } from '@/src/types/luna';

export function HomePage() {
  const {
    state,
    today,
    prediction,
    deleteCycle,
    setActiveTab,
  } = useLuna();

  const [periodSheetOpen, setPeriodSheetOpen] = useState(false);
  const [editingCycle, setEditingCycle] = useState<ComputedCycle | null>(null);
  const [cycleToDelete, setCycleToDelete] = useState<ComputedCycle | null>(null);

  const latestCycle =
    prediction.computedCycles[prediction.computedCycles.length - 1] ?? null;

  const isActiveUnclosedPeriod =
    Boolean(latestCycle) && !latestCycle?.endDate && prediction.isOnPeriodNow;

  const openNewOrFinishPeriod = () => {
    if (isActiveUnclosedPeriod && latestCycle) {
      setEditingCycle(latestCycle);
    } else {
      setEditingCycle(null);
    }
    setPeriodSheetOpen(true);
  };

  const handleEditCycle = (cycle: ComputedCycle) => {
    setEditingCycle(cycle);
    setPeriodSheetOpen(true);
  };

  const greetingName = state.settings.userName.trim();
  const dateDisplay = formatDateByPreference(today, state.settings.dateFormat);
  const weekdayDisplay = formatWeekdayLong(today);

  const primaryActionLabel = !prediction.hasHistory
    ? 'Отметить первые месячные'
    : isActiveUnclosedPeriod
      ? 'Изменить или завершить месячные'
      : 'Отметить начало месячных';

  return (
    <div className="luna-fade-in space-y-6 lg:space-y-8">
      <header className="flex items-end justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <p className="text-xs sm:text-sm text-luna-text-muted capitalize">
            {weekdayDisplay} · {dateDisplay}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-luna-text leading-tight">
            {greetingName ? `Добро пожаловать, ${greetingName}` : 'Сегодня'}
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('settings')}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl border border-luna-border bg-luna-surface px-3.5 sm:px-4 py-2 text-sm font-medium text-luna-text hover:bg-luna-surface-muted transition-colors whitespace-nowrap"
          aria-label="Открыть настройки"
        >
          <SlidersHorizontal className="h-4 w-4 text-luna-text-muted" aria-hidden="true" />
          <span className="hidden sm:inline">Настройки</span>
        </button>
      </header>

      {/* Верхняя зона: круговой индикатор + «Как ты сегодня?» */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-stretch">
        <div className="lg:col-span-5">
          <CycleRing
            prediction={prediction}
            onPrimaryAction={openNewOrFinishPeriod}
            primaryActionLabel={primaryActionLabel}
          />
        </div>

        <div className="lg:col-span-7 flex flex-col justify-between gap-5">
          <QuickMoodCard />

          {/* Быстрые переходы, когда уже есть история */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                setEditingCycle(null);
                setPeriodSheetOpen(true);
              }}
              className="luna-card flex min-h-[52px] items-center justify-between rounded-2xl px-5 py-3 text-left text-sm font-medium text-luna-text hover:bg-luna-surface-muted transition-colors"
            >
              <span>Добавить прошлый цикл</span>
              <span className="text-luna-accent text-base" aria-hidden="true">
                +
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('calendar')}
              className="luna-card flex min-h-[52px] items-center justify-between rounded-2xl px-5 py-3 text-left text-sm font-medium text-luna-text hover:bg-luna-surface-muted transition-colors"
            >
              <span>Открыть календарь</span>
              <span className="text-luna-text-muted text-sm" aria-hidden="true">
                →
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Карточки обзора и последние записи */}
      <CycleOverviewCards
        onEditCycle={handleEditCycle}
        onRequestDeleteCycle={(cycle) => setCycleToDelete(cycle)}
      />

      <PeriodSheet
        isOpen={periodSheetOpen}
        onClose={() => setPeriodSheetOpen(false)}
        editingCycle={editingCycle}
        onRequestDelete={(cycle) => setCycleToDelete(cycle)}
      />

      <ConfirmDialog
        isOpen={Boolean(cycleToDelete)}
        onClose={() => setCycleToDelete(null)}
        onConfirm={() => {
          if (cycleToDelete) {
            deleteCycle(cycleToDelete.id);
          }
        }}
        title="Удалить запись о цикле?"
        description={
          cycleToDelete
            ? `Цикл от ${formatDateByPreference(
                cycleToDelete.startDate,
                state.settings.dateFormat
              )} будет удалён из истории, а прогнозы пересчитаются заново.`
            : ''
        }
        confirmLabel="Удалить"
        cancelLabel="Оставить"
        isDestructive
      />
    </div>
  );
}
