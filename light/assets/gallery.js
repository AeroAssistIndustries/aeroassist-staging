/* Gallery page: row arrows, rows/grid switch, full-screen viewer */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var gl = $('.gl'), gx = $('.gx'); if (!gl || !gx) return;
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches, how = calm ? 'auto' : 'smooth';

  /* rows */
  $$('.gl-g').forEach(function (g) {
    var row = $('.gl-row', g), A = $$('.gl-a', g), q = 0;
    function mark() { q = 0; var m = row.scrollWidth - row.clientWidth; A[0].disabled = row.scrollLeft < 4; A[1].disabled = row.scrollLeft > m - 4; }
    function soon() { if (!q) q = requestAnimationFrame(mark); }
    function step(d) { row.scrollBy({ left: d * Math.max(260, row.clientWidth * .78), behavior: how }); }
    A.forEach(function (b) { b.addEventListener('click', function () { step(+b.getAttribute('data-d')); }); });
    row.addEventListener('scroll', soon, { passive: true }); window.addEventListener('resize', soon, { passive: true }); mark();
    row.addEventListener('keydown', function (e) { if (e.target !== row || gl.getAttribute('data-view') !== 'rows') return; if (e.key === 'ArrowRight') { e.preventDefault(); step(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); } });
    g._mark = soon;
  });

  /* the jump bar keeps the set on screen in view */
  var sn = $('.aa-subnav'), was = null;
  if (sn && window.MutationObserver) new MutationObserver(function () { var a = $('a.on', sn); if (!a || a === was) return; was = a; if (sn.scrollWidth > sn.clientWidth) sn.scrollTo({ left: a.offsetLeft - sn.offsetLeft - sn.clientWidth / 2 + a.offsetWidth / 2 }); }).observe(sn, { attributes: true, subtree: true, attributeFilter: ['class'] });

  /* rows or everything at once: the group being looked at stays where it is */
  $$('[data-gl-view]').forEach(function (b) {
    b.addEventListener('click', function () {
      gl.setAttribute('data-view', b.getAttribute('data-gl-view')); $$('[data-gl-view]').forEach(function (c) { c.setAttribute('aria-pressed', c === b ? 'true' : 'false'); });
      $$('.gl-g').forEach(function (g) { $('.gl-row', g).scrollLeft = 0; g._mark(); }); window.dispatchEvent(new Event('resize'));
    });
  });

  /* viewer */
  function list() { return $$('.gl-p[data-full]').map(function (b) {
    var i = $('img', b), h = b.closest('.gl-g').querySelector('h2').textContent;
    return { b: b, id: b.getAttribute('data-id') || '', priv: b.hasAttribute('data-priv'), full: b.getAttribute('data-full'), set: b.getAttribute('data-set') || '', cap: b.getAttribute('data-cap'), credit: b.getAttribute('data-credit') || '', alt: i.alt, thumb: i.getAttribute('src').replace(/-1600\.webp/, '-900.webp'), w: +i.getAttribute('width'), h: +i.getAttribute('height'), g: h };
  }); }
  var P = list();
  var st = $('.gx-st', gx), th = $('.gx-th', gx), cap = $('.gx-c', gx), ttl = $('.gx-t', gx), num = $('.gx-n', gx), zb = $('.gx-f', gx), lb = $('.gx-l', gx), db = $('.gx-d', gx), N = $$('.gx-nav', gx), S = [], T = [], at = -1, built = false, pushed = false, lock = 0;
  function build() {
    if (built) return; built = true;
    P.forEach(function (p, k) {
      var f = document.createElement('figure'), i = document.createElement('img'); f.className = 'gx-s'; i.alt = p.alt; i.width = p.w; i.height = p.h; i.decoding = 'async'; f.appendChild(i); st.appendChild(f); S.push(i);
      var b = document.createElement('button'), t = document.createElement('img'); b.type = 'button'; b.tabIndex = -1; t.loading = 'lazy'; t.decoding = 'async'; t.alt = ''; t.setAttribute('data-src', p.thumb); b.appendChild(t); b.addEventListener('click', function () { go(k); }); th.appendChild(b); T.push(b);
    });
  }
  function fill(k, on) {
    var i = S[k], p = P[k]; if (!i) return;
    if (on && !i._on) { i._on = 1; i.style.backgroundImage = 'url("' + p.thumb + '")'; if (p.set) { i.sizes = '100vw'; i.srcset = p.set; } i.src = p.full; }
    else if (!on && i._on) { i._on = 0; i.style.backgroundImage = ''; i.removeAttribute('srcset'); i.removeAttribute('src'); }      /* pictures left behind give their memory back */
  }
  function show(k) {
    if (k === at) return; at = k; var p = P[k];
    P.forEach(function (_, j) { var d = Math.abs(j - k); if (d <= 1) fill(j, true); else if (d > 3) fill(j, false); });
    ttl.textContent = p.g; num.textContent = (k + 1) + ' / ' + P.length; cap.textContent = p.cap; var q = document.createElement('i'); q.textContent = p.g; cap.insertBefore(q, cap.firstChild); if (p.credit) { var s = document.createElement('small'); s.textContent = p.credit; cap.appendChild(s); }
    try { history.replaceState(history.state, '', location.pathname + location.search + (p.id ? '#' + p.id : '')); } catch (e) {}      /* the address always names the picture on screen */
    lb.hidden = db.hidden = p.priv; say(lb, ''); say(db, ''); N[0].disabled = k === 0; N[1].disabled = k === P.length - 1;
    T.forEach(function (b, j) { b.classList.toggle('on', j === k); if (Math.abs(j - k) < 16) { var t = b.firstChild; if (!t.src) t.src = t.getAttribute('data-src'); } });
    th.scrollTo({ left: T[k].offsetLeft - th.clientWidth / 2 + T[k].offsetWidth / 2 });
  }
  function go(k, now) {
    k = Math.max(0, Math.min(P.length - 1, k)); zoom(false); var far = Math.abs(k - at) > 1; lock = Date.now() + (now || far || calm ? 80 : 500); show(k);
    st.scrollTo({ left: k * st.clientWidth, behavior: now || far ? 'auto' : how });
  }
  st.addEventListener('scroll', function () { if (gx.classList.contains('z') || Date.now() < lock) return; show(Math.max(0, Math.min(P.length - 1, Math.round(st.scrollLeft / st.clientWidth)))); }, { passive: true });
  function zoom(on, e) {
    var i = S[at]; if (!i || on === gx.classList.contains('z')) return;
    var r = i.getBoundingClientRect(), x = e ? (e.clientX - r.left) / r.width : .5, y = e ? (e.clientY - r.top) / r.height : .5, f = i.parentNode;
    gx.classList.toggle('z', on); zb.setAttribute('aria-pressed', on ? 'true' : 'false'); S.forEach(function (q) { q.style.width = q.style.height = ''; });
    if (on) {   /* one picture dot per screen dot, and never smaller than twice the fitted size */
      var w = Math.max(P[at].w / (window.devicePixelRatio || 1), Math.min(r.width * 2, P[at].w)); i.sizes = Math.round(w) + 'px'; i.style.width = w + 'px'; i.style.height = w * P[at].h / P[at].w + 'px';
      f.scrollLeft = x * w - f.clientWidth / 2; f.scrollTop = y * w * P[at].h / P[at].w - f.clientHeight / 2;
    } else { f.scrollLeft = f.scrollTop = 0; if (P[at].set) i.sizes = '100vw'; st.scrollLeft = at * st.clientWidth; }
  }
  st.addEventListener('click', function (e) { if (e.target.tagName === 'IMG') zoom(!gx.classList.contains('z'), e); else if (!gx.classList.contains('z')) close(); });
  zb.addEventListener('click', function () { zoom(!gx.classList.contains('z')); });
  N[0].addEventListener('click', function () { go(at - 1); }); N[1].addEventListener('click', function () { go(at + 1); }); $('.gx-x', gx).addEventListener('click', close);
  /* every picture has its own address, and can be passed on or kept */
  var touch = window.matchMedia && matchMedia('(hover:none) and (pointer:coarse)').matches, LINK = touch && navigator.share ? 'Share' : 'Copy link', tm = {};
  function say(b, t) { var s = $('span', b), base = b === lb ? LINK : 'Save'; clearTimeout(tm[base]); s.textContent = t || base; b.classList.toggle('on', !!t); if (t && t !== 'Saving') tm[base] = setTimeout(function () { say(b, ''); }, 2200); }
  function link(k) { return location.origin + (/^\/(gallery|pics)\/?$/.test(location.pathname) ? '/pics/' : location.pathname) + '#' + P[k].id; }
  function name(p) { return 'AeroAssist ' + (p.g + ' ' + p.cap).replace(/\u00d7/g, 'x').replace(/[^\w .()-]+/g, '').replace(/ +/g, ' ') + (p.credit ? ' (photo OWS Photography CC BY 4.0)' : '') + '.jpg'; }
  function copy(u) {
    function old() { var t = document.createElement('textarea'); t.value = u; t.style.cssText = 'position:fixed;opacity:0'; gx.appendChild(t); t.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) {} gx.removeChild(t); say(lb, ok ? 'Copied' : 'Not copied'); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u).then(function () { say(lb, 'Copied'); }, old); else old();
  }
  lb.setAttribute('aria-label', LINK === 'Share' ? 'Share the link to this picture' : 'Copy the link to this picture');
  lb.addEventListener('click', function () {
    var p = P[at], u = link(at); if (LINK !== 'Share') return copy(u);
    navigator.share({ title: 'AeroAssist: ' + p.g + ', ' + p.cap, url: u }).catch(function (e) { if (e.name !== 'AbortError') copy(u); });
  });
  db.addEventListener('click', function () {      /* the full-size file, as a JPEG that opens everywhere */
    var p = P[at]; if (db._busy) return; db._busy = 1; say(db, 'Saving');
    var i = new Image(); i.onerror = function () { db._busy = 0; say(db, 'Not saved'); };
    i.onload = function () {
      var c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; c.getContext('2d').drawImage(i, 0, 0);
      c.toBlob(function (b) {
        c.width = c.height = 1; db._busy = 0; if (!b) return say(db, 'Not saved'); var f = null, n = name(p);
        function down() { var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = n; gx.appendChild(a); a.click(); gx.removeChild(a); setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000); say(db, 'Saved'); }
        try { f = touch && new File([b], n, { type: 'image/jpeg' }); } catch (e) {}
        if (f && navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f] }).then(function () { say(db, 'Saved'); }, function (e) { if (e.name === 'AbortError') say(db, ''); else down(); }); else down();
      }, 'image/jpeg', .95);
    };
    i.src = p.full;
  });
  function bare() { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} }
  function find() { var h = ''; try { h = decodeURIComponent(location.hash.slice(1)); } catch (e) {} for (var k = 0; k < P.length; k++) if (h && P[k].id === h) return k; return -1; }
  function open(k, direct) {
    build(); if (gx.showModal) gx.showModal(); else gx.setAttribute('open', ''); document.documentElement.classList.add('gx-on'); at = -1;
    if (direct) pushed = false; else try { history.pushState({ gx: 1 }, ''); pushed = true; } catch (e) { pushed = false; }      /* the phone's Back button closes the picture, not the page */
    go(k, true); st.focus({ preventScroll: true });
  }
  function done() {
    if (!gx.open && !gx.hasAttribute('open')) return; zoom(false); if (gx.close) gx.close(); else gx.removeAttribute('open'); document.documentElement.classList.remove('gx-on');
    var b = P[at] && P[at].b; P.forEach(function (_, j) { fill(j, false); }); if (b) { b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } at = -1;
  }
  function close() { if (pushed) { pushed = false; history.back(); setTimeout(done, 120); } else { bare(); done(); } }
  window.addEventListener('popstate', function () { if (find() >= 0) return; pushed = false; done(); });
  window.addEventListener('hashchange', function () { var k = find(); if (k < 0) return; if (at < 0) open(k, true); else if (k !== at) go(k, true); });
  gx.addEventListener('cancel', function (e) { e.preventDefault(); if (gx.classList.contains('z')) zoom(false); else close(); });
  gx.addEventListener('keydown', function (e) {
    if (gx.classList.contains('z') && /^Arrow/.test(e.key)) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); go(at + 1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); go(at - 1); } else if (e.key === 'Home') { e.preventDefault(); go(0); } else if (e.key === 'End') { e.preventDefault(); go(P.length - 1); }
  });
  window.addEventListener('resize', function () { if (at >= 0) { zoom(false); lock = Date.now() + 200; st.scrollLeft = at * st.clientWidth; } }, { passive: true });
  function hook() { P.forEach(function (p) { if (p.b._gx) return; p.b._gx = 1; p.b.addEventListener('click', function () { for (var k = 0; k < P.length; k++) if (P[k].b === p.b) return open(k); }); }); }
  hook();
  if (find() >= 0) open(find(), true);      /* a link to one picture opens on that picture */

  /* the engineering set: opens with an access code; the pictures come from the server one by one, only after sign-in */
  var gp = $('.gp'), ax = '/wp-admin/admin-ajax.php?action=aae&op=';
  if (gp && window.fetch) (function () {
    var f = $('.gp-f', gp), o = $('.gp-set', gp), row = $('.gl-row', gp), non = '', open_ = false;
    function esc(t) { var d = document.createElement('i'); d.textContent = t; return d.innerHTML.replace(/"/g, '&quot;'); }
    function call(op, d) { var b = null; if (d) { b = new URLSearchParams(); Object.keys(d).forEach(function (k) { b.append(k, d[k]); }); } return fetch(ax + op, { method: d ? 'POST' : 'GET', credentials: 'same-origin', cache: 'no-store', headers: d ? { 'X-AAE': '1' } : {}, body: b }).then(function (r) { return r.json(); }); }
    function msg(w, t, bad) { var m = $('.gp-m', w); m.textContent = t || ''; m.classList.toggle('bad', !!bad); }
    function draw(d) {
      if (!d || d.in === undefined) return; gp.hidden = false; if (sn && !gp._l) { var a = document.createElement('a'), e_ = $('a[href="#engine"]', sn); a.href = '#engineering'; a.textContent = 'Engineering'; a.className = 'lkd'; gp._l = a; sn.insertBefore(a, e_ ? e_.nextSibling : null); } gp.classList.toggle('open', d.in); f.hidden = d.in && !!d.admin; $('.gp-ask', f).hidden = d.in; $('.gp-out', f).hidden = !d.in || !!d.admin; o.hidden = !d.admin; row.hidden = !d.in; var cnt = $('.gl-ctl span', gp); $('.gp-m', f).hidden = d.in;
      if (d.admin) { non = d.nonce; $('.gp-now', o).textContent = d.set ? 'You are signed in as the owner. Visitors open this set with the access code.' : 'You are signed in as the owner. No code is set yet, so only you can see these pictures.'; $('.gp-off', o).hidden = !d.set; $('button[type=submit]', o).textContent = d.set ? 'Change code' : 'Set code'; if (d.msg) msg(o, d.msg); }
      if (d.in && !open_) {
        open_ = true; cnt.textContent = d.list.length + ' pictures'; row.innerHTML = d.list.map(function (p, i) { var u = ax + 'img&i=' + i; return '<figure style="--r:' + (p.w / p.h).toFixed(4) + '"><button type="button" class="gl-p" data-priv data-full="' + u + '" data-cap="' + esc(p.t) + '" data-credit="' + esc(p.c) + '" aria-label="Open full screen: ' + esc(p.t) + '"><img loading="lazy" decoding="async" src="' + u + '&s=s" width="' + p.w + '" height="' + p.h + '" alt="' + esc(p.t) + '"></button><figcaption>' + esc(p.t) + '</figcaption></figure>'; }).join('');
      } else if (!d.in && open_) { open_ = false; row.innerHTML = ''; cnt.textContent = ''; } else return;
      if (at >= 0) close(); P = list(); built = false; S = []; T = []; st.innerHTML = th.innerHTML = ''; hook(); if (gp._mark) gp._mark();
    }
    f.addEventListener('submit', function (e) { e.preventDefault(); var i = $('input', f); if (!i.value) { i.focus(); return; } msg(f, 'Opening'); call('in', { code: i.value }).then(function (d) { if (d.err) { msg(f, d.err, true); i.select(); } else { i.value = ''; msg(f, ''); draw(d); } }, function () { msg(f, 'No connection. Please try again.', true); }); });
    $('.gp-out', f).addEventListener('click', function () { call('out', {}).then(draw); });
    o.addEventListener('submit', function (e) { e.preventDefault(); var i = $('input', o); if (!i.value) { i.focus(); return; } call('set', { code: i.value, nonce: non }).then(function (d) { if (d.err) msg(o, d.err, true); else { i.value = ''; draw(d); } }, function () { msg(o, 'No connection. Please try again.', true); }); });
    $('.gp-off', o).addEventListener('click', function () { call('set', { code: '', nonce: non }).then(draw); });
    call('state').then(draw, function () {});
  })();
})();
