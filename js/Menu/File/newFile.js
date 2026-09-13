// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
/**
 * js/Menu/File/newFile.js
 * Resets the application state to create a fresh project.
 */

import { state } from '../../core/state.js';
import { el as elements } from '../../core/elements.js';
import { render } from '../../core/render.js';
import { showStatus } from '../../StatusBar/updateStatus.js';
import { renderJSONView } from '../../views/viewJson.js';
import { isGenerated } from '../../utils/projectKind.js';

/**
 * Clears current project data and initializes a new project with a default root task.
 *
 * ASKS FIRST ON A GENERATED PROJECT. On `APK.audio.json` this replaced the plan
 * of record on screen with `New Root Task` and retitled it `Unsaved Project`,
 * with nothing saying that what just vanished was a reading of the repository
 * rather than a document. The reading is one refresh away either way -- the
 * cost is the surprise, so the surprise is what this removes.
 */
export function newFile() {
    if (isGenerated(state.projectPath) && typeof confirm === 'function') {
        const ok = confirm(
            `${state.projectPath} is a reading of this repository, not a document `
            + `— generated from git and redrawn on every commit.\n\n`
            + `Start an empty project instead? (The reading comes back on refresh; `
            + `to plan against it, use File ▸ Fork to sandbox.)`);
        if (!ok) return;
    }
    state.currentFileHandle = null;
    state.projectData = {
        project: "New Project",
        baseDate: new Date().toISOString().split('T')[0],
        roots: [
            { 
                RootID: "1", 
                name: "New Root Task", 
                progress: 0, 
                type: "summary", 
                parents: [] 
            }
        ],
        milestones: []
    };
    
    state.foldedIds.clear();
    state.selectedTaskFullIds.clear();
    
    // Update UI labels
    elements.activeFilename.innerText = "📊 Gan't Do It: Unsaved Project";
    
    // Sync the JSON editor view if it exists
    renderJSONView(state.projectData, elements.jsonEditor);
    
    render();
    showStatus("New project created.");
}
