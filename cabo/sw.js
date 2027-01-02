const C='cabo48-v11',A=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','icon-180.png','icon-maskable.png','three.min.js','mqtt.min.js','Cabo-48-AeroAssist.pdf','Cabo-Map-AeroAssist.png'];
// Other apps live on this same web address, so this worker only ever touches caches whose name starts with cabo48-.
const fill=()=>caches.open(C).then(c=>Promise.all(A.map(u=>c.match(u).then(h=>h||c.add(u).catch(()=>{})))));
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(fill())});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.indexOf('cabo48-')===0&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('message',e=>{if(e.data==='heal')e.waitUntil(fill())});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
e.respondWith(fetch(e.request).then(r=>{if(r.ok){const k=r.clone();caches.open(C).then(c=>c.put(e.request,k))}return r}).catch(()=>caches.open(C).then(c=>c.match(e.request,{ignoreSearch:true}).then(r=>r||c.match('./')))))});
