// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
import { state } from '../../../core/state.js';
import { render } from '../../../core/render.js';
import { moveItem } from '../../../Rows/moveItem.js';
import { findParentAndIndex } from '../../../Rows/findParentAndIndex.js';
import { refreshIds } from '../../../Rows/refreshIds.js';
import { undoManager } from '../../../Undo/manager.js';

/**
 * js/views/MindMap/contextMenu/reparent.js
 * Re-parents a task to a new parent (the right-click "Move to parent…" action).
 * Passing an empty string promotes the task to a root.
 * @param {string} fullId - The task being moved.
 * @param {string} newParentFullId - The destination parent's full id ('' = root).
 */
export function reparentTask(fullId, newParentFullId) {
    if (fullId === newParentFullId) return;
    // Disallow moving a node into itself or one of its own descendants.
    if (newParentFullId && newParentFullId.startsWith(fullId + '.')) return;

    undoManager.pushState();

    let moved = false;
    if (newParentFullId === '') {
        // Promote to a top-level root.
        const { parent, index } = findParentAndIndex(state.projectData.roots, fullId);
        if (parent && index !== -1) {
            const [task] = parent.children.splice(index, 1);
            state.projectData.roots.push(task);
            moved = true;
        }
    } else {
        moved = moveItem(state.projectData.roots, fullId, newParentFullId, 'into');
    }

    if (moved) {
        refreshIds(state.projectData.roots);
        render(true);
    }
}
