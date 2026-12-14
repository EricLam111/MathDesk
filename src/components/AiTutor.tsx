import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Bot,
  CheckCircle2,
  Cpu,
  RefreshCw,
  Send,
  Settings2,
  Sparkles,
  Trash2,
  WifiOff,
} from 'lucide-react';
import type { AiChatMessage, AiTutorConfig, NoteRequest, TutorRequest } from '../types';
import { chapterById } from '../data/chapters';
import {
  generateOfflineTutorReply,
  loadAiChatHistory,
  loadAiTutorConfig,
  pingLocalLlm,
  retrieveMathContext,
  saveAiChatHistory,
  saveAiTutorConfig,
  sendLocalLlmChat,
} from '../lib/aiTutor';
import { Notice } from './Controls';
import { RichText } from './RichText';

interface AiTutorProps {
  tutorRequest: (TutorRequest & { requestId: number }) | null;
  onRequestHandled: () => void;
  onAddNote: (request: NoteRequest) => void;
  onOpenKnowledgeChapter: (chapterId: string) => void;
  allowedChapterIds?: string[];
  scopeLabel?: string;
  historyStorageKey?: string;
}

const DEFAULT_QUICK_PROMPTS = [
  '洛必达法则什么时候会失效？怎么判断？',
  '连续、偏导存在和全微分可微到底是什么关系？',
  '幂级数求出收敛半径后，为什么必须单独查两个端点？',
  '为什么向量场旋度处处为零，沿闭曲线积分却可能不为 0？',
  '等价无穷小为什么在加减法里不能直接替换？',
];

const CHAPTER_QUICK_PROMPTS: Record<string, string[]> = {
  limits: [
    '等价无穷小为什么在加减法里不能直接替换？',
    'ε–N 定义中，如果只验证前 1000 项落入误差带能算收敛吗？',
    '左右极限存在且相等，为什么还需要看函数值才能判断连续？',
  ],
  derivative: [
    '连续一定可导吗？为什么 f(x)=|x| 在原点不可导？',
    '参数方程求二阶导数时，为什么不能直接对 t 求两次导再相除？',
  ],
  mvt: [
    '洛必达法则什么时候会失效？怎么判断？',
    'Taylor 公式中的 Peano 余项与 Lagrange 余项分别在什么题型使用？',
  ],
  antiderivative: [
    '分部积分法选择 u 和 dv 的“反对幂三指”口诀背后有什么规律？',
    '第一类换元（凑微分）和第二类换元（三角/根式代换）各适合什么结构？',
  ],
  integral: [
    '变上限积分函数求导时，上下限都含 x 该怎么处理？',
    '反常积分的无穷限与瑕点同时出现时，为什么必须拆开分别判断收敛？',
  ],
  'integral-app': [
    '微元法求旋转体体积时，什么时候用圆盘/垫圈法，什么时候用柱壳法？',
    '用定积分算物理做功或液体静压力时，如何正确选取微元坐标？',
  ],
  ode: [
    '二阶常系数非齐次线性微分方程的特解，为什么特征根重根时要乘 x^k？',
    '可分离变量方程与一阶线性非齐次方程的常数变易法有什么区别？',
  ],
  geometry: [
    '向量的数量积与向量积在几何意义和定向判断上有什么本质区别？',
    '如何判断空间直线与平面之间的平行、垂直及交线求法？',
  ],
  multivariable: [
    '连续、偏导存在和全微分可微到底是什么关系？',
    '为什么沿所有直线路径极限都存在且相等，重极限仍可能不存在？',
  ],
  'multiple-integral': [
    '二重积分在什么情况下应当交换积分次序或改用极坐标？',
    '三重积分的柱面坐标与球面坐标 Jacobian 分别是多少？为什么？',
  ],
  'field-integral': [
    '为什么向量场旋度处处为零，沿闭曲线积分却可能不为 0？',
    'Green 公式、Gauss 公式和 Stokes 公式的定向法则如何统一记忆？',
  ],
  series: [
    '幂级数求出收敛半径后，为什么必须单独查两个端点？',
    '级数绝对收敛与条件收敛的本质区别是什么？Fourier 级数在间断点收敛到哪？',
  ],
};

