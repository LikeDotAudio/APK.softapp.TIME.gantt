# 🔍 Architecture audit — TIME.gantt (2026-10-30)

Audited against the APK.audio multi-repo architecture standard: coupling, boundaries, duplication, contracts.
← [Audits](INDEX.md) · Improvements: [🛣Roadmap/IMPROVEMENTS.md](../%F0%9F%9B%A3Roadmap/IMPROVEMENTS.md)

## Bounded context
The hierarchical WBS/Gantt editor the monorepo plans itself in: project files `{project, baseDate, roots[], milestones[]}`, grid + bars + MindMap views. Plain ES modules (~170 JS files, no build), plus `server.py` (static GET + `PUT /<name>.json`). Sampled: `index.html`, `js/core/`, `js/utils/persistence.js`, `js/utils/projectKind.js`, `js/file/` (incl. `validator.js`, `system.js`), `js/views/MindMap/loadDeps.js`, `server.py`, `display.json`, `.gitignore`.

## Context map
| Talks to | How (topic / endpoint / file / import) | Relationship |
|---|---|---|
| `.apk.scripts/build_timeline_project.py` (monorepo root) | generates the gitignored `APK.audio.json` this app opens by default | Customer–Supplier (no schema) |
| TIME.Narratives | `fetch('../TIME.Narratives/<id>.json')` (`js/utils/persistence.js:63,76`) | Shared files by relative path |
| MANAGEMENT.Projects, OS `TimeLine/strip`, OS `Header/brand/open-projects.js` | shared `localStorage` keys `gantt_project_path`, `gantt_autosave_<name>`; read the project files in this folder | Shared mutable state |
| OS shell launcher | `display.json` (`topic: APK.audio/Gui/Display/TimeLine`, `feeds: APK:OS/Planning`) | Conformist |
| unpkg.com | React 18, ReactFlow 11.10.3 loaded on demand for MindMap | External, unadapted |
| Local disk | `server.py` `PUT /<name>.json` writes into the repo folder | — |

## Scorecard
| Category | Score (0–3) | Finding |
|---|---|---|
| Coupling & Cohesion | 2 | The open-project selection and autosave are a published module (`project-format.js`) rather than a key four repos agree on by comment; the transport is still same-origin localStorage (kept by design), and the OS strip still reads the key itself until it adopts the module (handoff filed). |
| Boundary Integrity | 2 | MindMap's React/ReactFlow load sits behind `loadDeps.js`; `window.app` still exposes the whole internal API; the file format is now declared (`project.schema.json`) though still close to the internal state object. |
| Duplication Control | 3 | One tree walker, published; PROJECTS uses it; one `getWeekNumber`. |
| Testing & Contracts | 3 | `npm test`: node unit tests of the format, tree ops, validator and CSV round trip, a JSON Schema check of every project, and the `projects.json` index check. |
| Change management | 3 | Files carry `formatVersion`, readers refuse a newer one by name; React/ReactDOM/ReactFlow pinned exactly. |

Score key: 3 meets the standard · 2 minor gaps · 1 significant gaps · 0 absent / violated.

Delivered items are recorded in [🌍Publishing/DELIVERY.md](../%F0%9F%8C%8DPublishing/DELIVERY.md) ("Delivered from the 2026-10-30 audit").

## Findings
1. **Good — project-path hardening on both sides.** `server.py` decodes before validating and refuses separators and `%` (`PROJECT_NAME`, `do_PUT`); the client applies the same rule to `?project=` through `APKGanttProject.isProjectName`.
2. **Good — clear load order and fallback.** `js/utils/persistence.js`: URL → open-project selection → generated `APK.audio.json` → tracked `sample.json`, with the title bar explaining a fresh clone.
3. **Residual — the OS strip has not adopted the reader yet.** `OS/TimeLine/strip/read-gantt-project.js` (root repo) still has its own `OS.ganttChildren` and reads `gantt_project_path` directly; a handoff to the root owner asks it to load `project-format.js`. The generated `APK.audio.json` gains `formatVersion` when the root generator is updated (handoff filed); until then it reads as v1, which it is.
