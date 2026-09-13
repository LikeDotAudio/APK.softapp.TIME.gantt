// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
import * as gantt from '../Rows/index.js';

/**
 * Folds or unfolds the entire tree to a specific depth.
 * It clears existing folds and then folds all nodes at or below the target depth.
 * 
 * @param {Array} roots 
 * @param {Set} foldedIds 
 * @param {number} targetDepth 
 */
export function foldToLevel(roots, foldedIds, targetDepth) {
    // Flatten everything (ignoring current folded state) to find all possible nodes
    const allTasks = gantt.flattenTasks(roots, 0, "", { foldedIds: new Set() });
    
    // We want to fold nodes that are AT the targetDepth to hide their children.
    // e.g., if targetDepth is 0 (Root), we fold level 0 to hide levels 1, 2, 3...
    const nodesToFold = allTasks.filter(t => t.depth >= targetDepth && t.hasChildren);
    
    if (nodesToFold.length === 0) {
        foldedIds.clear();
        return true;
    }
    
    // Check if this specific state is already applied
    const isAlreadyFolded = nodesToFold.every(t => foldedIds.has(t.fullId));
    const isExactMatch = foldedIds.size === nodesToFold.length && isAlreadyFolded;
    
    foldedIds.clear();
    
    if (!isExactMatch) {
        nodesToFold.forEach(t => foldedIds.add(t.fullId));
    }
    
    return true;
}

/**
 * Toggles an individual item's folded state.
 */
export function toggleItem(foldedIds, fullId) {
    if (foldedIds.has(fullId)) {
        foldedIds.delete(fullId);
    } else {
        foldedIds.add(fullId);
    }
    return true;
}

/**
 * Returns the HTML for the fold toggle triangle.
 */
export function getTriangle(task, isFolded) {
    const hasChildren = task.hasChildren ?? (gantt.getChildren(task)?.length > 0);
    
    if (!hasChildren) {
        // A spacer, not a control. Hidden from the tree so a reader is not told
        // about a fold toggle that is not there.
        return '<span aria-hidden="true" style="width:37px; display:inline-block;"></span>';
    }

    // We use a single character and let CSS handle the rotation animation.
    // The state lives on the ROW as aria-expanded (see renderGantt) — this is
    // the button that changes it, so it points at the row rather than
    // announcing a second, competing copy of the same state.
    return `<span class="fold-toggle ${isFolded ? 'folded' : ''}"
                  role="button"
                  tabindex="0"
                  aria-label="${isFolded ? 'Unfold' : 'Fold'} the tasks under this one"
                  data-action="toggleFold"
                  data-id="${task.fullId}">▼</span>`;
}
