// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
/**
 * js/Menu/File/loadFromPath.js
 * Handles loading project data from a specific storage path or localStorage.
 */

import { render } from '../../core/render.js';
import { loadFromPath as loadPersistentDataFromPath } from '../../utils/persistence.js';

/**
 * Triggers the persistent storage load operation.
 */
export function loadFromPath() { 
    loadPersistentDataFromPath(render); 
}
