# TIME.gantt contracts

## Project file (`project.schema.json`, `$id project.schema.v1.json`)

`{ formatVersion, project, baseDate, roots[], milestones[] }`, optionally `narrative`, `note`, `places`, `resources`, `tools`, `sessions`. Only `roots` is required. Depth keys: `roots` hold `parents`, parents hold `children`, children hold `siblings`, with ids `RootID`, `ParentID`, `CHILDID`, `siblingID`. Readers accept any of the four child keys (`childrenOf`, `project-format.js:87`). No `formatVersion` means 1; a newer one is refused (`project-format.js` `validate`).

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

## App describe() (`js/utils/problem.js:22`)

Inputs, outputs and controls are declared there (project file, autosave, open, CSV, blob, narrative; save, save as, CSV export, autosave, fork; menus and keys), with the problem codes.

## Commands

`npm test`: `tools/projects-index.js --check`, node tests, `tests/check_schema.py`.

## Manifest

id `TIME-GANTT`, topic `APK.audio/Gui/Display/TimeLine`, group Big Picture / 02 Plan, feeds `APK:OS/Planning`.
