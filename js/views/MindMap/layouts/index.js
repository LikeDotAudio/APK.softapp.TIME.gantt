// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
/**
 * js/views/MindMap/layouts/index.js
 * Registry of Mind Map layout managers. Each layout lives in its own file and
 * exports a descriptor: { key, label, source, target, edgeType, compute }.
 */
import { freeform } from './freeform.js';
import { list } from './list.js';
import { matrix } from './matrix.js';
import { vertical } from './vertical.js';
import { horizontal } from './horizontal.js';
import { org } from './org.js';
import { radial } from './radial.js';
import { timeline } from './timeline.js';

// Order shown in the toolbar.
export const LAYOUTS = [freeform, list, matrix, vertical, horizontal, org, radial, timeline];

const LAYOUT_MAP = new Map(LAYOUTS.map(l => [l.key, l]));

export function getLayout(key) {
    return LAYOUT_MAP.get(key) || LAYOUTS[0];
}
