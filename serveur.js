// Petit serveur local pour jouer : node serveur.js  puis ouvrir http://localhost:8775
const http=require('http'),fs=require('fs'),path=require('path');const PORT=8775;
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.gltf':'model/gltf+json','.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml'};
http.createServer((req,res)=>{
  let f;try{f=decodeURIComponent(req.url.split('?')[0]);}catch(e){res.writeHead(400);return res.end();}
  if(f==='/')f='/index.html';let p=path.join(__dirname,path.normalize(f).replace(/^(\.\.[\/\\])+/,''));
  // atelier (fabrication des images) : lecture des ressources d'Envol et enregistrement, seulement depuis cet ordinateur
  const local=['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
  if(local&&f.startsWith('/envol/'))p=path.join(__dirname,'..','Jeu balai magique',path.normalize(f.slice(7)).replace(/^(\.\.[\/\\])+/,''));
  if(local&&req.method==='POST'&&f==='/enregistrer'&&(req.headers.origin||'')==='http://localhost:'+PORT){const n=new URL(req.url,'http://x').searchParams.get('nom')||'';if(!/^(assets|icones|outils\/cartes|outils\/captures)\/[\w-]+\.(jpg|png|webp)$/.test(n)){res.writeHead(400);return res.end('nom');}
    const b=[];req.on('data',d=>b.push(d));req.on('end',()=>{fs.writeFileSync(path.join(__dirname,n),Buffer.concat(b));res.end('ok');});return;}
  fs.readFile(p,(e,d)=>{if(e){res.writeHead(404);return res.end('404');}res.writeHead(200,{'Content-Type':types[path.extname(p)]||'application/octet-stream','Cache-Control':'no-cache'});res.end(d);});
}).listen(PORT,()=>console.log('Vertige prêt sur http://localhost:'+PORT));
