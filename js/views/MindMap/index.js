// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
import * as gantt from '../../Rows/index.js';
import { state } from '../../core/state.js';
import { createFlowComponent } from './Navigator/index.js';

/**
 * Main entry point for rendering the Mind Map view.
 * Refactored into modular components for tree building, coloring, and navigation.
 */
export function renderMindMap(projectData, container) {
    if (!container) return;

    // Safety check for dependencies
    if (!window.React || !window.ReactFlow) {
        container.innerHTML = '<div style="color:red; padding:20px;">ReactFlow dependencies are not loaded.</div>';
        return;
    }

    // 1. Flatten with the current fold state so the "Fold to" controls filter the
    //    Mind Map just like the Gantt view (folded subtrees drop out).
    const flat = gantt.flattenTasks(projectData.roots, 0, "", {
        baseDate: projectData.baseDate,
        foldedIds: state.foldedIds
    });

    // 2. Create the Flow component (builds nodes/edges per selected layout) - See navigator.js
    const FlowComponent = createFlowComponent(flat);

    // 3. Render to the DOM
    if (!container._reactRoot) {
        container._reactRoot = ReactDOM.createRoot(container);
    }
    
    const e = React.createElement;
    container._reactRoot.render(e(FlowComponent));
}
