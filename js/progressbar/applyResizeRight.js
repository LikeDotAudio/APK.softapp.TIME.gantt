// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
export function applyResizeRight(me, draggedTask, originalDuration, dragStartX, zoomLevel) {
    const deltaX = me.clientX - dragStartX;
    const dayDelta = Math.round(deltaX / (zoomLevel / 4)) * 0.25;
    draggedTask.duration = Math.max(0.25, originalDuration + dayDelta);
}
