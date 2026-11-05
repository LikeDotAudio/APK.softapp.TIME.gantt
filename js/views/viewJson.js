// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
import { tellProblem } from '../utils/problem.js';
export function renderJSONView(projectData, container) {
    if (!container) return;
    container.value = JSON.stringify(projectData, null, 2);
}
export function parseJSONView(value) {
    try {
        return JSON.parse(value);
    } catch (e) {
        console.error("JSON Parse error:", e);
        /* Leaving the JSON view with text that does not parse keeps the
           project as it was: say so, rather than drop the edit in silence. */
        tellProblem('bad_input', {
            subject: 'JSON view', detail: e.message,
            fix: ['Your JSON edits were NOT applied — the project is as it was before you opened the JSON view.',
                'Open View as JSON again, fix the syntax (the message above names where), and leave the view once it parses.']
        });
        return null;
    }
}
