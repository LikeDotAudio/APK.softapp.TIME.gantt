// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
import { ROW_Y } from './shared.js';

const INDENT_X = 44; // horizontal indent per depth level
const LIST_ROW = ROW_Y * 0.62;

/**
 * List: a vertical, indented outline (depth = indent, outline order = rows).
 */
export const list = {
    key: 'list',
    label: '📃 List',
    source: 'right',
    target: 'left',
    edgeType: 'smoothstep',
    compute(flatTasks) {
        let minDepth = Infinity;
        flatTasks.forEach(t => { if (t.depth < minDepth) minDepth = t.depth; });
        if (minDepth === Infinity) minDepth = 0;
        const xy = new Map();
        flatTasks.forEach((t, i) => {
            xy.set(t.fullId, { x: (t.depth - minDepth) * INDENT_X, y: i * LIST_ROW });
        });
        return xy;
    }
};
