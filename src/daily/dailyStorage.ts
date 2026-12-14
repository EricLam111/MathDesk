import type { QuestionEntry } from '../types';
import { createBuiltinQuestions } from '../data/questions.ts';
import { loadLocalQuestProgress, loadLocalQuestSettings } from '../lib/persistence';
import { computeMathDailyQuota } from './questEngine';
import { loadQuestions } from '../lib/questionStorage';

export interface DailyQuestionItem {
  id: string;
  question: QuestionEntry;
}

export interface DailyAnswerRecord {
  submitted: boolean;
  userAnswer: string;
  correct: boolean | null;
}

export interface DailyDayState {
  date: string;
  answers: Record<string, DailyAnswerRecord>;
  completed: boolean;
}

export interface DailyStorageState {
  streak: number;
  lastCompletedDate: string | null;
  days: Record<string, DailyDayState>;
}

const DAILY_STORAGE_KEY = 'mathdesk.daily.v1';

export function getTodayKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getYesterdayKey(todayKey: string): string {
  const [y, m, d] = todayKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - 1);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

function hashSeed(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickDeterministic<T>(items: T[], count: number, rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, Math.min(count, copy.length));
}

export function getDailyQuestions(dateKey: string): DailyQuestionItem[] {
  const settings = loadLocalQuestSettings();
  const mathChapters = new Set(settings.selectedChapterIds);
  const mathAll = createBuiltinQuestions();
  const filtered = mathChapters.size > 0 ? mathAll.filter((q) => mathChapters.has(q.chapterId)) : mathAll;
  const pool = (filtered.length > 0 ? filtered : mathAll).map((q) => ({ id: q.id, question: q }));
  const quota = computeMathDailyQuota(settings, loadQuestions()).quota || settings.manualMathQuota;
  const rng = mulberry32(hashSeed(`mathdesk-daily-${dateKey}-${quota}-${settings.selectedChapterIds.join(',')}`));
  return pickDeterministic(pool, quota, rng);
}

export function loadDailyState(): DailyStorageState {
  try {
    const raw = window.localStorage.getItem(DAILY_STORAGE_KEY);
    if (!raw) return { streak: 0, lastCompletedDate: null, days: {} };
    const parsed = JSON.parse(raw) as Partial<DailyStorageState>;
    return {
      streak: typeof parsed.streak === 'number' ? parsed.streak : 0,
      lastCompletedDate: typeof parsed.lastCompletedDate === 'string' ? parsed.lastCompletedDate : null,
      days: parsed.days && typeof parsed.days === 'object' ? parsed.days : {},
    };
  } catch {
    return { streak: 0, lastCompletedDate: null, days: {} };
  }
}

export function saveDailyState(state: DailyStorageState): void {
  try {
    window.localStorage.setItem(DAILY_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors.
  }
}

export function markDayCompletedIfReady(
  state: DailyStorageState,
  dateKey: string,
  items: DailyQuestionItem[],
): DailyStorageState {
  const day = state.days[dateKey];
  if (!day || day.completed || items.length === 0) return state;
  const allAnswered = items.every((it) => {
    const rec = day.answers[it.id];
    return rec?.submitted && rec.correct !== null;
  });
  if (!allAnswered) return state;

  const yday = getYesterdayKey(dateKey);
  const nextStreak =
    state.lastCompletedDate === yday
      ? state.streak + 1
      : state.lastCompletedDate === dateKey
        ? state.streak
        : 1;

  return {
    ...state,
    streak: nextStreak,
    lastCompletedDate: dateKey,
    days: {
      ...state.days,
      [dateKey]: { ...day, completed: true },
    },
  };
}

export function getDailySummary(): { completed: number; total: number; streak: number } {
  const today = getTodayKey();
  const state = loadDailyState();
  const items = getDailyQuestions(today);
  const day = state.days[today];
  const answered = day
    ? items.filter((it) => {
        const rec = day.answers[it.id];
        return rec?.submitted && rec.correct !== null;
      }).length
    : 0;
  const localProgress = loadLocalQuestProgress();
  const drawerDone = localProgress.date === today ? localProgress.mathCompletedIds.length : 0;
  return {
    completed: Math.max(answered, Math.min(items.length, drawerDone)),
    total: items.length,
    streak: state.streak,
  };
}

export function normalizeShortAnswer(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/＋/g, '+')
    .replace(/－|—/g, '-')
    .replace(/（/g, '(')
    .replace(/）/g, ')');
}
