// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
/**
 * js/Search/highlight.js
 * Renders task names with the active search term marked, without ever letting
 * task text reach the DOM as markup.
 */

import { buildQueryRegex, getFilter, hasTextQuery } from './filter.js';

/** Escapes text for safe interpolation into innerHTML. */
export function escapeHtml(text) {
    return String(text ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

/**
 * Returns escaped HTML for a task name, wrapping search hits in <mark>.
 * Falls back to plain escaped text whenever no query is active.
 *
 * @param {string} text - The raw task name.
 * @returns {string} HTML safe for innerHTML.
 */
export function highlightMatch(text) {
    const raw = String(text ?? '');
    const filter = getFilter();
    if (!hasTextQuery(filter) || !filter.fields.name) return escapeHtml(raw);

    const regex = buildQueryRegex(filter);
    if (!regex) return escapeHtml(raw);

    let result = '';
    let cursor = 0;
    regex.lastIndex = 0;

    let match;
    while ((match = regex.exec(raw)) !== null) {
        // A zero-width match (e.g. the regex "a*") would spin forever otherwise.
        if (match.index === regex.lastIndex) {
            regex.lastIndex++;
            continue;
        }
        result += escapeHtml(raw.slice(cursor, match.index));
        result += `<mark class="search-hit">${escapeHtml(match[0])}</mark>`;
        cursor = match.index + match[0].length;
    }

    if (!cursor) return escapeHtml(raw);
    return result + escapeHtml(raw.slice(cursor));
}
