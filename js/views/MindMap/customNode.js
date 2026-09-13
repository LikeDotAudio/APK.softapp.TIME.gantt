// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
import { state } from '../../core/state.js';
import { toggleFold } from '../../Menu/View/toggleFold.js';
import { InlineEditor } from './NodeEditing/InlineEditor.js';

/**
 * Custom Mind Map node: a fold triangle, the editable label (see NodeEditing/),
 * and source/target handles whose sides follow the active layout
 * (data.sourcePos / data.targetPos).
 */
export function CustomNode({ data }) {
    const e = React.createElement;
    const { useRef } = React;
    const { Handle } = window.ReactFlow;
    const { task } = data;

    const isFolded = state.foldedIds.has(task.fullId);
    const hasChildren = task.hasChildren;

    // Long-press (click and hold without moving) selects the whole branch.
    const pressTimer = useRef(null);
    const pressStart = useRef(null);
    const clearPress = () => { if (pressTimer.current) { clearTimeout(pressTimer.current); pressTimer.current = null; } };
    const onMouseDown = (event) => {
        pressStart.current = { x: event.clientX, y: event.clientY };
        clearPress();
        pressTimer.current = setTimeout(() => {
            window.dispatchEvent(new CustomEvent('mindmap:selectBranch', { detail: { id: task.fullId } }));
        }, 450);
    };
    const onMouseMove = (event) => {
        if (!pressStart.current) return;
        if (Math.abs(event.clientX - pressStart.current.x) > 4 || Math.abs(event.clientY - pressStart.current.y) > 4) {
            clearPress(); // it's a drag, not a long press
        }
    };

    const onTriangleClick = (event) => {
        event.stopPropagation();
        toggleFold(task.fullId);
    };

    const triangle = hasChildren
        ? e('span', {
            onClick: onTriangleClick,
            style: {
                cursor: 'pointer',
                marginRight: '8px',
                display: 'inline-block',
                transform: isFolded ? 'rotate(-90deg)' : 'none',
                transition: 'transform 0.2s ease',
                width: '16px',
                textAlign: 'center'
            }
          }, '▼')
        : e('span', { style: { width: '24px', display: 'inline-block' } }); // Spacer

    return e(React.Fragment, null,
        e(Handle, { type: 'target', position: data.targetPos || 'left', style: { background: '#555' } }),
        // WBS number, tiny, top-center.
        e('div', {
            style: {
                position: 'absolute', top: '1px', left: 0, right: 0,
                textAlign: 'center', fontSize: '8px', lineHeight: '9px',
                fontWeight: 'normal', opacity: 0.6, pointerEvents: 'none'
            }
        }, task.fullId),
        e('div', {
            style: { display: 'flex', alignItems: 'center', width: '100%', height: '100%' },
            onMouseDown,
            onMouseMove,
            onMouseUp: clearPress,
            onMouseLeave: clearPress
        },
            triangle,
            e(InlineEditor, { task })
        ),
        e(Handle, { type: 'source', position: data.sourcePos || 'right', style: { background: '#555' } })
    );
}
