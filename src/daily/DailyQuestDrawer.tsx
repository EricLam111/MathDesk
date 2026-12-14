import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpenCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  RotateCcw,
  Settings2,
  Sigma,
  Trophy,
} from 'lucide-react';
import type { DailyQuestProgress, DailyQuestSettings, NotebookEntry, QuestionEntry } from '../types';
import { chapters as mathChapters } from '../data/chapters';
import { loadQuestions, saveQuestions } from '../lib/questionStorage';
import { loadEntries, saveEntries } from '../lib/storage';
import {
  loadDesktopSnapshot,
  loadLocalQuestProgress,
  loadLocalQuestSettings,
  normalizeProgress,
  normalizeQuestSettings,
  saveLocalQuestProgress,
  saveLocalQuestSettings,
} from '../lib/persistence';
import {
  computeMathDailyQuota,
  getEffectiveSteps,
  hydrateBuiltinSteps,
  pickNextMathQuestion,
  recordMathFailureSync,
  recordMathSuccessSync,
} from './questEngine';
import { MathTex } from '../components/MathTex';
import { RichText } from '../components/RichText';

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

interface DailyQuestDrawerProps {
  mode: 'electron' | 'embedded';
  initialExpanded?: boolean;
}

export function DailyQuestDrawer({ mode, initialExpanded = false }: DailyQuestDrawerProps) {
  const [expanded, setExpanded] = useState(initialExpanded);
  const [slideVisible, setSlideVisible] = useState(initialExpanded);
  const [mathQuestions, setMathQuestions] = useState<QuestionEntry[]>(() => loadQuestions());
  const [mathNotebook, setMathNotebook] = useState<NotebookEntry[]>(() => loadEntries());
  const [settings, setSettings] = useState<DailyQuestSettings>(() => loadLocalQuestSettings());
  const [progress, setProgress] = useState<DailyQuestProgress>(() => loadLocalQuestProgress());

  const [currentSubjectId, setCurrentSubjectId] = useState<string | null>(null);
  const [allowMasteredReview, setAllowMasteredReview] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [hadMistakeThisQuestion, setHadMistakeThisQuestion] = useState(false);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [stepState, setStepState] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [failExplanation, setFailExplanation] = useState<string | null>(null);
  const [questionDoneBanner, setQuestionDoneBanner] = useState<'none' | 'question' | 'quota' | 'scope'>('none');
  const [bubbleText, setBubbleText] = useState<string>('准备好开始今天的高数练习了吗？');

  const advanceTimerRef = useRef<number | null>(null);
  const collapseTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    const api = window.mathDeskDesktop;
    if (!api?.isDesktop) return;

    const applySnap = (snap: Awaited<ReturnType<typeof loadDesktopSnapshot>>) => {
      if (!active || !snap) return;
      if (Array.isArray(snap.questions) && snap.questions.length > 0) {
        const hydrated = hydrateBuiltinSteps(snap.questions);
        setMathQuestions(hydrated);
        saveQuestions(hydrated, true);
      }
      if (Array.isArray(snap.notebook)) {
        setMathNotebook(snap.notebook);
        saveEntries(snap.notebook, true);
      }
      if (snap.questSettings) {
        const nextSettings = normalizeQuestSettings(snap.questSettings);
        setSettings(nextSettings);
        saveLocalQuestSettings(nextSettings, true);
      }
      if (snap.questProgress) {
        const nextProg = normalizeProgress(snap.questProgress);
        setProgress(nextProg);
        saveLocalQuestProgress(nextProg, true);
      }
    };

    void loadDesktopSnapshot().then(applySnap);
    const unsubStore = api.onStoreUpdated(applySnap);
    const unsubToggle = api.onDrawerToggleRequest(() => {
      setExpanded((prev) => !prev);
    });
    return () => {
      active = false;
      unsubStore();
      unsubToggle();
    };
  }, []);

  useEffect(() => {
    if (mode !== 'electron' || !window.mathDeskDesktop?.isDesktop) return;
    if (collapseTimerRef.current) {
      window.clearTimeout(collapseTimerRef.current);
      collapseTimerRef.current = null;
    }
    if (expanded) {
      void window.mathDeskDesktop.setDrawerExpanded(true).then(() => {
        window.requestAnimationFrame(() => setSlideVisible(true));
      });
    } else {
      setSlideVisible(false);
      collapseTimerRef.current = window.setTimeout(() => {
        void window.mathDeskDesktop?.setDrawerExpanded(false);
      }, 220);
    }
  }, [expanded, mode]);

  useEffect(() => () => {
    if (advanceTimerRef.current) window.clearTimeout(advanceTimerRef.current);
    if (collapseTimerRef.current) window.clearTimeout(collapseTimerRef.current);
  }, []);

  const mathQuotaInfo = useMemo(() => computeMathDailyQuota(settings, mathQuestions), [settings, mathQuestions]);
  const completedCount = progress.mathCompletedIds.length;
  const quotaTarget = mathQuotaInfo.quota;
  const quotaReached = completedCount >= quotaTarget;

  useEffect(() => {
    const activeValid = currentSubjectId && mathQuestions.some((q) => q.id === currentSubjectId);
    if (!activeValid) {
      const picked = pickNextMathQuestion(mathQuestions, settings, progress, null, allowMasteredReview);
      if (picked.question) {
        setCurrentSubjectId(picked.question.id);
        setStepIndex(0);
        setHadMistakeThisQuestion(false);
        setSelectedOption(null);
        setStepState('idle');
        setFailExplanation(null);
        setQuestionDoneBanner('none');
      } else {
        setCurrentSubjectId(null);
        setQuestionDoneBanner(picked.scopeExhausted ? 'scope' : 'none');
      }
    }
  }, [mathQuestions, settings, progress, allowMasteredReview, currentSubjectId]);

  const currentQuestion = useMemo(
    () => (currentSubjectId ? mathQuestions.find((q) => q.id === currentSubjectId) ?? null : null),
    [mathQuestions, currentSubjectId],
  );
  const currentSteps = useMemo(
    () => (currentQuestion ? getEffectiveSteps(currentQuestion) : []),
    [currentQuestion],
  );
  const currentStep = currentSteps[stepIndex] ?? null;

  const advanceToNextQuestion = (nextQList = mathQuestions, nextProg = progress, forceMastered = allowMasteredReview) => {
    const picked = pickNextMathQuestion(nextQList, settings, nextProg, currentSubjectId, forceMastered);
    if (picked.question) {
      setCurrentSubjectId(picked.question.id);
      setStepIndex(0);
      setHadMistakeThisQuestion(false);
      setSelectedOption(null);
      setStepState('idle');
      setFailExplanation(null);
      setQuestionDoneBanner('none');
    } else {
      setCurrentSubjectId(null);
      setQuestionDoneBanner('scope');
    }
  };

  const handleChooseOption = (idx: number) => {
    if (!currentQuestion || !currentStep || stepState === 'correct') return;
    setSelectedOption(idx);

    if (idx === currentStep.answer) {
      setStepState('correct');
      setFailExplanation(null);
      const isLast = stepIndex >= currentSteps.length - 1;
      if (!isLast) {
        setBubbleText('这一步推对了！准备进入下一步…');
        if (advanceTimerRef.current) window.clearTimeout(advanceTimerRef.current);
        advanceTimerRef.current = window.setTimeout(() => {
          setStepIndex((i) => i + 1);
          setSelectedOption(null);
          setStepState('idle');
        }, 700);
        return;
      }

      const synced = recordMathSuccessSync(mathQuestions, mathNotebook, progress, currentQuestion.id, hadMistakeThisQuestion);
      setMathQuestions(synced.questions);
      setMathNotebook(synced.notebook);
      setProgress(synced.progress);
      saveQuestions(synced.questions);
      saveEntries(synced.notebook);
      saveLocalQuestProgress(synced.progress);

      const reachedNow = synced.progress.mathCompletedIds.length >= quotaTarget;
      setQuestionDoneBanner(reachedNow ? 'quota' : 'question');
      setBubbleText(reachedNow ? '今日高数配额已达成！太棒了！' : '本题全步通关！继续下一题？');
      return;
    }

    setStepState('wrong');
    setHadMistakeThisQuestion(true);
    setFailExplanation(currentStep.explanation);
    const chTitle = mathChapters.find((c) => c.id === currentQuestion.chapterId)?.title ?? currentQuestion.chapterId;
    const synced = recordMathFailureSync(
      mathQuestions,
      mathNotebook,
      progress,
      currentQuestion,
      chTitle,
      currentStep,
      idx,
    );
    setMathQuestions(synced.questions);
    setMathNotebook(synced.notebook);
    setProgress(synced.progress);
    saveQuestions(synced.questions);
    saveEntries(synced.notebook);
    saveLocalQuestProgress(synced.progress);
    setBubbleText('这一步有疏漏，已记入高数纠错本！');
  };

  if (!expanded) {
    return (
      <div className="quest-drawer-collapsed">
        <button
          type="button"
          className="quest-tab-handle"
          onClick={() => setExpanded(true)}
          aria-label="展开每日高数任务"
        >
          <ChevronLeft size={16} />
          <Sigma size={18} />
          <span>{completedCount}/{quotaTarget}</span>
        </button>
      </div>
    );
  }

  return (
    <div className={`quest-drawer-expanded${slideVisible ? ' is-visible' : ''}`}>
      <header className="quest-drawer-header">
        <div className="quest-drawer-title">
          <Sigma size={18} />
          <div>
            <strong>MathDesk 每日高数</strong>
            <small>{bubbleText}</small>
          </div>
        </div>
        <div className="quest-drawer-controls">
          <button
            type="button"
            className="icon-button"
            title="打开主工作台设置"
            onClick={() => void window.mathDeskDesktop?.openMainWindow('daily')}
          >
            <Settings2 size={16} />
          </button>
          <button
            type="button"
            className="icon-button"
            title="收起抽屉"
            onClick={() => setExpanded(false)}
          >
            <ChevronRight size={17} />
          </button>
        </div>
      </header>

      <div className="quest-progress-strip">
        <span>今日进度：{completedCount} / {quotaTarget} 题</span>
        {quotaReached && <span className="quest-done-pill"><Trophy size={13} /> 已达标</span>}
      </div>

      <div className="quest-drawer-body">
        {questionDoneBanner === 'scope' || !currentQuestion || !currentStep ? (
          <div className="quest-empty-card">
            <CheckCircle2 size={28} />
            <h3>所选章节今日已全部掌握</h3>
            <p>可以打开主工作台调整覆盖章节，或重温已掌握题目。</p>
            <button
              type="button"
              className="button button-primary"
              onClick={() => {
                setAllowMasteredReview(true);
                advanceToNextQuestion(mathQuestions, progress, true);
              }}
            >
              <RotateCcw size={15} />重温已掌握题目
            </button>
          </div>
        ) : (
          <div className="quest-question-card">
            <div className="quest-q-meta">
              <span>{mathChapters.find((c) => c.id === currentQuestion.chapterId)?.shortTitle ?? '高数'}</span>
              <span>步骤 {stepIndex + 1} / {currentSteps.length}</span>
            </div>
            <h4>{currentQuestion.title}</h4>
            <div className="quest-q-stem"><RichText text={currentQuestion.stem} /></div>
            {currentStep.equation && (
              <div className="quest-step-eq"><MathTex tex={currentStep.equation} display /></div>
            )}
            <p className="quest-step-prompt"><RichText text={currentStep.prompt} /></p>
            <div className="quest-options">
              {currentStep.options.map((opt, idx) => {
                const isPicked = selectedOption === idx;
                const isRight = stepState === 'correct' && idx === currentStep.answer;
                const isWrong = stepState === 'wrong' && isPicked;
                return (
                  <button
                    key={idx}
                    type="button"
                    className={`answer-option ${isPicked ? 'is-chosen' : ''} ${isRight ? 'is-correct' : ''} ${isWrong ? 'is-wrong' : ''}`}
                    onClick={() => handleChooseOption(idx)}
                  >
                    <span className="option-letter">{OPTION_LETTERS[idx] ?? idx + 1}</span>
                    <span><RichText text={opt} /></span>
                  </button>
                );
              })}
            </div>

            {failExplanation && (
              <div className="notice notice-warning">
                <AlertCircle size={15} />
                <span><RichText text={failExplanation} /></span>
              </div>
            )}

            {(questionDoneBanner === 'question' || questionDoneBanner === 'quota') && (
              <div className="quest-next-row">
                <button
                  type="button"
                  className="button button-primary"
                  onClick={() => advanceToNextQuestion()}
                >
                  <RefreshCw size={14} />继续下一题
                </button>
                <button
                  type="button"
                  className="button button-outline"
                  onClick={() => void window.mathDeskDesktop?.openMainWindow('notebook')}
                >
                  <BookOpenCheck size={14} />打开纠错本
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
