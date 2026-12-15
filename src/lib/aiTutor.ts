import type {
  AiChatMessage,
  AiTutorConfig,
  KnowledgeCard,
  NotebookEntry,
  QuestionEntry,
  RagEvidenceChunk,
  RagTrace,
} from '../types';
import { knowledgeCards } from '../data/knowledge.ts';
import { createBuiltinQuestions } from '../data/questions.ts';
import {
  analyzeAndRewriteQuery,
  buildChapterCorpusChunks,
  detectOutOfScopeAbstention,
  rankEvidenceChunks,
  synthesizeOfflineRag2Reply,
  verifyAnswerGroundedness,
  type CorpusChunk,
} from './ragEngine.ts';

const cardById = new Map<string, KnowledgeCard>(knowledgeCards.map((c) => [c.id, c]));

const CONFIG_KEY = 'mathdesk.ai.config.v1';
const HISTORY_KEY = 'mathdesk.ai.history.v1';
const EMBEDDING_CACHE_PREFIX = 'mathdesk.ai.emb.v1';

export function defaultAiTutorConfig(): AiTutorConfig {
  return {
    mode: 'offline',
    baseUrl: 'http://127.0.0.1:11434/v1',
    model: 'qwen2.5:7b',
    embeddingModel: '',
    apiKey: '',
    temperature: 0.3,
    enableDeepVerify: false,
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
      embeddingModel: typeof parsed.embeddingModel === 'string' ? parsed.embeddingModel.trim() : '',
      apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey : '',
      temperature: typeof parsed.temperature === 'number' && parsed.temperature >= 0 && parsed.temperature <= 1.5 ? parsed.temperature : base.temperature,
      enableDeepVerify: Boolean(parsed.enableDeepVerify),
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
  const analyzed = analyzeAndRewriteQuery(query);
  const chunks = buildChapterCorpusChunks(allowedChapterIds);
  const ranked = rankEvidenceChunks({
    rewrittenQuery: analyzed.rewrittenQuery,
    intent: analyzed.intent,
    chunks,
    chapterHint,
    topK: 5,
  });

  const cardSet = new Map<string, KnowledgeCard>();
  const qIds = new Set<string>();
  for (const ch of ranked.chunks) {
    if (ch.cardId) {
      const card = cardById.get(ch.cardId);
      if (card && !cardSet.has(card.id)) cardSet.set(card.id, card);
    }
    if (ch.kind === 'question') qIds.add(ch.sourceId);
  }

  const cards = Array.from(cardSet.values()).slice(0, 3);
  if (cards.length === 0) {
    const allowedSet = allowedChapterIds && allowedChapterIds.length > 0 ? new Set(allowedChapterIds) : null;
    for (const c of knowledgeCards) {
      if (!allowedSet || allowedSet.has(c.chapterId)) {
        if (!chapterHint || c.chapterId === chapterHint) cards.push(c);
      }
      if (cards.length >= 3) break;
    }
  }

  const questions = getQuestions().filter((q) => qIds.has(q.id)).slice(0, 2);
  const primaryChapterId = cards[0]?.chapterId ?? chapterHint ?? allowedChapterIds?.[0] ?? 'limits';

  return {
    cards,
    questions,
    chapterId: primaryChapterId,
  };
}

export function generateOfflineTutorReply(
  query: string,
  chapterHint?: string,
  allowedChapterIds?: string[],
  userMistakes: NotebookEntry[] = [],
  recentHistory: AiChatMessage[] = [],
): {
  content: string;
  chapterId: string;
  references: { cardId: string; title: string; chapterId: string }[];
  ragTrace: RagTrace;
} {
  const analyzed = analyzeAndRewriteQuery(query, recentHistory);
  const chunks = buildChapterCorpusChunks(allowedChapterIds, userMistakes);
  const ranked = rankEvidenceChunks({
    rewrittenQuery: analyzed.rewrittenQuery,
    intent: analyzed.intent,
    chunks,
    chapterHint,
    topK: 5,
  });
  const abstention = detectOutOfScopeAbstention({
    rewrittenQuery: analyzed.rewrittenQuery,
    allowedChapterIds,
    inScopeBestBm25: ranked.inScopeBestBm25,
  });

  return synthesizeOfflineRag2Reply({
    originalQuery: analyzed.originalQuery,
    rewrittenQuery: analyzed.rewrittenQuery,
    intent: analyzed.intent,
    intentLabel: analyzed.intentLabel,
    retrievalMode: ranked.retrievalMode,
    chunks: abstention.abstained ? [] : ranked.chunks,
    abstained: abstention.abstained,
    suggestedChapterId: abstention.suggestedChapterId,
    suggestedUniversity: abstention.suggestedUniversity,
    allowedChapterIds,
    mistakeAlertCount: abstention.abstained ? 0 : ranked.mistakeAlertCount,
  });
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

export async function fetchLocalEmbeddings(
  config: AiTutorConfig,
  input: string[],
): Promise<number[][] | null> {
  const model = config.embeddingModel.trim();
  if (!model || input.length === 0) return null;

  if (window.mathDeskDesktop?.embedLocalAi) {
    const res = await window.mathDeskDesktop.embedLocalAi({
      baseUrl: config.baseUrl,
      apiKey: config.apiKey,
      model,
      input,
    });
    return res.ok && Array.isArray(res.embeddings) ? res.embeddings : null;
  }

  const baseUrl = config.baseUrl.trim().replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(baseUrl)) return null;
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (config.apiKey.trim()) headers.Authorization = `Bearer ${config.apiKey.trim()}`;
    const res = await fetch(`${baseUrl}/embeddings`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ model, input }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { data?: { index?: number; embedding?: number[] }[] };
    const rows = Array.isArray(data?.data) ? [...data.data] : [];
    rows.sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
    const embeddings = rows.map((r) => r.embedding).filter((v): v is number[] => Array.isArray(v));
    return embeddings.length === input.length ? embeddings : null;
  } catch {
    return null;
  }
}

