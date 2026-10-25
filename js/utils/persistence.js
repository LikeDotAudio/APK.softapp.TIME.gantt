// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
import { state } from '../core/state.js';
import { el } from '../core/elements.js';
import { showStatus } from '../StatusBar/updateStatus.js';
import { renderJSONView } from '../views/viewJson.js';
import * as gantt from '../Rows/index.js';
import { claimShellProject, reflectProjectKind, projectLabel } from './projectKind.js';
let saveTimer = null;

// Serialize the full project and write it to localStorage. Kept out of the
// hot path: JSON.stringify of a large project blocks the main thread, so we
// only call this from a debounced timer (or immediately when forced).
function flushSave() {
    try {
        const key = `gantt_autosave_${state.projectPath}`;
        localStorage.setItem(key, JSON.stringify(state.projectData));
        /* Not setItem: the sandbox autosaves like any other project but must
           never name itself to the taskbar strip. See projectKind.js. */
        claimShellProject(state.projectPath);
        state.changeCount = 0;
        showStatus(`Auto-saved to "${state.projectPath}"`);
    } catch (e) {
        /* Almost always the localStorage quota: this project plus five deep
           undo snapshots is megabytes. Warning only to the console left the
           status bar reading as though the edit had been kept. */
        console.warn("Auto-save failed:", e);
        showStatus(`Auto-save FAILED (${e.name || 'error'}) — use File > Save to write ${state.projectPath} to disk`, true);
    }
}

export function persistState(force = false) {
    state.changeCount++;
    if (force) {
        if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
        flushSave();
        return;
    }
    if (state.changeCount >= 4) {
        // Coalesce bursts of changes (e.g. dragging a bar) into a single write.
        if (saveTimer) clearTimeout(saveTimer);
        saveTimer = setTimeout(() => { saveTimer = null; flushSave(); }, 400);
    } else {
        showStatus(`Change tracked (${state.changeCount}/4 to save)`);
    }
}
/* The narrative the open project came out of, said on the title bar.

   PLAN-199 stores the chain pointing at its source — a project names its
   narrative by id, a narrative names the drawing it came from by path — and
   asks that opening a project set what the WHOLE shell reads rather than one
   card in the picker. The APK:OS strip walks it through
   `OS.loadOpenNarrative()`; this is the same walk, in the window that is
   actually editing the thing, and it goes through the project already open —
   there is no second setting here and there must not be one.

   It is the title attribute rather than a row of chrome because the header is
   one line and the project name has to stay first in it. And it is
   fire-and-forget: a narrative that 404s leaves the bar exactly as it was,
   because a project without one is not a broken project — it is one whose
   narrative has not been written. An unreadable narrative is reported by
   PROJECTS, on the card that names it. */
const NARRATIVE_DIR = '../TIME.Narratives/';

export function reflectNarrative(project) {
    if (!el.activeFilename) return;
    el.activeFilename.title = '';

    const id = project && typeof project.narrative === 'string'
        ? project.narrative.trim() : '';
    /* A name, never a path — the same rule the project name itself is held to:
       this becomes a URL under the Narratives folder, and a separator in it
       would point the fetch out of that folder. */
    if (!/^[^/\\]+$/.test(id)) return;

    fetch(NARRATIVE_DIR + encodeURIComponent(id) + '.json')
        .then(response => (response.ok ? response.json() : null))
        .then(data => {
            if (!data) return;
            const lines = [`From the narrative — ${data.title || id}`];
            if (data.summary) lines.push(data.summary);
            if (data.drawing) lines.push(`\u25B2 from ${data.drawing}`);
            el.activeFilename.title = lines.join('\n');
        })
        .catch(() => {});
}

export function loadFromPath(renderCallback) {
    /* A project named in the URL wins over whatever was last open. That is how
       PROJECTS hands one over: it links here with ?project=<file>, and the
       GANTT is then holding the project that was picked rather than the project
       that happened to be open last. The name is also written back to
       `gantt_project_path`, so the pick survives the next plain refresh and the
       APK:OS strip — which reads the same key — follows without being told.
       The sandbox is the one project that does NOT write it: a rehearsal must
       not make the whole shell start quoting it. See projectKind.js. */
    const asked = selectedProjectFromUrl();
    if (asked && asked !== state.projectPath) {
        state.projectPath = asked;
        claimShellProject(asked);
    }
    reflectProjectKind(state.projectPath);

    const key = `gantt_autosave_${state.projectPath}`;
    const savedData = localStorage.getItem(key);
    if (savedData) {
        try {
            state.projectData = JSON.parse(savedData);
            gantt.refreshIds(state.projectData.roots);
            renderJSONView(state.projectData, el.jsonEditor);
            el.activeFilename.innerText = `📊 Gan't Do It: ${projectLabel(state.projectPath, false)}`;
            reflectNarrative(state.projectData);
            renderCallback(true);
            showStatus(`Loaded "${state.projectPath}" from local storage.`);
        } catch (e) {
            console.error("Failed to parse auto-save:", e);
            loadSampleData(renderCallback);
        }
    } else {
        loadSampleData(renderCallback);
    }
}

