// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
/**
 * js/Search/panel.js
 * The search & filter popover anchored to the "Task Name" column header.
 *
 * The popover lives on document.body rather than inside the Gantt header,
 * because the header re-renders on every horizontal scroll and would otherwise
 * destroy the panel (and the focus/caret) mid-keystroke.
 */

import { state } from '../core/state.js';
import { render } from '../core/render.js';
import { showStatus } from '../StatusBar/updateStatus.js';
import { LAYOUT, Z_INDEX } from '../core/constants.js';
import { getFilter, setFilter, resetFilter, isFilterActive } from './filter.js';

const PANEL_ID = 'task-search-panel';
const DEBOUNCE_MS = 180;

let panelEl = null;
let debounceTimer = null;
let lastMatchCursor = -1;
// Set when the user hits Enter on an edited query: the jump has to wait for the
// worker to hand back the newly filtered rows.
let pendingJumpDirection = 0;
// The filter block starts collapsed so the popover covers as few result rows
// as possible; it stays expanded once opened, for the rest of the session.
let filtersExpanded = false;

/** Builds the panel markup once and caches the element. */
function buildPanel() {
    if (panelEl) return panelEl;

    panelEl = document.createElement('div');
    panelEl.id = PANEL_ID;
    panelEl.className = 'task-search-panel';
    panelEl.style.zIndex = String(Z_INDEX.NAVIGATOR + 10);
    panelEl.innerHTML = `
        <div class="tsp-header">
            <span class="tsp-title">🔍 Search &amp; Filter Tasks</span>
            <button class="tsp-close" data-search-action="close" title="Close (Esc)">✕</button>
        </div>

        <div class="tsp-row tsp-search-row">
            <input type="text" class="tsp-input" data-search-field="query"
                   placeholder="Search task names…" autocomplete="off" spellcheck="false">
            <button class="tsp-nav" data-search-action="prev" title="Previous match (Shift+Enter)">▲</button>
            <button class="tsp-nav" data-search-action="next" title="Next match (Enter)">▼</button>
            <button class="tsp-nav tsp-filters-toggle" data-search-action="toggleFilters"
                    title="Show filters">Filters ▾</button>
        </div>

        <div class="tsp-filters" data-search-filters>
        <div class="tsp-row">
            <label class="tsp-label">Match</label>
            <select class="tsp-select" data-search-field="mode">
                <option value="contains">Contains</option>
                <option value="starts">Starts with</option>
                <option value="exact">Exact</option>
                <option value="regex">Regex</option>
            </select>
            <label class="tsp-check"><input type="checkbox" data-search-field="caseSensitive"> Aa</label>
        </div>

        <div class="tsp-row">
            <label class="tsp-label">Search in</label>
            <label class="tsp-check"><input type="checkbox" data-search-field="field.name" checked> Name</label>
            <label class="tsp-check"><input type="checkbox" data-search-field="field.dependency"> Dependency</label>
            <label class="tsp-check"><input type="checkbox" data-search-field="field.id"> ID</label>
        </div>

        <div class="tsp-divider"></div>

        <div class="tsp-row">
            <label class="tsp-label">Level</label>
            <label class="tsp-check"><input type="checkbox" data-search-field="depth.0"> Root</label>
            <label class="tsp-check"><input type="checkbox" data-search-field="depth.1"> Parent</label>
            <label class="tsp-check"><input type="checkbox" data-search-field="depth.2"> Child</label>
            <label class="tsp-check"><input type="checkbox" data-search-field="depth.3"> Siblings</label>
        </div>

        <div class="tsp-row">
            <label class="tsp-label">Progress</label>
            <select class="tsp-select" data-search-field="progress">
                <option value="any">Any</option>
                <option value="none">Not started (0%)</option>
                <option value="partial">In progress (1–99%)</option>
                <option value="done">Complete (100%)</option>
            </select>
            <label class="tsp-check"><input type="checkbox" data-search-field="hasDependency"> Has dependency</label>
        </div>

        <div class="tsp-row">
            <label class="tsp-label">Starts</label>
            <input type="date" class="tsp-date" data-search-field="startFrom" title="On or after">
            <span class="tsp-dash">→</span>
            <input type="date" class="tsp-date" data-search-field="startTo" title="On or before">
        </div>

        <div class="tsp-divider"></div>

        <div class="tsp-row">
            <label class="tsp-check"><input type="checkbox" data-search-field="showAncestors" checked> Keep parent rows</label>
            <label class="tsp-check"><input type="checkbox" data-search-field="showDescendants"> Include subtasks</label>
        </div>
        </div>

        <div class="tsp-footer">
            <span class="tsp-summary" data-search-summary>No filter applied.</span>
            <button class="tsp-btn" data-search-action="clear">Clear</button>
        </div>`;

    document.body.appendChild(panelEl);
    wirePanel(panelEl);
    return panelEl;
}

