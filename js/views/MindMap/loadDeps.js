// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
/**
 * js/views/MindMap/loadDeps.js
 * Lazily loads the React / ReactDOM / ReactFlow dependencies required by the
 * Mind Map view. These are heavy third-party scripts that most sessions never
 * use, so they are no longer loaded (render-blocking) in index.html's <head>.
 * They are injected on demand the first time the Mind Map view is opened.
 */

const REACTFLOW_CSS = 'https://unpkg.com/reactflow@11.10.3/dist/style.css';

// Exact versions, all three: `react@18` floated to whatever 18.x unpkg served
// today, under a ReactFlow pinned to 11.10.3 that was tested against one of them.
// Order matters: react -> react-dom -> reactflow (each depends on the prior global).
const SCRIPTS = [
    'https://unpkg.com/react@18.3.1/umd/react.production.min.js',
    'https://unpkg.com/react-dom@18.3.1/umd/react-dom.production.min.js',
    'https://unpkg.com/reactflow@11.10.3/dist/umd/index.js'
];

let loadPromise = null;

function loadStylesheet(href) {
    if (document.querySelector(`link[href="${href}"]`)) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    document.head.appendChild(link);
}

function loadScript(src) {
    return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = src;
        script.async = false; // preserve execution order
        script.onload = resolve;
        script.onerror = () => reject(new Error(`Failed to load ${src}`));
        document.head.appendChild(script);
    });
}

/**
 * Ensures the Mind Map dependencies are loaded. Idempotent: subsequent calls
 * return the same in-flight (or resolved) promise.
 * @returns {Promise<void>}
 */
export function ensureMindMapDeps() {
    if (window.React && window.ReactDOM && window.ReactFlow) {
        return Promise.resolve();
    }
    if (loadPromise) return loadPromise;

    loadStylesheet(REACTFLOW_CSS);
    loadPromise = SCRIPTS.reduce(
        (chain, src) => chain.then(() => loadScript(src)),
        Promise.resolve()
    );
    return loadPromise;
}
