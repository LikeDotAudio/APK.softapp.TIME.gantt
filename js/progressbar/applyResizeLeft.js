// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
export function applyResizeLeft(me, draggedTask, originalDuration, originalStart, dragStartX, zoomLevel) {
    const deltaX = me.clientX - dragStartX;
    const dayDelta = Math.round(deltaX / (zoomLevel / 4)) * 0.25;
    // Changing the start time should NOT change the duration.
    // originalDuration should remain the same.
    const newTime = originalStart.getTime() + (dayDelta * 86400000);
    const newDate = new Date(newTime);
    if (!isNaN(newDate.getTime())) {
        draggedTask.start = newDate.toISOString();
    }
    // Maintain the original duration
    draggedTask.duration = originalDuration;
}