async function loadOrComputeScopedChunkEmbeddings(
  config: AiTutorConfig,
  chunks: CorpusChunk[],
  scopeKey: string,
): Promise<Map<string, number[]> | null> {
  const model = config.embeddingModel.trim();
  if (!model || chunks.length === 0) return null;

  const cacheKey = `${EMBEDDING_CACHE_PREFIX}.${model}.${scopeKey}`;
  let cached: Record<string, number[]> = {};
  try {
    const raw = window.localStorage.getItem(cacheKey);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, number[]>;
      if (parsed && typeof parsed === 'object') cached = parsed;
    }
  } catch {
    cached = {};
  }

  const missing = chunks.filter((c) => !Array.isArray(cached[c.id]));
  if (missing.length > 0) {
    const batch = missing.slice(0, 64);
    const vecs = await fetchLocalEmbeddings(
      config,
      batch.map((c) => c.text.slice(0, 420)),
    );
    if (!vecs) return null;
    batch.forEach((c, idx) => {
      cached[c.id] = vecs[idx];
    });
    try {
      window.localStorage.setItem(cacheKey, JSON.stringify(cached));
    } catch {
      // Ignore storage quota overflow; in-memory map still works for this turn.
    }
  }

  const map = new Map<string, number[]>();
  for (const c of chunks) {
    const vec = cached[c.id];
    if (Array.isArray(vec)) map.set(c.id, vec);
  }
  return map.size > 0 ? map : null;
}

