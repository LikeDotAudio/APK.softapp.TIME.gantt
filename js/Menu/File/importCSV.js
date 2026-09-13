// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
/**
 * js/Menu/File/importCSV.js
 * Triggers the process to load a project from a CSV file.
 */

import { state } from '../../core/state.js';
import { render } from '../../core/render.js';
import { showStatus } from '../../StatusBar/updateStatus.js';
import * as fileOperations from '../../file/index.js';
import { adoptSandboxInPlace } from './forkToSandbox.js';

/**
 * Opens the file picker for CSV files and loads the data into the application state.
 *
 * Onto the sandbox when the open project is generated. Importing somebody
 * else's schedule over a reading of this repository is the same category error
 * as saving over it; importing it into a rehearsal is the reason import exists.
 */
export async function importCSV() {
    adoptSandboxInPlace(showStatus);
    await fileOperations.loadCSV(state, render, showStatus);
}
