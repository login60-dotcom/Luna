import type {
  CustomSymptom,
  CycleLengthPoint,
  CyclePrediction,
  DailyLog,
  ISODateString,
  MoodFrequencyPoint,
  MoodId,
  StatsReport,
  SymptomFrequencyPoint,
} from '@/src/types/luna';
import { MOOD_OPTIONS, SYMPTOM_OPTIONS } from '@/src/data/catalog';
import {
  addMonthsISO,
  compareISO,
  formatShortDayMonth,
  getTodayISO,
} from '@/src/engine/dateUtils';

export function buildStatsReport(
  prediction: CyclePrediction,
  dailyLogs: Record<ISODateString, DailyLog>,
  customSymptoms: CustomSymptom[],
  rangeMonths: 3 | 6 | 12,
  referenceDate: ISODateString = getTodayISO()
): StatsReport {
  const cutoffDate = addMonthsISO(referenceDate, -rangeMonths);

  const cyclesInRange = prediction.computedCycles.filter(
    (c) => compareISO(c.startDate, cutoffDate) >= 0
  );

  const completedInRange = cyclesInRange.filter(
    (c): c is typeof c & { cycleLength: number } => c.cycleLength !== undefined
  );
  const validLengths = completedInRange
    .filter((c) => !c.isOutlier)
    .map((c) => c.cycleLength);

  const periodLengths = cyclesInRange
    .map((c) => c.periodLength)
    .filter((len): len is number => len !== undefined && len >= 1 && len <= 15);

  const averageCycleLength =
    validLengths.length > 0
      ? Math.round(
          validLengths.reduce((acc, v) => acc + v, 0) / validLengths.length
        )
      : null;

  const minCycleLength =
    validLengths.length > 0 ? Math.min(...validLengths) : null;
  const maxCycleLength =
    validLengths.length > 0 ? Math.max(...validLengths) : null;

  const averagePeriodLength =
    periodLengths.length > 0
      ? Number(
          (
            periodLengths.reduce((acc, v) => acc + v, 0) / periodLengths.length
          ).toFixed(1)
        )
      : null;

  const cycleLengthSeries: CycleLengthPoint[] = completedInRange.map((cycle) => ({
    cycleId: cycle.id,
    label: formatShortDayMonth(cycle.startDate),
    startDate: cycle.startDate,
    cycleLength: cycle.cycleLength,
    periodLength: cycle.periodLength ?? prediction.averagePeriodLength,
    isOutlier: cycle.isOutlier,
  }));

  const logsInRange = Object.values(dailyLogs).filter(
    (log) =>
      compareISO(log.date, cutoffDate) >= 0 &&
      compareISO(log.date, referenceDate) <= 0
  );

  const symptomCounts = new Map<string, number>();
  const moodCounts = new Map<MoodId, number>();

  for (const log of logsInRange) {
    for (const s of log.symptoms) {
      symptomCounts.set(s, (symptomCounts.get(s) ?? 0) + 1);
    }
    for (const cs of log.customSymptomIds) {
      const key = `custom:${cs}`;
      symptomCounts.set(key, (symptomCounts.get(key) ?? 0) + 1);
    }
    for (const m of log.moods) {
      moodCounts.set(m, (moodCounts.get(m) ?? 0) + 1);
    }
  }

  const totalDaysForShare = Math.max(1, logsInRange.length);

  const symptomFrequency: SymptomFrequencyPoint[] = [];
  symptomCounts.forEach((count, key) => {
    if (key.startsWith('custom:')) {
      const customId = key.replace('custom:', '');
      const custom = customSymptoms.find((item) => item.id === customId);
      if (custom) {
        symptomFrequency.push({
          id: custom.id,
          label: custom.label,
          count,
          sharePercent: Math.round((count / totalDaysForShare) * 100),
          isCustom: true,
        });
      }
    } else {
      const option = SYMPTOM_OPTIONS.find((item) => item.id === key);
      if (option) {
        symptomFrequency.push({
          id: option.id,
          label: option.label,
          count,
          sharePercent: Math.round((count / totalDaysForShare) * 100),
          isCustom: false,
        });
      }
    }
  });
  symptomFrequency.sort((a, b) => b.count - a.count);

  const moodFrequency: MoodFrequencyPoint[] = [];
  moodCounts.forEach((count, moodId) => {
    const option = MOOD_OPTIONS.find((item) => item.id === moodId);
    if (option) {
      moodFrequency.push({
        id: moodId,
        label: option.label,
        emoji: option.emoji,
        count,
        sharePercent: Math.round((count / totalDaysForShare) * 100),
      });
    }
  });
  moodFrequency.sort((a, b) => b.count - a.count);

  return {
    rangeMonths,
    totalLoggedCycles: cyclesInRange.length,
    averageCycleLength,
    minCycleLength,
    maxCycleLength,
    averagePeriodLength,
    cycleLengthSeries,
    symptomFrequency,
    moodFrequency,
    loggedDaysCount: logsInRange.length,
  };
}
