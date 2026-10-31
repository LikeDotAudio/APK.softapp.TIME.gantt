// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
import { reparentTask } from './reparent.js';

/**
 * js/views/MindMap/contextMenu/index.js
 * Right-click context menu for a Mind Map node:
 *  - Isolate the element (+ children & siblings) / Show all
 *  - Move the node under another parent (or promote to top level)
 */

function menuStyle(x, y) {
    return {
        position: 'fixed',
        left: `${x}px`,
        top: `${y}px`,
        zIndex: 5000,
        background: '#23262a',
        border: '1px solid #3a3f44',
        borderRadius: '6px',
        boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
        minWidth: '200px',
        maxWidth: '320px',
        maxHeight: '60vh',
        overflowY: 'auto',
        color: '#ddd',
        fontSize: '12px',
        padding: '4px 0'
    };
}

const HEADER_STYLE = {
    padding: '6px 12px',
    color: '#8a9199',
    fontSize: '11px',
    letterSpacing: '0.5px',
    fontWeight: 'bold',
    borderBottom: '1px solid #3a3f44',
    marginBottom: '4px'
};

const ITEM_BASE = {
    padding: '5px 12px',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis'
};

export function ContextMenu({ menu, flatTasks, isolated, onIsolate, onShowAll, onAddChild, onAddSibling, onClose }) {
    const e = React.createElement;
    if (!menu) return null;

    const { fullId, x, y } = menu;
    const currentParent = fullId.includes('.') ? fullId.slice(0, fullId.lastIndexOf('.')) : '';
    const depth = fullId.split('.').length - 1;
    const canAddChild = depth <= 2; // root/parent/child can take sub-elements

    const candidates = (flatTasks || []).filter(t =>
        t.fullId !== fullId &&
        !t.fullId.startsWith(fullId + '.') && // not a descendant
        t.fullId !== currentParent            // not where it already lives
    );

    const choose = (parentId) => { reparentTask(fullId, parentId); onClose(); };

    const hover = {
        onMouseEnter: (ev) => { ev.currentTarget.style.background = '#3a4046'; },
        onMouseLeave: (ev) => { ev.currentTarget.style.background = 'transparent'; }
    };

    // --- Add element (top actions) ---
    const ACTION_STYLE = { ...ITEM_BASE, color: 'var(--apk-accent)', fontWeight: 'bold' };
    const topActions = [];
    if (onAddChild && canAddChild) {
        topActions.push(e('div', {
            key: '__addchild__', style: ACTION_STYLE, ...hover,
            onClick: () => { onAddChild(fullId); onClose(); }
        }, '➕ Add element (child) — Tab'));
    }
    if (onAddSibling) {
        topActions.push(e('div', {
            key: '__addsib__', style: ACTION_STYLE, ...hover,
            onClick: () => { onAddSibling(fullId); onClose(); }
        }, '➕ Add sibling — Enter'));
    }
    topActions.push(e('div', {
        key: '__isolate__',
        style: ACTION_STYLE,
        ...hover,
        onClick: () => { onIsolate(fullId); onClose(); }
    }, '🔍 Isolate (element + children + siblings)'));
    if (isolated) {
        topActions.push(e('div', {
            key: '__showall__',
            style: { ...ITEM_BASE, color: '#9fd3ff' },
            onMouseEnter: (ev) => { ev.currentTarget.style.background = '#3a4046'; },
            onMouseLeave: (ev) => { ev.currentTarget.style.background = 'transparent'; },
            onClick: () => { onShowAll(); onClose(); }
        }, '⤢ Show all'));
    }
    topActions.push(e('div', { key: '__sep__', style: { borderBottom: '1px solid #3a3f44', margin: '4px 0' } }));

    const items = [];
    if (currentParent !== '') {
        items.push(e('div', {
            key: '__root__',
            style: { ...ITEM_BASE, color: '#f4b06a', borderBottom: '1px solid #3a3f44' },
            onClick: () => choose('')
        }, '⬆ Move to top level'));
    }
    candidates.forEach(t => {
        items.push(e('div', {
            key: t.fullId,
            title: t.fullId,
            style: { ...ITEM_BASE, paddingLeft: `${12 + t.depth * 12}px`, borderLeft: `3px solid ${t.resolvedColor || 'transparent'}` },
            onMouseEnter: (ev) => { ev.currentTarget.style.background = '#3a4046'; },
            onMouseLeave: (ev) => { ev.currentTarget.style.background = 'transparent'; },
            onClick: () => choose(t.fullId)
        }, t.name || t.fullId));
    });

    return e('div', { style: menuStyle(x, y), onClick: (ev) => ev.stopPropagation() },
        topActions,
        e('div', { style: HEADER_STYLE }, 'Move to parent…'),
        items.length ? items : e('div', { style: { ...ITEM_BASE, color: '#888', cursor: 'default' } }, 'No valid targets')
    );
}
