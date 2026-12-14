import type { AiChatMessage, AiTutorConfig, KnowledgeCard, QuestionEntry } from '../types';
import { chapterById } from '../data/chapters.ts';
import { knowledgeCards } from '../data/knowledge.ts';
import { overseasCardGuides } from '../data/overseasCardGuides.ts';
import { createBuiltinQuestions } from '../data/questions.ts';
import { pedagogyByChapter } from '../data/universityPedagogy.ts';

const CONFIG_KEY = 'mathdesk.ai.config.v1';
const HISTORY_KEY = 'mathdesk.ai.history.v1';

export function defaultAiTutorConfig(): AiTutorConfig {
  return {
    mode: 'offline',
    baseUrl: 'http://127.0.0.1:11434/v1',
    model: 'qwen2.5:7b',
    apiKey: '',
    temperature: 0.3,
  };
}

export function loadAiTutorConfig(): AiTutorConfig {
  const base = defaultAiTutorConfig();
  try {
    const raw = window.localStorage.getItem(CONFIG_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<AiTutorConfig>;
    return {
      mode: parsed.mode === 'local-llm' ? 'local-llm' : 'offline',
      baseUrl: typeof parsed.baseUrl === 'string' && parsed.baseUrl.trim() ? parsed.baseUrl.trim() : base.baseUrl,
      model: typeof parsed.model === 'string' && parsed.model.trim() ? parsed.model.trim() : base.model,
      apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey : '',
      temperature: typeof parsed.temperature === 'number' && parsed.temperature >= 0 && parsed.temperature <= 1.5 ? parsed.temperature : base.temperature,
    };
  } catch {
    return base;
  }
}

export function saveAiTutorConfig(config: AiTutorConfig): void {
  try {
    window.localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage failures.
  }
}

export function loadAiChatHistory(storageKey = HISTORY_KEY): AiChatMessage[] {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(-40) : [];
  } catch {
    return [];
  }
}

export function saveAiChatHistory(messages: AiChatMessage[], storageKey = HISTORY_KEY): void {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(messages.slice(-40)));
  } catch {
    // Ignore storage failures.
  }
}

const KEY_SYNONYMS: [string, string[]][] = [
  ['洛必达', ['lhopital', 'l\'hopital', '0/0', '未定式', '失效']],
  ['等价无穷小', ['无穷小', '替换', 'tanx-sinx', '加减']],
  ['极限', ['epsilon', '夹逼', '单调有界', '间断点', '连续']],
  ['可微', ['全微分', '偏导', '方向导数', '梯度', '切平面']],
  ['路径', ['多元极限', 'xy/(x^2+y^2)', '反例', '重极限', '累次极限']],
  ['taylor', ['泰勒', 'maclaurin', '麦克劳林', '余项', 'peano', 'lagrange']],
  ['中值定理', ['rolle', '罗尔', 'lagrange', '拉格朗日', 'cauchy', '柯西']],
  ['导数', ['可导', '尖点', '|x|', '切线', 'leibniz', '参数方程']],
  ['积分', ['riemann', '黎曼', '牛顿', '莱布尼茨', '变上限', '反常', '瑕点', '主值']],
  ['微元', ['旋转体', '柱壳', '弧长', '做功']],
  ['微分方程', ['ode', '特征根', '共振', '分离变量', '积分因子', 'euler']],
  ['几何', ['向量', '数量积', '向量积', '投影', '平面', '柱面', '线面角']],
  ['重积分', ['fubini', '换序', '极坐标', 'jacobian', '球坐标', '柱坐标']],
  ['场积分', ['green', '格林', 'gauss', '高斯', 'stokes', '斯托克斯', '旋度', '散度', '环量', '通量', '奇点']],
  ['级数', ['收敛半径', '端点', '调和级数', 'fourier', '傅里叶', '一致收敛', 'gibbs', '间断点']],
];

function extractTokens(query: string): string[] {
  const lower = query.toLowerCase();
  const tokens = new Set<string>();

  for (const word of lower.split(/[\s,，。？！?!、；;：:()（）【】[\]]+/)) {
    const clean = word.trim();
    if (clean.length >= 2) tokens.add(clean);
  }

  // Add Chinese character bigrams so unspaced queries match accurately.
  const hanOnly = lower.replace(/[^\u4e00-\u9fff]/g, '');
  for (let i = 0; i < hanOnly.length - 1; i += 1) {
    tokens.add(hanOnly.slice(i, i + 2));
  }

  for (const [anchor, alts] of KEY_SYNONYMS) {
    if (lower.includes(anchor) || alts.some((a) => lower.includes(a))) {
      tokens.add(anchor);
      for (const a of alts) tokens.add(a);
    }
  }
  return Array.from(tokens);
}

