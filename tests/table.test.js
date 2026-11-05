// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
/* THE ONE TABLE (ROAD-3494): the spreadsheet view draws APKTables 'gantt-tasks'
   and 'gantt-milestones' (js/views/spreadsheet.js on the vendored apk-table, in a
   stub DOM: apk-table-shim.cjs). Run: npm test */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const { loadApkTable, rowsOf } = createRequire(import.meta.url)('./apk-table-shim.cjs');
const APP = new URL('..', import.meta.url).pathname;

test('the sheet registers gantt-tasks and gantt-milestones; a task name is text', async () => {
    const { window, document } = loadApkTable(APP + 'vendor/apk-table/apk-table.js');
    globalThis.APKTable = window.APKTable;
    globalThis.document = document;
    const { renderSpreadsheet } = await import('../js/views/spreadsheet.js');
    // The view writes its frame with innerHTML and then finds its two hosts in it.
    const container = document.createElement('div');
    const hosts = { tasks: document.createElement('div'), milestones: document.createElement('div') };
    container.querySelector = (sel) => hosts[/data-sheet="(\w+)"/.exec(sel)[1]];
    const flat = [
        { depth: 0, wbs_root: 1, wbs_parent: 0, wbs_child: 0, wbs_sibling: 0, name: '<b>Build</b>', calculatedStart: '2026-11-02', calculatedEnd: '2026-11-06', progress: 50 },
        { depth: 1, wbs_root: 1, wbs_parent: 1, wbs_child: 0, wbs_sibling: 0, name: 'Rack', calculatedStart: '2026-11-02', calculatedEnd: '2026-11-03', dependency: '1' },
    ];
    const out = renderSpreadsheet({ roots: [], milestones: [{ name: 'FAT', date: '2026-11-06' }] }, container, flat);
    assert.equal(window.APKTable.get('gantt-tasks'), out.tasks);
    assert.equal(window.APKTable.get('gantt-milestones'), out.milestones);
    assert.deepEqual(rowsOf(out.tasks)[0], ['1', '0', '0', '0', '<b>Build</b>', '2026-11-02', '2026-11-06', '50%', '']);
    assert.ok(out.tasks.el.querySelector('tbody').children[0].classList.contains('gantt-root'));
    assert.deepEqual(rowsOf(out.milestones), [['FAT', '2026-11-06']]);
    delete globalThis.APKTable; delete globalThis.document;
});

test('the view writes no <table> markup, and index.html loads the vendored table', () => {
    assert.doesNotMatch(fs.readFileSync(APP + 'js/views/spreadsheet.js', 'utf8'), /<table|createElement\(['"]table/);
    assert.match(fs.readFileSync(APP + 'index.html', 'utf8'), /vendor\/apk-table\/apk-table\.js/);
});
