import type {
  LunaState,
  NotificationKey,
  NotificationPreference,
  UserSettings,
} from '@/src/types/luna';
import { NOTIFICATION_CATALOG } from '@/src/data/catalog';
import {
  validateCycleLengthSetting,
  validateLutealLengthSetting,
  validatePeriodLengthSetting,
} from '@/src/engine/validation';

export const LUNA_STORAGE_KEY = 'luna.health.state';
export const CURRENT_SCHEMA_VERSION = 1;

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

function buildDefaultNotifications(): Record<
  NotificationKey,
  NotificationPreference
> {
  const result = {} as Record<NotificationKey, NotificationPreference>;
  for (const item of NOTIFICATION_CATALOG) {
    result[item.key] = {
      enabled: false,
      time: item.defaultTime,
    };
  }
  return result;
}

export function createDefaultSettings(): UserSettings {
  return {
    userName: '',
    averageCycleLength: 28,
    averagePeriodLength: 5,
    lutealPhaseLength: 14,
    themeMode: 'light',
    palette: 'dusty-rose',
    dateFormat: 'long',
    firstDayOfWeek: 'mon',
    calendar: {
      showFertileWindow: true,
      showOvulation: true,
      showPredictedPeriod: true,
      showIntimacyMarkers: true,
      showMoodDots: true,
    },
    notifications: buildDefaultNotifications(),
    hideIntimateOnHome: true,
    security: {
      pinEnabled: false,
      biometricEnabled: false,
    },
  };
}

export function createInitialState(): LunaState {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    cycles: [],
    dailyLogs: {},
    customSymptoms: [],
    settings: createDefaultSettings(),
    lastUpdatedAt: new Date().toISOString(),
  };
}

function mergeSettings(raw: Partial<UserSettings> | undefined): UserSettings {
  const defaults = createDefaultSettings();
  if (!raw || typeof raw !== 'object') return defaults;

  const notifications = { ...defaults.notifications };
  if (raw.notifications && typeof raw.notifications === 'object') {
    for (const item of NOTIFICATION_CATALOG) {
      const saved = raw.notifications[item.key];
      if (saved && typeof saved === 'object') {
        notifications[item.key] = {
          enabled: Boolean(saved.enabled),
          time:
            typeof saved.time === 'string' && /^\d{2}:\d{2}$/.test(saved.time)
              ? saved.time
              : item.defaultTime,
        };
      }
    }
  }

  return {
    userName: typeof raw.userName === 'string' ? raw.userName.slice(0, 60) : '',
    averageCycleLength: validateCycleLengthSetting(
      raw.averageCycleLength ?? defaults.averageCycleLength
    ),
    averagePeriodLength: validatePeriodLengthSetting(
      raw.averagePeriodLength ?? defaults.averagePeriodLength
    ),
    lutealPhaseLength: validateLutealLengthSetting(
      raw.lutealPhaseLength ?? defaults.lutealPhaseLength
    ),
    themeMode:
      raw.themeMode === 'light' ||
      raw.themeMode === 'dark' ||
      raw.themeMode === 'system'
        ? raw.themeMode
        : defaults.themeMode,
    palette:
      raw.palette === 'dusty-rose' ||
      raw.palette === 'lavender-mist' ||
      raw.palette === 'warm-peony' ||
      raw.palette === 'nordic-sage'
        ? raw.palette
        : defaults.palette,
    dateFormat:
      raw.dateFormat === 'dmy' ||
      raw.dateFormat === 'long' ||
      raw.dateFormat === 'iso'
        ? raw.dateFormat
        : defaults.dateFormat,
    firstDayOfWeek:
      raw.firstDayOfWeek === 'mon' || raw.firstDayOfWeek === 'sun'
        ? raw.firstDayOfWeek
        : defaults.firstDayOfWeek,
    calendar: {
      showFertileWindow:
        raw.calendar?.showFertileWindow ?? defaults.calendar.showFertileWindow,
      showOvulation:
        raw.calendar?.showOvulation ?? defaults.calendar.showOvulation,
      showPredictedPeriod:
        raw.calendar?.showPredictedPeriod ??
        defaults.calendar.showPredictedPeriod,
      showIntimacyMarkers:
        raw.calendar?.showIntimacyMarkers ??
        defaults.calendar.showIntimacyMarkers,
      showMoodDots:
        raw.calendar?.showMoodDots ?? defaults.calendar.showMoodDots,
    },
    notifications,
    hideIntimateOnHome: raw.hideIntimateOnHome ?? defaults.hideIntimateOnHome,
    security: {
      pinEnabled: Boolean(raw.security?.pinEnabled),
      pinHash:
        typeof raw.security?.pinHash === 'string'
          ? raw.security.pinHash
          : undefined,
      pinSalt:
        typeof raw.security?.pinSalt === 'string'
          ? raw.security.pinSalt
          : undefined,
      biometricEnabled: Boolean(raw.security?.biometricEnabled),
      biometricCredentialId:
        typeof raw.security?.biometricCredentialId === 'string'
          ? raw.security.biometricCredentialId
          : undefined,
    },
  };
}

/** Приводит загруженное состояние к актуальной версии схемы без потери записей. */
export function migrateState(raw: unknown): LunaState {
  if (!raw || typeof raw !== 'object') {
    return createInitialState();
  }
  const source = raw as Partial<LunaState>;

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    cycles: Array.isArray(source.cycles) ? source.cycles : [],
    dailyLogs:
      source.dailyLogs && typeof source.dailyLogs === 'object'
        ? source.dailyLogs
        : {},
    customSymptoms: Array.isArray(source.customSymptoms)
      ? source.customSymptoms
      : [],
    settings: mergeSettings(source.settings),
    lastUpdatedAt:
      typeof source.lastUpdatedAt === 'string'
        ? source.lastUpdatedAt
        : new Date().toISOString(),
  };
}

export function loadLunaState(): { state: LunaState; recovered: boolean } {
  if (typeof window === 'undefined') {
    return { state: createInitialState(), recovered: false };
  }
  try {
    const raw = window.localStorage.getItem(LUNA_STORAGE_KEY);
    if (!raw) {
      return { state: createInitialState(), recovered: false };
    }
    const parsed = JSON.parse(raw);
    return { state: migrateState(parsed), recovered: false };
  } catch {
    return { state: createInitialState(), recovered: true };
  }
}

export function saveLunaState(state: LunaState): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const payload: LunaState = {
      ...state,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      lastUpdatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(LUNA_STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function clearLunaStateStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(LUNA_STORAGE_KEY);
  } catch {
    // Безопасно игнорируем ошибки доступа к storage в приватных режимах
  }
}
