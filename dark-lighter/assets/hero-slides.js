/* AeroAssist home hero: picture slider (v5.0). Markup: tools/hero_slides.py, styles: assets/hero-slides.css.
   Advances every 7 s; pauses on the pause button, while the tab is hidden, while the hero is off screen,
   and while a pointer or keyboard focus is on the controls. No autoplay for visitors who ask for reduced motion. */
(function () {
  'use strict';
  var root = document.getElementById('hs');
  if (!root) return;
  var hero = root.closest('.aa-hero') || root.parentNode;
  var slides = [].slice.call(root.querySelectorAll('.hs-slide'));
  var caps = [].slice.call(hero.querySelectorAll('.hs-cap'));
  var dots = [].slice.call(hero.querySelectorAll('.hs-dot'));
  var playBtn = hero.querySelector('.hs-play');
  var bar = hero.querySelector('.hs-bar');
  var n = slides.length;
  if (n < 2) return;

  var DUR = 7000;
  var REDUCE = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cur = 0, t0 = 0, elapsed = 0, raf = 0;
  var userPaused = REDUCE, hidden = false, offscreen = false, holding = false;

  function load(i) {
    var s = slides[(i + n) % n];
    s.querySelectorAll('img').forEach(function (im) { if (im.loading === 'lazy') im.loading = 'eager'; });
  }
  function setPhotoMode() { hero.classList.toggle('is-photo', slides[cur].classList.contains('hs-photo')); }

  function show(i, manual) {
    i = (i + n) % n;
    if (i === cur) return;
    load(i); load(i + 1);
    slides[cur].classList.remove('is-on'); slides[cur].setAttribute('aria-hidden', 'true');
    caps[cur].classList.remove('is-on'); caps[cur].setAttribute('hidden', '');
    slides[i].classList.add('is-on'); slides[i].removeAttribute('aria-hidden');
    caps[i].classList.add('is-on'); caps[i].removeAttribute('hidden');
    dots.forEach(function (d, k) {
      d.classList.toggle('is-on', k === i);
      d.classList.toggle('is-done', k < i);
      if (k === i) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
      d.style.removeProperty('--p');
    });
    cur = i; elapsed = 0; t0 = performance.now();
    setPhotoMode();
    var wrap = hero.querySelector('.hs-caps');
    if (wrap) wrap.setAttribute('aria-live', manual ? 'polite' : 'off');
  }

  function running() { return !userPaused && !hidden && !offscreen && !holding; }
  function tick(now) {
    raf = 0;
    if (!running()) return;
    elapsed += now - t0; t0 = now;
    var p = Math.min(elapsed / DUR, 1);
    if (dots[cur]) dots[cur].style.setProperty('--p', p.toFixed(4));
    if (p >= 1) show(cur + 1, false);
    raf = requestAnimationFrame(tick);
  }
  function kick() { if (!raf && running()) { t0 = performance.now(); raf = requestAnimationFrame(tick); } }

  function setPaused(v) {
    userPaused = v;
    if (playBtn) {
      playBtn.setAttribute('aria-pressed', v ? 'true' : 'false');
      playBtn.setAttribute('aria-label', v ? 'Play the slideshow' : 'Pause the slideshow');
    }
    kick();
  }

  dots.forEach(function (d, k) { d.addEventListener('click', function () { show(k, true); kick(); }); });
  var prev = hero.querySelector('.hs-prev'), next = hero.querySelector('.hs-next');
  if (prev) prev.addEventListener('click', function () { show(cur - 1, true); kick(); });
  if (next) next.addEventListener('click', function () { show(cur + 1, true); kick(); });
  if (playBtn) playBtn.addEventListener('click', function () { setPaused(!userPaused); });

  if (bar) {
    bar.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { holding = true; } });
    bar.addEventListener('pointerleave', function () { holding = false; kick(); });
    bar.addEventListener('focusin', function () { holding = true; });
    bar.addEventListener('focusout', function (e) { if (!bar.contains(e.relatedTarget)) { holding = false; kick(); } });
    bar.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { show(cur + 1, true); e.preventDefault(); }
      else if (e.key === 'ArrowLeft') { show(cur - 1, true); e.preventDefault(); }
    });
  }

  /* swipe on phones and tablets */
  var sx = null, sy = 0;
  hero.addEventListener('touchstart', function (e) {
    if (e.target.closest('a,button')) { sx = null; return; }
    sx = e.touches[0].clientX; sy = e.touches[0].clientY;
  }, { passive: true });
  hero.addEventListener('touchend', function (e) {
    if (sx === null) return;
    var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) { show(cur + (dx < 0 ? 1 : -1), true); kick(); }
    sx = null;
  }, { passive: true });

  document.addEventListener('visibilitychange', function () { hidden = document.hidden; kick(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { offscreen = !es[0].isIntersecting; kick(); }, { threshold: 0.05 }).observe(hero);
  }

  setPhotoMode();
  setPaused(userPaused);
  /* fetch the second picture once the page has settled, so the first change never shows an empty frame */
  if (document.readyState === 'complete') load(1); else window.addEventListener('load', function () { load(1); });
})();
