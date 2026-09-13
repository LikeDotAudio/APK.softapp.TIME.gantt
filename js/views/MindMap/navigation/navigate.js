// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
/**
 * js/views/MindMap/navigation/navigate.js
 * Arrow-key movement around the tree branches:
 *   ← parent   → first child   ↑ previous sibling   ↓ next sibling
 * Operates on the currently visible (possibly isolated) flat task list.
 */

function parentOf(fullId) {
    return fullId.includes('.') ? fullId.slice(0, fullId.lastIndexOf('.')) : '';
}

/**
 * Returns the id of the node to select next, or the current id if there's
 * nowhere to go in that direction.
 * @param {Array} flatTasks - Visible flattened tasks (pre-order).
 * @param {string|null} currentId - Currently selected node id.
 * @param {'up'|'down'|'left'|'right'} direction
 * @returns {string|null}
 */
export function nextSelection(flatTasks, currentId, direction) {
    if (!flatTasks || flatTasks.length === 0) return null;
    if (!currentId) return flatTasks[0].fullId;

    const parentId = parentOf(currentId);
    const siblings = flatTasks.filter(t => parentOf(t.fullId) === parentId).map(t => t.fullId);
    const idx = siblings.indexOf(currentId);

    switch (direction) {
        case 'up':
            return idx > 0 ? siblings[idx - 1] : currentId;
        case 'down':
            return idx >= 0 && idx < siblings.length - 1 ? siblings[idx + 1] : currentId;
        case 'left':
            return parentId && flatTasks.some(t => t.fullId === parentId) ? parentId : currentId;
        case 'right': {
            const child = flatTasks.find(t => parentOf(t.fullId) === currentId);
            return child ? child.fullId : currentId;
        }
        default:
            return currentId;
    }
}
