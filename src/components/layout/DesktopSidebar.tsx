import { Moon, Sun } from 'lucide-react';
import { useLuna } from '@/src/context/LunaContext';
import { NAV_ITEMS } from '@/src/components/layout/navConfig';

export function DesktopSidebar() {
  const { activeTab, setActiveTab, isDark, updateSettings, state } = useLuna();

  const toggleTheme = () => {
    updateSettings({ themeMode: isDark ? 'light' : 'dark' });
  };

  return (
    <aside
      className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:justify-between border-r border-luna-border bg-luna-surface px-5 py-7 sticky top-0 h-dvh"
      aria-label="Основная навигация"
    >
      <div className="flex flex-col gap-8">
        <button
          type="button"
          onClick={() => setActiveTab('home')}
          className="flex items-center gap-3 px-2 text-left group"
        >
          <span
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-luna-accent-soft text-luna-accent transition-transform duration-200 group-hover:scale-105"
            aria-hidden="true"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
              <path
                d="M15.8 3.6a8.6 8.6 0 1 0 4.6 15.8A7.4 7.4 0 0 1 15.8 3.6Z"
                fill="currentColor"
                opacity="0.92"
              />
            </svg>
          </span>
          <span className="font-display text-2xl font-semibold tracking-wide text-luna-text whitespace-nowrap">
            LUNA
          </span>
        </button>

        <nav className="flex flex-col gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-luna-accent-soft text-luna-accent'
                    : 'text-luna-text-muted hover:bg-luna-surface-muted hover:text-luna-text'
                }`}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="flex flex-col gap-3 border-t border-luna-border pt-5">
        {state.settings.userName.trim() !== '' && (
          <p className="px-2 text-xs text-luna-text-muted truncate">
            {state.settings.userName.trim()}
          </p>
        )}
        <button
          type="button"
          onClick={toggleTheme}
          className="flex min-h-[44px] w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium text-luna-text-muted hover:bg-luna-surface-muted hover:text-luna-text transition-colors"
        >
          <span className="flex items-center gap-3 whitespace-nowrap">
            {isDark ? (
              <Sun className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
            ) : (
              <Moon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
            )}
            <span>{isDark ? 'Светлая тема' : 'Тёмная тема'}</span>
          </span>
        </button>
      </div>
    </aside>
  );
}
