/* AeroAssist home page — HX redesign v6.0. No dependencies. */
(function(){
  'use strict';
  var root=document.querySelector('.hx'); if(!root) return;
  document.documentElement.classList.add('hx-js');
  window.hxReady=true;
  var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s,c){return (c||document).querySelector(s);}
  function $$(s,c){return Array.prototype.slice.call((c||document).querySelectorAll(s));}
  function mmss(sec){sec=Math.max(0,Math.round(sec));var m=Math.floor(sec/60),s=sec%60;return m+':'+(s<10?'0':'')+s;}
  function onView(el,fn,opt){
    if(!('IntersectionObserver' in window)){fn(true);return;}
    new IntersectionObserver(function(es){es.forEach(function(e){fn(e.isIntersecting,e);});},opt||{threshold:.15}).observe(el);
  }

  /* ---------- reveal on scroll + stat count-up ---------- */
  var rvs=$$('.hx .rv, .hx-stat');
  if('IntersectionObserver' in window && !reduce){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){
      if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);if(e.target.classList.contains('hx-stat'))count(e.target);}
    });},{threshold:0,rootMargin:'0px 0px 12% 0px'});
    rvs.forEach(function(el){io.observe(el);});
  } else rvs.forEach(function(el){el.classList.add('in');});
  function count(el){
    var n=el.querySelector('[data-to]'); if(!n) return;
    var to=+n.dataset.to, t0=null, d=1400;
    function f(t){if(!t0)t0=t;var p=Math.min(1,(t-t0)/d);p=1-Math.pow(1-p,3);n.textContent=Math.round(to*p);if(p<1)requestAnimationFrame(f);}
    requestAnimationFrame(f);
  }

  /* ==========================================================
     4. COMMAND CONSOLE — simulated docked network
     ========================================================== */
  (function(){
    var svg=$('#hxMap'); if(!svg) return;
    var NS='http://www.w3.org/2000/svg', W=600, H=380;
    function el(n,a,p){var e=document.createElementNS(NS,n);for(var k in a)e.setAttribute(k,a[k]);(p||svg).appendChild(e);return e;}
    /* streets: a deterministic grid with a couple of arterials */
    var g=el('g',{'stroke':'rgba(255,255,255,.07)','stroke-width':1,fill:'none'});
    var xs=[40,92,150,205,262,318,372,430,486,540], ys=[36,84,132,186,236,288,338];
    xs.forEach(function(x){el('line',{x1:x,y1:0,x2:x,y2:H},g);});
    ys.forEach(function(y){el('line',{x1:0,y1:y,x2:W,y2:y},g);});
    var a=el('g',{stroke:'rgba(255,255,255,.16)','stroke-width':2.2,fill:'none'});
    el('line',{x1:0,y1:186,x2:W,y2:186},a); el('line',{x1:318,y1:0,x2:318,y2:H},a);
    el('path',{d:'M0 360 L230 120 L600 40'},a);
    /* blocks */
    var b=el('g',{fill:'rgba(255,255,255,.025)'});
    for(var i=0;i<xs.length-1;i++)for(var j=0;j<ys.length-1;j++){ if((i*7+j*3)%5===0) el('rect',{x:xs[i]+6,y:ys[j]+6,width:xs[i+1]-xs[i]-12,height:ys[j+1]-ys[j]-12},b); }
    /* docks with coverage rings */
    var DOCKS=[{x:150,y:262,n:'DOCK 01'},{x:430,y:110,n:'DOCK 02'}];
    DOCKS.forEach(function(d){
      el('circle',{cx:d.x,cy:d.y,r:150,fill:'rgba(89,227,216,.025)',stroke:'rgba(89,227,216,.22)','stroke-dasharray':'3 5'});
      el('rect',{x:d.x-7,y:d.y-7,width:14,height:14,fill:'#080A0E',stroke:'#D6B26C','stroke-width':1.5});
      el('rect',{x:d.x-2.5,y:d.y-2.5,width:5,height:5,fill:'#D6B26C'});
      var R=d.x>300, t=el('text',{x:d.x+(R?-12:12),y:d.y+22,'text-anchor':R?'end':'start',fill:'rgba(214,178,108,.85)','font-size':9,'font-family':'IBM Plex Mono','letter-spacing':1.2}); t.textContent=d.n;
    });
    var path=el('line',{stroke:'rgba(89,227,216,.6)','stroke-width':1.2,'stroke-dasharray':'4 4',x1:0,y1:0,x2:0,y2:0,opacity:0});
    var ping=el('g',{opacity:0});
    var pr1=el('circle',{r:8,fill:'none',stroke:'#FF6B5E','stroke-width':1.5},ping);
    var pr2=el('circle',{r:3.5,fill:'#FF6B5E'},ping);
    var orbit=el('circle',{r:26,fill:'none',stroke:'rgba(89,227,216,.45)','stroke-width':1,'stroke-dasharray':'2 4',opacity:0});
    var ac=el('g',{opacity:0});
    el('path',{d:'M0 -8 L6 6 L0 3 L-6 6 Z',fill:'#59E3D8'},ac);
    el('circle',{r:13,fill:'none',stroke:'rgba(89,227,216,.35)'},ac);

    var CALLS=[
      {t:'Burglary in progress',p:1,g:'C3',x:236,y:214},{t:'Vehicle collision',p:2,g:'F1',x:470,y:58},
      {t:'Smoke reported',p:2,g:'B6',x:96,y:312},{t:'Alarm, commercial',p:3,g:'D4',x:350,y:252},
      {t:'Missing child',p:1,g:'E2',x:520,y:160},{t:'Welfare check',p:3,g:'A5',x:60,y:200},
      {t:'Shots heard',p:1,g:'D2',x:300,y:96},{t:'Brush fire',p:2,g:'B7',x:200,y:350}
    ];
    var q=$('#hxQ'), lab=$('#hxMapLab');
    var F={alt:$('#hxCAlt'),gs:$('#hxCGs'),eta:$('#hxCEta'),bat:$('#hxCBat'),ph:$('#hxCPh')};
    var queue=[], ci=0, cur=null, st=null, visible=false, raf=0, bat=96;
    function stamp(){var s=Math.floor(Math.random()*200)+8;return mmss(s);}
    function pushCall(){var c=CALLS[ci++%CALLS.length]; queue.unshift({c:c,ts:stamp()}); if(queue.length>4) queue.pop();}
    function drawQ(){
      q.innerHTML=queue.map(function(o,k){
        var on=cur&&o.c===cur; return '<li class="'+(on?'on':'')+'"><span class="p p'+o.c.p+'">P'+o.c.p+'</span><span class="t">'+o.c.t+'</span>'+
          '<span class="m">Grid '+o.c.g+' · '+o.ts+(on?'<span class="st">'+(st?st.ph:'')+'</span>':'')+'</span></li>';
      }).join('');
    }
    function nearest(c){var best=DOCKS[0],bd=1e9;DOCKS.forEach(function(d){var dd=Math.hypot(d.x-c.x,d.y-c.y);if(dd<bd){bd=dd;best=d;}});return {d:best,dist:bd};}
    function start(){
      pushCall(); cur=queue[0].c; var n=nearest(cur);
      st={d:n.d,dist:n.dist,t0:performance.now(),ph:'DISPATCH',tr:Math.max(2600,n.dist*16)};
      ping.setAttribute('transform','translate('+cur.x+' '+cur.y+')'); ping.setAttribute('opacity',1);
      path.setAttribute('x1',n.d.x);path.setAttribute('y1',n.d.y);path.setAttribute('x2',cur.x);path.setAttribute('y2',cur.y);
      orbit.setAttribute('cx',cur.x);orbit.setAttribute('cy',cur.y);
      lab.textContent='XR-2 · '+n.d.n+' → GRID '+cur.g;
      drawQ();
    }
    function setPh(p){if(st.ph!==p){st.ph=p;F.ph.textContent=p;drawQ();}}
    function frame(now){
      if(!visible){raf=0;return;}
      raf=requestAnimationFrame(frame);
      if(!st) return;
      var t=now-st.t0, d=st.d, tr=st.tr, T1=900, T2=T1+1100, T3=T2+tr, T4=T3+5200, T5=T4+tr*.8;
      var pulse=(now%1400)/1400; pr1.setAttribute('r',6+pulse*16); pr1.setAttribute('opacity',1-pulse);
      var x=d.x,y=d.y,alt=0,gs=0,eta=(T3-t)/1000,rot=0;
      var ang=Math.atan2(cur.y-d.y,cur.x-d.x)*180/Math.PI+90;
      if(t<T1){setPh('DISPATCH');ac.setAttribute('opacity',0);path.setAttribute('opacity',.25);}
      else if(t<T2){setPh('LAUNCH');var p=(t-T1)/(T2-T1);alt=Math.round(p*320);ac.setAttribute('opacity',1);path.setAttribute('opacity',.8);rot=ang;}
      else if(t<T3){setPh('EN ROUTE');var p2=(t-T2)/tr,e=p2<.5?2*p2*p2:1-Math.pow(-2*p2+2,2)/2;x=d.x+(cur.x-d.x)*e;y=d.y+(cur.y-d.y)*e;alt=320;gs=Math.round(30+Math.sin(p2*Math.PI)*8);rot=ang;}
      else if(t<T4){setPh('ON SCENE');var o=(t-T3)/1000*0.9;x=cur.x+Math.cos(o)*26;y=cur.y+Math.sin(o)*26;alt=310;gs=9;eta=0;rot=o*180/Math.PI+180;orbit.setAttribute('opacity',1);}
      else if(t<T5){setPh('RETURN');orbit.setAttribute('opacity',0);ping.setAttribute('opacity',.25);var p3=(t-T4)/(T5-T4);x=cur.x+(d.x-cur.x)*p3;y=cur.y+(d.y-cur.y)*p3;alt=Math.round(320-p3*120);gs=34;eta=0;rot=ang+180;}
      else {ac.setAttribute('opacity',0);path.setAttribute('opacity',0);ping.setAttribute('opacity',0);bat=bat<70?96:bat-3;st=null;setTimeout(start,700);return;}
      ac.setAttribute('transform','translate('+x.toFixed(1)+' '+y.toFixed(1)+') rotate('+rot.toFixed(1)+')');
      if(now-(frame.l||0)>250){frame.l=now;
        F.alt.textContent=alt+' ft'; F.gs.textContent=gs+' mph'; F.eta.textContent=eta>0?mmss(eta):'—';
        F.bat.textContent=Math.round(bat-(t>T2?Math.min(6,(t-T2)/4000):0))+'%';
      }
    }
    pushCall();pushCall();pushCall();drawQ();
    onView(svg.closest('.hx-con'),function(v){visible=v; if(v){ if(!st&&!frame.started){frame.started=1;start();} if(!raf) raf=requestAnimationFrame(frame);} });
    document.addEventListener('visibilitychange',function(){ if(document.hidden){visible=false;} });
    if(reduce){ /* static picture */ visible=false; start(); ac.setAttribute('opacity',1); ac.setAttribute('transform','translate('+((st.d.x+cur.x)/2)+' '+((st.d.y+cur.y)/2)+')'); path.setAttribute('opacity',.8); F.ph.textContent='EN ROUTE'; }
  })();

  /* ==========================================================
     6. BUTTONS — light follows the pointer across the gold, and
        each button leans a few pixels toward the cursor
     ========================================================== */
  (function(){
    if(reduce||!window.matchMedia||!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    function bind(b){
      if(b.dataset.hxm) return; b.dataset.hxm='1';
      var r=null;
      b.addEventListener('pointerenter',function(){r=b.getBoundingClientRect();});
      b.addEventListener('pointermove',function(e){
        if(!r) r=b.getBoundingClientRect();
        var x=e.clientX-r.left, y=e.clientY-r.top;
        b.style.setProperty('--mx',x+'px'); b.style.setProperty('--my',y+'px');
        b.style.translate=((x/r.width-.5)*4).toFixed(1)+'px '+((y/r.height-.5)*3).toFixed(1)+'px';
      });
      b.addEventListener('pointerleave',function(){r=null;b.style.translate='';b.style.removeProperty('--mx');b.style.removeProperty('--my');});
    }
    function scan(){ $$('.hx-btn').forEach(bind); }
    scan(); window.addEventListener('load',scan);
  })();
})();

