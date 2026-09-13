// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
export function toggleCol(col, checked) {
    const workspace = document.getElementById('workspace');
    if (checked) workspace.classList.remove(`hide-${col}`);
    else workspace.classList.add(`hide-${col}`);
}
