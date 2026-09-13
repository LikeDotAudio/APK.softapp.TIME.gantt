// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
import { LEVEL_X, twoSidedLayout } from './shared.js';

/**
 * Horizontal: a balanced mind map — the root sits in the middle with branches
 * fanning out to the LEFT and RIGHT.
 */
export const horizontal = {
    key: 'horizontal',
    label: '↔️ Horizontal',
    source: 'right',
    target: 'left',
    edgeType: 'smoothstep',
    compute(flatTasks, { childrenOf, roots }) {
        return twoSidedLayout(flatTasks, childrenOf, roots, 'x', LEVEL_X);
    }
};
