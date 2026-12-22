import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '@/src/hooks/useOnlineStatus';

export function OfflineBanner() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-2xl border border-luna-border bg-luna-surface px-4 py-2 text-xs font-medium text-luna-text shadow-lg whitespace-nowrap"
      style={{ top: 'calc(0.75rem + env(safe-area-inset-top, 0px))' }}
    >
      <WifiOff className="h-3.5 w-3.5 text-luna-accent shrink-0" aria-hidden="true" />
      <span>Автономный режим — данные доступны локально</span>
    </div>
  );
}
