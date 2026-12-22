import type {
  ComputedCycle,
  CyclePhase,
  CyclePrediction,
  CycleRecord,
  DailyLog,
  DayCycleInfo,
  ISODateString,
  PredictionConfidence,
  UserSettings,
} from '@/src/types/luna';
import {
  addDaysISO,
  compareISO,
  diffDaysISO,
  getTodayISO,
} from '@/src/engine/dateUtils';
import {
  validateCycleLengthSetting,
  validateLutealLengthSetting,
  validatePeriodLengthSetting,
} from '@/src/engine/validation';

const OUTLIER_MIN_CYCLE = 18;
const OUTLIER_MAX_CYCLE = 60;
const RECENT_CYCLES_WINDOW = 6;
const IRREGULAR_STDDEV_THRESHOLD = 4.0;
const IRREGULAR_SPREAD_THRESHOLD = 7;

export function sortCyclesAsc(cycles: CycleRecord[]): CycleRecord[] {
  return [...cycles].sort((a, b) => compareISO(a.startDate, b.startDate));
}

function weightedAverage(values: number[]): number {
  if (values.length === 0) return 0;
  let weightedSum = 0;
  let weightTotal = 0;
  values.forEach((value, idx) => {
    const weight = idx + 1;
    weightedSum += value * weight;
    weightTotal += weight;
  });
  return weightedSum / weightTotal;
}

function calcStdDev(values: number[], mean: number): number {
  if (values.length < 2) return 0;
  const variance =
    values.reduce((acc, value) => acc + (value - mean) ** 2, 0) /
    values.length;
  return Math.sqrt(variance);
}

function resolveLutealLength(
  avgCycleLength: number,
  configuredLuteal: number
): number {
  const safeConfigured = validateLutealLengthSetting(configuredLuteal);
  const maxAllowed = Math.max(10, Math.floor(avgCycleLength * 0.55));
  return Math.min(safeConfigured, maxAllowed);
}

export function inferCyclePhase(
  cycleDay: number,
  cycleLength: number,
  periodLength: number,
  lutealLength: number
): CyclePhase {
  if (cycleDay <= periodLength) {
    return 'menstrual';
  }
  const ovulationDay = Math.max(periodLength + 2, cycleLength - lutealLength + 1);
  if (cycleDay >= ovulationDay - 1 && cycleDay <= ovulationDay + 1) {
    return 'ovulation';
  }
  if (cycleDay < ovulationDay - 1) {
    return 'follicular';
  }
  return 'luteal';
}

export function computeCyclesWithLengths(
  cycles: CycleRecord[]
): ComputedCycle[] {
  const sorted = sortCyclesAsc(cycles);
  return sorted.map((cycle, index) => {
    const next = sorted[index + 1];
    const cycleLength = next
      ? diffDaysISO(next.startDate, cycle.startDate)
      : undefined;
    const periodLength = cycle.endDate
      ? Math.max(1, diffDaysISO(cycle.endDate, cycle.startDate) + 1)
      : undefined;
    const isOutlier =
      cycleLength !== undefined &&
      (cycleLength < OUTLIER_MIN_CYCLE || cycleLength > OUTLIER_MAX_CYCLE);

    return {
      id: cycle.id,
      startDate: cycle.startDate,
      endDate: cycle.endDate,
      periodLength,
      cycleLength,
      isOutlier,
      isOngoing: index === sorted.length - 1,
      note: cycle.note,
    };
  });
}

