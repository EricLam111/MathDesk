import type { DailyQuestProgress, DailyQuestSettings, DesktopStoreSnapshot, NotebookEntry, QuestionEntry } from '../types';
import { chapters } from '../data/chapters';

const SETTINGS_KEY = 'mathdesk.quest.settings.v1';
const PROGRESS_KEY = 'mathdesk.quest.progress.v1';

export function getTodayKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function defaultTargetDate(now = new Date()): string {
  const next = new Date(now.getTime() + 30 * 86400000);
  return getTodayKey(next);
}

export function defaultQuestSettings(): DailyQuestSettings {
  return {
    selectedChapterIds: chapters.map((c) => c.id),
    quotaMode: 'manual',
    manualMathQuota: 5,
    targetDate: defaultTargetDate(),
  };
}

export function normalizeQuestSettings(raw?: Partial<DailyQuestSettings> | null): DailyQuestSettings {
  const base = defaultQuestSettings();
  if (!raw || typeof raw !== 'object') return base;
  const validMathIds = new Set(chapters.map((c) => c.id));
  const selectedChapterIds = Array.isArray(raw.selectedChapterIds)
    ? raw.selectedChapterIds.filter((id): id is string => typeof id === 'string' && validMathIds.has(id))
    : base.selectedChapterIds;

  return {
    selectedChapterIds: selectedChapterIds.length > 0 ? selectedChapterIds : base.selectedChapterIds,
    quotaMode: raw.quotaMode === 'deadline' ? 'deadline' : 'manual',
    manualMathQuota: typeof raw.manualMathQuota === 'number' && raw.manualMathQuota >= 1 ? Math.round(raw.manualMathQuota) : base.manualMathQuota,
    targetDate: typeof raw.targetDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.targetDate) ? raw.targetDate : base.targetDate,
  };
}

export function emptyProgressForToday(): DailyQuestProgress {
  return {
    date: getTodayKey(),
    mathCompletedIds: [],
    mathFailedIds: [],
  };
}

export function normalizeProgress(raw?: DailyQuestProgress | null): DailyQuestProgress {
  const today = getTodayKey();
  if (!raw || typeof raw !== 'object' || raw.date !== today) {
    return emptyProgressForToday();
  }
  return {
    date: today,
    mathCompletedIds: Array.isArray(raw.mathCompletedIds) ? raw.mathCompletedIds : [],
    mathFailedIds: Array.isArray(raw.mathFailedIds) ? raw.mathFailedIds : [],
  };
}

export function loadLocalQuestSettings(): DailyQuestSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return defaultQuestSettings();
    return normalizeQuestSettings(JSON.parse(raw) as Partial<DailyQuestSettings>);
  } catch {
    return defaultQuestSettings();
  }
}

export function saveLocalQuestSettings(settings: DailyQuestSettings, skipDesktopMirror = false): void {
  const normalized = normalizeQuestSettings(settings);
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(normalized));
  } catch {
    // Ignore storage errors.
  }
  if (!skipDesktopMirror && window.mathDeskDesktop?.isDesktop) {
    void window.mathDeskDesktop.saveStorePatch({ questSettings: normalized });
  }
}

export function loadLocalQuestProgress(): DailyQuestProgress {
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY);
    if (!raw) return emptyProgressForToday();
    return normalizeProgress(JSON.parse(raw) as DailyQuestProgress);
  } catch {
    return emptyProgressForToday();
  }
}

export function saveLocalQuestProgress(progress: DailyQuestProgress, skipDesktopMirror = false): void {
  const normalized = normalizeProgress(progress);
  try {
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(normalized));
  } catch {
    // Ignore storage errors.
  }
  if (!skipDesktopMirror && window.mathDeskDesktop?.isDesktop) {
    void window.mathDeskDesktop.saveStorePatch({ questProgress: normalized });
  }
}

export function mirrorQuestionsToDesktop(questions: QuestionEntry[]): void {
  if (window.mathDeskDesktop?.isDesktop) {
    void window.mathDeskDesktop.saveStorePatch({ questions });
  }
}

export function mirrorNotebookToDesktop(notebook: NotebookEntry[]): void {
  if (window.mathDeskDesktop?.isDesktop) {
    void window.mathDeskDesktop.saveStorePatch({ notebook });
  }
}

export function mirrorThemeToDesktop(theme: 'light' | 'dark'): void {
  if (window.mathDeskDesktop?.isDesktop) {
    void window.mathDeskDesktop.saveStorePatch({ theme });
  }
}

export async function loadDesktopSnapshot(): Promise<DesktopStoreSnapshot | null> {
  if (!window.mathDeskDesktop?.isDesktop) return null;
  try {
    return await window.mathDeskDesktop.loadStore();
  } catch {
    return null;
  }
}
