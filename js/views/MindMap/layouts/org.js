// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
import { ORG_DEPTH_Y, ORG_LEVELS, ORG_STAGGER, tidyLayout, siblingIndexMap } from './shared.js';

/**
 * Org Chart (top → down): depth is the vertical axis, sibling slot is the
 * horizontal axis. Siblings are staggered across ORG_LEVELS rows (1-2-3,
 * 1-2-3 … "waterfall") so wide neighbouring nodes never share a row and
 * overlap. Maps to Mindomo's Organigram.
 */
export const org = {
    key: 'org',
    label: '⬇️ Top down',
    source: 'bottom',
    target: 'top',
    edgeType: 'smoothstep',
    compute(flatTasks, { childrenOf, roots }) {
        const tidy = tidyLayout(flatTasks, childrenOf, roots);
        const siblingIndex = siblingIndexMap(childrenOf, roots);
        const xy = new Map();
        flatTasks.forEach(t => {
            const p = tidy.get(t.fullId) || { cross: 0 };
            const stagger = (siblingIndex.get(t.fullId) || 0) % ORG_LEVELS;
            xy.set(t.fullId, {
                x: p.cross,
                y: t.depth * ORG_DEPTH_Y + stagger * ORG_STAGGER
            });
        });
        return xy;
    }
};
