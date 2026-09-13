// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
import { state } from '../../../core/state.js';
import { render } from '../../../core/render.js';
import { findTask } from '../../../Rows/search.js';
import { refreshIds } from '../../../Rows/refreshIds.js';
import { undoManager } from '../../../Undo/manager.js';

/**
 * js/views/MindMap/NodeEditing/renameTask.js
 * Renames a task in place (used by the Mind Map's inline node editor).
 * Persists to the source tree, records undo, and re-renders.
 * @param {string} fullId - The dot-notated id of the task to rename.
 * @param {string} newName - The new task name.
 */
export function renameTask(fullId, newName) {
    const task = findTask(state.projectData.roots, fullId);
    if (task && typeof newName === 'string' && newName.length > 0 && task.name !== newName) {
        undoManager.pushState();
        task.name = newName;
        refreshIds(state.projectData.roots);
        render(true);
    }
}
