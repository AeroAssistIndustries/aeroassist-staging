/* AeroAssist site chrome (v5.1). Styles: assets/site-chrome.css.
   - Footer "Live from HQ" panel: a gold analog clock on Phoenix time, current Phoenix weather from the National Weather
     Service (station KPHX, Sky Harbor; public data, no key), a small-drone flight-conditions advisory, sunrise / sunset
     with a daylight arc, and the time in six cities.
   - Header strip: Phoenix time and temperature at its right end.
   - Back-to-top button: a gold ring that fills as the page scrolls.
   Weather is cached in the browser for 10 minutes. If the weather service can't be reached the clocks still run. */
(function () {
  'use strict';
  var TZ = 'America/Phoenix', LAT = 33.4342, LNG = -112.0116;             // Sky Harbor
  var NWS = 'https://api.weather.gov/stations/KPHX/observations?limit=4';
  var CITIES = [['Washington, D.C.', 'America/New_York'], ['London', 'Europe/London'], ['Dubai', 'Asia/Dubai'],
                ['New Delhi', 'Asia/Kolkata'], ['Tokyo', 'Asia/Tokyo'], ['Sydney', 'Australia/Sydney']];
  var REDUCE = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var SVGNS = 'http://www.w3.org/2000/svg';

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }

  /* ---------- time helpers ---------- */
  var fmtCache = {};
  function parts(tz, d, opts) {
    var key = tz + JSON.stringify(opts);
    if (!fmtCache[key]) fmtCache[key] = new Intl.DateTimeFormat('en-US', Object.assign({ timeZone: tz }, opts));
    var o = {}; fmtCache[key].formatToParts(d).forEach(function (p) { o[p.type] = p.value; }); return o;
  }
  function hms(tz, d) {
    var p = parts(tz, d, { hour: 'numeric', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
    return { h: +p.hour % 24, m: +p.minute, s: +p.second };
  }
  function clock12(tz, d) {
    var p = parts(tz, d, { hour: 'numeric', minute: '2-digit', hour12: true });
    return { t: p.hour + ':' + p.minute, ap: (p.dayPeriod || '').toUpperCase() };
  }
  function offsetMin(tz, d) {     // minutes ahead of UTC in that zone right now
    var p = parts(tz, d, { year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23' });
    var asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
    return Math.round((asUtc - Math.floor(d.getTime() / 1000) * 1000) / 60000);
  }
  function ymd(tz, d) { var p = parts(tz, d, { year: 'numeric', month: '2-digit', day: '2-digit' }); return p.year + p.month + p.day; }

  /* ---------- sun: sunrise, sunset and civil twilight (after the NOAA / SunCalc formulas) ---------- */
  function sunTimes(date, lat, lng) {
    var rad = Math.PI / 180, dayMs = 864e5, J1970 = 2440588, J2000 = 2451545, e = rad * 23.4397, J0 = 0.0009;
    var d = date.valueOf() / dayMs - 0.5 + J1970 - J2000, lw = rad * -lng, phi = rad * lat;
    var n = Math.round(d - J0 - lw / (2 * Math.PI)), ds = J0 + lw / (2 * Math.PI) + n;
    var M = rad * (357.5291 + 0.98560028 * ds);
    var L = M + rad * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M)) + rad * 102.9372 + Math.PI;
    var dec = Math.asin(Math.sin(L) * Math.sin(e));
    var Jnoon = J2000 + ds + 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * L);
    function at(h) {
      var w = Math.acos((Math.sin(h * rad) - Math.sin(phi) * Math.sin(dec)) / (Math.cos(phi) * Math.cos(dec)));
      var Jset = J2000 + (J0 + (w + lw) / (2 * Math.PI) + n) + 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * L);
      var Jrise = Jnoon - (Jset - Jnoon);
      return [new Date((Jrise + 0.5 - J1970) * dayMs), new Date((Jset + 0.5 - J1970) * dayMs)];
    }
    var s = at(-0.833), c = at(-6);
    return { rise: s[0], set: s[1], dawn: c[0], dusk: c[1] };
  }

  /* ---------- icons ---------- */
  var IC = {
    sun: '<circle cx="24" cy="24" r="8"/><path d="M24 6v5M24 37v5M6 24h5M37 24h5M11.3 11.3l3.5 3.5M33.2 33.2l3.5 3.5M11.3 36.7l3.5-3.5M33.2 14.8l3.5-3.5"/>',
    moon: '<path d="M31 9a15 15 0 1 0 8 25 13 13 0 0 1-8-25z"/>',
    partly: '<circle cx="18" cy="17" r="6"/><path d="M18 5v3M6 17h3M9.5 8.5l2 2M26.5 8.5l-2 2"/><path d="M16 38h18a7 7 0 0 0 0-14 10 10 0 0 0-19 3 5.5 5.5 0 0 0 1 11z"/>',
    partlyN: '<path d="M22 8a9 9 0 1 0 6 15 8 8 0 0 1-6-15z"/><path d="M16 38h18a7 7 0 0 0 0-14 10 10 0 0 0-19 3 5.5 5.5 0 0 0 1 11z"/>',
    cloud: '<path d="M14 36h20a8 8 0 0 0 0-16 11 11 0 0 0-21 3 6.5 6.5 0 0 0 1 13z"/>',
    rain: '<path d="M14 30h20a8 8 0 0 0 0-16 11 11 0 0 0-21 3 6.5 6.5 0 0 0 1 13z"/><path d="M17 35l-2 5M25 35l-2 5M33 35l-2 5"/>',
    storm: '<path d="M14 28h20a8 8 0 0 0 0-16 11 11 0 0 0-21 3 6.5 6.5 0 0 0 1 13z"/><path d="M25 30l-5 7h6l-4 7"/>',
    wind: '<path d="M6 18h24a5 5 0 1 0-5-5M6 26h32a5 5 0 1 1-5 5M6 34h16"/>',
    haze: '<path d="M8 16h32M6 23h36M8 30h32M12 37h24"/>'
  };
  function icon(name) { return '<svg viewBox="0 0 48 48" aria-hidden="true">' + (IC[name] || IC.sun) + '</svg>'; }
  function smallSun(day) {
    return day ? '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="3"/><path d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M3.4 12.6l1.1-1.1M11.5 4.5l1.1-1.1"/></svg>'
               : '<svg class="mn" viewBox="0 0 16 16" aria-hidden="true"><path d="M10.5 2.5a5.6 5.6 0 1 0 3 9.6 5 5 0 0 1-3-9.6z"/></svg>';
  }
  function pickIcon(text, day) {
    var t = (text || '').toLowerCase();
    if (/thunder|storm|squall|tornado|funnel/.test(t)) return 'storm';
    if (/rain|drizzle|shower|snow|sleet|hail/.test(t)) return 'rain';
    if (/smoke|haze|dust|sand|fog|mist/.test(t)) return 'haze';
    if (/wind|breez/.test(t)) return 'wind';
    if (/overcast|cloudy/.test(t) && !/partly|mostly clear/.test(t)) return /mostly cloudy|overcast|^cloudy/.test(t) ? 'cloud' : (day ? 'partly' : 'partlyN');
    if (/partly|few clouds|scattered|mostly clear|mostly sunny/.test(t)) return day ? 'partly' : 'partlyN';
    return day ? 'sun' : 'moon';
  }

  /* ---------- weather ---------- */
  function val(o) { return o && o.value != null && isFinite(o.value) ? +o.value : null; }
  function compass(deg) { return ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'][Math.round(((deg % 360) + 360) % 360 / 22.5) % 16]; }
  function parseObs(json) {
    var f = (json && json.features) || [], p = null;
    for (var i = 0; i < f.length; i++) { if (f[i].properties && val(f[i].properties.temperature) != null) { p = f[i].properties; break; } }
    if (!p) return null;
    var c = val(p.temperature), dp = val(p.dewpoint), ws = val(p.windSpeed), wg = val(p.windGust), wd = val(p.windDirection), vis = val(p.visibility);
    var feels = val(p.heatIndex); if (feels == null) feels = val(p.windChill);
    var ceil = null;
    (p.cloudLayers || []).forEach(function (l) {
      if (/BKN|OVC|VV/.test(l.amount || '')) { var b = val(l.base); if (b != null && (ceil == null || b < ceil)) ceil = b; }
    });
    var f2 = function (x) { return x == null ? null : x * 9 / 5 + 32; };
    return {
      ts: p.timestamp, text: p.textDescription || '', raw: p.rawMessage || '',
      tF: f2(c), dpF: f2(dp), feelsF: f2(feels), rh: val(p.relativeHumidity),
      wMph: ws == null ? null : ws * 0.621371, gMph: wg == null ? null : wg * 0.621371, wDir: wd,
      visMi: vis == null ? null : vis / 1609.344, ceilFt: ceil == null ? null : ceil * 3.28084,
      dayIcon: /\/day\//.test(p.icon || '') ? true : (/\/night\//.test(p.icon || '') ? false : null)
    };
  }
  function getWeather(cb) {
    var c = store('aaHqWx');
    if (c && c.at && Date.now() - c.at < 10 * 60e3 && c.w) { cb(c.w); return; }
    if (!window.fetch) { cb(null); return; }
    var done = false, timer = setTimeout(function () { if (!done) { done = true; cb(c && c.w ? c.w : null); } }, 9000);
    fetch(NWS, { headers: { Accept: 'application/geo+json' } }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (j) { var w = parseObs(j); if (w) store('aaHqWx', { at: Date.now(), w: w }); if (!done) { done = true; clearTimeout(timer); cb(w || (c && c.w) || null); } })
      .catch(function () { if (!done) { done = true; clearTimeout(timer); cb(c && c.w ? c.w : null); } });
  }

  /* small-drone flight conditions. An illustration of the checks a remote pilot makes, not a flight release. */
  function flightCall(w, night) {
    if (!w) return { cls: 'na', label: 'NO DATA', why: 'The weather feed is unavailable right now.' };
    var t = w.text.toLowerCase(), wind = w.wMph || 0, gust = w.gMph != null ? w.gMph : wind, vis = w.visMi, why = [];
    if (/thunder|tornado|funnel|hail|dust storm|blowing dust|squall/.test(t)) return { cls: 'nogo', label: 'NO-GO', why: 'Convective or dust activity reported at Sky Harbor.' };
    if (vis != null && vis < 3) return { cls: 'nogo', label: 'NO-GO', why: 'Visibility under 3 statute miles (Part 107 minimum).' };
    if (gust >= 30 || wind >= 25) return { cls: 'nogo', label: 'NO-GO', why: 'Winds ' + Math.round(wind) + ' mph, gusting ' + Math.round(gust) + ' mph.' };
    if (gust >= 20 || wind >= 15) why.push('gusty winds');
    if (vis != null && vis < 5) why.push('reduced visibility');
    if (w.ceilFt != null && w.ceilFt < 1000) why.push('low ceiling');
    if (/rain|drizzle|shower|snow|smoke|haze|dust|fog|mist/.test(t)) why.push(t.replace(/\b\w/, function (m) { return m.toUpperCase(); }).toLowerCase());
    if (why.length) return { cls: 'caution', label: 'CAUTION', why: why.join(', ').replace(/^\w/, function (m) { return m.toUpperCase(); }) + '.' };
    if (night) return { cls: 'caution', label: 'NIGHT OPS', why: 'Within limits. Anti-collision lighting required after civil twilight.' };
    return { cls: 'go', label: 'GO', why: 'Within limits for small-drone operations.' };
  }

  /* ---------- the footer panel ---------- */
  function buildFace() {
    var s = '<svg class="hq-face" viewBox="0 0 120 120" role="img" aria-label="Phoenix time">' +
      '<defs><linearGradient id="hqRing" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FBEBC1"/><stop offset=".35" stop-color="#B8912F"/><stop offset=".6" stop-color="#F4E0AE"/><stop offset="1" stop-color="#8E6A26"/></linearGradient>' +
      '<radialGradient id="hqDial" cx=".5" cy=".38" r=".7"><stop offset="0" stop-color="#1A1813"/><stop offset="1" stop-color="#060607"/></radialGradient></defs>' +
      '<circle cx="60" cy="60" r="58" fill="url(#hqRing)"/><circle cx="60" cy="60" r="54.5" fill="url(#hqDial)"/>' +
      '<circle cx="60" cy="60" r="50" fill="none" stroke="rgba(244,226,176,.12)"/>';
    for (var i = 0; i < 60; i++) {
      var a = i * 6 * Math.PI / 180, hr = i % 5 === 0, r1 = hr ? 44 : 47, r2 = 50.5;
      s += '<line class="tk' + (hr ? ' h' : '') + '" x1="' + (60 + r1 * Math.sin(a)).toFixed(2) + '" y1="' + (60 - r1 * Math.cos(a)).toFixed(2) + '" x2="' + (60 + r2 * Math.sin(a)).toFixed(2) + '" y2="' + (60 - r2 * Math.cos(a)).toFixed(2) + '"/>';
    }
    [[12, 60, 20.5], [3, 99.5, 60], [6, 60, 99.5], [9, 20.5, 60]].forEach(function (n) { s += '<text class="num" x="' + n[1] + '" y="' + n[2] + '">' + n[0] + '</text>'; });
    s += '<text class="tag" x="60" y="40">PHOENIX</text><text class="tag" x="60" y="84">AEROASSIST HQ</text>' +
      '<g class="hd h"><path d="M58.4 64 L59.2 31 Q60 29 60.8 31 L61.6 64 Z" fill="#F4E2B0"/></g>' +
      '<g class="hd m"><path d="M58.9 66 L59.5 17 Q60 15.5 60.5 17 L61.1 66 Z" fill="#E9CF8F"/></g>' +
      '<g class="hd s"><line x1="60" y1="71" x2="60" y2="13" stroke="#FFD27A" stroke-width=".9"/><circle cx="60" cy="71" r="2.2" fill="#FFD27A"/></g>' +
      '<circle cx="60" cy="60" r="3.4" fill="#F4E2B0"/><circle cx="60" cy="60" r="1.4" fill="#2A2418"/></svg>';
    return s;
  }

  function buildPanel(foot) {
    var hq = el('section', 'hq'); hq.setAttribute('aria-label', 'Live from AeroAssist headquarters, Phoenix');
    hq.innerHTML =
      '<div class="hq-top"><span class="hq-kick"><i class="hq-live" aria-hidden="true"></i>Live from HQ · Phoenix, Arizona</span>' +
      '<span class="hq-src" data-hq="src">Phoenix Sky Harbor · KPHX</span></div>' +
      '<div class="hq-grid">' +
        '<div class="hq-card hq-clock">' + buildFace() +
          '<div class="hq-dig"><span class="hq-lbl">Local time</span><b class="hq-time hq-gold" data-hq="time">--:--</b>' +
          '<span class="hq-date" data-hq="date"></span><span class="hq-tz">MST · UTC−7<span class="x"> · Arizona keeps no daylight saving</span></span></div></div>' +
        '<div class="hq-card hq-wx" data-hq="wx"><span class="hq-lbl">Phoenix weather</span><p class="hq-off">Loading current conditions…</p></div>' +
        '<div class="hq-card hq-fly"><span class="hq-lbl">Small-drone flight conditions</span>' +
          '<div class="hq-status" data-hq="status"><span class="hq-pill na"><i></i>…</span></div>' +
          '<svg class="hq-arc" viewBox="0 0 220 74" aria-hidden="true"><defs><linearGradient id="hqArcG" x1="0" x2="1"><stop offset="0" stop-color="#9A7432"/><stop offset=".5" stop-color="#FFF2CC"/><stop offset="1" stop-color="#E2BE72"/></linearGradient></defs>' +
            '<line class="hz" x1="4" y1="66" x2="216" y2="66"/><path class="trk" d="M14 66 A96 56 0 0 1 206 66"/><path class="run" data-hq="run" d="M14 66 A96 56 0 0 1 206 66"/>' +
            '<circle class="sun" data-hq="sun" r="5" cx="14" cy="66"/></svg>' +
          '<div class="hq-sun" data-hq="suntimes"></div>' +
          '<p class="hq-note">An advisory drawn from the latest Sky Harbor observation, for illustration only. Not a flight release.</p></div>' +
      '</div><ol class="hq-world" data-hq="world" aria-label="World times"></ol>';
    var grid = foot.querySelector('.foot-grid');
    if (grid && grid.parentNode) grid.parentNode.insertBefore(hq, grid); else (foot.querySelector('.wrap') || foot).appendChild(hq);
    return hq;
  }

  function q(root, k) { return root.querySelector('[data-hq="' + k + '"]'); }

  /* ---- Intellectual property (v1.38.1): the patent-pending mark on every page, and the list of the twelve inventions ----
     AeroAssist has twelve US patent applications on file. The mark goes in the header strip and the footer of every page,
     beside the page title on the aircraft, dock, platform and gallery pages, and the full list on the home and company pages. */
  var IP = [['Series-hybrid power unit', 'The engine turns a generator and nothing else. No shaft, belt or gearbox reaches a propeller.'],
    ['Starter-generator on the crank', 'One machine starts the engine and makes the power.'],
    ['One shared power bus', 'Generator and two battery packs on one bus. Either pack alone still lands the aircraft.'],
    ['Acoustic shell and engine-off mode', 'A quiet enclosure, and short periods over a scene on batteries alone.'],
    ['Desert cooling', 'Cooling sized for full power on a 43 °C day.'],
    ['Balanced three-tank fuel', 'Three tanks drain through a balance manifold with two pumps.'],
    ['Petal-roof dock', 'Eight roof petals fold flat into a landing apron, and a lift raises the aircraft clear of the rim.'],
    ['Skid-squaring charge bars', 'Four bars square the skids on return and charge the aircraft.'],
    ['Dry-break refuelling', 'A probe refuels the center tank with nobody on site.'],
    ['Three-path parachute release', 'Three independent trigger paths, and deployment cuts the motors.'],
    ['Sealed bay and sealed motors', 'A leak-tested avionics bay and eight sealed motor modules on two networks.'],
    ['The copyable micro-factory', 'One airframe, one build manual, and a compact shop documented to be opened again in another city.']];
  function ipMarks(foot, cmd) {
    var D = document, path = location.pathname, l = foot && [].filter.call(foot.querySelectorAll('a[href]'), function (a) { return /(^|\/)company(\.html|\/)(#.*)?$/.test(a.getAttribute('href')) && !/linkedin/.test(a.href); })[0];
    var home = D.getElementById('hx-close'), co = D.getElementById('clients') && D.getElementById('founder') ? D.getElementById('clients') : null;
    var to = home || co ? '#ip' : (l ? l.getAttribute('href').split('#')[0] : '/company/') + '#ip';      /* the list is on the home and company pages */
    if (cmd && !cmd.querySelector('.aa-cmd-ip')) { var a = el('a', 'aa-cmd-ip', 'Patent pending'); a.href = to; a.title = 'Twelve US patent applications pending'; cmd.appendChild(a); }
    if (foot && !foot.querySelector('.aa-ip')) {
      var base = foot.querySelector('.foot-base'), bar = el('div', 'aa-ip', '<b>Patent pending</b><p>The XR airframe, the series-hybrid power unit, the Overwatch Dock and the AeroAssist micro-factory are the subject of twelve pending US patent applications.</p><a href="' + to + '">Our intellectual property</a>');
      if (base && base.parentNode) base.parentNode.insertBefore(bar, base);
    }
    if (/(^|\/)(aircraft|dock|platform|gallery)(\/|$)|(products|dock|platform|gallery)\.html$/.test(path)) {
      var k = D.querySelector('.aa-sub .kicker, .dk-k'); if (k && !k.querySelector('.aa-pp')) k.appendChild(el('span', 'aa-pp', 'Patent pending'));
    }
    var before = home || co;
    if (before && !D.getElementById('ip')) {
      var s = el('section', 'aa-ipx'); s.id = 'ip'; s.setAttribute('aria-labelledby', 'aaIpH');
      s.innerHTML = '<div class="wrap"><span class="aa-ipx-k">Intellectual property</span><h2 id="aaIpH">Twelve inventions. <span>All patent pending.</span></h2>'
        + '<p class="aa-ipx-l">The parts that set an AeroAssist aircraft apart are our own designs. Each one below is the subject of a pending US patent application.</p><ol class="aa-ipx-g">'
        + IP.map(function (x, i) { return '<li><div><b>' + (i < 9 ? '0' : '') + (i + 1) + '</b><i>Patent pending</i></div><h3>' + x[0] + '</h3><p>' + x[1] + '</p></li>'; }).join('') + '</ol></div>';
      before.parentNode.insertBefore(s, before);
      if (location.hash === '#ip') setTimeout(function () { s.scrollIntoView(); }, 60);
    }
  }

  function init() {
    var foot = document.querySelector('.site-foot');
    var cmd = document.querySelector('.aa-cmd-in');
    try { ipMarks(foot, cmd); } catch (e) { }
    var hq = foot ? buildPanel(foot) : null;
    var wx = null, sun = sunTimes(new Date(), LAT, LNG), sunDay = ymd(TZ, new Date());

    /* header strip readout */
    var strip = null;
    if (cmd) { strip = el('span', 'aa-cmd-wx'); strip.setAttribute('aria-hidden', 'true'); cmd.appendChild(strip); }

    /* world list */
    var world = hq && q(hq, 'world'), cells = [];
    if (world) CITIES.forEach(function (c) {
      var li = el('li'); li.innerHTML = '<span class="c">' + c[0] + '<span class="dn"></span></span><b></b><span class="o"></span>';
      world.appendChild(li); cells.push({ li: li, tz: c[1], b: li.querySelector('b'), o: li.querySelector('.o'), dn: li.querySelector('.dn'), last: '' });
    });

    var face = hq && hq.querySelector('.hq-face'), hH = face && face.querySelector('.hd.h'), hM = face && face.querySelector('.hd.m'), hS = face && face.querySelector('.hd.s');
    var tEl = hq && q(hq, 'time'), dEl = hq && q(hq, 'date');
    var t0 = Math.floor(Date.now() / 1000), s0 = null, lastMin = -1, visible = true;

    function tickSun(now) {
      if (!hq) return;
      if (ymd(TZ, now) !== sunDay) { sun = sunTimes(now, LAT, LNG); sunDay = ymd(TZ, now); }
      var run = q(hq, 'run'), dot = q(hq, 'sun'), box = q(hq, 'suntimes');
      var f = (now - sun.rise) / (sun.set - sun.rise), day = f >= 0 && f <= 1;
      var len = run.getTotalLength ? run.getTotalLength() : 240;
      run.style.strokeDasharray = len; run.style.strokeDashoffset = day ? len * (1 - f) : (f > 1 ? 0 : len);
      var p = run.getPointAtLength ? run.getPointAtLength(len * Math.max(0, Math.min(1, f))) : { x: 14, y: 66 };
      dot.setAttribute('cx', p.x.toFixed(1)); dot.setAttribute('cy', p.y.toFixed(1));
      dot.setAttribute('class', day ? 'sun' : 'moon'); dot.setAttribute('r', day ? 5 : 4);
      if (!day) { dot.setAttribute('cx', f > 1 ? 206 : 14); dot.setAttribute('cy', 66); }
      var rs = clock12(TZ, sun.rise), st = clock12(TZ, sun.set);
      var nextRise = now < sun.rise ? sun.rise : new Date(sun.rise.getTime() + 864e5);
      var span = function (ms) { var m = Math.max(0, Math.round(ms / 60000)); return Math.floor(m / 60) + 'h ' + (m % 60) + 'm'; };
      box.innerHTML = '<span>Sunrise<b>' + rs.t + ' ' + rs.ap + '</b></span>' +
        '<span style="text-align:center">' + (day ? 'Daylight left' : 'Sunrise in') + '<b>' + (day ? span(sun.set - now) : span(nextRise - now)) + '</b></span>' +
        '<span>Sunset<b>' + st.t + ' ' + st.ap + '</b></span>';
    }

    function isNight(now) { return now < sun.dawn || now > sun.dusk; }

    function renderWx() {
      if (!hq) return;
      var box = q(hq, 'wx'), now = new Date(), status = q(hq, 'status');
      var call = flightCall(wx, isNight(now));
      status.innerHTML = '<span class="hq-pill ' + call.cls + '"><i></i>' + call.label + '</span><span class="hq-why">' + call.why + '</span>';
      if (!wx) {
        box.innerHTML = '<span class="hq-lbl">Phoenix weather</span><p class="hq-off">Live conditions are unavailable right now. The National Weather Service feed for Sky Harbor will be tried again shortly.</p>';
        return;
      }
      var day = wx.dayIcon != null ? wx.dayIcon : !isNight(now);
      var r = function (x) { return x == null ? '—' : Math.round(x); };
      var wind = wx.wMph == null ? '—' : (wx.wMph < 1 ? 'Calm' : (wx.wDir != null ? compass(wx.wDir) + ' ' : '') + Math.round(wx.wMph) + ' mph');
      var vis = wx.visMi == null ? '—' : (wx.visMi >= 9.95 ? '10+ mi' : (Math.round(wx.visMi * 10) / 10) + ' mi');
      var ceil = wx.ceilFt == null ? 'Unlimited' : (Math.round(wx.ceilFt / 100) * 100).toLocaleString('en-US') + ' ft';
      var obs = wx.ts ? clock12(TZ, new Date(wx.ts)) : null;
      box.innerHTML = '<span class="hq-lbl">Phoenix weather' + (obs ? ' · observed ' + obs.t + ' ' + obs.ap : '') + '</span>' +
        '<div class="hq-wx-main"><span class="hq-ico">' + icon(pickIcon(wx.text, day)) + '</span>' +
        '<b class="hq-temp hq-gold">' + r(wx.tF) + '<sup>°F</sup></b>' +
        '<div><span class="hq-cond">' + (wx.text || '—') + '</span><span class="hq-feels">' + (wx.feelsF != null ? 'Feels like ' + r(wx.feelsF) + '°' : 'Dew point ' + r(wx.dpF) + '°') + '</span></div></div>' +
        '<dl class="hq-dl"><div><dt>Wind</dt><dd>' + wind + '</dd></div><div><dt>Gusts</dt><dd>' + (wx.gMph == null ? 'None' : Math.round(wx.gMph) + ' mph') + '</dd></div>' +
        '<div><dt>Visibility</dt><dd>' + vis + '</dd></div><div><dt>Ceiling</dt><dd>' + ceil + '</dd></div>' +
        '<div><dt>Humidity</dt><dd>' + (wx.rh == null ? '—' : Math.round(wx.rh) + '%') + '</dd></div><div><dt>Dew point</dt><dd>' + r(wx.dpF) + '°F</dd></div></dl>' +
        (wx.raw ? '<code class="hq-metar" title="' + wx.raw.replace(/"/g, '&quot;') + '"><b>METAR</b>' + wx.raw.replace(/</g, '&lt;') + '</code>' : '') +
        '<p class="hq-src2">National Weather Service observation, refreshed every 10 minutes.</p>';
    }

    function renderStrip(now) {
      if (!strip) return;
      var c = clock12(TZ, now);
      strip.innerHTML = 'PHX <b>' + c.t + ' ' + c.ap + '</b>' + (wx && wx.tF != null ? '<i>·</i>' + icon(pickIcon(wx.text, !isNight(now))).replace('viewBox="0 0 48 48"', 'viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.6"') + '<b>' + Math.round(wx.tF) + '°F</b>' : '');
    }

    function tick() {
      var now = new Date(), t = hms(TZ, now);
      if (face && visible) {
        var secs = Math.floor(now.getTime() / 1000);
        if (s0 === null) s0 = t.s;
        var sa = (s0 + (secs - t0)) * 6;                     // keeps climbing, so the hand never sweeps backwards at :00
        hS.style.transform = 'rotate(' + sa + 'deg)';
        hM.style.transform = 'rotate(' + ((t.m + t.s / 60) * 6) + 'deg)';
        hH.style.transform = 'rotate(' + (((t.h % 12) + t.m / 60) * 30) + 'deg)';
      }
      if (tEl && visible) {
        var c = clock12(TZ, now);
        tEl.innerHTML = c.t + '<small>:' + (t.s < 10 ? '0' : '') + t.s + '</small><em>' + c.ap + '</em>';
      }
      if (t.m !== lastMin) {
        lastMin = t.m;
        if (dEl) { var dp = parts(TZ, now, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }); dEl.textContent = dp.weekday + ', ' + dp.month + ' ' + dp.day + ', ' + dp.year; }
        if (face) face.setAttribute('aria-label', 'Phoenix time ' + clock12(TZ, now).t + ' ' + clock12(TZ, now).ap);
        var phxOff = offsetMin(TZ, now), phxDay = ymd(TZ, now);
        cells.forEach(function (cell) {
          var c = clock12(cell.tz, now), h = hms(cell.tz, now).h, day = h >= 6 && h < 18;
          var diff = (offsetMin(cell.tz, now) - phxOff) / 60, dd = ymd(cell.tz, now);
          var rel = dd > phxDay ? 'Tomorrow' : (dd < phxDay ? 'Yesterday' : 'Today');
          var fr = Math.round((Math.abs(diff) % 1) * 60), hh = Math.floor(Math.abs(diff));
          /* half hours as ½ so "12½h ahead" fits the narrow phone cell (was "12h 30m ahe…") */
          var ds = (diff >= 0 ? '+' : '−') + (fr === 30 ? hh + '½h' : (fr ? hh + 'h ' + fr + 'm' : hh + 'h'));
          cell.b.innerHTML = c.t + '<em>' + c.ap + '</em>';
          cell.o.textContent = rel + ' · ' + (diff === 0 ? 'same time' : ds.replace(/^[+−]/, '') + (diff > 0 ? ' ahead' : ' behind'));
          cell.dn.innerHTML = smallSun(day);
          cell.li.classList.toggle('night', !day);
          cell.li.setAttribute('aria-label', cell.li.firstChild.firstChild.textContent + ': ' + c.t + ' ' + c.ap + ', ' + rel.toLowerCase());
        });
        tickSun(now);
        renderStrip(now);
        if (wx) { var st = q(hq || document, 'status'); if (st) renderWx(); }
      }
    }

    if (hq && 'IntersectionObserver' in window) {
      visible = false;
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) tick(); }, { rootMargin: '200px' }).observe(hq);
    }
    tick();
    setInterval(tick, 1000);
    function loadWx() { getWeather(function (w) { wx = w; renderWx(); renderStrip(new Date()); }); }
    loadWx();
    setInterval(loadWx, 10 * 60e3);
    if (REDUCE && hS) hS.style.transition = 'none';
  }

  /* back to top: progress ring */
  function ring() {
    var b = document.getElementById('toTop');
    /* the live chat's round button sits in the same corner: when it is on the page, the arrow moves beside it (site-chrome.css) */
    (function () {
      var R = document.documentElement, mo;
      function chat() { if (document.getElementById('lch-chat')) { R.classList.add('aa-chat'); if (mo) mo.disconnect(); return true; } return false; }
      if (!chat() && window.MutationObserver && document.body) { mo = new MutationObserver(chat); mo.observe(document.body, { childList: true }); setTimeout(function () { mo.disconnect(); chat(); }, 30000); }
    })();
    if (!b || b.querySelector('.tt-ring')) return;
    var svg = document.createElementNS(SVGNS, 'svg'); svg.setAttribute('class', 'tt-ring'); svg.setAttribute('viewBox', '0 0 48 48'); svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = '<circle class="bg" cx="24" cy="24" r="22"/><circle class="fg" cx="24" cy="24" r="22"/>';
    b.insertBefore(svg, b.firstChild);
    var fg = svg.querySelector('.fg'), L = 2 * Math.PI * 22; fg.style.strokeDasharray = L;
    var pend = false;
    var H = 0; function size() { H = document.documentElement.scrollHeight - innerHeight; upd(); }
    function upd() { pend = false; fg.style.strokeDashoffset = L * (1 - (H > 0 ? Math.min(1, scrollY / H) : 0)); }
    addEventListener('scroll', function () { if (!pend) { pend = true; requestAnimationFrame(upd); } }, { passive: true });
    requestAnimationFrame(size); addEventListener('resize', function () { requestAnimationFrame(size); });
    if ('ResizeObserver' in window) new ResizeObserver(function () { requestAnimationFrame(size); }).observe(document.body); else addEventListener('load', size);
  }

  /* buttons (v6): every gold and outline key gets its arrow in a square key of its own (unless it already carries an
     icon), and on a computer a light follows the pointer across the button while it leans a few pixels toward it */
  function chips() {
    var arrow = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 8h10M9 4.5L12.5 8 9 11.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"/></svg>';
    document.querySelectorAll('.btn-primary, .btn-line').forEach(function (b) {
      if (b.querySelector('svg,.bx') || b.closest('#mobileCta')) return;
      var s = el('span', 'bx', arrow); s.setAttribute('aria-hidden', 'true'); b.appendChild(s);
    });
  }
  function keyLight() {
    if (!window.matchMedia || !matchMedia('(hover: hover) and (pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    document.addEventListener('pointermove', function (e) {
      var b = e.target.closest && e.target.closest('.btn, .btn-sm');
      if (!b || b.closest('#mobileCta')) return;
      var r = b.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      b.style.setProperty('--mx', x + 'px'); b.style.setProperty('--my', y + 'px');
      b.style.translate = ((x / r.width - .5) * 4).toFixed(1) + 'px ' + ((y / r.height - .5) * 3).toFixed(1) + 'px';
      if (!b._aaKey) { b._aaKey = 1; b.addEventListener('pointerleave', function () { b.style.translate = ''; b.style.removeProperty('--mx'); b.style.removeProperty('--my'); }); }
    }, { passive: true });
  }

  /* the clocks, the weather and the footer panel wait until the page itself has loaded and has nothing else to do */
  function whenIdle(fn) {
    function go() { if (window.requestIdleCallback) requestIdleCallback(fn, { timeout: 3000 }); else setTimeout(fn, 200); }
    if (document.readyState === 'complete') go(); else window.addEventListener('load', go, { once: true });
  }
  function start() {
    try { chips(); } catch (e) {} try { keyLight(); } catch (e) {} try { ring(); } catch (e) {}
    window.addEventListener('load', function () { try { chips(); } catch (e) {} });
    whenIdle(function () { try { init(); } catch (e) { if (window.console) console.warn('AeroAssist chrome:', e); } });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

/* Phone text floor: on small screens no label is rendered under 12px, including text added after the page loads (pictures' overlays and SVG text are left alone). */
(function () {
  if (window.__aaFit) return; window.__aaFit = 1;
  var MIN = 12, seen = window.WeakSet ? new WeakSet() : null;
  function one(e) {
    if (!e || e.nodeType !== 1 || (seen && seen.has(e))) return;
    if (e.closest('svg') || e.closest('.hx-hud') || e.closest('canvas')) return;
    var own = false;
    for (var n = e.firstChild; n; n = n.nextSibling) { if (n.nodeType === 3 && n.nodeValue.trim().length > 1) { own = true; break; } }
    if (!own) return;
    if (seen) seen.add(e);
    var cs = getComputedStyle(e), fs = parseFloat(cs.fontSize);
    if (fs && fs < MIN) { e.style.fontSize = MIN + 'px'; if (parseFloat(cs.letterSpacing) > 0.9) e.style.letterSpacing = '.05em'; }
  }
  function fit(root) {
    if (window.innerWidth > 640 || !document.body) return;
    root = root || document.body; one(root);
    var els = root.querySelectorAll ? root.querySelectorAll('*') : [];
    for (var i = 0; i < els.length; i++) one(els[i]);
  }
  function start() {
    fit();
    if (!window.MutationObserver || window.innerWidth > 640) return;
    var q = [], t = 0;
    new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++) for (var j = 0; j < ms[i].addedNodes.length; j++) { var n = ms[i].addedNodes[j]; q.push(n.nodeType === 1 ? n : n.parentNode); }
      if (!t) t = setTimeout(function () { t = 0; var w = q; q = []; for (var k = 0; k < w.length && k < 400; k++) fit(w[k]); }, 300);
    }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState !== 'loading') start(); else document.addEventListener('DOMContentLoaded', start);
  window.addEventListener('load', function () { fit(); setTimeout(fit, 1500); });
})();

/* Live chat on phones (v5.3). The round chat button floats over the corner of the page and covers whatever sits there. Where the
   quick-action bar is showing (up to 720 px wide) the chat gets a place in that bar instead and the floating button is put away.
   While the chat is open full screen on a phone, the page behind it stays still. */
(function () {
  'use strict';
  var bar = document.getElementById('mobileCta'); if (!bar) return;
  var tries = 0, done = false;
  function hook() {
    var host = document.getElementById('lch-chat'), root = host && host.shadowRoot, fab = root && root.querySelector('.launcher'), panel = root && root.querySelector('.panel');
    if (!fab || !panel) { if (++tries < 80) setTimeout(hook, 500); return; }
    if (done) return; done = true;
    var st = document.createElement('style'); st.textContent = '@media (max-width:720px){.launcher{display:none!important}.panel,.panel *{overscroll-behavior:contain}}'; root.appendChild(st);
    var b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn-line mcta-chat'; b.setAttribute('aria-label', 'Chat with us');
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5h16v10.5H9.75L5.75 19.5V16H4z"/><path d="M8.5 10.75h.01M12 10.75h.01M15.5 10.75h.01"/></svg><i hidden></i>';
    b.addEventListener('click', function () { fab.click(); });
    bar.appendChild(b); bar.classList.add('has-chat');
    function sync() {
      document.documentElement.classList.toggle('lch-open', panel.classList.contains('open'));
      var d = root.querySelector('.dot'); b.lastChild.hidden = !(d && d.textContent.replace(/\s/g, '') && getComputedStyle(d).display !== 'none');
    }
    new MutationObserver(sync).observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'] }); sync();
  }
  if (document.readyState === 'complete') hook(); else window.addEventListener('load', hook);
})();

/* Sharp pictures at every width (v1.36.3): when a picture stands larger than the file it was given, the browser is told its real
   width and takes the next larger file, if there is one. Runs when a picture arrives and after the window has changed size. */
(function () {
  'use strict';
  if (!window.requestIdleCallback && !window.addEventListener) return;
  function list(s) { return (s.getAttribute('srcset') || '').split(',').map(function (c) { var m = /^\s*(\S+)\s+(\d+)w\s*$/.exec(c); return m ? { u: m[1].replace(/^(\.{0,2}\/)+/, '').split('?')[0], w: +m[2] } : null; }).filter(Boolean); }
  function ask(i) {
    var now = i.currentSrc; if (!now || !i.complete) return;
    var b = i.getBoundingClientRect(), need = b.width; if (need && i.naturalHeight && getComputedStyle(i).objectFit === 'cover') need = Math.max(need, b.height * i.naturalWidth / i.naturalHeight); // cropped: its height counts too
    need *= window.devicePixelRatio || 1; if (need < 90) return;
    var p = i.closest('picture'); (p ? [].slice.call(p.querySelectorAll('source')).concat(i) : [i]).forEach(function (s) {
      var c = list(s), has = c.filter(function (x) { return now.indexOf(x.u) >= 0; })[0]; if (!has) return;
      if (need > has.w * 1.08 && c.some(function (x) { return x.w > has.w; })) s.sizes = Math.ceil(need / (window.devicePixelRatio || 1)) + 'px';
    });
  }
  document.addEventListener('load', function (e) { if (e.target && e.target.tagName === 'IMG') ask(e.target); }, true);
  function all() { [].forEach.call(document.images, ask); }
  if (document.readyState === 'complete') all(); else window.addEventListener('load', all);
  var t = 0; window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(all, 350); });
})();