/** Pushes the current filter object into the form controls. */
function syncControlsFromFilter() {
    if (!panelEl) return;
    const filter = getFilter();

    panelEl.querySelector('[data-search-field="query"]').value = filter.query;
    panelEl.querySelector('[data-search-field="mode"]').value = filter.mode;
    panelEl.querySelector('[data-search-field="caseSensitive"]').checked = filter.caseSensitive;
    panelEl.querySelector('[data-search-field="progress"]').value = filter.progress;
    panelEl.querySelector('[data-search-field="hasDependency"]').checked = filter.hasDependency;
    panelEl.querySelector('[data-search-field="startFrom"]').value = filter.startFrom;
    panelEl.querySelector('[data-search-field="startTo"]').value = filter.startTo;
    panelEl.querySelector('[data-search-field="showAncestors"]').checked = filter.showAncestors;
    panelEl.querySelector('[data-search-field="showDescendants"]').checked = filter.showDescendants;

    ['name', 'dependency', 'id'].forEach(field => {
        panelEl.querySelector(`[data-search-field="field.${field}"]`).checked = Boolean(filter.fields[field]);
    });
    [0, 1, 2, 3].forEach(depth => {
        panelEl.querySelector(`[data-search-field="depth.${depth}"]`).checked = filter.depths.includes(depth);
    });
}

/** Reads every control back into the filter object. */
function readFilterFromControls() {
    const value = selector => panelEl.querySelector(`[data-search-field="${selector}"]`);

    setFilter({
        query: value('query').value,
        mode: value('mode').value,
        caseSensitive: value('caseSensitive').checked,
        fields: {
            name: value('field.name').checked,
            dependency: value('field.dependency').checked,
            id: value('field.id').checked
        },
        depths: [0, 1, 2, 3].filter(depth => value(`depth.${depth}`).checked),
        progress: value('progress').value,
        hasDependency: value('hasDependency').checked,
        startFrom: value('startFrom').value,
        startTo: value('startTo').value,
        showAncestors: value('showAncestors').checked,
        showDescendants: value('showDescendants').checked
    });
}

/** Re-runs the filter through the normal render pipeline. */
function applyAndRender() {
    lastMatchCursor = -1;
    readFilterFromControls();
    render(true);
}

function scheduleApply() {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(applyAndRender, DEBOUNCE_MS);
}

/** Scrolls the Gantt so a given flat-list index sits in the middle of the viewport. */
function scrollToRowIndex(index) {
    const container = document.getElementById('gantt-container');
    if (!container || index < 0) return;
    const rowTop = LAYOUT.HEADER_HEIGHT_PX + index * LAYOUT.DEFAULT_ROW_HEIGHT_PX;
    container.scrollTop = Math.max(0, rowTop - container.clientHeight / 2);
}

/** Moves selection to the next/previous matching row and scrolls it into view. */
function stepMatch(direction) {
    const matchIds = state.filterMatchIds;
    const rows = state.flatTasks || [];
    const matchIndexes = rows
        .map((task, index) => (matchIds && matchIds.has(task.fullId) ? index : -1))
        .filter(index => index >= 0);

    if (!matchIndexes.length) {
        showStatus('No matching tasks.', true);
        return;
    }

    const position = matchIndexes.indexOf(lastMatchCursor);
    let nextPosition;
    if (position === -1) {
        nextPosition = direction > 0 ? 0 : matchIndexes.length - 1;
    } else {
        nextPosition = (position + direction + matchIndexes.length) % matchIndexes.length;
    }

    lastMatchCursor = matchIndexes[nextPosition];
    const task = rows[lastMatchCursor];

    state.selectedTaskFullIds.clear();
    state.selectedTaskFullIds.add(task.fullId);
    scrollToRowIndex(lastMatchCursor);
    render(false);
    showStatus(`Match ${nextPosition + 1} of ${matchIndexes.length}: ${task.name}`);
}

function wirePanel(panel) {
    panel.addEventListener('input', event => {
        const field = event.target.dataset.searchField;
        if (!field) return;
        if (field === 'query') scheduleApply();
    });

    panel.addEventListener('change', event => {
        if (!event.target.dataset.searchField) return;
        if (debounceTimer) clearTimeout(debounceTimer);
        applyAndRender();
    });

    panel.addEventListener('click', event => {
        const action = event.target.closest('[data-search-action]')?.dataset.searchAction;
        if (!action) return;
        if (action === 'close') closeTaskSearch();
        if (action === 'clear') {
            resetFilter();
            syncControlsFromFilter();
            lastMatchCursor = -1;
            render(true);
        }
        if (action === 'next') stepMatch(1);
        if (action === 'prev') stepMatch(-1);
        if (action === 'toggleFilters') {
            filtersExpanded = !filtersExpanded;
            syncFiltersVisibility();
            positionPanel();
        }
    });

    panel.addEventListener('keydown', event => {
        if (event.key === 'Escape') {
            event.stopPropagation();
            closeTaskSearch();
        } else if (event.key === 'Enter') {
            event.preventDefault();
            const direction = event.shiftKey ? -1 : 1;
            if (debounceTimer) {
                // A keystroke is still pending: apply it now and jump once the
                // worker hands back the filtered rows (see onTasksFiltered).
                clearTimeout(debounceTimer);
                debounceTimer = null;
                pendingJumpDirection = direction;
                applyAndRender();
                return;
            }
            stepMatch(direction);
        }
    });
}

