// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
/* ROAD-3583: the project's .ifc twin (js/file/projectIfc.js) — an IfcWorkSchedule of IfcTask with IfcTaskTime,
   IfcRelSequence dependencies and the products / crew a task uses assigned by IfcRelAssignsToProcess; written
   byte-deterministically, read back to the same project file, saved beside the .json by the shared Save Model.
   With APK_IFC_PYTHON=<python with ifcopenshell + ifctester> the files are held to IfcOpenShell (0 schema +
   EXPRESS statements) and the BIM oracle (every APK_ set declared); IFC_OUT=<dir> also writes them there. */
process.env.TZ = 'UTC';   // the GANTT lays bars in local time; on UTC its clock and the twin's are the same
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { parseStep } from '../vendor/apk-contracts/apk-ifc.js';
import { projectToIfc, projectFromIfc, layTasks, stampMs, ifcDuration, durationDays, PROJECTION } from '../js/file/projectIfc.js';
import { flattenTasks } from '../js/Rows/flattenTasks.js';
import { buildBundle, BUNDLE } from '../scripts/vendor-ifc.mjs';
import { world } from './softappWorld.mjs';

const dir = new URL('..', import.meta.url);
const read = (f) => JSON.parse(fs.readFileSync(new URL(f, dir), 'utf8'));
const byType = (text, type) => parseStep(text).entities.filter((e) => e.type === type);

/** An installation plan with every relationship the twin writes: places, tools, crew, a dependency, milestones. */
export function installPlan() {
  return {
    formatVersion: 1,
    project: 'Studio B install',
    baseDate: '2026-11-09',
    note: 'Racks in first, then cable, then commissioning.',
    places: [{ id: 'mcr', name: 'Master Control', kind: 'room', address: '2nd floor' }, { id: 'dock', name: 'Loading dock', kind: 'dock' }],
    resources: [{ id: 'eic', name: 'Engineer in charge', role: 'EIC', color: '#9d7fe8' }, { id: 'tech', name: 'Install tech (x2)', role: 'TECH' }],
    tools: [{ id: 'rack-a', name: 'Rack A (42U)', qty: 1, kind: 'rack' }, { id: 'cat6', name: 'Cat6A spool', qty: 4, kind: 'cable', part: 'belden/10gx' }],
    roots: [
      { RootID: '1', name: 'Racks', type: 'summary', color: '#5fbf8f', parents: [
        { ParentID: '1', name: 'Deliver racks', duration: 1, progress: 100, place: 'dock', tools: ['rack-a'], resources: ['tech'] },
        { ParentID: '2', name: 'Bolt down + earth', duration: 2, progress: 40, place: 'mcr', tools: ['rack-a'], resources: ['tech', 'eic'] },
      ] },
      { RootID: '2', name: 'Cable', duration: 3, start: '2026-11-12', dependency: '1.2', tools: ['cat6'], resources: ['tech'], progress: 0 },
      { RootID: '3', name: 'Commission', duration: 2, dependency: '2', resources: ['eic'], place: 'mcr', parents: [] },
      { RootID: '4', name: 'Handover', duration: 0, type: 'milestone', dependency: '3' },
    ],
    milestones: [{ name: 'Air date', date: '2026-11-20T09:00:00', note: 'First show.' }],
  };
}

function out(name, text) {
  if (!process.env.IFC_OUT) return;
  fs.mkdirSync(process.env.IFC_OUT, { recursive: true });
  fs.writeFileSync(path.join(process.env.IFC_OUT, name), text);
}

const PROJECTS = () => [['install.ifc', installPlan()], ['show.ifc', read('show.json')], ['sample.ifc', read('sample.json')], ['sandbox.ifc', read('sandbox.json')]];

test('the vendored STEP codec is what contracts/src/ifc builds to today', async () => {
  const now = await buildBundle();
  if (now == null) return; // this repo on its own: the committed bundle is what there is
  assert.equal(fs.readFileSync(BUNDLE, 'utf8'), now, 'run node scripts/vendor-ifc.mjs');
});

