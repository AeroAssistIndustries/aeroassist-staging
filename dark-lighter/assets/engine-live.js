/* The live engine on the gallery page, and pinned to the scroll on the home page (data-scroll): glowing coolant, exhaust, air and spark over a still (WebGL), the engine running behind see-through covers,
   a take-apart and a turntable. Everything is made of pictures; no 3D model is sent to the browser. */
(function () {
  'use strict';
  var el = document.getElementById('live') || document.querySelector('.lve[data-scroll]'); if (!el) return;
  var $ = function (s, r) { return (r || el).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || el).querySelectorAll(s)); };
  var scr = el.hasAttribute('data-scroll'), E = function (s, t) { return $(s) || document.createElement(t || 'div'); };      /* the home page has no buttons, only the scroll */
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches, DIR = el.getAttribute('data-dir'), VER = el.getAttribute('data-v') || '';
  var box = $('.lve-st'), cv = $('.lve-f'), gc = $('.lve-g'), ctx = cv.getContext('2d'), load = $('.lve-load'), hint = E('.lve-hint'), slab = E('.lve-sl b'), sl = E('.lve-sl input', 'input'), sbox = E('.lve-sl'), play = E('.lve-pp'), sys = E('.lve-sys'), cov = E('.lve-cov');
  var small = Math.min(screen.width, screen.height) * (window.devicePixelRatio || 1) < 1100 || (navigator.connection && navigator.connection.saveData), F = small ? '-840' : '';
  var url = function (n) { return DIR + n + '.webp' + (VER ? '?v=' + VER : ''); };
  var pad = function (k) { return (k < 10 ? '0' : '') + k; };

  /* picture sets */
  var SET = { s: { n: 40, first: 0 }, x: { n: 20, first: 1 }, r: { n: 40, first: 0 } };
  function get(set) {
    var S = SET[set]; if (S.p) return S.p; S.im = []; S.done = 0;
    S.p = new Promise(function (ok) {
      var q = [], k, busy = 0; for (k = 0; k < S.n; k++) q.push(k);
      if (set !== 'x') q.sort(function (a, b) { var r = function (v) { return v % 8 === 0 ? 0 : v % 4 === 0 ? 1 : v % 2 === 0 ? 2 : 3; }; return r(a) - r(b) || a - b; });      /* every eighth first, so it can move before all of it is here */
      function next() {
        while (busy < 6 && q.length) (function (j) {
          var i = new Image(), t = 0; busy++; i.decoding = 'async';
          i.onload = function () { S.im[j] = i; end(); }; i.onerror = function () { if (t++ < 2) setTimeout(function () { i.src = url(set + '/' + pad(j + S.first) + F); }, 700 * t); else end(); }; i.src = url(set + '/' + pad(j + S.first) + F);
        })(q.shift());
      }
      function end() { busy--; S.done++; if (S.on) S.on(S.done / S.n); if (S.done === S.n) ok(); else next(); }
      next();
    });
    return S.p;
  }
  function near(set, k) { var S = SET[set], n = S.n, d, a; if (!S.im) return null; for (d = 0; d < n; d++) { a = set === 'x' ? k - d : (k - d + n) % n; if (S.im[a]) return S.im[a]; a = set === 'x' ? k + d : (k + d) % n; if (S.im[a]) return S.im[a]; } return null; }

  /* ---- the glow, in WebGL ---- */
  var gl = null, G = null, ready = false;
  var VS = 'attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0.,1.);}', PR = 'precision highp float;varying vec2 u;';
  /* one system: P holds cos and sin of the distance along each path, Q its place in the loop, how it faces us and whether it is in plain view */
  var F1 = PR + 'uniform sampler2D P,Q;uniform float th,lv,xr;uniform int k;void main(){vec2 v=vec2(u.x,1.-u.y);vec3 p=texture2D(P,v).rgb,q=texture2D(Q,v).rgb;if(p.b<.01){gl_FragColor=vec4(0.);return;}' +
    'float m=1./max(p.b,.05);vec2 c=p.rg*m*2.-1.;float a=clamp(q.r*m,0.,1.),n=clamp(q.g*m,0.,1.),d=smoothstep(.15,.85,q.b*m);float w=dot(c,vec2(cos(th),sin(th)))/max(length(c),.2);vec3 o;' +
    'float body=mix(pow(1.-n,1.4)*.9+.16,.22+.85*n*n,d);' +
    'if(k==0){float g=.5+.5*w;g=.16+.98*g*g*g*g;vec3 cold=vec3(.01,.20,1.),mid=vec3(.46,.07,.55),hot=vec3(1.,.13,.012);vec3 t=a<.5?mix(cold,mid,a*2.):mix(mid,hot,a*2.-1.);o=t*g*1.35+vec3(1.,.82,.7)*pow(g,6.)*.20*n;}' +
    'else if(k==1){if(a>.5){float c2=2.*w*w-1.;w=2.*c2*c2-1.;float g=.5+.5*w;o=mix(vec3(.42,.010,.001),vec3(1.,.15,.012),g*g)*(.12+.62*g*g*g);body*=.35+.65*n;}else{float g=pow(.5+.5*w,5.);o=mix(vec3(.75,.03,.003),vec3(1.,.34,.05),g)*(.26+1.9*g)+vec3(1.,.8,.5)*g*g*.35*n;}}' +
    'else if(k==2){float g=.5+.5*w;g=g*g*g;o=vec3(.05,.52,1.)*(.05+.78*g)+vec3(.7,.95,1.)*g*g*.22;body*=.8;}' +
    'else{if(a>.5){float g=.5+.5*w;o=vec3(1.,.40,.02)*(.09+.80*g*g*g);}else{float g=pow(.5+.5*w,22.);o=vec3(.40,.28,1.)*(.10+2.6*g)+vec3(1.)*g*.9;}}' +
    'o*=body*p.b*lv*mix(xr,1.,d)*.5;o+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/130.*step(.004,o);gl_FragColor=vec4(o,1.);}';
  var F2 = PR + 'uniform sampler2D T;uniform vec2 d;void main(){vec3 s=texture2D(T,u).rgb*.227;s+=(texture2D(T,u+d*1.385).rgb+texture2D(T,u-d*1.385).rgb)*.316;s+=(texture2D(T,u+d*3.231).rgb+texture2D(T,u-d*3.231).rgb)*.0703;gl_FragColor=vec4(s,1.);}';
  var F3 = PR + 'uniform sampler2D B,E,H,L0,L1,L2,L3,L4;uniform float lit,cyc;uniform float a0,a1,a2,a3,a4;uniform vec3 b0,b1,b2,b3;vec3 L(vec3 c){return c*c*(.6*c+.4);}' +
    'vec3 boom(vec3 b){vec2 e=(vec2(u.x,1.-u.y)-b.xy)*vec2(1.5,1.);float r=dot(e,e);return (vec3(1.,.30,.05)*exp(-r*420.)+vec3(1.,.75,.4)*exp(-r*2600.)*.9)*b.z;}' +
    'void main(){vec2 v=vec2(u.x,1.-u.y);vec3 b=L(texture2D(B,v).rgb);float y=dot(b,vec3(.3,.6,.1));b=mix(b,mix(vec3(y),b,.8)*vec3(.15,.165,.20),lit);' +
    'vec3 g=L(texture2D(L0,v).rgb)*a0+L(texture2D(L1,v).rgb)*a1+L(texture2D(L2,v).rgb)*a2+L(texture2D(L3,v).rgb)*a3+L(texture2D(L4,v).rgb)*a4;' +
    'g+=texture2D(E,u).rgb*2.2+texture2D(H,u).rgb*1.5;g+=boom(b0)+boom(b1)+boom(b2)+boom(b3);' +
    'vec3 o=b+(1.-b)*(1.-exp(-g));o=pow(clamp(o,0.,1.),vec3(1./2.12));o+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/200.;gl_FragColor=vec4(o,1.);}';
  function prog(fs) {
    var p = gl.createProgram(); [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]].forEach(function (s) { var h = gl.createShader(s[0]); gl.shaderSource(h, s[1]); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); });
    gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link'); var U = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS), i, a; for (i = 0; i < n; i++) { a = gl.getActiveUniform(p, i).name; U[a] = gl.getUniformLocation(p, a); } return { p: p, u: U };
  }
  function tex(im, w, h) {
    var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(function (a) { gl.texParameteri(gl.TEXTURE_2D, a[0], a[1]); });
    if (im) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); return t;
  }
  function fbo(w, h) { var t = tex(null, w, h), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t: t, f: f, w: w, h: h }; }
  function pic(n) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = url(n); }); }
  var KEYS = ['cool', 'exh', 'air', 'fire'];
  function glow() {
    if (glow.p) return glow.p;
    var N = [F ? 'night' + F.replace('840', '1440') : 'night'].concat(KEYS.map(function (k) { return 'P_' + k + F; }), KEYS.map(function (k) { return 'Q_' + k + F; }), ['L_hot', 'L_cold', 'L_exh', 'L_air', 'L_fire']), c = 0;
    glow.p = Promise.all(N.map(function (n) { return pic(n).then(function (i) { c++; if (mode === 'live') bar(c / N.length); return i; }); })).then(function (I) {
      gl = gc.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: false }); if (!gl) throw new Error('no webgl');
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); G = { a: prog(F1), b: prog(F2), c: prog(F3) };
      var q = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      G.night = tex(I[0]); G.P = I.slice(1, 5).map(function (i) { return tex(i); }); G.Q = I.slice(5, 9).map(function (i) { return tex(i); }); G.L = I.slice(9).map(function (i) { return tex(i); });
      var w = +el.getAttribute('data-hq') || (small ? 960 : 1440); G.e = fbo(w, w / 1.5); G.h1 = fbo(360, 240); G.h2 = fbo(360, 240); ready = true;
    });
    return glow.p;
  }
  gc.addEventListener('webglcontextlost', function (e) { e.preventDefault(); ready = false; glow.p = null; gl = null; }); gc.addEventListener('webglcontextrestored', function () { if (mode === 'live') enter('live'); });
  var CH = JSON.parse(el.getAttribute('data-ch')), OFF = [0, .75, .5, .25], lvl = { cool: 0, exh: 0, air: 0, fire: 0 }, want = { cool: 1, exh: 1, air: 1, fire: 1 }, lit = 0, tc = 0, cyc = 0;
  function bind(i, t, u) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u, i); }
  function drawGlow(dt) {
    var th = thr, any = 0; KEYS.forEach(function (k) { lvl[k] += (want[k] - lvl[k]) * Math.min(1, dt * 5); any = Math.max(any, lvl[k]); }); lit += ((any > .02 ? .5 + .5 * any : 0) - lit) * Math.min(1, dt * 4);
    if (run) { tc += dt * (1.1 + 4.2 * th); cyc = (cyc + dt * (.42 + 1.55 * th)) % 1000; }
    var W = Math.min(small ? 1440 : 2880, Math.round(gc.clientWidth * scale * Math.min(window.devicePixelRatio || 1, 2.5))); if (Math.abs(gc.width - W) > 8) { gc.width = W; gc.height = Math.round(W / 1.5); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, G.e.f); gl.viewport(0, 0, G.e.w, G.e.h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(G.a.p);
    var P2 = Math.PI * 2, T = [tc * P2 * .9 % P2, (cyc - .3) * P2 % P2, tc * P2 * 1.5 % P2, cyc * P2 % P2];
    KEYS.forEach(function (k, i) { if (lvl[k] < .01) return; bind(0, G.P[i], G.a.u.P); bind(1, G.Q[i], G.a.u.Q); gl.uniform1f(G.a.u.th, T[i]); gl.uniform1f(G.a.u.lv, lvl[k] * (i === 1 ? .62 + .6 * th : 1)); gl.uniform1f(G.a.u.xr, i === 0 ? .62 : i === 1 ? .5 : .4); gl.uniform1i(G.a.u.k, i); gl.drawArrays(gl.TRIANGLES, 0, 3); });
    gl.disable(gl.BLEND); gl.useProgram(G.b.p); var src = G.e; for (var r = 0; r < 3; r++) { [[G.h1, 1, 0], [G.h2, 0, 1]].forEach(function (s) { gl.bindFramebuffer(gl.FRAMEBUFFER, s[0].f); gl.viewport(0, 0, 360, 240); bind(0, src.t, G.b.u.T); gl.uniform2f(G.b.u.d, s[1] * (1 + r * 1.2) / 360, s[2] * (1 + r * 1.2) / 240); gl.drawArrays(gl.TRIANGLES, 0, 3); src = s[0]; }); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, gc.width, gc.height); gl.useProgram(G.c.p); var u = G.c.u; bind(0, G.night, u.B); bind(1, G.e.t, u.E); bind(2, G.h2.t, u.H); G.L.forEach(function (t, i) { bind(3 + i, t, u['L' + i]); });
    gl.uniform1f(u.lit, lit); var pul = .75 + .25 * Math.sin(tc * P2 * .9), fr = 1 - (cyc * 4 % 1), sp = Math.pow(fr, 5);
    gl.uniform1f(u.a0, lvl.cool * (.26 + .16 * pul)); gl.uniform1f(u.a1, lvl.cool * (.42 + .22 * pul)); gl.uniform1f(u.a2, lvl.exh * (.18 + .42 * th + .22 * fr)); gl.uniform1f(u.a3, lvl.air * .30); gl.uniform1f(u.a4, lvl.fire * (.10 + 1.1 * sp));
    CH.forEach(function (c, i) { var f = (cyc - OFF[i]) % 1; if (f < 0) f += 1; gl.uniform3f(u['b' + i], c[0], c[1], lvl.fire * 1.25 * Math.exp(-f * 11)); }); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /* ---- the picture frames ---- */
  function blit(im, a) { if (!im) return; ctx.globalAlpha = a == null ? 1 : a; ctx.drawImage(im, 0, 0, cv.width, cv.height); ctx.globalAlpha = 1; }
  function frame(set, k) { var i = near(set, k); if (i && i !== frame.was) { if (cv.width !== i.naturalWidth) { cv.width = i.naturalWidth; cv.height = i.naturalHeight; } blit(i); frame.was = i; } return !!i; }

  /* ---- state ---- */
  var mode = '', run = !calm, thr = .3, ang = 0, vel = 0, apart = 0, goal = 0, step = 0, seen = false, last = 0, raf = 0, scale = 1, drag = null, auto = true, turnTo = null, covers = false, closing = false;
  var MODES = {
    live: { l: 'Throttle', v: 30, at: 0 }, run: { l: 'Engine speed', v: 40, at: 6 }, apart: { l: 'Take it apart', v: 0, at: 10 }, turn: { l: '', v: 0, at: null }
  };
  function bar(f) { load.hidden = f >= 1; load.firstChild.style.transform = 'scaleX(' + f + ')'; }
  function fit(c) {      /* close in on the engine on narrow screens, step back when it comes apart */
    var w = box.clientWidth, h = box.clientHeight, near_ = Math.min(h * (w > 760 ? .99 : 1.03), w / .70 / 1.5), far = Math.min(h * (w > 760 ? .99 : 1.03), w / .86 / 1.5), H = near_ + (far * (scr && w > 900 ? .92 : 1) - near_) * (mode === 'apart' || c === true ? apart : 0);
    scale = H * 1.5 / w; box.style.setProperty('--k', scale.toFixed(4)); tags(w, h, H);
  }
  /* names on the parts once everything is apart: name, spot on the part, end of its line (fractions of the picture), side the words stand on, 1 = also on phones */
  var TAGS = [['Ignition', .488, .088, .628, .052, 1, 1], ['Air intake', .588, .272, .70, .282, 1, 1], ['Fuel rail', .366, .255, .285, .205, -1, 0], ['Radiator', .258, .40, .205, .355, -1, 1], ['Valve cover', .14, .625, .14, .745, 1, 1], ['Cylinder head', .292, .60, .275, .765, 1, 0], ['Generator', .712, .70, .762, .744, 1, 1], ['Pistons and crank', .562, .752, .625, .832, 1, 1], ['Oil pan', .553, .858, .64, .888, 1, 0], ['Exhaust', .378, .905, .325, .872, -1, 1]], tg = null;
  function tags(w, h, H) {
    var on = mode === 'apart' && apart > .97; if (!tg) { if (!on) return; tg = document.createElement('div'); tg.className = 'lve-tags'; tg.setAttribute('aria-hidden', 'true');
      var pc = function (v) { return (v * 100).toFixed(2) + '%'; }; tg.innerHTML = '<svg width="100%" height="100%">' + TAGS.map(function (t) { return '<g' + (t[6] ? '' : ' class="x"') + '><line x1="' + pc(t[1]) + '" y1="' + pc(t[2]) + '" x2="' + pc(t[3]) + '" y2="' + pc(t[4]) + '"/><circle cx="' + pc(t[1]) + '" cy="' + pc(t[2]) + '" r="3"/></g>'; }).join('') + '</svg>' + TAGS.map(function (t) { return '<b class="' + (t[5] < 0 ? 'r' : 'l') + (t[6] ? '' : ' x') + '" style="' + (t[5] < 0 ? 'right:' + pc(1 - t[3]) : 'left:' + pc(t[3])) + ';top:' + pc(t[4]) + '">' + t[0] + '</b>'; }).join(''); box.appendChild(tg); }
    var z = $('.lve-z'), W = H * 1.5; tg.style.width = W + 'px'; tg.style.height = H + 'px'; tg.style.left = z.offsetLeft - W / 2 + 'px'; tg.style.top = z.offsetTop - H / 2 + 'px'; tg.classList.toggle('on', on);
  }
  function ui() {
    el.setAttribute('data-mode', mode); $$('.lve-tabs button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-m') === mode ? 'true' : 'false'); });
    sys.hidden = mode !== 'live'; cov.hidden = mode !== 'run'; sbox.hidden = mode === 'turn'; play.setAttribute('aria-label', run ? 'Pause' : 'Play'); play.classList.toggle('on', run); slab.textContent = MODES[mode].l; $$('.lve-say p').forEach(function (p) { p.hidden = p.getAttribute('data-m') !== mode; });
    hint.textContent = mode === 'apart' && !scr ? 'Drag to take it apart' : 'Drag to turn it'; $$('button', sys).forEach(function (b) { b.setAttribute('aria-pressed', want[b.getAttribute('data-s')] ? 'true' : 'false'); }); cov.setAttribute('aria-pressed', covers ? 'true' : 'false');
  }
  function enter(m, keep) {
    var was = mode; mode = m; frame.was = null; covers = false; if (!keep) { sl.value = MODES[m].v; if (m === 'live' || m === 'run') thr = MODES[m].v / 100; }
    closing = was === 'apart' && apart > .04 && SET.x.done === 20 && !calm; if (!closing) apart = 0; goal = 0; step = 0; vel = 0; run = auto = !calm;
    ui(); fit(); if (tg) tg.classList.remove('on'); bar(1); hint.classList.remove('off'); clearTimeout(enter.h); enter.h = setTimeout(function () { hint.classList.add('off'); }, m === 'apart' ? 900 : 4200);
    var tgt = MODES[m].at; turnTo = null;
    if (m === 'live') { glow().then(function () { bar(1); if (mode === 'live') { el.classList.add('glow'); wake(); } if (!(navigator.connection && navigator.connection.saveData)) setTimeout(function () { var g = get('s'); if (scr) g.then(function () { return get('r'); }).then(function () { return get('x'); }); }, scr ? 60 : 1200); }, function () { bar(1); el.classList.remove('glow'); if (scr) { get('s').then(function () { return get('r'); }).then(function () { return get('x'); }); return; } $('.lve-tabs [data-m="live"]').disabled = true; if (mode === 'live') enter('run'); }); if (!ready) bar(.04); }
    if (m !== 'live') el.classList.remove('glow');
    if (was && tgt !== null && SET.s.im && SET.s.done > 9 && !calm) turnTo = tgt;      /* turn the engine to where the next view starts */
    else if (tgt !== null) ang = tgt;
    var need = m === 'run' ? 'r' : m === 'apart' ? 'x' : m === 'turn' ? 's' : null, S;
    if (need) { S = SET[need]; S.on = function (f) { if (mode === m) bar(f); }; if (!S.p || S.done < S.n) bar(S.p ? S.done / S.n : .04); get(need).then(function () { if (mode === m) bar(1); }); }
    if (m !== 'live' && !SET.s.p) get('s'); wake();
  }
  function tick(t) {
    raf = 0; if (!seen || document.hidden) return; var dt = Math.min(.05, (t - last) / 1000 || .016), more = true; last = t;
    if (closing) {      /* back together first */
      apart -= dt * 2.6; var c_ = Math.round(Math.max(0, apart) * 20); if (c_ < 1) { closing = false; apart = 0; frame.was = null; frame('s', 10) || frame('x', 0); } else frame('x', c_ - 1); fit(true);
    } else if (turnTo !== null) {
      var d = ((turnTo - ang + 60) % 40 + 40) % 40 - 20, s = Math.sign(d) * Math.min(Math.abs(d), dt * (8 + Math.abs(d) * 5)); ang = (ang + s + 40) % 40; frame('s', Math.round(ang) % 40); if (Math.abs(d) < .3) { ang = turnTo; turnTo = null; frame.was = null; }
    } else if (mode === 'live') { if (ready) drawGlow(dt); else { more = false; if (!frame('s', 0) && still.complete && still.naturalWidth) { cv.width = still.naturalWidth; cv.height = still.naturalHeight; blit(still); } } if (ready && !run) { more = Math.abs(lvl.cool - want.cool) + Math.abs(lvl.exh - want.exh) + Math.abs(lvl.air - want.air) + Math.abs(lvl.fire - want.fire) > .01; } }
    else if (mode === 'run') {
      if (covers) frame('s', 6); else { if (run && SET.r.im && SET.r.done >= 5) step = (step + dt * (5 + 40 * thr)) % 40; var full = SET.r.done === 40, k = Math.floor(step); if (!full) k = k - k % (SET.r.done >= 20 ? 2 : SET.r.done >= 10 ? 4 : 8); if (!SET.r.im || !frame('r', k)) frame('s', 6); } more = run && !covers || SET.r.done < 40;
    } else if (mode === 'apart') {
      if (auto && SET.x.done === 20) { goal = Math.min(1, goal + dt * .34); sl.value = goal * 100; if (goal >= 1) { auto = false; run = false; ui(); } }
      apart += (goal - apart) * Math.min(1, dt * 11); if (Math.abs(goal - apart) < .002) apart = goal; var j = Math.round(apart * 20); if (j < 1) frame('s', 10) || frame('x', 0); else if (SET.x.im) frame('x', j - 1); fit(); more = apart !== goal || auto || SET.x.done < 20;
    } else {
      if (!drag) { if (Math.abs(vel) > .15) { ang += vel * dt; vel *= Math.pow(.04, dt); } else if (auto && run) ang += dt * 3.2; } ang = (ang % 40 + 40) % 40; frame('s', Math.round(ang) % 40); more = !!drag || Math.abs(vel) > .15 || auto && run || SET.s.done < 40;
    }
    if (more || turnTo !== null || closing) wake();
  }
  function wake() { if (!raf && seen) raf = requestAnimationFrame(tick); }

  /* ---- hands ---- */
  $$('.lve-tabs button').forEach(function (b) { b.addEventListener('click', function () { if (b.getAttribute('data-m') !== mode) enter(b.getAttribute('data-m')); }); });
  $$('button', sys).forEach(function (b) { b.addEventListener('click', function () { var k = b.getAttribute('data-s'); want[k] = want[k] ? 0 : 1; ui(); wake(); }); });
  cov.addEventListener('click', function () { covers = !covers; frame.was = null; ui(); wake(); });
  play.addEventListener('click', function () { run = !run; if (mode === 'apart') { auto = run; if (run && goal >= .99) { goal = 0; } } if (mode === 'turn') auto = run; ui(); wake(); });
  sl.addEventListener('input', function () { var v = sl.value / 100; if (mode === 'apart') { goal = v; auto = false; if (run) { run = false; ui(); } } else thr = v; wake(); });
  box.addEventListener('pointerdown', function (e) { if (scr && calm) return; if (e.button || e.target.closest('button,input,a')) return; drag = { x: e.clientX, y: e.clientY, l: e.clientX, t: e.timeStamp, on: false, g: goal, a: ang }; });
  window.addEventListener('pointermove', function (e) {
    if (!drag) return; var dx = e.clientX - drag.x; if (!drag.on) { if (Math.abs(dx) < 7) return; if (Math.abs(e.clientY - drag.y) > Math.abs(dx) * 1.3) { drag = null; return; } drag.on = true; hint.classList.add('off'); if (scr) held = pos; try { box.setPointerCapture(e.pointerId); } catch (x) {} if ((scr || mode !== 'apart') && mode !== 'turn') { var a = MODES[mode].at; enter('turn'); ang = a; drag.a = a; turnTo = null; closing = false; apart = 0; } auto = run = false; ui(); }
    if (mode === 'apart' && !scr) { goal = Math.max(0, Math.min(1, drag.g + dx / box.clientWidth * 1.5)); sl.value = goal * 100; }
    else { ang = drag.a - dx / box.clientWidth * 30; var dt = Math.max(8, e.timeStamp - drag.t) / 1000; vel = .6 * vel + .4 * (-(e.clientX - drag.l) / box.clientWidth * 30 / dt); drag.l = e.clientX; drag.t = e.timeStamp; } wake();
  });
  function up(e) { if (!drag) return; if (drag.on && mode === 'turn') { if (e.timeStamp - drag.t > 90) vel = 0; vel = Math.max(-60, Math.min(60, vel)); } drag = null; wake(); } window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  box.addEventListener('keydown', function (e) { var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d || e.target !== box || scr) return; e.preventDefault(); if (mode === 'apart') { goal = Math.max(0, Math.min(1, goal + d * .05)); sl.value = goal * 100; auto = false; } else { if (mode !== 'turn') { var a = MODES[mode].at; enter('turn'); ang = a; turnTo = null; } auto = run = false; ui(); ang += d; } wake(); });
  window.addEventListener('resize', function () { fit(closing); wake(); }, { passive: true }); document.addEventListener('visibilitychange', function () { last = performance.now(); wake(); });

  /* on the home page the scroll is the hand: the throttle opens, the covers turn to glass, then every part comes off in order */
  var P = [0, .33, .62], held = null, lis = $$('.lvs-steps li'), pos = 0;
  function track() { var b = el.getBoundingClientRect(), pin = $('.lvs-pin'), t = parseFloat(getComputedStyle(pin).top) || 0; return Math.max(0, Math.min(1, (t - b.top) / Math.max(1, b.height - pin.offsetHeight))); }
  function follow() {
    pos = track(); el.style.setProperty('--p', pos.toFixed(4)); var b = el.getBoundingClientRect(), H = window.innerHeight; document.documentElement.classList.toggle('lvs-on', b.top < H * .3 && b.bottom > H * .55); if (held !== null) { if (Math.abs(pos - held) < .035) return; held = null; }
    var i = pos < P[1] ? 0 : pos < P[2] ? 1 : 2, m = ['live', 'run', 'apart'][i]; lis.forEach(function (l, k) { l.classList.toggle('on', k === i); $('button', l).setAttribute('aria-current', k === i ? 'step' : 'false'); });
    if (!mode || !look.did) return; if (m !== mode) { enter(m, true); auto = false; run = true; }
    if (i < 2) thr = i ? .25 + .75 * (pos - P[1]) / (P[2] - P[1]) : .08 + 1.05 * pos / P[1]; else goal = Math.max(0, Math.min(1, (pos - P[2] - .05) / .27)); wake();
  }
  if (scr) {
    if (calm) lis.forEach(function (l) { l.classList.add('on'); }); else { window.addEventListener('scroll', follow, { passive: true }); window.addEventListener('resize', follow, { passive: true }); }
    lis.forEach(function (l, k) { $('button', l).addEventListener('click', function () { if (calm) return; held = null; var pin = $('.lvs-pin'), t = parseFloat(getComputedStyle(pin).top) || 0; window.scrollTo({ top: window.pageYOffset + el.getBoundingClientRect().top - t + [.10, .45, .95][k] * (el.offsetHeight - pin.offsetHeight), behavior: 'smooth' }); }); });
  }

  /* it starts when it is first looked at, and rests when it is not */
  var still = $('.lve-still'); mode = 'live'; ui(); fit();
  function look(on) { seen = on; if (on) { last = performance.now(); if (!look.did) { look.did = 1; mode = ''; enter('live'); if (scr && !calm) follow(); } wake(); } }
  if (window.IntersectionObserver) new IntersectionObserver(function (e) { look(e[e.length - 1].isIntersecting); }, { rootMargin: scr ? '70% 0px' : '120px' }).observe(box); else look(true);
  el._t = { enter: enter, get: function () { return { mode: mode, ang: ang, apart: apart, ready: ready, set: SET, lit: lit, scale: scale }; }, hold: function (tt, c) { run = false; tc = tt; cyc = c; lit = .99; KEYS.forEach(function (k) { lvl[k] = want[k]; }); drawGlow(0); } };
})();
