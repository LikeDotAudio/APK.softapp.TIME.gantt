// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
/**
 * js/Menu/File/modelFile.js
 * File › Save Model / Open Model (ROAD-3583): the project .json AND its .ifc twin (js/file/projectIfc.js),
 * both or neither, through the shared softapp client (APKSoftapp.saveModel / openModel). Save and Save As
 * stay what they were (the served file, a handle, a copy); Save Model is the model interchange.
 */

import { state } from '../../core/state.js';
import { el as elements } from '../../core/elements.js';
import { render } from '../../core/render.js';
import { showStatus } from '../../StatusBar/updateStatus.js';
import { renderJSONView } from '../../views/viewJson.js';
import { validateProjectData } from '../../file/validator.js';
import { tellProblem } from '../../utils/problem.js';
import { P } from '../../utils/format.js';
import { projectToIfc, projectFromIfc } from '../../file/projectIfc.js';

const S = () => (typeof window !== 'undefined' ? window.APKSoftapp : null);

/** The file stem Save Model writes: the open project's name, else its title. */
function stem() {
    const named = String(state.projectPath || '').replace(/\.json$/i, '');
    const base = named && named !== 'default' ? named : P.titleOf(state.projectData, 'project');
    return String(base || 'project').replace(/[^\w.-]+/g, '_');
}

export async function saveModel() {
    const A = S();
    if (!A || typeof A.saveModel !== 'function') {
        showStatus('Save Model needs the shared softapp client (vendor/apk-softapp), which did not load', true);
        return;
    }
    P.stamp(state.projectData);
    const name = stem();
    const r = await A.saveModel(state.projectData, { name, toIfc: (p) => projectToIfc(p, { name }) });
    if (r.ok) showStatus(`Saved ${r.files.join(' + ')}`);
    else if (!r.cancelled) A.showProblem(r.problem || 'save_failed', { onRetry: saveModel });
}

export async function openModel() {
    const A = S();
    if (!A || typeof A.openModel !== 'function') {
        showStatus('Open Model needs the shared softapp client (vendor/apk-softapp), which did not load', true);
        return;
    }
    const r = await A.openModel({ fromIfc: (text) => projectFromIfc(text) });
    if (!r.ok) {
        if (!r.cancelled) A.showProblem(r.problem, { onRetry: openModel,
            fix: ['Open a project .json, or an .ifc with an IfcWorkSchedule (the twin File › Save Model writes, or a plan from another tool).'] });
        return;
    }
    const validation = validateProjectData(r.model);
    if (!validation.valid) {
        tellProblem('bad_input', { subject: r.name, detail: validation.message, onRetry: openModel,
            fix: ['Open a project .json this app wrote (project.schema.json), or an .ifc it saved with Save Model.'] });
        return;
    }
    state.currentFileHandle = null;   // a model is opened, not a handle: Save writes a copy
    state.projectData = validation.data;
    if (!state.projectData.baseDate) state.projectData.baseDate = new Date().toISOString().split('T')[0];
    renderJSONView(state.projectData, elements.jsonEditor);
    elements.activeFilename.innerText = `📊 Gan't Do It: ${r.name}`;
    render();
    showStatus(`Loaded ${r.name} (${r.kind === 'ifc' ? 'IFC model' : 'project .json'})`);
}
