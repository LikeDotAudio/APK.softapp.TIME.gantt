// Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
// MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
// js/Mobile/setup.js

function isMobile() {
    return /Mobi/i.test(navigator.userAgent);
}

function loadMobileCSS() {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'css/mobile.css';
    document.head.appendChild(link);
}

export function setupMobile() {
    if (isMobile()) {
        loadMobileCSS();
    }
}
