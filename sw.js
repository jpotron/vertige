// Permet d'installer Vertige et d'y jouer sans Internet après une première visite.
// Le code (page, js/, moteur/) : réseau d'abord, copie gardée pour jouer sans Internet. Images, modèles et bibliothèques : copie locale d'abord.
// À chaque publication : changer VERSION ici ET data-version, data-date dans index.html (la même valeur).
// LOURD ne change que si un fichier déjà existant de GROS change : sinon les joueurs ne retéléchargent que le code. Ne touche qu'à ses propres caches (d'autres jeux partagent le même site).
const VERSION='vertige-v7',LOURD='vertige-v5';
const JEU=["./","index.html","manifest.webmanifest","js/jeu.js","js/monde.js","js/cartes.js","js/effets.js","js/qr.js","js/liaison.js","js/salon.js","js/duo.js","js/perso.js","js/image.js","js/vol.js","js/sons.js","js/cri.js","moteur/cadence.js","moteur/ecran.js","moteur/gpu.js","moteur/majour.js","moteur/maths.js","moteur/nuanceurs.js","moteur/ombres.js","moteur/puce.js","moteur/trois.js"];
const GROS=["icones/icone-192.png","icones/icone-512.png","lib/three.module.js","lib/GLTFLoader.js","lib/BufferGeometryUtils.js","assets/terrain2.json","assets/terrain2.bin","assets/relief2.jpg","assets/masques2.jpg","assets/falaise.jpg","assets/roche.jpg","assets/roche-n.jpg","assets/herbe.jpg","assets/neige-n.jpg","assets/ciel.jpg","assets/sapin2.png","assets/corps-n.jpg","assets/perso.gltf","assets/perso.bin"];
const lourd=u=>/\/(assets|lib|icones)\//.test(new URL(u,location).pathname);
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(VERSION),l=await caches.open(LOURD);await c.addAll(JEU.map(f=>new Request(f,{cache:'no-cache'})));
  const la=new Set((await l.keys()).map(q=>new URL(q.url).pathname));await l.addAll(GROS.filter(f=>!la.has(new URL(f,location).pathname)).map(f=>new Request(f,{cache:'no-cache'})));await self.skipWaiting();})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('vertige-')&&k!==VERSION&&k!==LOURD)await caches.delete(k);
  const l=await caches.open(LOURD);for(const q of await l.keys())if(!lourd(q.url))await l.delete(q);await self.clients.claim();})()));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin)return;const g=lourd(r.url),nom=g?LOURD:VERSION;
  const reseau=o=>fetch(r.mode==='navigate'?r.url:r,o).then(p=>{if(p.ok&&p.status===200){const q=p.clone();caches.open(nom).then(c=>c.put(r,q)).catch(()=>{});}return p;}),local=()=>caches.open(nom).then(c=>c.match(r,{ignoreSearch:true}));
  if(g)e.respondWith(local().then(h=>h||reseau()));
  else e.respondWith(reseau({cache:'no-cache'}).catch(()=>local().then(h=>h||caches.open(VERSION).then(c=>c.match('index.html')))));});
