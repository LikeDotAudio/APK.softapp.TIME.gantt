// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
import { state } from '../core/state.js';
import { render } from '../core/render.js';
import { showStatus } from '../StatusBar/updateStatus.js';

const MAX_UNDO = 5;
const UNDO_KEY = 'gantt_undo_history';

class UndoManager {
    constructor() {
        this.history = [];
        this.redoStack = [];
        this.loadFromStorage();
    }

    /** Captures a full snapshot of the undoable state (incl. Mind Map view state). */
    snapshot() {
        return {
            projectData: JSON.parse(JSON.stringify(state.projectData)),
            foldedIds: Array.from(state.foldedIds),
            mindMapLayout: state.mindMapLayout,
            mindMapPositions: JSON.parse(JSON.stringify(state.mindMapPositions || {})),
            mindMapShapes: JSON.parse(JSON.stringify(state.mindMapShapes || {}))
        };
    }

    /** Restores a snapshot and refreshes the UI. */
    apply(s) {
        state.projectData = s.projectData;
        state.foldedIds = new Set(s.foldedIds || []);
        if (s.mindMapLayout) state.mindMapLayout = s.mindMapLayout;
        if (s.mindMapPositions) state.mindMapPositions = s.mindMapPositions;
        if (s.mindMapShapes) state.mindMapShapes = s.mindMapShapes;
        render(true);
    }

    /**
     * Captures the current state. Should be called BEFORE a modification.
     * Pushing a new action invalidates the redo stack.
     */
    pushState() {
        this.history.push(this.snapshot());
        if (this.history.length > MAX_UNDO) {
            this.history.shift();
        }
        this.redoStack = [];
        this.saveToStorage();
        console.log(`[UndoManager] State pushed. History size: ${this.history.length}`);
    }

    /** Reverts to the last captured state. */
    undo() {
        if (this.history.length === 0) {
            showStatus("Nothing to undo.", true);
            return;
        }
        this.redoStack.push(this.snapshot());
        this.apply(this.history.pop());
        this.saveToStorage();
        showStatus("Undo successful.");
    }

    /** Re-applies the most recently undone state. */
    redo() {
        if (this.redoStack.length === 0) {
            showStatus("Nothing to redo.", true);
            return;
        }
        this.history.push(this.snapshot());
        if (this.history.length > MAX_UNDO) this.history.shift();
        this.apply(this.redoStack.pop());
        this.saveToStorage();
        showStatus("Redo successful.");
    }

    saveToStorage() {
        try {
            localStorage.setItem(UNDO_KEY, JSON.stringify(this.history));
        } catch (e) {
            console.warn("Failed to save undo history to storage:", e);
        }
    }

    loadFromStorage() {
        try {
            const saved = localStorage.getItem(UNDO_KEY);
            if (saved) {
                this.history = JSON.parse(saved);
                if (this.history.length > MAX_UNDO) {
                    this.history = this.history.slice(-MAX_UNDO);
                }
            }
        } catch (e) {
            console.warn("Failed to load undo history from storage:", e);
            this.history = [];
        }
    }

    clear() {
        this.history = [];
        this.redoStack = [];
        localStorage.removeItem(UNDO_KEY);
    }
}

export const undoManager = new UndoManager();
