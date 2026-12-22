import { useState } from 'react';
import { CalendarPlus } from 'lucide-react';
import { useLuna } from '@/src/context/LunaContext';
import { MEDICAL_DISCLAIMER } from '@/src/data/catalog';
import { MonthGrid } from '@/src/components/calendar/MonthGrid';
import { CalendarLegend } from '@/src/components/calendar/CalendarLegend';
import { DayDetailContent } from '@/src/components/calendar/DayDetailContent';
import { BottomSheet } from '@/src/components/common/BottomSheet';
import { PeriodSheet } from '@/src/components/tracking/PeriodSheet';
import { ConfirmDialog } from '@/src/components/common/ConfirmDialog';
import { formatDateByPreference } from '@/src/engine/dateUtils';
import type { ComputedCycle, ISODateString } from '@/src/types/luna';

export function CalendarPage() {
  const { today, state, deleteCycle } = useLuna();
  const [initY, initM] = today.split('-').map(Number);

  const [viewYear, setViewYear] = useState(initY);
  const [viewMonth, setViewMonth] = useState(initM - 1);
  const [selectedDate, setSelectedDate] = useState<ISODateString>(today);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);

  const [periodSheetOpen, setPeriodSheetOpen] = useState(false);
  const [editingCycle, setEditingCycle] = useState<ComputedCycle | null>(null);
  const [initialStartDate, setInitialStartDate] = useState<ISODateString | undefined>();
  const [cycleToDelete, setCycleToDelete] = useState<ComputedCycle | null>(null);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleGoToday = () => {
    const [y, m] = today.split('-').map(Number);
    setViewYear(y);
    setViewMonth(m - 1);
    setSelectedDate(today);
  };

  const handleSelectDate = (date: ISODateString) => {
    setSelectedDate(date);
    const [y, m] = date.split('-').map(Number);
    if (y !== viewYear || m - 1 !== viewMonth) {
      setViewYear(y);
      setViewMonth(m - 1);
    }
    // На мобильных и планшетах открываем шторку подробностей дня
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setMobileDetailOpen(true);
    }
  };

  const openAddPeriod = (date?: ISODateString) => {
    setEditingCycle(null);
    setInitialStartDate(date ?? today);
    setPeriodSheetOpen(true);
  };

  const openEditCycle = (cycle: ComputedCycle) => {
    setEditingCycle(cycle);
    setInitialStartDate(undefined);
    setPeriodSheetOpen(true);
  };

  return (
    <div className="luna-fade-in space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-luna-text leading-tight">
            Календарь цикла
          </h1>
          <p className="text-sm text-luna-text-muted">
            Нажмите на любую дату, чтобы посмотреть фазу, отметки и заметки.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openAddPeriod(selectedDate <= today ? selectedDate : today)}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-luna-accent px-4 py-2.5 text-sm font-medium text-white hover:bg-luna-accent-hover transition-colors whitespace-nowrap"
        >
          <CalendarPlus className="h-4 w-4" aria-hidden="true" />
          <span>Отметить месячные</span>
        </button>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 xl:col-span-8 space-y-4">
          <MonthGrid
            year={viewYear}
            monthIndex={viewMonth}
            selectedDate={selectedDate}
            onSelectDate={handleSelectDate}
            onPrevMonth={handlePrevMonth}
            onNextMonth={handleNextMonth}
            onGoToday={handleGoToday}
          />
          <CalendarLegend />
          <p className="text-xs text-luna-text-muted leading-relaxed">
            {MEDICAL_DISCLAIMER}
          </p>
        </div>

        {/* Боковая карточка дня на десктопе */}
        <aside
          className="hidden lg:block lg:col-span-5 xl:col-span-4 luna-card rounded-3xl p-6 sticky top-6"
          aria-label="Подробная карточка выбранного дня"
        >
          <DayDetailContent
            date={selectedDate}
            onAddPeriodForDate={openAddPeriod}
            onEditCycle={openEditCycle}
          />
        </aside>
      </div>

      {/* Кнопка открытия карточки выбранного дня на мобильном, если пользователь закрыл шторку */}
      <div className="lg:hidden">
        <button
          type="button"
          onClick={() => setMobileDetailOpen(true)}
          className="luna-card flex min-h-[52px] w-full items-center justify-between rounded-2xl px-5 py-3 text-left text-sm font-medium text-luna-text"
        >
          <span className="tabular-nums">
            Записи за {formatDateByPreference(selectedDate, state.settings.dateFormat)}
          </span>
          <span className="text-luna-accent text-xs font-semibold">Открыть</span>
        </button>
      </div>

      {/* Мобильная шторка выбранного дня */}
      <BottomSheet
        isOpen={mobileDetailOpen}
        onClose={() => setMobileDetailOpen(false)}
        title="Карточка дня"
      >
        <DayDetailContent
          date={selectedDate}
          onAddPeriodForDate={(d) => {
            setMobileDetailOpen(false);
            openAddPeriod(d);
          }}
          onEditCycle={(c) => {
            setMobileDetailOpen(false);
            openEditCycle(c);
          }}
        />
      </BottomSheet>

      <PeriodSheet
        isOpen={periodSheetOpen}
        onClose={() => setPeriodSheetOpen(false)}
        editingCycle={editingCycle}
        initialStartDate={initialStartDate}
        onRequestDelete={(c) => setCycleToDelete(c)}
      />

      <ConfirmDialog
        isOpen={Boolean(cycleToDelete)}
        onClose={() => setCycleToDelete(null)}
        onConfirm={() => {
          if (cycleToDelete) deleteCycle(cycleToDelete.id);
        }}
        title="Удалить запись о цикле?"
        description={
          cycleToDelete
            ? `Цикл от ${formatDateByPreference(
                cycleToDelete.startDate,
                state.settings.dateFormat
              )} будет удалён из истории.`
            : ''
        }
        confirmLabel="Удалить"
        cancelLabel="Оставить"
        isDestructive
      />
    </div>
  );
}
