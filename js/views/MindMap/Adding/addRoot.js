// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
import { state } from '../../../core/state.js';
import { render } from '../../../core/render.js';
import { refreshIds, setTaskId } from '../../../Rows/index.js';
import { undoManager } from '../../../Undo/manager.js';
import { requestEdit } from '../NodeEditing/pendingEdit.js';
import { nextLocalId } from './createTask.js';

/**
 * js/views/MindMap/Adding/addRoot.js
 * Adds a new top-level root ("central theme") and opens it for editing.
 * @returns {string} The new root's full id.
 */
export function addRoot() {
    undoManager.pushState();
    const roots = state.projectData.roots;
    const localId = nextLocalId(roots);
    const root = { name: 'New Topic', duration: 1, type: 'task' };
    setTaskId(root, localId, 0);
    roots.push(root);
    refreshIds(roots);
    requestEdit(localId);
    render(true);
    return localId;
}
