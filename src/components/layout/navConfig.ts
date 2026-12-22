import type { LucideIcon } from 'lucide-react';
import {
  BarChart3,
  BookOpen,
  Calendar,
  Heart,
  NotebookPen,
  Settings,
} from 'lucide-react';
import type { AppTab } from '@/src/types/luna';

export interface NavItemConfig {
  id: AppTab;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
  stageLabel: string;
}

export const NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'home',
    label: 'Сегодня',
    shortLabel: 'Сегодня',
    icon: Heart,
    stageLabel: 'Этап 2',
  },
  {
    id: 'calendar',
    label: 'Календарь',
    shortLabel: 'Календарь',
    icon: Calendar,
    stageLabel: 'Этап 3',
  },
  {
    id: 'stats',
    label: 'Статистика',
    shortLabel: 'Аналитика',
    icon: BarChart3,
    stageLabel: 'Этап 5',
  },
  {
    id: 'journal',
    label: 'Дневник',
    shortLabel: 'Дневник',
    icon: NotebookPen,
    stageLabel: 'Этап 5',
  },
  {
    id: 'learn',
    label: 'Полезное',
    shortLabel: 'Полезное',
    icon: BookOpen,
    stageLabel: 'Этап 6',
  },
  {
    id: 'settings',
    label: 'Настройки',
    shortLabel: 'Профиль',
    icon: Settings,
    stageLabel: 'Этап 6',
  },
];

export const MOBILE_NAV_ITEMS: NavItemConfig[] = [
  NAV_ITEMS[0],
  NAV_ITEMS[1],
  NAV_ITEMS[2],
  NAV_ITEMS[3],
  NAV_ITEMS[5],
];
