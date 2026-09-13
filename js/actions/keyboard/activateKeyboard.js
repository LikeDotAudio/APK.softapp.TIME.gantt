// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
/**
 * js/actions/keyboard/activateKeyboard.js
 * Enter and Space on a focused `role="button"` inside the chart.
 *
 * A `role="button"` with a tabindex and no key handler is worse than no role at
 * all: it tells a reader there is a control and then does nothing when the
 * control is used. The fold toggles are the ones that have both.
 *
 * It dispatches a real click rather than routing the action itself. The whole
 * data-action table lives in clickMouse; a second dispatch beside it is a
 * second place for the two to disagree.
 */

export function activateKeyboard(event) {
    if (event.key !== 'Enter' && event.key !== ' ' && event.key !== 'Spacebar') return;

    const target = event.target;
    if (!target || target.getAttribute?.('role') !== 'button') return;

    // Space scrolls the chart otherwise, which is the opposite of activating
    // the thing under the cursor.
    event.preventDefault();
    target.click();
}