/* `?project=APK.audio.json` — a file name, never a path. The GANTT serves
   itself out of one folder and fetches its projects relative to it, so a
   selection that contained a slash would be a way to reach out of that folder
   and is refused rather than resolved. */
export function selectedProjectFromUrl() {
    try {
        const asked = new URLSearchParams(window.location.search).get('project');
        if (!asked) return null;
        const name = asked.trim();
        return /^[^/\\]+\.json$/i.test(name) ? name : null;
    } catch (e) {
        return null;
    }
}
// The project opened when nothing else has been. `sample.json` — a classic car
// restoration dated May 2026 — is still on disk and still opens from File, but
// it is no longer what you get for having opened nothing: APK.audio.json is
// this repository's own plan, the real commit history behind now and the open
// roadmap ahead of it. Regenerate it with .apk.scripts/build_timeline_project.py.
//
// The strip above the taskbar in APK:OS falls back to the same file, so the two
// surfaces agree on what "no project open" shows.
export const DEFAULT_PROJECT = 'APK.audio.json';

/* The project that is always THERE. `APK.audio.json` is generated by
   `.apk.scripts/build_timeline_project.py` and is NOT tracked (it left git at
   `b8933d8e`, and `.gitignore` carries it), so a fresh clone has no default
   project at all: the fetch 404s, and before this the app rendered an empty
   grid with the failure only in the console. `sample.json` IS tracked, so it is
   the one file this app can rely on existing. */
export const FALLBACK_PROJECT = 'sample.json';

/* What to type to get the real one. Named here rather than in the catch so the
   string is greppable from outside the failure path. */
export const BUILD_COMMAND = 'python3 ".apk.scripts/build_timeline_project.py"';

/* Opened with no autosave to restore. Fetch the project that is *named* —
   `state.projectPath`, which PROJECTS or the last save put there — and only
   fall back to the default when nothing has been named. Before this, a picked
   project with no edits yet in it silently opened APK.audio.json instead,
   which made the picker look broken on exactly the case it exists for. */
export function loadSampleData(renderCallback) {
    const named = /\.json$/i.test(state.projectPath) ? state.projectPath : DEFAULT_PROJECT;

    if (named !== state.projectPath) {
        /* projectPath was still the placeholder `'default'`, so the project on
           screen was not the project the app believed was open. Save then had
           no file name to write back to and fell through to Save As — a copy.
           Name it, and write the name down, so the APK:OS strip agrees too. */
        state.projectPath = named;
        claimShellProject(named);
    }
    reflectProjectKind(named);

    fetch(named)
        .then(response => {
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            return response.json();
        })
        .then(data => {
            state.projectData = data;
            gantt.refreshIds(state.projectData.roots);
            renderJSONView(data, el.jsonEditor);
            el.activeFilename.innerText =
                `📊 Gan't Do It: ${projectLabel(named, named === DEFAULT_PROJECT)}`;
            reflectNarrative(state.projectData);
            renderCallback(true);
        })
        .catch(err => {
            console.warn(`Could not load ${named}:`, err);
            if (named !== DEFAULT_PROJECT) {
                /* The named project is gone — renamed, or a stale link. Fall
                   back, and write the fallback down: APK:OS's strip reads the
                   same key, and leaving a name there that resolves to nothing
                   would leave the shell holding a project this window is not
                   showing. Both surfaces agree on the default instead. */
                state.projectPath = DEFAULT_PROJECT;
                try { claimShellProject(DEFAULT_PROJECT); }
                catch (e) { /* private mode */ }
                return loadSampleData(renderCallback);
            }
            /* The DEFAULT is what failed, and on a fresh clone that is the
               expected case rather than an error: APK.audio.json is generated
               and untracked. Open the one project that ships, and SAY SO on the
               title bar — an empty grid with a console warning is a working app
               that looks broken. */
            fetch(FALLBACK_PROJECT)
                .then(response => {
                    if (!response.ok) throw new Error(`HTTP ${response.status}`);
                    return response.json();
                })
                .then(data => {
                    state.projectData = data;
                    gantt.refreshIds(state.projectData.roots);
                    renderJSONView(data, el.jsonEditor);
                    el.activeFilename.innerText =
                        `📊 Gan't Do It: ${FALLBACK_PROJECT} — ${DEFAULT_PROJECT} not built, run ${BUILD_COMMAND}`;
                    /* Cleared rather than skipped: a fallback that left the
                       previous project's narrative on the bar would caption the
                       sample with somebody else's chain. */
                    reflectNarrative(state.projectData);
                    renderCallback(true);
                })
                .catch(fallbackErr => {
                    /* Both gone. Do not pretend: name what was tried. */
                    console.warn(`Could not load ${FALLBACK_PROJECT} either:`, fallbackErr);
                    el.activeFilename.innerText =
                        `📊 Gan't Do It: no project — tried ${DEFAULT_PROJECT} and ${FALLBACK_PROJECT}; run ${BUILD_COMMAND}`;
                    renderCallback();
                });
        });
}
