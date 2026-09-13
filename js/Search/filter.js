// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
/**
 * js/Search/filter.js
 * The matching engine behind the Task Name search panel.
 * Operates on the flattened task list produced by the worker, so every filter
 * runs against calculated dates and resolved hierarchy without re-flattening.
 */

import { state } from '../core/state.js';

/** Default (inactive) filter shape. Mirrors state.taskFilter. */
export const DEFAULT_FILTER = {
    query: '',
    mode: 'contains',        // 'contains' | 'starts' | 'exact' | 'regex'
    caseSensitive: false,
    fields: { name: true, dependency: false, id: false },
    depths: [],              // empty = any depth; 3 means "3 and deeper"
    progress: 'any',         // 'any' | 'none' | 'partial' | 'done'
    hasDependency: false,
    startFrom: '',           // ISO yyyy-mm-dd, inclusive
    startTo: '',             // ISO yyyy-mm-dd, inclusive
    showAncestors: true,
    showDescendants: false
};

/** @returns {Object} The live filter, seeded on first use. */
export function getFilter() {
    if (!state.taskFilter) {
        state.taskFilter = structuredClone(DEFAULT_FILTER);
    }
    return state.taskFilter;
}

/** Merges a patch into the live filter. */
export function setFilter(patch) {
    const filter = getFilter();
    Object.assign(filter, patch);
    return filter;
}

/** Restores every field to its default. */
export function resetFilter() {
    state.taskFilter = structuredClone(DEFAULT_FILTER);
    return state.taskFilter;
}

/** True when any criterion would narrow the row set. */
export function isFilterActive(filter = getFilter()) {
    return Boolean(
        filter.query.trim() ||
        filter.depths.length ||
        filter.progress !== 'any' ||
        filter.hasDependency ||
        filter.startFrom ||
        filter.startTo
    );
}

/** True when the query alone is narrowing (used to decide whether to search inside folds). */
export function hasTextQuery(filter = getFilter()) {
    return Boolean(filter.query.trim());
}

function escapeRegExp(text) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Compiles the query into a RegExp. Returns null when there is no usable query
 * (empty, or a regex the user is still half way through typing).
 */
export function buildQueryRegex(filter = getFilter()) {
    const query = filter.query.trim();
    if (!query) return null;

    const flags = filter.caseSensitive ? 'g' : 'gi';
    try {
        if (filter.mode === 'regex') return new RegExp(query, flags);
        const escaped = escapeRegExp(query);
        if (filter.mode === 'starts') return new RegExp(`^${escaped}`, flags);
        if (filter.mode === 'exact') return new RegExp(`^${escaped}$`, flags);
        return new RegExp(escaped, flags);
    } catch (err) {
        // An incomplete regex is a typing state, not an error condition.
        return null;
    }
}

function progressBucketMatches(task, bucket) {
    if (bucket === 'any') return true;
    const progress = Number(task.progress) || 0;
    if (bucket === 'none') return progress <= 0;
    if (bucket === 'done') return progress >= 100;
    return progress > 0 && progress < 100;
}

function depthMatches(task, depths) {
    if (!depths.length) return true;
    const depth = task.depth || 0;
    // The "Siblings" bucket is open-ended: it covers depth 3 and anything deeper.
    if (depths.includes(3) && depth >= 3) return true;
    return depths.includes(depth);
}

function dateRangeMatches(task, filter) {
    if (!filter.startFrom && !filter.startTo) return true;
    const start = new Date(task.calculatedStart);
    if (isNaN(start.getTime())) return false;

    // Compare on the same calendar day the Start column prints (the UTC day),
    // so a range never excludes a row that visibly sits inside it.
    const startDay = start.toISOString().slice(0, 10);
    if (filter.startFrom && startDay < filter.startFrom) return false;
    if (filter.startTo && startDay > filter.startTo) return false;
    return true;
}

function queryMatches(task, filter, regex) {
    if (!regex) return true;
    const haystacks = [];
    if (filter.fields.name) haystacks.push(task.name || '');
    if (filter.fields.dependency) haystacks.push(task.dependency || '');
    if (filter.fields.id) haystacks.push(task.fullId || '');
    if (!haystacks.length) return false;

    return haystacks.some(text => {
        regex.lastIndex = 0;
        return regex.test(text);
    });
}

/** True when a single flat task satisfies every criterion. */
export function taskMatches(task, filter = getFilter(), regex = buildQueryRegex(filter)) {
    if (!queryMatches(task, filter, regex)) return false;
    if (!depthMatches(task, filter.depths)) return false;
    if (!progressBucketMatches(task, filter.progress)) return false;
    if (filter.hasDependency && !String(task.dependency || '').trim()) return false;
    if (!dateRangeMatches(task, filter)) return false;
    return true;
}

/** All dot-notated ancestor ids of a full id ("1.2.3" -> ["1", "1.2"]). */
function ancestorIdsOf(fullId) {
    const parts = String(fullId).split('.');
    const ancestors = [];
    for (let i = 1; i < parts.length; i++) {
        ancestors.push(parts.slice(0, i).join('.'));
    }
    return ancestors;
}

/**
 * Narrows a flat task list to the current filter.
 *
 * @param {Array<Object>} flatTasks - The full flattened list from the worker.
 * @returns {{rows: Array<Object>, matchIds: Set<string>, total: number}}
 *          rows: what the Gantt should draw (matches plus any requested context)
 *          matchIds: the ids that matched on their own merit (used for highlighting)
 */
export function applyTaskFilter(flatTasks) {
    const filter = getFilter();
    if (!flatTasks || !isFilterActive(filter)) {
        return { rows: flatTasks || [], matchIds: new Set(), total: flatTasks ? flatTasks.length : 0 };
    }

    const regex = buildQueryRegex(filter);
    const matchIds = new Set();
    for (const task of flatTasks) {
        if (taskMatches(task, filter, regex)) matchIds.add(task.fullId);
    }

    const keepIds = new Set(matchIds);

    if (filter.showAncestors) {
        for (const id of matchIds) {
            for (const ancestorId of ancestorIdsOf(id)) keepIds.add(ancestorId);
        }
    }

    if (filter.showDescendants) {
        for (const task of flatTasks) {
            if (keepIds.has(task.fullId)) continue;
            // A descendant's id is prefixed by its ancestor's id plus a dot.
            for (const ancestorId of ancestorIdsOf(task.fullId)) {
                if (matchIds.has(ancestorId)) {
                    keepIds.add(task.fullId);
                    break;
                }
            }
        }
    }

    return {
        rows: flatTasks.filter(task => keepIds.has(task.fullId)),
        matchIds,
        total: flatTasks.length
    };
}

/**
 * True when a row matched the filter on its own merit (as opposed to being a
 * parent/subtask kept only for context).
 */
export function isMatchedRow(fullId) {
    return Boolean(isFilterActive() && state.filterMatchIds && state.filterMatchIds.has(fullId));
}

/** Short human-readable description of the active filter, for the column header. */
export function describeFilter() {
    const filter = getFilter();
    if (!isFilterActive(filter)) return '';
    const parts = [];
    if (filter.query.trim()) parts.push(`"${filter.query.trim()}"`);
    if (filter.depths.length) parts.push(`level ${filter.depths.join(',')}`);
    if (filter.progress !== 'any') parts.push(filter.progress);
    if (filter.hasDependency) parts.push('has dep');
    if (filter.startFrom || filter.startTo) parts.push(`${filter.startFrom || '…'}→${filter.startTo || '…'}`);
    return parts.join(' · ');
}