let cachedQuestions: QuestionEntry[] | null = null;
function getQuestions(): QuestionEntry[] {
  if (!cachedQuestions) cachedQuestions = createBuiltinQuestions();
  return cachedQuestions;
}

export interface RetrievedMathContext {
  cards: KnowledgeCard[];
  questions: QuestionEntry[];
  chapterId: string;
}

export function retrieveMathContext(
  query: string,
  chapterHint?: string,
  allowedChapterIds?: string[],
): RetrievedMathContext {
  const tokens = extractTokens(query);
  const allowedSet = allowedChapterIds && allowedChapterIds.length > 0 ? new Set(allowedChapterIds) : null;
  const candidateCards = allowedSet
    ? knowledgeCards.filter((card) => allowedSet.has(card.chapterId))
    : knowledgeCards;
  const candidateQuestions = allowedSet
    ? getQuestions().filter((q) => allowedSet.has(q.chapterId))
    : getQuestions();
  const effectiveHint = chapterHint && (!allowedSet || allowedSet.has(chapterHint))
    ? chapterHint
    : allowedChapterIds?.[0];

  const scoredCards = candidateCards.map((card) => {
    const haystack = [
      card.title,
      card.statement,
      card.intuition,
      card.explanation,
      card.pitfall,
      ...card.conditions,
      ...card.subtopics,
      ...card.related,
    ]
      .join(' ')
      .toLowerCase();

    let score = effectiveHint && card.chapterId === effectiveHint ? 4 : 0;
    for (const tok of tokens) {
      if (card.title.toLowerCase().includes(tok)) score += 6;
      else if (haystack.includes(tok)) score += 2;
    }
    return { card, score };
  });

  scoredCards.sort((a, b) => b.score - a.score);
  const topCards = scoredCards.filter((s) => s.score > 0).slice(0, 3).map((s) => s.card);
  const fallbackCards = topCards.length > 0
    ? topCards
    : (effectiveHint ? candidateCards.filter((c) => c.chapterId === effectiveHint).slice(0, 3) : candidateCards.slice(0, 3));

  const scoredQuestions = candidateQuestions.map((q) => {
    const haystack = `${q.title} ${q.topic} ${q.stem} ${q.explanation}`.toLowerCase();
    let score = effectiveHint && q.chapterId === effectiveHint ? 3 : 0;
    for (const tok of tokens) {
      if (q.title.toLowerCase().includes(tok)) score += 5;
      else if (haystack.includes(tok)) score += 2;
    }
    return { q, score };
  });
  scoredQuestions.sort((a, b) => b.score - a.score);
  const topQuestions = scoredQuestions.filter((s) => s.score > 0).slice(0, 2).map((s) => s.q);

  const primaryChapterId = fallbackCards[0]?.chapterId ?? effectiveHint ?? 'limits';
  return {
    cards: fallbackCards,
    questions: topQuestions,
    chapterId: primaryChapterId,
  };
}

export function generateOfflineTutorReply(
  query: string,
  chapterHint?: string,
  allowedChapterIds?: string[],
): {
  content: string;
  chapterId: string;
  references: { cardId: string; title: string; chapterId: string }[];
} {
  const ctx = retrieveMathContext(query, chapterHint, allowedChapterIds);
  const mainCard = ctx.cards[0];
  const chapter = chapterById.get(ctx.chapterId);
  const pedagogy = pedagogyByChapter[ctx.chapterId];

  const lines: string[] = [];
  if (mainCard) {
    lines.push(`【离线知识引擎解析 · ${chapter?.title ?? '高等数学'}】`);
    lines.push(`核心定位：**${mainCard.title}**（${mainCard.kind}）`);
    lines.push(`核心公式：$$${mainCard.formula}$$`);
    lines.push(`一句话直觉：${mainCard.intuition}`);
    lines.push('');
    lines.push('使用前必查条件：');
    mainCard.conditions.forEach((cond, idx) => {
      lines.push(`${idx + 1}. ${cond}`);
    });
    lines.push('');
    lines.push(`高频易错与反例警示：${mainCard.pitfall}`);
    const guide = overseasCardGuides[mainCard.id];
    if (guide) {
      lines.push('');
      lines.push(`海外名校直觉（${guide.course} · ${guide.englishTerm}）：${guide.analogy}`);
    }
  }

  if (pedagogy) {
    lines.push('');
    lines.push(`${pedagogy.university} 教法提示：${pedagogy.tagline}`);
  }

  if (ctx.cards.length > 1) {
    lines.push('');
    lines.push('关联知识卡延伸：');
    for (const extra of ctx.cards.slice(1)) {
      lines.push(`- ${extra.title}：${extra.intuition}`);
    }
  }

  if (ctx.questions.length > 0) {
    const q = ctx.questions[0];
    lines.push('');
    lines.push(`建议同步自测题「${q.title}」：${q.hint}`);
  }

  lines.push('');
  lines.push('提示：如果你发现以上推导或任何大模型回答存在条件遗漏/计算错误，可点击下方「发现 AI 出错 → 一键记入纠错本」记录到 C4 附录二。');

  return {
    content: lines.join('\n'),
    chapterId: ctx.chapterId,
    references: ctx.cards.map((c) => ({ cardId: c.id, title: c.title, chapterId: c.chapterId })),
  };
}

