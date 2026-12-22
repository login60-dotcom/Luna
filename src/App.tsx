import { useEffect, useState } from 'react';
import { LunaProvider, useLuna } from '@/src/context/LunaContext';
import { AppShell } from '@/src/components/layout/AppShell';
import { OfflineBanner } from '@/src/components/common/OfflineBanner';
import { PinLockScreen } from '@/src/components/security/PinLockScreen';
import { HomePage } from '@/src/pages/HomePage';
import { CalendarPage } from '@/src/pages/CalendarPage';
import { StatsPage } from '@/src/pages/StatsPage';
import { JournalPage } from '@/src/pages/JournalPage';
import { LearnPage } from '@/src/pages/LearnPage';
import { SettingsPage } from '@/src/pages/SettingsPage';
import { dispatchDueNotifications } from '@/src/services/notifications';

function NotificationWatcher() {
  const { prediction, state } = useLuna();

  useEffect(() => {
    const check = () => {
      dispatchDueNotifications(prediction, state.settings, state.dailyLogs);
    };
    check();
    const timer = window.setInterval(check, 60_000);
    return () => window.clearInterval(timer);
  }, [prediction, state.settings, state.dailyLogs]);

  return null;
}

function ProtectedLunaApp() {
  const { state, activeTab } = useLuna();
  const pinEnabled = state.settings.security.pinEnabled;
  const [unlocked, setUnlocked] = useState(!pinEnabled);

  useEffect(() => {
    if (!pinEnabled) {
      setUnlocked(true);
    }
  }, [pinEnabled]);

  const handleLockNow = () => {
    if (pinEnabled) {
      setUnlocked(false);
    }
  };

  if (pinEnabled && !unlocked) {
    return (
      <>
        <OfflineBanner />
        <PinLockScreen onUnlock={() => setUnlocked(true)} />
      </>
    );
  }

  let view;
  switch (activeTab) {
    case 'home':
      view = <HomePage />;
      break;
    case 'calendar':
      view = <CalendarPage />;
      break;
    case 'stats':
      view = <StatsPage />;
      break;
    case 'journal':
      view = <JournalPage />;
      break;
    case 'learn':
      view = <LearnPage />;
      break;
    case 'settings':
      view = <SettingsPage onLockNow={handleLockNow} />;
      break;
    default:
      view = <HomePage />;
  }

  return (
    <>
      <OfflineBanner />
      <NotificationWatcher />
      <AppShell>{view}</AppShell>
    </>
  );
}

export default function App() {
  return (
    <LunaProvider>
      <ProtectedLunaApp />
    </LunaProvider>
  );
}
