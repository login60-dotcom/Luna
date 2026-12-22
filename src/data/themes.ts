import type { PaletteId } from '@/src/types/luna';

export interface PaletteOption {
  id: PaletteId;
  name: string;
  description: string;
  lightSwatch: [string, string, string];
  darkSwatch: [string, string, string];
  themeColorLight: string;
  themeColorDark: string;
}

export const PALETTE_OPTIONS: PaletteOption[] = [
  {
    id: 'dusty-rose',
    name: 'Пудровая роза',
    description: 'Нежно-розовый и приглушённый лавандовый',
    lightSwatch: ['#FAF6F6', '#C0647D', '#826BA8'],
    darkSwatch: ['#171216', '#D98199', '#A995CE'],
    themeColorLight: '#FAF6F6',
    themeColorDark: '#171216',
  },
  {
    id: 'lavender-mist',
    name: 'Лавандовый туман',
    description: 'Светло-лиловый и дымчато-розовый',
    lightSwatch: ['#F7F5FA', '#7D62A6', '#BC7B95'],
    darkSwatch: ['#14111B', '#A990D2', '#D497AE'],
    themeColorLight: '#F7F5FA',
    themeColorDark: '#14111B',
  },
  {
    id: 'warm-peony',
    name: 'Тёплый пион',
    description: 'Мягкий пионовый и спокойный шалфей',
    lightSwatch: ['#FBF7F5', '#BC6B65', '#758E85'],
    darkSwatch: ['#181312', '#D98A84', '#98B2A9'],
    themeColorLight: '#FBF7F5',
    themeColorDark: '#181312',
  },
  {
    id: 'nordic-sage',
    name: 'Северный шалфей',
    description: 'Мягкий эвкалипт и пыльная роза',
    lightSwatch: ['#F5F8F7', '#548379', '#B9778A'],
    darkSwatch: ['#111615', '#7EB3A8', '#D493A5'],
    themeColorLight: '#F5F8F7',
    themeColorDark: '#111615',
  },
];

export function resolveIsDark(mode: 'light' | 'dark' | 'system'): boolean {
  if (mode === 'dark') return true;
  if (mode === 'light') return false;
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function applyThemeToDocument(
  mode: 'light' | 'dark' | 'system',
  palette: PaletteId
): boolean {
  const isDark = resolveIsDark(mode);
  const root = document.documentElement;
  root.classList.toggle('dark', isDark);
  root.setAttribute('data-palette', palette);

  const selected = PALETTE_OPTIONS.find((item) => item.id === palette);
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme && selected) {
    metaTheme.setAttribute(
      'content',
      isDark ? selected.themeColorDark : selected.themeColorLight
    );
  }
  return isDark;
}
