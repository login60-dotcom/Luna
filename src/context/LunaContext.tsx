import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useState,
} from 'react';
import type {
  AppTab,
  CyclePrediction,
  CycleRecord,
  DailyLog,
  ISODateString,
  LunaState,
  ToastMessage,
  UserSettings,
  ValidationResult,
} from '@/src/types/luna';
import { applyThemeToDocument } from '@/src/data/themes';
import { calculateCyclePrediction } from '@/src/engine/cycleEngine';
import { getTodayISO } from '@/src/engine/dateUtils';
import {
  validateCustomSymptomLabel,
  validateCycleInput,
  validateCycleLengthSetting,
  validateLutealLengthSetting,
  validatePeriodLengthSetting,
} from '@/src/engine/validation';
import {
  clearLunaStateStorage,
  createId,
  createInitialState,
  loadLunaState,
  migrateState,
  saveLunaState,
} from '@/src/services/storage';

type LunaAction =
  | { type: 'SAVE_CYCLE'; payload: CycleRecord }
  | { type: 'DELETE_CYCLE'; payload: string }
  | { type: 'UPSERT_DAILY_LOG'; payload: DailyLog }
  | { type: 'DELETE_DAILY_LOG'; payload: ISODateString }
  | { type: 'ADD_CUSTOM_SYMPTOM'; payload: { id: string; label: string } }
  | { type: 'REMOVE_CUSTOM_SYMPTOM'; payload: string }
  | { type: 'UPDATE_SETTINGS'; payload: Partial<UserSettings> }
  | { type: 'REPLACE_STATE'; payload: LunaState }
  | { type: 'RESET_ALL' };

function lunaReducer(state: LunaState, action: LunaAction): LunaState {
  const now = new Date().toISOString();

  switch (action.type) {
    case 'SAVE_CYCLE': {
      const exists = state.cycles.some((c) => c.id === action.payload.id);
      const nextCycles = exists
        ? state.cycles.map((c) =>
            c.id === action.payload.id ? action.payload : c
          )
        : [...state.cycles, action.payload];

      nextCycles.sort((a, b) => a.startDate.localeCompare(b.startDate));
      return { ...state, cycles: nextCycles, lastUpdatedAt: now };
    }
    case 'DELETE_CYCLE': {
      return {
        ...state,
        cycles: state.cycles.filter((c) => c.id !== action.payload),
        lastUpdatedAt: now,
      };
    }
    case 'UPSERT_DAILY_LOG': {
      const log = action.payload;
      const isEmpty =
        !log.flow &&
        log.moods.length === 0 &&
        log.symptoms.length === 0 &&
        log.customSymptomIds.length === 0 &&
        Object.values(log.metrics).every((v) => v === undefined) &&
        (!log.intimacy ||
          (log.intimacy.events.length === 0 &&
            log.intimacy.note.trim() === '')) &&
        log.note.trim() === '';

      const nextLogs = { ...state.dailyLogs };
      if (isEmpty) {
        delete nextLogs[log.date];
      } else {
        nextLogs[log.date] = { ...log, updatedAt: now };
      }
      return { ...state, dailyLogs: nextLogs, lastUpdatedAt: now };
    }
    case 'DELETE_DAILY_LOG': {
      const nextLogs = { ...state.dailyLogs };
      delete nextLogs[action.payload];
      return { ...state, dailyLogs: nextLogs, lastUpdatedAt: now };
    }
    case 'ADD_CUSTOM_SYMPTOM': {
      return {
        ...state,
        customSymptoms: [
          ...state.customSymptoms,
          {
            id: action.payload.id,
            label: action.payload.label,
            createdAt: now,
          },
        ],
        lastUpdatedAt: now,
      };
    }
    case 'REMOVE_CUSTOM_SYMPTOM': {
      const targetId = action.payload;
      const nextLogs: Record<ISODateString, DailyLog> = {};
      for (const [date, log] of Object.entries(state.dailyLogs)) {
        if (log.customSymptomIds.includes(targetId)) {
          nextLogs[date] = {
            ...log,
            customSymptomIds: log.customSymptomIds.filter((id) => id !== targetId),
          };
        } else {
          nextLogs[date] = log;
        }
      }
      return {
        ...state,
        customSymptoms: state.customSymptoms.filter((s) => s.id !== targetId),
        dailyLogs: nextLogs,
        lastUpdatedAt: now,
      };
    }
    case 'UPDATE_SETTINGS': {
      const patch = action.payload;
      const nextSettings: UserSettings = {
        ...state.settings,
        ...patch,
        averageCycleLength:
          patch.averageCycleLength !== undefined
            ? validateCycleLengthSetting(patch.averageCycleLength)
            : state.settings.averageCycleLength,
        averagePeriodLength:
          patch.averagePeriodLength !== undefined
            ? validatePeriodLengthSetting(patch.averagePeriodLength)
            : state.settings.averagePeriodLength,
        lutealPhaseLength:
          patch.lutealPhaseLength !== undefined
            ? validateLutealLengthSetting(patch.lutealPhaseLength)
            : state.settings.lutealPhaseLength,
        calendar: patch.calendar
          ? { ...state.settings.calendar, ...patch.calendar }
          : state.settings.calendar,
        notifications: patch.notifications
          ? { ...state.settings.notifications, ...patch.notifications }
          : state.settings.notifications,
        security: patch.security
          ? { ...state.settings.security, ...patch.security }
          : state.settings.security,
      };
      return { ...state, settings: nextSettings, lastUpdatedAt: now };
    }
    case 'REPLACE_STATE': {
      return migrateState(action.payload);
    }
    case 'RESET_ALL': {
      return createInitialState();
    }
    default:
      return state;
  }
}

