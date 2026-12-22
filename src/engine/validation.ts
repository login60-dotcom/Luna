import type {
  CustomSymptom,
  CycleRecord,
  ISODateString,
  LunaState,
  ValidationResult,
} from '@/src/types/luna';
import {
  addDaysISO,
  compareISO,
  diffDaysISO,
  getTodayISO,
  isValidISODate,
} from '@/src/engine/dateUtils';

export const MIN_PERIOD_DAYS = 1;
export const MAX_PERIOD_DAYS = 21;
export const MIN_CYCLE_GAP_DAYS = 7;
export const MIN_CYCLE_SETTING = 18;
export const MAX_CYCLE_SETTING = 60;
export const MIN_PERIOD_SETTING = 1;
export const MAX_PERIOD_SETTING = 15;

export function validateCycleInput(
  startDate: ISODateString,
  endDate: ISODateString | undefined,
  existingCycles: CycleRecord[],
  today: ISODateString = getTodayISO(),
  editingId?: string
): ValidationResult {
  if (!isValidISODate(startDate)) {
    return { valid: false, error: 'Укажите корректную дату начала месячных.' };
  }

  if (compareISO(startDate, today) > 0) {
    return {
      valid: false,
      error: 'Дата фактического начала месячных не может быть в будущем.',
    };
  }

  if (endDate !== undefined && endDate !== '') {
    if (!isValidISODate(endDate)) {
      return {
        valid: false,
        error: 'Укажите корректную дату окончания месячных.',
      };
    }

    if (compareISO(endDate, startDate) < 0) {
      return {
        valid: false,
        error: 'Дата окончания не может быть раньше даты начала.',
      };
    }

    if (compareISO(endDate, today) > 0) {
      return {
        valid: false,
        error: 'Дата окончания не может быть в будущем.',
      };
    }

    const duration = diffDaysISO(endDate, startDate) + 1;
    if (duration < MIN_PERIOD_DAYS || duration > MAX_PERIOD_DAYS) {
      return {
        valid: false,
        error: `Продолжительность одной записи должна быть от ${MIN_PERIOD_DAYS} до ${MAX_PERIOD_DAYS} дней.`,
      };
    }
  }

  const others = existingCycles.filter((c) => c.id !== editingId);
  const candidateEnd = endDate && endDate !== '' ? endDate : startDate;

  for (const existing of others) {
    if (existing.startDate === startDate) {
      return {
        valid: false,
        error:
          'Цикл с такой датой начала уже существует. Отредактируйте существующую запись.',
      };
    }

    const existingEnd = existing.endDate ?? addDaysISO(existing.startDate, 4);
    const overlaps =
      compareISO(startDate, existingEnd) <= 0 &&
      compareISO(candidateEnd, existing.startDate) >= 0;

    if (overlaps) {
      return {
        valid: false,
        error:
          'Выбранные даты пересекаются с уже сохранённой записью о месячных.',
      };
    }

    const startGap = Math.abs(diffDaysISO(startDate, existing.startDate));
    if (startGap < MIN_CYCLE_GAP_DAYS) {
      return {
        valid: false,
        error: `Между началом двух разных циклов должно быть не менее ${MIN_CYCLE_GAP_DAYS} дней. Если это продолжение тех же месячных, обновите дату окончания.`,
      };
    }
  }

  return { valid: true };
}

export function validateCustomSymptomLabel(
  rawLabel: string,
  existing: CustomSymptom[]
): ValidationResult {
  const trimmed = rawLabel.trim();
  if (trimmed.length < 2) {
    return {
      valid: false,
      error: 'Название симптома должно содержать минимум 2 символа.',
    };
  }
  if (trimmed.length > 40) {
    return {
      valid: false,
      error: 'Название симптома не должно превышать 40 символов.',
    };
  }
  const normalized = trimmed.toLowerCase();
  if (existing.some((item) => item.label.trim().toLowerCase() === normalized)) {
    return { valid: false, error: 'Такой симптом уже добавлен.' };
  }
  return { valid: true };
}

export function validateCycleLengthSetting(value: number): number {
  if (!Number.isFinite(value)) return 28;
  return Math.max(MIN_CYCLE_SETTING, Math.min(MAX_CYCLE_SETTING, Math.round(value)));
}

export function validatePeriodLengthSetting(value: number): number {
  if (!Number.isFinite(value)) return 5;
  return Math.max(
    MIN_PERIOD_SETTING,
    Math.min(MAX_PERIOD_SETTING, Math.round(value))
  );
}

export function validateLutealLengthSetting(value: number): number {
  if (!Number.isFinite(value)) return 14;
  return Math.max(10, Math.min(17, Math.round(value)));
}

export function validateBackupObject(data: unknown): ValidationResult {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { valid: false, error: 'Файл не похож на резервную копию LUNA.' };
  }

  const candidate = data as Partial<LunaState>;

  if (typeof candidate.schemaVersion !== 'number') {
    return {
      valid: false,
      error: 'В файле отсутствует версия схемы данных LUNA.',
    };
  }

  if (!Array.isArray(candidate.cycles)) {
    return { valid: false, error: 'Некорректный список циклов в файле.' };
  }

  for (const cycle of candidate.cycles) {
    if (
      !cycle ||
      typeof cycle !== 'object' ||
      typeof cycle.id !== 'string' ||
      !isValidISODate(cycle.startDate) ||
      (cycle.endDate !== undefined && !isValidISODate(cycle.endDate))
    ) {
      return {
        valid: false,
        error: 'Обнаружена повреждённая запись о цикле в резервной копии.',
      };
    }
  }

  if (!candidate.dailyLogs || typeof candidate.dailyLogs !== 'object') {
    return { valid: false, error: 'Некорректный раздел ежедневных записей.' };
  }

  for (const dateKey of Object.keys(candidate.dailyLogs)) {
    if (!isValidISODate(dateKey)) {
      return {
        valid: false,
        error: `Некорректная дата в записях: ${dateKey}.`,
      };
    }
  }

  if (!candidate.settings || typeof candidate.settings !== 'object') {
    return { valid: false, error: 'Отсутствует блок настроек в резервной копии.' };
  }

  return { valid: true };
}
