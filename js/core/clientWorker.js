// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
import { state } from './state.js';
import { el } from './elements.js';
import { render, getCurrentRequestId, setWorker } from './render.js';
import { showStatus } from '../StatusBar/updateStatus.js';
import { autoZoom, calculateTaskNameWidth } from '../utils/layout.js';
import * as timeline from '../timeline/index.js';
import { APP_VERSION } from './constants.js';
import { applyTaskFilter } from '../Search/filter.js';
import { onTasksFiltered } from '../Search/panel.js';
// Versioned URL lets the browser cache the worker across loads, while still
// busting the cache on release (vs. Date.now(), which defeated caching entirely).
const worker = new Worker(`js/worker.js?v=${APP_VERSION}`, { type: 'module' });
setWorker(worker);
let firstLoad = true;
let updateNav = null;
worker.onmessage = (e) => {
    const { action, result, requestId, error } = e.data;
    if (requestId && requestId < getCurrentRequestId()) return;
    if (error) {
        showStatus("Worker error: " + error, true);
        return;
    }
    if (action === 'flattened') {
        // The timeline extents stay those of the whole project, so filtering
        // narrows the rows without rescaling the chart underneath them.
        const { rows, matchIds, total } = applyTaskFilter(result.flat);
        state.flatTasks = rows;
        state.filterMatchIds = matchIds;
        state.filterStats = { matched: matchIds.size, rows: rows.length, total };
        state.projectMin = result.min;
        state.projectMax = result.max;
        if (firstLoad && state.flatTasks.length > 0) {
            autoZoom();
            firstLoad = false;
        }
        if (!state.isResizingCol) {
            // Measured against every task, not just the filtered rows, so the
            // column does not jump around while a search is being typed.
            const nameW = calculateTaskNameWidth(result.flat);
            document.documentElement.style.setProperty('--name-w', `${nameW}px`);
        }
        timeline.renderGantt(state.projectData, state.zoomLevel, state.foldedIds, state.selectedTaskFullIds, el.ganttChart, state.flatTasks, true, state.projectMin, state.projectMax);
        if (!updateNav && state.flatTasks.length > 0) {
            const container = document.getElementById('gantt-container');
            updateNav = timeline.initNavigator(container, el.ganttChart);
        }
        if (updateNav) updateNav(state.flatTasks, state.projectMin, state.projectMax, state.zoomLevel, state.projectData.milestones);
        // Runs last: the search panel's counts and match jumps need the rows,
        // the extents and the drawn chart to already be in place.
        onTasksFiltered();
    } else if (action === 'refreshed') {
        state.projectData.roots = result;
        render(true);
    }
};
export { worker, updateNav };