for (const [name, project] of PROJECTS()) {
  test(`${name}: the same project writes the same bytes and reads back to the same file`, () => {
    const a = projectToIfc(project, { name: name.replace('.ifc', '') });
    assert.match(a, /^ISO-10303-21;/);
    assert.equal(a, projectToIfc(JSON.parse(JSON.stringify(project)), { name: name.replace('.ifc', '') }));
    out(name, a);
    assert.deepEqual(projectFromIfc(a), project);
    assert.equal(projectToIfc(projectFromIfc(a), { name: name.replace('.ifc', '') }), a, 'read and written again: the same file');
  });
}

test('the twin lays the bars where the GANTT does (flattenTasks.js waterfall)', () => {
  for (const p of [read('sample.json'), read('show.json'), installPlan()]) {
    const flat = flattenTasks(p.roots, 0, '', { baseDate: p.baseDate });
    const laid = layTasks(p.roots, stampMs(p.baseDate));
    assert.deepEqual(laid.map((r) => [r.fullId, r.start, r.end]),
      flat.map((r) => [r.fullId, new Date(r.calculatedStart).getTime(), new Date(r.calculatedEnd).getTime()]));
  }
});

test('IfcWorkSchedule, IfcTask + IfcTaskTime, IfcRelSequence, IfcRelAssignsToProcess: the plan as IFC says it', () => {
  const a = projectToIfc(installPlan(), { name: 'install' });
  const [ws] = byType(a, 'IFCWORKSCHEDULE');
  assert.deepEqual([ws.args[2], ws.args[5], ws.args[6], ws.args[11], ws.args[12], ws.args[13]],
    ['Studio B install', PROJECTION, '2026-11-09T00:00:00', '2026-11-09T00:00:00', '2026-11-20T09:00:00', { kind: 'enum', value: 'PLANNED' }]);
  const tasks = byType(a, 'IFCTASK');
  assert.deepEqual(tasks.map((t) => t.args[5]), ['1', '1.1', '1.2', '2', '3', '4', null]);
  assert.equal(tasks[6].args[9].value, 'T', 'the milestone');
  assert.equal(tasks[5].args[9].value, 'T', 'a zero-length task is a milestone');
  assert.match(a, /IFCTASKTIME\(\$,\$,\$,\.ELAPSEDTIME\.,'P1D','2026-11-09T00:00:00','2026-11-10T00:00:00',\$,\$,\$,\$,\$,\$,\$,\$,\$,\$,\$,\$,1\.\)/);
  assert.match(a, /IFCTASKTIME\(\$,\$,\$,\.ELAPSEDTIME\.,'P3D','2026-11-12T00:00:00','2026-11-15T00:00:00',/, 'an explicit start resets the waterfall');
  const seq = byType(a, 'IFCRELSEQUENCE');
  const idOf = (r) => parseStep(a).byId.get(r.id).args[5];
  assert.deepEqual(seq.map((s) => [idOf(s.args[4]), idOf(s.args[5]), s.args[7].value]), [['1.2', '2', 'FINISH_START'], ['2', '3', 'FINISH_START'], ['3', '4', 'FINISH_START']]);
  const assigns = byType(a, 'IFCRELASSIGNSTOPROCESS');
  assert.deepEqual([...new Set(assigns.map((r) => r.args[2]))].sort(), ['place', 'resources', 'tools']);
  assert.equal(byType(a, 'IFCSPACE').length, 2);
  assert.equal(byType(a, 'IFCLABORRESOURCE').length, 2);
  assert.deepEqual(byType(a, 'IFCDISTRIBUTIONELEMENT').map((e) => e.args[7]), ['rack-a', 'cat6']);
  assert.equal(byType(a, 'IFCRELASSIGNSTOCONTROL')[0].args[4].length, 5, 'four roots and the milestone');
});

test('a session that repeats is an IfcTaskTimeRecurring; its skip dates ride along as the native words', () => {
  const a = projectToIfc(read('show.json'), { name: 'show' });
  assert.match(a, /IFCRECURRENCEPATTERN\(\.DAILY\.,\$,\$,\$,\$,1,300,\$\)/);
  assert.match(a, /IFCRECURRENCEPATTERN\(\.WEEKLY\.,\$,\(1\),\$,\$,1,43,\$\)/);
  assert.equal(byType(a, 'IFCTASKTIMERECURRING').length, 2);
  assert.match(a, /"skip":\["2026-12-25","2027-01-01"\]/);
  assert.equal(byType(a, 'IFCTASK').filter((t) => t.args[12].value === 'OPERATION').length, 16, 'every task of the two sessions (1 + 12, 1 + 2) is an operation');
});

test('IfcDuration both ways', () => {
  assert.equal(ifcDuration(3), 'P3D');
  assert.equal(ifcDuration(0.0625), 'PT1H30M');
  assert.equal(ifcDuration(0), 'PT0S');
  assert.equal(ifcDuration(1.5), 'P1DT12H');
  assert.equal(durationDays('PT1H30M'), 0.0625);
  assert.equal(durationDays('P2W'), 14);
});

test('a work schedule another tool wrote reads as a plan: names, starts, durations, progress, nesting, dependencies', () => {
  const a = projectToIfc(installPlan(), { name: 'install' }).replace(/'APK_GanttTask'/g, "'APK_Other'").replace(/'APK_GanttProject'/g, "'APK_Other2'");
  const p = projectFromIfc(a);
  assert.equal(p.project, 'Studio B install');
  assert.deepEqual(p.roots.map((t) => t.name), ['Racks', 'Cable', 'Commission', 'Handover', 'Air date']);
  assert.deepEqual(p.roots[0].parents.map((t) => [t.name, t.duration, t.progress]), [['Deliver racks', 1, 100], ['Bolt down + earth', 2, 40]]);
  assert.equal(p.roots[1].start, '2026-11-12T00:00:00');
  assert.equal(p.roots[2].dependency, '2');
  assert.deepEqual(p.roots[0].parents[1].resources, ['tech', 'eic']);
  assert.throws(() => projectFromIfc(a.replace(/IFCWORKSCHEDULE\(/g, 'IFCWORKPLAN(')), /no plan in this IFC/);
});

test('File › Save Model: <name>.ifc first, then <name>.json, both or neither; Open Model reads either', async () => {
  const w = world({ framed: false });
  const p = installPlan();
  const r = await w.S.saveModel(p, { name: 'install', toIfc: (x) => projectToIfc(x, { name: 'install' }) });
  assert.equal(r.ok, true);
  assert.deepEqual(w.downloads.map((d) => d.name), ['install.ifc', 'install.json']);
  assert.equal(w.downloads[0].text, projectToIfc(p, { name: 'install' }));
  assert.deepEqual(JSON.parse(w.downloads[1].text), p);
  const o = await w.S.openModel({ file: { name: 'install.ifc', text: () => w.downloads[0].text }, fromIfc: (t) => projectFromIfc(t) });
  assert.equal(o.kind, 'ifc');
  assert.deepEqual(o.model, p);
});

// IfcOpenShell (LGPL, test-only, never vendored) when the environment has it
test('IfcOpenShell: 0 schema + EXPRESS statements, every APK_ set declared', { skip: !process.env.APK_IFC_PYTHON && 'set APK_IFC_PYTHON to a python with ifcopenshell + ifctester' }, () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gantt-ifc-'));
  const files = PROJECTS().map(([name, p]) => {
    const f = path.join(tmp, name);
    fs.writeFileSync(f, projectToIfc(p, { name: name.replace('.ifc', '') }));
    return f;
  });
  const script = new URL('../scripts/validate-ifc.py', import.meta.url).pathname;
  const run = spawnSync(process.env.APK_IFC_PYTHON, ['-I', script, ...files], { cwd: os.tmpdir(), encoding: 'utf8' });
  const rows = run.stdout.trim().split('\n').filter(Boolean).map((l) => JSON.parse(l));
  assert.equal(rows.length, files.length, run.stderr);
  for (const r of rows) {
    assert.equal(r.schema, 'IFC4X3_ADD2', r.file);
    assert.equal(r.statements, 0, `${r.file}: ${r.first.join(' | ')}`);
    assert.deepEqual(r.pset_problems, [], r.file);
    assert.deepEqual(r.structural, [], r.file);
  }
  assert.equal(rows[0].counts.IfcRelSequence, 3);
  assert.equal(rows[0].counts.IfcWorkSchedule, 1);
});
