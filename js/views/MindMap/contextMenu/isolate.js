// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
/**
 * js/views/MindMap/contextMenu/isolate.js
 * The right-click "Isolate" filter: keep only the selected node, its
 * descendants, its siblings, and its parent (to anchor the sibling group).
 * @param {Array} flatTasks - The full flattened task list.
 * @param {string} isolateId - The node to isolate around.
 * @returns {Array} The filtered subset.
 */
export function isolateTasks(flatTasks, isolateId) {
    const parentPrefix = isolateId.includes('.') ? isolateId.slice(0, isolateId.lastIndexOf('.')) : '';
    return flatTasks.filter(t => {
        if (t.fullId === isolateId) return true;                 // selected
        if (t.fullId.startsWith(isolateId + '.')) return true;   // descendants
        if (t.fullId === parentPrefix) return true;              // parent (anchor)
        const tParent = t.fullId.includes('.') ? t.fullId.slice(0, t.fullId.lastIndexOf('.')) : '';
        return tParent === parentPrefix;                          // siblings
    });
}
