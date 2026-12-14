import { useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  BookOpen,
  BookOpenCheck,
  Bot,
  Check,
  CheckCircle2,
  ChevronDown,
  FlaskConical,
  GraduationCap,
  Lightbulb,
  Plus,
  Search,
  Sparkles,
} from 'lucide-react';
import { chapters as defaultChapters } from '../data/chapters';
import { cardsByChapter as defaultCardsByChapter, knowledgeCards as defaultKnowledgeCards } from '../data/knowledge';
import { overseasCardGuides } from '../data/overseasCardGuides';
import { pedagogyByChapter } from '../data/universityPedagogy';
import type { Chapter, KnowledgeCard, NoteRequest, TutorRequest } from '../types';
import { ConceptStage } from './ConceptStage';
import { MathTex } from './MathTex';
import { RichText } from './RichText';

interface KnowledgeProps {
  onAddNote: (request: NoteRequest) => void;
  onOpenLab: (lab: string) => void;
  onAskTutor?: (request: TutorRequest) => void;
  chapterTarget?: { chapterId: string; requestId: number } | null;
  onOpenChapterQuestions?: (chapterId: string) => void;
  chapters?: Chapter[];
  cards?: KnowledgeCard[];
  labLinksByCard?: Record<string, string>;
  labLinksByChapter?: Record<string, { lab: string; label: string }>;
  reviewedStorageKey?: string;
  searchPlaceholder?: string;
}

const REVIEWED_STORAGE_KEY = 'mathdesk.knowledge.reviewed.v1';

