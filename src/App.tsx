import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  BookOpenCheck,
  Bot,
  FlaskConical,
  Globe2,
  Menu,
  Moon,
  NotebookPen,
  PenTool,
  ShieldCheck,
  Sun,
  WifiOff,
  X,
} from 'lucide-react';
import type { LabId, NoteRequest, TutorRequest, ViewId } from './types';
import { chapters } from './data/chapters';
import { knowledgeCards } from './data/knowledge';
import { getUniversityByChapterId, getUniversityById, UNIVERSITY_NODES } from './data/universities';
import { AiTutor } from './components/AiTutor';
import { GeoDraw } from './components/GeoDraw';
import { Knowledge } from './components/Knowledge';
import { Lab } from './components/Lab';
import { Notebook } from './components/Notebook';
import { QuestionBank } from './components/QuestionBank';
import { DailyQuest, getDailySummary, type DailyQuestTab } from './daily';
import { EarthHub, type EarthDestination } from './earth/EarthHub';
import { loadDesktopSnapshot, mirrorThemeToDesktop } from './lib/persistence';
import { saveQuestions } from './lib/questionStorage';
import { saveEntries } from './lib/storage';

const THEME_STORAGE_KEY = 'mathdesk.theme.v1';
type ThemeMode = 'light' | 'dark';
type AppMode = 'earth' | 'university' | 'daily';
type UniversityViewId = Exclude<ViewId, 'daily'>;

