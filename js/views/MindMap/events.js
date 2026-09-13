// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
import { state } from '../../core/state.js';
import { render } from '../../core/render.js';
import { findTask } from '../../Rows/search.js';
import { confirmDeleteSelected } from '../../Menu/Edit/confirmDeleteSelected.js';
import { undoManager } from '../../Undo/manager.js';

/**
 * js/views/MindMap/events.js
 * ReactFlow canvas event handlers for the Mind Map. (Right-click actions live in
 * contextMenu/, inline editing in NodeEditing/, adding in Adding/.)
 */

/**
 * Drawing a connection from one node to another creates a DEPENDENCY: the
 * target task depends on the source task. (Re-parenting is done by dragging a
 * node onto another, or via the right-click menu.)
 * @param {object} connection - The connection object from ReactFlow.
 */
export function handleConnect(connection) {
    const { source, target } = connection;
    if (!source || !target || source === target) return;

    const task = findTask(state.projectData.roots, target);
    if (!task) return;

    undoManager.pushState();
    task.dependency = source;
    render(true);
}

/**
 * Edge deletion is disabled for now to prevent accidental data loss.
 */
export function handleEdgesDelete(edgesToRemove) {
    console.log('Edge deletion is currently disabled.', edgesToRemove);
}

/**
 * Intercepts ReactFlow node deletion and routes it through the central
 * confirmation/deletion flow.
 */
export function handleNodesDelete(nodesToRemove) {
    if (nodesToRemove && nodesToRemove.length > 0) {
        const fullId = nodesToRemove[0].id;
        state.selectedTaskFullIds.clear();
        state.selectedTaskFullIds.add(fullId);
        // Re-render with unchanged data to revert ReactFlow's optimistic removal.
        render(true);
        confirmDeleteSelected();
    }
}

/**
 * Handles node drag stop. Nodes (including parents) can be freely moved: the
 * dropped position is stored as a manual override for the current layout so it
 * sticks instead of snapping back. Overrides are keyed per layout.
 * @param {Event} event
 * @param {Object} draggedNode - The node with its updated position.
 */
export function handleNodeDragStop(event, draggedNode) {
    if (!draggedNode || !draggedNode.position) return;
    undoManager.pushState(); // make the move undoable
    const layout = state.mindMapLayout || 'tree';
    if (!state.mindMapPositions[layout]) state.mindMapPositions[layout] = {};
    state.mindMapPositions[layout][draggedNode.id] = {
        x: draggedNode.position.x,
        y: draggedNode.position.y
    };
}
