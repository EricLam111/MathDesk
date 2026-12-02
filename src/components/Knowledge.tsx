import { useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { AlertTriangle, ArrowUp, ArrowUpRight, BookOpen, BookOpenCheck, Check, CheckCircle2, ChevronDown, FlaskConical, Lightbulb, Plus, Search } from 'lucide-react';
import { chapters } from '../data/chapters';
import { cardsByChapter, knowledgeCards } from '../data/knowledge';
import type { KnowledgeCard, LabId, NoteRequest } from '../types';
import { MathTex } from './MathTex';
import { RichText } from './RichText';

interface KnowledgeProps {
  onAddNote: (request: NoteRequest) => void;
  onOpenLab: (lab: LabId) => void;
  chapterTarget?: { chapterId: string; requestId: number } | null;
  onOpenChapterQuestions?: (chapterId: string) => void;
}

const REVIEWED_STORAGE_KEY = 'mathdesk.knowledge.reviewed.v1';

function loadReviewedIds(): string[] {
  try {
    const raw = window.localStorage.getItem(REVIEWED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

const labLinks: Record<string, LabId> = {
  'limit-epsilon-n': 'epsilon',
  'equivalent-infinitesimal': 'taylor',
  'newton-leibniz': 'riemann',
  'taylor-remainder': 'taylor',
  'riemann-definition': 'riemann',
  'euler-ode': 'euler',
  'dot-projection': 'projection',
  'integral-jacobian': 'polar',
  'green-theorem': 'circulation',
  'multivariable-path': 'paths',
  'fourier-jump': 'fourier',
  'maclaurin-expansion-ops': 'taylor',
  'power-series-sum': 'taylor',
  'integral-mvt-inequality': 'riemann',
  'wallis-king-property': 'riemann',
  'euler-cauchy-ode': 'euler',
  'potential-function': 'circulation',
};

const HOVER_DWELL_MS = 1000;
const HOVER_EXIT_MS = 500;
const WHEEL_COOLDOWN_MS = 220;
const CLOSE_COOLDOWN_MS = 520;

let lastDrawerCloseAt = 0;

type HoverPhase = 'idle' | 'arming' | 'open' | 'closing';

function KnowledgeArticle({ card, reviewed, onToggleReviewed, onAddNote, onOpenLab }: {
  card: KnowledgeCard;
  reviewed: boolean;
  onToggleReviewed: (cardId: string) => void;
  onAddNote: (request: NoteRequest) => void;
  onOpenLab: (lab: LabId) => void;
}) {
  const lab = labLinks[card.id];
  const [pinned, setPinned] = useState(false);
  const [hoverPhase, setHoverPhase] = useState<HoverPhase>('idle');
  const [closingDown, setClosingDown] = useState(false);
  const [dwellRun, setDwellRun] = useState(0);
  const dwellTimer = useRef<number | null>(null);
  const closeTimer = useRef<number | null>(null);
  const anchorRaf = useRef<number | null>(null);
  const lastWheelAt = useRef(0);
  const phaseRef = useRef<HoverPhase>('idle');
  phaseRef.current = hoverPhase;
  const open = pinned || hoverPhase === 'open';
  const arming = !pinned && hoverPhase === 'arming';
  const panelId = `detail-${card.id}`;

  const stopAnchor = () => {
    if (anchorRaf.current !== null) {
      window.cancelAnimationFrame(anchorRaf.current);
      anchorRaf.current = null;
    }
  };

  const clearTimers = () => {
    if (dwellTimer.current !== null) window.clearTimeout(dwellTimer.current);
    if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
    dwellTimer.current = null;
    closeTimer.current = null;
    stopAnchor();
  };

  useEffect(() => clearTimers, []);

  useEffect(() => {
    const handleWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaY) < 2 && Math.abs(event.deltaX) < 2) return;
      lastWheelAt.current = performance.now();
      stopAnchor();
    };
    window.addEventListener('wheel', handleWheel, { passive: true });
    return () => window.removeEventListener('wheel', handleWheel);
  }, []);

  const anchorNextCardDuringClose = (articleEl: HTMLElement) => {
    const nextEl = articleEl.nextElementSibling;
    if (!(nextEl instanceof HTMLElement) || window.scrollY <= 0) return false;
    const anchorTop = nextEl.getBoundingClientRect().top;
    const startAt = performance.now();
    const step = () => {
      const delta = nextEl.getBoundingClientRect().top - anchorTop;
      if (Math.abs(delta) > 0.25) {
        window.scrollTo({ top: Math.max(0, window.scrollY + delta), behavior: 'instant' });
      }
      if (performance.now() - startAt <= HOVER_EXIT_MS + 60) {
        anchorRaf.current = window.requestAnimationFrame(step);
      } else {
        anchorRaf.current = null;
      }
    };
    anchorRaf.current = window.requestAnimationFrame(step);
    return true;
  };

  const startArming = () => {
    const now = performance.now();
    if (
      pinned
      || now - lastWheelAt.current < WHEEL_COOLDOWN_MS
      || now - lastDrawerCloseAt < CLOSE_COOLDOWN_MS
      || !window.matchMedia('(hover: hover) and (pointer: fine)').matches
    ) return;
    clearTimers();
    setClosingDown(false);
    setDwellRun((value) => value + 1);
    setHoverPhase('arming');
    dwellTimer.current = window.setTimeout(() => {
      dwellTimer.current = null;
      setHoverPhase('open');
    }, HOVER_DWELL_MS);
  };

  const handleMouseEnter = () => {
    if (phaseRef.current === 'open' || phaseRef.current === 'arming') return;
    startArming();
  };

  const handleMouseMove = () => {
    if (phaseRef.current !== 'idle') return;
    startArming();
  };

  const handleMouseLeave = (event: MouseEvent<HTMLElement>) => {
    if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return;
    if (pinned) return;
    const wasOpen = phaseRef.current === 'open';
    const rect = event.currentTarget.getBoundingClientRect();
    const leavingDownward = wasOpen && event.clientY >= rect.bottom - 6;
    clearTimers();
    if (leavingDownward) {
      const anchored = anchorNextCardDuringClose(event.currentTarget);
      setClosingDown(anchored);
      if (!anchored) lastDrawerCloseAt = performance.now();
    } else {
      setClosingDown(false);
      if (wasOpen) lastDrawerCloseAt = performance.now();
    }
    setHoverPhase((phase) => phase === 'idle' ? 'idle' : 'closing');
    closeTimer.current = window.setTimeout(() => {
      closeTimer.current = null;
      stopAnchor();
      setClosingDown(false);
      setHoverPhase('idle');
    }, HOVER_EXIT_MS);
  };

  const togglePinned = () => {
    clearTimers();
    setClosingDown(false);
    setHoverPhase('idle');
    setPinned((value) => !value);
  };

  return (
    <article
      className={`knowledge-article${open ? ' is-open' : ''}${pinned ? ' is-pinned' : ''}`}
      id={`card-${card.id}`}
      tabIndex={-1}
      onMouseEnter={handleMouseEnter}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <header className="article-heading">
        <span className={`kind-badge kind-${card.kind}`}>{card.kind}</span>
        <h3>{card.title}</h3>
        <div className="article-heading-actions">
          <button
            type="button"
            className={`review-check${reviewed ? ' is-reviewed' : ''}`}
            aria-pressed={reviewed}
            onClick={() => onToggleReviewed(card.id)}
          >
            <CheckCircle2 size={14} aria-hidden="true" />
            <span>{reviewed ? '已复习' : '标记复习'}</span>
          </button>
          <button
            type="button"
            className={`detail-toggle${arming ? ' is-arming' : ''}`}
            aria-expanded={open}
            aria-controls={panelId}
            onClick={togglePinned}
          >
            {arming ? (
              <>
                <span className="dwell-ring" key={dwellRun} aria-hidden="true">
                  <svg viewBox="0 0 20 20" focusable="false">
                    <circle className="dwell-ring-track" cx="10" cy="10" r="8" />
                    <circle className="dwell-ring-progress" cx="10" cy="10" r="8" pathLength={1} />
                  </svg>
                </span>
                <span className="dwell-fallback-label">展开细节</span>
              </>
            ) : (
              <>
                <span>{pinned ? '收起细节' : open ? '已展开' : '展开细节'}</span>
                <ChevronDown className="detail-chevron" size={16} aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </header>
      <div className="formula-sheet">
        <MathTex tex={card.formula} display />
      </div>
      <div className="intuition-line">
        <Lightbulb size={17} aria-hidden="true" />
        <p><strong>一句话理解：</strong><RichText text={card.intuition} /></p>
      </div>
      <p className="article-statement"><RichText text={card.statement} /></p>
      <ul className="subtopic-row" aria-label="本节覆盖的小节">
        {card.subtopics.map((topic) => <li key={topic}>{topic}</li>)}
      </ul>
      <div className="article-two-column">
        <section className="condition-ledger" aria-labelledby={`conditions-${card.id}`}>
          <h4 id={`conditions-${card.id}`}>使用前先检查条件</h4>
          <ul>
            {card.conditions.map((condition) => (
              <li key={condition}><Check size={15} aria-hidden="true" /><RichText text={condition} /></li>
            ))}
          </ul>
        </section>
        <section className="article-explanation">
          <h4>直观理解：为什么这样成立</h4>
          <p><RichText text={card.explanation} /></p>
        </section>
      </div>
      <div className="pitfall-line">
        <AlertTriangle size={18} aria-hidden="true" />
        <div><strong>高频易错点</strong><p><RichText text={card.pitfall} /></p></div>
      </div>

      <div className={`detail-drawer ${open ? 'is-open' : ''}${closingDown ? ' is-closing-down' : ''}`} id={panelId} aria-hidden={!open}>
        <div className="detail-drawer-inner">
          <div className="detail-panel">
            <p className="detail-hint">小提示：指针停留 1 秒会自动展开细节，移开后收起；点击右上角按钮可固定阅读。</p>
            <div className="detail-blocks">
              {card.deepDive.map((block) => (
                <section key={block.heading} className="detail-block">
                  <h4>{block.heading}</h4>
                  <ul>{block.items.map((item) => <li key={item}><RichText text={item} /></li>)}</ul>
                </section>
              ))}
            </div>
            <section className="detail-example">
              <h4>分步例题示范</h4>
              <p className="example-prompt"><RichText text={card.example.prompt} /></p>
              <ol className="example-steps">
                {card.example.steps.map((step, index) => (
                  <li key={step}><span className="step-index">{index + 1}</span><RichText text={step} /></li>
                ))}
              </ol>
              <p className="example-conclusion"><RichText text={card.example.conclusion} /></p>
            </section>
            <section className="detail-selfcheck">
              <h4><Check size={16} aria-hidden="true" />先自己答，再对答案</h4>
              <p className="selfcheck-question"><RichText text={card.selfCheck.question} /></p>
              <details className="selfcheck-answer">
                <summary>想好了？展开参考答案</summary>
                <p><RichText text={card.selfCheck.answer} /></p>
              </details>
            </section>
            <section className="detail-tips">
              <h4><Lightbulb size={16} aria-hidden="true" />做题与考试提醒</h4>
              <ul>{card.examTips.map((tip) => <li key={tip}><RichText text={tip} /></li>)}</ul>
            </section>
            <footer className="article-footer">
              <div>
                <div className="related-list" aria-label="关联知识点">
                  {card.related.map((item) => <span key={item}>{item}</span>)}
                </div>
                <p className="reference">{card.reference}</p>
              </div>
              <div className="article-actions">
                {lab && (
                  <button type="button" className="button button-quiet" onClick={() => onOpenLab(lab)}>
                    <FlaskConical size={16} />去实验台
                  </button>
                )}
                <button
                  type="button"
                  className="button button-outline"
                  onClick={() => onAddNote({
                    title: card.title,
                    chapterId: card.chapterId,
                    question: card.statement,
                    error: card.pitfall,
                    correction: card.explanation,
                    reference: card.reference,
                  })}
                >
                  <Plus size={16} />记入纠错本
                </button>
              </div>
            </footer>
          </div>
        </div>
      </div>
    </article>
  );
}

export function Knowledge({ onAddNote, onOpenLab, chapterTarget, onOpenChapterQuestions }: KnowledgeProps) {
  const [chapterId, setChapterId] = useState('limits');
  const [query, setQuery] = useState('');
  const [targetCard, setTargetCard] = useState<string | null>(null);
  const [previewChapter, setPreviewChapter] = useState<string | null>(null);
  const [reviewedIds, setReviewedIds] = useState<string[]>(loadReviewedIds);
  const [showBackTop, setShowBackTop] = useState(false);
  const layoutRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(REVIEWED_STORAGE_KEY, JSON.stringify(reviewedIds));
    } catch {
      // Ignore storage failures.
    }
  }, [reviewedIds]);

  useEffect(() => {
    if (!chapterTarget) return;
    setChapterId(chapterTarget.chapterId);
    setQuery('');
  }, [chapterTarget]);

  useEffect(() => {
    const onScroll = () => setShowBackTop(window.scrollY > 420);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const toggleReviewed = (cardId: string) => {
    setReviewedIds((current) => current.includes(cardId) ? current.filter((id) => id !== cardId) : [...current, cardId]);
  };

  const scrollToCard = (cardId: string) => {
    const element = document.getElementById(`card-${cardId}`);
    if (!element) return;
    element.focus({ preventScroll: true });
    element.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      block: 'start',
    });
  };

  const handleSelectChapter = (nextChapterId: string) => {
    setChapterId(nextChapterId);
    window.requestAnimationFrame(() => {
      const layoutEl = layoutRef.current;
      if (!layoutEl) return;
      const targetTop = Math.max(0, layoutEl.getBoundingClientRect().top + window.scrollY - 18);
      if (window.scrollY > targetTop) {
        window.scrollTo({
          top: targetTop,
          behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        });
      }
    });
  };
  useEffect(() => {
    if (!targetCard) return;
    const target = document.getElementById(`card-${targetCard}`);
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: 'start' });
    setTargetCard(null);
  }, [targetCard]);
  const chapter = chapters.find((item) => item.id === chapterId) ?? chapters[0];
  const cards = cardsByChapter.get(chapter.id) ?? [];
  const results = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return [];
    return knowledgeCards.filter((card) => {
      const chapterTitle = chapters.find((item) => item.id === card.chapterId)?.title ?? '';
      return [card.title, card.statement, card.intuition, card.explanation, card.pitfall, card.selfCheck.question, card.selfCheck.answer, chapterTitle, ...card.subtopics, ...card.related]
        .join(' ').toLowerCase().includes(normalized);
    });
  }, [query]);

  return (
    <div className="knowledge-view view-enter">
      <header className="page-intro knowledge-intro">
        <div>
          <p className="section-kicker"><BookOpen size={16} />全课程知识导航</p>
          <h1>先看清条件，<br />再套用结论。</h1>
          <p>按教材十二章梳理核心知识卡。每张卡先用“一句话理解”建立直观，再讲清“结论是什么、何时才能用、为什么这样成立”；推导细节、分步例题、自测问答与考场提醒收进下方抽屉，悬停或点击按钮即可展开。</p>
        </div>
        <div className="knowledge-search-wrap">
          <label htmlFor="knowledge-search">搜索概念、定理或易错点</label>
          <div className="search-field">
            <Search size={18} aria-hidden="true" />
            <input
              id="knowledge-search"
              type="search"
              placeholder="例如：可微、洛必达、Jacobian、端点……"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <span>共 {chapters.length} 章 · {knowledgeCards.length} 张精讲卡片</span>
        </div>
      </header>

      {query.trim() ? (
        <section className="search-results" aria-live="polite">
          <div className="section-title-row">
            <h2>搜索结果</h2><span>{results.length} 条</span>
          </div>
          {results.length === 0 ? (
            <div className="empty-state"><Search size={28} /><h3>没有找到与“{query}”相关的内容</h3><p>可以换个更简短的关键词，例如“极限”“导数”“级数”或“反例”。</p></div>
          ) : results.map((card) => {
            const resultChapter = chapters.find((item) => item.id === card.chapterId)!;
            return (
              <button
                type="button"
                className="search-result"
                key={card.id}
                onClick={() => { setChapterId(card.chapterId); setQuery(''); setTargetCard(card.id); }}
              >
                <span className="search-result-index">{String(resultChapter.order).padStart(2, '0')}</span>
                <span><strong>{card.title}</strong><small>{resultChapter.title} · {card.kind}</small></span>
                <ArrowUpRight size={19} />
              </button>
            );
          })}
        </section>
      ) : (
        <div className="knowledge-layout" ref={layoutRef}>
          <nav className="chapter-index" aria-label="知识章节" onMouseLeave={() => setPreviewChapter(null)} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setPreviewChapter(null); }}>
            {chapters.map((item) => {
              const isPreview = previewChapter === item.id;
              return (
                <div className="chapter-index-item" key={item.id}>
                  <button
                    type="button"
                    className={item.id === chapter.id ? 'is-active' : ''}
                    aria-current={item.id === chapter.id ? 'page' : undefined}
                    aria-expanded={isPreview}
                    onClick={() => handleSelectChapter(item.id)}
                    onMouseEnter={() => setPreviewChapter(item.id)}
                    onFocus={() => setPreviewChapter(item.id)}
                    style={{ '--chapter-color': item.color } as CSSProperties}
                  >
                    <span>{String(item.order).padStart(2, '0')}</span>
                    <strong>{item.shortTitle}</strong>
                    <small>{cardsByChapter.get(item.id)?.length ?? 0} 张</small>
                    <ChevronDown size={13} className="chapter-chevron" aria-hidden="true" />
                  </button>
                  <div className={`chapter-topics ${isPreview ? 'is-open' : ''}`} aria-hidden={!isPreview}>
                    <div className="chapter-topics-inner">
                      <p>{item.subtitle}</p>
                      <ul>{item.topics.map((topic) => <li key={topic}>{topic}</li>)}</ul>
                    </div>
                  </div>
                </div>
              );
            })}
          </nav>
          <div className="chapter-content" key={chapter.id}>
            <header className="chapter-header" style={{ '--chapter-color': chapter.color } as CSSProperties}>
              <div className="chapter-number">{String(chapter.order).padStart(2, '0')}</div>
              <div>
                <div className="chapter-header-top">
                  <p>{chapter.subtitle}</p>
                  <div className="chapter-header-actions">
                    <span className="chapter-reviewed-count">
                      已复习 {cards.filter((card) => reviewedIds.includes(card.id)).length} / {cards.length}
                    </span>
                    {onOpenChapterQuestions && (
                      <button type="button" className="button button-quiet chapter-practice-btn" onClick={() => onOpenChapterQuestions(chapter.id)}>
                        <BookOpenCheck size={15} />去本章刷题
                      </button>
                    )}
                  </div>
                </div>
                <h2>{chapter.title}</h2>
                <p className="chapter-summary">{chapter.summary}</p>
              </div>
            </header>
            <div className="chapter-questions">
              <strong>带着问题读本章</strong>
              <ol>{chapter.questions.map((question) => <li key={question}>{question}</li>)}</ol>
            </div>
            <nav className="chapter-quick-jump" aria-label="本章知识点直达">
              <span>快速定位</span>
              <div>
                {cards.map((card, index) => (
                  <button
                    key={card.id}
                    type="button"
                    className={reviewedIds.includes(card.id) ? 'is-reviewed' : ''}
                    onClick={() => scrollToCard(card.id)}
                  >
                    <span>{index + 1}.</span>
                    {card.title}
                  </button>
                ))}
              </div>
            </nav>
            {cards.map((card) => (
              <KnowledgeArticle
                key={card.id}
                card={card}
                reviewed={reviewedIds.includes(card.id)}
                onToggleReviewed={toggleReviewed}
                onAddNote={onAddNote}
                onOpenLab={onOpenLab}
              />
            ))}
          </div>
        </div>
      )}
      {showBackTop && (
        <button
          type="button"
          className="back-to-top"
          aria-label="回到顶部"
          onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })}
        >
          <ArrowUp size={16} />
          <span>回到顶部</span>
        </button>
      )}
    </div>
  );
}
