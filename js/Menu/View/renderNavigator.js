// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
/**
 * js/Menu/View/renderNavigator.js
 * Forces a refresh of the mini-map navigator view.
 */

import { state } from '../../core/state.js';
import { updateNav as updateNavigatorDisplay } from '../../core/clientWorker.js';

/**
 * Requests the worker to re-render the navigator canvas based on the current state.
 */
export function renderNavigator() { 
    if (updateNavigatorDisplay) {
        updateNavigatorDisplay(
            state.flatTasks, 
            state.projectMin, 
            state.projectMax, 
            state.zoomLevel, 
            state.projectData.milestones
        );
    }
}
