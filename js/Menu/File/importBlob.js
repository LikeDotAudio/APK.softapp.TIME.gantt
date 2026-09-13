// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
/**
 * js/Menu/File/importBlob.js
 * Triggers the BLOB import overlay for pasting unstructured task lists.
 */

import { state } from '../../core/state.js';
import { el as elements } from '../../core/elements.js';
import { render } from '../../core/render.js';
import { showStatus } from '../../StatusBar/updateStatus.js';
import * as fileOperations from '../../file/index.js';
import { adoptSandboxInPlace } from './forkToSandbox.js';

/**
 * Opens the specialized BLOB import overlay.
 *
 * Onto the sandbox when the open project is generated — same reasoning as
 * importCSV: a pasted task list is somebody's proposal, not the record.
 */
export function importBlob() {
    adoptSandboxInPlace(showStatus);
    fileOperations.showBlobImportOverlay(state.projectData, elements, render);
}