export function AiTutor({
  tutorRequest,
  onRequestHandled,
  onAddNote,
  onOpenKnowledgeChapter,
  allowedChapterIds,
  scopeLabel,
  historyStorageKey,
}: AiTutorProps) {
  const allowedChapterSet = useMemo(
    () => (allowedChapterIds && allowedChapterIds.length > 0 ? new Set(allowedChapterIds) : null),
    [allowedChapterIds],
  );
  const quickPrompts = useMemo(() => {
    if (!allowedChapterIds || allowedChapterIds.length === 0) return DEFAULT_QUICK_PROMPTS;
    const prompts = allowedChapterIds.flatMap((id) => CHAPTER_QUICK_PROMPTS[id] ?? []);
    return prompts.length > 0 ? prompts : DEFAULT_QUICK_PROMPTS;
  }, [allowedChapterIds]);
  const [config, setConfig] = useState<AiTutorConfig>(() => loadAiTutorConfig());
  const [messages, setMessages] = useState<AiChatMessage[]>(() => loadAiChatHistory(historyStorageKey));
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [pingStatus, setPingStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const feedEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    saveAiTutorConfig(config);
  }, [config]);

  useEffect(() => {
    saveAiChatHistory(messages, historyStorageKey);
  }, [messages, historyStorageKey]);

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, busy]);

  const askQuestion = async (rawPrompt: string, chapterHint?: string) => {
    const prompt = rawPrompt.trim();
    if (!prompt || busy) return;
    setErrorBanner(null);

    const nowIso = new Date().toISOString();
    const userMsg: AiChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: prompt,
      createdAt: nowIso,
      mode: config.mode,
      chapterId: chapterHint,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');

    const rag = retrieveMathContext(prompt, chapterHint, allowedChapterIds);

    if (config.mode === 'offline') {
      const offline = generateOfflineTutorReply(prompt, chapterHint, allowedChapterIds);
      const reply: AiChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: offline.content,
        createdAt: new Date().toISOString(),
        mode: 'offline',
        modelLabel: 'MathDesk 纯离线知识引擎',
        chapterId: offline.chapterId,
        references: offline.references,
        sourcePrompt: prompt,
      };
      setMessages((prev) => [...prev, reply]);
      return;
    }

    setBusy(true);
    const res = await sendLocalLlmChat(config, nextHistory, prompt, rag.cards);
    setBusy(false);

    if (res.ok && res.content) {
      const reply: AiChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: res.content,
        createdAt: new Date().toISOString(),
        mode: 'local-llm',
        modelLabel: config.model || 'Local LLM',
        chapterId: rag.chapterId,
        references: rag.cards.map((c) => ({ cardId: c.id, title: c.title, chapterId: c.chapterId })),
        sourcePrompt: prompt,
      };
      setMessages((prev) => [...prev, reply]);
    } else {
      setErrorBanner(res.error || '本地大模型调用失败，已自动回退为纯离线知识引擎回答。');
      const fallback = generateOfflineTutorReply(prompt, chapterHint, allowedChapterIds);
      const reply: AiChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: fallback.content,
        createdAt: new Date().toISOString(),
        mode: 'offline',
        modelLabel: '离线回退（本地检索）',
        chapterId: fallback.chapterId,
        references: fallback.references,
        sourcePrompt: prompt,
      };
      setMessages((prev) => [...prev, reply]);
    }
  };

  useEffect(() => {
    if (!tutorRequest) return;
    const prompt = tutorRequest.contextSnippet
      ? `${tutorRequest.prompt}\n（上下文：${tutorRequest.contextTitle ?? ''} — ${tutorRequest.contextSnippet}）`
      : tutorRequest.prompt;
    onRequestHandled();
    void askQuestion(prompt, tutorRequest.chapterId);
  }, [tutorRequest]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void askQuestion(input);
  };

  const handlePing = async () => {
    setPingStatus({ ok: true, msg: '正在探测本地模型服务...' });
    const res = await pingLocalLlm(config);
    if (res.ok) {
      setAvailableModels(res.models);
      setPingStatus({
        ok: true,
        msg: res.models.length > 0
          ? `连接成功！发现 ${res.models.length} 个模型：${res.models.slice(0, 4).join(', ')}`
          : '连接成功（服务已响应 /models）',
      });
      if (res.models.length > 0 && !res.models.includes(config.model)) {
        setConfig((c) => ({ ...c, model: res.models[0] }));
      }
    } else {
      setPingStatus({ ok: false, msg: res.error || '连接失败' });
    }
  };

  const flagAiError = (msg: AiChatMessage) => {
    const rawChId = msg.chapterId ?? allowedChapterIds?.[0] ?? 'limits';
    const chId = allowedChapterSet && !allowedChapterSet.has(rawChId)
      ? (allowedChapterIds?.[0] ?? 'limits')
      : rawChId;
    const chTitle = chapterById.get(chId)?.title ?? '高等数学';
    onAddNote({
      kind: 'ai',
      title: `AI 核查：${(msg.sourcePrompt ?? '高数概念提问').slice(0, 32)}`,
      chapterId: chId,
      question: msg.sourcePrompt ?? '',
      error: '',
      discovery: '',
      correction: '',
      reference: `同济《高等数学》· ${chTitle}`,
      prompt: msg.sourcePrompt ?? '',
      rawResponse: msg.content,
      model: msg.modelLabel ?? (config.mode === 'local-llm' ? config.model : 'MathDesk 离线引擎'),
      conversationDate: new Date().toISOString().slice(0, 10),
    });
  };

  return (
    <div className="tutor-view view-enter">
      <header className="page-intro tutor-intro">
        <div>
          <p className="section-kicker"><Bot size={16} />混合本地优先 AI 助教</p>
          <h1>AI 负责启发思路，<br />你来核查条件与对错。</h1>
          <p>
            {scopeLabel
              ? `当前已锁定「${scopeLabel}」，采用纯离线知识引擎在本章节教材卡片与题库内检索作答；`
              : '默认采用纯离线知识引擎（96 张教材卡片 + 96 道题库检索，断网双击可用）；'}
            也可一键接入本机 <strong>Ollama / LM Studio</strong> 进行苏格拉底式对话，并将 AI 的错误一键记录到「纠错本 · 附录二」。
          </p>
        </div>
        <div className="tutor-head-actions">
          <span className={`tutor-mode-pill ${config.mode === 'local-llm' ? 'is-llm' : ''}`}>
            {config.mode === 'local-llm' ? <Cpu size={14} /> : <WifiOff size={14} />}
            {config.mode === 'local-llm' ? `本地大模型 · ${config.model}` : '纯离线知识引擎（已就绪）'}
          </span>
          <button
            type="button"
            className="button button-outline"
            onClick={() => setSettingsOpen((o) => !o)}
          >
            <Settings2 size={15} />{settingsOpen ? '收起模型设置' : '连接 Ollama / 本地模型'}
          </button>
          {messages.length > 0 && (
            <button
              type="button"
              className="button button-quiet"
              onClick={() => setMessages([])}
            >
              <Trash2 size={15} />清空对话
            </button>
          )}
        </div>
      </header>

      {settingsOpen && (
        <section className="tutor-settings-card" aria-label="AI 助教运行模式设置">
          <div className="tutor-settings-row">
            <div className="pill-group" role="group" aria-label="助教模式">
              <button
                type="button"
                className={config.mode === 'offline' ? 'is-active' : ''}
                onClick={() => setConfig((c) => ({ ...c, mode: 'offline' }))}
              >
                <WifiOff size={14} /> 纯离线知识引擎（零依赖）
              </button>
              <button
                type="button"
                className={config.mode === 'local-llm' ? 'is-active' : ''}
                onClick={() => setConfig((c) => ({ ...c, mode: 'local-llm' }))}
              >
                <Cpu size={14} /> 本地大模型 RAG（Ollama / LM Studio）
              </button>
            </div>
            <div className="tutor-preset-urls">
              <button
                type="button"
                className="button button-quiet"
                onClick={() => setConfig((c) => ({ ...c, baseUrl: 'http://127.0.0.1:11434/v1', mode: 'local-llm' }))}
              >
                Ollama 默认端口
              </button>
              <button
                type="button"
                className="button button-quiet"
                onClick={() => setConfig((c) => ({ ...c, baseUrl: 'http://127.0.0.1:1234/v1', mode: 'local-llm' }))}
              >
                LM Studio 默认端口
              </button>
            </div>
          </div>

          <div className="tutor-settings-grid">
            <label className="form-field">
              <span>OpenAI 兼容 Base URL</span>
              <input
                type="url"
                value={config.baseUrl}
                onChange={(e) => setConfig((c) => ({ ...c, baseUrl: e.target.value }))}
                placeholder="http://127.0.0.1:11434/v1"
              />
            </label>
            <label className="form-field">
              <span>模型名称（Model）</span>
              <input
                type="text"
                list="tutor-models-list"
                value={config.model}
                onChange={(e) => setConfig((c) => ({ ...c, model: e.target.value }))}
                placeholder="qwen2.5:7b"
              />
              <datalist id="tutor-models-list">
                {availableModels.map((m) => <option key={m} value={m} />)}
              </datalist>
            </label>
            <label className="form-field">
              <span>API Key（本地 Ollama 留空即可）</span>
              <input
                type="password"
                value={config.apiKey}
                onChange={(e) => setConfig((c) => ({ ...c, apiKey: e.target.value }))}
                placeholder="可选"
              />
            </label>
            <div className="tutor-ping-col">
              <button type="button" className="button button-primary" onClick={() => void handlePing()}>
                <RefreshCw size={15} />测试本地连接
              </button>
            </div>
          </div>

          {pingStatus && (
            <Notice tone={pingStatus.ok ? 'info' : 'warning'}>
              {pingStatus.msg}
            </Notice>
          )}
        </section>
      )}

      {errorBanner && <Notice tone="warning">{errorBanner}</Notice>}

      <div className="tutor-quick-prompts">
        <span><Sparkles size={14} />本章高频追问：</span>
        {quickPrompts.map((qp) => (
          <button key={qp} type="button" onClick={() => void askQuestion(qp)} disabled={busy}>
            {qp}
          </button>
        ))}
      </div>

      <section className="tutor-chat-shell" aria-label="对话记录">
        <div className="tutor-feed">
          {messages.length === 0 ? (
            <div className="tutor-empty">
              <Bot size={32} />
              <h3>向高等数学 AI 助教提问</h3>
              <p>
                你可以询问任何极限、导数、中值定理、积分、常微分方程、多元微分或无穷级数问题；
                也可以从「知识导航」或「练习题库」点击“向 AI 助教追问”带上下文跳入。
              </p>
            </div>
          ) : (
            messages.map((msg) => (
              <article key={msg.id} className={`tutor-msg is-${msg.role}`}>
                <header className="tutor-msg-head">
                  <strong>{msg.role === 'user' ? '我的提问' : (msg.modelLabel ?? 'AI 助教')}</strong>
                  <span>{new Date(msg.createdAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}</span>
                </header>
                <div className="tutor-msg-body">
                  <RichText text={msg.content} />
                </div>
                {msg.role === 'assistant' && (
                  <footer className="tutor-msg-foot">
                    <div className="tutor-refs">
                      {msg.references
                        ?.filter((ref) => !allowedChapterSet || allowedChapterSet.has(ref.chapterId))
                        .map((ref) => (
                        <button
                          key={ref.cardId}
                          type="button"
                          className="tutor-ref-chip"
                          onClick={() => onOpenKnowledgeChapter(ref.chapterId)}
                        >
                          <CheckCircle2 size={12} />
                          {ref.title}
                          <ArrowUpRight size={12} />
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      className="button button-outline tutor-flag-btn"
                      onClick={() => flagAiError(msg)}
                    >
                      <AlertTriangle size={14} />发现 AI 出错 → 一键记入纠错本（附录二）
                    </button>
                  </footer>
                )}
              </article>
            ))
          )}
          {busy && (
            <div className="tutor-msg is-assistant is-thinking">
              <header className="tutor-msg-head">
                <strong>{config.model} 思考中…</strong>
              </header>
              <p>正在检索高数知识卡并组织分步解析…</p>
            </div>
          )}
          <div ref={feedEndRef} />
        </div>

        <form className="tutor-composer" onSubmit={handleSubmit}>
          <textarea
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="输入高数问题（例如：用 Taylor 公式求 (tan x - sin x)/x^3 的极限，注意哪些条件？）"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void askQuestion(input);
              }
            }}
          />
          <button type="submit" className="button button-primary" disabled={busy || !input.trim()}>
            <Send size={16} />发送
          </button>
        </form>
      </section>
    </div>
  );
}
