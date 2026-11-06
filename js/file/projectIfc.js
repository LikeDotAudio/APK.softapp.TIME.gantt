// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
/* projectIfc.js — THE PROJECT'S .IFC TWIN (ROAD-3583). File › Save Model writes the native project .json
   AND this IFC4X3_ADD2 file through APKSoftapp.saveModel; File › Open Model reads either back to the same
   project. Built with the contracts STEP codec + GlobalId rule (vendor/apk-contracts/apk-ifc.js,
   scripts/vendor-ifc.mjs), no IfcOpenShell in the page. Byte-deterministic and clock-free: the same
   project writes the same file (dates are the project's own, written as wall-clock IfcDateTime).

     IfcProject ─ IfcSite ─ IfcBuilding ─ IfcBuildingStorey 'Schedule'          units: mm
     the plan       IfcWorkSchedule PLANNED, Name = the project title, Identification apk.gantt/1,
                    Description = the note, CreationDate = the base date, StartTime / FinishTime = the
                    plan's span; declared in the project (IfcRelDeclares). APK_GanttProject: the format
                    version, base date as written, narrative id, any top-level key it does not know (JSON)
     a task         IfcTask, Name, Identification = the WBS id the GANTT shows (1.2.3), IsMilestone (a
                    zero-length task or a milestone); a session is PredefinedType OPERATION. IfcTaskTime
                    ELAPSEDTIME: ScheduleStart / ScheduleFinish / ScheduleDuration as the GANTT's own
                    waterfall lays them (flattenTasks.js: an explicit start resets the cursor, a summary
                    spans its children), Completion = progress / 100. A session that repeats has an
                    IfcTaskTimeRecurring with its IfcRecurrencePattern (DAILY / WEEKLY / MONTHLY / YEARLY).
                    The roots, the sessions and the milestones are controlled by the schedule
                    (IfcRelAssignsToControl, in order); a task's children are nested in order (IfcRelNests)
     a dependency   IfcRelSequence FINISH_START, the task depended on → the task (task.dependency)
     products       a place is an IfcSpace (Name = its id, LongName = its name, ObjectType = its kind)
                    under the storey; a tool an IfcDistributionElement (Tag = its id, ObjectType = its
                    kind) contained in the storey; a crew member / role an IfcLaborResource
                    (Identification = its id, ObjectType = the role) declared in the project. What a task
                    uses is assigned to it: IfcRelAssignsToProcess Name 'place' | 'resources' | 'tools'
     native words   APK_GanttTask: which list, the local id and its key (RootID …), the child key, the
                    task's type word, colour, progress, start and duration as written, the dependency as
                    written, and any key it does not know (JSON) — so Open Model gives back the same file
   Everything is ISO 16739 or an APK_ set declared in DATABASE.server.BIM SRC/tools/ifc
   (apk_psets_editors.py APK_GanttProject, APK_GanttTask, APK_GanttItem). */

import { entitiesByType, enumv, getPsets, ifcGuid, inverseIndex, parseStep, real, ref, typed, unwrap, writeStep } from '../../vendor/apk-contracts/apk-ifc.js';

export const PROJECT_IFC_SCHEMA = 'IFC4X3_ADD2';
export const PROJECTION = 'apk.gantt/1';
const DAY = 86400000;
const CHILD_KEYS = ['roots', 'parents', 'children', 'siblings'];        // project-format.js childrenOf
const LEVEL_KEYS = ['parents', 'children', 'siblings', 'siblings'];     // what the GANTT writes per depth
const ID_KEYS = ['RootID', 'ParentID', 'CHILDID', 'siblingID', 'id'];   // js/Rows/getTaskId.js

const isStr = (v) => typeof v === 'string';
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const label = (s) => typed('IFCLABEL', String(s));
const ident = (s) => typed('IFCIDENTIFIER', String(s));
const text = (s) => typed('IFCTEXT', String(s));
const bool = (b) => enumv(b ? 'T' : 'F');

class Writer {
  constructor() { this.entities = []; }
  add(type, ...args) {
    const id = this.entities.length + 1;
    this.entities.push({ id, type, args });
    return ref(id);
  }
}

/* ───────────────────────── time, as the GANTT lays it ───────────────────────── */

const STAMP_RE = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?)?(Z|[+-]\d{2}:?\d{2})?$/;

