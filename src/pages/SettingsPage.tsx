import { BookOpen, Check, ChevronRight, Monitor, Moon, Sun } from 'lucide-react';
import { useLuna } from '@/src/context/LunaContext';
import { PALETTE_OPTIONS } from '@/src/data/themes';
import { NotificationSettings } from '@/src/components/settings/NotificationSettings';
import { PrivacySettings } from '@/src/components/settings/PrivacySettings';
import { PWAInstallCard } from '@/src/components/common/PWAInstallCard';
import type {
  CalendarDisplaySettings,
  DateFormat,
  FirstDayOfWeek,
  ThemeMode,
} from '@/src/types/luna';

const THEME_MODES: { id: ThemeMode; label: string; icon: typeof Sun }[] = [
  { id: 'light', label: 'Светлая', icon: Sun },
  { id: 'dark', label: 'Тёмная', icon: Moon },
  { id: 'system', label: 'Системная', icon: Monitor },
];

const DATE_FORMATS: { id: DateFormat; label: string; example: string }[] = [
  { id: 'long', label: 'Текстовый', example: '22 декабря 2026' },
  { id: 'dmy', label: 'ДД.ММ.ГГГГ', example: '22.12.2026' },
  { id: 'iso', label: 'ГГГГ-ММ-ДД', example: '2026-12-22' },
];

const CALENDAR_TOGGLES: Array<{
  key: keyof CalendarDisplaySettings;
  label: string;
  description: string;
}> = [
  {
    key: 'showPredictedPeriod',
    label: 'Прогнозируемые месячные',
    description: 'Показывать пунктиром ожидаемые дни будущих циклов',
  },
  {
    key: 'showFertileWindow',
    label: 'Фертильное окно',
    description: 'Подсвечивать приблизительный период повышенной фертильности',
  },
  {
    key: 'showOvulation',
    label: 'Предполагаемая овуляция',
    description: 'Отмечать расчётный день овуляции значком цветка',
  },
  {
    key: 'showMoodDots',
    label: 'Эмодзи настроения',
    description: 'Показывать значок настроения в ячейках на широких экранах',
  },
  {
    key: 'showIntimacyMarkers',
    label: 'Значки личной активности',
    description: 'Отображать небольшое сердечко в дни с интимными отметками',
  },
];

