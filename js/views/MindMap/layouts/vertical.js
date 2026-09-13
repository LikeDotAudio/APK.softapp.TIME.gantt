// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
import { ORG_DEPTH_Y, ORG_STAGGER, twoSidedLayout } from './shared.js';

/**
 * Vertical: a balanced mind map — the root sits in the middle with branches
 * fanning UP and DOWN. Siblings are staggered (1-2-3 waterfall) like the
 * top-down layout so wide neighbours don't overlap horizontally.
 */
export const vertical = {
    key: 'vertical',
    label: '↕️ Vertical',
    source: 'bottom',
    target: 'top',
    edgeType: 'smoothstep',
    compute(flatTasks, { childrenOf, roots }) {
        return twoSidedLayout(flatTasks, childrenOf, roots, 'y', ORG_DEPTH_Y, ORG_STAGGER);
    }
};
