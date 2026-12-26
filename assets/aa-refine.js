/* AeroAssist — refinement layer (plugin 1.24.0): console guide and phone tabs, plan summary, aircraft compare, film player.
   Each part only runs on the page that has its markup. Nothing here loads from another server. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var el = function (tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  var store = { get: function (k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
                set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
                del: function (k) { try { localStorage.removeItem(k); } catch (e) {} } };
  var url = function (page) { return (window.AA_URL && window.AA_URL[page]) || page; };
  var txt = function (id) { var e = document.getElementById(id); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; };

  /* the sticky header's height, for anything that pins under it */
  function stick() {
    var h = 0; $$('.site-head,.aa-subnav,header.head').forEach(function (e) { var r = e.getBoundingClientRect(); if (getComputedStyle(e).position !== 'static' && r.height < 140) h = Math.max(h, r.bottom); });
    document.documentElement.style.setProperty('--aa-stick', Math.max(0, Math.round(h)) + 'px');
  }

  /* ---------------- 1. console: three-step guide, mission button up top, tabs on a phone ---------------- */
  function consoleGuide() {
    var con = $('.console'); if (!con || $('.cg', con)) return;
    var top = $('.con-top', con), demo = $('.demo-strip', con);
    var cg = el('div', 'cg');
    cg.appendChild(el('ol', 'cg-steps',
      '<li data-s="1"><i>1</i><span><b>Pick a call</b><em>From the queue or the map</em></span></li>' +
      '<li data-s="2"><i>2</i><span><b>Launch</b><em>Send the nearest ready aircraft</em></span></li>' +
      '<li data-s="3"><i>3</i><span><b>Direct<span class="lg"> the aircraft</span></b><em>Camera, payload and flight</em></span></li>'));
    if (demo) cg.appendChild(demo);
    top.parentNode.insertBefore(cg, top.nextSibling);
    var b = $('#demoBtn'); if (b && /demo mission/i.test(b.textContent)) b.textContent = '\u25B6 Watch a mission';

    var deck = $('.con-col.r .deck', con);
    if (deck) deck.parentNode.insertBefore(el('p', 'deck-hint', 'These controls come alive once an aircraft is flying. Pick a call and launch, or watch a mission.'), deck);

    var tabs = el('div', 'cg-tabs'); tabs.setAttribute('role', 'tablist');
    [['calls', 'Calls'], ['map', 'Map'], ['air', 'Aircraft']].forEach(function (t) {
      var x = el('button', '', t[1]); x.type = 'button'; x.setAttribute('role', 'tab'); x.dataset.tab = t[0];
      x.addEventListener('click', function () { setTab(t[0]); }); tabs.appendChild(x);
    });
    cg.parentNode.insertBefore(tabs, cg.nextSibling);
    function setTab(t) { con.setAttribute('data-tab', t); $$('button', tabs).forEach(function (x) { x.setAttribute('aria-selected', x.dataset.tab === t ? 'true' : 'false'); }); }
    setTab('map');
    var last = con.getAttribute('data-step');
    new MutationObserver(function () {
      var s = con.getAttribute('data-step'); if (s === last) return; last = s;
      setTab(s === '1' ? 'calls' : s === '2' ? 'map' : 'air');
    }).observe(con, { attributes: true, attributeFilter: ['data-step'] });
  }

  /* ---------------- 2. plan summary: readiness, coverage and sizing in one place, carried into the briefing form ---------------- */
  function planSummary() {
    var prog = $('#program .wrap'); if (!prog || !$('#cDocks') || !$('#eStations') || $('.aa-plan')) return;
    var box = el('div', 'aa-plan rise seen');
    box.innerHTML =
      '<div class="aa-plan-h"><b>Your plan so far</b><span>Updates as you move the sliders</span></div>' +
      '<div class="aa-plan-g">' +
        '<div class="aa-plan-c"><h4>Readiness</h4><div class="big" data-p="ready"></div><dl data-p="readyL"></dl></div>' +
        '<div class="aa-plan-c"><h4>Coverage</h4><div class="big" data-p="cover"></div><dl data-p="coverL"></dl></div>' +
        '<div class="aa-plan-c"><h4>Deployment</h4><div class="big" data-p="tier"></div><dl data-p="tierL"></dl></div>' +
      '</div>' +
      '<div class="aa-plan-f"><p>Send these numbers with your briefing request and we start from your plan instead of a blank page.</p>' +
        '<a class="btn btn-primary" data-p="send" href="' + url('https://aeroassist.us/contact/') + '">Send plan with a briefing request</a>' +
        '<button class="btn btn-line" type="button" data-p="copy">Copy summary</button></div>';
    prog.appendChild(box);
    var q = function (k) { return $('[data-p="' + k + '"]', box); };
    var dl = function (rows) { return rows.map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>'; }).join(''); };
    function read() {
      var plat = ($('#segPlat .on') || {}).textContent || '';
      return {
        ready: txt('rScore') + ' of 8', stage: txt('rStage').replace(/^STAGE \d+\s*·\s*/i, ''),
        plat: plat.trim(), docks: txt('oDocks'), radius: txt('oRadius'), area: txt('oSector'),
        cover: txt('pCover'), avg: txt('pTime'), worst: txt('pWorst'), fleet: txt('pFleet'),
        sites: txt('oStations'), hours: txt('oHours'), calls: txt('oECalls'), terrain: txt('oTerrain'),
        rPlat: txt('rPlat'), rAir: txt('rAir'), rDocks: txt('rDocks'), rFlights: txt('rFlights'), rSeats: txt('rSeats'), tier: txt('rTier')
      };
    }
    function text(p) {
      return 'My plan from the AeroAssist planner\n' +
        '- Readiness: ' + p.ready + ' (' + p.stage.toLowerCase() + ')\n' +
        '- Coverage: ' + p.docks + ' dock stations, ' + p.radius + ' radius over ' + p.area + ' with ' + p.plat + '; ' + p.cover + ' covered, ' + p.avg + ' average to a call, ' + p.worst + ' worst case\n' +
        '- Deployment: ' + p.sites + ' sites, ' + p.hours + ' a day, ' + p.calls + ' eligible calls a day, ' + p.terrain.toLowerCase() + ' area; ' + p.rAir + ' aircraft (' + p.rPlat + '), ' + p.rDocks + ' docks, ' + p.rSeats + ' operator seat(s); suggested tier: ' + p.tier;
    }
    function paint() {
      var p = read();
      q('ready').textContent = p.ready; q('readyL').innerHTML = dl([['Stage', p.stage.charAt(0) + p.stage.slice(1).toLowerCase()]]);
      q('cover').textContent = p.cover + ' covered';
      q('coverL').innerHTML = dl([['Dock stations', p.docks], ['Response radius', p.radius], ['Average to a call', p.avg], ['Worst case', p.worst]]);
      q('tier').textContent = p.tier;
      q('tierL').innerHTML = dl([['Aircraft', p.rAir + ' × ' + p.rPlat], ['Docks', p.rDocks], ['Flights a day', p.rFlights], ['Operator seats', p.rSeats]]);
      return p;
    }
    var t; var later = function () { clearTimeout(t); t = setTimeout(paint, 60); };
    $$('#ready input,#coverage input,#program input').forEach(function (i) { i.addEventListener('input', later); i.addEventListener('change', later); });
    $$('#segPlat button,#segPlat [role=tab],#segPlat span,#segPlat div').forEach(function (b) { b.addEventListener('click', later); });
    /* the dock count chosen on the coverage map becomes the starting number of sites, until the visitor sets their own */
    var touched = false, st = $('#eStations'), cd = $('#cDocks');
    st.addEventListener('input', function (e) { if (e.isTrusted) touched = true; });
    cd.addEventListener('input', function () {
      if (touched) return; var v = Math.max(+st.min || 1, Math.min(+st.max || 99, +cd.value)); if (String(v) === st.value) return;
      st.value = v; st.dispatchEvent(new Event('input', { bubbles: true }));
    });
    q('send').addEventListener('click', function () { store.set('aa_attach', { kind: 'plan', label: 'Your deployment plan', text: text(read()), t: Date.now() }); });
    q('copy').addEventListener('click', function () {
      var s = text(read()), b = this, done = function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy summary'; }, 1600); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(s).then(done, function () {}); else { var ta = el('textarea'); ta.value = s; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(); } catch (e) {} ta.remove(); }
    });
    paint(); setTimeout(paint, 600);
  }

  /* the briefing form picks up whatever was attached on the way here (kept for a day) */
  function attachToForm() {
    var f = $('#cform'); if (!f) return; var ta = $('textarea', f); if (!ta) return;
    var a = store.get('aa_attach'); if (!a || !a.text || Date.now() - a.t > 864e5) { store.del('aa_attach'); return; }
    if (ta.value.trim()) return;
    ta.value = a.text + '\n\n'; ta.rows = Math.max(ta.rows || 4, 9);
    var note = el('div', 'aa-attached', '<span><b>' + a.label + ' is attached.</b> It is in the message below; edit it however you like.</span>');
    var rm = el('button', '', 'Remove'); rm.type = 'button';
    rm.addEventListener('click', function () { if (ta.value.indexOf(a.text) === 0) ta.value = ta.value.slice(a.text.length).replace(/^\s+/, ''); store.del('aa_attach'); note.remove(); });
    note.appendChild(rm); f.insertBefore(note, f.firstChild);
    f.addEventListener('submit', function () { store.del('aa_attach'); });
  }

  /* ---------------- 3. aircraft compare: pick any two or three of the five, see only what differs, no sideways scrolling ---------------- */
  function compare() {
    var sec = $('#compare'); if (!sec || $('.aa-cmp', sec)) return;
    var tables = $$('.pp-cmp table', sec); if (!tables.length) return;
    var models = [], rows = [], data = {};
    var norm = function (s) { return s.replace(/\s*\((EST\.|TARGET)\)/i, '').replace(/^MOTORS AND PROPS$/i, 'PROPS').trim().toUpperCase(); };
    tables.forEach(function (t, ti) {
      var heads = $$('thead th', t).slice(1).map(function (h) { return h.textContent.trim(); });
      heads.forEach(function (m) { models.push(m); data[m] = { _dev: ti > 0 }; });
      $$('tbody tr', t).forEach(function (tr) {
        var k = norm($('th', tr).textContent); if (rows.indexOf(k) < 0) rows.push(k);
        $$('td', tr).forEach(function (td, i) { data[heads[i]][k] = td.textContent.trim(); });
      });
    });
    var order = ['PRICE', 'ROLE', 'CLASS', 'BEST FOR', 'ENDURANCE', 'POWER', 'FUEL', 'MOTOR TO MOTOR', 'ACROSS THE PROPS', 'PROPS', 'WEIGHT', 'FAA WEIGHT', 'NDAA §848', 'BUILT IN'];
    rows.sort(function (a, b) { var x = order.indexOf(a), y = order.indexOf(b); return (x < 0 ? 99 : x) - (y < 0 ? 99 : y); });
    models.forEach(function (m) { if (data[m]._dev) { if (!data[m].PRICE) data[m].PRICE = 'In development'; if (!data[m].CLASS) data[m].CLASS = 'Hybrid octocopter'; if (!data[m]['NDAA §848']) data[m]['NDAA §848'] = 'Yes'; } });
    var label = { 'ENDURANCE': 'Endurance', 'WEIGHT': 'Weight', 'PROPS': 'Motors and props' };
    var nice = function (k) { return label[k] || (k.charAt(0) + k.slice(1).toLowerCase()).replace('Faa', 'FAA').replace('Ndaa', 'NDAA'); };

    var picked = store.get('aa_cmp'); if (!picked || !picked.length || picked.some(function (m) { return models.indexOf(m) < 0; })) picked = models.slice(0, 3);
    var wrap = el('div', 'aa-cmp rise seen');
    var bar = el('div', 'aa-cmp-bar'), pick = el('div', 'aa-cmp-pick', '<span>Compare</span>');
    models.forEach(function (m) {
      var b = el('button', '', m + '<small>' + (data[m]._dev ? 'In development' : (data[m].ROLE || '').split('·')[0].trim()) + '</small>'); b.type = 'button'; b.dataset.m = m;
      b.addEventListener('click', function () {
        var i = picked.indexOf(m);
        if (i >= 0) { if (picked.length > 2) picked.splice(i, 1); } else { picked.push(m); if (picked.length > 3) picked.shift(); }
        picked.sort(function (a, c) { return models.indexOf(a) - models.indexOf(c); }); store.set('aa_cmp', picked); draw();
      });
      pick.appendChild(b);
    });
    var diff = el('label', 'aa-cmp-diff', '<input type="checkbox"> Show only what differs');
    bar.appendChild(pick); bar.appendChild(diff); wrap.appendChild(bar);
    var table = el('table'); wrap.appendChild(table);
    $('input', diff).addEventListener('change', function () { wrap.classList.toggle('diff', this.checked); });
    function draw() {
      $$('button', pick).forEach(function (b) { b.setAttribute('aria-pressed', picked.indexOf(b.dataset.m) >= 0 ? 'true' : 'false'); });
      wrap.style.setProperty('--n', picked.length);
      var h = '<thead><tr><th></th>' + picked.map(function (m) { return '<th scope="col">' + m + '<small>' + (data[m]._dev ? 'In development' : data[m].PRICE || '') + '</small></th>'; }).join('') + '</tr></thead><tbody>';
      rows.forEach(function (k) {
        var vals = picked.map(function (m) { return data[m][k] || ''; });
        var same = vals.every(function (v) { return v === vals[0]; });
        if (vals.every(function (v) { return !v; })) return;
        h += '<tr' + (same ? ' class="same"' : '') + '><th scope="row">' + nice(k) + '</th>' + vals.map(function (v) { return v ? '<td>' + v + '</td>' : '<td class="na">\u2014</td>'; }).join('') + '</tr>';
      });
      h += '</tbody><tfoot><tr><td></td>' + picked.map(function (m) {
        return '<td>' + (data[m]._dev ? '<a class="btn btn-line" href="' + url('https://aeroassist.us/contact/') + '" data-ask="' + m + '">Ask<span class="lg"> about the ' + m + '</span></a>'
                                      : '<a class="btn btn-primary" href="#' + m.toLowerCase() + '"><span class="lg">See the </span>' + m + '</a>') + '</td>';
      }).join('') + '</tr></tfoot>';
      table.innerHTML = h;
      $$('[data-ask]', table).forEach(function (a) { a.addEventListener('click', function () { store.set('aa_attach', { kind: 'ask', label: 'Your question about the ' + a.dataset.ask, text: 'I would like to hear more about the ' + a.dataset.ask + ', compared with the ' + picked.filter(function (x) { return x !== a.dataset.ask; }).join(' and ') + '.', t: Date.now() }); }); });
    }
    draw();
    var first = tables[0].closest('.pp-cmp'); first.parentNode.insertBefore(wrap, first);
    $$('.pp-cmp,.pp-cmp-hint', sec).forEach(function (e) { e.hidden = true; });
  }

  /* ---------------- 5a. which copy of a film to play (used by the home hero in hx-home.js and by the player below).
     A film comes in up to four copies, best first: data-film-src, -md (Full HD, lighter), -av (Full HD in AV1, about half the data again, where the browser
     can play it) and -lo (small); data-film-r holds their rates in Mbit/s. The line is measured for a second or so on the film itself, and the best copy that it
     carries with room to spare is played, once a few seconds of it are in. The sharp still picture stays up until then. ---------------- */
  /* live 3D on this machine: 0 no (data saver, no real graphics hardware), 1 when the visitor asks for it (graphics built into the processor, little memory),
     2 by itself (strong graphics of its own). Used by the home page and the dock page */
  window.AAPower = function () {
    var n = navigator; if ((n.connection || {}).saveData) return 0;
    try {
      var g = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true }); if (!g) return 0;
      var i = g.getExtension('WEBGL_debug_renderer_info'), r = String(g.getParameter(i ? i.UNMASKED_RENDERER_WEBGL : g.RENDERER)), l = g.getExtension('WEBGL_lose_context'); if (l) l.loseContext();
      if ((n.deviceMemory || 8) <= 2) return 0;
      return (n.deviceMemory || 8) >= 8 && /nvidia|geforce|quadro|rtx|radeon (rx|pro)|\barc\b|apple (m\d|gpu)|adreno \(tm\) [78]\d\d|mali-g7[1-9]\d|immortalis/i.test(r) ? 2 : 1;
    } catch (e) { return 0; }
  };
  window.AAFilm = (function () {
    var F = { T: 0 }, asked = null, KEY = 'aa-line';
    try { var k = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (k && Date.now() - k[1] < 6e5) F.T = k[0]; } catch (e) {}
    F.av1 = !!document.createElement('video').canPlayType('video/mp4; codecs="av01.0.08M.08"');
    try { if (F.av1 && navigator.mediaCapabilities) navigator.mediaCapabilities.decodingInfo({ type: 'file', video: { contentType: 'video/mp4; codecs="av01.0.08M.08"', width: 1920, height: 1080, bitrate: 2500000, framerate: 30 } }).then(function (i) { F.av1 = i.supported && i.smooth; }, function () {}); } catch (e) {}
    function keep() { try { if (F.T) sessionStorage.setItem(KEY, JSON.stringify([F.T, Date.now()])); } catch (e) {} }
    /* Mbit/s of this line, measured once: read the start of the film for a good second. Straight from the line (no-store): a visitor who was here before has the
       start of the film in the browser already, and reading that says nothing about the rest */
    F.line = function (url, cb) {
      if (F.T || !window.fetch || !window.AbortController) { cb(F.T); return; }
      if (asked) { asked.push(cb); return; } asked = [cb];
      var ctl = new AbortController(), t0 = 0, n = 0, over = false, tm = setTimeout(done, 4000);
      function done() {
        if (over) return; over = true; clearTimeout(tm); var s = (performance.now() - t0) / 1000; if (t0 && n > 1e5) F.T = Math.min(500, n * 8 / 1e6 / Math.max(s, .01)); keep();
        try { ctl.abort(); } catch (e) {}
        var q = asked; asked = null; q.forEach(function (f) { f(F.T); });
      }
      fetch(url, { cache: 'no-store', headers: { Range: 'bytes=0-2999999' }, signal: ctl.signal }).then(function (r) {
        var rd = r.body.getReader();
        (function go() { rd.read().then(function (x) { if (over) return; if (x.done) return done(); if (!t0) { t0 = performance.now(); setTimeout(done, 1200); } else n += x.value.length; if (n > 2.5e6) done(); else go(); }, done); })();
      }).catch(done);
    };
    F.list = function (e) {
      var r = (e.getAttribute('data-film-r') || '').split(' ').map(parseFloat), at = 0, L = [];
      ['src', 'md', 'av', 'lo'].forEach(function (k) { var u = e.getAttribute('data-film-' + k); if (!u) return; var rate = r[at++] || 3; if (k === 'av' && !F.av1) return; L.push({ u: u, r: rate }); });
      if (window.innerWidth < 900 && e.getAttribute('data-film-md')) L.shift();
      return L;
    };
    /* gives the video v its film (the copies are named on e) and starts it when it is wanted (v.want) */
    F.feed = function (v, e) {
      var L = F.list(e), i = 0, tm = 0, hero = v === e, save = (navigator.connection || {}).saveData;
      function end() { return v.buffered.length ? v.buffered.end(v.buffered.length - 1) : 0; }
      function go() { if (v.want) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } }
      /* start once three seconds are in, or as soon as the browser trusts the line, or after five seconds whatever is in */
      var from = 0;
      function ready() { var t0 = performance.now(), end0 = from; (function look() { if (v.readyState > 3 || end() - end0 >= 3 || performance.now() - t0 > 5000) { v.primed = 1; go(); } else setTimeout(look, 120); })(); }
      function set(n, at) {
        i = n; from = at || 0; v.primed = 0; v.classList.remove('go'); v.preload = 'auto'; v.src = L[i].u;
        if (at > .2) v.addEventListener('loadedmetadata', function () { try { v.currentTime = at; } catch (x) {} }, { once: true }); ready();
      }
      /* standing still in the middle: a film that comes in slower than it plays, or that stops a second time, goes on from the same moment in a lighter copy */
      var stops = 0;
      function watch() {
        if (!v.primed || v.paused || i >= L.length - 1) return;
        clearTimeout(tm); var t0 = performance.now(), b0 = end(), moved = v.seeking || v.currentTime < from + .3; if (!moved) stops++;
        (function look() {
          tm = setTimeout(function () {
            if (v.paused || v.readyState > 2 || i >= L.length - 1 || !v.primed) return;
            var s = (performance.now() - t0) / 1000, g = end() - b0;
            if ((stops > 1 && !moved) || (s >= 1.6 && g / s < 1) || s >= 7) {
              var now = Math.max(.3, g / s) * L[i].r, n = i + 1; while (n < L.length - 1 && now < L[n].r * 1.2 && L[n + 1].r < now) n++;   /* what the line gives at this moment */
              F.T = Math.min(F.T || 99, L[n].r * 1.35); keep(); stops = 0; set(n, v.currentTime);
            } else look();
          }, 400);
        })();
      }
      v.addEventListener('waiting', watch);
      v.addEventListener('playing', function () { clearTimeout(tm); v.classList.add('go'); });
      v.addEventListener('pause', function () { clearTimeout(tm); });
      if (save) { set(L.length - 1, 0); return; }
      F.line(L[0].u, function (T) { var n = 0; if (T) while (n < L.length - 1 && T < L[n].r * 1.35) n++; if (v.isConnected || hero) set(n, 0); });
    };
    return F;
  })();

  /* ---------------- 5b. films on the inner pages: a button with data-film-src opens the film with sound over the page.
     The same player as the home hero's (hx-home.js), which looks after its own buttons. ---------------- */
  function films() {
    var box = null;
    function open(b) {
      if (box) return;
      var title = b.getAttribute('data-title') || 'Film';
      box = el('div', 'sx-box' + (b.hasAttribute('data-wide') ? ' wide' : ''));
      box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', title);
      box.innerHTML = '<div class="sx-box-in"><div class="sx-box-h"><span></span><button type="button" class="sx-box-x" aria-label="Close the film"><i></i></button></div><video controls playsinline preload="auto"></video></div>';
      $('span', box).textContent = title; var v = $('video', box), x = $('.sx-box-x', box); v.want = 1;
      document.body.appendChild(box); window.AAFilm.feed(v, b); document.documentElement.classList.add('sx-box-open');
      function close() {
        if (!box) return; document.removeEventListener('keydown', key); v.want = 0; try { v.pause(); } catch (e) {} v.removeAttribute('src'); try { v.load(); } catch (e) {}
        box.parentNode.removeChild(box); box = null; document.documentElement.classList.remove('sx-box-open'); try { b.focus({ preventScroll: true }); } catch (e) {}
      }
      function key(e) { if (e.key === 'Escape') { e.preventDefault(); close(); } else if (e.key === 'Tab') { e.preventDefault(); (document.activeElement === x ? v : x).focus(); } }
      box.addEventListener('click', function (e) { if (e.target === box || e.target.closest('.sx-box-x')) close(); });
      document.addEventListener('keydown', key); v.addEventListener('ended', function () { setTimeout(close, 900); });
      x.focus(); var p = v.play(); if (p && p.catch) p.catch(function () {});
    }
    /* the dock page has a player of its own (dock3d.js) that reads data-hd and data-lo when play is pressed: on a slower line both become the Full HD copy in AV1 */
    var d = $('.dk-film'), A = window.AAFilm, av = d && d.getAttribute('data-av');
    if (av) {
      var tune = function () { if (!A.av1) return; d.setAttribute('data-lo', av); A.line(d.getAttribute('data-hd'), function (T) { if (T && T < 7.3) d.setAttribute('data-hd', av); }); };
      if ('IntersectionObserver' in window) { var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); tune(); } }, { rootMargin: '400px' }); io.observe(d); } else tune();
    }
    $$('button[data-film-src]').forEach(function (b) { if (b.closest('#hxSx')) return; b.addEventListener('click', function (e) { e.preventDefault(); open(b); });
      b.addEventListener('pointerenter', function () { window.AAFilm.line(b.getAttribute('data-film-src'), function () {}); }, { once: true }); });
  }

  function boot() { stick(); consoleGuide(); planSummary(); attachToForm(); compare(); films(); }
  if (document.readyState !== 'loading') boot(); else document.addEventListener('DOMContentLoaded', boot);
  window.addEventListener('resize', stick, { passive: true }); window.addEventListener('scroll', function () { if (!stick.t) stick.t = setTimeout(function () { stick.t = 0; stick(); }, 200); }, { passive: true });
})();