async function callLocalChatCompletion(
  config: AiTutorConfig,
  messages: { role: 'system' | 'user' | 'assistant'; content: string }[],
  temperature = config.temperature,
): Promise<{ ok: boolean; content?: string; error?: string }> {
  if (window.mathDeskDesktop?.chatLocalAi) {
    return window.mathDeskDesktop.chatLocalAi({
      baseUrl: config.baseUrl,
      apiKey: config.apiKey,
      model: config.model,
      temperature,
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
        temperature,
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

export async function sendLocalLlmChat(
  config: AiTutorConfig,
  history: AiChatMessage[],
  userPrompt: string,
  ragChunks: RagEvidenceChunk[],
): Promise<{ ok: boolean; content?: string; error?: string }> {
  const contextText = ragChunks
    .map((c) => `[${c.label}]（${c.kind}）${c.title}\n依据：${c.snippet}`)
    .join('\n\n');

  const systemPrompt = [
    '你是 MathDesk 的高等数学/数学分析苏格拉底式 AI 助教（RAG 2.0 证据约束模式）。',
    '请严格遵守以下教学原则：',
    '1. 回答中所有数学符号与公式使用 KaTeX 语法（行内 $...$，独立公式 $$...$$）。',
    '2. 任何定理/法则（如洛必达、中值定理、Green公式、逐项求导等）必须先核对并明示适用前提条件。',
    '3. 先用直观语言点出几何/物理图像，再给严谨步骤；必要时给出反例提醒。',
    '4. 必须基于下方编号证据块 [E1]..[E5] 作答并在对应结论后标注如 [E1]、[E2]；若存在个人错题证据块，请先提醒用户避坑：',
    contextText,
  ].join('\n');

  const recent = history.slice(-6).map((m) => ({
    role: m.role,
    content: m.content,
  }));

  return callLocalChatCompletion(config, [
    { role: 'system', content: systemPrompt },
    ...recent,
    { role: 'user', content: userPrompt },
  ]);
}

async function runSelfRagCritic(
  config: AiTutorConfig,
  userPrompt: string,
  draftAnswer: string,
  ragChunks: RagEvidenceChunk[],
): Promise<string | undefined> {
  const evidenceText = ragChunks.map((c) => `[${c.label}] ${c.title}: ${c.snippet}`).join('\n');
  const res = await callLocalChatCompletion(
    config,
    [
      {
        role: 'system',
        content: '你是严谨的数学分析审稿助教。请对照给定证据块核查草稿回答是否遗漏了关键前提条件或存在越界推论，只用 1–2 句中文给出客观核查结论。',
      },
      {
        role: 'user',
        content: `问题：${userPrompt}\n\n证据块：\n${evidenceText}\n\n待核查回答：\n${draftAnswer}`,
      },
    ],
    0.1,
  );
  return res.ok && res.content ? res.content.trim() : undefined;
}

export interface Rag2PipelineResult {
  content: string;
  chapterId: string;
  mode: 'offline' | 'local-llm';
  modelLabel: string;
  references: { cardId: string; title: string; chapterId: string }[];
  ragTrace: RagTrace;
  errorBanner?: string;
}

export async function runRag2Pipeline(params: {
  prompt: string;
  chapterHint?: string;
  allowedChapterIds?: string[];
  history: AiChatMessage[];
  config: AiTutorConfig;
  userMistakes?: NotebookEntry[];
}): Promise<Rag2PipelineResult> {
  const { prompt, chapterHint, allowedChapterIds, history, config, userMistakes = [] } = params;
  const analyzed = analyzeAndRewriteQuery(prompt, history);
  const corpusChunks = buildChapterCorpusChunks(allowedChapterIds, userMistakes);

  let queryEmbedding: number[] | undefined;
  let chunkEmbeddings: Map<string, number[]> | undefined;

  if (config.mode === 'local-llm' && config.embeddingModel.trim()) {
    const scopeKey = (allowedChapterIds && allowedChapterIds.length > 0 ? allowedChapterIds.join('_') : 'all');
    const [qVecs, cMap] = await Promise.all([
      fetchLocalEmbeddings(config, [analyzed.rewrittenQuery]),
      loadOrComputeScopedChunkEmbeddings(config, corpusChunks, scopeKey),
    ]);
    if (qVecs && qVecs[0] && cMap) {
      queryEmbedding = qVecs[0];
      chunkEmbeddings = cMap;
    }
  }

  const ranked = rankEvidenceChunks({
    rewrittenQuery: analyzed.rewrittenQuery,
    intent: analyzed.intent,
    chunks: corpusChunks,
    chapterHint,
    queryEmbedding,
    chunkEmbeddings,
    topK: 5,
  });

  const abstention = detectOutOfScopeAbstention({
    rewrittenQuery: analyzed.rewrittenQuery,
    allowedChapterIds,
    inScopeBestBm25: ranked.inScopeBestBm25,
  });

  if (abstention.abstained || config.mode === 'offline') {
    const offline = synthesizeOfflineRag2Reply({
      originalQuery: analyzed.originalQuery,
      rewrittenQuery: analyzed.rewrittenQuery,
      intent: analyzed.intent,
      intentLabel: analyzed.intentLabel,
      retrievalMode: ranked.retrievalMode,
      chunks: abstention.abstained ? [] : ranked.chunks,
      abstained: abstention.abstained,
      suggestedChapterId: abstention.suggestedChapterId,
      suggestedUniversity: abstention.suggestedUniversity,
      allowedChapterIds,
      mistakeAlertCount: abstention.abstained ? 0 : ranked.mistakeAlertCount,
    });
    return {
      ...offline,
      mode: 'offline',
      modelLabel: abstention.abstained
        ? 'RAG 2.0 低置信度护栏'
        : `MathDesk RAG 2.0 离线引擎（${ranked.retrievalMode === 'hybrid-rrf' ? '混合' : 'BM25'}）`,
    };
  }

  const llmRes = await sendLocalLlmChat(config, history, prompt, ranked.chunks);
  if (llmRes.ok && llmRes.content) {
    const verification = verifyAnswerGroundedness({
      answerText: llmRes.content,
      chunks: ranked.chunks,
      abstained: false,
    });
    if (config.enableDeepVerify) {
      const critic = await runSelfRagCritic(config, prompt, llmRes.content, ranked.chunks);
      if (critic) verification.criticSummary = critic;
    }

    const refMap = new Map<string, { cardId: string; title: string; chapterId: string }>();
    for (const c of ranked.chunks) {
      if (c.cardId && !refMap.has(c.cardId)) {
        const card = cardById.get(c.cardId);
        if (card) refMap.set(c.cardId, { cardId: card.id, title: card.title, chapterId: card.chapterId });
      }
    }

    const primaryChapterId = ranked.chunks[0]?.chapterId ?? chapterHint ?? allowedChapterIds?.[0] ?? 'limits';
    return {
      content: llmRes.content,
      chapterId: primaryChapterId,
      mode: 'local-llm',
      modelLabel: `${config.model || 'Local LLM'} · RAG 2.0`,
      references: Array.from(refMap.values()).slice(0, 3),
      ragTrace: {
        originalQuery: analyzed.originalQuery,
        rewrittenQuery: analyzed.rewrittenQuery,
        intent: analyzed.intent,
        intentLabel: analyzed.intentLabel,
        retrievalMode: ranked.retrievalMode,
        abstained: false,
        mistakeAlertCount: ranked.mistakeAlertCount,
        chunks: ranked.chunks,
        verification,
      },
    };
  }

  const fallback = synthesizeOfflineRag2Reply({
    originalQuery: analyzed.originalQuery,
    rewrittenQuery: analyzed.rewrittenQuery,
    intent: analyzed.intent,
    intentLabel: analyzed.intentLabel,
    retrievalMode: ranked.retrievalMode,
    chunks: ranked.chunks,
    abstained: false,
    allowedChapterIds,
    mistakeAlertCount: ranked.mistakeAlertCount,
  });
  return {
    ...fallback,
    mode: 'offline',
    modelLabel: '离线回退（RAG 2.0 BM25）',
    errorBanner: llmRes.error || '本地大模型调用失败，已自动回退为 RAG 2.0 离线引擎回答。',
  };
}
