// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
import { state } from '../../../core/state.js';
import { render } from '../../../core/render.js';
import { findTask } from '../../../Rows/search.js';
import { undoManager } from '../../../Undo/manager.js';

/**
 * js/views/MindMap/NodeEditing/colors.js
 * The node colour palette — same swatches as the Gantt timeline editor
 * (js/utils/ui/barEdit.js) so colouring is consistent across views.
 */
export const NODE_COLORS = [
    'none', '#000000', '#5d4037', '#ff0000', '#ff9800', '#ffff00',
    '#00ff00', '#2196f3', '#9c27b0', '#9e9e9e', '#ffffff'
];

/**
 * Sets a task's colour (mirrors the Gantt: 'none' clears it) and re-renders.
 * @param {string} fullId
 * @param {string} color - A hex value or 'none'.
 */
export function setNodeColor(fullId, color) {
    const task = findTask(state.projectData.roots, fullId);
    if (!task) return;
    undoManager.pushState();
    task.color = color;
    render(true);
}
