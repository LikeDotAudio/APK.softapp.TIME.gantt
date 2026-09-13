// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
/**
 * js/Menu/View/setView.js
 * Handles switching between different application views (Gantt, Spreadsheet, MindMap, etc.)
 * Manages view-specific setup, cleanup, and navigation visibility.
 */

import { state } from '../../core/state.js';
import { render } from '../../core/render.js';
import { parseJSONView, renderJSONView } from '../../views/viewJson.js';
import { renderSpreadsheet } from '../../views/spreadsheet.js';
import { renderPrinterView } from '../../views/printer.js';
import { renderMindMap } from '../../views/MindMap/index.js';
import { ensureMindMapDeps } from '../../views/MindMap/loadDeps.js';
import { el as elements } from '../../core/elements.js';

// Short, shareable URL codes for each view so a refresh keeps the same view.
const VIEW_TO_CODE = { visual: 'wbs', spreadsheet: 'sheet', printer: 'print', json: 'json', mindmap: 'mm' };
const CODE_TO_VIEW = Object.fromEntries(Object.entries(VIEW_TO_CODE).map(([v, c]) => [c, v]));

/** Reflects the active view in the URL (?view=<code>) without reloading. */
function updateViewUrl(view) {
    try {
        const url = new URL(window.location.href);
        url.searchParams.set('view', VIEW_TO_CODE[view] || view);
        window.history.replaceState(null, '', url);
    } catch (e) { /* non-fatal */ }
}

/** Reads the desired view from the URL (?view=<code>), or null if absent/invalid. */
export function getViewFromUrl() {
    try {
        const code = new URL(window.location.href).searchParams.get('view');
        if (!code) return null;
        return CODE_TO_VIEW[code.toLowerCase()] || null;
    } catch (e) {
        return null;
    }
}

/**
 * Switches the active application view.
 * 
 * @param {string} targetViewName - Identifier of the view to activate ('visual', 'spreadsheet', etc.)
 */
export function setView(targetViewName) {
    const previousViewName = state.currentView;
    state.currentView = targetViewName;
    updateViewUrl(targetViewName);

    // Toggle 'active' class on all view container divs
    const viewIdentifiers = ['visual', 'spreadsheet', 'printer', 'json', 'mindmap'];
    viewIdentifiers.forEach(viewId => {
        const viewContainerElement = document.getElementById(`view-${viewId}`);
        if (viewContainerElement) {
            viewContainerElement.classList.toggle('active', viewId === targetViewName);
        }
    });

    // Handle data transition when leaving the JSON editor
    if (previousViewName === 'json' && targetViewName !== 'json') {
        const parsedProjectData = parseJSONView(elements.jsonEditor.value);
        if (parsedProjectData) {
            state.projectData = parsedProjectData;
        }
        elements.jsonEditor.value = '';
    }

    // Individual view cleanup logic
    const viewToCleanupMap = {
        'visual': elements.ganttChart,
        'spreadsheet': document.getElementById('view-spreadsheet'),
        'printer': document.getElementById('view-printer'),
        'mindmap': document.getElementById('view-mindmap')
    };

    if (previousViewName !== targetViewName && viewToCleanupMap[previousViewName]) {
        viewToCleanupMap[previousViewName].innerHTML = '';
    }

    // Initialize the new view
    if (targetViewName === 'json') {
        renderJSONView(state.projectData, elements.jsonEditor);
    } else if (targetViewName === 'spreadsheet') {
        renderSpreadsheet(state.projectData, document.getElementById('view-spreadsheet'), state.flatTasks);
    } else if (targetViewName === 'printer') {
        renderPrinterView(state.projectData, document.getElementById('view-printer'));
    } else if (targetViewName === 'mindmap') {
        const mindmapContainer = document.getElementById('view-mindmap');
        mindmapContainer.innerHTML = '<div style="color:#888; padding:20px;">Loading Mind Map…</div>';
        ensureMindMapDeps()
            .then(() => renderMindMap(state.projectData, mindmapContainer, state.flatTasks))
            .catch(err => {
                mindmapContainer.innerHTML =
                    `<div style="color:red; padding:20px;">Failed to load Mind Map dependencies: ${err.message}</div>`;
            });
    } else {
        // Default to Gantt (visual) view
        render();
    }

    // Show/Hide Navigator based on the active view
    const navigatorElement = document.getElementById('gantt-navigator');
    if (navigatorElement) {
        navigatorElement.style.display = (targetViewName === 'visual') ? 'block' : 'none';
    }
}
