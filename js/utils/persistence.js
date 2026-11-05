// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
import { state } from '../core/state.js';
import { el } from '../core/elements.js';
import { showStatus } from '../StatusBar/updateStatus.js';
import { renderJSONView } from '../views/viewJson.js';
import * as gantt from '../Rows/index.js';
import { claimShellProject, reflectProjectKind, projectLabel } from './projectKind.js';
import { P } from './format.js';
import { tellProblem } from './problem.js';
let saveTimer = null;

// Serialize the full project and write it to localStorage. Kept out of the
// hot path: JSON.stringify of a large project blocks the main thread, so we
// only call this from a debounced timer (or immediately when forced).
function flushSave() {
    try {
        P.writeAutosave(state.projectPath, state.projectData);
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
        tellProblem(e && e.name === 'QuotaExceededError' ? 'storage_full' : 'save_failed', {
            subject: `auto-save of ${state.projectPath}`, detail: e.message,
            fix: [`Use File > Save (or Save As…) to write ${state.projectPath} to disk now — the edit is on screen but not kept in this browser.`,
                'EDIT > Clear Undo History frees the space the undo snapshots take.'],
            onRetry: () => persistState(true)
        });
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

export function reflectNarrative(project) {
    if (!el.activeFilename) return;
    el.activeFilename.title = '';

    const id = project && typeof project.narrative === 'string'
        ? project.narrative.trim() : '';
    /* A name, never a path — the same rule the project name itself is held to:
       this becomes a URL under the Narratives folder, and a separator in it
       would point the fetch out of that folder. narrativeUrl() refuses one.
       The folder is one tunable (project-format.js NARRATIVES_DIR, or the
       page's <meta name="apk-narratives-dir">), not a path spelled here. */
    const url = P.narrativeUrl(id, P.narrativesDir());
    if (!url) return;

    fetch(url)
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
    discardIfAsked();

    let savedData = null;
    try { savedData = localStorage.getItem(P.autosaveKey(state.projectPath)); }
    catch (e) { /* private mode: nothing held */ }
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
            tellProblem('bad_json', {
                subject: `unsaved edits for ${state.projectPath}`,
                detail: `${e.message} — the file on disk was opened instead`,
                fix: ['The copy this browser held could not be read; nothing on disk was changed.']
            });
            loadSampleData(renderCallback);
        }
    } else {
        loadSampleData(renderCallback);
    }
}

/* `?project=<file>&discard=autosave` — how another app (PROJECTS) asks this
   one to drop the unsaved edits it holds for a project. Other apps used to
   delete `gantt_autosave_<file>` themselves, which threw away work they could
   not see from a window that could not show it. The GANTT owns that key, so
   the GANTT asks: it names the project and the change count, and only a yes
   drops it. Either way the parameter is taken off the URL, so a refresh does
   not ask again. */
function discardIfAsked() {
    if (!P.wantsDiscard(window.location.search)) return;
    try {
        const url = new URL(window.location.href);
        url.searchParams.delete('discard');
        window.history.replaceState(null, '', url.toString());
    } catch (e) { /* old browser: the prompt may repeat on refresh */ }
    if (!P.hasAutosave(state.projectPath)) return;
    const ok = window.confirm(`Discard the unsaved edits held for "${state.projectPath}"? ` +
        'It will open as the file on disk. Cancel keeps them.');
    if (ok && P.dropAutosave(state.projectPath)) {
        showStatus(`Dropped the unsaved edits held for "${state.projectPath}".`);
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
        return P.isProjectName(name) ? name : null;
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
export const DEFAULT_PROJECT = P.DEFAULT_PROJECT;

/* The project that is always THERE. `APK.audio.json` is generated by
   `.apk.scripts/build_timeline_project.py` and is NOT tracked (it left git at
   `b8933d8e`, and `.gitignore` carries it), so a fresh clone has no default
   project at all: the fetch 404s, and before this the app rendered an empty
   grid with the failure only in the console. `sample.json` IS tracked, so it is
   the one file this app can rely on existing. */
export const FALLBACK_PROJECT = P.FALLBACK_PROJECT;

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
                    tellProblem(/HTTP 404/.test(String(fallbackErr && fallbackErr.message)) ? 'http_not_found' : fallbackErr, {
                        subject: 'opening a project',
                        detail: `tried ${DEFAULT_PROJECT} and ${FALLBACK_PROJECT}: ${fallbackErr && fallbackErr.message}`,
                        fix: [`Build the default project: ${BUILD_COMMAND}`,
                            'Or open one with FILE > Open File, or start a new one with FILE > New File.'],
                        onRetry: () => loadSampleData(renderCallback)
                    });
                    renderCallback();
                });
        });
}
