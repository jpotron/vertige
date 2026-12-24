// Vues fixes pour comparer le graphisme : await vues() dans la page ouverte avec ?test&fige
window.VUES={
  menu:()=>{V.recommencer();for(let i=0;i<30;i++)V.pas(1/60);},
  bord:()=>{V.recommencer();V.commencer();for(let i=0;i<120;i++)V.pas(1/60);},
  saut:()=>{V.recommencer();V.sauter();av2(2.2);},
  canyon:()=>{V.recommencer();V.sauter();joueur(620);},
  roche:()=>{place(1150,-30,60);},
  arche:()=>{place(1880,0,60);},
  faille:()=>{placeAxe(V.axeF,2000,0,55);},
  neige:()=>{placeAxe(V.axeB,1700,0,75);},
  foret:()=>{place(2500,0,70);},
  vallee:()=>{place(2900,0,130);},
  voile:()=>{place(3000,0,150);V.ouvrir();av2(3.5);}};
const av2=s=>{V.cmd.x=V.cmd.y=0;for(let i=0;i<s*60;i++)V.pas(1/60);};
// pose le sauteur à z, décalé de dx, h mètres au-dessus du sol, à vitesse de croisière
window.placeAxe=(ax,z,dx,h,vit=52)=>{if(typeof ax==='string'){const k=ax;ax=q=>V.axeN(k,q);}V.recommencer();V.sauter();const v=V.vol;for(let i=0;i<150;i++)V.pas(1/60);const x=ax(z)+dx,xs=ax(z+60)+dx;v.p.set(x,V.hauteur(x,z)+h,z);const l=Math.hypot(xs-x,60);v.v.set((xs-x)/l*vit,-vit*.32,60/l*vit);v.cap=Math.atan2(xs-x,60);v.t=8;V.camI.init=true;V.camI.dir.copy(v.v).normalize();V.camI.pos.copy(v.p).addScaledVector(V.camI.dir,-3);V.camI.reg.copy(v.p).addScaledVector(V.camI.dir,7);for(let i=0;i<14;i++)V.pas(1/60);};
// deuxième montagne : await V.choisirCarte(2) d'abord
Object.assign(VUES,{d_saut:()=>{V.recommencer();V.sauter();av2(3);},d_haut:()=>place(600,0,90),d_fissure0:()=>placeAxe('axeF',1000,0,70),d_fissure:()=>placeAxe('axeF',1340,0,50),d_marche:()=>place(1900,0,70),d_grotte0:()=>placeAxe('axeG',2480,0,38),d_grotte:()=>placeAxe('axeG',2800,0,25),d_chas:()=>place(3345,0,42),d_crocs:()=>place(3690,0,70),d_pont:()=>place(5735,0,65),d_gueule0:()=>placeAxe('axeD',4900,0,32),d_gueule:()=>placeAxe('axeD',5270,0,20),d_vallee:()=>place(6050,0,130)});
window.place=(z,dx,h)=>placeAxe(V.axe,z,dx,h);
window.voir=n=>{VUES[n]();V.rendu();V.rendu();const e=['menu','fin','consigne'];return n;};
// planche : chaque vue réduite dans une grille
window.planche=async(noms=Object.keys(VUES),col=4,l=480,h=300)=>{const s=document.getElementById('vue'),c=document.createElement('canvas');c.width=col*l;c.height=Math.ceil(noms.length/col)*h;const x=c.getContext('2d');noms.forEach((n,i)=>{try{voir(n);}catch(e){console.error(n,e);}const r=Math.max(l/s.width,h/s.height),w=s.width*r,k=s.height*r,X=i%col*l,Y=(i/col|0)*h;x.save();x.beginPath();x.rect(X,Y,l,h);x.clip();x.drawImage(s,X+(l-w)/2,Y+(h-k)/2,w,k);x.fillStyle='#fff';x.font='16px Arial';x.fillText(n,X+8,Y+20);x.restore();});
  document.getElementById('planche')?.remove();c.id='planche';c.style.cssText='position:fixed;inset:0;z-index:99;width:100%;height:100%;object-fit:contain;background:#222';document.body.append(c);return c.width+'x'+c.height;};
// enregistre dans outils/captures/ : la planche, ou une vue en pleine taille
const envoi=async(c,n)=>{const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.9));return n+' '+await(await fetch('/enregistrer?nom=outils/captures/'+n+'.jpg',{method:'POST',body:b})).text();};
window.garde=async(n,noms,col,l,h)=>{await planche(noms,col,l,h);return envoi(document.getElementById('planche'),n);};
window.photo=async(v,n=v)=>{voir(v);const s=document.getElementById('vue'),c=document.createElement('canvas');c.width=s.width;c.height=s.height;c.getContext('2d').drawImage(s,0,0);return envoi(c,n)+' '+c.width+'x'+c.height;};
// plusieurs vues côte à côte, en pleine taille
window.cote=async(L,n='trois')=>{document.getElementById('planche')?.remove();const s=document.getElementById('vue'),c=document.createElement('canvas');c.width=s.width*L.length;c.height=s.height;const x=c.getContext('2d');L.forEach((v,i)=>{typeof v==='function'?(v(),V.rendu()):voir(v);x.drawImage(s,i*s.width,0);});return envoi(c,n);};
window.pret=async()=>{for(let i=0;i<60&&!window.V;i++)await new Promise(r=>setTimeout(r,500));V.niv=0;};
// caméra libre autour du sauteur
window.pres=(v,x,y,z,f=40)=>()=>{voir(v);V.cam.position.copy(V.vol.p).add({x,y,z});V.cam.up.set(0,1,0);V.cam.lookAt(V.vol.p.x,V.vol.p.y+(V.vol.etat==='attente'?1:0),V.vol.p.z);V.cam.fov=f;V.cam.updateProjectionMatrix();V.cam.updateMatrixWorld();};
