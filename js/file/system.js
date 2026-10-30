// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
export async function openFile() {
    // Modern API (HTTPS or localhost only)
    if (typeof window.showOpenFilePicker === 'function') {
        try {
            const [handle] = await window.showOpenFilePicker({
                types: [{ description: 'JSON Files', accept: { 'application/json': ['.json'] } }],
                multiple: false
            });
            const file = await handle.getFile();
            return {
                content: await file.text(),
                handle: handle,
                name: file.name
            };
        } catch (err) {
            if (err.name === 'AbortError') return null;
            throw err;
        }
    }
    // Fallback for HTTP / non-secure contexts
    return new Promise((resolve) => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json';
        input.onchange = async (e) => {
            const file = e.target.files[0];
            if (!file) { resolve(null); return; }
            resolve({
                content: await file.text(),
                handle: null, // No handle available in fallback mode
                name: file.name
            });
        };
        input.click();
    });
}
export async function writeFile(fileHandle, content) {
    if (fileHandle && typeof fileHandle.createWritable === 'function') {
        const writable = await fileHandle.createWritable();
        await writable.write(content);
        await writable.close();
    } else {
        // If no handle or API, we must use a download fallback
        const name = prompt("Enter filename to save:", "project.json") || "project.json";
        downloadFile(content, name, 'application/json');
    }
}
export async function saveFileAs(content, suggestedName = "project.json") {
    if (typeof window.showSaveFilePicker === 'function') {
        try {
            const handle = await window.showSaveFilePicker({
                suggestedName: suggestedName,
                types: [{ description: 'JSON Files', accept: { 'application/json': ['.json'] } }],
            });
            await writeFile(handle, content);
            return {
                handle: handle,
                name: (await handle.getFile()).name
            };
        } catch (err) {
            if (err.name === 'AbortError') return null;
            throw err;
        }
    }
    // Fallback: Trigger a download
    downloadFile(content, suggestedName, 'application/json');
    return { handle: null, name: suggestedName };
}
export function downloadFile(content, fileName, contentType) {
    const a = document.createElement("a");
    const file = new Blob([content], { type: contentType });
    a.href = URL.createObjectURL(file);
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(a.href);
}

/* Save back to the file the GANTT is serving. The pickers above hand you a
   copy — a download in ~/Downloads, or wherever you last pointed the dialog —
   which is why edits never showed up in the repository. This one PUTs the
   project to the server that served it, so the served `<name>.json` (say
   `sandbox.json`) is the file that changed and git has something to commit.
   Not `APK.audio.json`: that one is generated, and save.js refuses it before
   it gets here. Only the GANTT's own server.py writes into this folder; in the
   containers web-static answers no PUT and the OS API writes into its
   `apkaudio_os-gantt` volume, which is not the repository.

   `name` is a file name, never a path: the server refuses anything else. */
export async function putToServer(name, content) {
    if (!/^[^/\\%.][^/\\%]*\.json$/i.test(name || '')) {
        throw new Error(`not a project file name: ${name}`);
    }
    const res = await fetch(encodeURIComponent(name), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: content
    });
    if (!res.ok) {
        let detail = `HTTP ${res.status}`;
        try { detail = (await res.json()).error || detail; } catch (e) { /* not JSON */ }
        throw new Error(detail);
    }
    return res.json();
}
