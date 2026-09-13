// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
import { state } from '../../../core/state.js';
import { toggleFold } from '../../../Menu/View/toggleFold.js';
import { nextSelection } from '../navigation/navigate.js';
import { addSubElement } from '../Adding/addSubElement.js';

const ARROW_DIRS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };

/**
 * js/views/MindMap/Hierarchy/index.js
 * The hierarchy menu: a collapsible outline docked to the left of the Mind Map
 * canvas. Renders `flatTasks` (pre-order DFS, so it doubles as outline order) as
 * an indented list. Clicking a row focuses/centers that node on the canvas;
 * clicking the triangle folds/unfolds, sharing fold state with the canvas via
 * the same `foldedIds` set and `toggleFold` used elsewhere.
 */

const PANEL_STYLE = {
    width: '260px',
    minWidth: '200px',
    height: '100%',
    overflowY: 'auto',
    background: '#202325',
    borderRight: '1px solid #3a3f44',
    fontSize: '12px',
    color: '#ddd',
    flexShrink: 0,
    userSelect: 'none'
};

const HEADER_STYLE = {
    position: 'sticky',
    top: 0,
    padding: '8px 12px',
    background: '#16181a',
    color: '#8a9199',
    fontSize: '11px',
    letterSpacing: '1px',
    fontWeight: 'bold',
    borderBottom: '1px solid #3a3f44',
    zIndex: 1
};

function SidebarRow({ task, selectedId, onSelect }) {
    const e = React.createElement;
    const isFolded = state.foldedIds.has(task.fullId);
    const isSelected = task.fullId === selectedId;

    const triangle = task.hasChildren
        ? e('span', {
            onClick: (ev) => { ev.stopPropagation(); toggleFold(task.fullId); },
            style: {
                cursor: 'pointer',
                display: 'inline-block',
                width: '14px',
                textAlign: 'center',
                color: '#9aa1a8',
                transform: isFolded ? 'rotate(-90deg)' : 'none',
                transition: 'transform 0.15s ease'
            }
          }, '▾')
        : e('span', { style: { display: 'inline-block', width: '14px' } });

    return e('div', {
        onClick: () => onSelect(task.fullId),
        title: task.name,
        style: {
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            padding: '3px 8px',
            paddingLeft: `${8 + task.depth * 14}px`,
            cursor: 'pointer',
            background: isSelected ? '#3a4046' : 'transparent',
            borderLeft: `3px solid ${task.resolvedColor || 'transparent'}`,
            whiteSpace: 'nowrap'
        }
    },
        triangle,
        e('span', {
            style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }
        }, task.name || '(unnamed)')
    );
}

export function Sidebar({ flatTasks, selectedId, onFocus }) {
    const e = React.createElement;
    const { useRef } = React;
    const panelRef = useRef(null);

    // Select a node and keep keyboard focus on the panel for continued nav.
    const selectAndFocus = (id) => {
        onFocus(id);
        if (panelRef.current) panelRef.current.focus();
    };

    const onKeyDown = (ev) => {
        if (ev.key === 'Tab') {                       // add a new sub-element
            ev.preventDefault();
            if (selectedId) addSubElement(selectedId);
            return;
        }
        if (ev.key === 'F2') {                         // edit the selected node
            ev.preventDefault();
            if (selectedId) window.dispatchEvent(new CustomEvent('mindmap:edit', { detail: { id: selectedId } }));
            return;
        }
        const dir = ARROW_DIRS[ev.key];                // ↑↓ siblings, ← parent, → child
        if (dir) {
            ev.preventDefault();
            const next = nextSelection(flatTasks, selectedId, dir);
            if (next) selectAndFocus(next);
        }
    };

    return e('div', { ref: panelRef, tabIndex: 0, style: PANEL_STYLE, onKeyDown },
        e('div', { style: HEADER_STYLE }, 'HIERARCHY'),
        e('div', { style: { padding: '4px 0' } },
            (flatTasks || []).map(t =>
                e(SidebarRow, { key: t.fullId, task: t, selectedId, onSelect: selectAndFocus })
            )
        )
    );
}
