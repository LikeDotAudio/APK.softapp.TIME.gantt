// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
export function renderJSONView(projectData, container) {
    if (!container) return;
    container.value = JSON.stringify(projectData, null, 2);
}
export function parseJSONView(value) {
    try {
        return JSON.parse(value);
    } catch (e) {
        console.error("JSON Parse error:", e);
        return null;
    }
}
