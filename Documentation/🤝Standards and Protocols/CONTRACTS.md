# TIME.gantt contracts

## Project file (`project.schema.json`, `$id project.schema.v1.json`)

`{ formatVersion, project, baseDate, roots[], milestones[] }`, optionally `narrative`, `note`, `places`, `resources`, `tools`, `sessions`. Only `roots` is required. Depth keys: `roots` hold `parents`, parents hold `children`, children hold `siblings`, with ids `RootID`, `ParentID`, `CHILDID`, `siblingID`. Readers accept any of the four child keys (`childrenOf`, `project-format.js:79`). No `formatVersion` means 1; a newer one is refused (`project-format.js` `validate`).

## `globalThis.APKGanttProject` (`project-format.js`)

`FORMAT_VERSION` 1 (`:41`), `LEVELS`, `childrenOf`, `walk`, `countTasks`, `validate` / `readProject`, `stamp`, `readSelection` / `writeSelection` (`:195`, `:208`), `hasAutosave` / `readAutosave` / `dropAutosave`, `openUrl` / `discardUrl` (`:265`, `:271`), `narrativeUrl`, `narrativesDir`.

## Names and keys

| Name | Rule | Kept at |
| --- | --- | --- |
| project file name | `^[^/\\%.][^/\\%]*\.json$` | `project-format.js`, `server.py:36` |
| localStorage selection | `gantt_project_path` | `project-format.js:59` |
| localStorage autosave | `gantt_autosave_<name>` | `project-format.js` |
| URL | `?project=<file>.json`, `&discard=autosave` | `js/utils/persistence.js:166` |
| narratives folder | `../TIME.Narratives/`, `<meta name="apk-narratives-dir">` | `project-format.js:67` |
| special files | `APK.audio.json` (generated), `sample.json` (fallback), `sandbox.json`, `projects.json` (index) | `project-format.js`, `js/utils/projectKind.js:35` |

## HTTP (`server.py`)

`GET` of the folder; `PUT /<name>.json`, at most 32 MB (`server.py:37`), JSON only, written through a temporary file, `fsync` and `os.replace` (`:99`-`:100`). Success `{saved, bytes}`; errors `{error}` with 400, 413 or 500. Options `--host` (default 127.0.0.1, `GANTT_HOST`), `--port` 8080 (next free up to 8179), `--no-browser`.

In the deployed stack a PUT goes through Portal-Gateway to the OS API (bench credential); Storage-Portal :8080 refuses it.

## IFC twin

`js/file/projectIfc.js`: the plan is an `IfcWorkSchedule` of `IfcTask`; dependencies are `IfcRelSequence` FINISH_START; written with the `.json` by `APKSoftapp.saveModel`.

## App describe() (`js/utils/problem.js:19`, `S.describe` at `:22`)

Inputs, outputs and controls are declared there (project file, autosave, open, CSV, blob, narrative; save, save as, CSV export, autosave, fork; menus and keys), with the problem codes.

## Commands

`npm test`: `tools/projects-index.js --check`, node tests, `tests/check_schema.py`.

## Manifest

id `TIME-GANTT`, topic `APK.audio/Gui/Display/TimeLine`, group Big Picture / 02 Plan, feeds `APK:OS/Planning`.

## Project fields

Task: `name`, `duration` (number, days), `progress`, `start`, `color`, `type` (`summary`, `task`, `milestone`, `session`), `dependency` (full dotted id string), `place`, `resources[]`, `tools[]`, `ms`. Lists: `places[{id,name,kind,address}]`, `tools[{id,name,qty,kind}]`, `resources[{id,name,role,color}]`, `milestones[{name,date}]`; a session carries `repeat{every,interval,count,days,skip}`. Full id is the dotted chain of local ids, at most four levels of named keys, `id` below (`js/Rows/getTaskId.js`, `setTaskId.js`). Without `duration` a task is 1 day; new tasks get 4 (`js/Rows/flattenTasks.js`, `add.js`). Siblings run one after another from the parent start; an explicit `start` resets the cursor.

`validateProjectData` (`js/file/validator.js`) re-numbers every task id 1..n per level on open, whether or not ids collide, and does not rewrite `dependency` strings.

`projects.json`: `{$comment, formatVersion, projects:[{file,title,generated?}]}`, written by `node tools/projects-index.js [--check]`.

## `APKGanttProject`, further exports (`project-format.js`)

Constants `LEVELS` (`:46`-`:51`, depth to `idKey`/`childKey`), `CHILD_KEYS`, `DEFAULT_PROJECT` (`APK.audio.json`), `FALLBACK_PROJECT` (`sample.json`), `SANDBOX_PROJECT`, `INDEX_FILE`, `NARRATIVES_DIR`; functions `isProjectName`, `hasRoots`, `formatVersionOf`, `titleOf`, `autosaveKey`, `writeAutosave`, `wantsDiscard`.

## Server replies

400 `{error}` for a bad name, bad or missing Content-Length, empty body, invalid JSON or a path outside the folder; 413 too large; 500 write failure; a newline is appended (`server.py:52`-`:108`). PUT is unauthenticated.

## Browser state and URL

| Item | Detail |
| --- | --- |
| `?view=` | `wbs`, `sheet`, `print`, `json`, `mm` (`js/Menu/View/setView.js:19`) |
| `gantt_undo_history` | array of up to 5 snapshots `{projectData, foldedIds, mindMapLayout, mindMapPositions, mindMapShapes}` (`js/Undo/manager.js:7`-`:25`) |
| autosave | every 4 changes, 400 ms debounce, forced flush (`js/utils/persistence.js:39`) |
| sandbox | never writes `gantt_project_path` (`js/utils/projectKind.js:65`) |
| save order | file handle, then PUT, then Save As; refused for `APK.audio.json` (`js/file/save.js:24`) |

