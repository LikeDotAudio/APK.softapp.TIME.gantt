// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
import { renameTask } from './renameTask.js';
import { setNodeColor } from './colors.js';
import { ColorPalette } from './ColorPalette.js';
import { consumeEdit } from './pendingEdit.js';

/**
 * js/views/MindMap/NodeEditing/InlineEditor.js
 * The editable label inside a Mind Map node. Double-click, or select the node
 * and press F2 (delivered via the 'mindmap:edit' window event), to edit the
 * name. Enter / blur saves, Escape cancels. Shared by every layout so node
 * editing behaves identically everywhere.
 */
export function InlineEditor({ task }) {
    const e = React.createElement;
    const { useState, useEffect, useRef } = React;

    const [editing, setEditing] = useState(false);
    const [text, setText] = useState(task.name || '');
    const inputRef = useRef(null);

    // Enter edit mode when F2 targets this node.
    useEffect(() => {
        const onEditEvent = (ev) => {
            if (ev.detail && ev.detail.id === task.fullId) {
                setText(task.name || '');
                setEditing(true);
            }
        };
        window.addEventListener('mindmap:edit', onEditEvent);
        return () => window.removeEventListener('mindmap:edit', onEditEvent);
    }, [task.fullId, task.name]);

    // A freshly-added node opens straight into edit mode.
    useEffect(() => {
        if (consumeEdit(task.fullId)) {
            setText(task.name || '');
            setEditing(true);
        }
    }, []); // eslint-disable-line

    // Focus + select the field when editing begins.
    useEffect(() => {
        if (editing && inputRef.current) {
            inputRef.current.focus();
            inputRef.current.select();
        }
    }, [editing]);

    const commit = () => { setEditing(false); renameTask(task.fullId, text.trim()); };
    const cancel = () => { setEditing(false); setText(task.name || ''); };

    // Picking a colour persists any in-progress name edit too, then applies the colour.
    const pickColor = (color) => {
        renameTask(task.fullId, text.trim());
        setNodeColor(task.fullId, color);
        setEditing(false);
    };

    if (editing) {
        return e('div', {
            className: 'nodrag',
            style: { display: 'flex', flexDirection: 'column', width: '100%' }
        },
            e('input', {
                ref: inputRef,
                className: 'nodrag', // prevent ReactFlow from dragging while editing
                value: text,
                onChange: (ev) => setText(ev.target.value),
                onBlur: (ev) => {
                    // Don't commit if focus moved into the palette within this node.
                    if (ev.relatedTarget && ev.currentTarget.parentElement &&
                        ev.currentTarget.parentElement.contains(ev.relatedTarget)) return;
                    commit();
                },
                onKeyDown: (ev) => {
                    ev.stopPropagation();
                    if (ev.key === 'Enter') { ev.preventDefault(); commit(); }
                    else if (ev.key === 'Escape') { ev.preventDefault(); cancel(); }
                },
                onDoubleClick: (ev) => ev.stopPropagation(),
                style: {
                    flexGrow: 1,
                    width: '100%',
                    border: 'none',
                    outline: '2px solid rgba(255,255,255,0.6)',
                    borderRadius: '3px',
                    padding: '2px 4px',
                    font: 'inherit',
                    color: '#111',
                    background: '#fff'
                }
            }),
            e(ColorPalette, { current: task.color, onPick: pickColor })
        );
    }

    return e('div', {
        onDoubleClick: (ev) => { ev.stopPropagation(); setText(task.name || ''); setEditing(true); },
        style: { flexGrow: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }
    }, task.name);
}
