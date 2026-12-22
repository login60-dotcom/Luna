import type {
  CyclePrediction,
  DailyLog,
  ISODateString,
  NotificationKey,
  UserSettings,
} from '@/src/types/luna';
import { formatDaysRu, getTodayISO } from '@/src/engine/dateUtils';

export type NotificationPermissionState =
  | 'granted'
  | 'denied'
  | 'default'
  | 'unsupported';

const SENT_LOG_STORAGE_KEY = 'luna.notifications.sent';

export function getNotificationPermission(): NotificationPermissionState {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationPermissionState> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    const result = await Notification.requestPermission();
    return result;
  } catch {
    return getNotificationPermission();
  }
}

export function showLocalNotification(title: string, body: string): boolean {
  if (getNotificationPermission() !== 'granted') return false;
  try {
    new Notification(title, {
      body,
      tag: `luna-${Date.now()}`,
      silent: false,
    });
    return true;
  } catch {
    return false;
  }
}

function loadSentMap(): Record<string, ISODateString> {
  try {
    const raw = window.localStorage.getItem(SENT_LOG_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveSentMap(map: Record<string, ISODateString>): void {
  try {
    window.localStorage.setItem(SENT_LOG_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Игнорируем ошибку доступа к localStorage
  }
}

function isTimeReached(targetHHMM: string, now: Date): boolean {
  const [hh, mm] = targetHHMM.split(':').map(Number);
  if (!Number.isFinite(hh) || !Number.isFinite(mm)) return false;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const targetMinutes = hh * 60 + mm;
  return nowMinutes >= targetMinutes;
}

export interface DueNotification {
  key: NotificationKey;
  title: string;
  body: string;
}

export function getDueNotifications(
  prediction: CyclePrediction,
  settings: UserSettings,
  dailyLogs: Record<ISODateString, DailyLog>,
  now: Date = new Date()
): DueNotification[] {
  const today = getTodayISO();
  const prefs = settings.notifications;
  const due: DueNotification[] = [];

  if (
    prefs.periodSoon.enabled &&
    prediction.hasHistory &&
    !prediction.isOnPeriodNow &&
    !prediction.isLate &&
    prediction.daysUntilNextPeriod === 2 &&
    isTimeReached(prefs.periodSoon.time, now)
  ) {
    due.push({
      key: 'periodSoon',
      title: 'LUNA · Скоро месячные',
      body: 'По предварительным расчётам месячные ожидаются примерно через 2 дня.',
    });
  }

  if (
    prefs.periodStart.enabled &&
    prediction.hasHistory &&
    !prediction.isOnPeriodNow &&
    prediction.daysUntilNextPeriod === 0 &&
    !prediction.isLate &&
    isTimeReached(prefs.periodStart.time, now)
  ) {
    due.push({
      key: 'periodStart',
      title: 'LUNA · Предполагаемое начало цикла',
      body: 'Сегодня расчётный день начала месячных. При необходимости отметьте дату в календаре.',
    });
  }

  if (
    prefs.periodLogReminder.enabled &&
    prediction.hasHistory &&
    !prediction.isOnPeriodNow &&
    prediction.isLate &&
    prediction.daysLate >= 1 &&
    isTimeReached(prefs.periodLogReminder.time, now)
  ) {
    due.push({
      key: 'periodLogReminder',
      title: 'LUNA · Напоминание об отметке',
      body: `Расчётная дата прошла (${formatDaysRu(prediction.daysLate)} назад). Если цикл начался, отметьте его.`,
    });
  }

  if (
    prefs.ovulationEstimate.enabled &&
    prediction.ovulationDate === today &&
    isTimeReached(prefs.ovulationEstimate.time, now)
  ) {
    due.push({
      key: 'ovulationEstimate',
      title: 'LUNA · Предполагаемая овуляция',
      body: 'Приблизительная дата середины цикла. Помните, что календарный расчёт ориентировочен.',
    });
  }

  if (
    prefs.dailyJournal.enabled &&
    isTimeReached(prefs.dailyJournal.time, now)
  ) {
    const todayLog = dailyLogs[today];
    const hasEntry = Boolean(
      todayLog &&
        (todayLog.note.trim() ||
          todayLog.moods.length > 0 ||
          todayLog.symptoms.length > 0)
    );
    if (!hasEntry) {
      due.push({
        key: 'dailyJournal',
        title: 'LUNA · Как прошёл ваш день?',
        body: 'Пара секунд на отметку настроения или короткую заметку поможет видеть динамику цикла.',
      });
    }
  }

  return due;
}

export function dispatchDueNotifications(
  prediction: CyclePrediction,
  settings: UserSettings,
  dailyLogs: Record<ISODateString, DailyLog>
): void {
  if (getNotificationPermission() !== 'granted') return;
  const today = getTodayISO();
  const sent = loadSentMap();
  const due = getDueNotifications(prediction, settings, dailyLogs, new Date());

  let changed = false;
  for (const item of due) {
    if (sent[item.key] === today) continue;
    const shown = showLocalNotification(item.title, item.body);
    if (shown) {
      sent[item.key] = today;
      changed = true;
    }
  }

  if (changed) {
    saveSentMap(sent);
  }
}
