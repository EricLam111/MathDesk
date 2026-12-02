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