## Worker protocol (`js/worker.js`)

Loaded as `js/worker.js?v=APP_VERSION` (`js/core/constants.js:9`). In: `{action:'flatten', payload:{roots, options:{baseDate, foldedIds}, requestId}}` and `refreshIds`. Out: `{action:'flattened'|'refreshed', result, requestId}` or `{action:'error', error, requestId}` (`js/worker.js:4`-`:20`).

## Page events and API

- `window.app` (`js/core/apiApp.js`, `js/Menu/index.js`) is the global the page's handlers call: `openDir`, `newFile`, `saveFile`, `saveFileAs`, `forkToSandbox`, `openModel`, `saveModel`, `importCSV`, `importBlob`, `exportCSV`, `undo`, `clearUndo`, `addAbove`, `addBelow`, `editTask`, `updateTask`, `addMilestone`, `confirmDeleteSelected`, `setView`, `zoom`, `zoomFit`, `toggleCol`, `foldToLevel`, `toggleFold`, `selectTask`, and the drag starters.
- `data-action` values: `updateTask` (with `data-id`, `data-field`), `toggleFold`, `selectTask`, `editTask`, `editColor`, `openTaskSearch`, `addMilestone` (`data-min-date`), `barInteract`, `resize-left`, `resize-right`, `dependency-start`, `milestoneDrag` (`data-index`) (`js/actions/mouse/`).
- `CustomEvent`s on `window`: `mindmap:selectBranch` and `mindmap:edit`, `detail:{id}`.
- `APKTable` ids `gantt-tasks`, `gantt-milestones` (`js/views/spreadsheet.js:58`, `:84`).
- Logs through `APKSoftapp.log` (`js/utils/logger.js:18`). Problem codes: `http_not_found`, `fetch_failed`, `bad_json`, `bad_input`, `file_unreadable`, `save_failed`, `storage_full`, `unsupported_browser`, `permission_denied`, `script_error` (`js/utils/problem.js:52`).

## Keyboard and mouse

In the WBS and Mind Map views, outside inputs: Delete, F2, Enter (edit), Up/Down (select, wraps), Left/Right (fold, parent, unfold), Ctrl/Cmd + arrows (move, indent, outdent), Ctrl/Cmd+Enter (add below), Ctrl/Cmd+Z (undo), Ctrl/Cmd+Shift+Z or Y (redo) (`js/actions/keyboard/`). Ctrl+F searches; wheel over the timeline zooms by 10 px/day, clamped 10 to 200; middle drag pans.

## Import and export formats

- CSV (`js/file/csv.js:12`): header `ID,Color,Dependency,Task Name,Progress,Start,Duration`, fields quoted with `""` escaping; then a `Milestone,Date` block. A dotted `ID` gives the depth.
- Blob paste (`js/file/ImportBlob.js`): tab or four-space indentation, else `[ ] ` items, `Parent: Child`, or ALL CAPS headings.
- Open and save use `showOpenFilePicker` / `showSaveFilePicker`, with a download fallback (`js/file/system.js`).
- A narrative file is read for `title`, `summary`, `drawing` (`js/utils/persistence.js:85`).

## IFC twin detail (`js/file/projectIfc.js`)

Schema `IFC4X3_ADD2` (`:36`), projection `apk.gantt/1` (`:37`). Exports `stampMs`, `ifcDateTime`, `ifcDuration`, `durationDays`, `layTasks`, `projectToIfc(project,{name})` (`:165`), `projectFromIfc(stepText)` (`:426`). Property sets `APK_GanttProject{FormatVersion,BaseDate,Narrative,Extra}`, `APK_GanttTask{List,LocalId,IdKey,ChildKey,Kind,Colour,Progress,Start,Duration,DependsOn,Extra}`, `APK_GanttItem{Quantity,Colour,Extra}`. `IfcRelAssignsToProcess` is named `place`, `resources` or `tools`. Writes are deterministic and read back to the same project.

`python3 -I scripts/validate-ifc.py model.ifc...` (needs ifcopenshell; JSON line per file, exit 1 on failure). `node scripts/vendor-ifc.mjs [--check]` rebuilds `vendor/apk-contracts/apk-ifc.js` from the monorepo. Tests read `APK_IFC_PYTHON` and `IFC_OUT`.

## External dependencies

The Mind Map loads `react@18.3.1`, `react-dom@18.3.1` and `reactflow@11.10.3` (with CSS) from unpkg.com (`js/views/MindMap/loadDeps.js:11`); the rest of the app is local.

## Audit coverage

Read: `README.md`, `server.py`, `project-format.js`, `project.schema.json`, `projects.json`, `package.json`, `display.json`, `.gitignore`, `index.html`, `tools/projects-index.js`, `scripts/` (both), `js/` (all modules), `css/mobile.css`, `tests/` (`check_schema.py`, `csv`, `format`, `tree`, `table`, `projectIfc`, `softappWorld.mjs`). `show.json` sampled.

Not read: `css/style.css` (column width rules searched only), `css/percent-fill.css`, `sample.json`, `sandbox.json`, `tests/apk-table-shim.cjs` (identical to the TIME.nrc copy), `favicon.png`, `vendor/`.
