// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
/**
 * js/views/MindMap/NodeEditing/pendingEdit.js
 * One-shot handoff so a freshly-added node opens in edit mode once it mounts.
 * The async re-render means we can't focus the node synchronously, so the new
 * node's editor consumes this flag when it first renders.
 */
let pendingEditId = null;

/** Request that the node with this id enter edit mode when it next mounts. */
export function requestEdit(fullId) { pendingEditId = fullId; }

/** Returns true once (and clears) if this id was the pending edit target. */
export function consumeEdit(fullId) {
    if (pendingEditId && pendingEditId === fullId) {
        pendingEditId = null;
        return true;
    }
    return false;
}
