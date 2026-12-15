# Two-Tier Hybrid Local-First RAG 2.0 with Abstention and Condition Verification

MathDesk's **AI Tutor** previously used single-pass keyword counting over whole **Knowledge Cards**, which lacked fine-grained evidence attribution, missed multi-turn follow-up context, could not leverage local embedding models, and had no mechanism to reject cross-chapter queries or verify whether theorem preconditions were covered. We upgrade the **AI Tutor** to a two-tier **Hybrid Local-First RAG 2.0** pipeline:

1. **Pure Offline Tier (Zero Dependencies)**: Splits curriculum data and the user's **Chapter**-scoped **Mistake Notebook** into typed **Evidence Chunks**, runs math/LaTeX-aware tokenization, pedagogical intent classification, multi-turn coreference query rewriting, field-weighted BM25 + intent-aware reranking, a low-confidence abstention gate (redirecting cross-chapter questions back to the **Earth Hub** **Gear Dial**), intent-driven multi-chunk synthesis with `[E1]`/`[E2]` citations, and deterministic theorem-precondition verification (**Groundedness Audit**).
2. **Local LLM Tier (Ollama / LM Studio)**: Layers optional cached local `/embeddings` dense retrieval fused via Reciprocal Rank Fusion (RRF, silently falling back to BM25 when no embedding model is configured or reachable), single-call evidence-grounded generation, deterministic condition verification, and an opt-in **Self-RAG** critic pass.

## Considered Options
- **Status-quo RAG 1.0 keyword counting**: Rejected because whole-card scoring conflates formulas, conditions, and pitfalls, cannot detect out-of-scope cross-chapter questions, and leaves precondition omissions unchecked.
- **In-browser WebGPU embedding models (Transformers.js / ONNX)**: Rejected because bundling multi-megabyte model weights or requiring runtime downloads breaks single-file offline HTML portability.
- **Mandatory 3-call serial LLM pipeline (Rewrite → Generate → Critic)**: Rejected because 3 serial calls on laptop CPUs/GPUs add 15–30 seconds of latency; deterministic millisecond rewriting and condition verification run instantaneously, while LLM Self-RAG critic remains opt-in.
- **Cloud RAG API**: Rejected due to strict 100% offline capability and zero-key requirements.

## Consequences
- Every user opening the standalone `index.html` offline receives intent-aware multi-chunk synthesis, personal **Mistake Notebook** warnings, cross-chapter abstention guardrails, and a collapsible **Groundedness Audit** trace with zero setup.
- Users running Ollama or LM Studio can optionally pair a local chat model with a local embedding model (cached per chapter in `localStorage` and proxied through Electron IPC without CORS issues) and toggle deep Self-RAG verification.
