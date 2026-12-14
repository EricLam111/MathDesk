import type { GraphSpec, QuestionEntry, SolutionStep } from '../types';
import { chapterById } from './chapters.ts';

export interface CuratedQuestPack {
  steps: SolutionStep[];
  graph?: GraphSpec;
}

export const CURATED_QUESTION_STEPS: Record<string, CuratedQuestPack> = {
  'q-limit-equivalent': {
    steps: [
      {
        equation: '\\lim_{x\\to 0}\\dfrac{\\tan x - \\sin x}{x^3}',
        prompt: '第 1 步：观察分子 $\\tan x - \\sin x$，为什么不能直接把 $\\tan x$ 和 $\\sin x$ 都替换成 $x$？下一步应该怎么变形？',
        options: [
          '直接替换为 $\\frac{x - x}{x^3} = 0$',
          '提取公因式 $\\tan x$，化为乘积 $\\dfrac{\\tan x(1 - \\cos x)}{x^3}$',
          '分子分母同乘 $x$，化为 $\\dfrac{x\\tan x - x\\sin x}{x^4}$',
          '把 $\\tan x$ 换成 $1/\\cos x$ 直接代入 $x=0$',
        ],
        answer: 1,
        explanation: '加减法中若等价无穷小替换后相消（$x-x=0$），会丢失高阶主部！正确第一步是提取公因式 $\\tan x$，把减法变成乘积 $\\tan x(1-\\cos x)$。',
      },
      {
        equation: '\\lim_{x\\to 0}\\dfrac{\\tan x \\cdot (1 - \\cos x)}{x^3}',
        prompt: '第 2 步：现在分子已经是乘积结构，当 $x\\to 0$ 时，对两个因子分别做等价无穷小替换，式子变成？',
        options: [
          '$\\dfrac{x \\cdot x^2}{x^3}$',
          '$\\dfrac{x \\cdot \\frac{1}{2}x^2}{x^3}$',
          '$\\dfrac{x \\cdot \\frac{1}{6}x^2}{x^3}$',
          '$\\dfrac{x^2 \\cdot \\frac{1}{2}x}{x^2}$',
        ],
        answer: 1,
        explanation: '当 $x\\to 0$ 时，$\\tan x \\sim x$ 且 $1-\\cos x \\sim \\frac{1}{2}x^2$，乘积因子可以直接替换，得到 $\\dfrac{x \\cdot \\frac{1}{2}x^2}{x^3}$。',
      },
      {
        equation: '\\lim_{x\\to 0}\\dfrac{\\frac{1}{2}x^3}{x^3}',
        prompt: '第 3 步：约去 $x^3$，得出最终极限值：',
        options: ['$0$', '$\\frac{1}{2}$', '$1$', '$\\frac{1}{6}$'],
        answer: 1,
        explanation: '分子分母约去 $x^3$ 后直接得到常数 $\\frac{1}{2}$。',
      },
    ],
    graph: {
      caption: 'f(x) = (tan x - sin x) / x³ 在 x → 0 时趋近于 0.5（空心点）',
      xMin: -1.1,
      xMax: 1.1,
      yMin: 0,
      yMax: 1.5,
      curves: [{ fn: '(Math.tan(x) - Math.sin(x)) / (x * x * x)' }],
      points: [{ x: 0, y: 0.5, label: '(0, 0.5)', hollow: true }],
    },
  },

  'q-limits-equiv-ratio': {
    steps: [
      {
        equation: '\\lim_{x\\to 0}\\dfrac{\\ln(1+2x^2)}{1-\\cos x}',
        prompt: '第 1 步：分子分母都是乘除结构，先看分子：当 $x\\to 0$ 时，$\\ln(1+2x^2)$ 等价于哪个无穷小？',
        options: ['$2x$', '$2x^2$', '$x^2$', '$1+2x^2$'],
        answer: 1,
        explanation: '利用 $\\ln(1+u)\\sim u$（$u\\to 0$），令 $u=2x^2$，得 $\\ln(1+2x^2)\\sim 2x^2$。',
      },
      {
        equation: '\\lim_{x\\to 0}\\dfrac{2x^2}{1-\\cos x}',
        prompt: '第 2 步：再把分母 $1-\\cos x$ 做等价无穷小替换，式子化为：',
        options: [
          '$\\dfrac{2x^2}{x^2}$',
          '$\\dfrac{2x^2}{\\frac{1}{2}x^2}$',
          '$\\dfrac{2x^2}{2x^2}$',
          '$\\dfrac{2x^2}{x}$',
        ],
        answer: 1,
        explanation: '当 $x\\to 0$ 时，$1-\\cos x \\sim \\frac{1}{2}x^2$，注意系数是 $\\frac{1}{2}$ 而不是 $1$。',
      },
      {
        equation: '\\dfrac{2x^2}{\\frac{1}{2}x^2}',
        prompt: '第 3 步：约去 $x^2$，计算最终结果：',
        options: ['1', '2', '4', '0'],
        answer: 2,
        explanation: '$2 \\div \\frac{1}{2} = 4$。',
      },
    ],
    graph: {
      caption: 'f(x) = ln(1+2x²) / (1-cos x) 在 x → 0 处趋近于 4',
      xMin: -1.5,
      xMax: 1.5,
      yMin: 0,
      yMax: 5,
      curves: [{ fn: 'Math.log(1 + 2 * x * x) / (1 - Math.cos(x))' }],
      points: [{ x: 0, y: 4, label: '(0, 4)', hollow: true }],
    },
  },

  'q-limits-second-important': {
    steps: [
      {
        equation: '\\lim_{x\\to\\infty}\\left(\\dfrac{x+3}{x-1}\\right)^{2x}',
        prompt: '第 1 步：这是 $1^\\infty$ 型未定式，先把底数 $\\dfrac{x+3}{x-1}$ 拆成 $1 + u(x)$ 的形式：',
        options: [
          '$1 + \\dfrac{2}{x-1}$',
          '$1 + \\dfrac{4}{x-1}$',
          '$1 + \\dfrac{3}{x-1}$',
          '$1 - \\dfrac{4}{x-1}$',
        ],
        answer: 1,
        explanation: '$\\dfrac{x+3}{x-1} = \\dfrac{(x-1)+4}{x-1} = 1 + \\dfrac{4}{x-1}$。',
      },
      {
        equation: '\\lim_{x\\to\\infty}\\left(1 + \\dfrac{4}{x-1}\\right)^{2x} = e^{\\lim_{x\\to\\infty} u(x)\\cdot v(x)}',
        prompt: '第 2 步：套用 $1^\\infty$ 模板 $\\lim (1+u)^v = e^{\\lim u\\cdot v}$，指数上的极限是：',
        options: [
          '$\\lim_{x\\to\\infty}\\dfrac{4}{x-1}\\cdot 2x = 8$',
          '$\\lim_{x\\to\\infty}\\dfrac{4}{x-1}\\cdot x = 4$',
          '$\\lim_{x\\to\\infty}\\dfrac{3}{x-1}\\cdot 2x = 6$',
          '$\\lim_{x\\to\\infty}\\dfrac{1}{x-1}\\cdot 2x = 2$',
        ],
        answer: 0,
        explanation: '$u(x) = \\frac{4}{x-1}$，$v(x) = 2x$，相乘得 $\\frac{8x}{x-1} \\to 8$。',
      },
      {
        equation: 'e^8',
        prompt: '第 3 步：放回以 $e$ 为底的指数，最终答案为：',
        options: ['$e^4$', '$e^6$', '$e^8$', '$e^2$'],
        answer: 2,
        explanation: '指数极限为 $8$，故原极限为 $e^8$。',
      },
    ],
  },

  'q-limits-discontinuity': {
    steps: [
      {
        equation: 'f(x)=\\dfrac{x^2-4}{x(x-2)}',
        prompt: '第 1 步：先找无定义点（分母为 0 的点），再对分子因式分解，正确结果是：',
        options: [
          '无定义点只有 $x=0$，分子分解为 $(x-2)^2$',
          '无定义点为 $x=0$ 和 $x=2$，分子分解为 $(x-2)(x+2)$',
          '无定义点只有 $x=2$，分子分解为 $(x-2)(x+2)$',
          '无定义点为 $x=0, 2, -2$',
        ],
        answer: 1,
        explanation: '切忌先约分丢掉定义域！分母 $x(x-2)=0$ 给出两个间断点 $x=0$ 与 $x=2$，分子用平方差分解为 $(x-2)(x+2)$。',
      },
      {
        equation: '\\lim_{x\\to 2}\\dfrac{(x-2)(x+2)}{x(x-2)} = \\lim_{x\\to 2}\\dfrac{x+2}{x}',
        prompt: '第 2 步：分别考察 $x\\to 2$ 和 $x\\to 0$ 的极限，哪一组判断正确？',
        options: [
          '$x\\to 2$ 极限为 $2$（有限）；$x\\to 0$ 极限为 $\\infty$',
          '$x\\to 2$ 极限为 $\\infty$；$x\\to 0$ 极限为 $2$',
          '两处极限都为 $\\infty$',
          '$x\\to 2$ 左右极限不等',
        ],
        answer: 0,
        explanation: '在 $x\\to 2$ 时约去 $(x-2)$ 得有限极限 $2$；在 $x\\to 0$ 时分子趋于 $-4$、分母趋于 $0$，极限为 $\\infty$。',
      },
      {
        equation: 'x=0 \\text{ (极限无穷)},\\quad x=2 \\text{ (极限有限为 2)}',
        prompt: '第 3 步：据此对两个间断点分类：',
        options: [
          '都是无穷间断点',
          '$x=0$ 为无穷间断点，$x=2$ 为可去间断点',
          '$x=0$ 为可去间断点，$x=2$ 为无穷间断点',
          '$x=0$ 为跳跃间断点，$x=2$ 为可去间断点',
        ],
        answer: 1,
        explanation: '极限有限但函数无定义 $\\Rightarrow$ 可去间断点（$x=2$）；极限无穷 $\\Rightarrow$ 无穷间断点（$x=0$）。',
      },
    ],
    graph: {
      caption: 'x=0 为垂直渐近线（无穷间断点），x=2 为空心洞（可去间断点）',
      xMin: -3,
      xMax: 5,
      yMin: -6,
      yMax: 8,
      curves: [{ fn: '(x + 2) / x' }],
      asymptotes: [{ x: 0, label: 'x=0' }],
      points: [{ x: 2, y: 2, label: '(2, 2) 可去', hollow: true }],
    },
  },

  'q-deriv-oscillating': {
    steps: [
      {
        equation: 'f(x)=\\begin{cases}x^2\\sin\\dfrac{1}{x},&x\\ne 0\\\\0,&x=0\\end{cases}',
        prompt: '第 1 步：判断 $x=0$ 处是否可导，必须用导数定义计算 $f\'(0)$，正确的差商极限是：',
        options: [
          '$\\lim_{x\\to 0}\\dfrac{x^2\\sin(1/x)}{x} = \\lim_{x\\to 0}x\\sin\\frac{1}{x} = 0$',
          '$\\lim_{x\\to 0}\\dfrac{x^2\\sin(1/x)}{x^2} = \\lim_{x\\to 0}\\sin\\frac{1}{x}$（不存在）',
          '直接对 $x^2\\sin\\frac{1}{x}$ 求导再代 $x=0$',
          '$\\lim_{x\\to 0}2x\\sin\\frac{1}{x} = 1$',
        ],
        answer: 0,
        explanation: '分段点必须用定义：$f\'(0)=\\lim_{x\\to 0}\\frac{f(x)-f(0)}{x-0}=\\lim_{x\\to 0}x\\sin\\frac{1}{x}=0$（无穷小乘有界函数为 0），因此原点可导！',
      },
      {
        equation: 'f\'(x) = 2x\\sin\\dfrac{1}{x} - \\cos\\dfrac{1}{x} \\quad (x \\ne 0)',
        prompt: '第 2 步：再检验导函数 $f\'(x)$ 在 $x\\to 0$ 时是否连续（即 $\\lim_{x\\to 0}f\'(x)$ 是否等于 $f\'(0)=0$）：',
        options: [
          '$-\\cos\\frac{1}{x}$ 趋于 $0$，所以 $f\'(x)$ 连续',
          '$-\\cos\\frac{1}{x}$ 在 $[-1,1]$ 间震荡无极限，所以 $f\'(x)$ 在 $x=0$ 处不连续',
          '$2x\\sin\\frac{1}{x}$ 趋于 $\\infty$，所以不连续',
          '导函数极限等于 $1$',
        ],
        answer: 1,
        explanation: '$2x\\sin\\frac{1}{x}\\to 0$，但 $-\\cos\\frac{1}{x}$ 在 $x\\to 0$ 时剧烈震荡无极限，故 $f\'(x)$ 在原点不连续。',
      },
      {
        equation: 'f\'(0)=0,\\quad \\lim_{x\\to 0}f\'(x) \\text{ 不存在}',
        prompt: '第 3 步：综合两步结论，选择正确陈述：',
        options: [
          '在 $x=0$ 处不可导',
          '在 $x=0$ 处可导，但导函数 $f\'(x)$ 在 $x=0$ 处不连续',
          '在 $x=0$ 处可导，且导函数 $f\'(x)$ 在 $x=0$ 处连续',
          '在 $x=0$ 处连续但导数不存在',
        ],
        answer: 1,
        explanation: '这是“可导但导函数不连续”的最经典反例。',
      },
    ],
    graph: {
      caption: 'f(x)=x²sin(1/x) 被包络线 ±x² 压平，原点切线水平，但斜率剧烈震荡',
      xMin: -0.5,
      xMax: 0.5,
      yMin: -0.28,
      yMax: 0.28,
      curves: [
        { fn: 'x === 0 ? 0 : x * x * Math.sin(1 / x)' },
        { fn: 'x * x', color: '#b87b20', dashed: true },
        { fn: '-x * x', color: '#b87b20', dashed: true },
      ],
      points: [{ x: 0, y: 0, label: 'f\'(0)=0' }],
    },
  },

  'q-deriv-parametric': {
    steps: [
      {
        equation: '\\begin{cases}x = t - \\sin t\\\\ y = 1 - \\cos t\\end{cases}',
        prompt: '第 1 步：分别对参数 $t$ 求导，得到 $x\'(t)$ 和 $y\'(t)$：',
        options: [
          '$x\'(t)=1-\\cos t,\\; y\'(t)=\\sin t$',
          '$x\'(t)=1+\\cos t,\\; y\'(t)=-\\sin t$',
          '$x\'(t)=1-\\cos t,\\; y\'(t)=-\\sin t$',
          '$x\'(t)=-\\cos t,\\; y\'(t)=\\sin t$',
        ],
        answer: 0,
        explanation: '$(t-\\sin t)\'=1-\\cos t$，$(1-\\cos t)\'=\\sin t$（注意 $-\\cos t$ 求导变 $+\\sin t$）。',
      },
      {
        equation: '\\dfrac{dy}{dx} = \\dfrac{y\'(t)}{x\'(t)} = \\dfrac{\\sin t}{1 - \\cos t}',
        prompt: '第 2 步：将 $t = \\dfrac{\\pi}{2}$ 代入 $\\dfrac{\\sin t}{1 - \\cos t}$，结果为：',
        options: ['$0$', '$1$', '$\\frac{1}{2}$', '$2$'],
        answer: 1,
        explanation: '$\\sin\\frac{\\pi}{2}=1$，$\\cos\\frac{\\pi}{2}=0$，故 $\\dfrac{1}{1-0}=1$。',
      },
    ],
  },

  'q-deriv-implicit': {
    steps: [
      {
        equation: 'e^{xy} + x - y = 1',
        prompt: '第 1 步：先代入 $x=0$，求出对应的 $y(0)$：',
        options: ['$y(0)=1$', '$y(0)=0$', '$y(0)=-1$', '$y(0)=e$'],
        answer: 1,
        explanation: '代入 $x=0$ 得 $e^0 + 0 - y(0) = 1 \\Rightarrow 1 - y(0) = 1 \\Rightarrow y(0) = 0$。',
      },
      {
        equation: '\\dfrac{d}{dx}\\left(e^{xy} + x - y\\right) = 0',
        prompt: '第 2 步：方程两边对 $x$ 求导（注意 $xy$ 用乘法法则），正确结果是：',
        options: [
          '$e^{xy}(y + x y\') + 1 - y\' = 0$',
          '$e^{xy} y\' + 1 - y\' = 0$',
          '$e^{xy}(y + x) + 1 - y\' = 0$',
          '$xy e^{xy-1} + 1 - y\' = 0$',
        ],
        answer: 0,
        explanation: '复合求导：$(e^{xy})\' = e^{xy}(xy)\' = e^{xy}(y + x y\')$。',
      },
      {
        equation: 'e^{0}(0 + 0\\cdot y\'(0)) + 1 - y\'(0) = 0',
        prompt: '第 3 步：代入 $x=0,\\; y=0$ 解出 $y\'(0)$：',
        options: ['$0$', '$1$', '$-1$', '$e$'],
        answer: 1,
        explanation: '$0 + 1 - y\'(0) = 0 \\Rightarrow y\'(0) = 1$。',
      },
    ],
  },

  'q-deriv-log-diff': {
    steps: [
      {
        equation: 'y = x^x \\quad (x > 0)',
        prompt: '第 1 步：底数和指数都含 $x$（幂指函数），第一步应该怎么做？',
        options: [
          '套幂函数公式得 $y\' = x\\cdot x^{x-1}$',
          '两边取自然对数：$\\ln y = x \\ln x$',
          '套指数函数公式得 $y\' = x^x \\ln x$',
          '把 $x^x$ 拆成 $x + x$',
        ],
        answer: 1,
        explanation: '幂指函数既不是幂函数也不是指数函数，必须先取对数化为 $\\ln y = x\\ln x$。',
      },
      {
        equation: '\\ln y = x \\ln x',
        prompt: '第 2 步：两边对 $x$ 隐函数求导，得到：',
        options: [
          '$\\dfrac{y\'}{y} = \\ln x + 1$',
          '$\\dfrac{y\'}{y} = \\ln x$',
          '$y\' = \\ln x + 1$',
          '$\\dfrac{y\'}{y} = \\dfrac{1}{x}$',
        ],
        answer: 0,
        explanation: '左边为 $\\frac{y\'}{y}$，右边用乘法法则得 $1\\cdot\\ln x + x\\cdot\\frac{1}{x} = \\ln x + 1$。',
      },
      {
        equation: 'y\' = x^x(\\ln x + 1)',
        prompt: '第 3 步：代入 $x=1$，算出 $y\'(1)$：',
        options: ['$0$', '$1$', '$e$', '$2$'],
        answer: 1,
        explanation: '$y\'(1) = 1^1(\\ln 1 + 1) = 1 \\times (0 + 1) = 1$。',
      },
    ],
    graph: {
      caption: 'y = x^x 在 x=1 处斜率为 1（最低点在 x = 1/e ≈ 0.37）',
      xMin: 0.05,
      xMax: 2,
      yMin: 0,
      yMax: 4,
      curves: [
        { fn: 'Math.pow(x, x)' },
        { fn: 'x', color: '#b87b20', dashed: true },
      ],
      points: [{ x: 1, y: 1, label: '(1, 1), 斜率=1' }],
    },
  },

  'q-series-uniform': {
    steps: [
      {
        equation: 'f_n(x) = x^n,\\quad x \\in [0, 1]',
        prompt: '第 1 步：先固定每个 $x\\in[0,1]$ 求逐点极限 $f(x)=\\lim_{n\\to\\infty}x^n$，结果是：',
        options: [
          '$f(x) \\equiv 0$',
          '$0\\le x<1$ 时 $f(x)=0$，$x=1$ 时 $f(1)=1$',
          '$f(x) \\equiv 1$',
          '在 $x=1$ 处无极限',
        ],
        answer: 1,
        explanation: '当 $0\\le x<1$ 时 $x^n\\to 0$；当 $x=1$ 时 $1^n=1\\to 1$，因此逐点收敛到分段跳跃函数。',
      },
      {
        equation: 'f(x)=\\begin{cases}0,&0\\le x<1\\\\1,&x=1\\end{cases}',
        prompt: '第 2 步：每个 $f_n(x)=x^n$ 在 $[0,1]$ 上都连续，但极限函数 $f(x)$ 在 $x=1$ 处不连续，这说明：',
        options: [
          '在 $[0,1]$ 上既逐点收敛又一致收敛',
          '在 $[0,1]$ 上逐点收敛，但不一致收敛',
          '在 $[0,1]$ 上既不逐点收敛也不一致收敛',
          '在 $[0,1]$ 上不一致收敛，但在 $[0,1)$ 上一致收敛',
        ],
        answer: 1,
        explanation: '连续函数列若一致收敛，极限函数必连续！由于 $f(x)$ 在 $x=1$ 跳跃间断，因此不可能一致收敛（在 $[0,1)$ 靠近 1 处也不一致收敛）。',
      },
    ],
    graph: {
      caption: 'x², x⁶, x²⁰ 越靠近 x=1 越陡峭，极限函数在 x=1 处跳跃',
      xMin: 0,
      xMax: 1.05,
      yMin: 0,
      yMax: 1.1,
      curves: [
        { fn: 'x * x', color: '#7fa8c9' },
        { fn: 'Math.pow(x, 6)', color: '#356b8c' },
        { fn: 'Math.pow(x, 20)', color: '#147d7e' },
      ],
      points: [
        { x: 1, y: 1, label: '(1, 1)' },
        { x: 1, y: 0, hollow: true },
      ],
    },
  },
};

