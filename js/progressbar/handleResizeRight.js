// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
export function handleResizeRight(me, barEl, originalWidth, dragStartX, zoomLevel) {
    const deltaX = me.clientX - dragStartX;
    const newWidth = Math.max(zoomLevel / 4, originalWidth + deltaX);
    barEl.style.width = `${newWidth}px`;
}
