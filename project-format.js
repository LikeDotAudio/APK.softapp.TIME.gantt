// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
/* project-format.js — the GANTT's published contract, owned here.

   WHAT THIS IS. Everything another surface needs to READ a GANTT project, or to
   agree with the GANTT on which project is open, in one dependency-free file.
   Before it existed the tree walk (`roots || parents || children || siblings`),
   the task count, the selection key `gantt_project_path`, the autosave key
   `gantt_autosave_<name>` and the "a name, never a path" rule were spelled in
   four repos and agreed by comment. Now they are spelled once:

     · TIME.gantt itself         import './project-format.js' (ES module)
     · MANAGEMENT.Projects       <script src="../../TIME/TIME.gantt/project-format.js">
     · APK:OS TimeLine strip     a classic <script> of the same URL

   All three read `globalThis.APKGanttProject`. It is a plain script that
   assigns one global, rather than an ES module, because the OS shell is plain
   scripts on a global and must be able to load it without a module loader;
   the GANTT's modules import it for its side effect. Node tests read the same
   global.

   THE FORMAT. `project.schema.json` beside this file is the versioned shape
   (`formatVersion`, currently 1). A file with no `formatVersion` is a v1 file
   written before the field existed. The tree's child key changes per depth —
   that is the v1 format, kept so every existing plan still opens — and the
   mapping is the table `LEVELS` below, not something a reader has to guess.
   A reader meeting a `formatVersion` newer than it knows refuses with a named
   reason (`readProject`) rather than half-reading it.

   THE SELECTION. Which project is open stays a same-origin localStorage entry,
   because the published site has no server and no bus to hold it, and every
   reader is an iframe or window on that one origin. What changed is who knows
   the key: only this file. Consumers call `readSelection()` / `writeSelection()`
   / `hasAutosave()`; nothing outside TIME.gantt spells the key. Discarding the
   GANTT's unsaved work is not offered to other apps at all — they link to the
   GANTT with `discardUrl()` and the GANTT, which can show what would be lost,
   asks and discards it itself. */
