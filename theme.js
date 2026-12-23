/* The dark and light button of the four pages (index.html, en/index.html, ru/index.html and privacy.html).

   Light is what everyone sees first, whatever the device's own setting is, so every page says data-theme="light" on
   <html> in its markup and looks right without any script. This file is loaded in the head, not deferred, so a saved
   dark choice is set before the first paint. A press changes the colours and the app's pictures together, with one
   short fade, and keeps the choice in localStorage under iam-theme ("light" or "dark"; any other value counts as
   light). It is one choice for all four pages. Storage that is blocked or throws is ignored: the page still works,
   it just forgets the choice.

   The pictures sit in app/light/ and app/dark/ with the same file names, the English and Russian pages' in their en/
   and ru/ subfolders; a swap changes only the light or dark part of an address. The other look's pictures are fetched only
   when the button is hovered, touched, focused or pressed, so a normal visit downloads the light ones only. They are
   loaded before they are shown, so no window is empty for a moment. The privacy page has no pictures; the same
   code runs there and finds nothing to swap.

   The button is hidden in the markup and shown here, because without this file it would do nothing. */
(function () {
    'use strict';
    var KEY = 'iam-theme';
    var root = document.documentElement;
    var lang = root.getAttribute('lang') || 'ka';
    // what the button says it does, in the page's language: to the dark look, to the light look (any language the
    // pages do not have reads English)
    var WORDS = lang === 'ka' ? ['მუქ თემაზე გადართვა', 'ღია თემაზე გადართვა']
        : lang === 'ru' ? ['Включить тёмную тему', 'Включить светлую тему']
        : ['Switch to the dark theme', 'Switch to the light theme'];

    function saved() { try { return window.localStorage.getItem(KEY) === 'dark' ? 'dark' : 'light'; } catch (e) { return 'light'; } }
    function keep(t) { try { window.localStorage.setItem(KEY, t); } catch (e) { /* not kept */ } }
    function other(t) { return t === 'light' ? 'dark' : 'light'; }
    function to(address, t) { return address.replace(/app\/(light|dark)\//, 'app/' + t + '/'); }

    var theme = saved();
    root.setAttribute('data-theme', theme);     // before the first paint
    var fetched = {};   // look -> the promise of its pictures, so hovering, then pressing, fetches them once
    fetched[theme] = Promise.resolve();     // the page itself loads the look it opens with

    // Which pictures a look needs: the windows' and the phone's, read from the markup as it is now.
    function pictures(t) {
        var list = [];
        Array.prototype.forEach.call(document.querySelectorAll('img[src*="app/"]'), function (im) { list.push(to(im.getAttribute('src'), t)); });
        Array.prototype.forEach.call(document.querySelectorAll('[data-phone]'), function (el) { list.push(to(el.getAttribute('data-phone'), t)); });
        return list;
    }
    function point(el, name, t) {   // only when it differs: setting a picture's address again would make it load again
        var now = el.getAttribute(name), next = to(now, t);
        if (now !== next) el.setAttribute(name, next);
    }
    function swap(t) {      // point every picture on the page at the look t
        Array.prototype.forEach.call(document.querySelectorAll('[data-phone]'), function (el) { point(el, 'data-phone', t); });
        Array.prototype.forEach.call(document.querySelectorAll('img[src*="app/"]'), function (im) { point(im, 'src', t); });
    }
    function show(t) {
        root.setAttribute('data-theme', t);
        swap(t);
        Array.prototype.forEach.call(document.querySelectorAll('[data-theme-button]'), function (b) {
            var label = WORDS[t === 'light' ? 0 : 1];
            b.setAttribute('aria-label', label);
            b.title = label;
        });
    }

    function ready(t) {
        if (fetched[t]) return fetched[t];
        var loads = pictures(t).map(function (a) {
            var im = new Image();
            im.src = a;
            return im.decode ? im.decode().catch(function () { }) : Promise.resolve();
        });
        // a picture that never arrives must not leave the press without an answer
        var wait = new Promise(function (done) { setTimeout(done, 4000); });
        return (fetched[t] = Promise.race([Promise.all(loads), wait]));
    }

    // A saved dark choice: the markup says light, so the pictures are pointed at dark as the parser adds them,
    // before they start to load (the lazy ones), and once more when the page is read, for any it missed.
    var watching = null;
    if (theme === 'dark' && window.MutationObserver) {
        watching = new MutationObserver(function () { swap('dark'); });
        watching.observe(root, { childList: true, subtree: true });
    }

    document.addEventListener('DOMContentLoaded', function () {
        if (watching) { watching.disconnect(); watching = null; }
        show(theme);
        Array.prototype.forEach.call(document.querySelectorAll('[data-theme-button]'), function (b) {
            b.hidden = false;
            b.style.display = '';
            ['pointerenter', 'focus', 'touchstart'].forEach(function (name) {
                b.addEventListener(name, function () { ready(other(theme)); }, { passive: true });
            });
            b.addEventListener('click', function () {
                theme = other(theme);
                keep(theme);
                var t = theme;
                ready(t).then(function () {
                    if (t !== theme) return;    // pressed again while the pictures were coming: the last press wins
                    if (document.startViewTransition) document.startViewTransition(function () { show(t); });
                    else show(t);
                });
            });
        });
    });
})();