function extractPrimaryLatex(stem: string): string {
  const matches = [...stem.matchAll(/\$([^$]+)\$/g)];
  if (matches.length === 0) return '';
  return matches.reduce((best, cur) => (cur[1].length > best.length ? cur[1] : best), matches[0][1]);
}

function seededPick<T>(pool: T[], count: number, seed: string): T[] {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const copy = [...pool];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    hash = Math.imul(hash ^ (hash >>> 13), 1274126177);
    const j = Math.abs(hash) % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}

/**
 * Ensures all 96 built-in questions have multi-step guided MCQs:
 * - Hand-crafted curated steps + graphs when defined in CURATED_QUESTION_STEPS
 * - Otherwise a structured 3-step guided breakdown (Strategy -> Key Step -> Final Result)
 */
export function attachStepsToQuestions(questions: QuestionEntry[]): QuestionEntry[] {
  const hintsByChapter = new Map<string, string[]>();
  for (const q of questions) {
    const arr = hintsByChapter.get(q.chapterId) ?? [];
    if (q.hint && !arr.includes(q.hint)) arr.push(q.hint);
    hintsByChapter.set(q.chapterId, arr);
  }

  return questions.map((q) => {
    const curated = CURATED_QUESTION_STEPS[q.id];
    if (curated) {
      return { ...q, steps: curated.steps, graph: curated.graph ?? q.graph };
    }

    if (q.type !== 'choice' || q.options.length < 2) return q;

    const eq = extractPrimaryLatex(q.stem) || q.title;
    const chapter = chapterById.get(q.chapterId);
    const answerIdx = /^[A-Z]$/.test(q.answer)
      ? Math.max(0, Math.min(q.options.length - 1, q.answer.charCodeAt(0) - 65))
      : 0;

    // Step 1: Identify topic / core approach
    const topicPool = (chapter?.topics ?? []).filter((t) => t !== q.topic && !t.includes(q.topic));
    const distractorTopics = seededPick(topicPool, 3, `topic:${q.id}`);
    const step1Options = seededPick([q.topic, ...distractorTopics], Math.min(4, 1 + distractorTopics.length), `s1:${q.id}`);
    const step1Answer = step1Options.indexOf(q.topic);

    // Step 2: Choose the right next-step move (based on q.hint vs other hints in same chapter)
    const hintPool = (hintsByChapter.get(q.chapterId) ?? []).filter((h) => h !== q.hint);
    const distractorHints = seededPick(hintPool, 3, `hint:${q.id}`);
    const step2Options = seededPick([q.hint, ...distractorHints], Math.min(4, 1 + distractorHints.length), `s2:${q.id}`);
    const step2Answer = step2Options.indexOf(q.hint);

    const steps: SolutionStep[] = [];
    if (step1Options.length >= 2 && step1Answer >= 0) {
      steps.push({
        equation: eq,
        prompt: `第 1 步（定位思路）：读题「${q.title}」，这道题最核心考查的知识点/方法是哪一个？`,
        options: step1Options,
        answer: step1Answer,
        explanation: `本题属于「${chapter?.shortTitle ?? q.chapterId} · ${q.topic}」。先看准结构再动笔，避免套错公式。`,
      });
    }
    if (step2Options.length >= 2 && step2Answer >= 0) {
      steps.push({
        equation: eq,
        prompt: '第 2 步（关键推进）：针对顶部算式，下面哪一步操作方向最准确？',
        options: step2Options,
        answer: step2Answer,
        explanation: `关键突破口：${q.hint}`,
      });
    }
    steps.push({
      equation: eq,
      prompt: `第 ${steps.length + 1} 步（得出结论）：${q.stem}`,
      options: q.options,
      answer: answerIdx,
      explanation: q.explanation,
    });

    return { ...q, steps };
  });
}
