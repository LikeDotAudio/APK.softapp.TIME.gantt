// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
// THE ONE TABLE (ROAD-3494): the task sheet and the milestones are APKTables
// (vendor/apk-table, held to /FrontEnd/shared by check.sh webshared), reachable
// by any script as APKTable.get('gantt-tasks') / APKTable.get('gantt-milestones').
// A task name is text, never markup; the WBS digits keep their resistor colours.
import * as gantt from '../Rows/index.js';
const resistorColors = [
    '#000000', '#5d4037', '#ff0000', '#ff9800', '#ffff00',
    '#00ff00', '#2196f3', '#9c27b0', '#9e9e9e', '#ffffff'
];
/** The resistor colour band for one WBS digit (0-9), or the blank look. */
export function resistorStyle(val) {
    const num = parseInt(val);
    if (isNaN(num) || num < 0 || num > 9) return { background: '#242629', color: '#888' };
    const color = (num === 4 || num === 9) ? '#000' : '#fff'; // Black text for yellow/white
    return { background: resistorColors[num], color };
}

const band = (v) => {
    const s = document.createElement('span');
    s.textContent = v === undefined || v === null ? '' : String(v);
    Object.assign(s.style, resistorStyle(v), { display: 'block', textAlign: 'center', padding: '2px 0', borderRadius: '2px' });
    return s;
};

/** The task rows as the sheet shows them. */
export function taskRows(flat) {
    return flat.map(t => ({
        r: t.wbs_root, p: t.wbs_parent, c: t.wbs_child, s: t.wbs_sibling,
        name: t.name, depth: t.depth, start: t.calculatedStart, end: t.calculatedEnd,
        pct: `${t.progress || 0}%`, dep: t.dependency || '',
    }));
}

export function renderSpreadsheet(projectData, container, cachedFlat = null) {
    if (!projectData.roots) return;
    const T = globalThis.APKTable;
    const flat = cachedFlat || gantt.flattenTasks(projectData.roots, 0, "", {
        baseDate: projectData.baseDate
    });

    const controls = `
        <div style="display: flex; gap: 10px; margin-bottom: 15px; padding-bottom: 10px; border-bottom: 1px solid #333;" class="no-print">
            <button onclick="window.app.exportCSV()" style="background: #2d7a4b; color: white; border: none; padding: 8px 16px; border-radius: 4px; cursor: pointer; font-weight: bold;">📥 Export as CSV</button>
            <button onclick="window.print()" style="background: #3e444a; color: white; border: none; padding: 8px 16px; border-radius: 4px; cursor: pointer; font-weight: bold;">🖨️ Print Spreadsheet</button>
        </div>
    `;
    const hasMilestones = projectData.milestones && projectData.milestones.length > 0;
    container.innerHTML = `<div class="gantt-sheet" style="padding: 20px; overflow: auto; height: 100%; background: #1a1c1e;">${controls}
        <div class="apk-table-host" data-sheet="tasks"></div>
        ${hasMilestones ? `<h3 style="margin-top: 30px; color: var(--apk-accent); font-size: 1.1em; border-bottom: 1px solid #333; padding-bottom: 5px;">🚩 Project Milestones</h3>
        <div class="apk-table-host" data-sheet="milestones"></div>` : ''}
    </div>`;
    if (!T) return null;

    const tasks = T.create(container.querySelector('[data-sheet="tasks"]'), {
        id: 'gantt-tasks',
        editable: false,
        sortable: false,     // the sheet is the plan's own order (WBS)
        searchPlaceholder: 'Filter tasks',
        columns: [
            { key: 'r', label: 'R', width: '40px', render: band },
            { key: 'p', label: 'P', width: '40px', render: band },
            { key: 'c', label: 'C', width: '40px', render: band },
            { key: 's', label: 'S', width: '40px', render: band },
            { key: 'name', label: 'Task Name', render: (v, row) => {
                const s = document.createElement('span');
                s.textContent = v === undefined || v === null ? '' : String(v);
                s.style.paddingLeft = `${row.depth * 15}px`;
                return s;
            } },
            { key: 'start', label: 'Start', width: '90px', align: 'center' },
            { key: 'end', label: 'End', width: '90px', align: 'center' },
            { key: 'pct', label: '%', width: '50px', align: 'center' },
            { key: 'dep', label: 'Dep', width: '70px', align: 'center' },
        ],
        rows: taskRows(flat),
        rowClass: (row) => (row.depth === 0 ? 'gantt-root' : ''),
    });
    let milestones = null;
    if (hasMilestones) {
        milestones = T.create(container.querySelector('[data-sheet="milestones"]'), {
            id: 'gantt-milestones',
            editable: false,
            toolbar: false,
            columns: [
                { key: 'name', label: 'Milestone Name' },
                { key: 'date', label: 'Date', width: '150px', align: 'center' },
            ],
            rows: projectData.milestones.map(m => ({ name: m.name, date: m.date })),
        });
    }
    return { tasks, milestones };
}
