import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { ArrowRight, BookOpenCheck, Check, CheckCircle2, Download, Edit3, FileQuestion, Filter, Lightbulb, Link2, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import { chapters, chapterById } from '../data/chapters';
import type { NoteRequest, QuestionDifficulty, QuestionDraft, QuestionEntry, QuestionStatus, QuestionType } from '../types';
import { exportQuestions, loadQuestions, parseImportedQuestions, saveQuestions } from '../lib/questionStorage';
import { isAnswerCorrect } from '../lib/answerCheck';
import { loadEntries } from '../lib/storage';
import { Notice } from './Controls';
import { RichText } from './RichText';

interface QuestionBankProps {
  initialQuestionId: string | null;
  onAddNote: (request: NoteRequest) => void;
  onOpenNote: (noteId: string) => void;
  onQuestionSelect: (questionId: string) => void;
}

type StatusFilter = 'all' | QuestionStatus;
type DifficultyFilter = 'all' | QuestionDifficulty;
type CheckResult = 'correct' | 'incorrect' | null;

const statusLabels: Record<QuestionStatus, string> = { unseen: '未练习', review: '待复习', mastered: '已掌握' };
const difficultyLabels: QuestionDifficulty[] = ['基础', '中等', '提高'];
const newDraft = (): QuestionDraft => ({
  title: '', chapterId: 'limits', topic: '', type: 'choice', stem: '',
  options: ['', '', '', ''], answer: 'A', explanation: '', hint: '',
  difficulty: '基础', source: '', status: 'unseen', answerCheck: 'manual', acceptedAnswers: [],
});

export function QuestionBank({ initialQuestionId, onAddNote, onOpenNote, onQuestionSelect }: QuestionBankProps) {
  const [questions, setQuestions] = useState<QuestionEntry[]>(loadQuestions);
  const [selectedId, setSelectedId] = useState<string | null>(initialQuestionId);
  const [query, setQuery] = useState('');
  const [chapterFilter, setChapterFilter] = useState('all');
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [choice, setChoice] = useState('');
  const [response, setResponse] = useState('');
  const [hintOpen, setHintOpen] = useState(false);
  const [answerOpen, setAnswerOpen] = useState(false);
  const [result, setResult] = useState<CheckResult>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<QuestionDraft>(newDraft);
  const [toast, setToast] = useState('');
  const [storageOk, setStorageOk] = useState(true);
  const [notes] = useState(loadEntries);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => { setStorageOk(saveQuestions(questions)); }, [questions]);
  useEffect(() => {
    if (!initialQuestionId || initialQuestionId === selectedId) return;
    setSelectedId(initialQuestionId);
    setQuery('');
    setChapterFilter('all');
    setDifficultyFilter('all');
    setStatusFilter('all');
  }, [initialQuestionId]);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 3000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return questions.filter((entry) => {
      if (chapterFilter !== 'all' && entry.chapterId !== chapterFilter) return false;
      if (difficultyFilter !== 'all' && entry.difficulty !== difficultyFilter) return false;
      if (statusFilter !== 'all' && entry.status !== statusFilter) return false;
      return !normalized || [entry.title, entry.stem, entry.topic, entry.explanation].join(' ').toLowerCase().includes(normalized);
    }).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [questions, query, chapterFilter, difficultyFilter, statusFilter]);
  const selectedInFilter = filtered.find((entry) => entry.id === selectedId) ?? filtered[0] ?? null;
  const activeQuestion = questions.find((entry) => entry.id === selectedId) ?? null;
  const selected = answerOpen && activeQuestion ? activeQuestion : selectedInFilter;
  const linkedNotes = selected ? notes.filter((note) => note.questionId === selected.id) : [];
  const exactShort = selected?.type === 'short' && selected.answerCheck === 'exact';
  useEffect(() => {
    setChoice('');
    setResponse('');
    setHintOpen(false);
    setAnswerOpen(false);
    setResult(null);
  }, [selected?.id]);

  useEffect(() => {
    if (selected && selectedId) onQuestionSelect(selected.id);
  }, [selected?.id]);

  const markStatus = (status: QuestionStatus) => {
    if (!selected) return;
    setQuestions((current) => current.map((entry) => entry.id === selected.id ? { ...entry, status, updatedAt: new Date().toISOString() } : entry));
  };
  const checkAnswer = () => {
    if (!selected) return;
    if (!choice) { setToast('请先选择一个选项。'); return; }
    const correct = choice === selected.answer;
    setResult(correct ? 'correct' : 'incorrect');
    markStatus(correct ? 'mastered' : 'review');
    setAnswerOpen(true);
  };
  const revealAnswer = () => {
    if (!selected) return;
    if (selected.type === 'short' && !response.trim()) { setToast('先写下你的解题思路，再对照答案。'); return; }
    setAnswerOpen(true);
  };
  const checkShortAnswer = () => {
    if (!selected) return;
    if (!response.trim()) { setToast('先填写最终答案，再核对。'); return; }
    const correct = isAnswerCorrect(response, selected.answer, selected.acceptedAnswers);
    setResult(correct ? 'correct' : 'incorrect');
    markStatus(correct ? 'mastered' : 'review');
    setAnswerOpen(true);
  };
  const resetAttempt = () => {
    setChoice('');
    setResponse('');
    setHintOpen(false);
    setAnswerOpen(false);
    setResult(null);
  };
  const makeNote = () => {
    if (!selected) return;
    const error = selected.type === 'choice' && choice
      ? `我的选择：${choice}。${choice === selected.answer ? '请补充自己当时的疑点或需要复核的步骤。' : '请分析错误原因，而不是只记住正确选项。'}`
      : '请写下你的错误做法、误解或需要复核的步骤。';
    onAddNote({
      title: selected.title, chapterId: selected.chapterId, question: selected.stem,
      error, correction: selected.explanation,
      reference: `${selected.source || '题库'} · ${selected.topic}`, questionId: selected.id,
    });
  };
  const openCreate = () => {
    setDraft(newDraft());
    setEditingId(null);
    setFormOpen(true);
  };
  const openEdit = (entry: QuestionEntry) => {
    const { id: _id, createdAt: _createdAt, updatedAt: _updatedAt, ...editable } = entry;
    setDraft(editable);
    setEditingId(entry.id);
    setFormOpen(true);
  };
  const updateDraft = <K extends keyof QuestionDraft>(key: K, value: QuestionDraft[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
  };
  const updateOption = (index: number, value: string) => {
    setDraft((current) => ({ ...current, options: current.options.map((option, i) => i === index ? value : option) }));
  };
  const changeType = (type: QuestionType) => {
    setDraft((current) => ({
      ...current,
      type,
      options: type === 'choice' ? (current.options.length >= 2 ? current.options : ['', '']) : [],
      answer: type === 'choice' ? 'A' : '',
      answerCheck: type === 'short' ? (current.answerCheck ?? 'manual') : current.answerCheck,
      acceptedAnswers: current.acceptedAnswers ?? [],
    }));
  };
  const addOption = () => {
    if (draft.options.length >= 6) { setToast('最多支持 6 个选项。'); return; }
    setDraft((current) => ({ ...current, options: [...current.options, ''] }));
  };
  const removeOption = (index: number) => {
    if (draft.options.length <= 2) { setToast('选择题至少需要两个选项。'); return; }
    setDraft((current) => {
      const answerIndex = current.answer.charCodeAt(0) - 65;
      const nextAnswerIndex = answerIndex === index ? 0 : answerIndex > index ? answerIndex - 1 : answerIndex;
      return {
        ...current,
        options: current.options.filter((_, i) => i !== index),
        answer: String.fromCharCode(65 + nextAnswerIndex),
      };
    });
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    let options = draft.type === 'choice' ? draft.options.map((option) => option.trim()) : [];
    if (draft.type === 'choice') {
      let last = -1;
      for (let index = options.length - 1; index >= 0; index -= 1) { if (options[index]) { last = index; break; } }
      options = options.slice(0, last + 1);
      if (options.length < 2 || options.some((option) => !option)) { setToast('请填写连续且非空的选项，不能跳过中间选项。'); return; }
      if (options.length > 0 && String.fromCharCode(64 + options.length) < draft.answer) { setToast('正确答案必须是已填写的选项之一。'); return; }
    }
    if (!draft.stem.trim() || !draft.explanation.trim()) { setToast('题干和解析不能为空。'); return; }
    if (!draft.answer.trim()) { setToast('请填写参考答案。'); return; }
    const acceptedAnswers = draft.type === 'short' && draft.answerCheck === 'exact'
      ? (draft.acceptedAnswers ?? []).map((item) => item.trim()).filter(Boolean)
      : [];
    const normalizedDraft = {
      ...draft,
      answerCheck: draft.type === 'short' ? (draft.answerCheck ?? 'manual') : undefined,
      acceptedAnswers,
    } as QuestionDraft;
    const now = new Date().toISOString();
    if (editingId) {
      setQuestions((current) => current.map((entry) => entry.id === editingId ? { ...entry, ...normalizedDraft, options, updatedAt: now } : entry));
      setSelectedId(editingId);
      setToast('题目已更新');
    } else {
      const id = globalThis.crypto?.randomUUID?.() ?? `question-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      setQuestions((current) => [{ ...normalizedDraft, options, id, createdAt: now, updatedAt: now }, ...current]);
      setSelectedId(id);
      setQuery('');
      setChapterFilter('all');
      setDifficultyFilter('all');
      setStatusFilter('all');
      setToast('题目已保存');
    }
    setFormOpen(false);
  };
  const remove = (entry: QuestionEntry) => {
    if (!window.confirm(`确定删除“${entry.title}”吗？已关联的纠错记录不会被删除。`)) return;
    setQuestions((current) => current.filter((item) => item.id !== entry.id));
    setSelectedId(null);
    setToast('题目已删除，关联纠错记录仍保留');
  };
  const importFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      if (file.size > 2 * 1024 * 1024) throw new Error('文件超过 2 MB，请拆分后再导入。');
      const imported = parseImportedQuestions(await file.text());
      setQuestions((current) => [...new Map([...current, ...imported].map((entry) => [entry.id, entry])).values()]);
      setSelectedId(imported[0]?.id ?? null);
      setQuery('');
      setChapterFilter('all');
      setDifficultyFilter('all');
      setStatusFilter('all');
      setToast(`已合并 ${imported.length} 道题目`);
    } catch (error) {
      setToast(error instanceof Error ? error.message : '导入失败，请检查文件。');
    }
  };

  return (
    <div className="question-view view-enter">
      <header className="page-intro notebook-intro">
        <div>
          <p className="section-kicker"><BookOpenCheck size={16} />练习题库</p>
          <h1>先自己动手推一遍，<br />再核对条件与解析。</h1>
          <p>所有题目和作答进度都保存在本地。做完一题后，可以把易错步骤一键转存到纠错本，后续还能随时从纠错记录跳回原题复习。</p>
        </div>
        <div className="notebook-actions">
          <button type="button" className="button button-primary" onClick={openCreate}><Plus size={17} />新建题目</button>
          <button type="button" className="button button-outline" onClick={() => fileInput.current?.click()}><Upload size={16} />导入</button>
          <button type="button" className="button button-outline" onClick={() => exportQuestions(questions)} disabled={questions.length === 0}><Download size={16} />导出</button>
          <input ref={fileInput} type="file" accept="application/json,.json" onChange={importFile} hidden />
        </div>
      </header>
      {!storageOk && <Notice tone="warning">当前浏览器禁用了本地存储，刷新后改动可能会丢失，请先点击右上角导出备份。</Notice>}
      <div className="notebook-summary">
        <span><strong>{questions.length}</strong> 道题目</span>
        <span><strong>{questions.filter((entry) => entry.status === 'mastered').length}</strong> 道已掌握</span>
        <span><strong>{questions.filter((entry) => entry.status === 'review').length}</strong> 道待复习</span>
        <span className="local-only"><FileQuestion size={15} />题库与纠错本分别独立导出备份</span>
      </div>
      <div className="notebook-toolbar">
        <div className="search-field notebook-search"><Search size={17} /><input aria-label="搜索题库" placeholder="搜索题干、知识点或解析" value={query} onChange={(event) => setQuery(event.target.value)} /></div>
        <div className="filter-group"><Filter size={16} aria-hidden="true" />
          <select aria-label="题库章节筛选" value={chapterFilter} onChange={(event) => setChapterFilter(event.target.value)}><option value="all">全部章节</option>{chapters.map((chapter) => <option key={chapter.id} value={chapter.id}>{chapter.shortTitle}</option>)}</select>
          <select aria-label="难度筛选" value={difficultyFilter} onChange={(event) => setDifficultyFilter(event.target.value as DifficultyFilter)}><option value="all">全部难度</option>{difficultyLabels.map((difficulty) => <option key={difficulty}>{difficulty}</option>)}</select>
          <select aria-label="练习状态筛选" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}><option value="all">全部状态</option>{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
        </div>
      </div>
      <div className="notebook-layout question-layout">
        <section className="entry-list question-list" aria-label="题目列表">
          {filtered.length === 0 ? (
            <div className="empty-state"><FileQuestion size={28} /><h3>{questions.length === 0 ? '题库还是空的' : '没有匹配的题目'}</h3><p>{questions.length === 0 ? '添加一道自己的题，开始建立个人题库。' : '调整搜索词或筛选条件后再试。'}</p>{questions.length === 0 && <button type="button" className="button button-primary" onClick={openCreate}>新建第一道题</button>}</div>
          ) : filtered.map((entry, index) => (
            <button type="button" key={entry.id} className={`entry-list-item ${selected?.id === entry.id ? 'is-active' : ''}`} onClick={() => setSelectedId(entry.id)}>
              <span className="entry-kind"><FileQuestion size={15} />{String(index + 1).padStart(2, '0')} · {entry.type === 'choice' ? '选择题' : entry.answerCheck === 'exact' ? '简答 · 自动核对' : '简答题'}</span>
              <span className={`difficulty difficulty-${entry.difficulty}`}>{entry.difficulty}</span>
              <strong>{entry.title}</strong>
              <small>{chapterById.get(entry.chapterId)?.shortTitle ?? '未分类'} · {statusLabels[entry.status]}</small>
              {notes.some((note) => note.questionId === entry.id) && <span className="question-linked"><Link2 size={12} />已关联纠错</span>}
            </button>
          ))}
        </section>
        <section className="entry-detail question-workspace">
          {selected ? (
            <article>
              <header className="entry-detail-header">
                <div><p>{chapterById.get(selected.chapterId)?.title} · {selected.topic}</p><h2>{selected.title}</h2></div>
                <div className="entry-detail-actions"><button type="button" className="icon-button" aria-label="编辑题目" onClick={() => openEdit(selected)}><Edit3 size={18} /></button><button type="button" className="icon-button danger" aria-label="删除题目" onClick={() => remove(selected)}><Trash2 size={18} /></button></div>
              </header>
              <div className="question-meta">
                <span>{selected.type === 'choice' ? '选择题' : exactShort ? '简答 · 自动核对' : '简答题'}</span><span>{selected.difficulty}</span><span>{selected.source || '个人题目'}</span>
                <div className="question-status"><button type="button" className={selected.status === 'mastered' ? 'is-active' : ''} onClick={() => markStatus('mastered')}><CheckCircle2 size={14} />已掌握</button><button type="button" className={selected.status === 'review' ? 'is-active' : ''} onClick={() => markStatus('review')}>待复习</button></div>
              </div>
              <section className="question-stem" aria-label="题干"><RichText text={selected.stem} /></section>
              {selected.type === 'choice' ? (
                <fieldset className="answer-options">
                  <legend>选择一个答案</legend>
                  {selected.options.map((option, index) => {
                    const letter = String.fromCharCode(65 + index);
                    return <label key={letter} className={`answer-option ${choice === letter ? 'is-selected' : ''} ${answerOpen && letter === selected.answer ? 'is-answer' : ''}`}><input type="radio" name={`answer-${selected.id}`} value={letter} checked={choice === letter} disabled={answerOpen} onChange={() => { setChoice(letter); setResult(null); }} /><span className="option-letter">{letter}</span><span><RichText text={option} /></span>{answerOpen && letter === selected.answer && <Check size={16} />}</label>;
                  })}
                </fieldset>
              ) : (
                <label className="response-field"><span>{exactShort ? '我的答案' : '我的解题思路'}</span><textarea rows={exactShort ? 3 : 5} value={response} onChange={(event) => setResponse(event.target.value)} disabled={answerOpen} placeholder={exactShort ? '只填最终结果即可，支持小数、分数或 LaTeX，例如 0.5、1/2 或 \\frac{1}{2}。' : '先试着写出所用定义、需要检查的条件和关键推导步骤，再点击“对照答案”自检。'} /></label>
              )}
              <div className="question-actions">
                {selected.type === 'choice' ? <button type="button" className="button button-primary" disabled={answerOpen} onClick={checkAnswer}>核对答案</button> : exactShort ? <button type="button" className="button button-primary" disabled={answerOpen} onClick={checkShortAnswer}>核对答案</button> : <button type="button" className="button button-primary" disabled={answerOpen} onClick={revealAnswer}>对照答案</button>}
                <button type="button" className="button button-outline" onClick={() => setHintOpen((open) => !open)} aria-expanded={hintOpen}><Lightbulb size={16} />{hintOpen ? '收起提示' : '查看提示'}</button>
                {!answerOpen && <button type="button" className="button button-outline" onClick={() => { setAnswerOpen(true); }}>直接看解析</button>}
                {answerOpen && <button type="button" className="button button-outline" onClick={resetAttempt}>再做一次</button>}
              </div>
              {hintOpen && <Notice>提示：{selected.hint || '先回到题目给出的定义与条件，再决定使用哪种方法。'}</Notice>}
              {result && <Notice tone={result === 'correct' ? 'success' : 'warning'}>{result === 'correct' ? '回答正确，系统已自动标记为“已掌握”。' : exactShort ? '答案不一致，已标记为“待复习”。请对照下方参考答案检查化简或符号细节。' : '这个选项不正确，已标记为“待复习”。请结合下方解析找出卡点。'}</Notice>}
              {answerOpen && (
                <section className="answer-review">
                  <div className="answer-key"><span>参考答案</span><strong>{selected.type === 'choice' ? selected.answer : <RichText text={selected.answer} />}</strong></div>
                  <h3>解析与依据</h3><p><RichText text={selected.explanation} /></p>
                  {selected.type === 'short' && !exactShort && <div className="self-check"><span>对照上方解析检查你的关键步骤与条件是否完整：</span><button type="button" onClick={() => markStatus('mastered')}><CheckCircle2 size={15} />我已答对</button><button type="button" onClick={() => markStatus('review')}>仍需复习</button></div>}
                  <button type="button" className="button button-primary" onClick={makeNote}><Plus size={16} />把这道题记入纠错本</button>
                </section>
              )}
              <section className="question-links">
                <h3><Link2 size={17} />关联纠错记录 <span>{linkedNotes.length}</span></h3>
                {linkedNotes.length === 0 ? <p>还没有关联记录。核对解析后，可以点击上方按钮把本题一键转入纠错本。</p> : (
                  <ul>{linkedNotes.map((note) => <li key={note.id}><button type="button" onClick={() => onOpenNote(note.id)}><span>{note.kind === 'ai' ? 'AI 纠错' : '普通错题'}</span><strong>{note.title}</strong><ArrowRight size={16} /></button></li>)}</ul>
                )}
              </section>
              <footer className="entry-timestamp">最后更新：{new Date(selected.updatedAt).toLocaleString('zh-CN')}</footer>
            </article>
          ) : <div className="empty-state"><FileQuestion size={28} /><h3>选择一道题开始练习</h3><p>从左侧题目列表选择，或新建一道自己的题。</p></div>}
        </section>
      </div>

      {formOpen && (
        <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setFormOpen(false); }}>
          <section className="note-dialog question-dialog" role="dialog" aria-modal="true" aria-labelledby="question-dialog-title">
            <header><div><p>{editingId ? '编辑题目' : '新建题目'}</p><h2 id="question-dialog-title">把题目与依据一起保存</h2></div><button type="button" className="icon-button" aria-label="关闭题目编辑" onClick={() => setFormOpen(false)}><X size={20} /></button></header>
            <form onSubmit={submit}>
              <div className="segmented-field"><span className="form-label">题目类型</span><div className="segmented-control"><button type="button" className={draft.type === 'choice' ? 'is-active' : ''} onClick={() => changeType('choice')}>选择题</button><button type="button" className={draft.type === 'short' ? 'is-active' : ''} onClick={() => changeType('short')}>简答题</button></div></div>
              <div className="form-grid">
                <label className="form-field full"><span>题目标题 *</span><input required maxLength={100} value={draft.title} onChange={(event) => updateDraft('title', event.target.value)} placeholder="例如：重极限的路径反例" /></label>
                <label className="form-field"><span>所属章节</span><select aria-label="所属章节" value={draft.chapterId} onChange={(event) => updateDraft('chapterId', event.target.value)}>{chapters.map((chapter) => <option key={chapter.id} value={chapter.id}>{chapter.title}</option>)}</select></label>
                <label className="form-field"><span>知识点</span><input required value={draft.topic} onChange={(event) => updateDraft('topic', event.target.value)} placeholder="例如：多元极限" /></label>
                <label className="form-field"><span>难度</span><select aria-label="难度" value={draft.difficulty} onChange={(event) => updateDraft('difficulty', event.target.value as QuestionDifficulty)}>{difficultyLabels.map((difficulty) => <option key={difficulty}>{difficulty}</option>)}</select></label>
                <label className="form-field"><span>来源</span><input value={draft.source} onChange={(event) => updateDraft('source', event.target.value)} placeholder="例如：教材第五章习题" /></label>
                <label className="form-field full"><span>题干 *</span><textarea required rows={4} value={draft.stem} onChange={(event) => updateDraft('stem', event.target.value)} placeholder="支持用 $...$ 包裹行内公式" /></label>
                {draft.type === 'choice' ? (
                  <div className="form-field full option-editor"><span>选项与正确答案</span>
                    {draft.options.map((option, index) => <div className="option-editor-row" key={index}><label><span className="option-letter">{String.fromCharCode(65 + index)}</span><input required={index < 2} value={option} onChange={(event) => updateOption(index, event.target.value)} aria-label={`选项 ${String.fromCharCode(65 + index)}`} placeholder={`选项 ${String.fromCharCode(65 + index)}`} /></label><button type="button" className="icon-button" aria-label={`删除选项 ${String.fromCharCode(65 + index)}`} onClick={() => removeOption(index)}><X size={15} /></button></div>)}
                    <button type="button" className="button button-outline" onClick={addOption}><Plus size={14} />添加选项</button>
                    <label className="answer-select"><span>正确选项</span><select aria-label="正确选项" value={draft.answer} onChange={(event) => updateDraft('answer', event.target.value)}>{draft.options.map((_, index) => <option key={index} value={String.fromCharCode(65 + index)}>{String.fromCharCode(65 + index)}</option>)}</select></label>
                  </div>
                ) : (
                  <>
                    <label className="form-field full"><span>判定方式</span><select aria-label="简答判定方式" value={draft.answerCheck ?? 'manual'} onChange={(event) => updateDraft('answerCheck', event.target.value as 'manual' | 'exact')}><option value="manual">自评（证明、推导或开放过程题）</option><option value="exact">自动核对（数值、区间或固定文本）</option></select></label>
                    <label className="form-field full"><span>参考答案 *</span><textarea required rows={3} value={draft.answer} onChange={(event) => updateDraft('answer', event.target.value)} /></label>
                    {draft.answerCheck === 'exact' && <label className="form-field full"><span>其他可接受写法（每行一个）</span><textarea rows={3} value={(draft.acceptedAnswers ?? []).join('\n')} onChange={(event) => updateDraft('acceptedAnswers', event.target.value.split('\n'))} placeholder={'例如：0.5\n\\frac{1}{2}'} /></label>}
                  </>
                )}
                <label className="form-field full"><span>解析与依据 *</span><textarea required rows={4} value={draft.explanation} onChange={(event) => updateDraft('explanation', event.target.value)} placeholder="写清关键步骤、定理条件与结论，而不是只给答案" /></label>
                <label className="form-field full"><span>解题提示</span><textarea rows={2} value={draft.hint} onChange={(event) => updateDraft('hint', event.target.value)} placeholder="给出思考方向，但不直接泄露答案" /></label>
                <label className="form-field"><span>初始练习状态</span><select aria-label="初始练习状态" value={draft.status} onChange={(event) => updateDraft('status', event.target.value as QuestionStatus)}>{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
              </div>
              <footer><button type="button" className="button button-quiet" onClick={() => setFormOpen(false)}>取消</button><button type="submit" className="button button-primary">{editingId ? '保存修改' : '保存题目'}</button></footer>
            </form>
          </section>
        </div>
      )}
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
