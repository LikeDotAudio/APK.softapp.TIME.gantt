// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
import * as fs from './system.js';
import { P } from '../utils/format.js';
import { isGenerated, GENERATED_REASON } from '../utils/projectKind.js';
import { tellProblem } from '../utils/problem.js';

/* Save, in priority order:
     1. a File System Access handle, if Open/Save As gave us one;
     2. the served project file itself, via PUT — this is the path that makes
        `APK.audio.json` on disk actually change, so the edit is committable;
     3. Save As, which is a copy and was previously the only outcome.
   Before (2) existed, a project opened by name (PROJECTS, `?project=`, or the
   default) had no handle, so every Save fell straight through to a download
   and the repository file never moved.

   ROUTE (2) IS REFUSED ON A GENERATED PROJECT, and the refusal is here rather
   than only on the greyed menu item: Ctrl-S, the keyboard map and any future
   caller reach this function without passing the button. `APK.audio.json` is
   written by build_timeline_project.py, which stamps a content hash and then
   refuses to redraw a file it did not write -- so a Save that landed would not
   corrupt the plan, it would quietly stop the band following git. Fork to the
   sandbox to plan; see js/utils/projectKind.js. */
export async function saveFile(state, showStatus, saveFileAs) {
    /* Every file this app writes says which format it is (project.schema.json). */
    P.stamp(state.projectData);
    const content = JSON.stringify(state.projectData, null, 2);

    if (isGenerated(state.projectPath)) {
        showStatus(`${state.projectPath} is ${GENERATED_REASON}`, true);
        return;
    }

    if (state.currentFileHandle) {
        try {
            await fs.writeFile(state.currentFileHandle, content);
            showStatus(`Saved ${new Date().toLocaleTimeString()}`);
        } catch (err) {
            console.error(err);
            showStatus("Failed to save: " + err.message, true);
            tellProblem(err && err.name === 'NotAllowedError' ? 'permission_denied' : 'save_failed', {
                subject: state.projectPath, detail: err.message,
                fix: ['Use File > Save As… to write it somewhere you can write to; your edits are still on screen and auto-saved in this browser.'],
                onRetry: () => saveFile(state, showStatus, saveFileAs)
            });
        }
        return;
    }

    if (/^[^/\\]+\.json$/i.test(state.projectPath || '')) {
        try {
            await fs.putToServer(state.projectPath, content);
            showStatus(`Saved ${state.projectPath} to disk ${new Date().toLocaleTimeString()}`);
            return;
        } catch (err) {
            // The GANTT is not always behind its own server.py — opened from
            // file:// or served by something GET-only, the PUT will not land.
            // Say so, then fall through to the copy rather than losing the edit.
            console.warn("Server save unavailable:", err);
            showStatus(`Could not write ${state.projectPath} (${err.message}) — choose where to save`, true);
        }
    }

    return saveFileAs(state);
}

export async function saveFileAs(state, el, showStatus) {
    try {
        P.stamp(state.projectData);
        const file = await fs.saveFileAs(JSON.stringify(state.projectData, null, 2), state.projectPath || "project.json");
        if (file) {
            state.currentFileHandle = file.handle;
            el.activeFilename.innerText = `📊 Gan't Do It: ${file.name}`;
            showStatus(`Saved as: ${file.name}`);
        }
    } catch (err) {
        console.error(err);
        showStatus(err.message, true);
        tellProblem(err && err.name === 'NotAllowedError' ? 'permission_denied' : 'save_failed', {
            subject: 'Save As…', detail: err.message,
            fix: ['Pick another folder (Downloads always works); your edits are still on screen.'],
            onRetry: () => saveFileAs(state, el, showStatus)
        });
    }
}