/** A project date ('2026-05-01', '2026-09-01T19:29:58.000', an ISO string with a zone) → ms on one clock. */
export function stampMs(s) {
  const m = STAMP_RE.exec(String(s || '').trim());
  if (!m) return null;
  const ms = m[7] ? Math.round(Number(`0.${m[7]}`) * 1000) : 0;
  let t = Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0), ms);
  if (m[8] && m[8] !== 'Z') {
    const sign = m[8][0] === '-' ? -1 : 1;
    const hhmm = m[8].slice(1).replace(':', '');
    t -= sign * (Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(2))) * 60000;
  }
  return Number.isFinite(t) ? t : null;
}

/** ms → IfcDateTime 'YYYY-MM-DDThh:mm:ss[.sss]' (no zone: the project's wall clock). */
export function ifcDateTime(t) {
  const d = new Date(t);
  const p = (n, w = 2) => String(n).padStart(w, '0');
  const base = `${p(d.getUTCFullYear(), 4)}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}T${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())}`;
  return d.getUTCMilliseconds() ? `${base}.${p(d.getUTCMilliseconds(), 3)}` : base;
}

/** days → IfcDuration (ISO 8601: P3D, PT1H30M, PT0.4S). */
export function ifcDuration(days) {
  let ms = Math.max(0, Math.round(days * DAY));
  const D = Math.floor(ms / DAY); ms -= D * DAY;
  const H = Math.floor(ms / 3600000); ms -= H * 3600000;
  const M = Math.floor(ms / 60000); ms -= M * 60000;
  const S = ms / 1000;
  const time = `${H ? `${H}H` : ''}${M ? `${M}M` : ''}${S ? `${S}S` : ''}`;
  if (!D && !time) return 'PT0S';
  return `P${D ? `${D}D` : ''}${time ? `T${time}` : ''}`;
}

/** IfcDuration → days (the reader's side; Y and M as 365 / 30 days). */
export function durationDays(s) {
  const m = /^P(?:(\d+(?:\.\d+)?)Y)?(?:(\d+(?:\.\d+)?)M)?(?:(\d+(?:\.\d+)?)W)?(?:(\d+(?:\.\d+)?)D)?(?:T(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?(?:(\d+(?:\.\d+)?)S)?)?$/.exec(String(s || ''));
  if (!m) return null;
  const n = (i) => Number(m[i] || 0);
  return n(1) * 365 + n(2) * 30 + n(3) * 7 + n(4) + (n(5) * 3600 + n(6) * 60 + n(7)) / 86400;
}

const childKeyOf = (task) => CHILD_KEYS.find((k) => task[k]) || null;
const childrenOf = (task) => { const k = childKeyOf(task); return k && Array.isArray(task[k]) ? task[k] : null; };
const idKeyOf = (task) => ID_KEYS.find((k) => task[k]) || null;
/** js/Rows/getTaskId.js: the local id, the leaf of a dotted one, '0' when none. */
function localId(task) {
  const k = idKeyOf(task);
  const raw = String(k ? task[k] : '0');
  return raw.includes('.') ? raw.split('.').pop() : raw;
}

/**
 * The GANTT's waterfall (js/Rows/flattenTasks.js) on one clock: each task's { task, depth, fullId, path,
 * start, end } in file order. An explicit start resets the cursor; a leaf runs its duration (1 day when
 * none); a summary spans its children; the next sibling starts at this one's start + its own duration.
 */
export function layTasks(tasks, baseMs) {
  const out = [];
  (function lay(list, cursor, depth, parentId, path) {
    (list || []).forEach((task, i) => {
      if (!task || typeof task !== 'object' || Array.isArray(task)) return;
      const lid = localId(task);
      const fullId = (parentId ? `${parentId}.${lid}` : lid) || '0';
      const explicit = isStr(task.start) ? stampMs(task.start) : null;
      if (explicit != null) cursor = explicit;
      const row = { task, depth, fullId, path: [...path, i], start: cursor, end: cursor };
      out.push(row);
      const kids = childrenOf(task);
      const own = isNum(task.duration) ? task.duration : 1;
      if (kids && kids.length) {
        const from = out.length;
        lay(kids, cursor, depth + 1, fullId, row.path);
        let lo = Infinity, hi = -Infinity;
        for (let c = from; c < out.length; c++) {
          lo = Math.min(lo, out[c].start, out[c].end);
          hi = Math.max(hi, out[c].start, out[c].end);
        }
        if (lo !== Infinity) { row.start = lo; row.end = hi; }
        else row.end = cursor + own * DAY;
      } else {
        row.end = cursor + own * DAY;
      }
      cursor = row.start + own * DAY;
    });
  })(tasks, baseMs, 0, '', []);
  return out;
}

/* ───────────────────────── writing ───────────────────────── */

const TOP_KEYS = ['formatVersion', 'project', 'baseDate', 'narrative', 'note', 'roots', 'milestones', 'places', 'resources', 'tools', 'sessions'];
const LISTS = ['places', 'resources', 'tools', 'sessions', 'milestones'];
const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];   // IfcDayInWeekNumber 1..7

