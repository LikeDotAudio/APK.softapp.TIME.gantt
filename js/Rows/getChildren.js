// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
/**
 * js/Rows/getChildren.js
 * Safely retrieves the child task collection from a task object, 
 * regardless of the specific property name used in the schema.
 */

import { log } from "./../utils/logger.js";
import { P } from '../utils/format.js';

/**
 * Extracts the children array from a task.
 * Handles inconsistent property naming (roots, parents, children, siblings).
 * 
 * @param {Object|null} taskObject - The task to inspect.
 * @returns {Array<Object>|null} The collection of child tasks, or null if none exist.
 */
export function getChildren(taskObject) { 
    log("getChildren", "Retrieving children collection", { task: taskObject });
    
    /* The published reader rule (project-format.js), so this app and every
       consumer of its files walk the tree the same way. */
    return P.childrenOf(taskObject);
}
