// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
/* The GANTT's own handle on its published contract. `project-format.js` at the
   repo root is a plain script (the OS shell loads it without a module loader),
   so this module imports it for its side effect and re-exports the global.
   Every module here that touches the tree's child keys, the selection key or
   the autosave key goes through `P` — the same code the other readers run. */
import '../../project-format.js';

export const P = globalThis.APKGanttProject;
