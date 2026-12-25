// Planche de contrôle : les mêmes vues, toujours dans les mêmes conditions. Voir planche.sh
// carte : 1 ou 2 ; noms : vues de outils/vues.js ; col : colonnes
export default async function planche(carte, noms, col = 4) {
  await import('/outils/charge.js'); if (V.carte !== carte) await V.choisirCarte(carte); await new Promise(r => setTimeout(r, 300));
  window.REGL?.(V.r); document.querySelectorAll('.ecran').forEach(e => e.style.visibility = 'hidden'); const s = document.getElementById('vue'), c = document.createElement('canvas'), l = col === 1 ? innerWidth : Math.round(1600 / col), h = Math.round(l * innerHeight / innerWidth); c.width = col * l; c.height = Math.ceil(noms.length / col) * h; const x = c.getContext('2d'), P = [];
  noms.forEach((n, i) => { try { if (V.net) V.net(); voir(n); V.rendu(); } catch (e) { P.push(n + ' : ' + e.message); } x.drawImage(s, i % col * l, (i / col | 0) * h, l, h); x.font = '14px Arial'; x.fillStyle = '#fff'; if (col > 1) x.fillText(n, i % col * l + 6, (i / col | 0) * h + 16); });
  c.style.cssText = 'position:fixed;left:0;top:0;z-index:99;height:auto;width:' + innerWidth + 'px'; document.body.append(c); document.documentElement.style.background = '#222'; const g = V.renderer.getContext(); return { gl: g.getError(), image: V.taille2 ? V.taille2() : [s.width, s.height], P };
}
