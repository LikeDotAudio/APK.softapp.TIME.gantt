// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
/* The brand accent, from the token — never spelled here.

   index.html links vendor/apk-contracts/apk-tokens.css (contracts/tokens/brand.json,
   vendored by root `.apk.scripts/vendor_contract_web.py`, held by the root
   `webtokens` lane), which defines --apk-accent / --apk-accent-rgb. DOM styles use
   the variable as is; canvas fills, SVG presentation attributes and the contrast
   maths need a real colour, so `accentHex()` reads the computed value. */
export const ACCENT = 'var(--apk-accent)';

export function accentHex() {
    try {
        const v = getComputedStyle(document.documentElement).getPropertyValue('--apk-accent').trim();
        if (v) return v;
    } catch (e) { /* no DOM (worker / node): no accent to read */ }
    /* Not the brand: a neutral that says the token stylesheet did not load. */
    return '#888888';
}
