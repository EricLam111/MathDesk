import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { ArrowUpRight, Bot, CheckCircle2, Download, Edit3, FileJson, FileSpreadsheet, Filter, NotebookPen, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import { chapters as defaultChapters } from '../data/chapters';
import type { Chapter, MasteryStatus, NotebookDraft, NotebookEntry, NotebookKind, NoteRequest } from '../types';
import {
  exportAppendix2Csv,
  exportAppendix2Markdown,
  exportEntries,
  loadEntries,
  parseImportedEntries,
  saveEntries,
  type NotebookStorageOptions,
} from '../lib/storage';
import { Notice } from './Controls';
import { RichText } from './RichText';

interface NotebookProps {
  noteRequest: (NoteRequest & { requestId: number }) | null;
  onRequestHandled: () => void;
  initialEntryId: string | null;
  onOpenQuestion: (questionId: string) => void;
  chapters?: Chapter[];
  allowedChapterIds?: string[];
  storageOptions?: NotebookStorageOptions;
}

type FilterKind = 'all' | NotebookKind;

const emptyDraft = (defaultChapterId = 'limits'): NotebookDraft => ({
  kind: 'mistake', title: '', chapterId: defaultChapterId, question: '', error: '', discovery: '',
  correction: '', reference: '', prompt: '', rawResponse: '', status: 'review',
});

const statusLabels: Record<MasteryStatus, string> = { review: '待复习', learning: '理解中', mastered: '已掌握' };

export function Notebook({
  initialEntryId,
  onOpenQuestion,
  noteRequest,
  onRequestHandled,
  chapters = defaultChapters,
  allowedChapterIds,
  storageOptions,
}: NotebookProps) {
  const chapterById = useMemo(() => new Map(chapters.map((c) => [c.id, c])), [chapters]);
  const defaultChapterId = chapters[0]?.id ?? 'limits';
  const isSingleChapter = chapters.length <= 1;
  const allowedChapterSet = useMemo(
    () => (allowedChapterIds ? new Set(allowedChapterIds) : null),
    [allowedChapterIds],
  );
  const [entries, setEntries] = useState<NotebookEntry[]>(() => loadEntries(storageOptions));
  const scopedEntries = useMemo(
    () => (allowedChapterSet ? entries.filter((entry) => allowedChapterSet.has(entry.chapterId)) : entries),
    [entries, allowedChapterSet],
  );
  const [selectedId, setSelectedId] = useState<string | null>(initialEntryId);
  const [query, setQuery] = useState('');
  const [kindFilter, setKindFilter] = useState<FilterKind>('all');
  const [chapterFilter, setChapterFilter] = useState('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<NotebookDraft>(() => emptyDraft(defaultChapterId));
  const [toast, setToast] = useState('');
  const [storageOk, setStorageOk] = useState(true);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => { setStorageOk(saveEntries(entries, false, storageOptions)); }, [entries, storageOptions]);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    if (!noteRequest) return;
    const safeChapterId = chapterById.has(noteRequest.chapterId) ? noteRequest.chapterId : defaultChapterId;
    setDraft({ ...emptyDraft(defaultChapterId), ...noteRequest, chapterId: safeChapterId });
    setEditingId(null);
    setFormOpen(true);
    onRequestHandled();
  }, [noteRequest, defaultChapterId, chapterById]);
  useEffect(() => {
    if (!formOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setFormOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [formOpen]);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return scopedEntries.filter((entry) => {
      if (kindFilter !== 'all' && entry.kind !== kindFilter) return false;
      if (chapterFilter !== 'all' && entry.chapterId !== chapterFilter) return false;
      if (normalized && ![entry.title, entry.question, entry.error, entry.correction].join(' ').toLowerCase().includes(normalized)) return false;
      return true;
    }).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [scopedEntries, query, kindFilter, chapterFilter]);
  const selected = filtered.find((entry) => entry.id === selectedId) ?? filtered[0] ?? null;
  const aiCount = scopedEntries.filter((entry) => entry.kind === 'ai' && !entry.isExample).length;
  const masteredCount = scopedEntries.filter((entry) => entry.status === 'mastered').length;

  const openCreate = () => {
    setDraft(emptyDraft(defaultChapterId));
    setEditingId(null);
    setFormOpen(true);
  };
  const openEdit = (entry: NotebookEntry) => {
    const { id: _id, createdAt: _createdAt, updatedAt: _updatedAt, ...editable } = entry;
    setDraft(editable);
    setEditingId(entry.id);
    setFormOpen(true);
  };
  const updateDraft = <K extends keyof NotebookDraft>(key: K, value: NotebookDraft[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const now = new Date().toISOString();
    const safeDraft: NotebookDraft = {
      ...draft,
      chapterId: chapterById.has(draft.chapterId) ? draft.chapterId : defaultChapterId,
    };
    if (editingId) {
      setEntries((current) => current.map((entry) => entry.id === editingId ? { ...entry, ...safeDraft, updatedAt: now } : entry));
      setSelectedId(editingId);
      setToast('记录已更新');
    } else {
      const id = globalThis.crypto?.randomUUID?.() ?? `note-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const entry: NotebookEntry = { ...safeDraft, id, createdAt: now, updatedAt: now };
      setEntries((current) => [entry, ...current]);
      setSelectedId(id);
      setToast(safeDraft.kind === 'ai' ? 'AI 纠错记录已保存' : '错题已保存');
    }
    setFormOpen(false);
  };
  const remove = (entry: NotebookEntry) => {
    if (!window.confirm(`确定删除“${entry.title}”吗？此操作无法撤销。`)) return;
    setEntries((current) => current.filter((item) => item.id !== entry.id));
    setSelectedId(null);
    setToast('记录已删除');
  };
  const updateStatus = (status: MasteryStatus) => {
    if (!selected) return;
    setEntries((current) => current.map((entry) => entry.id === selected.id ? { ...entry, status, updatedAt: new Date().toISOString() } : entry));
  };
  const importFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      if (file.size > 2 * 1024 * 1024) throw new Error('文件超过 2 MB，请拆分后再导入。');
      const imported = parseImportedEntries(await file.text());
      setEntries((current) => [...new Map([...current, ...imported].map((entry) => [entry.id, entry])).values()]);
      const inScope = allowedChapterSet ? imported.filter((e) => allowedChapterSet.has(e.chapterId)) : imported;
      setSelectedId(inScope[0]?.id ?? null);
      setKindFilter('all');
      setChapterFilter('all');
      setQuery('');
      setToast(
        allowedChapterSet
          ? `已合并 ${imported.length} 条记录（其中 ${inScope.length} 条属于当前名校章节）`
          : `已合并 ${imported.length} 条记录`,
      );
    } catch (error) {
      setToast(error instanceof Error ? error.message : '导入失败，请检查文件。');
    }
  };

  return (
    <div className="notebook-view view-enter">
      <header className="page-intro notebook-intro">
        <div>
          <p className="section-kicker"><NotebookPen size={16} />错题与 AI 纠错本</p>
          <h1>把卡点写清楚，<br />下次才不会再错。</h1>
          <p>记错题不只记答案，还要写清“哪里想偏了、怎样自己查出来、教材依据是什么”。如果使用 AI 辅助解题，建议完整保留 Prompt 与原始回答，方便核查逻辑漏洞。</p>
        </div>
        <div className="notebook-actions">
          <button type="button" className="button button-primary" onClick={openCreate}><Plus size={17} />新建记录</button>
          <button type="button" className="button button-outline" title="按记录 ID 合并；同 ID 使用导入内容" onClick={() => fileInput.current?.click()}><Upload size={16} />导入</button>
          <button type="button" className="button button-outline" onClick={() => exportEntries(scopedEntries, storageOptions)} disabled={scopedEntries.length === 0}><Download size={16} />导出 JSON</button>
          <button
            type="button"
            className="button button-outline"
            title="导出 C4 附录二 AI 纠错记录表（Excel 可直接打开）"
            onClick={() => {
              const map = new Map(chapters.map((c) => [c.id, c.title]));
              exportAppendix2Csv(scopedEntries, map);
              setToast('已导出附录二 CSV 表格');
            }}
            disabled={scopedEntries.filter((e) => e.kind === 'ai').length === 0}
          >
            <FileSpreadsheet size={16} />附录二 CSV
          </button>
          <button
            type="button"
            className="button button-quiet"
            title="导出 C4 附录二 Markdown 表格与完整 Prompt 附录"
            onClick={() => {
              const map = new Map(chapters.map((c) => [c.id, c.title]));
              exportAppendix2Markdown(scopedEntries, map);
              setToast('已导出附录二 Markdown');
            }}
            disabled={scopedEntries.filter((e) => e.kind === 'ai').length === 0}
          >
            <Download size={16} />附录二 MD
          </button>
          <input ref={fileInput} type="file" accept="application/json,.json" onChange={importFile} hidden />
        </div>
      </header>
      {!storageOk && <Notice tone="warning">当前浏览器禁用了本地存储，刷新后改动可能会丢失，请立即导出 JSON 备份。</Notice>}
      <div className="notebook-summary">
        <span><strong>{scopedEntries.length}</strong> 条总记录</span>
        <span><strong>{aiCount}</strong> / 5 条 AI 纠错（C4 附录二建议 ≥5 条）</span>
        <span><strong>{masteredCount}</strong> 条已掌握</span>
        <span className="local-only"><FileJson size={15} />仅保存在当前浏览器</span>
      </div>
      <div className="notebook-toolbar">
        <div className="search-field notebook-search"><Search size={17} /><input aria-label="搜索纠错记录" placeholder="搜索题目、错解或正确依据" value={query} onChange={(event) => setQuery(event.target.value)} /></div>
        <div className="filter-group"><Filter size={16} aria-hidden="true" />
          <div className="pill-group filter-pills" role="group" aria-label="记录类型筛选">
            <button type="button" className={kindFilter === 'all' ? 'is-active' : ''} onClick={() => setKindFilter('all')}>全部</button>
            <button type="button" className={kindFilter === 'mistake' ? 'is-active' : ''} onClick={() => setKindFilter('mistake')}>仅普通错题</button>
            <button type="button" className={kindFilter === 'ai' ? 'is-active' : ''} onClick={() => setKindFilter('ai')}>仅 AI 纠错</button>
          </div>
          {!isSingleChapter && (
            <select aria-label="章节筛选" value={chapterFilter} onChange={(event) => setChapterFilter(event.target.value)}><option value="all">全部章节</option>{chapters.map((chapter) => <option key={chapter.id} value={chapter.id}>{chapter.shortTitle}</option>)}</select>
          )}
        </div>
      </div>
      <div className="notebook-layout">
        <section className="entry-list" aria-label="纠错记录列表">
          {filtered.length === 0 ? (
            <div className="empty-state"><NotebookPen size={28} /><h3>{scopedEntries.length === 0 ? '当前章节还没有记录' : '没有匹配的记录'}</h3><p>{scopedEntries.length === 0 ? '从一道错题或一次 AI 回答开始。' : '调整搜索词或筛选条件后再试。'}</p>{scopedEntries.length === 0 && <button type="button" className="button button-primary" onClick={openCreate}>新建第一条记录</button>}</div>
          ) : filtered.map((entry) => (
            <button type="button" key={entry.id} className={`entry-list-item ${selected?.id === entry.id ? 'is-active' : ''}`} onClick={() => setSelectedId(entry.id)}>
              <span className="entry-kind">{entry.kind === 'ai' ? <Bot size={15} /> : <Edit3 size={15} />}{entry.kind === 'ai' ? 'AI 纠错' : '普通错题'}</span>
              {entry.isExample && <span className="example-badge">学习示例</span>}
              <strong>{entry.title}</strong>
              <small>{chapterById.get(entry.chapterId)?.shortTitle ?? '未分类'} · {statusLabels[entry.status]}</small>
            </button>
          ))}
        </section>
        <section className="entry-detail">
          {selected ? (
            <article>
              <header className="entry-detail-header">
                <div><p>{chapterById.get(selected.chapterId)?.title}</p><h2>{selected.title}</h2></div>
                <div className="entry-detail-actions"><button type="button" className="icon-button" aria-label="编辑记录" onClick={() => openEdit(selected)}><Edit3 size={18} /></button><button type="button" className="icon-button danger" aria-label="删除记录" onClick={() => remove(selected)}><Trash2 size={18} /></button></div>
              </header>
              {selected.isExample && <Notice>这是一条内置学习示例，用来展示如何写清“错因 → 发现过程 → 教材依据”，你可以自由编辑或删除。</Notice>}
              <div className="entry-status-row"><span>复习状态</span><div className="status-buttons">{(['review', 'learning', 'mastered'] as MasteryStatus[]).map((status) => <button type="button" key={status} className={selected.status === status ? 'is-active' : ''} onClick={() => updateStatus(status)}>{status === 'mastered' && <CheckCircle2 size={14} />}{statusLabels[status]}</button>)}</div></div>
              <dl className="entry-fields">
                {selected.questionId && <div><dt>关联原题</dt><dd><button type="button" className="question-source-link" onClick={() => onOpenQuestion(selected.questionId!)}>回到题库查看原题<ArrowUpRight size={15} /></button></dd></div>}
                <div><dt>题目／问题</dt><dd><RichText text={selected.question} /></dd></div>
                <div className="error-field"><dt>{selected.kind === 'ai' ? 'AI 的错误内容' : '我的错误'}</dt><dd><RichText text={selected.error} /></dd></div>
                <div><dt>如何发现</dt><dd>{selected.discovery ? <RichText text={selected.discovery} /> : '尚未补充发现过程。'}</dd></div>
                <div className="correction-field"><dt>正确内容及依据</dt><dd><RichText text={selected.correction} /></dd></div>
                <div><dt>教材／参考章节</dt><dd>{selected.reference || '尚未补充参考章节。'}</dd></div>
                {selected.kind === 'ai' && <><div><dt>模型／工具</dt><dd>{selected.model || '未填写'}</dd></div><div><dt>对话日期</dt><dd>{selected.conversationDate || '未填写'}</dd></div></>}
                {selected.kind === 'ai' && <><div><dt>完整 Prompt</dt><dd className="pre-wrap">{selected.prompt}</dd></div><div><dt>AI 原始回答</dt><dd className="pre-wrap raw-response">{selected.rawResponse}</dd></div></>}
              </dl>
              <footer className="entry-timestamp">最后更新：{new Date(selected.updatedAt).toLocaleString('zh-CN')}</footer>
            </article>
          ) : <div className="empty-state"><FileJson size={28} /><h3>选择一条记录</h3><p>在左侧选择记录，查看完整纠错过程。</p></div>}
        </section>
      </div>

      {formOpen && (
        <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setFormOpen(false); }}>
          <section className="note-dialog" role="dialog" aria-modal="true" aria-labelledby="note-dialog-title">
            <header><div><p>{editingId ? '编辑记录' : '新建记录'}</p><h2 id="note-dialog-title">把“为什么错”和“怎么改”写完整</h2></div><button type="button" className="icon-button" aria-label="关闭" onClick={() => setFormOpen(false)}><X size={20} /></button></header>
            <form onSubmit={submit}>
              <SegmentedKind value={draft.kind} onChange={(kind) => updateDraft('kind', kind)} />
              {draft.kind === 'ai' && <Notice tone="warning">请完整粘贴实际提问的 Prompt 和 AI 原始输出，便于复核哪一步推理出错（内置示例不可冒充真实 AI 对话）。</Notice>}
              <div className="form-grid">
                <label className="form-field full"><span>标题 *</span><input required maxLength={100} value={draft.title} onChange={(event) => updateDraft('title', event.target.value)} placeholder="用一句话概括这次卡点，例如：幂级数忘记检查端点" /></label>
                <label className="form-field"><span>所属章节</span><select value={draft.chapterId} onChange={(event) => updateDraft('chapterId', event.target.value)}>{chapters.map((chapter) => <option key={chapter.id} value={chapter.id}>{chapter.title}</option>)}</select></label>
                <label className="form-field"><span>复习状态</span><select value={draft.status} onChange={(event) => updateDraft('status', event.target.value as MasteryStatus)}>{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
                <label className="form-field full"><span>题目／问题 *</span><textarea required rows={2} value={draft.question} onChange={(event) => updateDraft('question', event.target.value)} placeholder="写下原题题干，或让你卡住的具体数学问题" /></label>
                <label className="form-field full"><span>{draft.kind === 'ai' ? 'AI 的错误内容 *' : '我的错误 *'}</span><textarea required rows={3} value={draft.error} onChange={(event) => updateDraft('error', event.target.value)} placeholder={draft.kind === 'ai' ? '指出 AI 哪一步算错、漏条件或编造了结论' : '写出自己当时是怎么错的、漏了哪个前提条件'} /></label>
                <label className="form-field full"><span>如何发现／反例</span><textarea rows={3} value={draft.discovery} onChange={(event) => updateDraft('discovery', event.target.value)} placeholder="写出你的核查手段：例如手工复算、代特例检验、构造反例或对比定理条件" /></label>
                <label className="form-field full"><span>正确内容 *</span><textarea required rows={3} value={draft.correction} onChange={(event) => updateDraft('correction', event.target.value)} placeholder="写清正确的解题思路、关键条件与最终结论" /></label>
                <label className="form-field full"><span>教材章节／依据</span><input value={draft.reference} onChange={(event) => updateDraft('reference', event.target.value)} placeholder="例如：同济《高等数学》第九章“全微分”" /></label>
                {draft.kind === 'ai' && <><label className="form-field"><span>模型／工具</span><input maxLength={100} value={draft.model ?? ''} onChange={(event) => updateDraft('model', event.target.value)} placeholder="例如：某大模型网页端" /></label><label className="form-field"><span>对话日期</span><input type="date" value={draft.conversationDate ?? ''} onChange={(event) => updateDraft('conversationDate', event.target.value)} /></label></>}
                {draft.kind === 'ai' && <><label className="form-field full"><span>完整 Prompt *</span><textarea required rows={3} value={draft.prompt} onChange={(event) => updateDraft('prompt', event.target.value)} placeholder="粘贴你发给 AI 的完整提问内容" /></label><label className="form-field full"><span>AI 原始回答 *</span><textarea required rows={5} value={draft.rawResponse} onChange={(event) => updateDraft('rawResponse', event.target.value)} placeholder="直接粘贴 AI 的原始输出，不要事先改写或润色" /></label></>}
              </div>
              {(draft.question.includes('$') || draft.error.includes('$') || draft.correction.includes('$')) && (
                <section className="notebook-preview" aria-label="公式实时预览">
                  <h4>公式实时预览</h4>
                  {draft.question.trim() && <div><span>题目</span><p><RichText text={draft.question} /></p></div>}
                  {draft.error.trim() && <div><span>错误</span><p><RichText text={draft.error} /></p></div>}
                  {draft.correction.trim() && <div><span>正确</span><p><RichText text={draft.correction} /></p></div>}
                </section>
              )}
              <footer><button type="button" className="button button-quiet" onClick={() => setFormOpen(false)}>取消</button><button type="submit" className="button button-primary">{editingId ? '保存修改' : '保存记录'}</button></footer>
            </form>
          </section>
        </div>
      )}
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}

function SegmentedKind({ value, onChange }: { value: NotebookKind; onChange: (kind: NotebookKind) => void }) {
  return <fieldset className="segmented-field"><legend>记录类型</legend><div className="segmented-control"><button type="button" className={value === 'mistake' ? 'is-active' : ''} onClick={() => onChange('mistake')}><Edit3 size={15} />普通错题</button><button type="button" className={value === 'ai' ? 'is-active' : ''} onClick={() => onChange('ai')}><Bot size={15} />AI 纠错</button></div></fieldset>;
}
