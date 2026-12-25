// Pont avec three.js. Le jeu garde sa scène, ses objets et ses animations three.js ; la lumière, les ombres du soleil et l'image finale viennent du moteur commun.
//   const p = new Pont(THREE, toile, q, r, { defs, rayon, profondeur });   q : niveau de qualité (ecran.js, et ombre : taille de la carte) ; r : ambiance
//   p.renderer : le moteur de rendu three.js, déjà branché ;  p.taille(finesse) au début de chaque image
//   p.porte(objet, matiere) : cet objet fait de l'ombre au soleil ;  p.oublie() quand on change de lieu ;  p.ombre(scene, soleil, point, { refait }) à chaque image
//   p.rendu(scene, camera, { dt, soleil, couleur, … réglages d'Ecran.fin })
// Matières écrites à la main : finir par #include <tonemapping_fragment> (lumière repliée, voir PLI) ; pour lire l'ombre : p.uniforms dans leurs réglages, p.glsl() dans leur code, puis ombreL(point, normale, gl_FragCoord.xy, ensoleillement connu au-delà de la carte).
import { GPU } from './gpu.js'; import { Ecran, PLI } from './ecran.js'; import { Ombres } from './ombres.js'; import * as N from './nuanceurs.js';
export class Pont {
  constructor(THREE, toile, q, r, { defs = [], rayon = 160, profondeur = 1500, bruit = null } = {}) {
    // toutes les matières, celles du jeu comme celles de three.js, écrivent la vraie lumière, repliée pour bien lisser les bords
    THREE.ShaderChunk.tonemapping_fragment = `gl_FragColor.rgb=max(gl_FragColor.rgb,0.);gl_FragColor.rgb/=1.+${PLI}*max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b));`;
    this.T = THREE; this.q = q; this.r = r; const g = this.g = new GPU(toile), gl = this.gl = g.gl; this.rayon = rayon; this.profondeur = profondeur; this.porteurs = []; this.temps = 0;
    this.e = new Ecran(g, q, r, defs); this.e.pret(); this.bruit = bruit || g.tex(nuage(), { mip: false, rep: true });
    this.uniforms = { uOmS: { value: null }, uOmH: { value: null }, uOmM: { value: new THREE.Matrix4() }, uOmK: { value: new THREE.Vector4(1, 1, 1, 0) } };
    if (q.ombre) { this.om = new Ombres(g, q, { petite: 16, externe: true }); this.cOmbre = null; }
    const R = this.renderer = new THREE.WebGLRenderer({ canvas: toile, context: gl, alpha: false, antialias: false }); R.setPixelRatio(1); R.toneMapping = THREE.NoToneMapping; R.info.autoReset = false;
    if (this.om) { this.cOmbre = this.cadre(this.om.n, this.om.n, this.om.omS.f); this.uniforms.uOmS.value = this.confie(this.om.omS.t); this.uniforms.uOmH.value = this.confie(this.om.omH.t); this.camO = new THREE.Camera(); this.camO.matrixAutoUpdate = this.camO.matrixWorldAutoUpdate = false; this.camO.layers.set(1); this.noire = this.matiereOmbre(); }
    this.vp = new THREE.Matrix4(); this.taille(1); this.propre();
  }
  // three.js dessine dans une surface du moteur
  cadre(w, h, f) { const c = new this.T.WebGLRenderTarget(w, h); this.renderer.setRenderTargetFramebuffer(c, f); return c; }
  // une image du moteur, lisible par une matière three.js
  confie(t) { const x = new this.T.Texture(), p = this.renderer.properties.get(x); p.__webglTexture = t; p.__webglInit = true; return x; }
  // les deux se partagent la puce : chacun retrouve des réglages neufs
  propre() { const gl = this.gl; for (let i = 0; i < 16; i++) gl.bindSampler(i, null); gl.bindVertexArray(null); this.renderer.resetState(); }
  taille(finesse) { if (this.e.tailles(finesse)) this.c = this.cadre(this.e.W, this.e.H, this.e.ms.f); return [this.e.W, this.e.H]; }
  // matière qui ne laisse que son ombre ; vertexShader : pour les objets dont la forme est calculée par la puce
  matiereOmbre(o = {}) { const T = this.T; return new T.ShaderMaterial({ vertexShader: 'void main(){vec4 w=modelMatrix*vec4(position,1.);\n#ifdef USE_INSTANCING\nw=modelMatrix*instanceMatrix*vec4(position,1.);\n#endif\ngl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: 'void main(){gl_FragColor=vec4(0.);}', side: T.DoubleSide, colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1.1, polygonOffsetUnits: 2, ...o }); }
  porte(m, matiere) { if (!this.om) return; m.layers.enable(1); m.userData.ombre = matiere || this.noire; this.porteurs.push(m); }
  oublie() { this.porteurs.length = 0; this.arefaire = true; }
  // carte du soleil autour du point donné, refaite seulement quand il s'est assez éloigné
  ombre(scene, soleil, point, { refait = false } = {}) {
    if (!this.om) return false; const R = this.renderer, fait = this.om.suit(soleil.toArray(), point.toArray(), this.rayon, this.profondeur, VP => {
      this.propre(); this.camO.projectionMatrix.fromArray(VP); const L = this.porteurs, av = L.map(m => m.material), auto = R.shadowMap.autoUpdate; L.forEach(m => { m.material = m.userData.ombre; }); R.shadowMap.autoUpdate = false; const fond = scene.background; scene.background = null; R.setRenderTarget(this.cOmbre); R.render(scene, this.camO); L.forEach((m, i) => { m.material = av[i]; }); R.shadowMap.autoUpdate = auto; scene.background = fond; this.propre();
    }, { refait: refait || this.arefaire }); this.arefaire = false; if (fait) { this.uniforms.uOmM.value.fromArray(this.om.VO); this.uniforms.uOmK.value.fromArray(this.om.K); this.propre(); } return fait;
  }
  // code à mettre dans une matière pour lire l'ombre ; sol : nom de la direction du soleil dans cette matière
  glsl(sol = 'uSol', { biais = .00012, decale = 10 } = {}) { return this.om ? `#define OMBRE\n#define ${this.q.rond ? 'ROND' : 'QUATRE'}\n#define BIAIS_FIXE ${biais.toFixed(7)}\n#define DECALE ${decale.toFixed(2)}\n${sol === 'uSol' ? '' : '#define uSol ' + sol + '\n'}float grain(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}\n${N.OMBRES}\n` : ''; }
  async compile(scene, cam) { this.renderer.setRenderTarget(this.c); try { await this.renderer.compileAsync(scene, cam); } catch (e) { } this.propre(); }
  rendu(scene, cam, o = {}) {
    const R = this.renderer, dt = o.dt ?? 1 / 60; this.temps = (this.temps + dt) % 600; R.setRenderTarget(this.c); R.render(scene, cam); this.propre(); this.vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); const p = cam.projectionMatrix.elements, q = cam.matrixWorld.elements, s = o.soleil, k = o.couleur || [1, 1, 1];
    this.e.lisse(); this.e.fin({ ...o, dt, VP: this.vp.elements, proj: [-p[14], p[10], 0, 0], cam: [q[12], q[13], q[14]], ombre: this.om && s ? this.om.brute : null, bruit: this.bruit, communs: (P, c) => { const u = P.u, gl = this.gl; gl.uniform3fv(u.uCam, c); gl.uniform3f(u.uSol, s.x, s.y, s.z); gl.uniform3fv(u.uSolC, k); if (u.uTemps) gl.uniform1f(u.uTemps, this.temps); gl.uniformMatrix4fv(u.uOmM, false, this.om.VO); } }); this.propre();
  }
  // reflets : la scène vue de ce point, dans toutes les directions
  environnement(scene, point, { taille = 256, loin = 19000, flou = 0 } = {}) {
    const T = this.T, R = this.renderer, a = new T.WebGLCubeRenderTarget(taille, { type: T.HalfFloatType }), b = new T.WebGLCubeRenderTarget(taille, { type: T.HalfFloatType }), c = new T.CubeCamera(.5, loin, a); c.position.copy(point); const om = R.shadowMap.enabled; R.shadowMap.enabled = false; c.update(R, scene); R.shadowMap.enabled = om;
    // on déplie la lumière avant d'en faire des reflets
    const s = new T.Scene(), g = new T.BoxGeometry(2, 2, 2), m = new T.ShaderMaterial({ side: T.BackSide, depthTest: false, uniforms: { t: { value: a.texture } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d;uniform samplerCube t;void main(){vec3 c=textureCube(t,vec3(-d.x,d.yz)).rgb;gl_FragColor=vec4(min(c/max(1.-${PLI}*max(c.r,max(c.g,c.b)),.03),vec3(30.)),1.);}` }); const o = new T.Mesh(g, m); o.frustumCulled = false; s.add(o); new T.CubeCamera(.1, 10, b).update(R, s);
    const pm = new T.PMREMGenerator(R), e = pm.fromCubemap(b.texture).texture; a.dispose(); b.dispose(); g.dispose(); m.dispose(); pm.dispose(); this.propre(); return e;
  }
}
// petit nuage répétable : l'air n'est jamais tout à fait uniforme
function nuage(n = 64) { const d = new Uint8Array(n * n * 4), h = (i, j, s) => { const v = Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); }; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let v = 0, a = .5; for (let f = 4; f <= 16; f *= 2) { const X = x / n * f, Y = y / n * f, i = X | 0, j = Y | 0, u = (X - i) ** 2 * (3 - 2 * (X - i)), w = (Y - j) ** 2 * (3 - 2 * (Y - j)), p = (A, B) => h((i + A) % f, (j + B) % f, f); v += a * ((p(0, 0) * (1 - u) + p(1, 0) * u) * (1 - w) + (p(0, 1) * (1 - u) + p(1, 1) * u) * w); a *= .5; } const q = (y * n + x) * 4; d[q] = d[q + 1] = d[q + 2] = v * 290; d[q + 3] = 255; } return { data: d, width: n, height: n }; }
