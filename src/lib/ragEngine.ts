import type {
  AiChatMessage,
  KnowledgeCard,
  NotebookEntry,
  QuestionEntry,
  RagChunkKind,
  RagConditionCheck,
  RagEvidenceChunk,
  RagQueryIntent,
  RagTrace,
  RagVerificationResult,
} from '../types';
import { chapterById, chapters } from '../data/chapters.ts';
import { knowledgeCards } from '../data/knowledge.ts';
import { overseasCardGuides } from '../data/overseasCardGuides.ts';
import { createBuiltinQuestions } from '../data/questions.ts';
import { getUniversityByChapterId } from '../data/universities.ts';
import { pedagogyByChapter } from '../data/universityPedagogy.ts';

const cardById = new Map<string, KnowledgeCard>(knowledgeCards.map((c) => [c.id, c]));

export const CHUNK_KIND_LABELS: Record<RagChunkKind, string> = {
  formula: '核心公式',
  condition: '前提条件',
  pitfall: '易错反例',
  mechanism: '原理解析',
  example: '分步例题',
  overseas: '海外直觉',
  pedagogy: '名校教法',
  question: '题库精析',
  mistake: '个人错题',
};

export const INTENT_LABELS: Record<RagQueryIntent, string> = {
  condition: '条件与边界核查',
  pitfall: '反例与易错排查',
  example: '分步例题示范',
  intuition: '直觉与名校视角',
  general: '综合精讲',
};

export interface CorpusChunk {
  id: string;
  kind: RagChunkKind;
  chapterId: string;
  sourceId: string;
  cardId?: string;
  title: string;
  text: string;
  snippet: string;
  titleTokens: string[];
  bodyTokens: string[];
  tokenSet: Set<string>;
}

const STOP_BIGRAMS = new Set([
  '什么', '怎么', '怎样', '如何', '为什', '什么', '时候', '可以', '请问', '一下', '的是', '这个', '那个',
  '哪些', '到底', '是不是', '能不能', '有没有', '为什么', '如果', '那么', '以及', '或者', '还是', '关于',
  '一个', '一些', '应该', '需要', '进行', '问题', '知识', '数学', '高数', '高等',
]);

const MATH_SYNONYMS: string[][] = [
  ['洛必达', 'lhopital', "l'hopital"],
  ['等价无穷小', '无穷小替换'],
  ['泰勒', 'taylor', 'maclaurin', '麦克劳林'],
  ['中值定理', 'rolle', '罗尔', 'lagrange', '拉格朗日', 'cauchy', '柯西'],
  ['黎曼', 'riemann'],
  ['欧拉', 'euler'],
  ['常微分方程', '微分方程', 'ode'],
  ['富比尼', 'fubini'],
  ['雅可比', 'jacobian'],
  ['格林公式', 'green'],
  ['高斯公式', 'gauss'],
  ['斯托克斯', 'stokes'],
  ['傅里叶', 'fourier'],
  ['吉布斯', 'gibbs'],
  ['海涅', 'heine'],
  ['epsilon', 'ε–n', 'ε-n'],
];

function normalizeMathText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/\\varepsilon|\\epsilon/g, ' epsilon ')
    .replace(/\\int/g, ' 积分 ')
    .replace(/\\sum/g, ' 级数 ')
    .replace(/\\lim/g, ' 极限 ')
    .replace(/\\partial/g, ' 偏导 ')
    .replace(/\\nabla/g, ' 梯度 ')
    .replace(/\\infty/g, ' 无穷 ')
    .replace(/\\to/g, ' 趋于 ')
    .replace(/\\left|\\right|\\cdot|\\quad|\\qquad|\\frac|\\sqrt/g, ' ')
    .replace(/f'\(|dy\/dx/g, ' 导数 ');
}

