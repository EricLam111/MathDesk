export type ViewId = 'knowledge' | 'lab' | 'geodraw' | 'questions' | 'tutor' | 'notebook' | 'daily';
export type ChapterLabId = 'epsilon' | 'euler' | 'projection' | 'polar' | 'circulation';
export type LabId = 'paths' | 'riemann' | 'taylor' | 'fourier' | ChapterLabId;

export type QuestionType = 'choice' | 'short';
export type QuestionDifficulty = '基础' | '中等' | '提高';
export type QuestionStatus = 'unseen' | 'review' | 'mastered';

export interface SolutionStep {
  equation: string;
  prompt: string;
  options: string[];
  answer: number;
  explanation: string;
}

export interface GraphPoint {
  x: number;
  y: number;
  label?: string;
  hollow?: boolean;
  color?: string;
}

export interface GraphCurve {
  fn: string;
  color?: string;
  dashed?: boolean;
  label?: string;
}

export interface GraphSpec {
  caption?: string;
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  curves: GraphCurve[];
  shade?: { fn: string; from: number; to: number; color?: string };
  asymptotes?: { x?: number; y?: number; label?: string }[];
  points?: GraphPoint[];
}

export interface QuestionEntry {
  id: string;
  title: string;
  chapterId: string;
  topic: string;
  type: QuestionType;
  stem: string;
  options: string[];
  answer: string;
  explanation: string;
  hint: string;
  difficulty: QuestionDifficulty;
  source: string;
  status: QuestionStatus;
  createdAt: string;
  updatedAt: string;
  isExample?: boolean;
  answerCheck?: 'manual' | 'exact';
  acceptedAnswers?: string[];
  steps?: SolutionStep[];
  graph?: GraphSpec;
}

export type QuestionDraft = Omit<QuestionEntry, 'id' | 'createdAt' | 'updatedAt'>;

export type NotebookKind = 'mistake' | 'ai';
export type MasteryStatus = 'review' | 'learning' | 'mastered';

export interface NoteRequest {
  title: string;
  chapterId: string;
  question: string;
  error: string;
  correction: string;
  reference: string;
  questionId?: string;
  kind?: NotebookKind;
  discovery?: string;
  prompt?: string;
  rawResponse?: string;
  model?: string;
  conversationDate?: string;
}

export interface TutorRequest {
  prompt: string;
  chapterId?: string;
  contextTitle?: string;
  contextSnippet?: string;
}

export interface AiTutorConfig {
  mode: 'offline' | 'local-llm';
  baseUrl: string;
  model: string;
  embeddingModel: string;
  apiKey: string;
  temperature: number;
  enableDeepVerify: boolean;
}

export type RagChunkKind =
  | 'formula'
  | 'condition'
  | 'pitfall'
  | 'mechanism'
  | 'example'
  | 'overseas'
  | 'pedagogy'
  | 'question'
  | 'mistake';

export type RagQueryIntent = 'condition' | 'pitfall' | 'example' | 'intuition' | 'general';

export interface RagEvidenceChunk {
  id: string;
  label: string;
  kind: RagChunkKind;
  chapterId: string;
  sourceId: string;
  cardId?: string;
  title: string;
  snippet: string;
  bm25Score: number;
  denseScore?: number;
  rrfScore: number;
}

export interface RagConditionCheck {
  condition: string;
  covered: boolean;
}

export interface RagVerificationResult {
  status: 'verified' | 'caution' | 'abstained';
  coveredCount: number;
  totalConditions: number;
  checks: RagConditionCheck[];
  criticSummary?: string;
  suggestedChapterId?: string;
  suggestedUniversity?: string;
}

export interface RagTrace {
  originalQuery: string;
  rewrittenQuery: string;
  intent: RagQueryIntent;
  intentLabel: string;
  retrievalMode: 'bm25' | 'hybrid-rrf';
  abstained: boolean;
  mistakeAlertCount: number;
  chunks: RagEvidenceChunk[];
  verification: RagVerificationResult;
}

export interface AiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  mode: 'offline' | 'local-llm';
  modelLabel?: string;
  chapterId?: string;
  references?: { cardId: string; title: string; chapterId: string }[];
  sourcePrompt?: string;
  ragTrace?: RagTrace;
}

