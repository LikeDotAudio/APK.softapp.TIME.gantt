// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
import { csvToProject } from './csv.js';
import { tellProblem, noPicker } from '../utils/problem.js';
export async function loadCSV(state, render, showStatus) {
    try {
        const [handle] = await window.showOpenFilePicker({
            types: [{ description: 'CSV Files', accept: { 'text/csv': ['.csv'] } }],
        });
        const file = await handle.getFile();
        const { roots, milestones } = csvToProject(await file.text());
        state.projectData.roots = roots;
        state.projectData.milestones = milestones;
        render();
        showStatus(`Imported CSV: ${file.name}`);
    } catch (err) {
        if (err.name === 'AbortError') return;
        showStatus("CSV import failed: " + err.message, true);
        tellProblem(noPicker(err) ? 'unsupported_browser' : 'file_unreadable', {
            subject: 'Import from CSV', detail: err.message,
            fix: noPicker(err) ? ['Import from CSV needs a Chromium browser (Chrome, Edge) over https or localhost; Import BLOB (paste) works everywhere.'] : [],
            onRetry: () => loadCSV(state, render, showStatus)
        });
    }
}
