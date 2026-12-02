import type { QuestionEntry } from '../types';
import { createBuiltinQuestions, LIMIT_ACCEPTED } from '../data/questions';

const STORAGE_KEY = 'mathdesk.questions.v1';
const BUILTIN_VERSION_KEY = 'mathdesk.questions.builtinVersion';
const CURRENT_BUILTIN_VERSION = 'v3-96mcq';
const RECOVERY_KEY = `${STORAGE_KEY}.recovery`;

function keepRecoveryCopy(raw: string) {
  try {
    localStorage.setItem(RECOVERY_KEY, raw);
  } catch {
    // The valid entries still load even if the recovery copy cannot be written.
  }
}

function withExactLimitCheck(entry: QuestionEntry): QuestionEntry {
  if (entry.id === 'q-limit-equivalent' && entry.type === 'short' && entry.answerCheck === undefined) {
    return { ...entry, answerCheck: 'exact', acceptedAnswers: LIMIT_ACCEPTED };
  }
  return entry;
}

function examples(): QuestionEntry[] {
  return createBuiltinQuestions();
}

export function isQuestionEntry(value: unknown): value is QuestionEntry {
  if (!value || typeof value !== 'object') return false;
  const entry = value as Partial<QuestionEntry>;
  return typeof entry.id === 'string' && typeof entry.title === 'string'
    && typeof entry.chapterId === 'string' && typeof entry.topic === 'string'
    && (entry.type === 'choice' || entry.type === 'short')
    && typeof entry.stem === 'string' && typeof entry.answer === 'string'
    && Array.isArray(entry.options) && entry.options.every((option) => typeof option === 'string')
    && (entry.type !== 'choice' || (entry.options.length >= 2 && /^[A-Z]$/.test(entry.answer) && entry.answer.charCodeAt(0) < 65 + entry.options.length))
    && typeof entry.explanation === 'string' && typeof entry.hint === 'string'
    && (entry.difficulty === '基础' || entry.difficulty === '中等' || entry.difficulty === '提高')
    && typeof entry.source === 'string'
    && (entry.status === 'unseen' || entry.status === 'review' || entry.status === 'mastered')
    && (entry.answerCheck === undefined || entry.answerCheck === 'manual' || entry.answerCheck === 'exact')
    && (entry.acceptedAnswers === undefined || (Array.isArray(entry.acceptedAnswers) && entry.acceptedAnswers.every((item) => typeof item === 'string')))
    && typeof entry.createdAt === 'string' && typeof entry.updatedAt === 'string';
}

function upgradeBuiltinQuestions(valid: QuestionEntry[]): QuestionEntry[] {
  const latestBuiltins = examples();
  const existingById = new Map(valid.map((entry) => [entry.id, entry]));
  const builtinIds = new Set(latestBuiltins.map((entry) => entry.id));

  const mergedBuiltins = latestBuiltins.map((entry) => {
    const existing = existingById.get(entry.id);
    return existing ? { ...entry, status: existing.status } : entry;
  });
  const customEntries = valid.filter((entry) => !builtinIds.has(entry.id));
  const upgraded = [...customEntries, ...mergedBuiltins];

  saveQuestions(upgraded);
  try {
    localStorage.setItem(BUILTIN_VERSION_KEY, CURRENT_BUILTIN_VERSION);
  } catch {
    // Ignore storage quota errors while returning the upgraded in-memory list.
  }
  return upgraded;
}

export function loadQuestions() {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      try {
        localStorage.setItem(BUILTIN_VERSION_KEY, CURRENT_BUILTIN_VERSION);
      } catch {
        // Ignore storage write errors on first load.
      }
      return examples();
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      keepRecoveryCopy(raw);
      return examples();
    }
    const valid = parsed.filter(isQuestionEntry).map(withExactLimitCheck);
    if (valid.length !== parsed.length) keepRecoveryCopy(raw);
    if (parsed.length > 0 && valid.length === 0) return examples();
    if (localStorage.getItem(BUILTIN_VERSION_KEY) !== CURRENT_BUILTIN_VERSION) {
      return upgradeBuiltinQuestions(valid);
    }
    return valid;
  } catch {
    if (raw !== null) keepRecoveryCopy(raw);
    return examples();
  }
}

export function saveQuestions(entries: QuestionEntry[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    return true;
  } catch {
    return false;
  }
}

export function exportQuestions(entries: QuestionEntry[]) {
  const payload = JSON.stringify({ app: 'MathDesk', kind: 'questions', version: 1, exportedAt: new Date().toISOString(), entries }, null, 2);
  const url = URL.createObjectURL(new Blob([payload], { type: 'application/json;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `MathDesk-题库-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function parseImportedQuestions(text: string) {
  const parsed: unknown = JSON.parse(text);
  if (!parsed || typeof parsed !== 'object') throw new Error('文件不是有效的 MathDesk 题库导出格式。');
  const payload = parsed as { app?: unknown; kind?: unknown; entries?: unknown };
  if (payload.app !== 'MathDesk' || payload.kind !== 'questions' || !Array.isArray(payload.entries) || !payload.entries.every(isQuestionEntry)) {
    throw new Error('未找到有效题目，或部分字段已损坏。请使用 MathDesk 题库导出的 JSON 文件。');
  }
  return payload.entries.map(withExactLimitCheck);
}
