import type {
  DateFormat,
  FirstDayOfWeek,
  ISODateString,
} from '@/src/types/luna';

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;

const MONTHS_GENITIVE = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
];

const MONTHS_NOMINATIVE = [
  'Январь',
  'Февраль',
  'Март',
  'Апрель',
  'Май',
  'Июнь',
  'Июль',
  'Август',
  'Сентябрь',
  'Октябрь',
  'Ноябрь',
  'Декабрь',
];

const MONTHS_SHORT = [
  'янв',
  'фев',
  'мар',
  'апр',
  'май',
  'июн',
  'июл',
  'авг',
  'сен',
  'окт',
  'ноя',
  'дек',
];

export const WEEKDAYS_MON = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
export const WEEKDAYS_SUN = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function toISODate(date: Date): ISODateString {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(
    date.getDate()
  )}`;
}

export function getTodayISO(): ISODateString {
  return toISODate(new Date());
}

export function isValidISODate(value: unknown): value is ISODateString {
  if (typeof value !== 'string') return false;
  const match = ISO_DATE_RE.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (year < 1950 || year > 2100) return false;
  if (month < 1 || month > 12) return false;
  if (day < 1 || day > 31) return false;

  const check = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  return (
    check.getUTCFullYear() === year &&
    check.getUTCMonth() === month - 1 &&
    check.getUTCDate() === day
  );
}

/** Преобразует YYYY-MM-DD в UTC-полдень для безопасной календарной арифметики без DST-ошибок. */
export function isoToUTCNoonMs(iso: ISODateString): number {
  const match = ISO_DATE_RE.exec(iso);
  if (!match) {
    throw new Error(`Некорректная дата: ${iso}`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return Date.UTC(year, month - 1, day, 12, 0, 0);
}

export function addDaysISO(iso: ISODateString, days: number): ISODateString {
  const ms = isoToUTCNoonMs(iso) + days * MS_PER_DAY;
  const date = new Date(ms);
  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(
    date.getUTCDate()
  )}`;
}

export function addMonthsISO(iso: ISODateString, months: number): ISODateString {
  const [y, m, d] = iso.split('-').map(Number);
  const targetMonthIndex = m - 1 + months;
  const targetYear = y + Math.floor(targetMonthIndex / 12);
  const normalizedMonth = ((targetMonthIndex % 12) + 12) % 12;
  const daysInTargetMonth = new Date(
    Date.UTC(targetYear, normalizedMonth + 1, 0, 12, 0, 0)
  ).getUTCDate();
  const clampedDay = Math.min(d, daysInTargetMonth);
  return `${targetYear}-${pad2(normalizedMonth + 1)}-${pad2(clampedDay)}`;
}

/** Возвращает целое число дней: later - earlier. */
export function diffDaysISO(later: ISODateString, earlier: ISODateString): number {
  return Math.round((isoToUTCNoonMs(later) - isoToUTCNoonMs(earlier)) / MS_PER_DAY);
}

export function compareISO(a: ISODateString, b: ISODateString): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

export function formatDateByPreference(
  iso: ISODateString,
  format: DateFormat
): string {
  if (!isValidISODate(iso)) return iso;
  const [year, month, day] = iso.split('-').map(Number);
  if (format === 'iso') return iso;
  if (format === 'dmy') return `${pad2(day)}.${pad2(month)}.${year}`;
  return `${day} ${MONTHS_GENITIVE[month - 1]} ${year}`;
}

export function formatDayMonth(iso: ISODateString): string {
  if (!isValidISODate(iso)) return iso;
  const [, month, day] = iso.split('-').map(Number);
  return `${day} ${MONTHS_GENITIVE[month - 1]}`;
}

export function formatShortDayMonth(iso: ISODateString): string {
  if (!isValidISODate(iso)) return iso;
  const [, month, day] = iso.split('-').map(Number);
  return `${day} ${MONTHS_SHORT[month - 1]}`;
}

export function formatMonthTitle(year: number, monthIndex: number): string {
  return `${MONTHS_NOMINATIVE[monthIndex]} ${year}`;
}

export function formatWeekdayLong(iso: ISODateString): string {
  const days = [
    'воскресенье',
    'понедельник',
    'вторник',
    'среда',
    'четверг',
    'пятница',
    'суббота',
  ];
  const date = new Date(isoToUTCNoonMs(iso));
  return days[date.getUTCDay()];
}

export function getWeekdayHeaders(firstDayOfWeek: FirstDayOfWeek): string[] {
  return firstDayOfWeek === 'mon' ? WEEKDAYS_MON : WEEKDAYS_SUN;
}

export interface CalendarCell {
  date: ISODateString;
  dayNumber: number;
  inCurrentMonth: boolean;
}

export function getMonthGridDates(
  year: number,
  monthIndex: number,
  firstDayOfWeek: FirstDayOfWeek
): CalendarCell[] {
  const firstOfMonth = `${year}-${pad2(monthIndex + 1)}-01`;
  const firstDayUTC = new Date(isoToUTCNoonMs(firstOfMonth)).getUTCDay(); // 0=Sun..6=Sat
  const offset =
    firstDayOfWeek === 'mon' ? (firstDayUTC + 6) % 7 : firstDayUTC;

  const daysInMonth = new Date(
    Date.UTC(year, monthIndex + 1, 0, 12, 0, 0)
  ).getUTCDate();

  const totalCells = Math.ceil((offset + daysInMonth) / 7) * 7;
  const gridStart = addDaysISO(firstOfMonth, -offset);

  const cells: CalendarCell[] = [];
  for (let i = 0; i < totalCells; i += 1) {
    const date = addDaysISO(gridStart, i);
    const [, m, d] = date.split('-').map(Number);
    cells.push({
      date,
      dayNumber: d,
      inCurrentMonth: m - 1 === monthIndex,
    });
  }
  return cells;
}

export function pluralizeRu(
  count: number,
  one: string,
  few: string,
  many: string
): string {
  const abs = Math.abs(Math.trunc(count));
  const mod100 = abs % 100;
  const mod10 = abs % 10;
  if (mod100 >= 11 && mod100 <= 14) return many;
  if (mod10 === 1) return one;
  if (mod10 >= 2 && mod10 <= 4) return few;
  return many;
}

export function formatDaysRu(count: number): string {
  return `${count} ${pluralizeRu(count, 'день', 'дня', 'дней')}`;
}

export function formatCyclesRu(count: number): string {
  return `${count} ${pluralizeRu(count, 'цикл', 'цикла', 'циклов')}`;
}
