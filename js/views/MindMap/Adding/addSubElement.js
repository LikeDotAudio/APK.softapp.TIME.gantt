// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
import { state } from '../../../core/state.js';
import { render } from '../../../core/render.js';
import { findTask } from '../../../Rows/search.js';
import { refreshIds } from '../../../Rows/index.js';
import { undoManager } from '../../../Undo/manager.js';
import { requestEdit } from '../NodeEditing/pendingEdit.js';
import { appendChild, depthOf } from './createTask.js';

/**
 * js/views/MindMap/Adding/addSubElement.js
 * Adds a new sub-element (child) to a Mind Map node via the TAB key.
 *
 * Allowed for Root (depth 0), Parent (depth 1) and Child (depth 2). A Sibling
 * (depth 3+) is a leaf level and cannot take sub-elements.
 */

/** Whether a sub-element may be added to the given node. */
export function canAddSub(fullId) {
    return !!fullId && depthOf(fullId) <= 2;
}

/**
 * Adds a child to the node and re-renders. No-op (returns false) for siblings.
 * @param {string} fullId - The node to add a child to.
 * @returns {string|false} The new child's full id, or false if not added.
 */
export function addSubElement(fullId) {
    if (!canAddSub(fullId)) return false;
    const task = findTask(state.projectData.roots, fullId);
    if (!task) return false;

    undoManager.pushState();
    const localId = appendChild(task, depthOf(fullId) + 1);
    state.foldedIds.delete(fullId); // expand so the new child is visible/editable
    refreshIds(state.projectData.roots);

    const newFullId = `${fullId}.${localId}`;
    requestEdit(newFullId); // open the new node in edit mode once it mounts
    render(true);
    return newFullId;
}
