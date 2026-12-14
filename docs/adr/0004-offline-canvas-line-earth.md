# Offline 2D Canvas Orthographic LineEarth for the Overseas Math Earth Hub

We need an interactive globe landing screen that maps all twelve Higher Mathematics chapters onto globally spread overseas universities (MIT, Oxford, UChicago, Melbourne, UBC, Stanford, ETH Zurich, NUS, SNU, UTokyo, plus the North Pole Daily Quest) with smooth convergence arcs and click-to-dive transitions, while running 100% offline inside a single-file bundle without WebGL textures or map tiles. We use a pure HTML5 2D Canvas orthographic projection (`src/earth/LineEarth.tsx`) with a bundled vector coastline dataset (`land.ts`) and procedural hatching.

## Considered Options
- **Dropping Earth Hub entirely**: Considered when refocusing from multi-subject Learning Bank to pure Higher Mathematics, but rejected because mapping Higher Mathematics chapters to overseas university teaching perspectives turns the globe into both a distinctive visual entry and a pedagogical index.
- **Three.js / WebGL Globe**: Rejected because textures and WebGL bloat the single-file HTML bundle and risk context failures on classroom machines.
- **Online Mapbox / Leaflet tiles**: Rejected because MathDesk must open reliably offline from a standalone `index.html`.

## Consequences
- Zero external dependencies or runtime network calls; works identically in light and dark themes and honors `prefers-reduced-motion`.
- Selecting any **University Node** via the **Gear Dial** dives into MathDesk strictly scoped to that university's assigned chapter(s) across Knowledge, Labs, Question Bank, AI Tutor, and Mistake Notebook, making the Earth Hub Gear Dial the sole gateway to switch chapters. The North Pole Daily Quest runs as a standalone mode with a direct return button to the Earth Hub.