export async function pingLocalLlm(config: AiTutorConfig): Promise<{ ok: boolean; models: string[]; error?: string }> {
  if (window.mathDeskDesktop?.pingLocalAi) {
    return window.mathDeskDesktop.pingLocalAi({ baseUrl: config.baseUrl, apiKey: config.apiKey });
  }
  const baseUrl = config.baseUrl.trim().replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(baseUrl)) {
    return { ok: false, models: [], error: 'Base URL 必须以 http:// 或 https:// 开头' };
  }
  try {
    const headers: Record<string, string> = {};
    if (config.apiKey.trim()) headers.Authorization = `Bearer ${config.apiKey.trim()}`;
    const res = await fetch(`${baseUrl}/models`, { headers });
    if (!res.ok) return { ok: false, models: [], error: `HTTP ${res.status}` };
    const data = (await res.json()) as { data?: { id?: string }[] };
    const models = Array.isArray(data?.data) ? data.data.map((m) => m.id).filter((x): x is string => typeof x === 'string') : [];
    return { ok: true, models };
  } catch (err) {
    return {
      ok: false,
      models: [],
      error: `浏览器直连失败（若使用 Ollama 请设置环境变量 OLLAMA_ORIGINS="*" 或使用 Electron 桌面版）：${err instanceof Error ? err.message : String(err)}`,
    };
  }
}

export async function sendLocalLlmChat(
  config: AiTutorConfig,
  history: AiChatMessage[],
  userPrompt: string,
  ragCards: KnowledgeCard[],
): Promise<{ ok: boolean; content?: string; error?: string }> {
  const contextText = ragCards
    .map(
      (c, i) =>
        `[参考卡片${i + 1}] ${c.title}\n结论：${c.statement}\n适用条件：${c.conditions.join('；')}\n易错点：${c.pitfall}`,
    )
    .join('\n\n');

  const systemPrompt = [
    '你是 MathDesk 的高等数学/数学分析苏格拉底式 AI 助教。',
    '请严格遵守以下教学原则：',
    '1. 回答中所有数学符号与公式使用 KaTeX 语法（行内 $...$，独立公式 $$...$$）。',
    '2. 任何定理/法则（如洛必达、中值定理、Green公式、逐项求导等）必须先核对并明示适用前提条件。',
    '3. 先用直观语言点出几何/物理图像，再给严谨步骤；必要时给出反例提醒。',
    '4. 请结合以下本地教材知识卡作为事实依据（不要编造不存在的条件）：',
    contextText,
  ].join('\n');

  const recent = history.slice(-6).map((m) => ({
    role: m.role,
    content: m.content,
  }));

  const messages: { role: 'system' | 'user' | 'assistant'; content: string }[] = [
    { role: 'system', content: systemPrompt },
    ...recent,
    { role: 'user', content: userPrompt },
  ];

  if (window.mathDeskDesktop?.chatLocalAi) {
    return window.mathDeskDesktop.chatLocalAi({
      baseUrl: config.baseUrl,
      apiKey: config.apiKey,
      model: config.model,
      temperature: config.temperature,
      messages,
    });
  }

  const baseUrl = config.baseUrl.trim().replace(/\/+$/, '');
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (config.apiKey.trim()) headers.Authorization = `Bearer ${config.apiKey.trim()}`;
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: config.model,
        messages,
        temperature: config.temperature,
      }),
    });
    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      return { ok: false, error: `HTTP ${res.status}: ${txt || res.statusText}` };
    }
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const content = data?.choices?.[0]?.message?.content;
    if (!content) return { ok: false, error: '模型返回为空' };
    return { ok: true, content };
  } catch (err) {
    return {
      ok: false,
      error: `无法连接本地模型（浏览器模式下 Ollama 需配置 OLLAMA_ORIGINS="*"，或使用桌面端运行）：${err instanceof Error ? err.message : String(err)}`,
    };
  }
}
