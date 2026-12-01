import type { QuestionEntry } from '../types';

const STORAGE_KEY = 'mathdesk.questions.v1';
const LIMIT_ACCEPTED = ['1/2', '0.5', '\\frac{1}{2}', '\\dfrac{1}{2}', '\\frac12', '\\dfrac12'];
const RECOVERY_KEY = `${STORAGE_KEY}.recovery`;

function keepRecoveryCopy(raw: string) {
  try {
    localStorage.setItem(RECOVERY_KEY, raw);
  } catch {
    // The valid entries still load even if the recovery copy cannot be written.
  }
}

function withExactLimitCheck(entry: QuestionEntry): QuestionEntry {
  if (entry.id === 'q-limit-equivalent' && entry.answerCheck === undefined) {
    return { ...entry, answerCheck: 'exact', acceptedAnswers: LIMIT_ACCEPTED };
  }
  return entry;
}
function examples(): QuestionEntry[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'q-limit-equivalent', title: '和差中的等价无穷小', chapterId: 'limits', topic: '等价无穷小', type: 'short',
      stem: '求极限 $\\lim_{x\\to0}\\dfrac{\\tan x-\\sin x}{x^3}$。',
      options: [], answer: '$\\frac12$',
      answerCheck: 'exact',
      acceptedAnswers: LIMIT_ACCEPTED,
      explanation: '先写成 $\\tan x(1-\\cos x)$，再用 $\\tan x\\sim x$、$1-\\cos x\\sim\\frac{x^2}{2}$，比值为 $\\frac12$。不能在和差中直接把两项都换成 $x$。',
      hint: '先因式分解，让乘积因子出现。', difficulty: '中等', source: '内置学习示例', status: 'unseen', createdAt: now, updatedAt: now, isExample: true,
    },
    {
      id: 'q-multivariable-path', title: '路径与重极限', chapterId: 'multivariable', topic: '多元极限', type: 'choice',
      stem: '设 $f(x,y)=\\dfrac{xy}{x^2+y^2}$（$(x,y)\\ne(0,0)$），$f(0,0)=0$。下列说法正确的是：',
      options: ['原点处两个偏导数不存在', '原点处重极限为 0', '原点处重极限不存在', '原点处函数可微'],
      answer: 'C',
      explanation: '沿 $y=0$，函数值趋于 0；沿 $y=x$，函数值趋于 $\\frac12$。因此重极限不存在。偏导数在原点却都为 0，不连续所以不可微。',
      hint: '比较两条不同路径，不必检查所有 $k$。', difficulty: '中等', source: '内置学习示例', status: 'review', createdAt: now, updatedAt: now, isExample: true,
    },
    {
      id: 'q-series-endpoints', title: '幂级数端点', chapterId: 'series', topic: '幂级数收敛域', type: 'short',
      stem: '求幂级数 $\\sum_{n=1}^{\\infty}\\dfrac{x^n}{n}$ 的收敛域。',
      options: [], answer: '$[-1,1)$',
      explanation: '比值法得到收敛半径 1。$x=1$ 是调和级数，发散；$x=-1$ 是交错调和级数，收敛。故收敛域为 $[-1,1)$。',
      hint: '先求半径，再分别代入两个端点。', difficulty: '基础', source: '内置学习示例', status: 'unseen', createdAt: now, updatedAt: now, isExample: true,
    },
    {
      id: 'q-ode-repeated', title: '重特征根的第二解', chapterId: 'ode', topic: '二阶常系数方程', type: 'short',
      stem: '求微分方程 $y\'\'-4y\'+4y=0$ 的通解。',
      options: [], answer: '$y=(C_1+C_2x)e^{2x}$',
      explanation: '特征方程为 $(r-2)^2=0$，根 $r=2$ 为二重实根。第二个线性无关解是 $xe^{2x}$，所以 $y=(C_1+C_2x)e^{2x}$。',
      hint: '重根对应的第二解要乘 $x$。', difficulty: '基础', source: '内置学习示例', status: 'unseen', createdAt: now, updatedAt: now, isExample: true,
    },
    {
      id: 'q-green-circulation', title: '单位圆上的环量', chapterId: 'field-integral', topic: '第二型曲线积分', type: 'choice',
      stem: '设 $\\mathbf F=(-y,x)$，$C$ 为单位圆逆时针方向，则 $\\oint_C-y\\,dx+x\\,dy$ 等于：',
      options: ['0', '$\\pi$', '$2\\pi$', '$4\\pi$'],
      answer: 'C',
      explanation: '由 Green 公式，$Q_x-P_y=1-(-1)=2$，故环量为 $2\\times$ 单位圆面积 $=2\\pi$。',
      hint: '把区域内部的旋度密度与圆面积相乘。', difficulty: '中等', source: '内置学习示例', status: 'unseen', createdAt: now, updatedAt: now, isExample: true,
    },
    {
      id: 'q-point-plane', title: '点是否在平面上', chapterId: 'geometry', topic: '点面距离', type: 'choice',
      stem: '点 $(1,2,3)$ 到平面 $2x-y+2z-6=0$ 的距离为：',
      options: ['0', '1', '2', '3'],
      answer: 'A',
      explanation: '代入平面方程左边：$2-2+6-6=0$，故点在平面上，距离为 0。',
      hint: '先代入坐标，再看是否需要套距离公式。', difficulty: '基础', source: '内置学习示例', status: 'unseen', createdAt: now, updatedAt: now, isExample: true,
    },
  ];
}

