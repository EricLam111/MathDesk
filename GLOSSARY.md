# MathDesk

A pure-offline Higher Mathematics learning workbench built for university calculus and mathematical analysis, pairing a global **Earth Hub** with structured study modules, visual animations, freeform graphing, and an auditable **AI Tutor**.

## Language

### Navigation & World Model

**MathDesk**:
The top-level offline Higher Mathematics learning workbench housing the **Earth Hub**, all study modules, and the **Daily Quest**.
_Avoid_: Learning Bank, portal, platform

**Earth Hub**:
The full-screen orthographic wireframe globe landing screen pairing a wheel-driven **Gear Dial** with **University Nodes** and the North Pole projected onto a rotatable sphere, diving directly into the corresponding **Chapter** or **Daily Quest**.
_Avoid_: Home page, start screen, 3D map

**Gear Dial**:
The circular, wheel-driven selector on the **Earth Hub** that rotates all **University Nodes** and the **Daily Quest** continuously through an enlarged central focal slot while shrinking and fading adjacent entries along an arc.
_Avoid_: Menu list, scrollbar, dropdown, sidebar

**University Node**:
A globally distributed overseas university coordinate and pedagogical anchor on the **Earth Hub** (MIT, Oxford, UChicago, Melbourne, UBC, Stanford, ETH Zurich, NUS, SNU, UTokyo) representing one or two Higher Mathematics **Chapters** alongside that university's signature intuitive teaching perspective.
_Avoid_: Campus Pin, marker, dot, subject pin

### Study & Knowledge Modules

**Chapter**:
One of the twelve curriculum units of Higher Mathematics (following the Tongji Calculus syllabus), pairing a collapsible **University Pedagogy** guide, a playable **Concept Stage**, eight scannable **Knowledge Cards** with **Overseas Intuition**, and matched practice items.
_Avoid_: Track, subject, course

**University Pedagogy**:
A chapter-level teaching commentary capturing how an overseas university frames a **Chapter** intuitively, including its flagship course perspective, extended intuition models, and classroom discussion questions.
_Avoid_: Lecture transcript, extra notes

**Overseas Intuition**:
The per-**Knowledge Card** conceptual analogy, overseas flagship course attribution, and English terminology pairing mainland syllabus rigor with international visual intuition.
_Avoid_: Translation, external link, extra comment

**Knowledge Card**:
An equation-first scannable topic card inside a **Chapter** showing its core formula and one-line summary on the face, expanding via a 1-second hover dwell (or pin click) into a 5-node point-to-point connected explanation flow (`Main Idea` → `Requirements & Limitations` → `Mechanism` → `Step-by-Step Example` → `Self-Check`).
_Avoid_: Note, article, slide

**Concept Stage**:
A playable, step-synced 2D or interactive 3D animation embedded inside each **Chapter** that turns abstract mathematical statements into moving geometric intuition.
_Avoid_: Video, GIF, widget

### Labs & Freeform Graphing

**Interactive Lab**:
One of the nine fixed-topic, parameterized offline experiments that pairs live curves or vector fields with numerical readouts and separates visual observation from formal conclusions.
_Avoid_: Simulation, calculator

**GeoDraw**:
The GeoGebra-inspired freeform 2D and 3D graphing and calculus workspace with an algebra input panel, animated parameter sliders, coordinate canvas, derivative/tangent/integral analysis, and image export.
_Avoid_: Plotter, scratch canvas, calculator tab

### Practice, AI & Reflection

**Question Bank**:
The per-**Chapter** Higher Mathematics practice collection supporting multiple-choice, auto-graded exact calculation, self-checked proof/free-response, and guided step-by-step derivations.
_Avoid_: Quiz bank, test bank

**AI Tutor**:
The hybrid local-first study assistant combining a **Hybrid Retriever** over **Evidence Chunks** with an optional local LLM connection, designed around Socratic guidance, a per-reply **Groundedness Audit**, and one-click handoff to an **AI Error Audit**.
_Avoid_: Chatbot, external AI bank

**Evidence Chunk**:
A fine-grained, typed unit of mathematical knowledge drawn from a **Chapter**—such as a formula, theorem precondition, counterexample pitfall, worked example, **Overseas Intuition**, **University Pedagogy**, **Question Bank** item, or personal **Mistake Notebook** entry—used to ground **AI Tutor** answers.
_Avoid_: Snippet, passage, doc

**Hybrid Retriever**:
The **Chapter**-scoped retrieval pipeline inside the **AI Tutor** that ranks **Evidence Chunks** by combining lexical relevance with optional local semantic similarity, enforcing a low-confidence abstention boundary when a question belongs to another **University Node**.
_Avoid_: Search bar, keyword filter, vector DB

**Groundedness Audit**:
The per-reply verification trace in the **AI Tutor** that pairs inline evidence citations with a theorem-precondition coverage check, surfacing any omitted constraints or cross-chapter mismatches alongside an **AI Error Audit**.
_Avoid_: Debug log, score dump

**Mistake Notebook**:
The local Higher Mathematics reflection journal recording personal mistakes and **AI Error Audits** with KaTeX rendering, cross-linked to source questions and exportable for course submission.
_Avoid_: Scratchpad, log

**AI Error Audit**:
A structured **Mistake Notebook** entry capturing an **AI Tutor** mistake—its prompt, raw answer, how the student spotted the flaw, and the textbook-grounded correction—aligned with the course Appendix II error log.
_Avoid_: Chat history, bug report

**Daily Quest**:
The date-seeded Higher Mathematics daily practice workflow reached from the North Pole on the **Earth Hub** or the desktop floating drawer, tracking completion streaks independently of free study.
_Avoid_: Random quiz, homework, multi-subject quest
