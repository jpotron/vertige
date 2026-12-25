// Temps de la puce par image (ms) sur quelques vues : import('/outils/vitesse.js').then(m => m.default(['canyon','foret']))
export default async function (noms, n = 6) {
  await import('/outils/charge.js'); const gl = V.renderer.getContext(), px = new Uint8Array(4), R = {}; const fin = () => { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); };
  for (const v of noms) { voir(v); for (let i = 0; i < 4; i++) V.rendu(); fin(); let b = 1e9; for (let k = 0; k < 4; k++) { const t = performance.now(); for (let i = 0; i < n; i++) V.rendu(); fin(); b = Math.min(b, (performance.now() - t) / n); } const i = V.renderer.info.render; R[v] = [+b.toFixed(1), i.calls, i.triangles]; } return { image: V.taille2 ? V.taille2() : [gl.drawingBufferWidth, gl.drawingBufferHeight], ...R };
}
