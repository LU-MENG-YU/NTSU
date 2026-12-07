const CACHE='lab-timer-v1.0.1';
const FILES=['./','./index.html','./style.css','./manifest.webmanifest','./src/app.js','./src/core.js','./src/storage.js','./src/audio.js','./assets/icon.svg','./assets/icon-192.png','./assets/icon-512.png'];
FILES.push(...['male','female'].flatMap(p=>['start','rest','ready','stop','complete','next','wait','beep',...Array.from({length:10},(_,i)=>String(i+1))].map(k=>'./assets/sounds/'+p+'-'+k+'.mp3')));
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('lab-timer-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).catch(()=>e.request.mode==='navigate'?caches.match('./index.html'):Response.error())))});
