import type { NotebookEntry } from '../types';
import { mirrorNotebookToDesktop } from './persistence';

const STORAGE_KEY = 'mathdesk.notebook.v1';

export interface NotebookStorageOptions {
  storageKey?: string;
  defaultEntries?: () => NotebookEntry[];
  exportPrefix?: string;
  mirrorDesktop?: boolean;
}

function keepRecoveryCopy(raw: string, storageKey = STORAGE_KEY) {
  try {
    localStorage.setItem(`${storageKey}.recovery`, raw);
  } catch {
    // Keep loading valid entries even if the recovery copy cannot be written.
  }
}

function examples(): NotebookEntry[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'example-continuous-differentiable', kind: 'mistake', title: '连续一定可导吗？（尖点反例）', chapterId: 'derivative',
      question: '判断对错：如果函数在某一点连续，那么它在该点一定可导。',
      error: '把“可导必连续”当成了双向等价，误以为图像连着不掉线就一定能画出唯一切线。',
      discovery: '用定义检查 f(x)=|x| 在 x=0 处的左右导数：左导数是 −1，右导数是 +1，左右不相等。',
      correction: '可导一定连续，但连续不一定可导！f(x)=|x| 在原点不断裂（连续），但存在尖角，所以不可导。',
      reference: '同济大学《高等数学》第二章“导数的概念”', prompt: '', rawResponse: '',
      status: 'learning', createdAt: now, updatedAt: now, isExample: true,
    },
    {
      id: 'example-series-endpoint', kind: 'mistake', title: '算出收敛半径 ≠ 收敛域', chapterId: 'series',
      question: '求幂级数 Σxⁿ/n 的收敛域。',
      error: '算出收敛半径 R=1 后直接把收敛域写成开区间 (−1,1)，忘了把左右两个端点代回去检查。',
      discovery: '把 x=1 和 x=−1 分别代入通项，得到调和级数 Σ1/n 与交错调和级数 Σ(−1)ⁿ/n。',
      correction: 'x=1 处调和级数发散，x=−1 处交错调和级数条件收敛，所以最终收敛域是半闭半开区间 [−1,1)。',
      reference: '同济大学《高等数学》第十二章“幂级数”', prompt: '', rawResponse: '',
      status: 'review', createdAt: now, updatedAt: now, isExample: true,
    },
  ];
}

function isEntry(value: unknown): value is NotebookEntry {
  if (!value || typeof value !== 'object') return false;
  const entry = value as Partial<NotebookEntry>;
  return typeof entry.id === 'string' && typeof entry.title === 'string'
    && (entry.kind === 'mistake' || entry.kind === 'ai')
    && typeof entry.chapterId === 'string' && typeof entry.question === 'string'
    && typeof entry.error === 'string' && typeof entry.discovery === 'string'
    && typeof entry.correction === 'string' && typeof entry.reference === 'string'
    && typeof entry.prompt === 'string' && typeof entry.rawResponse === 'string'
    && (entry.status === 'review' || entry.status === 'learning' || entry.status === 'mastered')
    && (entry.model === undefined || typeof entry.model === 'string')
    && (entry.conversationDate === undefined || typeof entry.conversationDate === 'string')
    && (entry.questionId === undefined || typeof entry.questionId === 'string')
    && typeof entry.createdAt === 'string' && typeof entry.updatedAt === 'string';
}

export function loadEntries(options?: NotebookStorageOptions) {
  const storageKey = options?.storageKey ?? STORAGE_KEY;
  const fallback = () => (options?.defaultEntries ? options.defaultEntries() : examples());
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(storageKey);
    if (raw === null) return fallback();
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      keepRecoveryCopy(raw, storageKey);
      return fallback();
    }
    const valid = parsed.filter(isEntry);
    if (valid.length !== parsed.length) keepRecoveryCopy(raw, storageKey);
    if (parsed.length > 0 && valid.length === 0) return fallback();
    return valid;
  } catch {
    if (raw !== null) keepRecoveryCopy(raw, storageKey);
    return fallback();
  }
}

export function saveEntries(entries: NotebookEntry[], skipDesktopMirror = false, options?: NotebookStorageOptions) {
  const storageKey = options?.storageKey ?? STORAGE_KEY;
  const shouldMirror = options?.mirrorDesktop ?? (storageKey === STORAGE_KEY);
  if (!skipDesktopMirror && shouldMirror) mirrorNotebookToDesktop(entries);
  try {
    localStorage.setItem(storageKey, JSON.stringify(entries));
    return true;
  } catch {
    return false;
  }
}

