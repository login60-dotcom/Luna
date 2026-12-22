import { useLuna } from '@/src/context/LunaContext';
import { MOBILE_NAV_ITEMS } from '@/src/components/layout/navConfig';

export function BottomNav() {
  const { activeTab, setActiveTab } = useLuna();

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 lg:hidden border-t border-luna-border bg-luna-surface/92 backdrop-blur-md pb-safe pl-safe pr-safe"
      aria-label="Нижняя навигация"
    >
      <div className="grid grid-cols-5 h-16 items-center px-1">
        {MOBILE_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive =
            activeTab === item.id ||
            (item.id === 'settings' && activeTab === 'learn');
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 transition-colors ${
                isActive
                  ? 'text-luna-accent'
                  : 'text-luna-text-muted hover:text-luna-text'
              }`}
            >
              <Icon
                className="h-[20px] w-[20px] shrink-0"
                strokeWidth={isActive ? 2.2 : 1.75}
                aria-hidden="true"
              />
              <span className="text-[11px] font-medium leading-none whitespace-nowrap">
                {item.shortLabel}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
