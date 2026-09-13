// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
import { getContrastColor } from '../../progressbar/getContrastColor.js';
import { state } from '../../core/state.js';

/**
 * js/views/MindMap/styles.js
 * Visual styling for Mind Map nodes, shared across every layout. Node shape is
 * driven per hierarchy level (root / parent / child / sibling) by
 * state.mindMapShapes, which the Shapes panel lets the user change.
 */

// Selectable shapes and how each maps to CSS.
export const SHAPES = [
    { key: 'rounded', label: 'Rounded' },
    { key: 'square',  label: 'Square' },
    { key: 'pill',    label: 'Pill' },
    { key: 'ellipse', label: 'Round' }
];

export const SHAPE_LABEL = {
    root: 'Root',
    parent: 'Parent',
    child: 'Child',
    sibling: 'Sibling'
};

const DEFAULT_SHAPES = { root: 'pill', parent: 'ellipse', child: 'square', sibling: 'rounded' };

/** Maps a task depth to its hierarchy level key. */
export function levelForDepth(depth) {
    if (depth <= 0) return 'root';
    if (depth === 1) return 'parent';
    if (depth === 2) return 'child';
    return 'sibling';
}

function shapeStyle(shapeKey) {
    switch (shapeKey) {
        case 'square':  return { borderRadius: '0px' };
        case 'pill':    return { borderRadius: '999px' };
        case 'ellipse': return { borderRadius: '50%' };
        case 'rounded':
        default:        return { borderRadius: '10px' };
    }
}

/**
 * Generates the hierarchical coloring + shape style for a Mind Map node.
 * @param {Object} task - The flattened task object.
 * @returns {Object} ReactFlow style object.
 */
export function getNodeStyle(task) {
    const bg = task.resolvedColor || '#242629';
    const color = getContrastColor(bg);

    const shapes = state.mindMapShapes || DEFAULT_SHAPES;
    const level = levelForDepth(task.depth);
    const shapeKey = shapes[level] || DEFAULT_SHAPES[level];

    return {
        background: bg,
        color: color,
        border: '1px solid #444',
        padding: '12px 20px',
        fontSize: '13px',
        fontWeight: 'bold',
        width: 250,
        boxShadow: '0 6px 12px rgba(0,0,0,0.4)',
        textAlign: 'center',
        ...shapeStyle(shapeKey)
    };
}
