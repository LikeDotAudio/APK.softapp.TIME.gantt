// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
/* The published contract (project-format.js): what MANAGEMENT.Projects and the
   APK:OS strip rely on. Run: npm test */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import '../project-format.js';
import { buildIndex, serialise } from '../tools/projects-index.js';

const P = globalThis.APKGanttProject;
const dir = new URL('..', import.meta.url);
const read = f => JSON.parse(fs.readFileSync(new URL(f, dir), 'utf8'));

function memoryStorage() {
    const m = new Map();
    return {
        getItem: k => (m.has(k) ? m.get(k) : null),
        setItem: (k, v) => m.set(k, String(v)),
        removeItem: k => m.delete(k),
        _m: m,
    };
}

test('every tracked project reads as v1', () => {
    for (const f of ['sample.json', 'show.json', 'sandbox.json']) {
        assert.deepEqual(P.validate(read(f)), [], f);
        assert.equal(P.formatVersionOf(read(f)), 1);
    }
});

test('childrenOf accepts the four keys in preference order', () => {
    assert.deepEqual(P.childrenOf({ parents: [1] }), [1]);
    assert.deepEqual(P.childrenOf({ children: [2] }), [2]);
    assert.deepEqual(P.childrenOf({ siblings: [3] }), [3]);
    assert.deepEqual(P.childrenOf({ roots: [0], parents: [1] }), [0]);
    assert.equal(P.childrenOf({}), null);
    assert.equal(P.childrenOf(null), null);
});

test('countTasks walks every depth', () => {
    const roots = [{ parents: [{ children: [{ siblings: [{}, {}] }] }] }, {}];
    assert.equal(P.countTasks(roots), 6);
    let depths = [];
    P.walk(roots, (t, d) => depths.push(d));
    assert.deepEqual(depths, [0, 1, 2, 3, 3, 0]);
});

test('a newer formatVersion is refused with a reason', () => {
    const r = P.readProject({ formatVersion: 2, roots: [] });
    assert.match(r.error, /newer than this reader/);
    assert.ok(P.readProject({ roots: [] }).project);
    assert.match(P.validate({ roots: 'x' })[0], /roots must be an array/);
    assert.match(P.validate({ roots: [], narrative: '../x' })[0], /narrative/);
});

test('stamp writes the current version', () => {
    assert.equal(P.stamp({ roots: [] }).formatVersion, P.FORMAT_VERSION);
});

test('selection: names only, the sandbox never claims, storage failures are quiet', () => {
    const s = memoryStorage();
    assert.equal(P.readSelection(s), P.DEFAULT_PROJECT);
    assert.equal(P.writeSelection('show.json', s), true);
    assert.equal(P.readSelection(s), 'show.json');
    assert.equal(P.writeSelection('../etc/x.json', s), false);
    assert.equal(P.writeSelection(P.SANDBOX_PROJECT, s), false);
    assert.equal(P.readSelection(s), 'show.json');
    s.setItem('gantt_project_path', 'a/b.json');
    assert.equal(P.readSelection(s), P.DEFAULT_PROJECT);
    const broken = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };
    assert.equal(P.readSelection(broken), P.DEFAULT_PROJECT);
    assert.equal(P.writeSelection('show.json', broken), false);
});

test('autosave: read only when it holds a valid plan; drop is the GANTT\'s', () => {
    const s = memoryStorage();
    P.writeSelection('show.json', s);
    assert.equal(P.readAutosave(s), null);
    assert.equal(P.hasAutosave('show.json', s), false);
    P.writeAutosave('show.json', { roots: [] }, s);
    assert.equal(P.hasAutosave('show.json', s), true);
    assert.equal(P.readAutosave(s), null, 'an empty plan is not a plan');
    P.writeAutosave('show.json', { roots: [{ name: 'x' }] }, s);
    assert.equal(P.readAutosave(s).source, 'show.json');
    assert.ok(P.dropAutosave('show.json', s));
    assert.equal(P.hasAutosave('show.json', s), false);
    assert.equal(P.autosaveKey('show.json'), 'gantt_autosave_show.json');
});

test('links: open and ask-to-discard', () => {
    assert.equal(P.openUrl('../g/', 'a b.json'), '../g/index.html?project=a%20b.json');
    const d = P.discardUrl('', 'show.json');
    assert.equal(d, 'index.html?project=show.json&discard=autosave');
    assert.equal(P.wantsDiscard('?' + d.split('?')[1]), true);
    assert.equal(P.wantsDiscard('?project=show.json'), false);
    assert.equal(P.narrativeUrl('the-nightly'), '../TIME.Narratives/the-nightly.json');
    assert.equal(P.narrativeUrl('../x'), null);
    assert.equal(P.narrativesDir(), P.NARRATIVES_DIR);
});

test('projects.json lists every project file in the folder', () => {
    assert.equal(fs.readFileSync(new URL('projects.json', dir), 'utf8'), serialise(buildIndex()));
    const files = read('projects.json').projects.map(p => p.file);
    assert.ok(files.includes(P.DEFAULT_PROJECT));
    assert.ok(!files.includes('display.json'));
    assert.ok(!files.includes('project.schema.json'));
});