/** The JSON of `obj` without `mapped` keys, or null when nothing is left. */
function extraJson(obj, mapped) {
  const keys = Object.keys(obj).filter((k) => !mapped.has(k) && obj[k] !== undefined).sort();
  return keys.length ? JSON.stringify(Object.fromEntries(keys.map((k) => [k, obj[k]]))) : null;
}

/** The project (a project-format v1 object) as IFC4X3_ADD2 STEP text. `name` is the file stem. */
export function projectToIfc(project, { name } = {}) {
  const proj = project && typeof project === 'object' ? project : {};
  const stem = String(name || proj.project || 'project').replace(/\.(ifc|json)$/i, '');
  const W = new Writer();
  const P = ifcGuid('gantt', stem);
  const rel = (...roles) => ifcGuid('rel', ...roles);
  const list = (k) => (Array.isArray(proj[k]) ? proj[k] : []);
  const roots = list('roots');

  // ---- the spine
  const mm = W.add('IFCSIUNIT', { kind: 'derived' }, enumv('LENGTHUNIT'), enumv('MILLI'), enumv('METRE'));
  const units = W.add('IFCUNITASSIGNMENT', [mm]);
  const origin = W.add('IFCAXIS2PLACEMENT3D', W.add('IFCCARTESIANPOINT', [real(0), real(0), real(0)]), null, null);
  const ctx = W.add('IFCGEOMETRICREPRESENTATIONCONTEXT', null, 'Model', 3, real(1e-5), origin, null);
  const title = isStr(proj.project) ? proj.project : stem;
  const project_ = W.add('IFCPROJECT', P, null, title, 'GANTT installation plan', null, null, null, [ctx], units);
  const sitePl = W.add('IFCLOCALPLACEMENT', null, origin);
  const buildingPl = W.add('IFCLOCALPLACEMENT', sitePl, origin);
  const storeyPl = W.add('IFCLOCALPLACEMENT', buildingPl, origin);
  const siteGid = ifcGuid('site', P, 'site');
  const buildingGid = ifcGuid('site', P, 'building');
  const storeyGid = ifcGuid('site', P, 'storey');
  const site = W.add('IFCSITE', siteGid, null, 'Site', null, null, sitePl, null, null, enumv('ELEMENT'), null, null, null, null, null);
  const building = W.add('IFCBUILDING', buildingGid, null, 'Building', null, null, buildingPl, null, null, enumv('ELEMENT'), null, null, null);
  const storey = W.add('IFCBUILDINGSTOREY', storeyGid, null, 'Schedule', null, null, storeyPl, null, null, enumv('ELEMENT'), real(0));
  W.add('IFCRELAGGREGATES', rel('aggregates', P), null, null, null, project_, [site]);
  W.add('IFCRELAGGREGATES', rel('aggregates', siteGid), null, null, null, site, [building]);
  W.add('IFCRELAGGREGATES', rel('aggregates', buildingGid), null, null, null, building, [storey]);

  const pset = (owner, ownerGid, setName, props) => {
    const items = props.filter(([, v]) => v != null).map(([n, v]) => W.add('IFCPROPERTYSINGLEVALUE', n, null, v, null));
    if (!items.length) return;
    const ps = W.add('IFCPROPERTYSET', ifcGuid('rel', 'pset', ownerGid, setName), null, setName, null, items);
    W.add('IFCRELDEFINESBYPROPERTIES', ifcGuid('rel', 'props', ownerGid, setName), null, null, null, [owner], ps);
  };

  // ---- the products and resources a task can use, each once (by id)
  const catalog = (key, keys, make) => {
    const byId = new Map();
    list(key).forEach((item, i) => {
      if (!item || typeof item !== 'object' || !isStr(item.id) || !item.id || byId.has(item.id)) return;
      const mapped = new Set(keys.filter((k) => isStr(item[k]) || (k === 'qty' && Number.isInteger(item[k]))));
      byId.set(item.id, { ...make(item, i, mapped), item, mapped });
    });
    return byId;
  };
  const places = catalog('places', ['id', 'name', 'kind', 'address'], (it) => {
    const gid = ifcGuid('decl', P, 'place', it.id);
    const pl = W.add('IFCLOCALPLACEMENT', storeyPl, origin);
    const r = W.add('IFCSPACE', gid, null, it.id, isStr(it.address) ? it.address : null, isStr(it.kind) ? it.kind : null, pl, null,
      isStr(it.name) ? it.name : null, enumv('ELEMENT'), enumv(isStr(it.kind) ? 'USERDEFINED' : 'NOTDEFINED'), null);
    return { ref: r, gid };
  });
  const tools = catalog('tools', ['id', 'name', 'kind', 'qty'], (it) => {
    const gid = ifcGuid('decl', P, 'tool', it.id);
    const r = W.add('IFCDISTRIBUTIONELEMENT', gid, null, isStr(it.name) ? it.name : null, null, isStr(it.kind) ? it.kind : null, null, null, it.id);
    return { ref: r, gid };
  });
  const crew = catalog('resources', ['id', 'name', 'role', 'color'], (it) => {
    const gid = ifcGuid('decl', P, 'resource', it.id);
    const r = W.add('IFCLABORRESOURCE', gid, null, isStr(it.name) ? it.name : null, null, isStr(it.role) ? it.role : null, it.id, null, null, null, null,
      enumv(isStr(it.role) ? 'USERDEFINED' : 'NOTDEFINED'));
    return { ref: r, gid };
  });
  for (const [, x] of places) pset(x.ref, x.gid, 'APK_GanttItem', [['Extra', (() => { const e = extraJson(x.item, x.mapped); return e ? text(e) : null; })()]]);
  for (const [, x] of tools) pset(x.ref, x.gid, 'APK_GanttItem', [
    ['Quantity', x.mapped.has('qty') ? typed('IFCCOUNTMEASURE', x.item.qty) : null],
    ['Extra', (() => { const e = extraJson(x.item, x.mapped); return e ? text(e) : null; })()],
  ]);
  for (const [, x] of crew) pset(x.ref, x.gid, 'APK_GanttItem', [
    ['Colour', x.mapped.has('color') ? label(x.item.color) : null],
    ['Extra', (() => { const e = extraJson(x.item, x.mapped); return e ? text(e) : null; })()],
  ]);
  const extraItems = (key, byId) => list(key).filter((it) => !(it && isStr(it.id) && byId.get(it.id)?.item === it));

  // ---- the schedule: roots, sessions, milestones
  const base = stampMs(proj.baseDate) ?? 0;
  const laidRoots = layTasks(roots, base);
  const laidSessions = list('sessions').map((s) => (s && typeof s === 'object' ? layTasks([s], stampMs(s.start) ?? base) : []));
  const all = [...laidRoots, ...laidSessions.flat()];
  const ms = list('milestones').map((m) => (m && isStr(m.date) ? stampMs(m.date) : null)).filter((t) => t != null);
  const span = [...all.flatMap((r) => [r.start, r.end]), ...ms];
  const first = span.length ? Math.min(...span) : base;
  const last = span.length ? Math.max(...span) : base;
  const scheduleGid = ifcGuid('decl', P, 'schedule');
  const schedule = W.add('IFCWORKSCHEDULE', scheduleGid, null, isStr(proj.project) ? proj.project : null, isStr(proj.note) ? proj.note : null, null, PROJECTION,
    ifcDateTime(base), null, null, null, null, ifcDateTime(first), ifcDateTime(last), enumv('PLANNED'));
  const topMapped = new Set(TOP_KEYS.filter((k) => {
    if (k === 'roots') return Array.isArray(proj.roots);
    if (LISTS.includes(k)) return Array.isArray(proj[k]) && proj[k].length > 0;
    if (k === 'formatVersion') return Number.isInteger(proj.formatVersion);
    return isStr(proj[k]);
  }));
  const topExtra = { ...proj };
  for (const [key, byId] of [['places', places], ['tools', tools], ['resources', crew]]) {
    const rest = extraItems(key, byId);
    if (rest.length && topMapped.has(key)) topExtra[`${key}#unkeyed`] = rest;
  }
  list('sessions').forEach((s, i) => {   // a session that is not an object still rides along
    if (!s || typeof s !== 'object') topExtra[`sessions#${i}`] = s;
  });
  const e = extraJson(topExtra, topMapped);
  pset(schedule, scheduleGid, 'APK_GanttProject', [
    ['FormatVersion', topMapped.has('formatVersion') ? typed('IFCINTEGER', proj.formatVersion) : null],
    ['BaseDate', topMapped.has('baseDate') ? label(proj.baseDate) : null],
    ['Narrative', topMapped.has('narrative') ? ident(proj.narrative) : null],
    ['Extra', e ? text(e) : null],
  ]);

  const controlled = [];
  const nests = [];
  const assigns = [];
  const fullIdTask = new Map();   // roots' WBS id -> task ref (last wins, as the GANTT's Map does)
  const deps = [];

  const writeTasks = (rows, listName, scope) => {
    const counts = new Map();
    for (const r of rows) counts.set(r.fullId, (counts.get(r.fullId) || 0) + 1);
    const refs = new Map();   // row.path key -> ref
    for (const r of rows) {
      const t = r.task;
      const key = counts.get(r.fullId) === 1 ? r.fullId : `at:${r.path.join('.')}`;
      const gid = ifcGuid('decl', P, 'task', scope, key);
      const kidsKey = childKeyOf(t);
      const kids = childrenOf(t);
      const isSession = listName === 'sessions' || t.type === 'session';
      const milestone = t.type === 'milestone' || (t.duration === 0 && !(kids && kids.length));
      const time = taskTime(W, r, t, isSession);
      const task = W.add('IFCTASK', gid, null, isStr(t.name) ? t.name : null, null, null, r.fullId, null, null, null, bool(milestone), null, time,
        enumv(isSession ? 'OPERATION' : 'NOTDEFINED'));
      refs.set(`${scope}:${r.path.join('.')}`, task);
      if (listName === 'roots') fullIdTask.set(r.fullId, task);
      if (r.depth === 0) controlled.push(task);
      else nests.push([refs.get(`${scope}:${r.path.slice(0, -1).join('.')}`), `${scope}:${r.path.slice(0, -1).join('.')}`, task]);

      // what it uses
      const mapped = new Set(['name', 'duration', 'start', 'type']);
      if (!isStr(t.name)) mapped.delete('name');
      if (!isNum(t.duration)) mapped.delete('duration');
      if (!isStr(t.start)) mapped.delete('start');
      if (!isStr(t.type)) mapped.delete('type');
      const idKey = idKeyOf(t);
      if (idKey && isStr(t[idKey])) mapped.add(idKey);
      if (kidsKey && Array.isArray(t[kidsKey])) mapped.add(kidsKey);
      if (isNum(t.progress)) mapped.add('progress');
      if (isStr(t.color)) mapped.add('color');
      if (isStr(t.dependency)) mapped.add('dependency');
      const use = (k, byId, ids) => {
        const objs = ids.map((id) => byId.get(id)?.ref);
        if (!objs.length || objs.some((o) => !o) || new Set(ids).size !== ids.length) return;
        mapped.add(k);
        assigns.push([task, gid, k, objs]);
      };
      if (isStr(t.place)) use('place', places, [t.place]);
      if (Array.isArray(t.resources) && t.resources.every(isStr)) use('resources', crew, t.resources);
      if (Array.isArray(t.tools) && t.tools.every(isStr)) use('tools', tools, t.tools);
      if (isStr(t.dependency) && listName === 'roots') deps.push([t.dependency, task, gid]);
      const extra = extraJson(t, mapped);
      pset(task, gid, 'APK_GanttTask', [
        ['List', listName !== 'roots' ? label(listName) : null],
        ['LocalId', mapped.has(idKey) ? ident(t[idKey]) : null],
        ['IdKey', mapped.has(idKey) ? label(idKey) : null],
        ['ChildKey', mapped.has(kidsKey) ? label(kidsKey) : null],
        ['Kind', mapped.has('type') ? label(t.type) : null],
        ['Colour', mapped.has('color') ? label(t.color) : null],
        ['Progress', mapped.has('progress') ? typed('IFCREAL', real(t.progress)) : null],
        ['Start', mapped.has('start') ? label(t.start) : null],
        ['Duration', mapped.has('duration') ? typed('IFCREAL', real(t.duration)) : null],
        ['DependsOn', mapped.has('dependency') ? ident(t.dependency) : null],
        ['Extra', extra ? text(extra) : null],
      ]);
    }
  };
  writeTasks(laidRoots, 'roots', 'roots');
  laidSessions.forEach((rows, i) => writeTasks(rows, 'sessions', `sessions/${i}`));

  list('milestones').forEach((m, i) => {
    const ok = m && typeof m === 'object';
    const at = ok && isStr(m.date) ? stampMs(m.date) : null;
    const gid = ifcGuid('decl', P, 'milestone', String(i));
    const time = at == null ? null : W.add('IFCTASKTIME', null, null, null, enumv('ELAPSEDTIME'), 'PT0S', ifcDateTime(at), ifcDateTime(at),
      null, null, null, null, null, null, null, null, null, null, null, null, null);
    const task = W.add('IFCTASK', gid, null, ok && isStr(m.name) ? m.name : null, ok && isStr(m.note) ? m.note : null, null, null, null, null, null,
      bool(true), null, time, enumv('NOTDEFINED'));
    controlled.push(task);
    const mapped = new Set(ok ? ['name', 'note', 'date'].filter((k) => isStr(m[k])) : []);
    const extra = ok ? extraJson(m, mapped) : JSON.stringify({ '#value': m });
    pset(task, gid, 'APK_GanttTask', [
      ['List', label('milestones')],
      ['Start', mapped.has('date') ? label(m.date) : null],
      ['Extra', extra ? text(extra) : null],
    ]);
  });

  // ---- relationships, in a fixed order
  W.add('IFCRELDECLARES', rel('declares', P), null, null, null, project_, [schedule, ...[...crew.values()].map((x) => x.ref)]);
  if (controlled.length) W.add('IFCRELASSIGNSTOCONTROL', rel('controls', scheduleGid), null, null, null, controlled, null, schedule);
  const byParent = new Map();
  for (const [parent, key, child] of nests) {
    if (!byParent.has(key)) byParent.set(key, { parent, kids: [] });
    byParent.get(key).kids.push(child);
  }
  let n = 0;
  for (const [key, { parent, kids }] of byParent) W.add('IFCRELNESTS', rel('nests', P, String(n++), key), null, null, null, parent, kids);
  for (const [task, gid, k, objs] of assigns) W.add('IFCRELASSIGNSTOPROCESS', rel('process', gid, k), null, k, null, objs, null, task, null);
  for (const [dep, task, gid] of deps) {
    const from = fullIdTask.get(dep);
    if (from && from !== task) W.add('IFCRELSEQUENCE', rel('sequence', gid, dep), null, null, null, from, task, null, enumv('FINISH_START'), null);
  }
  const spaces = [...places.values()].map((x) => x.ref);
  if (spaces.length) W.add('IFCRELAGGREGATES', rel('aggregates', storeyGid), null, null, null, storey, spaces);
  const elements = [...tools.values()].map((x) => x.ref);
  if (elements.length) W.add('IFCRELCONTAINEDINSPATIALSTRUCTURE', rel('contains', storeyGid), null, null, null, elements, storey);

  return writeStep({
    header: [
      { type: 'FILE_DESCRIPTION', args: [['ViewDefinition [ReferenceView]'], '2;1'] },
      { type: 'FILE_NAME', args: [`${stem}.ifc`, '1970-01-01T00:00:00', ['APK.audio'], ['APK.audio'], 'GANTT', 'TIME.gantt', ''] },
      { type: 'FILE_SCHEMA', args: [[PROJECT_IFC_SCHEMA]] },
    ],
    entities: W.entities,
  });
}

