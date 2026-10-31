// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
/* CSV export → import round trip. Run: npm test */
import test from 'node:test';
import assert from 'node:assert/strict';
import { projectToCsv, csvToProject, splitCsvLine } from '../js/file/csv.js';
import '../project-format.js';

const P = globalThis.APKGanttProject;

test('splitCsvLine keeps escaped quotes and quoted commas', () => {
    assert.deepEqual(splitCsvLine('"1","say ""hi"", then go","3"'), ['1', 'say "hi", then go', '3']);
});

test('round trip keeps the tree, names, durations and milestones', () => {
    const project = {
        baseDate: '2026-01-01',
        roots: [{ name: 'Root "one"', parents: [
            { name: 'P, with comma', duration: 2, children: [
                { name: 'C', duration: 3, siblings: [{ name: 'S', duration: 4 }] },
            ] },
        ] }],
        milestones: [{ name: 'Ship', date: '2026-02-01' }],
    };
    const back = csvToProject(projectToCsv(project));
    const names = [];
    P.walk(back.roots, (t, d) => names.push([d, t.name]));
    assert.deepEqual(names, [[0, 'Root "one"'], [1, 'P, with comma'], [2, 'C'], [3, 'S']]);
    assert.equal(back.roots[0].parents[0].children[0].siblings[0].duration, 4);
    assert.deepEqual(back.milestones, [{ name: 'Ship', date: '2026-02-01' }]);
    assert.deepEqual(P.validate({ roots: back.roots, milestones: back.milestones }), []);
});