interface CycleSaveInput {
  id?: string;
  startDate: ISODateString;
  endDate?: ISODateString;
  note?: string;
}

interface LunaContextValue {
  state: LunaState;
  today: ISODateString;
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  prediction: CyclePrediction;
  isDark: boolean;
  toasts: ToastMessage[];
  pushToast: (text: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
  saveCycle: (input: CycleSaveInput) => ValidationResult;
  deleteCycle: (id: string) => void;
  getDailyLog: (date: ISODateString) => DailyLog;
  upsertDailyLog: (log: DailyLog) => void;
  deleteDailyLog: (date: ISODateString) => void;
  addCustomSymptom: (label: string) => ValidationResult;
  removeCustomSymptom: (id: string) => void;
  updateSettings: (patch: Partial<UserSettings>) => void;
  replaceState: (next: LunaState) => void;
  resetAllData: () => void;
}

const LunaContext = createContext<LunaContextValue | null>(null);

export function createEmptyDailyLog(date: ISODateString): DailyLog {
  return {
    date,
    moods: [],
    symptoms: [],
    customSymptomIds: [],
    metrics: {},
    note: '',
    updatedAt: new Date().toISOString(),
  };
}

export function LunaProvider({ children }: { children: React.ReactNode }) {
  const initialLoad = useMemo(() => loadLunaState(), []);
  const [state, dispatch] = useReducer(lunaReducer, initialLoad.state);
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [today, setToday] = useState<ISODateString>(() => getTodayISO());
  const [isDark, setIsDark] = useState<boolean>(() =>
    applyThemeToDocument(
      initialLoad.state.settings.themeMode,
      initialLoad.state.settings.palette
    )
  );

  // Обновляем текущую дату при возвращении на вкладку (например, после полуночи)
  useEffect(() => {
    const syncDate = () => {
      const current = getTodayISO();
      setToday((prev) => (prev === current ? prev : current));
    };
    window.addEventListener('focus', syncDate);
    document.addEventListener('visibilitychange', syncDate);
    return () => {
      window.removeEventListener('focus', syncDate);
      document.removeEventListener('visibilitychange', syncDate);
    };
  }, []);

  // Сохранение состояния в локальное хранилище
  useEffect(() => {
    saveLunaState(state);
  }, [state]);

  // Синхронизация светлой/тёмной темы и цветовой палитры
  useEffect(() => {
    const update = () => {
      setIsDark(
        applyThemeToDocument(state.settings.themeMode, state.settings.palette)
      );
    };
    update();

    if (state.settings.themeMode === 'system') {
      const media = window.matchMedia('(prefers-color-scheme: dark)');
      media.addEventListener('change', update);
      return () => media.removeEventListener('change', update);
    }
  }, [state.settings.themeMode, state.settings.palette]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    (text: string, tone: ToastMessage['tone'] = 'success') => {
      const id = createId('toast');
      setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 3200);
    },
    []
  );

  useEffect(() => {
    if (initialLoad.recovered) {
      pushToast(
        'Предыдущие локальные данные были повреждены — создана чистая база.',
        'error'
      );
    }
  }, [initialLoad.recovered, pushToast]);

