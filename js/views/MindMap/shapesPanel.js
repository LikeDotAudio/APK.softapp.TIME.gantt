// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
import { state } from '../../core/state.js';
import { SHAPES, SHAPE_LABEL } from './styles.js';

/**
 * js/views/MindMap/shapesPanel.js
 * Lets the user pick the node shape for each hierarchy level (Root, Parent,
 * Child, Sibling). Changes are written to state.mindMapShapes and the canvas is
 * asked to restyle via the onChange callback.
 */

const PANEL_STYLE = {
    position: 'absolute',
    top: '46px',
    right: '12px',
    zIndex: 4000,
    background: '#23262a',
    border: '1px solid #3a3f44',
    borderRadius: '8px',
    boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
    padding: '10px 12px',
    color: '#ddd',
    fontSize: '12px',
    minWidth: '180px'
};

const ROW_STYLE = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '10px',
    padding: '4px 0'
};

const SELECT_STYLE = {
    background: '#2c3034',
    color: '#eee',
    border: '1px solid #3a3f44',
    borderRadius: '4px',
    padding: '3px 6px',
    fontSize: '12px'
};

const LEVELS = ['root', 'parent', 'child', 'sibling'];

export function ShapesPanel({ onChange }) {
    const e = React.createElement;
    const shapes = state.mindMapShapes || {};

    const setShape = (level, value) => {
        state.mindMapShapes = { ...state.mindMapShapes, [level]: value };
        if (onChange) onChange();
    };

    return e('div', { style: PANEL_STYLE, onClick: (ev) => ev.stopPropagation() },
        e('div', { style: { color: '#8a9199', fontSize: '11px', fontWeight: 'bold', letterSpacing: '1px', marginBottom: '6px' } }, 'NODE SHAPES'),
        LEVELS.map(level =>
            e('div', { key: level, style: ROW_STYLE },
                e('span', null, SHAPE_LABEL[level]),
                e('select', {
                    value: shapes[level] || 'rounded',
                    style: SELECT_STYLE,
                    onChange: (ev) => setShape(level, ev.target.value)
                },
                    SHAPES.map(s => e('option', { key: s.key, value: s.key }, s.label))
                )
            )
        )
    );
}