function loadReviewedIds(storageKey: string): string[] {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

const defaultLabLinks: Record<string, string> = {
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

const THREE_D_CHAPTERS = new Set(['integral-app', 'geometry', 'multivariable', 'multiple-integral', 'field-integral']);

function KnowledgeArticle({
  card,
  order,
  reviewed,
  lab,
  autoPin,
  onToggleReviewed,
  onAddNote,
  onOpenLab,
  onAskTutor,
}: {
  card: KnowledgeCard;
  order: number;
  reviewed: boolean;
  lab?: string;
  autoPin?: boolean;
  onToggleReviewed: (cardId: string) => void;
  onAddNote: (request: NoteRequest) => void;
  onOpenLab: (lab: string) => void;
  onAskTutor?: (request: TutorRequest) => void;
}) {
  const [pinned, setPinned] = useState(Boolean(autoPin));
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
  const guide = overseasCardGuides[card.id];

  useEffect(() => {
    if (autoPin) setPinned(true);
  }, [autoPin]);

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
      className={`knowledge-article equation-card${open ? ' is-open' : ''}${pinned ? ' is-pinned' : ''}`}
      id={`card-${card.id}`}
      tabIndex={-1}
      onMouseEnter={handleMouseEnter}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      {/* Ultra-clean scannable equation face */}
      <header className="article-heading">
        <span className="card-order-pill">{String(order).padStart(2, '0')}</span>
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
                <span className="dwell-fallback-label">展开解析</span>
              </>
            ) : (
              <>
                <span>{pinned ? '收起解析' : open ? '已展开' : '固定展开'}</span>
                <ChevronDown className="detail-chevron" size={16} aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </header>

      <div className="formula-sheet equation-hero-formula">
        <MathTex tex={card.formula} display />
      </div>

      <div className="equation-gist">
        <Lightbulb size={16} aria-hidden="true" />
        <p><RichText text={card.intuition} /></p>
        <span className="equation-hover-cue">悬停 1 秒展开连线解析</span>
      </div>

      {/* 1-second hover / pinned 5-node point-to-point explanation flow */}
      <div className={`detail-drawer ${open ? 'is-open' : ''}${closingDown ? ' is-closing-down' : ''}`} id={panelId} aria-hidden={!open}>
        <div className="detail-drawer-inner">
          <div className="detail-panel">
            <p className="detail-hint">顺着下方 ① → ⑤ 连线按序读懂这条公式（鼠标停 1 秒自动展开，移开收起，点击右上角可固定）。</p>

            <ol className="p2p-flow">
              {/* Node 1: Main Idea */}
              <li className="p2p-node is-idea">
                <div className="p2p-rail" aria-hidden="true">
                  <span className="p2p-dot">1</span>
                  <span className="p2p-stem" />
                  <ArrowDown size={13} className="p2p-arrow" />
                </div>
                <div className="p2p-body">
                  <header className="p2p-node-head">
                    <strong>核心主旨</strong>
                    <span>Main Idea</span>
                  </header>
                  <div className="p2p-card">
                    {guide && (
                      <section className="overseas-guide-box" aria-label="海外名校直觉解码">
                        <header className="overseas-guide-head">
                          <span className="overseas-guide-title">
                            <GraduationCap size={15} aria-hidden="true" />
                            海外名校直觉解码
                          </span>
                          <span className="overseas-course-pill">{guide.course}</span>
                          <span className="overseas-en-term">{guide.englishTerm}</span>
                        </header>
                        <p><RichText text={guide.analogy} /></p>
                      </section>
                    )}
                    <p className="p2p-statement"><RichText text={card.statement} /></p>
                    <ul className="subtopic-row" aria-label="本节覆盖的小节">
                      {card.subtopics.map((topic) => <li key={topic}>{topic}</li>)}
                    </ul>
                  </div>
                </div>
              </li>

              {/* Node 2: Requirements & Limitations */}
              <li className="p2p-node is-limits">
                <div className="p2p-rail" aria-hidden="true">
                  <span className="p2p-dot">2</span>
                  <span className="p2p-stem" />
                  <ArrowDown size={13} className="p2p-arrow" />
                </div>
                <div className="p2p-body">
                  <header className="p2p-node-head">
                    <strong>前提要求与失效限制</strong>
                    <span>Requirements &amp; Limitations</span>
                  </header>
                  <div className="p2p-card p2p-req-lim-grid">
                    <section className="p2p-req-box" aria-labelledby={`conditions-${card.id}`}>
                      <h4 id={`conditions-${card.id}`}>✓ 必须满足的前提要求</h4>
                      <ul>
                        {card.conditions.map((condition) => (
                          <li key={condition}>
                            <Check size={15} aria-hidden="true" />
                            <span><RichText text={condition} /></span>
                          </li>
                        ))}
                      </ul>
                    </section>
                    <section className="p2p-lim-box">
                      <h4><AlertTriangle size={15} aria-hidden="true" /> 失效边界与高频陷阱</h4>
                      <p><RichText text={card.pitfall} /></p>
                    </section>
                  </div>
                </div>
              </li>

              {/* Node 3: How It Works */}
              <li className="p2p-node is-mechanism">
                <div className="p2p-rail" aria-hidden="true">
                  <span className="p2p-dot">3</span>
                  <span className="p2p-stem" />
                  <ArrowDown size={13} className="p2p-arrow" />
                </div>
                <div className="p2p-body">
                  <header className="p2p-node-head">
                    <strong>为什么成立</strong>
                    <span>How It Works</span>
                  </header>
                  <div className="p2p-card">
                    <p className="p2p-explanation"><RichText text={card.explanation} /></p>
                    <div className="detail-blocks">
                      {card.deepDive.map((block) => (
                        <section key={block.heading} className="detail-block">
                          <h4>{block.heading}</h4>
                          <ul>{block.items.map((item) => <li key={item}><RichText text={item} /></li>)}</ul>
                        </section>
                      ))}
                    </div>
                  </div>
                </div>
              </li>

              {/* Node 4: Step-by-Step Example */}
              <li className="p2p-node is-example">
                <div className="p2p-rail" aria-hidden="true">
                  <span className="p2p-dot">4</span>
                  <span className="p2p-stem" />
                  <ArrowDown size={13} className="p2p-arrow" />
                </div>
                <div className="p2p-body">
                  <header className="p2p-node-head">
                    <strong>分步例题示范</strong>
                    <span>Step-by-Step Example</span>
                  </header>
                  <div className="p2p-card">
                    <section className="detail-example">
                      <p className="example-prompt"><RichText text={card.example.prompt} /></p>
                      <ol className="example-steps">
                        {card.example.steps.map((step, index) => (
                          <li key={step}><span className="step-index">{index + 1}</span><RichText text={step} /></li>
                        ))}
                      </ol>
                      <p className="example-conclusion"><RichText text={card.example.conclusion} /></p>
                    </section>
                    <section className="detail-tips">
                      <h4><Lightbulb size={15} aria-hidden="true" />做题与考试提醒</h4>
                      <ul>{card.examTips.map((tip) => <li key={tip}><RichText text={tip} /></li>)}</ul>
                    </section>
                  </div>
                </div>
              </li>

              {/* Node 5: Self-Check & Actions */}
              <li className="p2p-node is-check">
                <div className="p2p-rail" aria-hidden="true">
                  <span className="p2p-dot">5</span>
                </div>
                <div className="p2p-body">
                  <header className="p2p-node-head">
                    <strong>随堂检验与工具联动</strong>
                    <span>Self-Check &amp; Tools</span>
                  </header>
                  <div className="p2p-card">
                    <section className="detail-selfcheck">
                      <h4><Check size={15} aria-hidden="true" />先自己想，再对答案</h4>
                      <p className="selfcheck-question"><RichText text={card.selfCheck.question} /></p>
                      <details className="selfcheck-answer">
                        <summary>想好了？展开参考答案</summary>
                        <p><RichText text={card.selfCheck.answer} /></p>
                      </details>
                    </section>
                    <footer className="article-footer">
                      <div>
                        <div className="related-list" aria-label="关联知识点">
                          {card.related.map((item) => <span key={item}>{item}</span>)}
                        </div>
                        <p className="reference">{card.reference}</p>
                      </div>
                      <div className="article-actions">
                        {onAskTutor && (
                          <button
                            type="button"
                            className="button button-quiet"
                            onClick={() => onAskTutor({
                              prompt: `请结合「${card.title}」的适用条件和常见易错点，用直观例子再讲一遍，并出一道辨析题考考我。`,
                              chapterId: card.chapterId,
                              contextTitle: card.title,
                              contextSnippet: card.statement,
                            })}
                          >
                            <Bot size={16} />向 AI 助教追问
                          </button>
                        )}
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
              </li>
            </ol>
          </div>
        </div>
      </div>
    </article>
  );
}

export function Knowledge({
  onAddNote,
  onOpenLab,
  onAskTutor,
  chapterTarget,
  onOpenChapterQuestions,
  chapters = defaultChapters,
  cards: allCards = defaultKnowledgeCards,
  labLinksByCard = defaultLabLinks,
  labLinksByChapter,
  reviewedStorageKey = REVIEWED_STORAGE_KEY,
  searchPlaceholder = '例如：可微、洛必达、Jacobian、端点……',
}: KnowledgeProps) {
  const showChapterIndex = chapters.length > 1;
  const [chapterId, setChapterId] = useState(() => (
    chapterTarget && chapters.some((c) => c.id === chapterTarget.chapterId)
      ? chapterTarget.chapterId
      : (chapters[0]?.id ?? 'limits')
  ));
  const [query, setQuery] = useState('');
  const [targetCard, setTargetCard] = useState<string | null>(null);
  const [pinnedFromSearchId, setPinnedFromSearchId] = useState<string | null>(null);
  const [previewChapter, setPreviewChapter] = useState<string | null>(null);
  const [pedagogyOpen, setPedagogyOpen] = useState(false);
  const [conceptOpen, setConceptOpen] = useState(false);
  const [reviewedIds, setReviewedIds] = useState<string[]>(() => loadReviewedIds(reviewedStorageKey));
  const [showBackTop, setShowBackTop] = useState(false);
  const layoutRef = useRef<HTMLDivElement>(null);

  const cardsByChapter = useMemo(() => {
    if (allCards === defaultKnowledgeCards) return defaultCardsByChapter;
    const map = new Map<string, KnowledgeCard[]>();
    for (const c of allCards) {
      const list = map.get(c.chapterId);
      if (list) list.push(c);
      else map.set(c.chapterId, [c]);
    }
    return map;
  }, [allCards]);

  useEffect(() => {
    try {
      window.localStorage.setItem(reviewedStorageKey, JSON.stringify(reviewedIds));
    } catch {
      // Ignore storage failures.
    }
  }, [reviewedIds, reviewedStorageKey]);

  useEffect(() => {
    if (!chapterTarget) return;
    if (!chapters.some((c) => c.id === chapterTarget.chapterId)) return;
    setChapterId(chapterTarget.chapterId);
    setPedagogyOpen(false);
    setConceptOpen(false);
    setQuery('');
  }, [chapterTarget, chapters]);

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
    setPedagogyOpen(false);
    setConceptOpen(false);
    setPinnedFromSearchId(null);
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
  const ped = pedagogyByChapter[chapter.id];
  const is3D = THREE_D_CHAPTERS.has(chapter.id);

  const results = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return [];
    return allCards.filter((card) => {
      const chapterTitle = chapters.find((item) => item.id === card.chapterId)?.title ?? '';
      const guide = overseasCardGuides[card.id];
      return [
        card.title, card.statement, card.intuition, card.explanation, card.pitfall,
        card.selfCheck.question, card.selfCheck.answer, chapterTitle,
        guide?.course ?? '', guide?.englishTerm ?? '', guide?.analogy ?? '',
        ...card.subtopics, ...card.related,
      ].join(' ').toLowerCase().includes(normalized);
    });
  }, [query, allCards, chapters]);

  return (
    <div className="knowledge-view view-enter">
      <header className="page-intro knowledge-intro">
        <div>
          <p className="section-kicker"><BookOpen size={16} />公式地图 · 悬停点对点精讲</p>
          <h1>先一眼找准公式，<br />悬停 1 秒顺线读透。</h1>
          <p>每张卡封面只留核心公式与一句话主旨，方便快速扫描定位；指针停留 1 秒（或点击固定）展开 ① 核心主旨 → ② 前提与限制 → ③ 原理解析 → ④ 分步例题 → ⑤ 自测的连线教学流。</p>
        </div>
        <div className="knowledge-search-wrap">
          <label htmlFor="knowledge-search">搜索公式、英文术语或易错点</label>
          <div className="search-field">
            <Search size={18} aria-hidden="true" />
            <input
              id="knowledge-search"
              type="search"
              placeholder={searchPlaceholder}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <span>共 {chapters.length} 章 · {allCards.length} 张公式卡片</span>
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
            const resultChapter = chapters.find((item) => item.id === card.chapterId);
            if (!resultChapter) return null;
            return (
              <button
                type="button"
                className="search-result"
                key={card.id}
                onClick={() => {
                  setChapterId(card.chapterId);
                  setQuery('');
                  setPinnedFromSearchId(card.id);
                  setTargetCard(card.id);
                }}
              >
                <span className="search-result-index">{String(resultChapter.order).padStart(2, '0')}</span>
                <span><strong>{card.title}</strong><small>{resultChapter.title} · {card.kind}</small></span>
                <ArrowUpRight size={19} />
              </button>
            );
          })}
        </section>
      ) : (
        <div className={`knowledge-layout${showChapterIndex ? '' : ' is-single-chapter'}`} ref={layoutRef}>
          {showChapterIndex && (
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
          )}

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

            <div className="chapter-drawer-strips">
              {ped && (
                <section className={`chapter-strip-card${pedagogyOpen ? ' is-open' : ''}`}>
                  <button
                    type="button"
                    className="chapter-strip-trigger"
                    aria-expanded={pedagogyOpen}
                    onClick={() => setPedagogyOpen((v) => !v)}
                  >
                    <GraduationCap size={17} aria-hidden="true" />
                    <span className="strip-badge">{ped.university}</span>
                    <strong className="strip-title">{ped.flagshipCourse}</strong>
                    <span className="strip-sub"><RichText text={ped.tagline} /></span>
                    <ChevronDown size={16} className="strip-chevron" aria-hidden="true" />
                  </button>
                  {pedagogyOpen && (
                    <div className="chapter-strip-body">
                      <section className="pedagogy-panel" aria-label="海外名校教法专栏">
                        <p className="pedagogy-body"><RichText text={ped.howTheyTeach} /></p>
                        <div className="pedagogy-insights">
                          {ped.extraInsights.map((ins) => (
                            <article key={ins.title} className="pedagogy-insight-card">
                              <h4>{ins.title}</h4>
                              <p><RichText text={ins.body} /></p>
                            </article>
                          ))}
                        </div>
                        <details className="pedagogy-seminar">
                          <summary>
                            <strong>名校课堂思考题：</strong>
                            <RichText text={ped.seminarQuestion.prompt} />
                          </summary>
                          <p><RichText text={ped.seminarQuestion.takeaway} /></p>
                        </details>
                      </section>
                      <div className="chapter-questions">
                        <strong>带着问题读本章</strong>
                        <ol>{chapter.questions.map((question) => <li key={question}>{question}</li>)}</ol>
                      </div>
                    </div>
                  )}
                </section>
              )}

              <section className={`chapter-strip-card${conceptOpen ? ' is-open' : ''}`}>
                <button
                  type="button"
                  className="chapter-strip-trigger"
                  aria-expanded={conceptOpen}
                  onClick={() => setConceptOpen((v) => !v)}
                >
                  <Sparkles size={17} aria-hidden="true" />
                  <span className="strip-badge">{is3D ? '3D 可拖拽旋转' : '2D 概念动画'}</span>
                  <strong className="strip-title">概念动画剧场 · 文字转动态几何</strong>
                  <span className="strip-sub">点击展开播放本章核心概念动画</span>
                  <ChevronDown size={16} className="strip-chevron" aria-hidden="true" />
                </button>
                {conceptOpen && (
                  <div className="chapter-strip-body">
                    <ConceptStage chapterId={chapter.id} />
                  </div>
                )}
              </section>
            </div>

            <nav className="chapter-quick-jump" aria-label="本章公式快速定位">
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

            {cards.map((card, index) => (
              <KnowledgeArticle
                key={card.id}
                card={card}
                order={index + 1}
                reviewed={reviewedIds.includes(card.id)}
                lab={labLinksByCard[card.id] ?? labLinksByChapter?.[card.chapterId]?.lab}
                autoPin={pinnedFromSearchId === card.id}
                onToggleReviewed={toggleReviewed}
                onAddNote={onAddNote}
                onOpenLab={onOpenLab}
                onAskTutor={onAskTutor}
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
