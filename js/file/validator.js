// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
import { P } from '../utils/format.js';

/**
 * Validates the project data against the published v1 format
 * (project.schema.json, rules in project-format.js) and refuses a file whose
 * `formatVersion` is newer than this build reads, with the reason. If duplicate IDs are found, it automatically 
 * re-indexes them to ensure they are sequential and unique within their group.
 * 
 * @param {Object} projectData 
 * @returns {{valid: boolean, data: Object}}
 */
export function validateProjectData(projectData) {
    function reindexTasks(tasks, depth = 0) {
        if (!tasks) return;
        
        const usedIds = new Set();
        tasks.forEach((task, index) => {
            const level = P.LEVELS[depth];
            const idKey = level ? level.idKey : 'id';

            let newId = (index + 1).toString();
            
            // Apply the new sequential ID
            task[idKey] = newId;
            
            // Recursively re-index children
            const kids = P.childrenOf(task);
            if (kids) reindexTasks(kids, depth + 1);
        });
    }

    const errors = P.validate(projectData);
    if (errors.length) return { valid: false, message: errors[0], errors, data: projectData };
    reindexTasks(projectData.roots || []);
    return { valid: true, data: projectData };
}
