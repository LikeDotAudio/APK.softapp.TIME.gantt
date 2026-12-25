# TIME.gantt architecture

## Files

| Path | Role |
| --- | --- |
| `index.html` | The page; loads `js/app.js` then `js/initApp.js` |
| `js/core/` | `state`, `elements`, `constants`, `render`, `events`, `apiApp`, `clientWorker` (`js/worker.js`) |
| `js/Rows/` | Tree operations |
| `js/progressbar/` | Bars: render, drag, resize, move, dependencies |
| `js/timeline/`, `js/columns/` | Time axis and navigator; column fold |
| `js/views/` | Spreadsheet, printer, JSON, MindMap |
| `js/Menu/`, `js/actions/` | Menus; keyboard and mouse |
| `js/file/` | Load, save, CSV, blob import, validator, `system` (`putToServer`), `projectIfc` |
| `js/utils/` | Persistence, project kind, problem and `describe()` |
| `project-format.js` | Published reader and writer rules |
| `project.schema.json`, `projects.json`, `tools/`, `tests/` | Schema, index, checks |
| `server.py` | Static GET and `PUT /<name>.json` |

## Data flow

```
load: file (fetch) or autosave (localStorage) -> state.projectData
        -> worker.js flattens the tree -> grid and bars
edit: handlers change state -> render -> autosave after 4 changes (400 ms)
save: File > Save -> putToServer -> PUT -> server.py atomic write
shell: claimShellProject -> writeSelection -> timeline strip and PROJECTS
narrative: project.narrative -> narrativeUrl -> title-bar tooltip
```

## Who reads the files

| Consumer | Uses |
| --- | --- |
| MANAGEMENT.Projects | `project-format.js` (path from its `display.json` `feeds`): `readProject`, `countTasks`, selection, autosave, `discardUrl`, `projects.json` |
| OS TimeLine strip | the same module for the selection and narrative URL |