const CARD_LAB_LINKS: Record<string, LabId> = {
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

function readInitialTheme(): ThemeMode {
  try {
    return window.localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export default function App() {
  const [mode, setMode] = useState<AppMode>('earth');
  const [activeUniversityId, setActiveUniversityId] = useState<string>(UNIVERSITY_NODES[0].id);
  const [lastEarthItemId, setLastEarthItemId] = useState<string>(UNIVERSITY_NODES[0].id);
  const [view, setView] = useState<UniversityViewId>('knowledge');
  const [dailyInitialTab, setDailyInitialTab] = useState<DailyQuestTab>('play');
  const [activeMathLab, setActiveMathLab] = useState<LabId>('epsilon');
  const [theme, setTheme] = useState<ThemeMode>(readInitialTheme);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [noteRequest, setNoteRequest] = useState<(NoteRequest & { requestId: number }) | null>(null);
  const [tutorRequest, setTutorRequest] = useState<(TutorRequest & { requestId: number }) | null>(null);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [selectedQuestionId, setSelectedQuestionId] = useState<string | null>(null);
  const [knowledgeChapterTarget, setKnowledgeChapterTarget] = useState<{ chapterId: string; requestId: number } | null>(null);
  const [questionChapterTarget, setQuestionChapterTarget] = useState<{ chapterId: string; requestId: number } | null>(null);
  const [storeRevision, setStoreRevision] = useState(0);
  const [dailyRev, setDailyRev] = useState(0);

  const activeUniversity = useMemo(() => getUniversityById(activeUniversityId), [activeUniversityId]);
  const scopedChapterIds = activeUniversity.chapterIds;
  const scopedChapters = useMemo(
    () => chapters.filter((c) => scopedChapterIds.includes(c.id)),
    [scopedChapterIds],
  );
  const scopedCards = useMemo(
    () => knowledgeCards.filter((c) => scopedChapterIds.includes(c.chapterId)),
    [scopedChapterIds],
  );
  const scopedLabIds = activeUniversity.labIds;
  const scopedLabLinksByCard = useMemo(() => {
    const allowed = new Set(scopedLabIds);
    const filtered: Record<string, string> = {};
    for (const [cardId, labId] of Object.entries(CARD_LAB_LINKS)) {
      if (allowed.has(labId)) filtered[cardId] = labId;
    }
    return filtered;
  }, [scopedLabIds]);

  const dailySummary = useMemo(() => getDailySummary(), [dailyRev, mode, view]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    mirrorThemeToDesktop(theme);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage quota / private mode failures.
    }
  }, [theme]);

  useEffect(() => {
    const api = window.mathDeskDesktop;
    if (!api?.isDesktop) return;
    let active = true;
    void loadDesktopSnapshot().then((snap) => {
      if (!active || !snap) return;
      if (Array.isArray(snap.questions) && snap.questions.length > 0) saveQuestions(snap.questions, true);
      if (Array.isArray(snap.notebook)) saveEntries(snap.notebook, true);
      if (snap.theme) setTheme(snap.theme);
      setStoreRevision((r) => r + 1);
    });
    const unsubStore = api.onStoreUpdated((snap) => {
      if (Array.isArray(snap.questions) && snap.questions.length > 0) saveQuestions(snap.questions, true);
      if (Array.isArray(snap.notebook)) saveEntries(snap.notebook, true);
      setStoreRevision((r) => r + 1);
    });
    const unsubNav = api.onNavigateView((nextView) => {
      if (nextView === 'daily') {
        setDailyInitialTab('settings');
        setLastEarthItemId('daily');
        setMode('daily');
      } else {
        setView(nextView);
        setMode('university');
      }
      window.scrollTo({ top: 0, behavior: 'instant' });
    });
    return () => {
      active = false;
      unsubStore();
      unsubNav();
    };
  }, []);

  const toggleTheme = () => setTheme((current) => (current === 'dark' ? 'light' : 'dark'));

  const handleEnterFromEarth = (dest: EarthDestination) => {
    setMobileOpen(false);
    setSelectedNoteId(null);
    setSelectedQuestionId(null);
    setQuestionChapterTarget(null);
    setNoteRequest(null);
    setTutorRequest(null);
    if (dest.kind === 'daily') {
      setDailyInitialTab('play');
      setLastEarthItemId('daily');
      setMode('daily');
      window.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }
    const uni = getUniversityById(dest.universityId);
    setActiveUniversityId(uni.id);
    setLastEarthItemId(uni.id);
    setActiveMathLab(uni.labIds[0] ?? 'epsilon');
    if (dest.kind === 'view') {
      setKnowledgeChapterTarget({ chapterId: uni.primaryChapterId, requestId: Date.now() });
      setView(dest.view);
      setMode('university');
      window.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }
    setKnowledgeChapterTarget({ chapterId: dest.chapterId, requestId: Date.now() });
    setView('knowledge');
    setMode('university');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const returnToEarth = () => {
    setMobileOpen(false);
    setDailyRev((r) => r + 1);
    setMode('earth');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const changeView = (next: UniversityViewId) => {
    setView(next);
    setMobileOpen(false);
    if (next !== view) window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const addNote = (request: NoteRequest) => {
    const safeChapterId = scopedChapterIds.includes(request.chapterId)
      ? request.chapterId
      : activeUniversity.primaryChapterId;
    setSelectedNoteId(null);
    setNoteRequest({ ...request, chapterId: safeChapterId, requestId: Date.now() });
    changeView('notebook');
  };

  const addNoteFromDaily = (request: NoteRequest) => {
    const targetUni = getUniversityByChapterId(request.chapterId);
    setActiveUniversityId(targetUni.id);
    setLastEarthItemId(targetUni.id);
    setActiveMathLab(targetUni.labIds[0] ?? 'epsilon');
    setSelectedNoteId(null);
    setNoteRequest({ ...request, requestId: Date.now() });
    setView('notebook');
    setMode('university');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const askTutor = (request: TutorRequest) => {
    const safeChapterId = request.chapterId && scopedChapterIds.includes(request.chapterId)
      ? request.chapterId
      : activeUniversity.primaryChapterId;
    setTutorRequest({ ...request, chapterId: safeChapterId, requestId: Date.now() });
    changeView('tutor');
  };

  const openNote = (noteId: string) => {
    setSelectedNoteId(noteId);
    setNoteRequest(null);
    changeView('notebook');
  };

  const openQuestion = (questionId: string) => {
    setSelectedQuestionId(questionId);
    setQuestionChapterTarget(null);
    changeView('questions');
  };

  const openChapterQuestions = (chapterId: string) => {
    const targetChapter = scopedChapterIds.includes(chapterId) ? chapterId : activeUniversity.primaryChapterId;
    setSelectedQuestionId(null);
    setQuestionChapterTarget({ chapterId: targetChapter, requestId: Date.now() });
    changeView('questions');
  };

  const openKnowledgeChapter = (chapterId: string) => {
    const targetChapter = scopedChapterIds.includes(chapterId) ? chapterId : activeUniversity.primaryChapterId;
    setKnowledgeChapterTarget({ chapterId: targetChapter, requestId: Date.now() });
    changeView('knowledge');
  };

  const openLab = (lab: string) => {
    const targetLab = scopedLabIds.includes(lab as LabId) ? (lab as LabId) : (scopedLabIds[0] ?? 'epsilon');
    setActiveMathLab(targetLab);
    changeView('lab');
  };

  if (mode === 'earth') {
    return (
      <EarthHub
        dark={theme === 'dark'}
        onToggleTheme={toggleTheme}
        dailySummary={dailySummary}
        onEnter={handleEnterFromEarth}
        initialItemId={lastEarthItemId}
      />
    );
  }

  if (mode === 'daily') {
    return (
      <>
        <a className="skip-link" href="#main-content">跳至主要内容</a>
        <div className="app-shell is-daily-standalone screen-enter">
          <main className="app-main">
            <header className="app-topbar">
              <p>
                <span>MathDesk</span>
                <i>/</i>
                <span>北极观测站</span>
                <i>/</i>
                每日挑战
              </p>
              <div className="topbar-tools">
                <button type="button" className="return-earth-btn" onClick={returnToEarth}>
                  <Globe2 size={14} />
                  <span>返回地球 · 切换名校</span>
                </button>
                <button
                  type="button"
                  className="theme-toggle"
                  aria-label={theme === 'dark' ? '切换浅色模式' : '切换夜间模式'}
                  aria-pressed={theme === 'dark'}
                  onClick={toggleTheme}
                >
                  {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
                  <span>{theme === 'dark' ? '浅色' : '夜间'}</span>
                </button>
                <div className="runtime-badge">
                  <span />
                  离线工作台
                </div>
              </div>
            </header>
            <div className="workspace" id="main-content" tabIndex={-1}>
              <DailyQuest
                onSendToNotebook={addNoteFromDaily}
                initialTab={dailyInitialTab}
              />
            </div>
          </main>
        </div>
      </>
    );
  }

  const navigation = [
    { id: 'knowledge' as const, title: '知识导航', subtitle: `${scopedChapters.length} 章 ${scopedCards.length} 卡 · 名校教法 · 2D/3D 动画`, icon: BookOpen },
    { id: 'lab' as const, title: '数学实验', subtitle: `${activeUniversity.shortName} 专属交互实验`, icon: FlaskConical },
    { id: 'geodraw' as const, title: '自由绘图', subtitle: '类 GeoGebra 2D/3D 绘图与微积分', icon: PenTool },
    { id: 'questions' as const, title: '练习题库', subtitle: `${scopedChapters.length * 8} 题 · 分步推导 · 关联纠错`, icon: BookOpenCheck },
    { id: 'tutor' as const, title: 'AI 助教', subtitle: '本章离线检索 + 本地大模型 RAG', icon: Bot },
    { id: 'notebook' as const, title: '纠错本', subtitle: '本章错题复盘 · 附录二导出', icon: NotebookPen },
  ];

  const currentNavigation = navigation.find((item) => item.id === view) ?? navigation[0];

  return (
    <>
      <a className="skip-link" href="#main-content">跳至主要内容</a>
      <div className="app-shell screen-enter">
        {mobileOpen && (
          <button
            type="button"
            className="sidebar-backdrop"
            aria-label="关闭导航"
            onClick={() => setMobileOpen(false)}
          />
        )}
        <aside className={`app-sidebar ${mobileOpen ? 'is-open' : ''}`}>
          <button type="button" className="return-earth-sidebar-btn" onClick={returnToEarth}>
            <Globe2 size={16} />
            <span>返回地球 · 切换名校与章节</span>
          </button>

          <button
            type="button"
            className="brand"
            onClick={() => changeView('knowledge')}
            aria-label="MathDesk 首页"
          >
            <svg viewBox="0 0 44 44" aria-hidden="true">
              <path d="M7 35V8M7 35h30" />
              <path d="M10 29c7 0 7-17 14-17s5 17 12 12" />
              <circle cx="24" cy="12" r="2.5" />
            </svg>
            <span>
              <strong>MathDesk</strong>
              <small>{activeUniversity.university}</small>
            </span>
          </button>

          <div className="sidebar-edition">{activeUniversity.shortName} · {activeUniversity.chapterLabel}</div>

          <nav className="side-nav" aria-label="主导航">
            {navigation.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  type="button"
                  key={item.id}
                  className={view === item.id ? 'is-active' : ''}
                  aria-current={view === item.id ? 'page' : undefined}
                  onClick={() => changeView(item.id)}
                >
                  <Icon size={20} />
                  <span>
                    <strong>{item.title}</strong>
                    <small>{item.subtitle}</small>
                  </span>
                </button>
              );
            })}
          </nav>

          <div className="sidebar-principle">
            <ShieldCheck size={20} />
            <p>
              图像与动画帮你建立直觉，
              <br />
              <span>证明必须回到定义与条件。</span>
            </p>
          </div>

          <footer className="sidebar-footer">
            <WifiOff size={16} />
            <div>
              <strong>100% 离线可用</strong>
              <span>本地保存 · 支持附录二导出</span>
            </div>
          </footer>
        </aside>

        <main className="app-main">
          <header className="app-topbar">
            <button
              type="button"
              className="mobile-menu icon-button"
              aria-label={mobileOpen ? '关闭导航' : '打开导航'}
              onClick={() => setMobileOpen((open) => !open)}
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <p>
              <span>MathDesk</span>
              <i>/</i>
              <span>{activeUniversity.shortName} · {activeUniversity.chapterLabel}</span>
              <i>/</i>
              {currentNavigation.title}
            </p>
            <div className="topbar-tools">
              <button type="button" className="return-earth-btn" onClick={returnToEarth}>
                <Globe2 size={14} />
                <span>返回地球 · 切换章节</span>
              </button>
              <button
                type="button"
                className="theme-toggle"
                aria-label={theme === 'dark' ? '切换浅色模式' : '切换夜间模式'}
                aria-pressed={theme === 'dark'}
                onClick={toggleTheme}
              >
                {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
                <span>{theme === 'dark' ? '浅色' : '夜间'}</span>
              </button>
              <div className="runtime-badge">
                <span />
                离线工作台
              </div>
            </div>
          </header>

          <div className="workspace" id="main-content" tabIndex={-1}>
            {view === 'knowledge' && (
              <Knowledge
                key={`k-${activeUniversity.id}`}
                onAddNote={addNote}
                onOpenLab={openLab}
                onAskTutor={askTutor}
                chapterTarget={knowledgeChapterTarget}
                onOpenChapterQuestions={openChapterQuestions}
                chapters={scopedChapters}
                cards={scopedCards}
                labLinksByCard={scopedLabLinksByCard}
              />
            )}

            {view === 'lab' && (
              <Lab
                activeLab={activeMathLab}
                onLabChange={setActiveMathLab}
                onAddNote={addNote}
                allowedLabIds={scopedLabIds}
              />
            )}

            {view === 'geodraw' && (
              <GeoDraw onAddNote={addNote} defaultChapterId={activeUniversity.primaryChapterId} />
            )}

            {view === 'questions' && (
              <QuestionBank
                key={`q-${activeUniversity.id}-${storeRevision}`}
                initialQuestionId={selectedQuestionId}
                chapterTarget={questionChapterTarget}
                onOpenKnowledgeChapter={openKnowledgeChapter}
                onAddNote={addNote}
                onAskTutor={askTutor}
                onOpenNote={openNote}
                onQuestionSelect={setSelectedQuestionId}
                chapters={scopedChapters}
                allowedChapterIds={scopedChapterIds}
              />
            )}

            {view === 'tutor' && (
              <AiTutor
                key={`t-${activeUniversity.id}`}
                tutorRequest={tutorRequest}
                onRequestHandled={() => setTutorRequest(null)}
                onAddNote={addNote}
                onOpenKnowledgeChapter={openKnowledgeChapter}
                allowedChapterIds={scopedChapterIds}
                scopeLabel={`${activeUniversity.university} · ${activeUniversity.chapterLabel}`}
                historyStorageKey={`mathdesk.ai.history.v1.${activeUniversity.id}`}
              />
            )}

            {view === 'notebook' && (
              <Notebook
                key={`n-${activeUniversity.id}-${storeRevision}`}
                initialEntryId={selectedNoteId}
                onOpenQuestion={openQuestion}
                noteRequest={noteRequest}
                onRequestHandled={() => setNoteRequest(null)}
                chapters={scopedChapters}
                allowedChapterIds={scopedChapterIds}
              />
            )}
          </div>
        </main>
      </div>
    </>
  );
}
