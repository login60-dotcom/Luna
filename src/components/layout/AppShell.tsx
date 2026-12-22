import React from 'react';
import { BookOpen, Moon, Sun } from 'lucide-react';
import { useLuna } from '@/src/context/LunaContext';
import { DesktopSidebar } from '@/src/components/layout/DesktopSidebar';
import { BottomNav } from '@/src/components/layout/BottomNav';
import { ToastHost } from '@/src/components/layout/ToastHost';

export function AppShell({ children }: { children: React.ReactNode }) {
  const { activeTab, setActiveTab, isDark, updateSettings } = useLuna();

  return (
    <div className="min-h-dvh bg-luna-bg text-luna-text flex flex-col lg:flex-row">
      <DesktopSidebar />

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex lg:hidden items-center justify-between gap-4 border-b border-luna-border bg-luna-surface/90 backdrop-blur-md px-4 pt-safe h-14">
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <span
              className="flex h-7 w-7 items-center justify-center rounded-xl bg-luna-accent-soft text-luna-accent"
              aria-hidden="true"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
                <path
                  d="M15.8 3.6a8.6 8.6 0 1 0 4.6 15.8A7.4 7.4 0 0 1 15.8 3.6Z"
                  fill="currentColor"
                />
              </svg>
            </span>
            <span className="font-display text-xl font-semibold tracking-wide text-luna-text">
              LUNA
            </span>
          </button>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('learn')}
              className={`flex h-11 w-11 items-center justify-center rounded-xl transition-colors ${
                activeTab === 'learn'
                  ? 'bg-luna-accent-soft text-luna-accent'
                  : 'text-luna-text-muted hover:bg-luna-surface-muted hover:text-luna-text'
              }`}
              aria-label="Полезные материалы"
            >
              <BookOpen className="h-[19px] w-[19px]" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() =>
                updateSettings({ themeMode: isDark ? 'light' : 'dark' })
              }
              className="flex h-11 w-11 items-center justify-center rounded-xl text-luna-text-muted hover:bg-luna-surface-muted hover:text-luna-text transition-colors"
              aria-label={
                isDark ? 'Включить светлую тему' : 'Включить тёмную тему'
              }
            >
              {isDark ? (
                <Sun className="h-[19px] w-[19px]" aria-hidden="true" />
              ) : (
                <Moon className="h-[19px] w-[19px]" aria-hidden="true" />
              )}
            </button>
          </div>
        </header>

        <main
          className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-10 py-6 lg:py-9 pb-28 lg:pb-12"
          id="main-content"
        >
          {children}
        </main>
      </div>

      <BottomNav />
      <ToastHost />
    </div>
  );
}