export function exportEntries(entries: NotebookEntry[], options?: NotebookStorageOptions) {
  const prefix = options?.exportPrefix ?? 'MathDesk';
  const payload = JSON.stringify({ app: 'MathDesk', version: 1, exportedAt: new Date().toISOString(), entries }, null, 2);
  const url = URL.createObjectURL(new Blob([payload], { type: 'application/json;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${prefix}-纠错本-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function parseImportedEntries(text: string) {
  const parsed: unknown = JSON.parse(text);
  if (!parsed || typeof parsed !== 'object') throw new Error('文件不是有效的 MathDesk 导出格式。');
  const payload = parsed as { app?: unknown; entries?: unknown };
  if (payload.app !== 'MathDesk' || !Array.isArray(payload.entries) || !payload.entries.every(isEntry)) {
    throw new Error('未找到有效记录，或部分字段已损坏。请使用 MathDesk 导出的 JSON 文件。');
  }
  return payload.entries;
}

function csvCell(value: string): string {
  const escaped = value.replace(/"/g, '""');
  return `"${escaped}"`;
}

function triggerDownload(content: string, filename: string, mimeType: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mimeType }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function getAppendix2Entries(entries: NotebookEntry[]): NotebookEntry[] {
  const realAi = entries.filter((e) => e.kind === 'ai' && !e.isExample);
  if (realAi.length > 0) return realAi;
  return entries.filter((e) => e.kind === 'ai');
}

export function exportAppendix2Csv(entries: NotebookEntry[], chapterNames: Map<string, string>) {
  const rows = getAppendix2Entries(entries);
  const header = ['序号', 'AI 的错误内容', '我们如何发现', '正确内容及依据', '模型/工具', '对话日期', '所属章节', '完整 Prompt'];
  const lines = [header.map(csvCell).join(',')];
  rows.forEach((entry, idx) => {
    const ch = chapterNames.get(entry.chapterId) ?? entry.chapterId;
    const correction = [entry.correction, entry.reference ? `依据：${entry.reference}` : ''].filter(Boolean).join('；');
    lines.push(
      [
        String(idx + 1),
        entry.error || entry.title,
        entry.discovery || '待补充发现过程',
        correction,
        entry.model || '未填写',
        entry.conversationDate || entry.updatedAt.slice(0, 10),
        ch,
        entry.prompt || entry.question,
      ]
        .map(csvCell)
        .join(','),
    );
  });
  // UTF-8 BOM ensures Excel on Windows displays Chinese cleanly without mojibake.
  triggerDownload(`\uFEFF${lines.join('\r\n')}`, `MathDesk-附录二-AI纠错记录表-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv;charset=utf-8');
}

export function exportAppendix2Markdown(entries: NotebookEntry[], chapterNames: Map<string, string>) {
  const rows = getAppendix2Entries(entries);
  const mdLines: string[] = [
    '# 附录二 AI 纠错记录表（MathDesk 导出）',
    '',
    '| 序号 | AI 的错误内容 | 我们如何发现 | 正确内容及依据 |',
    '| --- | --- | --- | --- |',
  ];
  rows.forEach((entry, idx) => {
    const clean = (s: string) => (s || '—').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
    const corr = [entry.correction, entry.reference ? `（${entry.reference}）` : ''].filter(Boolean).join('');
    mdLines.push(`| ${idx + 1} | ${clean(entry.error || entry.title)} | ${clean(entry.discovery || '待补充')} | ${clean(corr)} |`);
  });
  mdLines.push('', '## 原始对话核查附录', '');
  rows.forEach((entry, idx) => {
    const ch = chapterNames.get(entry.chapterId) ?? entry.chapterId;
    mdLines.push(`### ${idx + 1}. ${entry.title}（${ch} · ${entry.model || '未填写'} · ${entry.conversationDate || entry.updatedAt.slice(0, 10)}）`);
    mdLines.push(`- **Prompt**：${entry.prompt || entry.question}`);
    mdLines.push(`- **AI 原始回答**：\n\n> ${(entry.rawResponse || '—').replace(/\r?\n/g, '\n> ')}`, '');
  });
  triggerDownload(mdLines.join('\n'), `MathDesk-附录二-AI纠错记录表-${new Date().toISOString().slice(0, 10)}.md`, 'text/markdown;charset=utf-8');
}
