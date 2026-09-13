// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
/**
 * js/views/MindMap/layouts/shared.js
 * Shared constants and helpers used by the individual layout managers.
 * Each layout lives in its own file (tree.js, org.js, radial.js, timeline.js)
 * and exports a descriptor consumed by ./index.js.
 */

export const LEVEL_X = 340;     // horizontal distance between depth levels (tree)
export const ROW_Y = 100;       // vertical slot height per leaf
export const SUBTREE_GAP = 0.8; // extra slots around a child that has its own children
export const RADIAL_RING = 280; // radius added per ring in radial layout

// Org-chart waterfall tuning.
export const ORG_DEPTH_Y = 240; // vertical gap between depth levels
export const ORG_LEVELS = 3;    // staggered rows before the 1-2-3 pattern repeats
export const ORG_STAGGER = 60;  // vertical offset per stagger step

/**
 * Builds a parent -> children adjacency map plus the list of roots from the
 * flat (pre-order) task list. Only nodes present in the flat list are included,
 * so folded subtrees are naturally treated as leaves.
 * @returns {{ byId: Map, childrenOf: Map, roots: string[] }}
 */
export function buildAdjacency(flatTasks) {
    const byId = new Map();
    flatTasks.forEach(t => byId.set(t.fullId, t));

    const childrenOf = new Map();
    const roots = [];
    flatTasks.forEach(t => {
        const parentId = t.fullId.includes('.')
            ? t.fullId.slice(0, t.fullId.lastIndexOf('.'))
            : '';
        if (parentId && byId.has(parentId)) {
            if (!childrenOf.has(parentId)) childrenOf.set(parentId, []);
            childrenOf.get(parentId).push(t.fullId);
        } else {
            roots.push(t.fullId);
        }
    });
    return { byId, childrenOf, roots };
}

/**
 * Tidy hierarchical placement shared by the tree (L→R) and org (top-down)
 * layouts. Leaves take sequential slots along the cross axis; parents center on
 * their children, with extra spacing around branches that have their own
 * children. Returns Map(fullId -> { cross }).
 */
export function tidyLayout(flatTasks, childrenOf, roots) {
    const pos = new Map();
    let leafSlot = 0;
    function assign(id) {
        const kids = childrenOf.get(id);
        if (!kids || kids.length === 0) {
            const cross = leafSlot * ROW_Y;
            leafSlot++;
            pos.set(id, { cross });
            return cross;
        }
        const childCrosses = [];
        kids.forEach((k) => {
            const grandKids = childrenOf.get(k);
            const isParent = grandKids && grandKids.length > 0;
            if (isParent) leafSlot += SUBTREE_GAP;
            childCrosses.push(assign(k));
            if (isParent) leafSlot += SUBTREE_GAP;
        });
        const cross = (childCrosses[0] + childCrosses[childCrosses.length - 1]) / 2;
        pos.set(id, { cross });
        return cross;
    }
    roots.forEach(rootId => { assign(rootId); leafSlot += 1.5; });
    return pos;
}

/**
 * Two-sided "balanced" mind-map placement: each root's direct children are
 * split into two halves that grow in opposite directions along the main axis
 * (left/right for axis 'x', up/down for axis 'y'); the root sits centered
 * between them. Roots are stacked along the cross axis so they don't collide.
 *
 * @param {Array} flatTasks
 * @param {Map} childrenOf
 * @param {string[]} roots
 * @param {'x'|'y'} axis - Main growth axis.
 * @param {number} step - Distance per depth level along the main axis.
 * @param {number} [staggerStep=0] - If >0, stagger siblings along the main axis
 *   (1-2-3 "waterfall") so wide neighbours don't overlap on the cross axis.
 * @param {number} [levels=3] - Number of stagger rows before the pattern repeats.
 * @returns {Map} fullId -> {x, y}
 */
export function twoSidedLayout(flatTasks, childrenOf, roots, axis, step, staggerStep = 0, levels = 3) {
    const xy = new Map();
    let baseCross = 0;

    roots.forEach(rootId => {
        const kids = childrenOf.get(rootId) || [];
        const mid = Math.ceil(kids.length / 2);
        const sides = [
            { list: kids.slice(0, mid), sign: 1 },
            { list: kids.slice(mid), sign: -1 }
        ];

        const rootCrosses = [];
        let maxExtent = ROW_Y;

        sides.forEach(({ list, sign }) => {
            let leafSlot = 0;
            const assign = (id, depth, sibIndex) => {
                const childIds = childrenOf.get(id) || [];
                let cross;
                if (!childIds.length) {
                    cross = leafSlot * ROW_Y;
                    leafSlot++;
                } else {
                    const cs = childIds.map((k, i) => assign(k, depth + 1, i));
                    cross = (cs[0] + cs[cs.length - 1]) / 2;
                }
                const stagger = staggerStep ? (sibIndex % levels) * staggerStep : 0;
                const main = sign * (depth * step + stagger);
                const crossPos = baseCross + cross;
                if (axis === 'x') xy.set(id, { x: main, y: crossPos });
                else xy.set(id, { x: crossPos, y: main });
                return cross;
            };
            list.forEach((childId, i) => { rootCrosses.push(baseCross + assign(childId, 1, i)); });
            maxExtent = Math.max(maxExtent, leafSlot * ROW_Y);
        });

        const rootCross = rootCrosses.length
            ? (Math.min(...rootCrosses) + Math.max(...rootCrosses)) / 2
            : baseCross;
        if (axis === 'x') xy.set(rootId, { x: 0, y: rootCross });
        else xy.set(rootId, { x: rootCross, y: 0 });

        baseCross += maxExtent + ROW_Y * 2; // separate next root
    });

    return xy;
}

/** Index of each node within its parent's child list (roots indexed among roots). */
export function siblingIndexMap(childrenOf, roots) {
    const siblingIndex = new Map();
    roots.forEach((id, i) => siblingIndex.set(id, i));
    childrenOf.forEach(kids => kids.forEach((id, i) => siblingIndex.set(id, i)));
    return siblingIndex;
}