/* Header: a "Play the game" button beside "Book a briefing", and in the phone menu */
(function () {
  function add() {
    if (document.querySelector('.aa-play')) return;
    var live = /aeroassist\.us$/.test(location.hostname), href = live ? '/game/' : 'game/index.html';
    var as = document.querySelectorAll('a.btn.btn-primary');
    for (var i = 0; i < as.length; i++) {
      var a = as[i];
      if (!/book a briefing/i.test(a.textContent) || a.closest('main')) continue;
      var g = document.createElement('a');
      g.className = 'btn aa-play' + (a.classList.contains('mm-cta-sm') ? ' mm-cta-sm' : '');
      g.href = href; g.textContent = 'Play the game';
      a.parentNode.insertBefore(g, a);
    }
  }
  if (document.readyState !== 'loading') add(); else document.addEventListener('DOMContentLoaded', add);
})();

/* ==========================================================
   1b. HERO SHOWCASE (v6.9) — a tab per aircraft (five still pictures each, the XR-5 in live 3D) and a tab of films.
      The hero moves on by itself: through a tab's slides, then to the next tab.
   ========================================================== */
(function(){
  'use strict';
  var sec=document.querySelector('.hx-show'), st=document.getElementById('hxSx'); if(!sec||!st) return;
  var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var data=[]; try{data=JSON.parse(document.getElementById('hxSxData').textContent);}catch(e){}
  var figs=[].slice.call(st.querySelectorAll('.sx-img')), tabs=[].slice.call(sec.querySelectorAll('.sx-tab')), bars=[].slice.call(sec.querySelectorAll('.sx-prog i'));
  var cap=sec.querySelector('.sx-cap'), eN=document.getElementById('hxSxN'), eC=document.getElementById('hxSxC'), eH=document.getElementById('hxSxH'), eL=document.getElementById('hxSxL'), eA=document.getElementById('hxSxA');
  var DUR=5200, DUR3D=16000, dur=DUR, set=0, idx=0, timer=null, early=null, paused=false, visible=true, held=false, box=null, lean=navigator.connection&&navigator.connection.saveData;
  sec.style.setProperty('--sxdur',DUR+'ms');
  function slides(s){return figs.filter(function(f){return +f.getAttribute('data-set')===s;});}
  function load(f){if(!f) return; [].forEach.call(f.querySelectorAll('img[data-src]'),function(im){if(im.getAttribute('data-srcset')){im.srcset=im.getAttribute('data-srcset'); im.removeAttribute('data-srcset');} im.src=im.getAttribute('data-src'); im.removeAttribute('data-src');});}
  /* give a slide's films their files: when the slide shows, or a few seconds before its turn so it starts at once. Which copy a film plays depends on the line
     (AAFilm in aa-refine.js); the short card loops, three at a time, have a lighter copy (data-src-av) for lines under 12 Mbit/s */
  function prime(f,early){ if(!f||reduce||lean||!window.AAFilm) return; [].forEach.call(f.querySelectorAll('video'),function(v){ if(v.fed) return; var A=window.AAFilm;
    if(v.hasAttribute('data-film-src')){v.fed=1; A.feed(v,v);}
    else if(v.getAttribute('data-src')){v.fed=1; if(early) v.preload='auto'; v.addEventListener('playing',function(){v.classList.add('go');},{once:true});
      v.src=(A.T&&A.T<12&&A.av1&&v.getAttribute('data-src-av'))||v.getAttribute('data-src'); v.removeAttribute('data-src'); v.primed=1;} }); }
  /* films: the silent loops only play while their slide is the one showing, and never on a data-saver connection or with motion turned down */
  function play(f,on){if(!f) return; if(on&&!box) prime(f); [].forEach.call(f.querySelectorAll('video'),function(v){ v.want=on&&!reduce&&!lean&&!box;
    if(v.want){ if(v.primed){ var p=v.play(); if(p&&p.catch) p.catch(function(){}); } }
    else if(!v.paused){ try{v.pause();}catch(e){} } });}
  function curFig(){return slides(set)[idx];}
  function live3d(){return set===0&&sec.classList.contains('has-xr3d');}   /* the XR-5 tab shows the live 3D aircraft (hero3d.js) */
  function show(s,i){
    var list=slides(s); if(!list.length) return; sec.setAttribute('data-set',s);
    var newSet=s!==set, prevIdx=idx; set=s; idx=(i+list.length)%list.length;
    var cur=list[idx], nxt=list[(idx+1)%list.length]; load(cur);
    if(document.readyState==='complete') load(nxt); else window.addEventListener('load',function(){load(nxt);},{once:true});   /* the first picture has the line to itself */
    figs.forEach(function(f){var on=f===cur; f.classList.toggle('on',on); f.setAttribute('aria-hidden',on?'false':'true'); play(f,on&&visible);});
    if(cur.getAttribute('data-kind')==='video'&&(newSet||idx!==prevIdx)){var fv=cur.querySelector('video'); if(fv&&fv.readyState){try{fv.currentTime=0;}catch(e){}}}   /* the wide film starts from the top each time its slide comes up */
    sec.setAttribute('data-kind',cur.getAttribute('data-kind')||'img'); dur=+cur.getAttribute('data-dur')||DUR; sec.style.setProperty('--sxdur',dur+'ms');
    if(bars[0]) bars[0].parentNode.style.gridTemplateColumns='repeat('+list.length+',minmax(0,1fr))';
    tabs.forEach(function(t,j){t.classList.toggle('on',j===s); t.setAttribute('aria-selected',j===s?'true':'false');});
    bars.forEach(function(b,j){b.hidden=j>=list.length; b.classList.remove('run'); b.classList.toggle('done',j<idx);}); if(bars[idx]){void bars[idx].offsetWidth; bars[idx].classList.add('run');}
    var d=data[s]||{}, c=cur.getAttribute('data-cap')||'';
    function fill(){if(live3d()){eN.textContent='3D'; eC.textContent='Drag to turn';} else {eN.textContent=(idx<9?'0':'')+(idx+1); eC.textContent=c;} if(d.href){if(eH) eH.textContent=d.h; if(eL) eL.textContent=d.l||''; eA.href=d.href; eA.querySelector('span').textContent=d.more;}}
    if(newSet&&cap&&!reduce){cap.classList.add('swap'); setTimeout(function(){fill(); cap.classList.remove('swap');},300);} else fill();
    schedule();
  }
  /* on from here: the next slide of this tab, and after its last one the next tab. The live 3D aircraft gets a longer turn, and keeps the stage once the visitor has taken hold of it */
  function upcoming(){var n=slides(set).length; return idx+1<n&&!live3d()?[set,idx+1]:[(set+1)%tabs.length,0];}
  function next(){var u=upcoming(); show(u[0],u[1]);}
  function schedule(){halt(); if(!visible||reduce||box) return; var d=live3d()?DUR3D:dur; if(live3d()?held:paused) return;
    timer=setTimeout(next,d); early=setTimeout(function(){var u=upcoming(), f=slides(u[0])[u[1]]; load(f); prime(f,true);},Math.max(0,d-7000));}
  function halt(){clearTimeout(timer); clearTimeout(early);}
  tabs.forEach(function(t,j){
    t.addEventListener('click',function(){show(j,0);});
    t.addEventListener('pointerenter',function(){var f=slides(j)[0]; load(f); prime(f,true);});
    t.addEventListener('focus',function(){load(slides(j)[0]);});
  });
  bars.forEach(function(b,j){b.addEventListener('click',function(){show(set,j);});});
  sec.addEventListener('xr3d',function(){show(set,idx);});
  sec.addEventListener('xr3d-off',function(){held=false; show(set,idx);});   /* the 3D stepped aside (graphics lost, or too slow on this device): the still pictures carry on */
  sec.addEventListener('xr3d-hold',function(){held=true; if(live3d()) halt();});
  sec.addEventListener('xr3d-busy',function(){if(live3d()) schedule();});   /* the pointer is moving over the aircraft: it keeps the stage a while longer */
  st.addEventListener('keydown',function(e){if(live3d()) return; if(e.key==='ArrowRight')show(set,idx+1); if(e.key==='ArrowLeft')show(set,idx-1);});
  sec.addEventListener('mouseenter',function(e){ if(e.pointerType==='touch') return; paused=true; sec.classList.add('paused'); halt();});
  sec.addEventListener('mouseleave',function(){paused=false; sec.classList.remove('paused'); schedule();});
  var x0=null; st.addEventListener('touchstart',function(e){x0=e.touches[0].clientX;},{passive:true});
  st.addEventListener('touchend',function(e){if(x0===null) return; var dx=e.changedTouches[0].clientX-x0; x0=null; if(live3d()) return; if(Math.abs(dx)>40) show(set,idx+(dx<0?1:-1));});
  if('IntersectionObserver' in window) new IntersectionObserver(function(es){visible=es[0].isIntersecting; play(curFig(),visible); if(visible) schedule(); else halt();},{threshold:.2}).observe(sec);
  document.addEventListener('visibilitychange',function(){visible=!document.hidden; play(curFig(),visible); if(visible) schedule(); else halt();});
  /* a film with sound opens in a player over the page; the hero waits behind it */
  function openFilm(b){
    if(box) return; var title=b.getAttribute('data-title')||'Film';
    box=document.createElement('div'); box.className='sx-box'+(b.hasAttribute('data-wide')?' wide':''); box.setAttribute('role','dialog'); box.setAttribute('aria-modal','true'); box.setAttribute('aria-label',title);
    box.innerHTML='<div class="sx-box-in"><div class="sx-box-h"><span></span><button type="button" class="sx-box-x" aria-label="Close the film"><i></i></button></div><video controls playsinline preload="auto"></video></div>';
    box.querySelector('span').textContent=title; var v=box.querySelector('video'), x=box.querySelector('.sx-box-x'); v.want=1;
    halt(); play(curFig(),false); document.body.appendChild(box); if(window.AAFilm) window.AAFilm.feed(v,b); else v.src=b.getAttribute('data-film-src'); document.documentElement.classList.add('sx-box-open');
    function close(){ if(!box) return; document.removeEventListener('keydown',key); v.want=0; try{v.pause();}catch(e){} v.removeAttribute('src'); try{v.load();}catch(e){} box.parentNode.removeChild(box); box=null; document.documentElement.classList.remove('sx-box-open'); play(curFig(),visible); schedule(); try{b.focus({preventScroll:true});}catch(e){} }
    function key(e){ if(e.key==='Escape'){e.preventDefault(); close();} else if(e.key==='Tab'){ e.preventDefault(); (document.activeElement===x?v:x).focus(); } }
    box.addEventListener('click',function(e){ if(e.target===box||(e.target.closest&&e.target.closest('.sx-box-x'))) close(); });
    document.addEventListener('keydown',key); v.addEventListener('ended',function(){setTimeout(close,900);});
    x.focus(); var p=v.play(); if(p&&p.catch) p.catch(function(){});
  }
  st.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('button[data-film-src]'); if(b){e.preventDefault(); openFilm(b);}});
  /* index.html#xr5b (or #show-xr5b) opens that aircraft's tab */
  function fromHash(){var h=(location.hash||'').replace(/^#(show-)?/,''); if(!h) return -1; for(var k=0;k<tabs.length;k++){if(tabs[k].getAttribute('data-key')===h) return k;} return -1;}
  /* the free part of the frame starts where the headline's text really ends, so the aircraft never sits under the words */
  var h1=sec.querySelector('.hx-h1');
  function fit(){
    var cp=sec.querySelector('.sx-copy');
    if(!h1||getComputedStyle(st).position!=='absolute'){st.style.removeProperty('--rx0'); st.style.removeProperty('--bx0'); if(cp) cp.style.removeProperty('--copyw'); return;}
    var s=st.getBoundingClientRect(), r=document.createRange(), mx=0, w=document.createTreeWalker(h1,NodeFilter.SHOW_TEXT,null), n, rs, k;
    while((n=w.nextNode())){ r.selectNodeContents(n); rs=r.getClientRects(); for(k=0;k<rs.length;k++){ if(rs[k].width>1) mx=Math.max(mx,rs[k].right); } }
    /* the films stand clear of the buttons and the badges too, which reach further right than the headline */
    var bx=mx; [].forEach.call(sec.querySelectorAll('.sx-copy .hx-btns > *, .sx-copy .hx-specs > *'),function(el){var q=el.getBoundingClientRect(); if(q.width) bx=Math.max(bx,q.right);});
    if(bx>0) st.style.setProperty('--bx0',Math.round(bx-s.left+26)+'px');
    if(mx>0){ st.style.setProperty('--rx0',Math.round(mx-s.left+30)+'px');
      if(cp) cp.style.setProperty('--copyw',Math.max(300,Math.round(mx-cp.getBoundingClientRect().left))+'px'); }   /* the paragraph keeps to the headline's width */
  }
  fit(); window.addEventListener('resize',fit); window.addEventListener('load',fit);
  if(document.fonts&&document.fonts.ready) document.fonts.ready.then(fit);
  var start=fromHash(); show(start<0?0:start,0);
  if(start>0&&sec.scrollIntoView) sec.scrollIntoView();
  window.addEventListener('hashchange',function(){var k=fromHash(); if(k>=0){show(k,0); sec.scrollIntoView&&sec.scrollIntoView({behavior:reduce?'auto':'smooth'});}});
})();

