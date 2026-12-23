// import('/outils/charge.js') : charge les outils d'essai et attend que le jeu soit prêt
for(let i=0;i<120&&!window.V;i++)await new Promise(r=>setTimeout(r,250));
for(const f of['essai','vues'])await new Promise(r=>{const s=document.createElement('script');s.src='/outils/'+f+'.js?'+Date.now();s.onload=r;document.head.append(s);});
V.niv=0;