export interface Chapter {
  id: string;
  order: number;
  title: string;
  shortTitle: string;
  subtitle: string;
  color: string;
  summary: string;
  questions: string[];
  topics: string[];
}

export type CardKind = '定义' | '定理' | '方法' | '反例';

export interface DeepBlock {
  heading: string;
  items: string[];
}

export interface WorkedExample {
  prompt: string;
  steps: string[];
  conclusion: string;
}

export interface KnowledgeCard {
  id: string;
  chapterId: string;
  title: string;
  kind: CardKind;
  formula: string;
  statement: string;
  /** 一句话直觉：先用生活化语言建立图像，再读形式化表述。 */
  intuition: string;
  /** 检索练习：先自己作答，再展开参考答案（渲染在例题之后）。 */
  selfCheck: { question: string; answer: string };
  conditions: string[];
  explanation: string;
  pitfall: string;
  reference: string;
  related: string[];
  subtopics: string[];
  deepDive: DeepBlock[];
  example: WorkedExample;
  examTips: string[];
}

export interface NotebookEntry {
  id: string;
  kind: NotebookKind;
  title: string;
  chapterId: string;
  question: string;
  error: string;
  discovery: string;
  correction: string;
  reference: string;
  prompt: string;
  rawResponse: string;
  status: MasteryStatus;
  createdAt: string;
  updatedAt: string;
  isExample?: boolean;
  model?: string;
  conversationDate?: string;
  questionId?: string;
}

export type NotebookDraft = Omit<NotebookEntry, 'id' | 'createdAt' | 'updatedAt'>;

export type QuotaMode = 'manual' | 'deadline';

export interface DailyQuestSettings {
  selectedChapterIds: string[];
  quotaMode: QuotaMode;
  manualMathQuota: number;
  targetDate: string; // YYYY-MM-DD
}

export interface DailyQuestProgress {
  date: string; // YYYY-MM-DD
  mathCompletedIds: string[];
  mathFailedIds: string[];
}

export interface DesktopStoreSnapshot {
  questions?: QuestionEntry[];
  notebook?: NotebookEntry[];
  questSettings?: Partial<DailyQuestSettings>;
  questProgress?: DailyQuestProgress;
  theme?: 'light' | 'dark';
  updatedAt?: string;
}

export interface MathDeskDesktopApi {
  isDesktop: boolean;
  loadStore: () => Promise<DesktopStoreSnapshot>;
  saveStorePatch: (patch: DesktopStoreSnapshot) => Promise<DesktopStoreSnapshot>;
  onStoreUpdated: (callback: (snapshot: DesktopStoreSnapshot) => void) => () => void;
  onNavigateView: (callback: (view: ViewId) => void) => () => void;
  onDrawerToggleRequest: (callback: () => void) => () => void;
  pingLocalAi: (config: { baseUrl: string; apiKey?: string }) => Promise<{ ok: boolean; models: string[]; error?: string }>;
  chatLocalAi: (payload: {
    baseUrl: string;
    apiKey?: string;
    model: string;
    temperature?: number;
    messages: { role: 'system' | 'user' | 'assistant'; content: string }[];
  }) => Promise<{ ok: boolean; content?: string; error?: string }>;
  embedLocalAi?: (payload: {
    baseUrl: string;
    apiKey?: string;
    model: string;
    input: string[];
  }) => Promise<{ ok: boolean; embeddings?: number[][]; error?: string }>;
  setDrawerExpanded: (expanded: boolean) => Promise<boolean>;
  openMainWindow: (view?: ViewId) => Promise<boolean>;
  toggleDrawer: () => Promise<boolean>;
  getAutoStart: () => Promise<boolean>;
  setAutoStart: (enabled: boolean) => Promise<boolean>;
  createDesktopShortcut: () => Promise<{ ok: boolean; path: string; error?: string }>;
  getDefaultPaths: () => Promise<{ storePath: string }>;
}

declare global {
  interface Window {
    mathDeskDesktop?: MathDeskDesktopApi;
  }
}
