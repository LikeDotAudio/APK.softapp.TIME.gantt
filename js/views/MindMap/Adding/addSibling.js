// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
import { state } from '../../../core/state.js';
import { render } from '../../../core/render.js';
import { findTask } from '../../../Rows/search.js';
import { refreshIds } from '../../../Rows/index.js';
import { undoManager } from '../../../Undo/manager.js';
import { requestEdit } from '../NodeEditing/pendingEdit.js';
import { appendChild, depthOf, parentOf } from './createTask.js';
import { addRoot } from './addRoot.js';

/**
 * js/views/MindMap/Adding/addSibling.js
 * Adds a sibling to the selected node (ENTER) — i.e. a new child of the node's
 * parent. For a root, a sibling is another root (central theme).
 * @param {string} fullId
 * @returns {string|false} The new sibling's full id.
 */
export function addSibling(fullId) {
    if (!fullId) return false;
    const parentFullId = parentOf(fullId);
    if (parentFullId === '') return addRoot(); // sibling of a root = new root

    const parentTask = findTask(state.projectData.roots, parentFullId);
    if (!parentTask) return false;

    undoManager.pushState();
    const localId = appendChild(parentTask, depthOf(fullId)); // sibling shares the node's depth
    state.foldedIds.delete(parentFullId);
    refreshIds(state.projectData.roots);

    const newFullId = `${parentFullId}.${localId}`;
    requestEdit(newFullId);
    render(true);
    return newFullId;
}
