# Zero-Dependency Canvas 2D/3D Engine for GeoDraw and 12-Chapter Concept Stages

We want both a GeoGebra-inspired freeform 2D/3D graphing tool (**GeoDraw**) and playable text-to-animation visuals (**Concept Stages**) inside all twelve Higher Mathematics chapters, without inflating the single-file offline HTML build or risking WebGL failures. We build a pure TypeScript safe expression parser (`src/lib/exprEngine.ts`) and lightweight HTML5 2D Canvas renderer with custom perspective/orthographic 3D projection (`src/lib/concept3d.ts`) instead of embedding GeoGebra iframes or Three.js.

## Considered Options
- **Embedding GeoGebra Classic via iframe / CDN script**: Rejected because CDN scripts break offline usage and bundling GeoGebra's multi-megabyte runtime violates the lightweight single-file deliverable and custom C4 integration (e.g., direct handoff to Mistake Notebook).
- **Three.js / WebGL for 3D surfaces and animations**: Rejected due to bundle bloat inside `vite-plugin-singlefile` and inconsistent WebGL driver behavior across lab machines.
- **Static SVG diagrams only**: Rejected because multivariable surfaces, solids of revolution, and vector fields benefit dramatically from drag-to-rotate 3D inspection and smooth animated parameter playback.

## Consequences
- All 12 chapters gain playable, step-synced 2D or drag-rotatable 3D concept animations with zero external assets, and GeoDraw supports explicit, parametric, polar, animated sliders, calculus overlays, and 3D $z=f(x,y)$ surfaces completely offline.
- Expression parsing uses a strict recursive-descent parser with a whitelisted math AST (never `eval` or `Function`), making it safe and directly unit-testable in `scripts/verify-math.mjs`.
