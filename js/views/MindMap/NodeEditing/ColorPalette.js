// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
import { NODE_COLORS } from './colors.js';

/**
 * js/views/MindMap/NodeEditing/ColorPalette.js
 * A compact row of colour swatches mirroring the Gantt timeline palette.
 * @param {string} current - The currently selected colour ('none' if unset).
 * @param {function} onPick - Called with the chosen colour.
 */
export function ColorPalette({ current, onPick }) {
    const e = React.createElement;
    const selected = (current || 'none').toLowerCase();

    return e('div', {
        className: 'nodrag',
        onClick: (ev) => ev.stopPropagation(),
        // Keep focus on the name input so its onBlur doesn't close the editor
        // (and unmount this palette) before the swatch click registers.
        onMouseDown: (ev) => ev.preventDefault(),
        style: { display: 'flex', flexWrap: 'wrap', gap: '3px', marginTop: '6px', justifyContent: 'center' }
    },
        NODE_COLORS.map(color => {
            const isNone = color === 'none';
            const isActive = color.toLowerCase() === selected;
            return e('div', {
                key: color,
                title: isNone ? 'No Color' : color,
                onClick: (ev) => { ev.stopPropagation(); onPick(color); },
                style: {
                    width: '16px',
                    height: '16px',
                    borderRadius: '3px',
                    cursor: 'pointer',
                    boxSizing: 'border-box',
                    background: isNone ? 'transparent' : color,
                    border: isActive ? '2px solid #fff' : '1px solid rgba(255,255,255,0.4)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                }
            }, isNone ? e('span', { style: { color: '#888', transform: 'rotate(45deg)', fontWeight: 'bold', fontSize: '12px' } }, '|') : null);
        })
    );
}
