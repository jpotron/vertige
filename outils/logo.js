// Prend la photo du logo dans le jeu lui-même (page carrée ouverte avec ?test&fige&qualite=ultra) :
//   const l=await import('./outils/logo.js');await l.pret();return l.trois()   → trois images PNG (textes « data: »), à passer ensuite à outils/logo.py
// vue : lieu (outils/vues.js) ; tourne : demi-tour du sauteur par rapport à son vol, pour le voir de face ; pique, roulis : inclinaison ; cap, r, h : place de la caméra ; vx, vy : décalage dans l'image
import './essai.js';import './vues.js';
import * as THREE from 'three';
const dors = ms => new Promise(r => setTimeout(r, ms));
export async function pret() { for (let i = 0; i < 600 && !window.V; i++) await dors(200); await dors(1500); document.querySelectorAll('.ecran').forEach(e => e.style.visibility = 'hidden'); }
// les trois photos du logo : serrée (icône), moyenne (icône découpée en rond), large (avant-plan Android)
export const trois = () => { const P = o => photo({ fov: 52, cap: -.3, roulis: .32, vx: 0, ...o }); return { serree: P({ r: 2.1, h: .6, vy: .17 }), moyenne: P({ r: 2.7, h: .77, vy: .1 }), large: P({ r: 3.05, h: .87, vy: .08 }) }; };
export function photo(o = {}) {
  const q = { vue: 'canyon', tourne: Math.PI, pique: 0, roulis: 0, cap: 0, r: 3, h: 0, fov: 50, vx: 0, vy: 0, regy: 0, penche: 0, dx: 0, dy: 0, dz: 0, ...o };
  window.voir(q.vue); const p = V.vol.p.clone().add(new THREE.Vector3(q.dx, q.dy, q.dz)), d = V.vol.v.clone().setY(0).normalize(), lat = new THREE.Vector3(d.z, 0, -d.x), G = V.perso.groupe, ga = G.quaternion.clone(), gp = G.position.clone(), va = V.vol.v.clone();
  const Y = new THREE.Vector3(0, 1, 0), r = (a, t) => new THREE.Quaternion().setFromAxisAngle(a, t), dir = d.clone().applyAxisAngle(Y, q.tourne), cote = new THREE.Vector3(dir.z, 0, -dir.x);
  const mi = V.perso.os.spine_02.getWorldPosition(new THREE.Vector3()), T = r(dir, q.roulis).multiply(r(cote, q.pique)).multiply(r(Y, q.tourne)); // on tourne autour du milieu du corps
  G.position.copy(gp).sub(mi).applyQuaternion(T).add(p); G.quaternion.copy(T).multiply(ga); G.updateMatrixWorld(true);
  V.vol.v.multiplyScalar(.02); // sans flou de vitesse
  const c = V.cam, t = Math.tan(q.fov * Math.PI / 360) * q.r, dc = d.clone().applyAxisAngle(Y, q.cap); c.position.copy(p).addScaledVector(dc, -q.r).add({ x: 0, y: q.h, z: 0 }); c.up.set(0, 1, 0).addScaledVector(lat, q.penche); c.fov = q.fov; c.aspect = innerWidth / innerHeight; c.lookAt(p.x, p.y + q.regy, p.z); c.updateMatrixWorld();
  const R = new THREE.Vector3().setFromMatrixColumn(c.matrixWorld, 0), U = new THREE.Vector3().setFromMatrixColumn(c.matrixWorld, 1); c.lookAt(p.clone().add({ x: 0, y: q.regy, z: 0 }).addScaledVector(R, -q.vx * t).addScaledVector(U, -q.vy * t)); c.updateProjectionMatrix(); c.updateMatrixWorld();
  for (let i = 0; i < 4; i++) { V.camI.coupe = true; V.rendu(); } const im = document.getElementById('vue').toDataURL('image/png'); V.vol.v.copy(va); G.quaternion.copy(ga); G.position.copy(gp); return im;
}
