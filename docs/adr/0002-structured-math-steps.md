# Pre-Authored Structured Steps for Guided Math Quests

Working learners need step-by-step multiple-choice guidance without doing heavy mental calculation or waiting on network calls. We will extend `QuestionEntry` with an optional unlimited-length `steps` array (highlighted equation, 4 options, correct answer, explanation) and an optional declarative SVG `graph` spec, authoring/upgrading the built-in 96 questions offline while gracefully falling back to single-step mode for custom questions without `steps`.

## Considered Options

- **Runtime LLM generation**: Adds latency, API cost, internet dependency, and risks generating mathematically equivalent distractors.
- **Symbolic solver only (e.g., SymPy)**: Handles algebraic manipulation well, but cannot cleanly produce conceptual calculus steps (e.g., continuity counterexamples, series convergence tests).