/** Shows or hides the filter block and reflects it on the toggle button. */
function syncFiltersVisibility() {
    if (!panelEl) return;
    const filtersEl = panelEl.querySelector('[data-search-filters]');
    const toggleEl = panelEl.querySelector('[data-search-action="toggleFilters"]');
    filtersEl.style.display = filtersExpanded ? 'block' : 'none';
    toggleEl.textContent = filtersExpanded ? 'Filters ▴' : 'Filters ▾';
    toggleEl.classList.toggle('tsp-filters-on', hasNonTextFilter());
}

/** True when a filter other than the text query is narrowing the rows. */
function hasNonTextFilter() {
    const filter = getFilter();
    return Boolean(
        filter.depths.length ||
        filter.progress !== 'any' ||
        filter.hasDependency ||
        filter.startFrom ||
        filter.startTo
    );
}

/** Keeps the popover pinned under the Task Name header cell. */
function positionPanel() {
    if (!panelEl || panelEl.style.display === 'none') return;
    const anchor = document.querySelector('.gantt-header .h-cell.c-name');
    const container = document.getElementById('gantt-container');
    const rect = (anchor || container || document.body).getBoundingClientRect();

    const width = panelEl.offsetWidth || 340;
    const left = Math.min(Math.max(8, rect.left), window.innerWidth - width - 8);
    const top = Math.min(rect.bottom + 4, window.innerHeight - 60);

    panelEl.style.left = `${left}px`;
    panelEl.style.top = `${top}px`;
}

function onDocumentClick(event) {
    if (!panelEl || panelEl.style.display === 'none') return;
    if (panelEl.contains(event.target)) return;
    if (event.target.closest('[data-action="openTaskSearch"]')) return;
    closeTaskSearch();
}

/** Opens (or focuses) the search panel. */
export function openTaskSearch() {
    buildPanel();
    syncControlsFromFilter();
    // A filter arriving from a previous session-open should be visible, not hidden.
    if (hasNonTextFilter()) filtersExpanded = true;
    syncFiltersVisibility();
    panelEl.style.display = 'block';
    positionPanel();
    updateFilterSummary();

    const queryInput = panelEl.querySelector('[data-search-field="query"]');
    queryInput.focus();
    queryInput.select();

    document.addEventListener('mousedown', onDocumentClick);
    window.addEventListener('resize', positionPanel);
}

/** Hides the panel. The filter itself stays applied until cleared. */
export function closeTaskSearch() {
    if (!panelEl) return;
    panelEl.style.display = 'none';
    document.removeEventListener('mousedown', onDocumentClick);
    window.removeEventListener('resize', positionPanel);
}

/** Opens the panel if closed, closes it if already open. */
export function toggleTaskSearch() {
    if (panelEl && panelEl.style.display === 'block') closeTaskSearch();
    else openTaskSearch();
}

export function isTaskSearchOpen() {
    return Boolean(panelEl && panelEl.style.display === 'block');
}

/**
 * Called by the worker bridge once a fresh flatten has been filtered into
 * state.flatTasks. Refreshes the counts and flushes a queued match jump.
 */
export function onTasksFiltered() {
    updateFilterSummary();
    if (pendingJumpDirection) {
        const direction = pendingJumpDirection;
        pendingJumpDirection = 0;
        stepMatch(direction);
    }
}

/**
 * Refreshes the "x of y" line so the count reflects what is actually on screen.
 */
export function updateFilterSummary() {
    if (!panelEl) return;
    const summaryEl = panelEl.querySelector('[data-search-summary]');
    const stats = state.filterStats || { matched: 0, total: 0, rows: 0 };

    if (!isFilterActive()) {
        summaryEl.textContent = `No filter applied — ${stats.total} tasks.`;
        summaryEl.classList.remove('tsp-summary-active', 'tsp-summary-empty');
        return;
    }

    summaryEl.textContent = `${stats.matched} match${stats.matched === 1 ? '' : 'es'} · ${stats.rows} rows shown of ${stats.total}`;
    panelEl.querySelector('[data-search-action="toggleFilters"]').classList.toggle('tsp-filters-on', hasNonTextFilter());
    summaryEl.classList.toggle('tsp-summary-empty', stats.matched === 0);
    summaryEl.classList.toggle('tsp-summary-active', stats.matched > 0);
}

/** Global Ctrl+F / Cmd+F entry point. */
export function setupSearchShortcut() {
    window.addEventListener('keydown', event => {
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'f') {
            if (state.currentView !== 'visual') return;
            event.preventDefault();
            openTaskSearch();
        } else if (event.key === 'Escape' && isTaskSearchOpen()) {
            closeTaskSearch();
        }
    });
}