  const prediction = useMemo(
    () =>
      calculateCyclePrediction(
        state.cycles,
        state.settings,
        today,
        state.dailyLogs
      ),
    [state.cycles, state.settings, today, state.dailyLogs]
  );

  const saveCycle = useCallback(
    (input: CycleSaveInput): ValidationResult => {
      const cleanedEnd = input.endDate?.trim() || undefined;
      const result = validateCycleInput(
        input.startDate,
        cleanedEnd,
        state.cycles,
        today,
        input.id
      );
      if (!result.valid) {
        return result;
      }

      const now = new Date().toISOString();
      const existing = input.id
        ? state.cycles.find((c) => c.id === input.id)
        : undefined;

      dispatch({
        type: 'SAVE_CYCLE',
        payload: {
          id: existing?.id ?? createId('cycle'),
          startDate: input.startDate,
          endDate: cleanedEnd,
          note: input.note?.trim() ?? existing?.note ?? '',
          createdAt: existing?.createdAt ?? now,
          updatedAt: now,
        },
      });
      pushToast(existing ? 'Запись о цикле обновлена' : 'Цикл сохранён');
      return { valid: true };
    },
    [state.cycles, today, pushToast]
  );

  const deleteCycle = useCallback(
    (id: string) => {
      dispatch({ type: 'DELETE_CYCLE', payload: id });
      pushToast('Запись о цикле удалена', 'info');
    },
    [pushToast]
  );

  const getDailyLog = useCallback(
    (date: ISODateString): DailyLog => {
      return state.dailyLogs[date] ?? createEmptyDailyLog(date);
    },
    [state.dailyLogs]
  );

  const upsertDailyLog = useCallback(
    (log: DailyLog) => {
      dispatch({ type: 'UPSERT_DAILY_LOG', payload: log });
    },
    []
  );

  const deleteDailyLog = useCallback(
    (date: ISODateString) => {
      dispatch({ type: 'DELETE_DAILY_LOG', payload: date });
      pushToast('Запись за день удалена', 'info');
    },
    [pushToast]
  );

  const addCustomSymptom = useCallback(
    (label: string): ValidationResult => {
      const check = validateCustomSymptomLabel(label, state.customSymptoms);
      if (!check.valid) return check;
      dispatch({
        type: 'ADD_CUSTOM_SYMPTOM',
        payload: { id: createId('sym'), label: label.trim() },
      });
      pushToast('Симптом добавлен');
      return { valid: true };
    },
    [state.customSymptoms, pushToast]
  );

  const removeCustomSymptom = useCallback(
    (id: string) => {
      dispatch({ type: 'REMOVE_CUSTOM_SYMPTOM', payload: id });
      pushToast('Симптом удалён', 'info');
    },
    [pushToast]
  );

  const updateSettings = useCallback((patch: Partial<UserSettings>) => {
    dispatch({ type: 'UPDATE_SETTINGS', payload: patch });
  }, []);

  const replaceState = useCallback(
    (next: LunaState) => {
      dispatch({ type: 'REPLACE_STATE', payload: next });
      pushToast('Резервная копия восстановлена');
    },
    [pushToast]
  );

  const resetAllData = useCallback(() => {
    clearLunaStateStorage();
    dispatch({ type: 'RESET_ALL' });
    pushToast('Все данные удалены', 'info');
  }, [pushToast]);

  const value = useMemo<LunaContextValue>(
    () => ({
      state,
      today,
      activeTab,
      setActiveTab,
      prediction,
      isDark,
      toasts,
      pushToast,
      dismissToast,
      saveCycle,
      deleteCycle,
      getDailyLog,
      upsertDailyLog,
      deleteDailyLog,
      addCustomSymptom,
      removeCustomSymptom,
      updateSettings,
      replaceState,
      resetAllData,
    }),
    [
      state,
      today,
      activeTab,
      prediction,
      isDark,
      toasts,
      pushToast,
      dismissToast,
      saveCycle,
      deleteCycle,
      getDailyLog,
      upsertDailyLog,
      deleteDailyLog,
      addCustomSymptom,
      removeCustomSymptom,
      updateSettings,
      replaceState,
      resetAllData,
    ]
  );

  return <LunaContext.Provider value={value}>{children}</LunaContext.Provider>;
}

export function useLuna(): LunaContextValue {
  const ctx = useContext(LunaContext);
  if (!ctx) {
    throw new Error('useLuna должен использоваться внутри LunaProvider');
  }
  return ctx;
}
