/** Локальная календарная дата в формате YYYY-MM-DD (без привязки к UTC/DST). */
export type ISODateString = string;

export type AppTab =
  | 'home'
  | 'calendar'
  | 'stats'
  | 'journal'
  | 'learn'
  | 'settings';

export type ThemeMode = 'light' | 'dark' | 'system';

export type PaletteId =
  | 'dusty-rose'
  | 'lavender-mist'
  | 'warm-peony'
  | 'nordic-sage';

export type DateFormat = 'dmy' | 'long' | 'iso';

export type FirstDayOfWeek = 'mon' | 'sun';

export type FlowIntensity = 'spotting' | 'light' | 'medium' | 'heavy';

export type CyclePhase = 'menstrual' | 'follicular' | 'ovulation' | 'luteal';

export type PredictionConfidence = 'low' | 'medium' | 'high';

export type MoodId =
  | 'happy'
  | 'great'
  | 'calm'
  | 'in_love'
  | 'neutral'
  | 'sad'
  | 'irritable'
  | 'anxious'
  | 'tired'
  | 'teary';

export type SymptomId =
  | 'abdominal_pain'
  | 'lower_back_pain'
  | 'headache'
  | 'breast_tenderness'
  | 'bloating'
  | 'acne'
  | 'nausea'
  | 'fatigue'
  | 'cramps'
  | 'appetite_change'
  | 'sleep_disturbance';

export type IntimacyType =
  | 'sex'
  | 'protected'
  | 'unprotected'
  | 'contraception';

export type ScaleLevel = 1 | 2 | 3 | 4 | 5;

export type NotificationKey =
  | 'periodSoon'
  | 'periodStart'
  | 'dailyJournal'
  | 'periodLogReminder'
  | 'ovulationEstimate';

export interface NotificationPreference {
  enabled: boolean;
  time: string; // HH:MM
}

export interface IntimacyLog {
  events: IntimacyType[];
  note: string;
}

export interface WellnessMetrics {
  energy?: ScaleLevel;
  sleepQuality?: ScaleLevel;
  libido?: ScaleLevel;
  appetite?: ScaleLevel;
  activity?: ScaleLevel;
}

export interface DailyLog {
  date: ISODateString;
  flow?: FlowIntensity;
  moods: MoodId[];
  symptoms: SymptomId[];
  customSymptomIds: string[];
  metrics: WellnessMetrics;
  intimacy?: IntimacyLog;
  note: string;
  updatedAt: string;
}

export interface CustomSymptom {
  id: string;
  label: string;
  createdAt: string;
}

export interface CycleRecord {
  id: string;
  startDate: ISODateString;
  endDate?: ISODateString;
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface SecuritySettings {
  pinEnabled: boolean;
  pinHash?: string;
  pinSalt?: string;
  biometricEnabled: boolean;
  biometricCredentialId?: string;
}

export interface CalendarDisplaySettings {
  showFertileWindow: boolean;
  showOvulation: boolean;
  showPredictedPeriod: boolean;
  showIntimacyMarkers: boolean;
  showMoodDots: boolean;
}

export interface UserSettings {
  userName: string;
  averageCycleLength: number; // 18..60
  averagePeriodLength: number; // 1..15
  lutealPhaseLength: number; // 10..17
  themeMode: ThemeMode;
  palette: PaletteId;
  dateFormat: DateFormat;
  firstDayOfWeek: FirstDayOfWeek;
  calendar: CalendarDisplaySettings;
  notifications: Record<NotificationKey, NotificationPreference>;
  hideIntimateOnHome: boolean;
  security: SecuritySettings;
}

export interface ComputedCycle {
  id: string;
  startDate: ISODateString;
  endDate?: ISODateString;
  periodLength?: number;
  cycleLength?: number;
  isOutlier: boolean;
  isOngoing: boolean;
  note: string;
}

export interface CyclePrediction {
  referenceDate: ISODateString;
  hasHistory: boolean;
  completedCyclesCount: number;
  usedCyclesCount: number;
  currentCycleStart: ISODateString | null;
  currentCycleDay: number | null;
  currentPhase: CyclePhase | null;
  isOnPeriodNow: boolean;
  isLate: boolean;
  daysLate: number;
  daysUntilNextPeriod: number | null;
  nextPeriodStart: ISODateString | null;
  nextPeriodEnd: ISODateString | null;
  ovulationDate: ISODateString | null;
  fertileWindowStart: ISODateString | null;
  fertileWindowEnd: ISODateString | null;
  averageCycleLength: number;
  minCycleLength: number | null;
  maxCycleLength: number | null;
  averagePeriodLength: number;
  cycleStdDev: number | null;
  isIrregular: boolean;
  confidence: PredictionConfidence;
  isPreliminary: boolean;
  statusMessage: string;
  progressPercent: number;
  computedCycles: ComputedCycle[];
}

export type DayCycleStatus =
  | 'actual_period'
  | 'predicted_period'
  | 'ovulation'
  | 'fertile'
  | 'regular';

export interface DayCycleInfo {
  date: ISODateString;
  cycleDay: number | null;
  phase: CyclePhase | null;
  status: DayCycleStatus;
  isToday: boolean;
  isFuture: boolean;
}

export interface CycleLengthPoint {
  cycleId: string;
  label: string;
  startDate: ISODateString;
  cycleLength: number;
  periodLength: number;
  isOutlier: boolean;
}

export interface SymptomFrequencyPoint {
  id: string;
  label: string;
  count: number;
  sharePercent: number;
  isCustom: boolean;
}

export interface MoodFrequencyPoint {
  id: MoodId;
  label: string;
  emoji: string;
  count: number;
  sharePercent: number;
}

export interface StatsReport {
  rangeMonths: 3 | 6 | 12;
  totalLoggedCycles: number;
  averageCycleLength: number | null;
  minCycleLength: number | null;
  maxCycleLength: number | null;
  averagePeriodLength: number | null;
  cycleLengthSeries: CycleLengthPoint[];
  symptomFrequency: SymptomFrequencyPoint[];
  moodFrequency: MoodFrequencyPoint[];
  loggedDaysCount: number;
}

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'info' | 'error';
}

export interface LunaState {
  schemaVersion: number;
  cycles: CycleRecord[];
  dailyLogs: Record<ISODateString, DailyLog>;
  customSymptoms: CustomSymptom[];
  settings: UserSettings;
  lastUpdatedAt: string;
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
}
