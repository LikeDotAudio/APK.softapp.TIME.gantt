// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
/* js/file/csv.js — the CSV format, without the file pickers.

   csvSave.js / csvLoad.js used to hold the conversion inline, behind
   window.showSaveFilePicker / showOpenFilePicker, so it could not be tested
   and nobody noticed that a task name with a quote in it lost the quote on the
   way back in (the splitter toggled on `"` and never kept an escaped `""`).
   These two functions are the whole round trip; tests/csv.test.js pins it. */
import { flattenTasks } from '../Rows/flattenTasks.js';

const HEADER = 'ID,Color,Dependency,Task Name,Progress,Start,Duration';

function quote(value) {
    return `"${String(value === undefined || value === null ? '' : value).replace(/"/g, '""')}"`;
}

export function projectToCsv(projectData) {
    const flat = flattenTasks(projectData.roots, 0, '', { baseDate: projectData.baseDate });
    let csv = HEADER + '\n';
    flat.forEach(t => {
        csv += [t.fullId, t.color || '', t.dependency || '', t.name || '',
                t.progress || 0, t.calculatedStart, t.duration || 1].map(quote).join(',') + '\n';
    });
    if (projectData.milestones && projectData.milestones.length > 0) {
        csv += '\nMilestone,Date\n';
        projectData.milestones.forEach(m => {
            csv += `${quote(m.name)},${quote(m.date)}\n`;
        });
    }
    return csv;
}

/* One CSV line → fields. `""` inside a quoted field is a literal quote. */
export function splitCsvLine(line) {
    const parts = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (inQuotes) {
            if (char === '"' && line[i + 1] === '"') { current += '"'; i++; }
            else if (char === '"') inQuotes = false;
            else current += char;
        } else if (char === '"') {
            inQuotes = true;
        } else if (char === ',') {
            parts.push(current.trim());
            current = '';
        } else {
            current += char;
        }
    }
    parts.push(current.trim());
    return parts;
}

/* CSV text → { roots, milestones } in the v1 tree shape (project.schema.json). */
export function csvToProject(text) {
    const lines = String(text).split('\n').map(l => l.trim()).filter(l => l);
    const roots = [];
    const milestones = [];
    const taskMap = new Map();
    let mode = 'tasks';
    lines.slice(1).forEach(line => {
        if (line.toLowerCase().startsWith('milestone,date')) {
            mode = 'milestones';
            return;
        }
        const parts = splitCsvLine(line);
        if (mode === 'milestones') {
            if (parts.length >= 2) milestones.push({ name: parts[0], date: parts[1] });
            return;
        }
        const [id, color, dependency, name, progress, start, duration] = parts;
        if (!id || id === 'ID') return;
        const task = {
            id: id.split('.').pop(),
            name,
            progress: parseInt(progress) || 0,
            color,
            dependency,
            start,
            duration: parseInt(duration) || 1
        };
        taskMap.set(id, task);
        const idParts = id.split('.');
        if (idParts.length === 1) {
            roots.push(task);
            task.type = 'summary';
            task.parents = [];
        } else {
            const parent = taskMap.get(idParts.slice(0, -1).join('.'));
            if (parent) {
                if (idParts.length === 2) {
                    if (!parent.parents) parent.parents = [];
                    parent.parents.push(task);
                    task.children = [];
                } else if (idParts.length === 3) {
                    if (!parent.children) parent.children = [];
                    parent.children.push(task);
                    task.siblings = [];
                } else if (idParts.length === 4) {
                    if (!parent.siblings) parent.siblings = [];
                    parent.siblings.push(task);
                }
                parent.type = 'summary';
            }
        }
    });
    return { roots, milestones };
}
