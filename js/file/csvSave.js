// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
import { writeFile } from './system.js';
import { projectToCsv } from './csv.js';
import { tellProblem, noPicker } from '../utils/problem.js';
export async function saveCSV(projectData, showStatus) {
    try {
        const csv = projectToCsv(projectData);
        const handle = await window.showSaveFilePicker({
            types: [{ description: 'CSV Files', accept: { 'text/csv': ['.csv'] } }],
        });
        await writeFile(handle, csv);
        showStatus("CSV exported successfully.");
    } catch (err) {
        if (err.name === 'AbortError') return;
        showStatus("CSV export failed: " + err.message, true);
        tellProblem(noPicker(err) ? 'unsupported_browser' : 'save_failed', {
            subject: 'Export to CSV', detail: err.message,
            fix: noPicker(err) ? ['Export to CSV needs a Chromium browser (Chrome, Edge) over https or localhost; File > Save As… still writes the project .json.'] : [],
            onRetry: () => saveCSV(projectData, showStatus)
        });
    }
}