export function calculateCyclePrediction(
  cycles: CycleRecord[],
  settings: UserSettings,
  referenceDate: ISODateString = getTodayISO(),
  dailyLogs: Record<ISODateString, DailyLog> = {}
): CyclePrediction {
  const baselineCycle = validateCycleLengthSetting(settings.averageCycleLength);
  const baselinePeriod = validatePeriodLengthSetting(settings.averagePeriodLength);

  const computedCycles = computeCyclesWithLengths(cycles);
  const completedWithLength = computedCycles.filter(
    (c): c is ComputedCycle & { cycleLength: number } =>
      c.cycleLength !== undefined
  );
  const validCompleted = completedWithLength.filter((c) => !c.isOutlier);
  const recentValid = validCompleted.slice(-RECENT_CYCLES_WINDOW);

  const allValidLengths = validCompleted.map((c) => c.cycleLength);
  const recentValidLengths = recentValid.map((c) => c.cycleLength);

  const averageCycleLength =
    recentValidLengths.length > 0
      ? Math.round(weightedAverage(recentValidLengths))
      : baselineCycle;

  const minCycleLength =
    allValidLengths.length > 0 ? Math.min(...allValidLengths) : null;
  const maxCycleLength =
    allValidLengths.length > 0 ? Math.max(...allValidLengths) : null;

  const meanForStd =
    allValidLengths.length > 0
      ? allValidLengths.reduce((acc, v) => acc + v, 0) / allValidLengths.length
      : averageCycleLength;

  const cycleStdDev =
    allValidLengths.length >= 2
      ? Number(calcStdDev(allValidLengths, meanForStd).toFixed(1))
      : null;

  const spread =
    minCycleLength !== null && maxCycleLength !== null
      ? maxCycleLength - minCycleLength
      : 0;

  const isIrregular =
    allValidLengths.length >= 2 &&
    ((cycleStdDev !== null && cycleStdDev > IRREGULAR_STDDEV_THRESHOLD) ||
      spread > IRREGULAR_SPREAD_THRESHOLD);

  const periodLengths = computedCycles
    .map((c) => c.periodLength)
    .filter((len): len is number => len !== undefined && len >= 1 && len <= 15)
    .slice(-RECENT_CYCLES_WINDOW);

  const averagePeriodLength =
    periodLengths.length > 0
      ? Math.round(weightedAverage(periodLengths))
      : baselinePeriod;

  const usedCyclesCount = recentValid.length;
  const isPreliminary = validCompleted.length < 2;

  let confidence: PredictionConfidence = 'low';
  if (validCompleted.length >= 4 && !isIrregular) {
    confidence = 'high';
  } else if (validCompleted.length >= 2) {
    confidence = 'medium';
  }

  let statusMessage: string;
  if (cycles.length === 0) {
    statusMessage =
      'Пока нет записей о месячных. Укажите дату начала, чтобы LUNA начала расчёт.';
  } else if (validCompleted.length === 0) {
    statusMessage =
      'Прогноз предварительный: он строится по вашей базовой длине цикла. Добавьте ещё минимум 2 цикла для персонального расчёта.';
  } else if (validCompleted.length === 1) {
    statusMessage =
      'Прогноз предварительный: учтён 1 завершённый цикл. Точность повысится по мере ведения истории.';
  } else if (isIrregular) {
    statusMessage =
      'Ваши циклы различаются по длине (заметный разброс). Прогноз учитывает среднее значение, но даты могут смещаться.';
  } else if (confidence === 'high') {
    statusMessage =
      'Расчёт основан на стабильной истории ваших циклов. Помните, что календарный прогноз остаётся ориентировочным.';
  } else {
    statusMessage =
      'Персональный прогноз сформирован по вашей истории и будет уточняться после каждого нового цикла.';
  }

  const latestCycle = computedCycles[computedCycles.length - 1];

  if (!latestCycle) {
    return {
      referenceDate,
      hasHistory: false,
      completedCyclesCount: 0,
      usedCyclesCount: 0,
      currentCycleStart: null,
      currentCycleDay: null,
      currentPhase: null,
      isOnPeriodNow: false,
      isLate: false,
      daysLate: 0,
      daysUntilNextPeriod: null,
      nextPeriodStart: null,
      nextPeriodEnd: null,
      ovulationDate: null,
      fertileWindowStart: null,
      fertileWindowEnd: null,
      averageCycleLength,
      minCycleLength,
      maxCycleLength,
      averagePeriodLength,
      cycleStdDev,
      isIrregular,
      confidence,
      isPreliminary: true,
      statusMessage,
      progressPercent: 0,
      computedCycles,
    };
  }

  const daysSinceStart = diffDaysISO(referenceDate, latestCycle.startDate);
  const currentCycleDay = daysSinceStart >= 0 ? daysSinceStart + 1 : 1;

  const hasFlowToday = Boolean(dailyLogs[referenceDate]?.flow);
  const isInsideRecordedEnd = latestCycle.endDate
    ? compareISO(referenceDate, latestCycle.startDate) >= 0 &&
      compareISO(referenceDate, latestCycle.endDate) <= 0
    : currentCycleDay >= 1 && currentCycleDay <= averagePeriodLength;

  const isOnPeriodNow =
    daysSinceStart >= 0 && (isInsideRecordedEnd || hasFlowToday);

  const nextPeriodStart = addDaysISO(latestCycle.startDate, averageCycleLength);
  const nextPeriodEnd = addDaysISO(nextPeriodStart, averagePeriodLength - 1);

  const rawDiffToNext = diffDaysISO(nextPeriodStart, referenceDate);
  const isLate = rawDiffToNext < 0;
  const daysLate = isLate ? Math.abs(rawDiffToNext) : 0;
  const daysUntilNextPeriod = isLate ? 0 : rawDiffToNext;

  const lutealLength = resolveLutealLength(
    averageCycleLength,
    settings.lutealPhaseLength
  );
  const ovulationDate = addDaysISO(nextPeriodStart, -lutealLength);
  const fertileWindowStart = addDaysISO(ovulationDate, -5);
  const fertileWindowEnd = addDaysISO(ovulationDate, 1);

  const currentPhase: CyclePhase = isOnPeriodNow
    ? 'menstrual'
    : inferCyclePhase(
        currentCycleDay,
        averageCycleLength,
        averagePeriodLength,
        lutealLength
      );

  const progressPercent = Math.max(
    4,
    Math.min(100, Math.round((currentCycleDay / averageCycleLength) * 100))
  );

  return {
    referenceDate,
    hasHistory: true,
    completedCyclesCount: completedWithLength.length,
    usedCyclesCount,
    currentCycleStart: latestCycle.startDate,
    currentCycleDay,
    currentPhase,
    isOnPeriodNow,
    isLate,
    daysLate,
    daysUntilNextPeriod,
    nextPeriodStart,
    nextPeriodEnd,
    ovulationDate,
    fertileWindowStart,
    fertileWindowEnd,
    averageCycleLength,
    minCycleLength,
    maxCycleLength,
    averagePeriodLength,
    cycleStdDev,
    isIrregular,
    confidence,
    isPreliminary,
    statusMessage,
    progressPercent,
    computedCycles,
  };
}

