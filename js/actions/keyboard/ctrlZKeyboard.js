// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
/**
 * js/actions/keyboard/ctrlZKeyboard.js
 * Handles the keyboard shortcut for the undo operation.
 */

import { undoManager } from '../../Undo/manager.js';

/**
 * Monitors for Ctrl+Z (or Cmd+Z on macOS) to trigger an undo action.
 * 
 * @param {KeyboardEvent} keyboardEvent - The browser's native keyboard event.
 * @returns {boolean} - Returns true if the undo command was triggered and handled.
 */
export function ctrlZKeyboard(keyboardEvent) {
    const key = (keyboardEvent.key || '').toLowerCase();
    const isControlOrMetaPressed = keyboardEvent.ctrlKey || keyboardEvent.metaKey;
    if (!isControlOrMetaPressed) return false;

    // Redo: Ctrl/Cmd+Shift+Z or Ctrl/Cmd+Y
    if ((key === 'z' && keyboardEvent.shiftKey) || key === 'y') {
        keyboardEvent.preventDefault();
        undoManager.redo();
        return true;
    }

    // Undo: Ctrl/Cmd+Z
    if (key === 'z') {
        keyboardEvent.preventDefault();
        undoManager.undo();
        return true;
    }
    return false;
}
