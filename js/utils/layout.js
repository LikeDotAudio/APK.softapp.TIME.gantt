// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
import { state } from '../core/state.js';
export function getStickyWidthPx() {
    // Resolve computed styles once; calling getComputedStyle per column forces a
    // style recalc on each iteration. This runs on every Gantt render.
    const styles = getComputedStyle(document.documentElement);
    // Define the list of column names used in the Gantt chart layout
    const cols = ['root', 'parent', 'child', 'sibling', 'color', 'dep', 'name', 'prog', 'start', 'end', 'dur'];
    let total = 0;
    cols.forEach(c => {
        total += parseFloat(styles.getPropertyValue(`--${c}-w`)) || 0;
    });
    return total;
}
export function autoZoom() {
    const container = document.getElementById('gantt-container');
    if (!container) return;
    const viewportWidth = container.clientWidth;
    const stickyWidthPx = getStickyWidthPx(); 
    // Calculate the available width for the timeline after accounting for sticky columns
    const timelineWidth = viewportWidth - stickyWidthPx;
    if (timelineWidth > 200) {
        let targetZoom = Math.floor(timelineWidth / 28);
        state.zoomLevel = Math.max(20, Math.min(100, targetZoom));
    }
}
// A single reusable canvas context for text measurement, created lazily.
// Avoids allocating a fresh canvas on every flatten.
let measureCtx = null;
function getMeasureContext() {
    if (!measureCtx) {
        measureCtx = document.createElement('canvas').getContext('2d');
        measureCtx.font = "12.8px 'Segoe UI', sans-serif";
    }
    return measureCtx;
}

export function calculateTaskNameWidth(flatTasks) {
    if (!flatTasks || flatTasks.length === 0) return 280;
    const ctx = getMeasureContext();
    let maxWidth = 100;
    flatTasks.forEach(t => {
        const indent = (t.depth || 0) * 10;
        const triangleWidth = 14; 
        const textWidth = ctx.measureText(t.name || '').width;
        const total = indent + triangleWidth + textWidth + 20;
        if (total > maxWidth) maxWidth = total;
    });
    const headerWidth = ctx.measureText("Task Name").width + 30;
    return Math.ceil(Math.max(maxWidth, headerWidth, 280));
}