/** The task's IfcTaskTime (IfcTaskTimeRecurring for a session that repeats in a way IFC can say). */
function taskTime(W, row, t, isSession) {
  const args = [null, null, null, enumv('ELAPSEDTIME'), ifcDuration((row.end - row.start) / DAY), ifcDateTime(row.start), ifcDateTime(row.end),
    null, null, null, null, null, null, null, null, null, null, null, null,
    isNum(t.progress) && t.progress > 0 ? real(t.progress / 100) : null];   // IfcPositiveRatioMeasure, not a select: bare
  const rep = isSession && t.repeat && typeof t.repeat === 'object' ? t.repeat : null;
  const pattern = rep ? recurrence(W, rep, row.start) : null;
  return pattern ? W.add('IFCTASKTIMERECURRING', ...args, pattern) : W.add('IFCTASKTIME', ...args);
}

/** repeat { every: day | week | month | year, interval, count, days } → IfcRecurrencePattern, or null. */
function recurrence(W, rep, startMs) {
  const d = new Date(startMs);
  const interval = Number.isInteger(rep.interval) && rep.interval > 0 ? rep.interval : null;
  const count = Number.isInteger(rep.count) && rep.count > 0 ? rep.count : null;
  const tail = [interval, count, null];
  if (rep.every === 'day') return W.add('IFCRECURRENCEPATTERN', enumv('DAILY'), null, null, null, null, ...tail);
  if (rep.every === 'week') {
    const days = Array.isArray(rep.days) && rep.days.length ? rep.days.map((x) => WEEKDAYS.indexOf(String(x).toLowerCase().slice(0, 3)) + 1) : [((d.getUTCDay() + 6) % 7) + 1];
    if (days.some((x) => x < 1)) return null;
    return W.add('IFCRECURRENCEPATTERN', enumv('WEEKLY'), null, [...new Set(days)].sort(), null, null, ...tail);
  }
  if (rep.every === 'month') return W.add('IFCRECURRENCEPATTERN', enumv('MONTHLY_BY_DAY_OF_MONTH'), [d.getUTCDate()], null, null, null, ...tail);
  if (rep.every === 'year') return W.add('IFCRECURRENCEPATTERN', enumv('YEARLY_BY_DAY_OF_MONTH'), [d.getUTCDate()], null, [d.getUTCMonth() + 1], null, ...tail);
  return null;
}

