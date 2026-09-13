// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
import { getTaskId, setTaskId, getChildren, setChildren } from '../../../Rows/index.js';

/**
 * js/views/MindMap/Adding/createTask.js
 * Shared helpers for adding nodes to the Mind Map.
 */

/** Depth of a node from its dot-notated id (root = 0). */
export function depthOf(fullId) {
    return fullId.split('.').length - 1;
}

/** Parent id of a node ('' for a root). */
export function parentOf(fullId) {
    return fullId.includes('.') ? fullId.slice(0, fullId.lastIndexOf('.')) : '';
}

/** Next unique numeric local id given a sibling array. */
export function nextLocalId(siblings) {
    let maxId = 0;
    (siblings || []).forEach(c => {
        const n = parseInt(getTaskId(c), 10);
        if (!isNaN(n) && n > maxId) maxId = n;
    });
    return String(maxId + 1);
}

/**
 * Appends a new child task to a parent and returns the child's local id.
 * @param {Object} parentTask - The parent task object.
 * @param {number} childDepth - Depth of the new child (for the correct id field).
 * @param {string} [name='New Task']
 * @returns {string} The new child's local id.
 */
export function appendChild(parentTask, childDepth, name = 'New Task') {
    let children = getChildren(parentTask);
    if (!children) { children = []; setChildren(parentTask, children); }
    parentTask.type = 'summary';

    const localId = nextLocalId(children);
    const child = { name, duration: 1, type: 'task' };
    setTaskId(child, localId, childDepth);
    children.push(child);
    return localId;
}