function SwitchControl({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: string;
  onChange: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors ${
        checked
          ? 'border-luna-accent bg-luna-accent'
          : 'border-luna-border bg-luna-surface-muted'
      }`}
    >
      <span
        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </button>
  );
}

export function SettingsPage({ onLockNow }: { onLockNow: () => void }) {
  const { state, isDark, updateSettings, pushToast, setActiveTab } = useLuna();
  const { settings } = state;

  const handlePaletteSelect = (palette: typeof settings.palette) => {
    updateSettings({ palette });
    pushToast('Цветовая палитра обновлена');
  };

  const handleFirstDayChange = (firstDayOfWeek: FirstDayOfWeek) => {
    updateSettings({ firstDayOfWeek });
  };

  const toggleCalendarKey = (key: keyof CalendarDisplaySettings) => {
    updateSettings({
      calendar: {
        ...settings.calendar,
        [key]: !settings.calendar[key],
      },
    });
  };

  return (
    <div className="luna-fade-in max-w-3xl space-y-6 lg:space-y-8">
      <header className="space-y-1">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-luna-text leading-tight">
          Настройки и персонализация
        </h1>
        <p className="text-sm text-luna-text-muted">
          Все параметры сохраняются локально на вашем устройстве.
        </p>
      </header>

      {/* Быстрый переход в полезный раздел (удобно на мобильном) */}
      <button
        type="button"
        onClick={() => setActiveTab('learn')}
        className="luna-card flex min-h-[60px] w-full items-center justify-between gap-3 rounded-3xl px-5 py-4 text-left hover:bg-luna-surface-muted/60 transition-colors"
      >
        <span className="flex items-center gap-3.5 min-w-0">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-luna-accent-soft text-luna-accent">
            <BookOpen className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-luna-text">
              Полезная информация
            </span>
            <span className="block text-xs text-luna-text-muted truncate">
              9 статей о фазах цикла, ПМС, сне и уходе за собой
            </span>
          </span>
        </span>
        <ChevronRight
          className="h-5 w-5 shrink-0 text-luna-text-muted"
          aria-hidden="true"
        />
      </button>

      {/* Внешний вид и палитры */}
      <section className="luna-card rounded-3xl p-6 space-y-6">
        <div className="space-y-3">
          <h2 className="text-base font-semibold text-luna-text">Тема оформления</h2>
          <div className="grid grid-cols-3 gap-2 p-1 rounded-2xl bg-luna-surface-muted">
            {THEME_MODES.map((mode) => {
              const Icon = mode.icon;
              const active = settings.themeMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => updateSettings({ themeMode: mode.id })}
                  className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-2 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-luna-surface text-luna-text shadow-sm'
                      : 'text-luna-text-muted hover:text-luna-text'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{mode.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-3 border-t border-luna-border pt-5">
          <h2 className="text-base font-semibold text-luna-text">Цветовая палитра</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {PALETTE_OPTIONS.map((palette) => {
              const active = settings.palette === palette.id;
              const swatches = isDark ? palette.darkSwatch : palette.lightSwatch;
              return (
                <button
                  key={palette.id}
                  type="button"
                  onClick={() => handlePaletteSelect(palette.id)}
                  className={`flex min-h-[68px] items-center justify-between gap-3 rounded-2xl border p-4 text-left transition-colors ${
                    active
                      ? 'border-luna-accent bg-luna-accent-soft'
                      : 'border-luna-border bg-luna-bg hover:bg-luna-surface-muted'
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <p className="text-sm font-semibold text-luna-text truncate">
                      {palette.name}
                    </p>
                    <p className="text-xs text-luna-text-muted truncate">
                      {palette.description}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {swatches.map((hex) => (
                      <span
                        key={hex}
                        className="h-5 w-5 rounded-full border border-black/10"
                        style={{ backgroundColor: hex }}
                        aria-hidden="true"
                      />
                    ))}
                    {active && (
                      <Check
                        className="h-4 w-4 text-luna-accent ml-1"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Персональные параметры */}
      <section className="luna-card rounded-3xl p-6 space-y-5">
        <h2 className="text-base font-semibold text-luna-text">
          Личные параметры цикла
        </h2>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-luna-text-muted">
            Ваше имя
          </span>
          <input
            type="text"
            value={settings.userName}
            maxLength={60}
            placeholder="Например, Анна"
            onChange={(e) => updateSettings({ userName: e.target.value })}
            className="min-h-[44px] w-full rounded-xl border border-luna-border bg-luna-bg px-3.5 py-2 text-sm text-luna-text placeholder:text-luna-text-muted/60"
          />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-luna-text-muted">
              Базовая длина цикла (дней)
            </span>
            <input
              type="number"
              min={18}
              max={60}
              value={settings.averageCycleLength}
              onChange={(e) =>
                updateSettings({ averageCycleLength: Number(e.target.value) })
              }
              className="min-h-[44px] w-full rounded-xl border border-luna-border bg-luna-bg px-3.5 py-2 text-sm text-luna-text tabular-nums"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-luna-text-muted">
              Базовая длительность месячных (дней)
            </span>
            <input
              type="number"
              min={1}
              max={15}
              value={settings.averagePeriodLength}
              onChange={(e) =>
                updateSettings({ averagePeriodLength: Number(e.target.value) })
              }
              className="min-h-[44px] w-full rounded-xl border border-luna-border bg-luna-bg px-3.5 py-2 text-sm text-luna-text tabular-nums"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-luna-border pt-5">
          <div className="space-y-2">
            <p className="text-xs font-medium text-luna-text-muted">
              Формат даты
            </p>
            <div className="flex flex-col gap-1.5">
              {DATE_FORMATS.map((fmt) => {
                const active = settings.dateFormat === fmt.id;
                return (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => updateSettings({ dateFormat: fmt.id })}
                    className={`flex min-h-[44px] items-center justify-between rounded-xl border px-3.5 py-2 text-sm transition-colors ${
                      active
                        ? 'border-luna-accent bg-luna-accent-soft text-luna-accent font-medium'
                        : 'border-luna-border bg-luna-bg text-luna-text hover:bg-luna-surface-muted'
                    }`}
                  >
                    <span>{fmt.label}</span>
                    <span className="text-xs opacity-75 tabular-nums">
                      {fmt.example}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-luna-text-muted">
              Первый день недели
            </p>
            <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-luna-surface-muted">
              {(
                [
                  { id: 'mon', label: 'Понедельник' },
                  { id: 'sun', label: 'Воскресенье' },
                ] as const
              ).map((opt) => {
                const active = settings.firstDayOfWeek === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleFirstDayChange(opt.id)}
                    className={`min-h-[44px] rounded-xl px-2 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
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
        </div>
      </section>

      {/* Отображение календаря */}
      <section className="luna-card rounded-3xl p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-luna-text">
            Отображение календаря
          </h2>
          <p className="text-xs text-luna-text-muted">
            Выберите, какие прогнозы и значки показывать в сетке месяцев.
          </p>
        </div>

        <div className="divide-y divide-luna-border">
          {CALENDAR_TOGGLES.map((item) => (
            <div
              key={item.key}
              className="flex items-center justify-between gap-4 py-3.5 first:pt-1 last:pb-1"
            >
              <div className="space-y-0.5 min-w-0">
                <p className="text-sm font-medium text-luna-text">{item.label}</p>
                <p className="text-xs text-luna-text-muted leading-snug">
                  {item.description}
                </p>
              </div>
              <SwitchControl
                checked={settings.calendar[item.key]}
                label={item.label}
                onChange={() => toggleCalendarKey(item.key)}
              />
            </div>
          ))}

          <div className="flex items-center justify-between gap-4 py-3.5 last:pb-1">
            <div className="space-y-0.5 min-w-0">
              <p className="text-sm font-medium text-luna-text">
                Скрывать интимные отметки на главном экране
              </p>
              <p className="text-xs text-luna-text-muted leading-snug">
                Рекомендуется оставить включённым для конфиденциальности
              </p>
            </div>
            <SwitchControl
              checked={settings.hideIntimateOnHome}
              label="Скрывать интимные отметки на главном экране"
              onChange={() =>
                updateSettings({
                  hideIntimateOnHome: !settings.hideIntimateOnHome,
                })
              }
            />
          </div>
        </div>
      </section>

      {/* Уведомления */}
      <NotificationSettings />

      {/* Приватность и безопасность */}
      <PrivacySettings onLockNow={onLockNow} />

      {/* Установка PWA */}
      <PWAInstallCard />
    </div>
  );
}
