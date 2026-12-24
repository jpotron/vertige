// Jeu installable et jouable hors ligne. Changer VERSION quand un fichier de assets/ ou lib/ change.
const VERSION='vertige-v3';
const TOUT=['./','index.html','manifest.webmanifest','icones/icone-192.png','icones/icone-512.png','js/jeu.js','js/monde.js','js/cartes.js','js/effets.js','js/qr.js','js/liaison.js','js/salon.js','js/duo.js','js/perso.js','js/image.js','js/vol.js','js/sons.js','js/cri.js','lib/three.module.js','lib/GLTFLoader.js','lib/BufferGeometryUtils.js',...['terrain2.json','terrain2.bin','relief2.jpg','masques2.jpg','falaise.jpg','roche.jpg','roche-n.jpg','herbe.jpg','neige-n.jpg','ciel.jpg','sapin2.png','corps-n.jpg','perso.gltf','perso.bin'].map(f=>'assets/'+f)];
self.addEventListener('install',e=>e.waitUntil(caches.open(VERSION).then(c=>c.addAll(TOUT)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('vertige-')&&n!==VERSION).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const lourd=/\/(assets|lib|icones)\//.test(u.pathname);const net=()=>fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(VERSION).then(k=>k.put(e.request,c));}return r;});
  e.respondWith(lourd?caches.match(e.request).then(r=>r||net()):net().catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('index.html'))));});
