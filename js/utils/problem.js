// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
/* A failure, said as what happened / why / do this — through the shared
   softapp client (vendor/apk-softapp/apk-softapp.js, window.APKSoftapp). The
   status bar keeps its one-line message; this adds the way back. A page
   served without the SDK (a test, a stale copy) keeps only the status line. */
export function tellProblem(what, opts = {}) {
    const S = typeof window !== 'undefined' ? window.APKSoftapp : null;
    if (!S || typeof S.showProblem !== 'function') return null;
    return S.showProblem(what, opts);
}

/* A file picker this browser does not have (Firefox, Safari, plain http). */
export function noPicker(err) {
    return err instanceof TypeError && /show(Open|Save)FilePicker/.test(String(err.message));
}

/* What the GANTT is: its inputs, outputs and controls (the ? / F1 panel). */
export function describeGantt() {
    const S = typeof window !== 'undefined' ? window.APKSoftapp : null;
    if (!S || typeof S.describe !== 'function') return null;
    return S.describe({
        name: "Gan't Do It",
        does: 'A Gantt / WBS / mind-map planner for one project file at a time.',
        inputs: [
            { name: 'Project file', from: '?project=<name>.json, else the last one open, else APK.audio.json (fallback sample.json), fetched from this folder', kind: 'file' },
            { name: 'Unsaved edits', from: "this browser's local storage, per project (restored first)", kind: 'browser' },
            { name: 'Open File', from: 'a project .json you pick (project.schema.json)', kind: 'file' },
            { name: 'Import from CSV', from: 'a .csv you pick (ID, colour, dependency, name, progress, start, duration; then milestones)', kind: 'file' },
            { name: 'Import BLOB', from: 'a task list pasted into the overlay' },
            { name: 'Narrative', from: "the project's `narrative` id, read from the Narratives folder for the title-bar tooltip", kind: 'http' }
        ],
        outputs: [
            { name: 'Save', to: 'the opened file handle, or PUT <name>.json back to server.py in this folder (refused on generated APK.audio.json)', kind: 'file' },
            { name: 'Save As…', to: 'a .json you name (a download where the browser has no save picker)', kind: 'file' },
            { name: 'Export to CSV', to: 'a .csv you name', kind: 'file' },
            { name: 'Auto-save', to: "this browser's local storage after every few changes, and the open project's name for the APK:OS strip", kind: 'browser' },
            { name: 'Fork to sandbox', to: 'sandbox.json, a rehearsal copy of a generated project' }
        ],
        controls: [
            { name: 'FILE / EDIT / VIEW menus', how: 'hover the menu bar: open, new, save, import/export, add/edit/delete tasks, views' },
            { name: 'Views', how: 'WBS, Spreadsheet, Printer Friendly, JSON (edit the raw project), Mind Map' },
            { name: 'Select', how: 'click a row; Ctrl/Cmd+click adds to the selection' },
            { name: 'Navigate / fold', how: 'Up/Down move the selection; Left/Right fold and unfold' },
            { name: 'Move a task', how: 'Ctrl/Cmd+arrows: up/down in its list, left/right out of or into a level' },
            { name: 'Edit', how: 'F2 or Enter edits the selected task; Ctrl+Enter adds one below; Del deletes (confirmed)' },
            { name: 'Undo / redo', how: 'Ctrl+Z; Ctrl+Shift+Z or Ctrl+Y' },
            { name: 'Search', how: 'Ctrl+F; Esc closes' },
            { name: 'Zoom and fold level', how: '− / ALL / + buttons; Root / Parent / Child / Siblings' },
            { name: 'Bars', how: 'drag a bar to move it, its end to resize, from it to draw a dependency' }
        ],
        problems: ['http_not_found', 'fetch_failed', 'bad_json', 'bad_input', 'file_unreadable',
            'save_failed', 'storage_full', 'unsupported_browser', 'permission_denied', 'script_error']
    });
}