(function (root) {
    'use strict';

    var FORMAT_VERSION = 1;

    /* Depth → the key holding that depth's tasks, the key the next depth lives
       under, and the key the task's local id is stored in. Depth 0 tasks sit in
       `project.roots`. */
    var LEVELS = [
        { depth: 0, name: 'root',    idKey: 'RootID',    childKey: 'parents'  },
        { depth: 1, name: 'parent',  idKey: 'ParentID',  childKey: 'children' },
        { depth: 2, name: 'child',   idKey: 'CHILDID',   childKey: 'siblings' },
        { depth: 3, name: 'sibling', idKey: 'siblingID', childKey: null       }
    ];
    var CHILD_KEYS = ['roots', 'parents', 'children', 'siblings'];

    var DEFAULT_PROJECT = 'APK.audio.json';
    var FALLBACK_PROJECT = 'sample.json';
    var SANDBOX_PROJECT = 'sandbox.json';
    var INDEX_FILE = 'projects.json';

    var SELECTION_KEY = 'gantt_project_path';
    var AUTOSAVE_PREFIX = 'gantt_autosave_';
    var DISCARD_PARAM = 'discard';
    var DISCARD_VALUE = 'autosave';

    /* Where narratives are, relative to the GANTT's folder. One tunable, read
       once: a page can override it with
       <meta name="apk-narratives-dir" content="…/"> without editing code. */
    var NARRATIVES_DIR = '../TIME.Narratives/';

    /* A project is a file name in the GANTT folder, never a path. */
    var PROJECT_NAME = /^[^/\\%.][^/\\%]*\.json$/i;
    var NARRATIVE_ID = /^[^/\\]+$/;

    function isProjectName(name) {
        return typeof name === 'string' && PROJECT_NAME.test(name.trim());
    }

    /* ----------------------------------------------------------- the tree */

    function childrenOf(task) {
        if (!task) return null;
        for (var i = 0; i < CHILD_KEYS.length; i++) {
            if (task[CHILD_KEYS[i]]) return task[CHILD_KEYS[i]];
        }
        return null;
    }

    /* visit(task, depth, parent) for every task, depth first, in file order. */
    function walk(tasks, visit, depth, parent) {
        depth = depth || 0;
        (tasks || []).forEach(function (task) {
            if (!task || typeof task !== 'object') return;
            visit(task, depth, parent || null);
            var kids = childrenOf(task);
            if (kids && kids.length) walk(kids, visit, depth + 1, task);
        });
    }

    function countTasks(tasks) {
        var total = 0;
        walk(tasks, function () { total += 1; });
        return total;
    }

    function hasRoots(project) {
        return !!(project && Array.isArray(project.roots) && project.roots.length);
    }

    function formatVersionOf(project) {
        if (!project || project.formatVersion === undefined) return 1;
        return project.formatVersion;
    }

    function titleOf(project, file) {
        var fallback = String(file || '').replace(/\.json$/i, '');
        if (!project) return fallback;
        return project.name || project.title || project.project || fallback;
    }

    /* Shape check, the same rules as project.schema.json, returned as a list of
       sentences so a caller can show them. Empty list = a readable v1 project. */
    function validate(project) {
        var errors = [];
        if (!project || typeof project !== 'object' || Array.isArray(project)) {
            return ['not a JSON object'];
        }
        var version = formatVersionOf(project);
        if (typeof version !== 'number' || version % 1 !== 0 || version < 1) {
            errors.push('formatVersion must be a positive integer');
        } else if (version > FORMAT_VERSION) {
            errors.push('formatVersion ' + version + ' is newer than this reader (' +
                FORMAT_VERSION + ')');
        }
        if (!Array.isArray(project.roots)) errors.push('roots must be an array');
        if (project.baseDate !== undefined &&
                !/^\d{4}-\d{2}-\d{2}/.test(String(project.baseDate))) {
            errors.push('baseDate must start YYYY-MM-DD');
        }
        if (project.narrative !== undefined &&
                !(typeof project.narrative === 'string' && NARRATIVE_ID.test(project.narrative))) {
            errors.push('narrative must be an id (no separators)');
        }
        if (project.milestones !== undefined && !Array.isArray(project.milestones)) {
            errors.push('milestones must be an array');
        }
        (Array.isArray(project.roots) ? [project.roots] : []).forEach(function (roots) {
            (function check(tasks, depth, where) {
                tasks.forEach(function (task, i) {
                    var at = where + '[' + i + ']';
                    if (!task || typeof task !== 'object' || Array.isArray(task)) {
                        errors.push(at + ' is not an object');
                        return;
                    }
                    if (task.name !== undefined && typeof task.name !== 'string') {
                        errors.push(at + '.name must be a string');
                    }
                    if (task.duration !== undefined && typeof task.duration !== 'number') {
                        errors.push(at + '.duration must be a number');
                    }
                    var kids = childrenOf(task);
                    if (kids && !Array.isArray(kids)) {
                        errors.push(at + ' children must be an array');
                    } else if (kids) {
                        check(kids, depth + 1, at + '.' + (LEVELS[depth] && LEVELS[depth].childKey || 'children'));
                    }
                });
            })(roots, 0, 'roots');
        });
        return errors;
    }

    /* Parse-and-check for readers: { project } or { error }. */
    function readProject(data) {
        var errors = validate(data);
        if (errors.length) return { error: errors[0], errors: errors };
        return { project: data };
    }

    /* Stamp the version a writer produces. Mutates and returns the project. */
    function stamp(project) {
        if (project && typeof project === 'object') project.formatVersion = FORMAT_VERSION;
        return project;
    }

    /* ------------------------------------------------------ the selection */

    function storageOf(storage) {
        if (storage) return storage;
        try { return root.localStorage || null; } catch (err) { return null; }
    }

    function autosaveKey(name) { return AUTOSAVE_PREFIX + name; }

    /* The open project's file name, or `fallback` (DEFAULT_PROJECT). Storage
       walled off (private window) reads as "nothing chosen". */
    function readSelection(storage, fallback) {
        var dflt = fallback === undefined ? DEFAULT_PROJECT : fallback;
        try {
            var store = storageOf(storage);
            var named = store ? String(store.getItem(SELECTION_KEY) || '').trim() : '';
            return isProjectName(named) ? named : dflt;
        } catch (err) {
            return dflt;
        }
    }

    /* Make `name` the open project for the whole shell. The sandbox never
       names itself: a rehearsal must not make the shell start quoting it. */
    function writeSelection(name, storage) {
        if (!isProjectName(name) || name === SANDBOX_PROJECT) return false;
        try {
            var store = storageOf(storage);
            if (!store) return false;
            store.setItem(SELECTION_KEY, name);
            return true;
        } catch (err) {
            return false;
        }
    }

    function hasAutosave(name, storage) {
        try {
            var store = storageOf(storage);
            return !!store && store.getItem(autosaveKey(name)) !== null;
        } catch (err) {
            return false;
        }
    }

    /* The open project's unsaved state, if it holds a plan: { project, source }. */
    function readAutosave(storage) {
        try {
            var store = storageOf(storage);
            if (!store) return null;
            var name = String(store.getItem(SELECTION_KEY) || '').trim();
            if (!isProjectName(name)) return null;
            var raw = store.getItem(autosaveKey(name));
            if (!raw) return null;
            var project = JSON.parse(raw);
            return hasRoots(project) && !validate(project).length
                ? { project: project, source: name } : null;
        } catch (err) {
            return null;
        }
    }

    /* For the GANTT only: write / drop its own autosave. */
    function writeAutosave(name, project, storage) {
        var store = storageOf(storage);
        if (!store) throw new Error('no storage');
        store.setItem(autosaveKey(name), JSON.stringify(project));
    }

    function dropAutosave(name, storage) {
        try {
            var store = storageOf(storage);
            if (store) store.removeItem(autosaveKey(name));
            return true;
        } catch (err) {
            return false;
        }
    }

    /* ------------------------------------------------------------- links */

    function openUrl(ganttDir, name) {
        return String(ganttDir || '') + 'index.html?project=' + encodeURIComponent(name);
    }

    /* Ask the GANTT to discard its unsaved edits for `name`: it opens on that
       project, says what would be lost and asks before dropping anything. */
    function discardUrl(ganttDir, name) {
        return openUrl(ganttDir, name) + '&' + DISCARD_PARAM + '=' + DISCARD_VALUE;
    }

    function wantsDiscard(search) {
        try {
            return new URLSearchParams(search || '').get(DISCARD_PARAM) === DISCARD_VALUE;
        } catch (err) {
            return false;
        }
    }

    function narrativesDir(doc) {
        try {
            var d = doc || root.document;
            var meta = d && d.querySelector && d.querySelector('meta[name="apk-narratives-dir"]');
            var value = meta && meta.getAttribute('content');
            if (value) return /\/$/.test(value) ? value : value + '/';
        } catch (err) { /* no DOM: the default */ }
        return NARRATIVES_DIR;
    }

    function narrativeUrl(id, dir) {
        if (typeof id !== 'string' || !NARRATIVE_ID.test(id.trim())) return null;
        return (dir || NARRATIVES_DIR) + encodeURIComponent(id.trim()) + '.json';
    }

    var api = {
        FORMAT_VERSION: FORMAT_VERSION,
        LEVELS: LEVELS,
        CHILD_KEYS: CHILD_KEYS,
        DEFAULT_PROJECT: DEFAULT_PROJECT,
        FALLBACK_PROJECT: FALLBACK_PROJECT,
        SANDBOX_PROJECT: SANDBOX_PROJECT,
        INDEX_FILE: INDEX_FILE,
        NARRATIVES_DIR: NARRATIVES_DIR,
        isProjectName: isProjectName,
        childrenOf: childrenOf,
        walk: walk,
        countTasks: countTasks,
        hasRoots: hasRoots,
        formatVersionOf: formatVersionOf,
        titleOf: titleOf,
        validate: validate,
        readProject: readProject,
        stamp: stamp,
        autosaveKey: autosaveKey,
        readSelection: readSelection,
        writeSelection: writeSelection,
        hasAutosave: hasAutosave,
        readAutosave: readAutosave,
        writeAutosave: writeAutosave,
        dropAutosave: dropAutosave,
        openUrl: openUrl,
        discardUrl: discardUrl,
        wantsDiscard: wantsDiscard,
        narrativesDir: narrativesDir,
        narrativeUrl: narrativeUrl
    };

    root.APKGanttProject = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
