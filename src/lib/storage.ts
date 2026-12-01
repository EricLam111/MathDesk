import type { NotebookEntry } from '../types';

const STORAGE_KEY = 'mathdesk.notebook.v1';
const RECOVERY_KEY = `${STORAGE_KEY}.recovery`;

function keepRecoveryCopy(raw: string) {
  try {
    localStorage.setItem(RECOVERY_KEY, raw);
  } catch {
    // Keep loading valid entries even if the recovery copy cannot be written.
  }
}

function examples(): NotebookEntry[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'example-continuous-differentiable', kind: 'mistake', title: '连续是否一定可导？', chapterId: 'derivative',
      question: '判断：函数在一点连续，则它在该点一定可导。',
      error: '把连续当成可导的充分条件。',
      discovery: '检查 f(x)=|x| 在 x=0 处的左右导数：左导数为 −1，右导数为 1。',
      correction: '可导必连续，连续不一定可导。|x| 在原点连续但不可导。',
      reference: '同济大学《高等数学》第二章“导数的概念”', prompt: '', rawResponse: '',
      status: 'learning', createdAt: now, updatedAt: now, isExample: true,
    },
    {
      id: 'example-series-endpoint', kind: 'mistake', title: '收敛半径不是收敛域', chapterId: 'series',
      question: '求幂级数 Σxⁿ/n 的收敛域。',
      error: '求得 R=1 后直接把收敛域写成 (−1,1)，没有检查端点。',
      discovery: '分别代入 x=1 与 x=−1，得到调和级数与交错调和级数。',
      correction: 'x=1 发散，x=−1 条件收敛，因此收敛域为 [−1,1)。',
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

export function loadEntries() {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return examples();
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      keepRecoveryCopy(raw);
      return examples();
    }
    const valid = parsed.filter(isEntry);
    if (valid.length !== parsed.length) keepRecoveryCopy(raw);
    if (parsed.length > 0 && valid.length === 0) return examples();
    return valid;
  } catch {
    if (raw !== null) keepRecoveryCopy(raw);
    return examples();
  }
}

export function saveEntries(entries: NotebookEntry[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    return true;
  } catch {
    return false;
  }
}

export function exportEntries(entries: NotebookEntry[]) {
  const payload = JSON.stringify({ app: 'MathDesk', version: 1, exportedAt: new Date().toISOString(), entries }, null, 2);
  const url = URL.createObjectURL(new Blob([payload], { type: 'application/json;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `MathDesk-纠错本-${new Date().toISOString().slice(0, 10)}.json`;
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
