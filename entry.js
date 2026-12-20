/* The carousel at the top of the entry pages (index.html, en/index.html and ru/index.html). The only other script on them is
   /theme.js, the dark and light button; the two do not call each other. A switch of look changes the folder in the
   pictures' addresses (src and data-phone) and this file reads them again at each turn, so the carousel works in both looks.
   Without this file the page still reads well: the front window and the phone show, the rest of the page is plain HTML.

   The list of the app's pages lives in the markup, once per page: the .car-item windows (data-key, data-phone and
   the picture) and the buttons in .dots (data-tab = the same key). This file reads them; it holds no list.
   It turns the carousel by the arrows, a press on a window at the side, a page's button, or the left and right arrow
   keys while the focus is inside the carousel. The phone follows the window in front: its picture slides the same way as
   the windows. Nothing here depends on the system's reduced-motion setting. */
(function () {
    'use strict';
    var tour = document.getElementById('tour');
    if (!tour) return;
    var items = Array.prototype.slice.call(tour.querySelectorAll('.car-item'));
    var buttons = Array.prototype.slice.call(tour.querySelectorAll('.dots button'));
    var phone = tour.querySelector('.car-phone img');
    var controls = tour.querySelector('.car-ctl');
    var n = items.length;
    if (n < 2) return;
    var keys = items.map(function (el) { return el.getAttribute('data-key'); });
    var at = Math.max(0, keys.indexOf(tour.getAttribute('data-tab')));
    var SLIDE_MS = 650;   // the same time as --turn in entry.css, so the phone's picture and the windows move together
    var slide = null;     // the running slide of the phone's picture: the picture that leaves, and the two animations

    function endSlide() {
        if (!slide) return;
        slide.anims.forEach(function (a) { a.cancel(); });
        if (slide.old.parentNode) slide.old.parentNode.removeChild(slide.old);
        slide = null;
    }
    // The old picture slides out to one side and the new one in from the other, inside the phone's screen. dir is 1 when
    // the new front window comes from the right, -1 from the left. Animations made by script are not cut by the
    // reduced-motion rule in entry.css.
    function slidePhone(src, alt, dir) {
        var old = phone.cloneNode(false), ease = { duration: SLIDE_MS, easing: 'cubic-bezier(.3, .7, .2, 1)' };
        old.className = 'leaving';
        old.alt = '';
        old.setAttribute('aria-hidden', 'true');
        phone.parentNode.appendChild(old);
        phone.src = src;
        phone.alt = alt;
        // the old picture holds its last place, out of sight, until it is removed (fill), so it never shows again for a frame
        var out = old.animate([{ transform: 'none' }, { transform: 'translateX(' + (-dir * 100) + '%)' }],
            { duration: ease.duration, easing: ease.easing, fill: 'forwards' });
        var inn = phone.animate([{ transform: 'translateX(' + (dir * 100) + '%)' }, { transform: 'none' }], ease);
        var cur = slide = { old: old, anims: [out, inn] };
        out.onfinish = function () { if (slide === cur) endSlide(); };
    }

    function place(dir) {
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
                if (dir && phone.animate && phone.offsetParent !== null) slidePhone(src, alt, dir);
                else { phone.src = src; phone.alt = alt; }
            }
        }
    }
    function go(next) {
        var to = (next % n + n) % n, d = ((to - at) % n + n) % n;
        at = to;
        place(d <= n / 2 ? 1 : -1);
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
