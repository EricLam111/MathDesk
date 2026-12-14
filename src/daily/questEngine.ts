import type {
  DailyQuestProgress,
  DailyQuestSettings,
  NotebookEntry,
  QuestionEntry,
  SolutionStep,
} from '../types';
import { getTodayKey } from '../lib/persistence';
import { attachStepsToQuestions, CURATED_QUESTION_STEPS } from '../data/questionSteps';

export interface DailyQuotaInfo {
  quota: number;
  remainingPool: number;
  daysLeft: number;
}

export function computeDaysLeft(targetDate: string, now = new Date()): number {
  const todayStr = getTodayKey(now);
  const todayMs = Date.parse(`${todayStr}T00:00:00`);
  const targetMs = Date.parse(`${targetDate}T00:00:00`);
  if (!Number.isFinite(targetMs)) return 1;
  return Math.max(1, Math.round((targetMs - todayMs) / 86400000) + 1);
}

export function computeMathDailyQuota(
  settings: DailyQuestSettings,
  questions: QuestionEntry[],
  now = new Date(),
): DailyQuotaInfo {
  const selected = new Set(settings.selectedChapterIds);
  const inScope = questions.filter((q) => selected.has(q.chapterId));
  const remainingPool = inScope.filter((q) => q.status !== 'mastered').length;
  const daysLeft = computeDaysLeft(settings.targetDate, now);

  if (settings.quotaMode === 'manual') {
    return {
      quota: Math.max(1, Math.min(30, Math.round(settings.manualMathQuota))),
      remainingPool,
      daysLeft,
    };
  }

  const targetCount = remainingPool > 0 ? remainingPool : inScope.length;
  const computed = Math.max(1, Math.ceil(targetCount / daysLeft));
  return {
    quota: Math.min(30, computed),
    remainingPool,
    daysLeft,
  };
}

export function hydrateBuiltinSteps(questions: QuestionEntry[]): QuestionEntry[] {
  return attachStepsToQuestions(questions);
}

export function getEffectiveSteps(question: QuestionEntry): SolutionStep[] {
  if (question.steps && question.steps.length > 0) return question.steps;
  const curated = CURATED_QUESTION_STEPS[question.id]?.steps;
  if (curated && curated.length > 0) return curated;

  const answerIdx = Math.max(0, Math.min(question.options.length - 1, question.answer.charCodeAt(0) - 65));
  return [
    {
      equation: '',
      prompt: '请选择正确选项，然后核对解题依据：',
      options: question.options,
      answer: answerIdx,
      explanation: question.explanation,
    },
  ];
}

export function pickNextMathQuestion(
  questions: QuestionEntry[],
  settings: DailyQuestSettings,
  progress: DailyQuestProgress,
  excludeId?: string | null,
  allowMasteredFallback = false,
): { question: QuestionEntry | null; scopeExhausted: boolean; allMastered: boolean } {
  const selected = new Set(settings.selectedChapterIds);
  const inScope = questions.filter((q) => selected.has(q.chapterId));
  if (inScope.length === 0) return { question: null, scopeExhausted: true, allMastered: false };

  const completedToday = new Set(progress.mathCompletedIds);
  const failedToday = new Set(progress.mathFailedIds);

  const reviewPool = inScope.filter((q) => q.status === 'review' && !completedToday.has(q.id));
  const unseenPool = inScope.filter((q) => q.status === 'unseen' && !completedToday.has(q.id));
  const remainingUnmastered = [...reviewPool, ...unseenPool];

  const pickFrom = (pool: QuestionEntry[]): QuestionEntry | null => {
    if (pool.length === 0) return null;
    const withoutExclude = excludeId ? pool.filter((q) => q.id !== excludeId) : pool;
    const candidates = withoutExclude.length > 0 ? withoutExclude : pool;
    const notFailedFirst = candidates.filter((q) => !failedToday.has(q.id));
    const finalPool = notFailedFirst.length > 0 ? notFailedFirst : candidates;
    return finalPool[0] ?? null;
  };

  if (remainingUnmastered.length > 0) {
    return {
      question: pickFrom(remainingUnmastered),
      scopeExhausted: false,
      allMastered: false,
    };
  }

  const allMastered = inScope.every((q) => q.status === 'mastered');
  if (allowMasteredFallback) {
    return {
      question: pickFrom(inScope),
      scopeExhausted: false,
      allMastered,
    };
  }

  return { question: null, scopeExhausted: true, allMastered };
}

export function recordMathSuccessSync(
  questions: QuestionEntry[],
  notebook: NotebookEntry[],
  progress: DailyQuestProgress,
  questionId: string,
  hadMistake: boolean,
): { questions: QuestionEntry[]; notebook: NotebookEntry[]; progress: DailyQuestProgress } {
  const now = new Date().toISOString();
  const nextQuestions = questions.map((q) =>
    q.id === questionId
      ? { ...q, status: (hadMistake ? 'review' : 'mastered') as QuestionEntry['status'], updatedAt: now }
      : q,
  );
  const nextNotebook = hadMistake
    ? notebook
    : notebook.map((n) => (n.questionId === questionId ? { ...n, status: 'mastered' as const, updatedAt: now } : n));
  const completedIds = progress.mathCompletedIds.includes(questionId)
    ? progress.mathCompletedIds
    : [...progress.mathCompletedIds, questionId];
  return {
    questions: nextQuestions,
    notebook: nextNotebook,
    progress: { ...progress, mathCompletedIds: completedIds },
  };
}

export function recordMathFailureSync(
  questions: QuestionEntry[],
  notebook: NotebookEntry[],
  progress: DailyQuestProgress,
  question: QuestionEntry,
  chapterTitle: string,
  wrongStep: SolutionStep,
  chosenOptionIndex: number,
): { questions: QuestionEntry[]; notebook: NotebookEntry[]; progress: DailyQuestProgress } {
  const now = new Date().toISOString();
  const chosenText = wrongStep.options[chosenOptionIndex] ?? `选项 ${String.fromCharCode(65 + chosenOptionIndex)}`;
  const correctText = wrongStep.options[wrongStep.answer] ?? '';

  const nextQuestions = questions.map((q) =>
    q.id === question.id ? { ...q, status: 'review' as const, updatedAt: now } : q,
  );

  const existingIdx = notebook.findIndex((n) => n.questionId === question.id);
  const errorLine = `步骤「${wrongStep.prompt}」错选：${chosenText}`;
  const correctionLine = `正确选项：${correctText}。${wrongStep.explanation}`;

  let nextNotebook: NotebookEntry[];
  if (existingIdx >= 0) {
    nextNotebook = notebook.map((n, idx) =>
      idx === existingIdx
        ? { ...n, status: 'review', error: errorLine, correction: correctionLine, updatedAt: now }
        : n,
    );
  } else {
    const id = `daily-note-${question.id}-${Date.now()}`;
    nextNotebook = [
      {
        id,
        kind: 'mistake',
        title: question.title,
        chapterId: question.chapterId,
        question: question.stem,
        error: errorLine,
        discovery: '每日挑战分步推演中触发自动纠错记录。',
        correction: correctionLine,
        reference: `同济《高等数学》· ${chapterTitle}`,
        prompt: '',
        rawResponse: '',
        status: 'review',
        createdAt: now,
        updatedAt: now,
        questionId: question.id,
      },
      ...notebook,
    ];
  }

  const failedIds = progress.mathFailedIds.includes(question.id)
    ? progress.mathFailedIds
    : [...progress.mathFailedIds, question.id];

  return {
    questions: nextQuestions,
    notebook: nextNotebook,
    progress: { ...progress, mathFailedIds: failedIds },
  };
}