/** Определяет статус произвольной даты (прошлое, настоящее или будущее) для календаря и карточки дня. */
export function getDayCycleInfo(
  date: ISODateString,
  prediction: CyclePrediction,
  settings: UserSettings,
  dailyLogs: Record<ISODateString, DailyLog> = {},
  today: ISODateString = getTodayISO()
): DayCycleInfo {
  const isToday = date === today;
  const isFuture = compareISO(date, today) > 0;
  const log = dailyLogs[date];
  const avgCycle = prediction.averageCycleLength;
  const avgPeriod = prediction.averagePeriodLength;
  const luteal = resolveLutealLength(avgCycle, settings.lutealPhaseLength);

  // 1. Проверяем фактические месячные по циклам или прямой отметке выделений
  for (const cycle of prediction.computedCycles) {
    const assumedEnd = cycle.endDate ?? addDaysISO(cycle.startDate, avgPeriod - 1);
    if (
      compareISO(date, cycle.startDate) >= 0 &&
      compareISO(date, assumedEnd) <= 0
    ) {
      const cycleDay = diffDaysISO(date, cycle.startDate) + 1;
      return {
        date,
        cycleDay,
        phase: 'menstrual',
        status: 'actual_period',
        isToday,
        isFuture,
      };
    }
  }

  if (log?.flow) {
    const related = [...prediction.computedCycles]
      .reverse()
      .find((c) => compareISO(c.startDate, date) <= 0);
    const cycleDay = related ? diffDaysISO(date, related.startDate) + 1 : null;
    return {
      date,
      cycleDay,
      phase: 'menstrual',
      status: 'actual_period',
      isToday,
      isFuture,
    };
  }

  if (!prediction.hasHistory || !prediction.currentCycleStart) {
    return {
      date,
      cycleDay: null,
      phase: null,
      status: 'regular',
      isToday,
      isFuture,
    };
  }

  // 2. Ищем, попадает ли дата внутрь прошлого цикла
  const sorted = prediction.computedCycles;
  const latestCycle = sorted[sorted.length - 1];

  if (compareISO(date, latestCycle.startDate) < 0) {
    const owner = [...sorted]
      .reverse()
      .find((c) => compareISO(c.startDate, date) <= 0);
    if (!owner) {
      return {
        date,
        cycleDay: null,
        phase: null,
        status: 'regular',
        isToday,
        isFuture,
      };
    }
    const cycleDay = diffDaysISO(date, owner.startDate) + 1;
    const ownerLen = owner.cycleLength ?? avgCycle;
    const ownerPeriod = owner.periodLength ?? avgPeriod;
    const phase = inferCyclePhase(cycleDay, ownerLen, ownerPeriod, luteal);

    const nextStart = addDaysISO(owner.startDate, ownerLen);
    const ovDate = addDaysISO(nextStart, -luteal);
    const fertStart = addDaysISO(ovDate, -5);
    const fertEnd = addDaysISO(ovDate, 1);

    let status: DayCycleInfo['status'] = 'regular';
    if (date === ovDate) status = 'ovulation';
    else if (compareISO(date, fertStart) >= 0 && compareISO(date, fertEnd) <= 0) {
      status = 'fertile';
    }

    return { date, cycleDay, phase, status, isToday, isFuture };
  }

  // 3. Текущий и будущие прогнозируемые циклы
  const daysFromLatest = diffDaysISO(date, latestCycle.startDate);
  const cycleIndex = Math.floor(daysFromLatest / avgCycle);
  const dayInCycle = (daysFromLatest % avgCycle) + 1;

  const projectedStart = addDaysISO(latestCycle.startDate, cycleIndex * avgCycle);
  const projectedNextStart = addDaysISO(projectedStart, avgCycle);
  const projectedOv = addDaysISO(projectedNextStart, -luteal);
  const projectedFertStart = addDaysISO(projectedOv, -5);
  const projectedFertEnd = addDaysISO(projectedOv, 1);

  const phase = inferCyclePhase(dayInCycle, avgCycle, avgPeriod, luteal);

  let status: DayCycleInfo['status'] = 'regular';
  if (cycleIndex >= 1 && dayInCycle <= avgPeriod) {
    status = 'predicted_period';
  } else if (date === projectedOv) {
    status = 'ovulation';
  } else if (
    compareISO(date, projectedFertStart) >= 0 &&
    compareISO(date, projectedFertEnd) <= 0
  ) {
    status = 'fertile';
  }

  return {
    date,
    cycleDay: dayInCycle,
    phase,
    status,
    isToday,
    isFuture,
  };
}
