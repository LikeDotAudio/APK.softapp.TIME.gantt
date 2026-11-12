// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
let isEnabled = false;

export function setLoggerEnabled(enabled) {
    isEnabled = enabled;
    console.log(`[Logger] ${isEnabled ? 'Enabled' : 'Disabled'}`);
}

export function isLoggerEnabled() {
    return isEnabled;
}

export function log(fnName, action, details = {}) {
    if (isEnabled) {
        console.log(`[${fnName}] ${action}`, details);
        // The console line's twin on the bus, for UTILITY.Log (ROAD-3695).
        const S = typeof window !== 'undefined' ? window.APKSoftapp : null;
        if (S && typeof S.log === 'function') {
            let detail = '';
            try { detail = JSON.stringify(details); } catch (e) { detail = String(details); }
            S.log('debug', `[${fnName}] ${action}`, { app: fnName, detail: detail === '{}' ? '' : detail });
        }
    }
}
