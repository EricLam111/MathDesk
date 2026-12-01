export type ViewId = 'knowledge' | 'lab' | 'questions' | 'notebook';
export type ChapterLabId = 'epsilon' | 'euler' | 'projection' | 'polar' | 'circulation';
export type LabId = 'paths' | 'riemann' | 'taylor' | 'fourier' | ChapterLabId;

export type QuestionType = 'choice' | 'short';
export type QuestionDifficulty = '基础' | '中等' | '提高';
export type QuestionStatus = 'unseen' | 'review' | 'mastered';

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
}

export type QuestionDraft = Omit<QuestionEntry, 'id' | 'createdAt' | 'updatedAt'>;

export interface NoteRequest {
  title: string;
  chapterId: string;
  question: string;
  error: string;
  correction: string;
  reference: string;
  questionId?: string;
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

export type NotebookKind = 'mistake' | 'ai';
export type MasteryStatus = 'review' | 'learning' | 'mastered';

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
