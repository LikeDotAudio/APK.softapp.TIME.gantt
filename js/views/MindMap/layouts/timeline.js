// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
import { TIME } from '../../../core/constants.js';

const PX_PER_DAY = 16; // horizontal spread per day (wider = less crowded)
const TL_ROW_Y = 70;   // each task gets its own row so nothing overlaps vertically

/**
 * Timeline: X by calculated start date, with every task on its own row (in
 * outline order). This keeps it readable — like a Gantt — instead of piling
 * same-dated siblings on top of each other. Maps to Mindomo's Timeline.
 */
export const timeline = {
    key: 'timeline',
    label: '➡️ Linear',
    source: 'right',
    target: 'left',
    edgeType: 'smoothstep',
    compute(flatTasks) {
        let minTime = Infinity;
        flatTasks.forEach(t => {
            const time = new Date(t.calculatedStart).getTime();
            if (!isNaN(time) && time < minTime) minTime = time;
        });
        if (minTime === Infinity) minTime = 0;

        const xy = new Map();
        flatTasks.forEach((t, i) => {
            const time = new Date(t.calculatedStart).getTime();
            const days = isNaN(time) ? 0 : (time - minTime) / TIME.MILLISECONDS_PER_DAY;
            xy.set(t.fullId, {
                x: days * PX_PER_DAY,
                y: i * TL_ROW_Y
            });
        });
        return xy;
    }
};
