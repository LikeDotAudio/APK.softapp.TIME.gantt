// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
import { renderGantt } from './renderGantt.js';
import { initNavigator } from './initNavigator.js';
import { addMilestone } from './addMilestone.js';
import { startMilestoneDrag } from './startMilestoneDrag.js';
import { renderAxis } from './renderAxis.js';
export {
    renderGantt,
    initNavigator,
    addMilestone,
    startMilestoneDrag,
    renderAxis
};
// Bundle milestones for backward compatibility if needed
export const milestones = { addMilestone, startMilestoneDrag };
