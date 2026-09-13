// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
import { getNodeStyle } from './styles.js';
import { state } from '../../core/state.js';
import { buildAdjacency } from './layouts/shared.js';
import { LAYOUTS, getLayout } from './layouts/index.js';

// Re-export so existing importers (toolbar, etc.) keep working.
export { LAYOUTS };

/**
 * Builds ReactFlow nodes and edges for the given layout style. Position math is
 * delegated to the per-style layout managers in ./layouts/. Manual drag
 * positions (state.mindMapPositions) override the computed layout — except while
 * isolating, where the subset is laid out fresh in the active layout.
 *
 * @param {Array} flatTasks - Flattened project tasks (pre-order, with depth/fullId).
 * @param {string} [layoutKey='horizontal'] - One of LAYOUTS[].key.
 * @param {Object} [options] - { centerId } for radial, { isolateFocusId } when isolating.
 * @returns {Object} { nodes, edges }
 */
export function buildTree(flatTasks, layoutKey = 'horizontal', options = {}) {
    const nodes = [];
    const edges = [];
    if (!flatTasks || flatTasks.length === 0) return { nodes, edges };

    // Isolation keeps the ACTIVE layout (radial isolates as radial, etc.); it
    // just lays out the filtered subset fresh, ignoring saved drag positions.
    const isolating = !!options.isolateFocusId;
    const layout = getLayout(layoutKey);
    const ctx = buildAdjacency(flatTasks);
    const xyOf = layout.compute(flatTasks, ctx, options);

    const edgeType = layout.edgeType || 'smoothstep';
    const overrides = (!isolating && state.mindMapPositions && state.mindMapPositions[layout.key]) || {};

    flatTasks.forEach((t) => {
        const xy = overrides[t.fullId] || xyOf.get(t.fullId) || { x: 0, y: 0 };
        const style = getNodeStyle(t);
        if (xy.w) style.width = xy.w;          // layouts may size cells (e.g. matrix)
        if (xy.h) style.height = xy.h;

        nodes.push({
            id: t.fullId,
            data: { label: t.name, task: t, sourcePos: layout.source, targetPos: layout.target },
            position: { x: xy.x, y: xy.y },
            sourcePosition: layout.source,
            targetPosition: layout.target,
            style
        });

        if (!layout.hideEdges && t.depth > 0) {
            const parentId = t.fullId.slice(0, t.fullId.lastIndexOf('.'));
            if (ctx.byId.has(parentId)) {
                edges.push({
                    id: `e-${parentId}-${t.fullId}`,
                    source: parentId,
                    target: t.fullId,
                    type: edgeType,
                    animated: false,
                    style: { stroke: '#888', strokeWidth: 2 }
                });
            }
        }
    });

    // Dependency links drawn as free-form (curved, dashed red) lines, distinct
    // from the structural parent/child connectors.
    flatTasks.forEach((t) => {
        if (t.dependency && ctx.byId.has(t.dependency)) {
            edges.push({
                id: `dep-${t.dependency}-${t.fullId}`,
                source: t.dependency,
                target: t.fullId,
                type: 'default', // bezier "free-form" curve
                animated: true,
                style: { stroke: '#ff4a4a', strokeWidth: 2, strokeDasharray: '6 4' }
            });
        }
    });

    return { nodes, edges };
}
