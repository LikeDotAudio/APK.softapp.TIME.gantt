// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
import { LEVEL_X, twoSidedLayout } from './shared.js';

/**
 * Free form: nodes start from a balanced spread but can be dragged anywhere;
 * manual positions (applied by the builder on top) win, so the user places
 * topics freely.
 */
export const freeform = {
    key: 'freeform',
    label: '🪶 Free form',
    source: 'right',
    target: 'left',
    edgeType: 'smoothstep',
    compute(flatTasks, { childrenOf, roots }) {
        return twoSidedLayout(flatTasks, childrenOf, roots, 'x', LEVEL_X);
    }
};
