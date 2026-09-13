// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
/**
 * Matrix: a nested tree-table. Depth becomes the column, every leaf occupies a
 * row, and each parent is a tall cell spanning the rows of all its descendants
 * (like a spreadsheet outline). Cells are sized via w/h, and structural
 * connector lines are hidden for a clean table look.
 */
const COL_W = 230;
const ROW_H = 42;
const GAP = 3;

export const matrix = {
    key: 'matrix',
    label: '🔲 Matrix',
    source: 'right',
    target: 'left',
    edgeType: 'smoothstep',
    hideEdges: true,
    compute(flatTasks, { childrenOf, roots }) {
        let minDepth = Infinity;
        flatTasks.forEach(t => { if (t.depth < minDepth) minDepth = t.depth; });
        if (!isFinite(minDepth)) minDepth = 0;

        // Assign each leaf a row; a parent's row = its first leaf, span = leaf count.
        const rowOf = new Map();
        const countOf = new Map();
        let rowCursor = 0;
        function dfs(id) {
            const kids = childrenOf.get(id) || [];
            if (!kids.length) {
                const r = rowCursor++;
                rowOf.set(id, r);
                countOf.set(id, 1);
                return { first: r, count: 1 };
            }
            let first = null;
            let count = 0;
            kids.forEach(k => {
                const res = dfs(k);
                if (first === null) first = res.first;
                count += res.count;
            });
            rowOf.set(id, first);
            countOf.set(id, count);
            return { first, count };
        }
        roots.forEach(dfs);

        const xy = new Map();
        flatTasks.forEach(t => {
            const col = t.depth - minDepth;
            const first = rowOf.get(t.fullId) || 0;
            const count = countOf.get(t.fullId) || 1;
            xy.set(t.fullId, {
                x: col * COL_W,
                y: first * ROW_H,
                w: COL_W - GAP,
                h: count * ROW_H - GAP
            });
        });
        return xy;
    }
};
