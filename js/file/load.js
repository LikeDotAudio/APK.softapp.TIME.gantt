// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
import * as fs from './system.js';
import { renderJSONView } from '../views/viewJson.js';
import { validateProjectData } from './validator.js';
import { tellProblem } from '../utils/problem.js';

export async function openFile(state, el, render, showStatus) {
    try {
        const file = await fs.openFile();
        if (file) {
            const projectData = JSON.parse(file.content);
            const validation = validateProjectData(projectData);
            if (!validation.valid) {
                showStatus(`Validation failed: ${validation.message}`, true);
                tellProblem('bad_input', {
                    subject: file.name, detail: validation.message,
                    fix: ['Open a project .json this app wrote (project.schema.json), or bring a schedule in with Import from CSV.'],
                    onRetry: () => openFile(state, el, render, showStatus)
                });
                return;
            }
            state.currentFileHandle = file.handle;
            state.projectData = validation.data;
            renderJSONView(state.projectData, el.jsonEditor);
            if (!state.projectData.baseDate) {
                state.projectData.baseDate = new Date().toISOString().split('T')[0];
            }
            el.activeFilename.innerText = `📊 Gan't Do It: ${file.name}`;
            render();
            showStatus(`Loaded: ${file.name}`);
        }
    } catch (err) {
        console.error(err);
        showStatus(err.message, true);
        tellProblem(err instanceof SyntaxError ? 'bad_json' : err, {
            subject: 'Open File', detail: err.message,
            fix: err instanceof SyntaxError ? ['The file is not JSON — open a project .json, or use Import from CSV for a .csv.'] : [],
            onRetry: () => openFile(state, el, render, showStatus)
        });
    }
}
