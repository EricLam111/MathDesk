# Hybrid Local-First AI Tutor with Electron CORS-Free Local LLM Proxy

The C4 Higher Mathematics Workbench requires an interactive **AI Tutor** alongside 100% offline opening of a standalone `index.html`, while also centering the course philosophy of catching and correcting AI mistakes. We implement a two-tier **Hybrid Local-First** architecture: a built-in zero-setup offline tutor backed by deterministic retrieval over the 96 Knowledge Cards and 96 Questions, paired with an optional local OpenAI-compatible LLM connector (defaulting to Ollama `http://127.0.0.1:11434/v1`) routed through an Electron IPC proxy when running as a desktop app.

## Considered Options
- **In-browser WebGPU LLM (WebLLM / Transformers.js)**: Rejected because multi-gigabyte model downloads and WebGPU hardware requirements break single-file offline portability and fail on classroom PCs without supported GPUs.
- **Ollama-only without offline fallback**: Rejected because graders opening `index.html` without a running Ollama daemon would hit a broken module.
- **Hosted cloud API with hardcoded key**: Rejected due to offline requirements, key leakage, and network dependency.

## Consequences
- Every user gets an immediately functional offline AI Tutor on first click, grounded in verified textbook definitions, conditions, pitfalls, and worked steps.
- Users with Ollama, LM Studio, or any OpenAI-compatible server unlock live Socratic RAG tutoring without CORS failures in Electron, and every AI response exposes a one-click **AI Error Audit** action into the Mistake Notebook.
