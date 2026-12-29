/* The carousel at the top of the entry pages (index.html, en/index.html and ru/index.html). The only other script on them is
   /theme.js, the dark and light button; the two do not call each other. A switch of look changes the folder in the
   pictures' addresses (src and data-phone) and this file reads them again at each turn, so the carousel works in both looks.
   Without this file the page still reads well: the front window and the phone show, the rest of the page is plain HTML.

   The list of the app's pages lives in the markup, once per page: the .car-item windows (data-key, data-phone and
   the picture) and the buttons in .dots (data-tab = the same key). This file reads them; it holds no list.
   It turns the carousel by the arrows, a press on a window at the side, a page's button, the left and right arrow
   keys while the focus is inside the carousel, or a finger (or pen) swiped sideways over the pictures. The phone follows
   the window in front: its picture slides the same way as the windows, and under a finger it moves with the finger, then
   turns or springs back. A mouse does not drag. Nothing here depends on the system's reduced-motion setting. */
(function () {
    'use strict';
    var tour = document.getElementById('tour');
    if (!tour) return;
    var items = Array.prototype.slice.call(tour.querySelectorAll('.car-item'));
    var buttons = Array.prototype.slice.call(tour.querySelectorAll('.dots button'));
    var phone = tour.querySelector('.car-phone img');
    var controls = tour.querySelector('.car-ctl');
    var track = tour.querySelector('.car-track');
    var n = items.length;
    if (n < 2) return;
    var keys = items.map(function (el) { return el.getAttribute('data-key'); });
    var at = Math.max(0, keys.indexOf(tour.getAttribute('data-tab')));
    var SLIDE_MS = 650;   // the same time as --turn in entry.css, so the phone's picture and the windows move together
    var SWIPE_MS = 350;   // shorter after a finger: the picture is already part of the way
    var slide = null;     // the running slide of the phone's picture: the picture to remove after it, and the two animations
    var touch = null;     // the finger on the pictures

    function drawn() { return !!phone && !!phone.animate && phone.offsetParent !== null; }
    function screenWidth() { return phone.parentNode.getBoundingClientRect().width; }
    function shift(px) { return 'translateX(' + px + 'px)'; }
    function remove(img) { if (img && img.parentNode) img.parentNode.removeChild(img); }
    // A picture that is not the phone's own: entry.css lays .leaving over it, out of the flow, and readers skip it.
    function aside(img) {
        img.className = 'leaving';
        img.alt = '';
        img.setAttribute('aria-hidden', 'true');
    }
    // A second picture in the phone's screen. A slide brings the next page in as its own picture, instead of a new address
    // on the one that shows, so nothing flashes.
    function beside(src) {
        var img = phone.cloneNode(false);
        aside(img);
        img.setAttribute('src', src);
        phone.parentNode.appendChild(img);
        return img;
    }
    // Moves the phone's picture, dx pixels from its place, and the one beside it (next, on the side dir: 1 right, -1 left).
    // With alt, next slides in and becomes the phone's picture; without (null), both go back. Animations made by script
    // are not cut by the reduced-motion rule in entry.css.
    function run(next, dir, dx, alt, ms) {
        var w = screenWidth(), old = phone, end = alt === null ? 0 : -dir * w;
        // both hold their last place until the slide is ended (fill), so the leaving one never shows again for a frame
        var how = { duration: ms, easing: 'cubic-bezier(.3, .7, .2, 1)', fill: 'forwards' };
        var anims = [old.animate([{ transform: shift(dx) }, { transform: shift(end) }], how),
            next.animate([{ transform: shift(dir * w + dx) }, { transform: shift(dir * w + end) }], how)];
        old.style.transform = next.style.transform = '';
        if (alt !== null) {
            aside(old);
            next.className = '';
            next.alt = alt;
            next.removeAttribute('aria-hidden');
            phone = next;
        }
        var cur = slide = { gone: alt === null ? next : old, anims: anims };
        anims[0].onfinish = function () { if (slide === cur) endSlide(); };
    }
    function endSlide() {
        if (!slide) return;
        slide.anims.forEach(function (a) { a.cancel(); });
        remove(slide.gone);
        slide = null;
    }
    // Forgets the finger and what it moved.
    function drop() {
        if (touch && touch.img) { remove(touch.img); phone.style.transform = ''; }
        touch = null;
    }

    // from: after a swipe, the picture the finger already brought in and how far the finger moved it
    function place(dir, from) {
        drop();     // a key pressed while a finger holds the picture
        // Where each window stands, counted from the one in front: -1 and 1 look in from the sides, 2 and -2 wait outside.
        items.forEach(function (el, k) {
            var d = ((k - at) % n + n) % n, pos = d <= n / 2 ? d : d - n;
            el.setAttribute('data-pos', pos);
            el.setAttribute('aria-hidden', pos === 0 ? 'false' : 'true');
        });
        buttons.forEach(function (b) {
            var on = b.getAttribute('data-tab') === keys[at];
            b.classList.toggle('on', on);
            if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
        });
        var front = items[at], shot = front.querySelector('img');
        if (phone && front.getAttribute('data-phone')) {
            var src = front.getAttribute('data-phone'), alt = shot ? shot.alt : '';
            if (src !== phone.getAttribute('src')) {
                endSlide();
                // no slide at the start (no direction), without the animations API, or when the phone is not drawn
                if (!dir || !drawn()) {
                    phone.src = src;
                    phone.alt = alt;
                    if (from) { remove(from.img); phone.style.transform = ''; }     // turned sideways while the finger held it
                }
                else if (from) run(from.img, dir, from.dx, alt, SWIPE_MS);
                else run(beside(src), dir, 0, alt, SLIDE_MS);
            }
        }
    }
    function go(next, from) {
        var to = (next % n + n) % n, d = ((to - at) % n + n) % n;
        at = to;
        place(d <= n / 2 ? 1 : -1, from);
    }

    tour.addEventListener('click', function (e) {
        var arrow = e.target.closest('.car-arrow'), dot = e.target.closest('.dots button'), item = e.target.closest('.car-item');
        if (arrow) go(at + Number(arrow.getAttribute('data-step')));
        else if (dot) go(keys.indexOf(dot.getAttribute('data-tab')));
        else if (item && item.getAttribute('data-pos') !== '0') go(items.indexOf(item));
    });
    tour.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowLeft') go(at - 1);
        else if (e.key === 'ArrowRight') go(at + 1);
    });

    // Zoomed in with two fingers, one finger has to move the page around, so the carousel leaves it alone.
    function zoomed() { return !!window.visualViewport && window.visualViewport.scale > 1.01; }
    // The finger is dx pixels sideways from where it landed: the phone's picture goes with it, its neighbour beside it.
    function follow(dx) {
        if (!drawn()) return;   // only the windows are drawn: they turn when the finger lifts
        var w = screenWidth(), dir = dx < 0 ? 1 : -1;
        dx = Math.max(-w, Math.min(w, dx));
        if (dir !== touch.dir) {    // the first move, or the finger crossed where it started
            remove(touch.img);
            touch.img = beside(items[(at + dir + n) % n].getAttribute('data-phone'));
            touch.dir = dir;
        }
        touch.dx = dx;
        phone.style.transform = shift(dx);
        touch.img.style.transform = shift(dir * w + dx);
    }
    // The finger goes without a turn: the picture it moved goes back.
    function letGo() {
        var t = touch;
        touch = null;
        if (t && t.img) run(t.img, t.dir, t.dx, null, SWIPE_MS);
    }
    function lift(e) {
        if (!touch || e.pointerId !== touch.id) return;
        var t = touch, dx = e.clientX - t.x, turn = false;
        if (t.ours && e.type !== 'pointercancel') {
            follow(dx);
            // the speed over the last 100ms, positive when the finger was still going the way it dragged
            var past = t.trail[0];
            t.trail.forEach(function (p) { if (p.t <= e.timeStamp - 100) past = p; });
            var v = (e.clientX - past.x) / Math.max(1, Math.min(100, e.timeStamp - past.t)) * (dx < 0 ? -1 : 1);
            // a quick flick turns even if short, a finger on its way back does not, otherwise the distance decides
            turn = v > .3 ? Math.abs(dx) >= 15 : v >= -.3 && Math.abs(dx) >= 50;
        }
        if (!turn) { letGo(); return; }
        touch = null;
        go(at + (dx < 0 ? 1 : -1), t.img && { img: t.img, dx: t.dx });
    }
    if (track) {
        track.addEventListener('pointerdown', function (e) {
            if (e.pointerType === 'mouse' || !e.isPrimary || zoomed()) return;
            drop();
            touch = { id: e.pointerId, x: e.clientX, y: e.clientY, ours: false, img: null, dir: 0, dx: 0, trail: [{ t: e.timeStamp, x: e.clientX }] };
        });
        track.addEventListener('pointermove', function (e) {
            if (!touch || e.pointerId !== touch.id) return;
            var dx = e.clientX - touch.x, dy = e.clientY - touch.y;
            if (!touch.ours) {
                if (dx * dx + dy * dy < 64) return;     // too little to tell sideways from up and down
                if (Math.abs(dx) <= Math.abs(dy)) { touch = null; return; }
                touch.ours = true;
                track.setPointerCapture(e.pointerId);   // only now, so that a tap keeps its target
                endSlide();
            }
            touch.trail.push({ t: e.timeStamp, x: e.clientX });
            follow(dx);
        });
        // Without this a quick swipe also starts the browser's own fling, though nothing scrolls, and the next tap is
        // used up stopping it: an arrow pressed straight after a swipe would do nothing.
        track.addEventListener('touchmove', function (e) { if (touch && touch.ours && e.cancelable) e.preventDefault(); }, { passive: false });
        // a second finger anywhere means a zoom, which is the browser's
        document.addEventListener('pointerdown', function (e) { if (!e.isPrimary) letGo(); });
        track.addEventListener('pointerup', lift);
        track.addEventListener('pointercancel', lift);
        if (window.visualViewport) {
            // entry.css keeps sideways movement for this file; zoomed in, the browser gets it back
            var release = function () { track.style.touchAction = zoomed() ? 'auto' : ''; };
            window.visualViewport.addEventListener('resize', release);
            release();
        }
    }

    if (controls) controls.hidden = false;   // the arrows and buttons only work with this script, so the page hides them without it
    place();

    // Once the page is done, the other pictures load too, so a turn does not wait for one. The windows only when they
    // are drawn (on a phone they are hidden, and a hidden picture would be fetched for nothing).
    window.addEventListener('load', function () {
        items.forEach(function (el) {
            if (el.getAttribute('data-phone')) new Image().src = el.getAttribute('data-phone');
            var shot = el.querySelector('img');
            if (shot && el.offsetParent !== null) shot.loading = 'eager';
        });
    });
})();
