import type {
  CyclePhase,
  FlowIntensity,
  IntimacyType,
  MoodId,
  NotificationKey,
  ScaleLevel,
  SymptomId,
} from '@/src/types/luna';

export interface MoodOption {
  id: MoodId;
  label: string;
  emoji: string;
  valence: 'positive' | 'neutral' | 'challenging';
}

export interface SymptomOption {
  id: SymptomId;
  label: string;
  category: 'pain' | 'body' | 'mood_sleep';
}

export interface FlowOption {
  id: FlowIntensity;
  label: string;
  shortLabel: string;
  level: 1 | 2 | 3 | 4;
}

export interface IntimacyOption {
  id: IntimacyType;
  label: string;
  description: string;
}

export interface PhaseMeta {
  id: CyclePhase;
  label: string;
  shortLabel: string;
  summary: string;
}

export interface NotificationCatalogItem {
  key: NotificationKey;
  title: string;
  description: string;
  defaultTime: string;
}

export const MOOD_OPTIONS: MoodOption[] = [
  { id: 'happy', label: 'Счастливая', emoji: '😊', valence: 'positive' },
  { id: 'great', label: 'Отличное', emoji: '🥰', valence: 'positive' },
  { id: 'calm', label: 'Спокойная', emoji: '😌', valence: 'positive' },
  { id: 'in_love', label: 'Влюблённая', emoji: '😍', valence: 'positive' },
  { id: 'neutral', label: 'Нейтральная', emoji: '😐', valence: 'neutral' },
  { id: 'sad', label: 'Грустная', emoji: '😔', valence: 'challenging' },
  { id: 'irritable', label: 'Раздражённая', emoji: '😤', valence: 'challenging' },
  { id: 'anxious', label: 'Тревожная', emoji: '😟', valence: 'challenging' },
  { id: 'tired', label: 'Уставшая', emoji: '😴', valence: 'challenging' },
  { id: 'teary', label: 'Плаксивое настроение', emoji: '🥺', valence: 'challenging' },
];

export const SYMPTOM_OPTIONS: SymptomOption[] = [
  { id: 'abdominal_pain', label: 'Боль в животе', category: 'pain' },
  { id: 'lower_back_pain', label: 'Боль в пояснице', category: 'pain' },
  { id: 'headache', label: 'Головная боль', category: 'pain' },
  { id: 'breast_tenderness', label: 'Болезненность груди', category: 'body' },
  { id: 'bloating', label: 'Вздутие', category: 'body' },
  { id: 'acne', label: 'Прыщи', category: 'body' },
  { id: 'nausea', label: 'Тошнота', category: 'body' },
  { id: 'fatigue', label: 'Усталость', category: 'mood_sleep' },
  { id: 'cramps', label: 'Судороги', category: 'pain' },
  { id: 'appetite_change', label: 'Изменение аппетита', category: 'body' },
  { id: 'sleep_disturbance', label: 'Нарушение сна', category: 'mood_sleep' },
];

export const FLOW_OPTIONS: FlowOption[] = [
  { id: 'spotting', label: 'Мажущие выделения', shortLabel: 'Мажущие', level: 1 },
  { id: 'light', label: 'Слабые', shortLabel: 'Слабые', level: 2 },
  { id: 'medium', label: 'Средние', shortLabel: 'Средние', level: 3 },
  { id: 'heavy', label: 'Сильные', shortLabel: 'Сильные', level: 4 },
];

export const INTIMACY_OPTIONS: IntimacyOption[] = [
  {
    id: 'sex',
    label: 'Половой акт',
    description: 'Общая отметка без уточнения защиты',
  },
  {
    id: 'protected',
    label: 'Защищённый секс',
    description: 'Использованы барьерные или другие средства защиты',
  },
  {
    id: 'unprotected',
    label: 'Непредохранённый секс',
    description: 'Без использования контрацепции',
  },
  {
    id: 'contraception',
    label: 'Использование контрацепции',
    description: 'Приём препарата или контроль средства',
  },
];

export const PHASE_META: Record<CyclePhase, PhaseMeta> = {
  menstrual: {
    id: 'menstrual',
    label: 'Менструация',
    shortLabel: 'Менструация',
    summary:
      'Время бережного восстановления, отдыха и мягкой заботы о себе.',
  },
  follicular: {
    id: 'follicular',
    label: 'Фолликулярная фаза',
    shortLabel: 'Фолликулярная',
    summary:
      'Уровень энергии постепенно растёт — период хорошо подходит для планов и активности.',
  },
  ovulation: {
    id: 'ovulation',
    label: 'Предполагаемая овуляция',
    shortLabel: 'Овуляция',
    summary:
      'Приблизительное окно повышенной фертильности. Календарный расчёт не подтверждает овуляцию.',
  },
  luteal: {
    id: 'luteal',
    label: 'Лютеиновая фаза',
    shortLabel: 'Лютеиновая',
    summary:
      'Темп естественно замедляется; важны полноценный сон, тепло и умеренная нагрузка.',
  },
};

export const SCALE_LABELS: Record<
  'energy' | 'sleepQuality' | 'libido' | 'appetite' | 'activity',
  { title: string; levels: Record<ScaleLevel, string> }
> = {
  energy: {
    title: 'Уровень энергии',
    levels: {
      1: 'Очень низкая',
      2: 'Низкая',
      3: 'Умеренная',
      4: 'Хорошая',
      5: 'Высокая',
    },
  },
  sleepQuality: {
    title: 'Качество сна',
    levels: {
      1: 'Очень плохой',
      2: 'Беспокойный',
      3: 'Обычный',
      4: 'Хороший',
      5: 'Глубокий',
    },
  },
  libido: {
    title: 'Либидо',
    levels: {
      1: 'Отсутствует',
      2: 'Низкое',
      3: 'Среднее',
      4: 'Повышенное',
      5: 'Высокое',
    },
  },
  appetite: {
    title: 'Аппетит',
    levels: {
      1: 'Снижен',
      2: 'Ниже обычного',
      3: 'Обычный',
      4: 'Повышен',
      5: 'Очень сильный',
    },
  },
  activity: {
    title: 'Физическая активность',
    levels: {
      1: 'Отдых',
      2: 'Лёгкая прогулка',
      3: 'Умеренная',
      4: 'Тренировка',
      5: 'Интенсивная',
    },
  },
};

export const NOTIFICATION_CATALOG: NotificationCatalogItem[] = [
  {
    key: 'periodSoon',
    title: 'Скоро ожидаются месячные',
    description: 'Напоминание за 2 дня до предполагаемого начала цикла',
    defaultTime: '09:30',
  },
  {
    key: 'periodStart',
    title: 'Предполагаемое начало месячных',
    description: 'Деликатное уведомление в расчётный день начала',
    defaultTime: '09:00',
  },
  {
    key: 'dailyJournal',
    title: 'Напоминание заполнить дневник',
    description: 'Короткое вечернее напоминание о настроении и самочувствии',
    defaultTime: '20:30',
  },
  {
    key: 'periodLogReminder',
    title: 'Напоминание отметить месячные',
    description: 'Если расчётная дата прошла, а отметка ещё не внесена',
    defaultTime: '19:00',
  },
  {
    key: 'ovulationEstimate',
    title: 'Напоминание о предполагаемой овуляции',
    description: 'Приблизительная дата середины цикла по календарному расчёту',
    defaultTime: '10:00',
  },
];

export const MEDICAL_DISCLAIMER =
  'Расчёты овуляции, фертильного окна и будущих месячных являются приблизительными. Календарный метод не является надёжным способом контрацепции и не заменяет консультацию врача.';
