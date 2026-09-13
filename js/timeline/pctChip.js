// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
/* The percent-fill chip, emitted for the GANTT's template strings.

   `css/percent-fill.css` is the primitive and holds the argument for it — that
   a percentage which is a share of a bounded whole should fill its own
   background, so the comparison down a column happens in the layout rather
   than in the reader. That stylesheet is a byte-identical mirror of
   `APK:OS/core/theme/percent-fill.css`; this emitter is NOT a mirror of the
   shell's, and cannot be, because the shell loads its modules as classic
   scripts attaching to `window.OS` and this app loads ES modules. The two
   carry the same two decisions:

   - CLAMPED FOR THE FILL, HONEST IN THE TEXT. Only the fill is clamped to
     0..100; the digits print the value that was passed, because a track cannot
     be 120% full and the number must not be quietly rewritten.
   - NO DATA IS NOT ZERO. A missing or non-finite value gets the em dash and
     `.is-none`, never a 0% fill, which would claim a measurement nobody took.

   Takes a PERCENTAGE (0..100), not a ratio, and only one that is a share of a
   bounded whole. `progress` is; see the eligibility note in the stylesheet for
   the kinds that are not. PLAN-924.01. */

export function pctChip(percent) {
    const n = Number(percent);
    if (percent === null || percent === undefined || !Number.isFinite(n)) {
        return '<span class="apk-pct is-none" title="no value">—</span>';
    }
    const fill = Math.max(0, Math.min(100, n));
    return `<span class="apk-pct" style="--pct:${fill}">${Math.round(n)}%</span>`;
}
