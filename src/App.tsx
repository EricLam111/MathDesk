import { useEffect, useState } from 'react';
import { BookOpen, BookOpenCheck, FlaskConical, Menu, Moon, NotebookPen, ShieldCheck, Sun, WifiOff, X } from 'lucide-react';
import type { LabId, NoteRequest, ViewId } from './types';
import { Knowledge } from './components/Knowledge';
import { Lab } from './components/Lab';
import { Notebook } from './components/Notebook';
import { QuestionBank } from './components/QuestionBank';

const THEME_STORAGE_KEY = 'mathdesk.theme.v1';
type ThemeMode = 'light' | 'dark';

function readInitialTheme(): ThemeMode {
  try {
    return window.localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

const navigation = [
  { id: 'knowledge' as const, title: '知识导航', subtitle: '12 章核心概念与易错点', icon: BookOpen },
  { id: 'lab' as const, title: '数学实验', subtitle: '调参看图，区分直觉与证明', icon: FlaskConical },
  { id: 'questions' as const, title: '练习题库', subtitle: '独立作答，关联纠错记录', icon: BookOpenCheck },
  { id: 'notebook' as const, title: '纠错本', subtitle: '复盘错因与 AI 对话核查', icon: NotebookPen },
];

export default function App() {
  const [view, setView] = useState<ViewId>('knowledge');
  const [activeLab, setActiveLab] = useState<LabId>('epsilon');
  const [theme, setTheme] = useState<ThemeMode>(readInitialTheme);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [noteRequest, setNoteRequest] = useState<(NoteRequest & { requestId: number }) | null>(null);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [selectedQuestionId, setSelectedQuestionId] = useState<string | null>(null);
  const [knowledgeChapterTarget, setKnowledgeChapterTarget] = useState<{ chapterId: string; requestId: number } | null>(null);
  const [questionChapterTarget, setQuestionChapterTarget] = useState<{ chapterId: string; requestId: number } | null>(null);
  const currentNavigation = navigation.find((item) => item.id === view)!;

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage quota / private mode failures.
    }
  }, [theme]);

  const changeView = (next: ViewId) => {
    setView(next);
    setMobileOpen(false);
    if (next !== view) window.scrollTo({ top: 0, behavior: 'instant' });
  };
  const addNote = (request: NoteRequest) => {
    setSelectedNoteId(null);
    setNoteRequest({ ...request, requestId: Date.now() });
    changeView('notebook');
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
    setSelectedQuestionId(null);
    setQuestionChapterTarget({ chapterId, requestId: Date.now() });
    changeView('questions');
  };
  const openKnowledgeChapter = (chapterId: string) => {
    setKnowledgeChapterTarget({ chapterId, requestId: Date.now() });
    changeView('knowledge');
  };
  const openLab = (lab: LabId) => {
    setActiveLab(lab);
    changeView('lab');
  };

  return (
    <>
      <a className="skip-link" href="#main-content">跳至主要内容</a>
      <div className="app-shell">
        {mobileOpen && <button type="button" className="sidebar-backdrop" aria-label="关闭导航" onClick={() => setMobileOpen(false)} />}
        <aside className={`app-sidebar ${mobileOpen ? 'is-open' : ''}`}>
          <button type="button" className="brand" onClick={() => changeView('knowledge')} aria-label="MathDesk 首页">
            <svg viewBox="0 0 44 44" aria-hidden="true">
              <path d="M7 35V8M7 35h30" />
              <path d="M10 29c7 0 7-17 14-17s5 17 12 12" />
              <circle cx="24" cy="12" r="2.5" />
            </svg>
            <span><strong>MathDesk</strong><small>高等数学学习工作台</small></span>
          </button>
          <div className="sidebar-edition">C4 · 1.1</div>
          <nav className="side-nav" aria-label="主导航">
            {navigation.map((item) => {
              const Icon = item.icon;
              return (
                <button type="button" key={item.id} className={view === item.id ? 'is-active' : ''} aria-current={view === item.id ? 'page' : undefined} onClick={() => changeView(item.id)}>
                  <Icon size={20} /><span><strong>{item.title}</strong><small>{item.subtitle}</small></span>
                </button>
              );
            })}
          </nav>
          <div className="sidebar-principle">
            <ShieldCheck size={20} />
            <p>图像帮你建立直觉，<br /><span>证明必须回到定义与条件。</span></p>
          </div>
          <footer className="sidebar-footer"><WifiOff size={16} /><div><strong>离线本地保存</strong><span>无需登录 · 支持 JSON 备份</span></div></footer>
        </aside>
        <main className="app-main">
          <header className="app-topbar">
            <button type="button" className="mobile-menu icon-button" aria-label={mobileOpen ? '关闭导航' : '打开导航'} onClick={() => setMobileOpen((open) => !open)}>{mobileOpen ? <X size={20} /> : <Menu size={20} />}</button>
            <p><span>MathDesk</span><i>/</i>{currentNavigation.title}</p>
            <div className="topbar-tools">
              <button
                type="button"
                className="theme-toggle"
                aria-label={theme === 'dark' ? '切换浅色模式' : '切换夜间模式'}
                aria-pressed={theme === 'dark'}
                onClick={() => setTheme((current) => current === 'dark' ? 'light' : 'dark')}
              >
                {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
                <span>{theme === 'dark' ? '浅色' : '夜间'}</span>
              </button>
              <div className="runtime-badge"><span />本地运行</div>
            </div>
          </header>
          <div className="workspace" id="main-content" tabIndex={-1}>
            {view === 'knowledge' && <Knowledge onAddNote={addNote} onOpenLab={openLab} chapterTarget={knowledgeChapterTarget} onOpenChapterQuestions={openChapterQuestions} />}
            {view === 'lab' && <Lab activeLab={activeLab} onLabChange={setActiveLab} onAddNote={addNote} />}
            {view === 'questions' && <QuestionBank initialQuestionId={selectedQuestionId} chapterTarget={questionChapterTarget} onOpenKnowledgeChapter={openKnowledgeChapter} onAddNote={addNote} onOpenNote={openNote} onQuestionSelect={setSelectedQuestionId} />}
            {view === 'notebook' && <Notebook initialEntryId={selectedNoteId} onOpenQuestion={openQuestion} noteRequest={noteRequest} onRequestHandled={() => setNoteRequest(null)} />}
          </div>
        </main>
      </div>
    </>
  );
}
