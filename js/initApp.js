// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
import { state } from './core/state.js';
import { setupEventListeners } from './core/events.js';
import { initAppAPI } from './core/apiApp.js';
import { loadFromPath } from './utils/persistence.js';
import { render } from './core/render.js';
import { setupMobile } from './Mobile/setup.js';
import { getViewFromUrl } from './Menu/View/setView.js';
import { setupSearchShortcut } from './Search/panel.js';
import { tellProblem, describeGantt } from './utils/problem.js';

export function initializeApp() {
    describeGantt();
    try {
        setupMobile();
        initAppAPI();
        setupEventListeners();
        setupSearchShortcut();
        window.app.loadFromPath();

        // Restore the view from the URL (?view=wbs|mm|sheet|print|json) so a
        // refresh stays on the same view it was refreshed in.
        const urlView = getViewFromUrl();
        if (urlView && urlView !== state.currentView) {
            window.app.setView(urlView);
        }

        console.log("Gan't Do it initialized successfully.");
    } catch (err) {

        console.error("Initialization error:", err);
        tellProblem(err, { subject: "Gan't Do It start-up", onRetry: () => window.location.reload() });
    }
}
