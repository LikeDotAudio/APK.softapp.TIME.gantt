// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
/**
 * js/Menu/File/forkToSandbox.js
 * Copy whatever is open into the sandbox project, and switch to it.
 *
 * THIS IS THE ITEM THAT SHOULD BE WHERE `Save` IS. On a generated project Save
 * is a lie and Save As is a dead end -- it makes a copy that leaves the
 * building, which nothing reads back and which the TimeLine strip and display
 * go on ignoring. Forking is the third thing: the rehearsal starts as the
 * record, at whatever moment you took it, and diverges from there inside a
 * project the rest of the shell does not quote.
 *
 * It writes the sandbox's autosave slot directly rather than PUTting the file.
 * The sandbox's whole contract is that it is per-viewer scratch -- writing the
 * tracked `sandbox.json` back to disk would make the rehearsal a repository
 * change, which is exactly what this exists to avoid. `sandbox.json` on disk is
 * the seed a fresh window opens; the fork is what you are actually working in.
 */

import { state } from '../../core/state.js';
import { showStatus } from '../../StatusBar/updateStatus.js';
import { el as elements } from '../../core/elements.js';
import { SANDBOX_PROJECT, isSandbox, isGenerated, projectLabel, reflectProjectKind }
    from '../../utils/projectKind.js';

/* The same move as forkToSandbox(), WITHOUT the navigation.
 *
 * Import is the caller that needs it: `Fork to sandbox` reloads the window, and
 * a reload throws away the CSV the operator just picked. So an import onto a
 * generated project re-points the open project at the sandbox in place, and the
 * imported rows land in `gantt_autosave_sandbox.json` instead of over a reading
 * of the repository. Autosave already keys on the project path, so redirecting
 * the path is the whole of the redirection.
 *
 * Returns true when it moved, so the caller can say so.
 */
export function adoptSandboxInPlace(showStatusFn) {
    if (!isGenerated(state.projectPath)) return false;
    const from = state.projectPath;
    state.projectPath = SANDBOX_PROJECT;
    state.currentFileHandle = null;      /* the handle pointed at the reading */
    if (elements.activeFilename) {
        elements.activeFilename.innerText =
            `📊 Gan't Do It: ${projectLabel(SANDBOX_PROJECT, false)}`;
    }
    reflectProjectKind(SANDBOX_PROJECT);
    if (showStatusFn) {
        showStatusFn(`Importing into the sandbox — ${from} is generated and stays as it is.`);
    }
    return true;
}

export function forkToSandbox() {
    if (isSandbox(state.projectPath)) {
        showStatus('Already in the sandbox — this IS the rehearsal.', true);
        return;
    }

    const from = state.projectPath;
    try {
        localStorage.setItem(`gantt_autosave_${SANDBOX_PROJECT}`,
                             JSON.stringify(state.projectData));
    } catch (e) {
        /* Quota, almost always: this project plus its undo snapshots is
           megabytes. Say so on the status bar -- a silent failure here would
           open an empty sandbox and read as the fork having worked. */
        console.warn('Fork to sandbox failed:', e);
        showStatus(`Could not fork to the sandbox (${e.name || 'error'})`, true);
        return;
    }

    /* Navigate rather than swap state in place. `?project=` is the one route
       that is already understood by loadFromPath(), the Projects picker and a
       plain refresh, so the forked window behaves like any other opened
       project instead of like a mode this file invented. */
    showStatus(`Forked ${from} into the sandbox…`);
    window.location.search = `?project=${encodeURIComponent(SANDBOX_PROJECT)}`;
}
