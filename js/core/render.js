// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
import { state } from './state.js';
import { el } from './elements.js';
import { showStatus } from '../StatusBar/updateStatus.js';
import * as timeline from '../timeline/index.js'; 
import { renderSpreadsheet } from '../views/spreadsheet.js';
import { renderPrinterView } from '../views/printer.js';
import { renderMindMap } from '../views/MindMap/index.js';
import { ensureMindMapDeps } from '../views/MindMap/loadDeps.js';
import { log } from '../utils/logger.js';
import { hasTextQuery } from '../Search/filter.js';
import { tellProblem } from '../utils/problem.js';

// Web worker reference for offloading expensive layout calculations.
let workerRef = null;
export function setWorker(w) { workerRef = workerRef || w; }
let currentRequestId = 0;
export function getCurrentRequestId() { return currentRequestId; }
export function incrementRequestId() { return ++currentRequestId; }
// Main entry point for updating the screen.
// updateFlat triggers a fresh layout calculation via the web worker.
export function render(updateFlat = true) {
    log('render', 'Visual frame update', { view: state.currentView, updateFlat });
    try {
        if (state.currentView === 'visual') {
            if (updateFlat) {
                // Flattening is expensive; offload to worker to keep UI responsive.
                const requestId = incrementRequestId();
                // A text search looks through the whole tree: folded branches are
                // expanded for the flatten so hidden matches can still surface.
                const foldedIds = hasTextQuery() ? new Set() : state.foldedIds;
                workerRef.postMessage({ 
                    action: 'flatten', 
                    payload: { 
                        roots: state.projectData.roots, 
                        options: { baseDate: state.projectData.baseDate, foldedIds },
                        requestId 
                    } 
                });
            } else {
                // If flattening isn't required (e.g. scrolling), just re-render the viewable window.
                timeline.renderGantt(state.projectData, state.zoomLevel, state.foldedIds, state.selectedTaskFullIds, el.ganttChart, state.flatTasks, false, state.projectMin, state.projectMax);
            }
        } else if (state.currentView === 'spreadsheet') {
            renderSpreadsheet(state.projectData, document.getElementById('view-spreadsheet'));
        } else if (state.currentView === 'printer') {
            renderPrinterView(state.projectData, document.getElementById('view-printer'));
        } else if (state.currentView === 'mindmap') {
            ensureMindMapDeps()
                .then(() => renderMindMap(state.projectData, document.getElementById('view-mindmap'), state.flatTasks))
                .catch(err => console.warn('Mind Map deps not available:', err));
        }
        
        // Update status bar with selection details
        if (state.selectedTaskFullIds.size > 0) {
            const count = state.selectedTaskFullIds.size;
            const ids = Array.from(state.selectedTaskFullIds).join(', ');
            showStatus(`Selected: ${count} task(s) - IDs: ${ids}`);
        } else {
            showStatus("System Ready.");
        }
    } catch (err) {
        console.error("Render error:", err);
        showStatus("Render error: " + err.message, true);
        tellProblem(err, { subject: 'drawing the chart', fix: ['Undo the last change (Ctrl+Z) — it may be what the chart cannot draw.'], onRetry: () => render() });
    }
}
