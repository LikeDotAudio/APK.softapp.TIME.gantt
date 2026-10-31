// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
import { LAYOUTS } from './layouts/index.js';

/**
 * js/views/MindMap/toolbar.js
 * The Mind Map layout-style selector bar. Each button switches the canvas to a
 * different layout (side tree, org chart, radial, timeline) over the same task
 * hierarchy. The active style is highlighted.
 */

const BAR_STYLE = {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '6px 10px',
    background: '#16181a',
    borderBottom: '1px solid #3a3f44',
    flexShrink: 0
};

const LABEL_STYLE = {
    color: '#8a9199',
    fontSize: '11px',
    letterSpacing: '1px',
    fontWeight: 'bold',
    marginRight: '4px'
};

function buttonStyle(isActive) {
    return {
        background: isActive ? 'var(--apk-accent)' : '#2c3034',
        color: isActive ? '#1a1c1e' : '#cdd2d6',
        border: '1px solid ' + (isActive ? 'var(--apk-accent)' : '#3a3f44'),
        borderRadius: '6px',
        padding: '5px 10px',
        fontSize: '12px',
        fontWeight: isActive ? 'bold' : 'normal',
        cursor: 'pointer',
        whiteSpace: 'nowrap'
    };
}

function disabledStyle(base) {
    return { ...base, opacity: 0.4, cursor: 'not-allowed' };
}

export function Toolbar({ active, onSelect, onToggleShapes, shapesOpen, onIsolate, onShowAll, isolated, canIsolate }) {
    const e = React.createElement;

    const isolateStyle = canIsolate ? buttonStyle(false) : disabledStyle(buttonStyle(false));
    const showAllStyle = isolated ? buttonStyle(true) : disabledStyle(buttonStyle(false));

    return e('div', { style: BAR_STYLE },
        e('span', { style: LABEL_STYLE }, 'LAYOUT'),
        LAYOUTS.map(l =>
            e('button', {
                key: l.key,
                onClick: () => onSelect(l.key),
                title: l.label,
                style: buttonStyle(l.key === active)
            }, l.label)
        ),
        e('span', { style: { flexGrow: 1 } }),
        e('button', {
            onClick: (ev) => { ev.stopPropagation(); if (canIsolate) onIsolate(); },
            disabled: !canIsolate,
            title: canIsolate ? 'Isolate the selected element + its children and siblings' : 'Select a node first',
            style: isolateStyle
        }, '🔍 Isolate'),
        e('button', {
            onClick: (ev) => { ev.stopPropagation(); if (isolated) onShowAll(); },
            disabled: !isolated,
            title: 'Show the whole map',
            style: showAllStyle
        }, '⤢ Show all'),
        e('button', {
            onClick: (ev) => { ev.stopPropagation(); onToggleShapes(); },
            title: 'Choose node shapes per level',
            style: buttonStyle(shapesOpen)
        }, '⬡ Shapes')
    );
}
