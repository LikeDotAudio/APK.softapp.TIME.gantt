// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
export function getStickyWidthPx() {
    const root = document.documentElement;
    const cols = ['root', 'parent', 'child', 'sibling', 'color', 'dep', 'name', 'prog', 'start', 'end', 'dur'];
    let total = 0;
    cols.forEach(c => {
        const val = getComputedStyle(root).getPropertyValue(`--${c}-w`);
        total += parseFloat(val) || 0;
    });
    return total;
}
