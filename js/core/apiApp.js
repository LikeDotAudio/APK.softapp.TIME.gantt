// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
import { api } from '../Menu/index.js';

/**
 * Initializes the global window.app object.
 * This global object acts as the primary interface for UI-bound events (like button clicks)
 * to interact with the internal state, file system, and rendering engine.
 */
export function initAppAPI() {
    window.app = api;
}