/* ==========================================================
   1c. THE XR-5 IN LIVE 3D (hero3d.js) — the hero opens as a picture, so the page is there at once. The 3D is a quarter of a megabyte
       and keeps the graphics chip busy, so it comes
       - by itself, a moment after everything else, on a machine with strong graphics of its own;
       - when the visitor presses "Turn it in 3D" on every other machine that can draw it (graphics built into the processor, little memory).
       A device that drew it too slowly (hero3d.js notes that) gets the key for the next two weeks. It is not offered on a data-saver connection
       or without real graphics hardware.
   ========================================================== */
(function(){
  'use strict';
  var X=window.XR3D, sec=document.querySelector('.hx-show'), st=document.getElementById('hxSx'), fr=sec&&sec.querySelector('.sx-frame'); if(!X||!X.src||!st||!fr) return;
  var asked=false, b=null, phone=matchMedia('(max-width:760px),(max-width:1100px) and (orientation:portrait)');
  function power(){   /* AAPower (aa-refine.js): 0 no 3D here, 1 when asked, 2 by itself; a device that drew it too slowly in the last two weeks is asked too */
    var p=X.force?2:window.AAPower?window.AAPower():1; try{ if(p===2&&!X.force&&Date.now()-(+localStorage.getItem('xr3d-off')||0)<12096e5) p=1; }catch(e){} return p;
  }
  function start(){ if(asked) return; asked=true; if(b) b.classList.add('busy');
    var l=document.createElement('link'); l.rel='stylesheet'; l.href=X.css; document.head.appendChild(l);
    var s=document.createElement('script'); s.src=X.src; s.onerror=away; document.body.appendChild(s); }
  function away(){ if(b){ b.remove(); b=null; } }
  function place(){ if(b) (phone.matches?st:fr).appendChild(b); }
  function offer(){ b=document.createElement('button'); b.type='button'; b.className='hx-ask3d'; b.innerHTML='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.6l5.6 3.1v6.6L8 14.4l-5.6-3.1V4.7z"/><path d="M2.6 4.8L8 7.9l5.4-3.1M8 7.9v6.3"/></svg><span>Turn it in 3D</span>';
    b.addEventListener('click',function(){start();}); place(); if(phone.addEventListener) phone.addEventListener('change',place); requestAnimationFrame(function(){b&&b.classList.add('in');}); }
  sec.addEventListener('xr3d',away); sec.addEventListener('xr3d-off',away);
  function go(){ setTimeout(function(){ (window.requestIdleCallback||setTimeout)(function(){ var p=power(); if(p===2) start(); else if(p===1) offer(); },{timeout:2500}); },900); }
  if(document.readyState==='complete') go(); else window.addEventListener('load',go);
})();