export function isQuestionEntry(value: unknown): value is QuestionEntry {
  if (!value || typeof value !== 'object') return false;
  const entry = value as Partial<QuestionEntry>;
  return typeof entry.id === 'string' && typeof entry.title === 'string'
    && typeof entry.chapterId === 'string' && typeof entry.topic === 'string'
    && (entry.type === 'choice' || entry.type === 'short')
    && typeof entry.stem === 'string' && typeof entry.answer === 'string'
    && Array.isArray(entry.options) && entry.options.every((option) => typeof option === 'string')
    && (entry.type !== 'choice' || (entry.options.length >= 2 && /^[A-Z]$/.test(entry.answer) && entry.answer.charCodeAt(0) < 65 + entry.options.length))
    && typeof entry.explanation === 'string' && typeof entry.hint === 'string'
    && (entry.difficulty === '基础' || entry.difficulty === '中等' || entry.difficulty === '提高')
    && typeof entry.source === 'string'
    && (entry.status === 'unseen' || entry.status === 'review' || entry.status === 'mastered')
    && (entry.answerCheck === undefined || entry.answerCheck === 'manual' || entry.answerCheck === 'exact')
    && (entry.acceptedAnswers === undefined || (Array.isArray(entry.acceptedAnswers) && entry.acceptedAnswers.every((item) => typeof item === 'string')))
    && typeof entry.createdAt === 'string' && typeof entry.updatedAt === 'string';
}

export function loadQuestions() {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return examples();
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      keepRecoveryCopy(raw);
      return examples();
    }
    const valid = parsed.filter(isQuestionEntry).map(withExactLimitCheck);
    if (valid.length !== parsed.length) keepRecoveryCopy(raw);
    if (parsed.length > 0 && valid.length === 0) return examples();
    return valid;
  } catch {
    if (raw !== null) keepRecoveryCopy(raw);
    return examples();
  }
}

export function saveQuestions(entries: QuestionEntry[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    return true;
  } catch {
    return false;
  }
}

export function exportQuestions(entries: QuestionEntry[]) {
  const payload = JSON.stringify({ app: 'MathDesk', kind: 'questions', version: 1, exportedAt: new Date().toISOString(), entries }, null, 2);
  const url = URL.createObjectURL(new Blob([payload], { type: 'application/json;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `MathDesk-题库-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function parseImportedQuestions(text: string) {
  const parsed: unknown = JSON.parse(text);
  if (!parsed || typeof parsed !== 'object') throw new Error('文件不是有效的 MathDesk 题库导出格式。');
  const payload = parsed as { app?: unknown; kind?: unknown; entries?: unknown };
  if (payload.app !== 'MathDesk' || payload.kind !== 'questions' || !Array.isArray(payload.entries) || !payload.entries.every(isQuestionEntry)) {
    throw new Error('未找到有效题目，或部分字段已损坏。请使用 MathDesk 题库导出的 JSON 文件。');
  }
  return payload.entries.map(withExactLimitCheck);
}
