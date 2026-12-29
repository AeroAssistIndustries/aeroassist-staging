/* The response-gap model and the cost comparison (Plan a deployment) and the call types (Solutions). They came off the home page on Dec 24, 2026;
   only those two pages load this file. No dependencies. */
(function(){
  'use strict';
  if(!document.querySelector('.hx-tool')) return;
  var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s,c){return (c||document).querySelector(s);}
  function $$(s,c){return Array.prototype.slice.call((c||document).querySelectorAll(s));}
  function mmss(sec){sec=Math.max(0,Math.round(sec));var m=Math.floor(sec/60),s=sec%60;return m+':'+(s<10?'0':'')+s;}

  /* ---------- range inputs: filled track ---------- */
  function fillRange(r){var p=(r.value-r.min)/(r.max-r.min)*100;r.style.setProperty('--p',p+'%');}
  $$('.hx input[type=range]').forEach(function(r){fillRange(r);r.addEventListener('input',function(){fillRange(r);});});

  /* ==========================================================
     2. RESPONSE GAP MODEL
     ========================================================== */
  (function(){
    var g=$('#hxGround'), d=$('#hxDist'), c=$('#hxCalls'); if(!g) return;
    var LAUNCH=22, CRUISE=35; /* s to airborne; mph cruise */
    function calc(){
      var gMin=+g.value, dist=+d.value, calls=+c.value;
      $('#hxOGround').textContent=gMin.toFixed(1)+' min';
      $('#hxODist').textContent=dist.toFixed(1)+' mi';
      $('#hxOCalls').textContent=calls;
      var air=LAUNCH+(dist/CRUISE)*3600, grd=gMin*60, mx=Math.max(air,grd)*1.04;
      var pa=air/mx*100, pg=grd/mx*100;
      $('#hxFAir').style.width=pa+'%'; $('#hxPAir').style.left=pa+'%';
      $('#hxFGrd').style.width=pg+'%'; $('#hxPGrd').style.left=pg+'%';
      $('#hxTAir').textContent=mmss(air); $('#hxTGrd').textContent=mmss(grd);
      var gap=grd-air, v=$('#hxGap'), cp=$('#hxGapCopy'), k=$('#hxGapK');
      if(gap>0){
        v.textContent='+'+mmss(gap); v.classList.remove('late'); k.textContent='Eyes on scene, ahead of the first unit';
        cp.textContent='Across '+calls+' calls a day, that is '+(gap*calls/3600).toFixed(1)+' hours of aerial awareness every day that you do not have today.';
      } else {
        v.textContent='−'+mmss(-gap); v.classList.add('late'); k.textContent='Ground unit arrives first';
        cp.textContent='At this distance a dock sits too far out. Move a dock closer, or hold the outer edge of the sector with an XR-3.';
      }
    }
    [g,d,c].forEach(function(el){el.addEventListener('input',calc);});
    calc();
  })();

  /* ==========================================================
     3. CALL TYPES
     ========================================================== */
  (function(){
    var list=$('#hxCtList'), det=$('#hxCtD'); if(!list) return;
    var LV={Highest:4,High:3,Moderate:2};
    var D=[
      {n:'Armed subject / robbery',s:'PRIORITY ONE',v:'Highest',plat:'XR-3',sensor:'EO + thermal',hold:'Long hold',
       c:'The call where arriving blind costs the most. Overhead video gives responders a count of subjects, a direction of travel and a layout of the property before anyone steps out of a vehicle.',
       w:['Units approach on a caller description alone','Containment set after arrival, often too late','No view of a rear exit or second subject'],
       a:['Subject count and location before arrival','Perimeter placed on real geometry, not guesswork','Continuous view while the scene develops']},
      {n:'Structure fire',s:'PRIORITY ONE',v:'Highest',plat:'XR-3',sensor:'Thermal',hold:'Long hold',
       c:'Thermal from above shows where a fire actually is and where it is going, which changes the interior approach and tells command whether the roof is a place anyone should be.',
       w:['Size-up happens from the street on arrival','Roof and rear conditions unknown','Hot spots found by walking the structure'],
       a:['360-degree size-up before the first engine arrives','Heat behavior visible through smoke','Overhaul guided by thermal instead of guesswork']},
      {n:'Missing person / search',s:'TIME CRITICAL',v:'Highest',plat:'XR-3',sensor:'Thermal',hold:'Long hold',
       c:'Search is arithmetic: area covered per minute. One aircraft with thermal covers ground that would take a dozen people on foot, and it works in the dark, which is when most searches happen.',
       w:['Ground search grids consume every available unit','Darkness and terrain stall progress','Hours pass before mutual aid arrives'],
       a:['Wide-area thermal sweep within minutes','Ground teams directed to actual heat signatures','Searchable area expands instead of the clock running']},
      {n:'Vehicle pursuit',s:'HIGH RISK',v:'High',plat:'XR-3',sensor:'EO',hold:'Medium hold',
       c:'The safest pursuit is often the one units back out of while something overhead keeps the vehicle in sight. Aerial tracking lets a supervisor terminate ground pursuit without losing the subject.',
       w:['Speed and risk escalate to keep visual','Terminating pursuit means losing the vehicle','Danger to the public rises with every mile'],
       a:['Visual maintained from above','Ground units can disengage and shadow','Containment set where the vehicle actually stops']},
      {n:'Traffic collision',s:'PRIORITY TWO',v:'High',plat:'XR-2',sensor:'EO + mapping',hold:'Short hold',
       c:'Two jobs at once: tell incoming units what they need, and document the scene from above so the roadway reopens sooner.',
       w:['Resource needs unclear until arrival','Reconstruction closes lanes for hours','Scene documented on foot with a wheel'],
       a:['Extrication and medical needs known en route','Overhead capture in minutes','Lanes reopen while analysis happens later']},
      {n:'Alarm activation',s:'PRIORITY THREE',v:'Moderate',plat:'XR-2',sensor:'EO',hold:'Short hold',
       c:'Most alarms are nothing. That is exactly the point: a two-minute look from above closes the call without sending a unit across the district.',
       w:['A unit is committed to every alarm','Time spent on calls that were never real','Fewer units available for genuine calls'],
       a:['Exterior checked from the air first','Unfounded calls closed without a ground unit','Real break-ins get a unit with a description']},
      {n:'Welfare check',s:'PRIORITY THREE',v:'Moderate',plat:'XR-2',sensor:'EO + thermal',hold:'Short hold',
       c:'Useful for the exterior picture and for spotting someone down in a yard or a field. It informs the response but rarely resolves the call on its own.',
       w:['Unit dispatched with no context','No view of the rear of the property'],
       a:['Exterior condition visible before contact','Person down in a yard spotted quickly','Medical staged if the picture warrants it']},
      {n:'Crowd / large event',s:'PLANNED',v:'High',plat:'XR-3',sensor:'EO',hold:'Long hold',
       c:'Planned operations are where sustained endurance matters most. A continuous overhead picture lets command move resources against crowd flow rather than react to reports.',
       w:['Crowd density estimated from the ground','Bottlenecks discovered when they fail','Command relies on radio reports'],
       a:['Live density and flow from above','Resources moved before a crush forms','Documented record of the operation']}
    ];
    function meter(n){var h='';for(var k=0;k<4;k++)h+='<i'+(k<n?' class="f"':'')+'></i>';return h;}
    function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
    list.innerHTML=D.map(function(d,i){
      return '<button type="button" class="hx-ct-it'+(i?'':' on')+'" role="tab" aria-selected="'+(i?'false':'true')+'" aria-controls="hxCtD" data-i="'+i+'">'+
        '<span class="n">'+(i<9?'0':'')+(i+1)+'</span><span class="nm">'+esc(d.n)+'</span><span class="mt" aria-hidden="true">'+meter(LV[d.v])+'</span></button>';
    }).join('');
    function render(i){
      var d=D[i];
      $$('.hx-ct-it',list).forEach(function(b,k){b.classList.toggle('on',k===i);b.setAttribute('aria-selected',k===i?'true':'false');});
      det.innerHTML='<div class="hx-ct-anim"><div class="hx-ct-top"><div><h3>'+esc(d.n)+'</h3><div class="sub">'+esc(d.s)+'</div></div>'+
        '<div class="hx-ct-val"><small>DFR value</small><b>'+esc(d.v)+'</b><div class="mt" aria-hidden="true">'+meter(LV[d.v])+'</div></div></div>'+
        '<p class="hx-ct-copy">'+esc(d.c)+'</p>'+
        '<div class="hx-ct-cols"><div><h4>Without an aircraft</h4><ul>'+d.w.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul></div>'+
        '<div><h4>With AeroAssist overhead</h4><ul>'+d.a.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul></div></div>'+
        '<div class="hx-ct-chips"><span><em>Sensor</em>'+esc(d.sensor)+'</span><span><em>Aircraft</em>'+esc(d.plat)+'</span><span><em>Time on scene</em>'+esc(d.hold)+'</span></div></div>';
      det.classList.remove('swap'); void det.offsetWidth; det.classList.add('swap');
    }
    list.addEventListener('click',function(e){var b=e.target.closest('[data-i]'); if(b){render(+b.dataset.i); if(b.scrollIntoView&&window.innerWidth<900) b.scrollIntoView({block:'nearest',inline:'center',behavior:reduce?'auto':'smooth'});}});
    list.addEventListener('keydown',function(e){
      var cur=$$('.hx-ct-it',list).findIndex(function(b){return b.classList.contains('on');});
      if(e.key==='ArrowDown'||e.key==='ArrowRight'){e.preventDefault();render((cur+1)%D.length);list.children[(cur+1)%D.length].focus();}
      if(e.key==='ArrowUp'||e.key==='ArrowLeft'){e.preventDefault();render((cur-1+D.length)%D.length);list.children[(cur-1+D.length)%D.length].focus();}
    });
    render(0);
  })();

  /* ==========================================================
     5. COST COMPARISON (same model as the rest of the site)
     ========================================================== */
  (function(){
    var calls=$('#hxRCalls'), sites=$('#hxRSites'), out=$('#hxRoi'); if(!calls) return;
    var MIN=12, WAGE=78;
    function money(n){if(n>=1e6)return '$'+(n/1e6).toFixed(2)+'M';if(n>=1e3)return '$'+Math.round(n/1e3)+'K';return '$'+Math.round(n);}
    function calc(){
      var c=+calls.value, s=+sites.value, m=MIN, w=WAGE;
      $('#hxORCalls').textContent=c; $('#hxORSites').textContent=s;
      var flightHrs=c*365*(m/60);
      var heliServed=Math.min(c,3), heliHrs=heliServed*365*((m+18)/60), heli=heliHrs*1200+2*s*w*2080*0.35, heliCov=Math.round(heliServed/c*100);
      var manServed=Math.min(c,Math.round(6*s)), manHrs=manServed*365*((m+22)/60), man=manHrs*w*2+s*42000, manCov=Math.round(manServed/c*100);
      var seats=Math.max(1,Math.ceil(s/3)), dfr=seats*2080*w+s*38000+flightHrs*38;
      var R=[
        {k:'Helicopter',s:'Crewed aviation',v:heli,cov:heliCov,r:[['Calls served','~'+heliServed+' / day'],['Flight hours','~'+Math.round(heliHrs).toLocaleString()+' / yr'],['Time to scene','8–15 min']]},
        {k:'Manual drone team',s:'Drive and deploy',v:man,cov:manCov,r:[['Calls served','~'+manServed+' / day'],['Crew per launch','2 people'],['Time to scene','12–25 min']]},
        {k:'AeroAssist docked',s:'Autonomous DFR',v:dfr,cov:100,best:1,r:[['Calls served',c+' / day'],['Operator seats',seats],['Time to scene','3–5 min']]}
      ];
      out.innerHTML=R.map(function(x,i){
        return '<div class="hx-roi-c'+(x.best?' best':'')+'"><div class="k"><span>0'+(i+1)+' · '+x.s+'</span>'+(x.best?'<span>Recommended</span>':'')+'</div>'+
          '<h3>'+x.k+'</h3><div class="big">'+money(x.v)+'</div><div class="u">Modeled annual cost</div>'+
          '<div class="cov"><div class="bar"><i style="width:'+x.cov+'%"></i></div><small><span>Eligible calls covered</span><span>'+x.cov+'%</span></small></div>'+
          '<dl>'+x.r.map(function(r){return '<div><dt>'+r[0]+'</dt><dd>'+r[1]+'</dd></div>';}).join('')+'</dl></div>';
      }).join('');
    }
    [calls,sites].forEach(function(el){el.addEventListener('input',calc);});
    calc();
  })();
})();
