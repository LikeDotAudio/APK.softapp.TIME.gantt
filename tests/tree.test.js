// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
/* Tree operations and the validator. Run: npm test */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as gantt from '../js/Rows/index.js';
import { validateProjectData } from '../js/file/validator.js';
import { getWeekNumber } from '../js/Rows/getWeekNumber.js';

function plan() {
    return [
        { RootID: '1', name: 'A', parents: [
            { ParentID: '1', name: 'A1', duration: 2 },
            { ParentID: '2', name: 'A2', duration: 3 },
        ] },
        { RootID: '2', name: 'B', duration: 1 },
    ];
}
const names = tasks => tasks.map(t => t.name);

test('findTask by dotted id', () => {
    const roots = plan();
    assert.equal(gantt.findTask(roots, '1.2').name, 'A2');
    assert.equal(gantt.findTask(roots, '2').name, 'B');
});

test('indent (right) files the task under its previous sibling', () => {
    const roots = plan();
    assert.equal(gantt.shift.shiftItem(roots, '1.2', 'right'), true);
    assert.deepEqual(names(roots[0].parents), ['A1']);
    assert.deepEqual(names(gantt.getChildren(roots[0].parents[0])), ['A2']);
    assert.equal(roots[0].parents[0].type, 'summary');
});

test('outdent (left) puts the task after its parent', () => {
    const roots = plan();
    assert.equal(gantt.shift.shiftItem(roots, '1.1', 'left'), true);
    assert.deepEqual(names(roots), ['A', 'A1', 'B']);
    assert.equal(gantt.shift.shiftItem(roots, '1', 'left'), false, 'a root cannot outdent');
});

test('moveItem refuses to nest a task inside itself', () => {
    const roots = plan();
    assert.equal(gantt.move.moveItem(roots, '1', '1.1', 'into'), false);
    assert.equal(gantt.move.moveItem(roots, '2', '1.1', 'after'), true);
    assert.deepEqual(names(roots), ['A']);
    assert.deepEqual(names(roots[0].parents), ['A1', 'B', 'A2']);
});

test('refreshIds keeps ids and de-duplicates collisions within a level', () => {
    const roots = plan();
    roots[1].RootID = '1';
    gantt.refreshIds(roots);
    assert.equal(gantt.getTaskId(roots[0]), '1');
    assert.equal(gantt.getTaskId(roots[1]), '1_1');
    assert.deepEqual(roots[0].parents.map(gantt.getTaskId), ['1', '2']);
});

test('flattenTasks waterfalls siblings and summaries span children', () => {
    const flat = gantt.flattenTasks(plan(), 0, '', { baseDate: '2026-01-01' });
    assert.deepEqual(flat.map(t => t.fullId), ['1', '1.1', '1.2', '2']);
    const a = flat[0];
    assert.equal(a.duration, 5);
    assert.equal(flat[2].calculatedStart.slice(0, 10), new Date(new Date('2026-01-01T00:00:00').getTime() + 2 * 864e5).toISOString().slice(0, 10));
});

test('validateProjectData re-indexes by depth and refuses a newer format', () => {
    const p = { roots: [{ RootID: '7', parents: [{ ParentID: '9' }, { ParentID: '9' }] }] };
    const r = validateProjectData(p);
    assert.equal(r.valid, true);
    assert.equal(p.roots[0].RootID, '1');
    assert.deepEqual(p.roots[0].parents.map(t => t.ParentID), ['1', '2']);
    const v2 = validateProjectData({ formatVersion: 2, roots: [] });
    assert.equal(v2.valid, false);
    assert.match(v2.message, /newer/);
});

test('ISO week number', () => {
    assert.equal(getWeekNumber(new Date(2026, 0, 1)), 1);
    assert.equal(getWeekNumber(new Date(2021, 0, 3)), 53);
    assert.equal(getWeekNumber(new Date(2026, 9, 30)), 44);
});
