/* The carousel at the top of the entry pages (index.html and en/index.html). It is the only script on them.
   Without it the page still reads well: the front window and the phone show, the rest of the page is plain HTML.

   The list of the app's pages lives in the markup, once per page: the .car-item windows (data-key, data-phone and
   the picture) and the buttons in .dots (data-tab = the same key). This file reads them; it holds no list.
   It turns the carousel by the arrows, a press on a window at the side, a page's button, or the left and right arrow
   keys while the focus is inside the carousel. The phone follows the window in front. Nothing here depends on the
   system's reduced-motion setting. */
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

    function place() {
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
            phone.src = front.getAttribute('data-phone');
            phone.alt = shot ? shot.alt : '';
        }
    }
    function go(next) { at = (next % n + n) % n; place(); }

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
