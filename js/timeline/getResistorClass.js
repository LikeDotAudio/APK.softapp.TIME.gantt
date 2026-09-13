// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
export function getResistorClass(val) {
    const num = parseInt(val);
    if (isNaN(num) || num < 0 || num > 9) return 'res-none';
    return `res-${num} res-cell`;
}