/* ───────────────────────── reading it back ───────────────────────── */

const val = (v) => { const u = unwrap(v); return u && typeof u === 'object' && !Array.isArray(u) && 'ref' in u ? null : u; };
const parse = (s) => { try { return JSON.parse(s); } catch { return null; } };

/**
 * An IFC model → a project-format v1 project. Its apk.gantt/1 work schedule reads back to the file it was
 * written from; any other IfcWorkSchedule reads as a plan (names, starts, durations, progress, nesting,
 * IfcRelSequence dependencies). Throws a sentence when the file has no work schedule.
 */
export function projectFromIfc(stepText) {
  const file = parseStep(String(stepText));
  const schedules = entitiesByType(file, 'IFCWORKSCHEDULE');
  const schedule = schedules.find((s) => s.args[5] === PROJECTION) || schedules[0];
  if (!schedule) throw new TypeError('no plan in this IFC: it has no IfcWorkSchedule');
  const inv = inverseIndex(file);
  const get = (v) => (v && typeof v === 'object' && v.kind === 'ref' ? file.byId.get(v.id) : undefined);
  const refIds = (v) => (Array.isArray(v) ? v : []).filter((x) => x && x.kind === 'ref').map((x) => x.id);
  const referrers = (e, type, at) => (inv.get(e.id) || []).filter((r) => r.type === type && (Array.isArray(r.args[at]) ? refIds(r.args[at]).includes(e.id) : r.args[at]?.id === e.id));

  const own = getPsets(file, schedule).APK_GanttProject || {};
  const project = {};
  if (own.FormatVersion != null) project.formatVersion = own.FormatVersion;
  if (isStr(schedule.args[2])) project.project = schedule.args[2];
  if (isStr(own.BaseDate)) project.baseDate = own.BaseDate;
  else if (isStr(schedule.args[6]) && !isStr(own.Extra) && !Object.keys(own).length) project.baseDate = schedule.args[6].slice(0, 10);
  if (isStr(own.Narrative)) project.narrative = own.Narrative;
  if (isStr(schedule.args[3])) project.note = schedule.args[3];

  // the catalogs
  const items = (type, read) => entitiesByType(file, type).map((e) => {
    const ps = getPsets(file, e).APK_GanttItem || {};
    const it = read(e, ps);
    if (isStr(ps.Extra)) Object.assign(it, parse(ps.Extra));
    return [e.id, it];
  });
  const put = (o, k, v) => { if (v != null) o[k] = v; };
  const placeList = items('IFCSPACE', (e) => { const o = { id: String(e.args[2] ?? '') }; put(o, 'name', e.args[7]); put(o, 'kind', e.args[4]); put(o, 'address', e.args[3]); return o; });
  const toolList = items('IFCDISTRIBUTIONELEMENT', (e, ps) => { const o = { id: String(e.args[7] ?? e.args[2] ?? '') }; put(o, 'name', e.args[2]); put(o, 'qty', ps.Quantity); put(o, 'kind', e.args[4]); return o; });
  const crewList = items('IFCLABORRESOURCE', (e, ps) => { const o = { id: String(e.args[5] ?? e.args[2] ?? '') }; put(o, 'name', e.args[2]); put(o, 'role', e.args[4]); put(o, 'color', ps.Colour); return o; });
  const idOf = new Map([...placeList, ...toolList, ...crewList].map(([eid, it]) => [eid, it.id]));

  const sequences = entitiesByType(file, 'IFCRELSEQUENCE');
  const readTask = (e, depth) => {
    const ps = getPsets(file, e).APK_GanttTask;
    const t = {};
    const time = get(e.args[11]);
    if (ps) {
      if (isStr(ps.IdKey) && ps.LocalId != null) t[ps.IdKey] = String(ps.LocalId);
      if (isStr(e.args[2])) t.name = e.args[2];
      put(t, 'type', ps.Kind);
      put(t, 'color', ps.Colour);
      put(t, 'progress', ps.Progress);
      put(t, 'start', ps.Start);
      put(t, 'duration', ps.Duration);
      put(t, 'dependency', ps.DependsOn);
    } else {   // a plan another tool wrote: what IFC itself says
      if (isStr(e.args[2])) t.name = e.args[2];
      if (time && isStr(time.args[5])) t.start = time.args[5];
      const days = time ? durationDays(time.args[4]) : null;
      if (days != null) t.duration = Math.round(days * 1e6) / 1e6;
      const c = time ? val(time.args[19]) : null;
      if (isNum(c)) t.progress = Math.round(c * 1000) / 10;
      const pre = sequences.find((s) => s.args[5]?.id === e.id);
      const from = pre && get(pre.args[4]);
      if (from && isStr(from.args[5])) t.dependency = from.args[5];
    }
    for (const r of referrers(e, 'IFCRELASSIGNSTOPROCESS', 6)) {
      const ids = refIds(r.args[4]).map((id) => idOf.get(id)).filter((x) => x != null);
      if (r.args[2] === 'place' && ids.length) t.place = ids[0];
      else if (r.args[2] === 'resources' || r.args[2] === 'tools') t[r.args[2]] = ids;
    }
    const nest = referrers(e, 'IFCRELNESTS', 4)[0];
    const kids = nest ? refIds(nest.args[5]).map((id) => file.byId.get(id)).filter((k) => k && k.type === 'IFCTASK') : [];
    const childKey = ps ? ps.ChildKey : kids.length ? LEVEL_KEYS[depth] : null;
    if (isStr(childKey)) t[childKey] = kids.map((k) => readTask(k, depth + 1));
    if (ps && isStr(ps.Extra)) Object.assign(t, parse(ps.Extra));
    if (!ps && !t.name && depth === 0 && !kids.length && !time) return null;
    return t;
  };

  const control = (inv.get(schedule.id) || []).find((r) => r.type === 'IFCRELASSIGNSTOCONTROL' && r.args[6]?.id === schedule.id);
  const top = control ? refIds(control.args[4]).map((id) => file.byId.get(id)).filter((e) => e && e.type === 'IFCTASK') : [];
  const roots = [];
  const sessions = [];
  const milestones = [];
  for (const e of top) {
    const ps = getPsets(file, e).APK_GanttTask || {};
    if (ps.List === 'milestones') {
      const m = {};
      put(m, 'name', isStr(e.args[2]) ? e.args[2] : null);
      put(m, 'date', ps.Start);
      put(m, 'note', isStr(e.args[3]) ? e.args[3] : null);
      if (isStr(ps.Extra)) {
        const x = parse(ps.Extra);
        if (x && '#value' in x && Object.keys(x).length === 1) { milestones.push(x['#value']); continue; }
        Object.assign(m, x);
      }
      milestones.push(m);
    } else if (ps.List === 'sessions') sessions.push(readTask(e, 0));
    else {
      const t = readTask(e, 0);
      if (t) roots.push(t);
    }
  }
  project.roots = roots;
  if (milestones.length) project.milestones = milestones;
  const placesOut = placeList.map(([, it]) => it);
  const toolsOut = toolList.map(([, it]) => it);
  const crewOut = crewList.map(([, it]) => it);
  if (placesOut.length) project.places = placesOut;
  if (crewOut.length) project.resources = crewOut;
  if (toolsOut.length) project.tools = toolsOut;
  if (sessions.length) project.sessions = sessions;
  if (isStr(own.Extra)) {
    const x = parse(own.Extra) || {};
    for (const k of Object.keys(x)) {
      const m = /^(places|tools|resources)#unkeyed$/.exec(k);
      const s = /^sessions#(\d+)$/.exec(k);
      if (m) project[m[1]] = [...(project[m[1]] || []), ...x[k]];
      else if (s) (project.sessions ||= []).splice(Number(s[1]), 0, x[k]);
      else project[k] = x[k];
    }
  }
  return project;
}
