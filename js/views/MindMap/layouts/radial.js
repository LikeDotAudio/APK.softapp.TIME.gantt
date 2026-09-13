// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
import { RADIAL_RING } from './shared.js';

/**
 * Radial / Spider. Each top-level anchor (root) gets its own angular wedge,
 * sized in proportion to how many leaves it contains, so separate roots live in
 * separate zones and never share space. Within a wedge, leaves are spread evenly
 * and parents are averaged onto their children; radius grows with depth, so
 * nodes don't overlap.
 *
 * When a node is selected (options.centerId) the universe is re-rooted around
 * it: that node sits at the origin and its neighbours (children AND parent) fan
 * out via an undirected spanning tree. Any other roots that aren't part of its
 * component still get their own outer wedge instead of piling on the origin.
 */
export const radial = {
    key: 'radial',
    label: '🕸️ Radial',
    source: 'right',
    target: 'left',
    edgeType: 'straight',
    compute(flatTasks, { childrenOf, byId, roots }, options = {}) {
        const RING = RADIAL_RING;
        const pos = new Map();
        const centerId = (options.centerId && byId.has(options.centerId)) ? options.centerId : null;

        // Decide the tree we lay out and the top-level anchors (each = one zone).
        let getKids;
        let anchors;

        if (centerId) {
            // Undirected BFS from the center => a directed spanning tree.
            const adj = new Map();
            const link = (a, b) => { if (!adj.has(a)) adj.set(a, []); adj.get(a).push(b); };
            flatTasks.forEach(t => (childrenOf.get(t.fullId) || []).forEach(k => { link(t.fullId, k); link(k, t.fullId); }));

            const treeKids = new Map();
            const visited = new Set([centerId]);
            const queue = [centerId];
            while (queue.length) {
                const cur = queue.shift();
                (adj.get(cur) || []).forEach(nb => {
                    if (!visited.has(nb)) {
                        visited.add(nb);
                        if (!treeKids.has(cur)) treeKids.set(cur, []);
                        treeKids.get(cur).push(nb);
                        queue.push(nb);
                    }
                });
            }
            getKids = id => treeKids.get(id) || [];
            anchors = [centerId, ...roots.filter(r => !visited.has(r))];
        } else {
            getKids = id => childrenOf.get(id) || [];
            anchors = roots.slice();
        }

        // Leaf counts (memoised) drive how wide each wedge is.
        const leafMemo = new Map();
        function leaves(id) {
            if (leafMemo.has(id)) return leafMemo.get(id);
            const kids = getKids(id);
            const count = kids.length ? kids.reduce((s, k) => s + leaves(k), 0) : 1;
            leafMemo.set(id, count);
            return count;
        }
        const totalLeaves = anchors.reduce((s, a) => s + leaves(a), 0) || 1;

        let cursor = 0;
        anchors.forEach(anchorId => {
            const span = (leaves(anchorId) / totalLeaves) * Math.PI * 2;
            const start = cursor;
            cursor += span;
            const anchorLeaves = leaves(anchorId) || 1;
            // The selected universe-center sits exactly at the origin (ring 0);
            // every other anchor (root) starts one ring out so the origin stays clear.
            const ringOffset = (centerId && anchorId === centerId) ? 0 : 1;

            let leafIdx = 0;
            function place(id, depth) {
                const kids = getKids(id);
                let angle;
                if (!kids.length) {
                    angle = start + ((leafIdx + 0.5) / anchorLeaves) * span;
                    leafIdx++;
                } else {
                    const childAngles = kids.map(k => place(k, depth + 1));
                    angle = (childAngles[0] + childAngles[childAngles.length - 1]) / 2;
                }
                const radius = (depth + ringOffset) * RING;
                pos.set(id, { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius });
                return angle;
            }
            place(anchorId, 0);
        });

        flatTasks.forEach(t => { if (!pos.has(t.fullId)) pos.set(t.fullId, { x: 0, y: 0 }); });
        return pos;
    }
};
