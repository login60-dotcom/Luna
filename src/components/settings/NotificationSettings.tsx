import { useState } from 'react';
import { Bell, BellOff, Send } from 'lucide-react';
import { useLuna } from '@/src/context/LunaContext';
import { NOTIFICATION_CATALOG } from '@/src/data/catalog';
import {
  getNotificationPermission,
  requestNotificationPermission,
  showLocalNotification,
  type NotificationPermissionState,
} from '@/src/services/notifications';
import type { NotificationKey } from '@/src/types/luna';

export function NotificationSettings() {
  const { state, updateSettings, pushToast } = useLuna();
  const [permission, setPermission] = useState<NotificationPermissionState>(() =>
    getNotificationPermission()
  );

  const handleRequestPermission = async () => {
    const result = await requestNotificationPermission();
    setPermission(result);
    if (result === 'granted') {
      pushToast('Разрешение на уведомления получено');
    } else if (result === 'denied') {
      pushToast(
        'Уведомления заблокированы в настройках браузера',
        'error'
      );
    } else if (result === 'unsupported') {
      pushToast('Этот браузер не поддерживает уведомления', 'info');
    }
  };

  const handleToggle = async (key: NotificationKey) => {
    const current = state.settings.notifications[key];
    const nextEnabled = !current.enabled;

    if (nextEnabled && permission === 'default') {
      const result = await requestNotificationPermission();
      setPermission(result);
      if (result !== 'granted') {
        pushToast(
          'Чтобы получать уведомления, разрешите их в браузере',
          'info'
        );
        return;
      }
    }

    if (nextEnabled && permission === 'denied') {
      pushToast(
        'Разрешение заблокировано — включите его в настройках сайта в браузере',
        'error'
      );
      return;
    }

    updateSettings({
      notifications: {
        ...state.settings.notifications,
        [key]: { ...current, enabled: nextEnabled },
      },
    });
    pushToast(
      nextEnabled ? 'Напоминание включено' : 'Напоминание выключено',
      'info'
    );
  };

  const handleTimeChange = (key: NotificationKey, time: string) => {
    const current = state.settings.notifications[key];
    updateSettings({
      notifications: {
        ...state.settings.notifications,
        [key]: { ...current, time },
      },
    });
  };

  const handleTest = () => {
    const ok = showLocalNotification(
      'LUNA · Тестовое уведомление',
      'Уведомления работают. Мы не отправляем лишних сообщений без вашего согласия.'
    );
    if (ok) {
      pushToast('Тестовое уведомление отправлено');
    } else {
      pushToast('Не удалось отправить уведомление', 'error');
    }
  };

  return (
    <section className="luna-card rounded-3xl p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-luna-text">Уведомления</h2>
          <p className="text-xs text-luna-text-muted leading-relaxed">
            LUNA никогда не отправляет уведомления без вашего явного разрешения.
          </p>
        </div>

        {permission === 'granted' ? (
          <button
            type="button"
            onClick={handleTest}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-luna-border bg-luna-bg px-3.5 py-2 text-xs font-medium text-luna-text hover:bg-luna-surface-muted transition-colors whitespace-nowrap"
          >
            <Send className="h-3.5 w-3.5 text-luna-accent" aria-hidden="true" />
            <span>Проверить</span>
          </button>
        ) : (
          permission !== 'unsupported' && (
            <button
              type="button"
              onClick={handleRequestPermission}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-luna-accent px-4 py-2 text-xs font-medium text-white hover:bg-luna-accent-hover transition-colors whitespace-nowrap"
            >
              <Bell className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Разрешить уведомления</span>
            </button>
          )
        )}
      </div>

      {permission === 'unsupported' && (
        <p className="inline-flex items-start gap-2 rounded-2xl bg-luna-surface-muted p-3.5 text-xs text-luna-text-muted leading-relaxed">
          <BellOff className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            Этот браузер не поддерживает локальные уведомления. Вы всё равно можете настроить напоминания для установленного PWA.
          </span>
        </p>
      )}

      {permission === 'denied' && (
        <p className="rounded-2xl bg-luna-period-soft p-3.5 text-xs text-luna-period leading-relaxed">
          Доступ к уведомлениям отклонён в браузере. Чтобы включить их, измените разрешение для этого сайта в настройках браузера.
        </p>
      )}

      <div className="divide-y divide-luna-border">
        {NOTIFICATION_CATALOG.map((item) => {
          const pref = state.settings.notifications[item.key];
          return (
            <div
              key={item.key}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4 first:pt-1 last:pb-1"
            >
              <div className="space-y-0.5 min-w-0">
                <p className="text-sm font-medium text-luna-text">{item.title}</p>
                <p className="text-xs text-luna-text-muted leading-snug">
                  {item.description}
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0 self-end sm:self-auto">
                <label className="sr-only" htmlFor={`notif-time-${item.key}`}>
                  Время для: {item.title}
                </label>
                <input
                  id={`notif-time-${item.key}`}
                  type="time"
                  value={pref.time}
                  onChange={(e) => handleTimeChange(item.key, e.target.value)}
                  className="min-h-[40px] rounded-xl border border-luna-border bg-luna-bg px-2.5 py-1.5 text-xs font-medium text-luna-text tabular-nums"
                />

                <button
                  type="button"
                  role="switch"
                  aria-checked={pref.enabled}
                  aria-label={item.title}
                  onClick={() => handleToggle(item.key)}
                  className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors ${
                    pref.enabled
                      ? 'border-luna-accent bg-luna-accent'
                      : 'border-luna-border bg-luna-surface-muted'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                      pref.enabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <p className="text-[11px] text-luna-text-muted leading-relaxed">
        Локальные веб-уведомления проверяются автоматически при открытом приложении и в установленном PWA в поддерживаемых браузерах.
      </p>
    </section>
  );
}
