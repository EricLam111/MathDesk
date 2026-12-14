import React, { useEffect, useMemo, useState } from 'react';
import { Flame, NotebookPen, RotateCcw, Settings2, Sparkles } from 'lucide-react';
import type { NoteRequest } from '../types';
import { chapterById } from '../data/chapters';
import { RichText } from '../components/RichText';
import { loadLocalQuestSettings, saveLocalQuestSettings } from '../lib/persistence';
import {
  getDailyQuestions,
  getTodayKey,
  loadDailyState,
  markDayCompletedIfReady,
  normalizeShortAnswer,
  saveDailyState,
  type DailyAnswerRecord,
  type DailyQuestionItem,
  type DailyStorageState,
} from './dailyStorage';
import { DailyQuestSettingsPanel } from './DailyQuestSettings';

export type DailyQuestTab = 'play' | 'settings';

interface DailyQuestProps {
  onSendToNotebook: (request: NoteRequest) => void;
  initialTab?: DailyQuestTab;
}

export const DailyQuest: React.FC<DailyQuestProps> = ({
  onSendToNotebook,
  initialTab = 'play',
}) => {
  const today = useMemo(() => getTodayKey(), []);
  const [activeTab, setActiveTab] = useState<DailyQuestTab>(initialTab);
  const [state, setState] = useState<DailyStorageState>(() => loadDailyState());
  const [settings, setSettings] = useState(() => loadLocalQuestSettings());
  const [settingsRev, setSettingsRev] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [draftInputs, setDraftInputs] = useState<Record<string, string>>({});
  const [revealedHints, setRevealedHints] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const items = useMemo(() => getDailyQuestions(today), [today, settingsRev]);
  const dayData = state.days[today] ?? { date: today, answers: {}, completed: false };
  const currentItem: DailyQuestionItem | undefined = items[activeIndex] ?? items[0];

  const answeredCount = items.filter((it) => {
    const rec = dayData.answers[it.id];
    return rec?.submitted && rec.correct !== null;
  }).length;
  const correctCount = items.filter((it) => dayData.answers[it.id]?.correct === true).length;

  const persistUpdate = (updater: (prev: DailyStorageState) => DailyStorageState) => {
    setState((prev) => {
      const next = updater(prev);
      saveDailyState(next);
      return next;
    });
  };

  const recordAnswer = (questionId: string, record: DailyAnswerRecord) => {
    persistUpdate((prev) => {
      const existing = prev.days[today] ?? { date: today, answers: {}, completed: false };
      const updated: DailyStorageState = {
        ...prev,
        days: {
          ...prev.days,
          [today]: {
            ...existing,
            answers: { ...existing.answers, [questionId]: record },
          },
        },
      };
      return markDayCompletedIfReady(updated, today, items);
    });
  };

  const handleSubmitChoice = (item: DailyQuestionItem, letter: string) => {
    const q = item.question;
    const isCorrect = letter === q.answer;
    recordAnswer(item.id, { submitted: true, userAnswer: letter, correct: isCorrect });
  };

  const handleSubmitShort = (item: DailyQuestionItem) => {
    const q = item.question;
    const raw = (draftInputs[item.id] ?? '').trim();
    if (!raw) return;
    const norm = normalizeShortAnswer(raw);
    const pool = [q.answer, ...(q.acceptedAnswers ?? [])].map(normalizeShortAnswer);
    const isCorrect = pool.includes(norm);
    recordAnswer(item.id, { submitted: true, userAnswer: raw, correct: isCorrect });
  };

  const handleAddToNotebook = (item: DailyQuestionItem) => {
    const q = item.question;
    const rec = dayData.answers[item.id];
    onSendToNotebook({
      title: `每日挑战 · ${q.title}`,
      chapterId: q.chapterId,
      question: q.stem,
      error: rec?.userAnswer ? `我的作答：${rec.userAnswer}（正确答案：${q.answer}）` : '每日挑战未做对或需复盘',
      correction: q.explanation,
      reference: `MathDesk 高数每日挑战 · ${chapterById.get(q.chapterId)?.title ?? ''}`,
      questionId: q.id,
    });
  };

  const resetToday = () => {
    persistUpdate((prev) => {
      const copy = { ...prev.days };
      delete copy[today];
      return { ...prev, days: copy };
    });
    setActiveIndex(0);
    setDraftInputs({});
  };

  return (
    <div className="daily-quest-view view-enter">
      <header className="page-intro">
        <div>
          <p className="section-kicker"><Sparkles size={16} />北极观测站 · 高等数学每日挑战</p>
          <h1>每天 5–10 分钟，<br />稳住高数解题手感。</h1>
          <p>按日期确定性抽取高等数学题库（覆盖 12 章核心考点），支持连续打卡统计与一键转入纠错本。</p>
        </div>
        <div className="dq-top-stats">
          <span className="dq-stat-pill"><Flame size={15} /> 连续打卡 {state.streak} 天</span>
          <span className="dq-stat-pill">今日进度 {answeredCount} / {items.length}（对 {correctCount} 题）</span>
          <div className="pill-group">
            <button type="button" className={activeTab === 'play' ? 'is-active' : ''} onClick={() => setActiveTab('play')}>
              今日作答
            </button>
            <button type="button" className={activeTab === 'settings' ? 'is-active' : ''} onClick={() => setActiveTab('settings')}>
              <Settings2 size={14} /> 章节与配额
            </button>
          </div>
        </div>
      </header>

      {activeTab === 'settings' ? (
        <DailyQuestSettingsPanel
          settings={settings}
          onChange={(next) => {
            setSettings(next);
            saveLocalQuestSettings(next);
            setSettingsRev((r) => r + 1);
            setActiveIndex(0);
          }}
        />
      ) : (
        <div className="dq-play-grid">
          <aside className="dq-q-list" aria-label="今日题目列表">
            <div className="dq-q-list-head">
              <strong>{today} 清单</strong>
              <button type="button" className="icon-button" title="重置今日进度" onClick={resetToday}>
                <RotateCcw size={14} />
              </button>
            </div>
            {items.map((item, idx) => {
              const rec = dayData.answers[item.id];
              const cls = rec?.submitted
                ? rec.correct
                  ? 'is-correct'
                  : 'is-wrong'
                : '';
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`dq-q-item ${idx === activeIndex ? 'is-active' : ''} ${cls}`}
                  onClick={() => setActiveIndex(idx)}
                >
                  <span>#{idx + 1}</span>
                  <div>
                    <strong>{item.question.title}</strong>
                    <small>{chapterById.get(item.question.chapterId)?.shortTitle ?? '高数'} · {item.question.difficulty}</small>
                  </div>
                </button>
              );
            })}
          </aside>

          <section className="dq-q-stage">
            {currentItem ? (
              <article className="dq-q-card">
                <header className="dq-q-card-head">
                  <span className="dq-badge">{chapterById.get(currentItem.question.chapterId)?.title}</span>
                  <span className="dq-badge">{currentItem.question.difficulty}</span>
                </header>
                <h2>{currentItem.question.title}</h2>
                <div className="dq-stem"><RichText text={currentItem.question.stem} /></div>

                {currentItem.question.type === 'choice' ? (
                  <div className="dq-options">
                    {currentItem.question.options.map((opt, idx) => {
                      const letter = String.fromCharCode(65 + idx);
                      const rec = dayData.answers[currentItem.id];
                      const chosen = rec?.userAnswer === letter;
                      const isRight = rec?.submitted && letter === currentItem.question.answer;
                      const isWrong = rec?.submitted && chosen && !isRight;
                      return (
                        <button
                          key={letter}
                          type="button"
                          disabled={Boolean(rec?.submitted)}
                          className={`answer-option ${chosen ? 'is-chosen' : ''} ${isRight ? 'is-correct' : ''} ${isWrong ? 'is-wrong' : ''}`}
                          onClick={() => handleSubmitChoice(currentItem, letter)}
                        >
                          <span className="option-letter">{letter}</span>
                          <span><RichText text={opt} /></span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="dq-short-box">
                    <input
                      type="text"
                      value={draftInputs[currentItem.id] ?? ''}
                      disabled={Boolean(dayData.answers[currentItem.id]?.submitted)}
                      placeholder="输入答案..."
                      onChange={(e) => setDraftInputs((p) => ({ ...p, [currentItem.id]: e.target.value }))}
                    />
                    <button
                      type="button"
                      className="button button-primary"
                      disabled={Boolean(dayData.answers[currentItem.id]?.submitted)}
                      onClick={() => handleSubmitShort(currentItem)}
                    >
                      核对答案
                    </button>
                  </div>
                )}

                <div className="dq-q-actions">
                  <button
                    type="button"
                    className="button button-quiet"
                    onClick={() => setRevealedHints((p) => ({ ...p, [currentItem.id]: !p[currentItem.id] }))}
                  >
                    {revealedHints[currentItem.id] ? '收起提示' : '查看提示'}
                  </button>
                  <button
                    type="button"
                    className="button button-outline"
                    onClick={() => handleAddToNotebook(currentItem)}
                  >
                    <NotebookPen size={14} />记入高数纠错本
                  </button>
                </div>

                {revealedHints[currentItem.id] && (
                  <div className="notice notice-info">
                    <RichText text={currentItem.question.hint} />
                  </div>
                )}

                {dayData.answers[currentItem.id]?.submitted && (
                  <div className="dq-explanation">
                    <strong>{dayData.answers[currentItem.id].correct ? '回答正确！' : `回答有误（参考答案：${currentItem.question.answer}）`}</strong>
                    <p><RichText text={currentItem.question.explanation} /></p>
                  </div>
                )}
              </article>
            ) : (
              <div className="empty-state">今日暂无题目，请在「章节与配额」中勾选至少一章。</div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