export function tokenizeMathQuery(text: string): string[] {
  const norm = normalizeMathText(text);
  const tokens = new Set<string>();

  for (const word of norm.split(/[\s,，。？！?!、；;：:()（）【】[\]{}$`'"“”‘’]+/)) {
    const clean = word.trim();
    if (clean.length >= 2 && /[a-z0-9]/.test(clean)) {
      tokens.add(clean);
    }
  }

  // Keep classic 0/0, |x| math idioms
  if (norm.includes('0/0')) tokens.add('0/0');
  if (norm.includes('|x|')) tokens.add('|x|');

  const hanOnly = norm.replace(/[^\u4e00-\u9fff]/g, '');
  for (let i = 0; i < hanOnly.length - 1; i += 1) {
    const bi = hanOnly.slice(i, i + 2);
    if (!STOP_BIGRAMS.has(bi)) tokens.add(bi);
    if (i + 3 <= hanOnly.length) {
      const tri = hanOnly.slice(i, i + 3);
      if (!STOP_BIGRAMS.has(tri)) tokens.add(tri);
    }
  }

  for (const group of MATH_SYNONYMS) {
    if (group.some((term) => norm.includes(term))) {
      for (const term of group) tokens.add(term);
    }
  }

  return Array.from(tokens);
}

function makeSnippet(raw: string, maxLen = 140): string {
  const clean = raw.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1)}…`;
}

function buildStaticChunk(
  id: string,
  kind: RagChunkKind,
  chapterId: string,
  sourceId: string,
  title: string,
  body: string,
  cardId?: string,
): CorpusChunk {
  const titleTokens = tokenizeMathQuery(title);
  const bodyTokens = tokenizeMathQuery(body);
  return {
    id,
    kind,
    chapterId,
    sourceId,
    cardId,
    title,
    text: `${title}：${body}`,
    snippet: makeSnippet(body),
    titleTokens,
    bodyTokens,
    tokenSet: new Set([...titleTokens, ...bodyTokens]),
  };
}

let cachedBuiltinChunks: CorpusChunk[] | null = null;
let cachedQuestions: QuestionEntry[] | null = null;

function getQuestions(): QuestionEntry[] {
  if (!cachedQuestions) cachedQuestions = createBuiltinQuestions();
  return cachedQuestions;
}

export function getBuiltinCorpusChunks(): CorpusChunk[] {
  if (cachedBuiltinChunks) return cachedBuiltinChunks;

  const list: CorpusChunk[] = [];
  for (const card of knowledgeCards) {
    list.push(
      buildStaticChunk(
        `${card.id}::formula`,
        'formula',
        card.chapterId,
        card.id,
        card.title,
        `${card.formula} ${card.statement} ${card.intuition} ${card.subtopics.join(' ')}`,
        card.id,
      ),
      buildStaticChunk(
        `${card.id}::condition`,
        'condition',
        card.chapterId,
        card.id,
        `${card.title}（前提条件）`,
        card.conditions.join('；'),
        card.id,
      ),
      buildStaticChunk(
        `${card.id}::pitfall`,
        'pitfall',
        card.chapterId,
        card.id,
        `${card.title}（易错边界）`,
        `${card.pitfall} ${card.examTips.join('；')}`,
        card.id,
      ),
      buildStaticChunk(
        `${card.id}::mechanism`,
        'mechanism',
        card.chapterId,
        card.id,
        `${card.title}（原理解析）`,
        `${card.explanation} ${card.deepDive.map((d) => `${d.heading} ${d.items.join(' ')}`).join(' ')}`,
        card.id,
      ),
      buildStaticChunk(
        `${card.id}::example`,
        'example',
        card.chapterId,
        card.id,
        `${card.title}（例题示范）`,
        `${card.example.prompt} ${card.example.steps.join(' ')} ${card.example.conclusion}`,
        card.id,
      ),
    );

    const guide = overseasCardGuides[card.id];
    if (guide) {
      list.push(
        buildStaticChunk(
          `${card.id}::overseas`,
          'overseas',
          card.chapterId,
          card.id,
          `${card.title}（海外直觉 · ${guide.englishTerm}）`,
          `${guide.course} ${guide.englishTerm} ${guide.analogy}`,
          card.id,
        ),
      );
    }
  }

  for (const ch of chapters) {
    const ped = pedagogyByChapter[ch.id];
    if (ped) {
      list.push(
        buildStaticChunk(
          `pedagogy::${ch.id}`,
          'pedagogy',
          ch.id,
          ch.id,
          `${ped.university} · ${ped.flagshipCourse}`,
          `${ped.tagline} ${ped.howTheyTeach} ${ped.extraInsights.map((i) => `${i.title} ${i.body}`).join(' ')}`,
        ),
      );
    }
  }

  for (const q of getQuestions()) {
    list.push(
      buildStaticChunk(
        `question::${q.id}`,
        'question',
        q.chapterId,
        q.id,
        `练习题：${q.title}`,
        `${q.topic} ${q.stem} ${q.hint} ${q.explanation}`,
      ),
    );
  }

  cachedBuiltinChunks = list;
  return list;
}

export function buildChapterCorpusChunks(
  allowedChapterIds?: string[],
  userMistakes: NotebookEntry[] = [],
): CorpusChunk[] {
  const allowedSet = allowedChapterIds && allowedChapterIds.length > 0 ? new Set(allowedChapterIds) : null;
  const base = allowedSet
    ? getBuiltinCorpusChunks().filter((c) => allowedSet.has(c.chapterId))
    : getBuiltinCorpusChunks();

  const mistakeChunks = userMistakes
    .filter((m) => !m.isExample && (!allowedSet || allowedSet.has(m.chapterId)))
    .map((m) =>
      buildStaticChunk(
        `mistake::${m.id}`,
        'mistake',
        m.chapterId,
        m.id,
        `个人错题：${m.title}`,
        `${m.question} ${m.error} ${m.discovery} ${m.correction}`,
      ),
    );

  return mistakeChunks.length > 0 ? [...base, ...mistakeChunks] : base;
}

export function analyzeAndRewriteQuery(
  query: string,
  recentHistory: AiChatMessage[] = [],
): {
  originalQuery: string;
  rewrittenQuery: string;
  intent: RagQueryIntent;
  intentLabel: string;
} {
  const trimmed = query.trim();
  const lower = trimmed.toLowerCase();

  let intent: RagQueryIntent = 'general';
  if (/反例|错|陷阱|失效|坑|为什么不行|不能直接|误区|错因/.test(lower)) {
    intent = 'pitfall';
  } else if (/条件|前提|满足|适用|要求|能不能用|何时成立|边界/.test(lower)) {
    intent = 'condition';
  } else if (/例题|怎么算|怎么求|步骤|示范|计算|求解|推导|解法/.test(lower)) {
    intent = 'example';
  } else if (/直觉|直观|几何意义|物理意义|本质|怎么理解|通俗|海外|名校/.test(lower)) {
    intent = 'intuition';
  }

  const isFollowUp =
    trimmed.length <= 22 &&
    /^(那|再|它|这个|这题|该定理|上面|为什么不行|再举|详细|怎么用|举个反例|举例)/.test(trimmed);

  let rewrittenQuery = trimmed;
  if (isFollowUp && recentHistory.length > 0) {
    const prevRef = [...recentHistory]
      .reverse()
      .find((m) => (m.role === 'assistant' && m.references && m.references.length > 0) || m.role === 'user');
    const anchor = prevRef?.references?.[0]?.title ?? prevRef?.content.slice(0, 28);
    if (anchor && !trimmed.includes(anchor)) {
      rewrittenQuery = `${anchor}：${trimmed}`;
    }
  }

  return {
    originalQuery: trimmed,
    rewrittenQuery,
    intent,
    intentLabel: INTENT_LABELS[intent],
  };
}

let cachedIdf: Map<string, number> | null = null;
let cachedAvgLen = 40;

function getGlobalBm25Stats(): { idf: Map<string, number>; avgLen: number } {
  if (cachedIdf) return { idf: cachedIdf, avgLen: cachedAvgLen };
  const all = getBuiltinCorpusChunks();
  const N = all.length;
  const df = new Map<string, number>();
  let totalLen = 0;

  for (const chunk of all) {
    totalLen += chunk.titleTokens.length * 2 + chunk.bodyTokens.length;
    for (const tok of chunk.tokenSet) {
      df.set(tok, (df.get(tok) ?? 0) + 1);
    }
  }

  const idf = new Map<string, number>();
  for (const [tok, freq] of df.entries()) {
    idf.set(tok, Math.log(1 + (N - freq + 0.5) / (freq + 0.5)));
  }

  cachedIdf = idf;
  cachedAvgLen = N > 0 ? totalLen / N : 40;
  return { idf, avgLen: cachedAvgLen };
}

function scoreChunkBm25(chunk: CorpusChunk, queryTokens: string[]): number {
  if (queryTokens.length === 0) return 0;
  const { idf, avgLen } = getGlobalBm25Stats();
  const k1 = 1.5;
  const b = 0.75;

  const tf = new Map<string, number>();
  for (const tok of chunk.titleTokens) tf.set(tok, (tf.get(tok) ?? 0) + 2.4);
  for (const tok of chunk.bodyTokens) tf.set(tok, (tf.get(tok) ?? 0) + 1.0);

  const docLen = chunk.titleTokens.length * 2 + chunk.bodyTokens.length;
  let score = 0;

  for (const tok of queryTokens) {
    const f = tf.get(tok) ?? 0;
    if (f <= 0) continue;
    const tokIdf = idf.get(tok) ?? 1.2;
    score += tokIdf * ((f * (k1 + 1)) / (f + k1 * (1 - b + b * (docLen / avgLen))));
  }
  return score;
}

function intentBoost(kind: RagChunkKind, intent: RagQueryIntent): number {
  if (intent === 'condition' && (kind === 'condition' || kind === 'pitfall')) return 1.35;
  if (intent === 'pitfall' && (kind === 'pitfall' || kind === 'mistake')) return 1.4;
  if (intent === 'example' && (kind === 'example' || kind === 'question')) return 1.35;
  if (intent === 'intuition' && (kind === 'overseas' || kind === 'pedagogy' || kind === 'formula')) return 1.35;
  if (kind === 'mistake') return 1.15;
  return 1.0;
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom > 0 ? dot / denom : 0;
}

export interface RankChunksResult {
  chunks: RagEvidenceChunk[];
  retrievalMode: 'bm25' | 'hybrid-rrf';
  inScopeBestBm25: number;
  mistakeAlertCount: number;
}

export function rankEvidenceChunks(params: {
  rewrittenQuery: string;
  intent: RagQueryIntent;
  chunks: CorpusChunk[];
  chapterHint?: string;
  queryEmbedding?: number[];
  chunkEmbeddings?: Map<string, number[]>;
  topK?: number;
}): RankChunksResult {
  const { rewrittenQuery, intent, chunks, chapterHint, queryEmbedding, chunkEmbeddings, topK = 5 } = params;
  const queryTokens = tokenizeMathQuery(rewrittenQuery);

  const scored = chunks.map((chunk) => {
    const rawBm25 = scoreChunkBm25(chunk, queryTokens);
    const hintBonus = chapterHint && chunk.chapterId === chapterHint ? 0.35 : 0;
    const bm25Weighted = (rawBm25 + hintBonus) * intentBoost(chunk.kind, intent);
    const vec = chunkEmbeddings?.get(chunk.id);
    const denseScore = queryEmbedding && vec ? cosineSimilarity(queryEmbedding, vec) : undefined;
    return { chunk, rawBm25, bm25Weighted, denseScore };
  });

  const inScopeBestBm25 = scored.reduce((m, s) => Math.max(m, s.rawBm25), 0);

  const bm25Order = [...scored].sort((a, b) => b.bm25Weighted - a.bm25Weighted);
  const bm25RankMap = new Map<string, number>();
  bm25Order.forEach((s, idx) => bm25RankMap.set(s.chunk.id, idx + 1));

  const hasDense = Boolean(queryEmbedding && chunkEmbeddings && chunkEmbeddings.size > 0);
  const denseRankMap = new Map<string, number>();
  if (hasDense) {
    const denseOrder = [...scored].sort((a, b) => (b.denseScore ?? -1) - (a.denseScore ?? -1));
    denseOrder.forEach((s, idx) => denseRankMap.set(s.chunk.id, idx + 1));
  }

  const rrfScored = scored.map((item) => {
    const rBm25 = bm25RankMap.get(item.chunk.id) ?? chunks.length;
    let rrf = 1 / (60 + rBm25);
    if (hasDense && item.denseScore !== undefined) {
      const rDense = denseRankMap.get(item.chunk.id) ?? chunks.length;
      rrf += 1 / (60 + rDense);
    }
    return { ...item, rrfScore: rrf * intentBoost(item.chunk.kind, intent) };
  });

  rrfScored.sort((a, b) => (hasDense ? b.rrfScore - a.rrfScore : b.bm25Weighted - a.bm25Weighted));

  // Pick diverse topK chunks (keep best mistake alert if matched, avoid >2 chunks from same card)
  const selected: typeof rrfScored = [];
  const cardCounts = new Map<string, number>();
  for (const item of rrfScored) {
    if (selected.length >= topK) break;
    if (item.rawBm25 <= 0 && (!hasDense || (item.denseScore ?? 0) <= 0.25)) continue;
    const key = item.chunk.cardId ?? item.chunk.id;
    const count = cardCounts.get(key) ?? 0;
    if (count >= 2) continue;
    cardCounts.set(key, count + 1);
    selected.push(item);
  }

  // Ensure at least 1 relevant mistake chunk surfaces if it scored meaningfully
  const bestMistake = rrfScored.find((s) => s.chunk.kind === 'mistake' && s.rawBm25 >= 1.5);
  if (bestMistake && !selected.some((s) => s.chunk.id === bestMistake.chunk.id)) {
    selected.unshift(bestMistake);
    if (selected.length > topK) selected.pop();
  }

  const evidence: RagEvidenceChunk[] = selected.map((item, idx) => ({
    id: item.chunk.id,
    label: `E${idx + 1}`,
    kind: item.chunk.kind,
    chapterId: item.chunk.chapterId,
    sourceId: item.chunk.sourceId,
    cardId: item.chunk.cardId,
    title: item.chunk.title,
    snippet: item.chunk.snippet,
    bm25Score: Number(item.rawBm25.toFixed(2)),
    denseScore: item.denseScore !== undefined ? Number(item.denseScore.toFixed(3)) : undefined,
    rrfScore: Number(item.rrfScore.toFixed(4)),
  }));

  return {
    chunks: evidence,
    retrievalMode: hasDense ? 'hybrid-rrf' : 'bm25',
    inScopeBestBm25,
    mistakeAlertCount: evidence.filter((e) => e.kind === 'mistake').length,
  };
}

export function detectOutOfScopeAbstention(params: {
  rewrittenQuery: string;
  allowedChapterIds?: string[];
  inScopeBestBm25: number;
}): {
  abstained: boolean;
  suggestedChapterId?: string;
  suggestedUniversity?: string;
} {
  const { rewrittenQuery, allowedChapterIds, inScopeBestBm25 } = params;
  if (!allowedChapterIds || allowedChapterIds.length === 0 || allowedChapterIds.length >= chapters.length) {
    return { abstained: inScopeBestBm25 < 1.6 };
  }

  const allowedSet = new Set(allowedChapterIds);
  const queryTokens = tokenizeMathQuery(rewrittenQuery);
  const allChunks = getBuiltinCorpusChunks();

  let globalBest = 0;
  let globalBestChapterId: string | undefined;
  for (const chunk of allChunks) {
    const score = scoreChunkBm25(chunk, queryTokens);
    if (score > globalBest) {
      globalBest = score;
      globalBestChapterId = chunk.chapterId;
    }
  }

  const outOfScopeBetter =
    Boolean(globalBestChapterId) &&
    !allowedSet.has(globalBestChapterId!) &&
    globalBest >= Math.max(4.5, inScopeBestBm25 * 1.65);

  const abstained = inScopeBestBm25 < 2.2 || outOfScopeBetter;
  if (!abstained) return { abstained: false };

  if (globalBestChapterId && !allowedSet.has(globalBestChapterId)) {
    const uni = getUniversityByChapterId(globalBestChapterId);
    return {
      abstained: true,
      suggestedChapterId: globalBestChapterId,
      suggestedUniversity: uni.university,
    };
  }

  return { abstained: true };
}

function extractConditionTerms(condition: string): string[] {
  return tokenizeMathQuery(condition).filter((t) => t.length >= 2);
}

export function verifyAnswerGroundedness(params: {
  answerText: string;
  chunks: RagEvidenceChunk[];
  abstained: boolean;
  suggestedChapterId?: string;
  suggestedUniversity?: string;
}): RagVerificationResult {
  const { answerText, chunks, abstained, suggestedChapterId, suggestedUniversity } = params;
  if (abstained) {
    return {
      status: 'abstained',
      coveredCount: 0,
      totalConditions: 0,
      checks: [],
      suggestedChapterId,
      suggestedUniversity,
    };
  }

  const primaryCard = chunks
    .map((c) => (c.cardId ? cardById.get(c.cardId) : undefined))
    .find((c): c is KnowledgeCard => Boolean(c));

  const conditions = (primaryCard?.conditions ?? []).slice(0, 4);
  if (conditions.length === 0) {
    return {
      status: 'verified',
      coveredCount: 0,
      totalConditions: 0,
      checks: [],
    };
  }

  const normalizedAnswer = normalizeMathText(answerText);
  const answerTokens = new Set(tokenizeMathQuery(answerText));

  const checks: RagConditionCheck[] = conditions.map((cond) => {
    const terms = extractConditionTerms(cond);
    const hitCount = terms.filter((t) => answerTokens.has(t) || normalizedAnswer.includes(t)).length;
    const covered = terms.length === 0 || hitCount >= Math.min(2, Math.max(1, Math.ceil(terms.length * 0.25)));
    return { condition: cond, covered };
  });

  const coveredCount = checks.filter((c) => c.covered).length;
  const status: 'verified' | 'caution' =
    coveredCount >= Math.max(1, Math.ceil(conditions.length * 0.5)) ? 'verified' : 'caution';

  return {
    status,
    coveredCount,
    totalConditions: conditions.length,
    checks,
  };
}

export function synthesizeOfflineRag2Reply(params: {
  originalQuery: string;
  rewrittenQuery: string;
  intent: RagQueryIntent;
  intentLabel: string;
  retrievalMode: 'bm25' | 'hybrid-rrf';
  chunks: RagEvidenceChunk[];
  abstained: boolean;
  suggestedChapterId?: string;
  suggestedUniversity?: string;
  allowedChapterIds?: string[];
  mistakeAlertCount: number;
}): {
  content: string;
  chapterId: string;
  references: { cardId: string; title: string; chapterId: string }[];
  ragTrace: RagTrace;
} {
  const {
    originalQuery,
    rewrittenQuery,
    intent,
    intentLabel,
    retrievalMode,
    chunks,
    abstained,
    suggestedChapterId,
    suggestedUniversity,
    allowedChapterIds,
    mistakeAlertCount,
  } = params;

  const fallbackChapterId = allowedChapterIds?.[0] ?? 'limits';

  if (abstained) {
    const currentUni = getUniversityByChapterId(fallbackChapterId);
    const suggestedCh = suggestedChapterId ? chapterById.get(suggestedChapterId) : undefined;
    const lines: string[] = [
      `【RAG 2.0 低置信度护栏 · ${currentUni.university}】`,
      `当前工作台已锁定在 **${currentUni.chapterLabel}**。围绕你的提问“${originalQuery}”，本章知识库与题库中未检索到高置信度依据，因此已触发拒答保护（避免跨章硬编）。`,
    ];
    if (suggestedCh && suggestedUniversity) {
      lines.push('');
      lines.push(`该主题更接近 **${suggestedCh.title}**（归属海外名校：**${suggestedUniversity}**）。`);
      lines.push('请点击右上角或侧边栏的 **「返回地球 · 切换章节」**，通过地球齿轮导航前往对应名校后再深入提问。');
    } else {
      lines.push('');
      lines.push('建议补充更具体的本章概念名称（如具体定理、函数表达式或题干条件），或返回地球齿轮导航切换至目标名校章节。');
    }

    const verification = verifyAnswerGroundedness({
      answerText: lines.join('\n'),
      chunks: [],
      abstained: true,
      suggestedChapterId,
      suggestedUniversity,
    });

    return {
      content: lines.join('\n'),
      chapterId: fallbackChapterId,
      references: [],
      ragTrace: {
        originalQuery,
        rewrittenQuery,
        intent,
        intentLabel,
        retrievalMode,
        abstained: true,
        mistakeAlertCount: 0,
        chunks: [],
        verification,
      },
    };
  }

  const primaryChunk = chunks.find((c) => c.kind !== 'mistake') ?? chunks[0];
  const primaryCard = primaryChunk?.cardId
    ? cardById.get(primaryChunk.cardId)
    : chunks.map((c) => (c.cardId ? cardById.get(c.cardId) : undefined)).find(Boolean);
  const activeChapterId = primaryChunk?.chapterId ?? fallbackChapterId;
  const chapter = chapterById.get(activeChapterId);
  const pedagogy = pedagogyByChapter[activeChapterId];
  const mistakeChunks = chunks.filter((c) => c.kind === 'mistake');
  const labelOf = (kind: RagChunkKind, cardId?: string) =>
    chunks.find((c) => c.kind === kind && (!cardId || c.cardId === cardId))?.label ??
    chunks.find((c) => c.cardId === cardId)?.label ??
    'E1';

  const lines: string[] = [];
  lines.push(`【RAG 2.0 混合检索精讲 · ${chapter?.title ?? '高等数学'} · 意图：${intentLabel}】`);

  if (mistakeChunks.length > 0) {
    lines.push('');
    lines.push(`⚠️ **历史错题预警 [${mistakeChunks[0].label}]**：你在本章曾记录过「${mistakeChunks[0].title.replace(/^个人错题：/, '')}」，核心避坑提示：${mistakeChunks[0].snippet}`);
  }

  if (primaryCard) {
    const guide = overseasCardGuides[primaryCard.id];
    const formulaTag = labelOf('formula', primaryCard.id);
    const condTag = labelOf('condition', primaryCard.id);
    const pitfallTag = labelOf('pitfall', primaryCard.id);
    const exTag = labelOf('example', primaryCard.id);
    const ovTag = labelOf('overseas', primaryCard.id);

    if (intent === 'condition') {
      lines.push('');
      lines.push(`**1. 适用前提条件清单 [${condTag}]**：`);
      primaryCard.conditions.forEach((c, idx) => lines.push(`${idx + 1}. ${c}`));
      lines.push('');
      lines.push(`**2. 失效边界与反例警示 [${pitfallTag}]**：${primaryCard.pitfall}`);
      lines.push('');
      lines.push(`**3. 对应核心公式 [${formulaTag}]**：$$${primaryCard.formula}$$`);
    } else if (intent === 'pitfall') {
      lines.push('');
      lines.push(`**1. 高频失效陷阱与反例 [${pitfallTag}]**：${primaryCard.pitfall}`);
      lines.push('');
      lines.push(`**2. 为什么容易踩坑（原理解析）**：${primaryCard.explanation}`);
      lines.push('');
      lines.push(`**3. 必须先核对的前提条件 [${condTag}]**：`);
      primaryCard.conditions.forEach((c, idx) => lines.push(`${idx + 1}. ${c}`));
      lines.push('');
      lines.push(`**4. 核心结论 [${formulaTag}]**：$$${primaryCard.formula}$$`);
    } else if (intent === 'example') {
      lines.push('');
      lines.push(`**1. 分步例题示范 [${exTag}]**：${primaryCard.example.prompt}`);
      primaryCard.example.steps.forEach((st, idx) => lines.push(`步骤 ${idx + 1}：${st}`));
      lines.push(`结论：${primaryCard.example.conclusion}`);
      lines.push('');
      lines.push(`**2. 套用前先查条件 [${condTag}]**：`);
      primaryCard.conditions.forEach((c, idx) => lines.push(`${idx + 1}. ${c}`));
    } else if (intent === 'intuition') {
      if (guide) {
        lines.push('');
        lines.push(`**1. 海外名校直觉（${guide.course} · ${guide.englishTerm}）[${ovTag}]**：${guide.analogy}`);
      }
      lines.push('');
      lines.push(`**2. 一句话图像直觉 [${formulaTag}]**：${primaryCard.intuition}`);
      lines.push('');
      lines.push(`**3. 核心公式与严谨边界 [${condTag}]**：$$${primaryCard.formula}$$`);
      primaryCard.conditions.forEach((c, idx) => lines.push(`${idx + 1}. ${c}`));
    } else {
      lines.push('');
      lines.push(`**核心定位**：**${primaryCard.title}**（${primaryCard.kind}）[${formulaTag}]`);
      lines.push(`$$${primaryCard.formula}$$`);
      lines.push(`一句话直觉：${primaryCard.intuition}`);
      lines.push('');
      lines.push(`**使用前必查条件 [${condTag}]**：`);
      primaryCard.conditions.forEach((c, idx) => lines.push(`${idx + 1}. ${c}`));
      lines.push('');
      lines.push(`**高频易错警示 [${pitfallTag}]**：${primaryCard.pitfall}`);
      if (guide) {
        lines.push('');
        lines.push(`**海外名校直觉 [${ovTag}]**（${guide.course}）：${guide.analogy}`);
      }
    }
  } else if (chunks.length > 0) {
    lines.push('');
    for (const c of chunks.slice(0, 3)) {
      lines.push(`- **[${c.label}] ${c.title}**：${c.snippet}`);
    }
  }

  const questionChunk = chunks.find((c) => c.kind === 'question');
  if (questionChunk) {
    lines.push('');
    lines.push(`**同步练习推荐 [${questionChunk.label}]**：${questionChunk.title} — ${questionChunk.snippet}`);
  } else if (pedagogy) {
    lines.push('');
    lines.push(`**${pedagogy.university} 教法提示**：${pedagogy.tagline}`);
  }

  lines.push('');
  lines.push('提示：展开下方「RAG 2.0 检索与核验轨迹」可查看每条依据与条件核验明细；若发现推理疏漏，可点击「发现 AI 出错 → 一键记入纠错本（附录二）」。');

  const content = lines.join('\n');
  const verification = verifyAnswerGroundedness({
    answerText: content,
    chunks,
    abstained: false,
  });

  const refMap = new Map<string, { cardId: string; title: string; chapterId: string }>();
  for (const c of chunks) {
    if (c.cardId && !refMap.has(c.cardId)) {
      const card = cardById.get(c.cardId);
      if (card) refMap.set(c.cardId, { cardId: card.id, title: card.title, chapterId: card.chapterId });
    }
  }

  return {
    content,
    chapterId: activeChapterId,
    references: Array.from(refMap.values()).slice(0, 3),
    ragTrace: {
      originalQuery,
      rewrittenQuery,
      intent,
      intentLabel,
      retrievalMode,
      abstained: false,
      mistakeAlertCount,
      chunks,
      verification,
    },
  };
}
