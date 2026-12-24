// Saut à deux : chaque téléphone calcule son propre vol et dit vingt-cinq fois par seconde où en est son sauteur.
// Les événements (départ, demande de nouveau saut, retour au menu) passent par la voie sûre.
import * as THREE from 'three';
import {U,hauteur,cl,sm} from './monde.js';import {VERSION} from './liaison.js';
const V3=THREE.Vector3,N=24,ENVOI=.04,ETATS=['attente','vol','voile','pose','choc'],GESTES=['Idle_Loop','Jump_Loop','Jump_Land','Death01','Dance_Loop'],$=i=>document.getElementById(i);
const vole=P=>P.e==='vol'||P.e==='voile';
const fm=n=>Math.round(n).toLocaleString('fr-FR');
export class Duo{
  // j : le jeu (voir PONT dans jeu.js) ; hote : c'est lui qui choisit la montagne et donne le départ
  constructor(j,lien,hote){this.j=j;this.lien=lien;this.hote=hote;this.actif=true;this.num=0;this.partie=0;this.enjeu=false;this.manches=[0,0];this.h0=performance.now();this.h=()=>(performance.now()-this.h0)/1000;this.corps=null;this.dernier=null;this.dec=null;this.te=0;this.recu=0;this.moi=false;this.lui=false;this.pris=false;this.duo=0;this.avis=0;
    this.P={e:'attente',t:0,tv:0,p:new V3(),v:new V3(),roulis:0,tang:0,prox:0,fin:0,ori:new THREE.Quaternion(),poids:{saut:0,vol:0,voile:0},geste:'Idle_Loop',score:0,fini:false,nPass:0};this.q=new THREE.Quaternion();this.c=new V3();
    lien.surMessage=m=>this.message(m);lien.surEtat=b=>this.recoit(b);lien.surPerdu=()=>this.perdu(false);
    this.pret=j.partenaire().then(c=>{this.corps=c;c.groupe.visible=false;});this.pret.catch(()=>{});this.dit({e:'bonjour',v:VERSION});}
  dit(m){this.lien.dit(m);}
  // ───── départ ─────
  // chacun peut proposer ; on repart quand les deux sont d'accord, ou tout de suite depuis le menu
  veut(){if(!this.actif||this.attend)return;const j=this.j;if(j.phase==='menu'){if(this.hote)this.lance();else{this.dit({e:'lance'});j.avis('On prépare le saut…');}return;}
    if(this.moi)return;this.moi=true;this.dit({e:'veut'});if(this.lui)this.accord();}
  accord(){if(this.hote)this.lance();}
  lance(){if(!this.hote||this.attend)return;this.attend=true;this.num=this.num%60000+1;this.j.avis('Ton partenaire se prépare…');this.dit({e:'go',c:this.j.carte,n:this.num});clearTimeout(this.tA);this.tA=setTimeout(()=>{if(this.attend)this.rate();},45000);}
  rate(){this.attend=false;clearTimeout(this.tA);this.moi=this.lui=false;if(this.actif)this.j.avis('Ton partenaire n’a pas pu charger la montagne. Vérifiez la connexion, puis recommencez.');}
  async suit(m){const j=this.j,n=m.n|0;try{await this.pret;await j.montagne(m.c|0);if(!this.actif)return;this.num=n;this.dit({e:'pret',n});}catch(e){console.warn(e);this.dit({e:'rate'});}}
  async part(){clearTimeout(this.tA);try{await this.pret;}catch{return this.rate();}if(!this.attend||!this.actif)return;this.attend=false;this.dit({e:'part',n:this.num});this.debut();}
  debut(){this.moi=this.lui=this.pris=false;this.enjeu=true;this.partie=this.num;this.dernier=null;this.duo=0;this.te=0;this.passe=false;const P=this.P,d=this.j.depart(!this.hote);Object.assign(P,{e:'attente',t:0,tv:0,roulis:0,tang:0,prox:0,fin:0,score:0,fini:false,nPass:0});P.p.copy(d);P.v.set(0,0,0);P.ori.identity();P.poids.saut=P.poids.vol=P.poids.voile=0;this.el=0;this.ech=1;this.j.fumee.raz();this.geste('Idle_Loop',0);this.recu=this.h();this.j.avis('');this.j.auDepart();}
  geste(n,f=.15){this.P.geste=n;this.corps?.joue(n,f,n==='Jump_Land'||n==='Death01');}
  // ───── échange des positions ─────
  envoie(s){const k=s.e==='vol'?1+(this.el||0):1,a=new Float32Array(N);a.set([this.partie,this.h(),ETATS.indexOf(s.e),s.p.x,s.p.y,s.p.z,s.v.x*k,s.v.y*k,s.v.z*k,s.ori.x,s.ori.y,s.ori.z,s.ori.w,s.roulis,s.tang,s.t,s.tv,Math.max(0,GESTES.indexOf(s.geste)),s.score,s.prox,s.fini?1:0,s.nPass,s.nuit,this.dernier?this.dernier[1]+this.h()-this.recu:-1]);this.lien.etat(a.buffer);}
  recoit(b){if(!this.enjeu||b.byteLength!==N*4)return;const a=new Float32Array(b);if(!a.every(Number.isFinite)||a[0]!==this.partie)return;const e=ETATS[a[2]];if(!e)return;const h=this.h(),D=this.dernier;if(D&&a[1]<=D[1])return;
    // l'écart entre les deux horloges se lit sur la nouvelle la moins retardée
    const d=a[1]-h;this.dec=this.dec===null?d:Math.max(this.dec-.002*(D?a[1]-D[1]:0),d);this.dernier=a;this.recu=h;
    // aller-retour : l'autre renvoie mon heure ; la moitié du plus court trajet corrige le retard de l'affichage
    if(a[23]>0){const r=cl(h-a[23],0,.4);this.ar=this.ar===undefined?r:Math.min(this.ar+.0004,r);}const P=this.P;
    P.score=cl(a[18],0,1e7);P.fini=!!a[20];P.nPass=a[21]|0;if(e!==P.e){if(e==='pose'||e==='choc')P.fin=0;if(e==='vol'&&P.e==='attente')this.j.parti();if((e==='pose'||e==='choc')&&this.j.phase==='jeu')this.j.avis(e==='pose'?'Ton partenaire s’est posé':'Ton partenaire a percuté la montagne',2600);P.e=e;}
    const g=GESTES[a[17]]||'Idle_Loop';if(g!==P.geste)this.geste(g);}
  // ───── à chaque image ─────
  // le partenaire est montré là où il est maintenant, pas là où il était quand la nouvelle est partie
  pas(dt){if(!this.enjeu||!this.corps)return;const P=this.P,D=this.dernier,j=this.j,G=this.corps.groupe;
    if(D){const age=cl(this.h()+this.dec-D[1]+(this.ar||0)/2,0,.6),vole=P.e==='vol'||P.e==='voile';P.v.set(D[6],D[7],D[8]);this.c.set(D[3],D[4],D[5]);if(vole){this.c.addScaledVector(P.v,age);P.p.addScaledVector(P.v,dt);}if(P.p.distanceToSquared(this.c)>3600)P.p.copy(this.c);else P.p.lerp(this.c,1-Math.exp(-dt*12));
      this.q.set(D[9],D[10],D[11],D[12]);if(this.q.lengthSq()>.5)P.ori.slerp(this.q.normalize(),1-Math.exp(-dt*14)).normalize();const k=1-Math.exp(-dt*12);P.roulis+=(D[13]-P.roulis)*k;P.tang+=(D[14]-P.tang)*k;P.t=D[15]+(vole?age:0);P.tv=D[16]+(P.e==='voile'?age:0);P.prox+=(D[19]-P.prox)*k;}
    if(P.e==='pose'||P.e==='choc')P.fin+=dt;
    const L=P.p.distanceTo(j.cam.position);G.visible=L<(P.e==='voile'?2200:900);
    // de loin, le corps est agrandi : à cent mètres, un sauteur en vraie grandeur ne se voit plus sur un téléphone
    this.ech=(this.ech||1)+((vole(P)?cl(1+(L-14)/38,1,3.6):1)-(this.ech||1))*(1-Math.exp(-dt*5));G.scale.setScalar(this.ech);if(P.e==='vol'&&P.t>1.2)j.fumee.trace(this.c.copy(P.p).addScaledVector(P.v,-1/Math.max(8,P.v.length())),U.uT.value);
    j.doser(P,dt);if(G.visible)j.habiller(this.corps,P,dt);
    this.cote(dt);this.te-=dt;if(this.te<=0){this.te=Math.max(this.te+ENVOI,0);this.envoie(j.etat());}}
  // celui qui est derrière est aspiré, celui qui est devant est un peu freiné : on reste à portée de vue
  rapproche(vol,dt){const P=this.P;let f=0;if(this.enjeu&&P.e==='vol'&&vol.t>1.5&&this.dernier){const v=vol.v,h=v.length()||1,x=P.p.x-vol.p.x,y=P.p.y-vol.p.y,z=P.p.z-vol.p.z,g=(x*v.x+y*v.y+z*v.z)/h,l=Math.sqrt(Math.max(0,x*x+y*y+z*z-g*g));f=Math.sign(g)*sm(1,32,Math.abs(g))*.17*(1-sm(120,260,l));}this.el=(this.el||0)+(f-(this.el||0))*(1-Math.exp(-dt*2));if(this.el)vol.p.addScaledVector(vol.v,this.el*dt);}
  // voler tout près l'un de l'autre rapporte ; un croisement s'entend
  cote(dt){const j=this.j,P=this.P,S=j.etat(),l=this.loin=P.p.distanceTo(S.p);if(S.e!=='vol'||P.e!=='vol'||S.t<4.5||P.t<4.5){this.duo=0;return;}
    if(l<14&&!this.passe){this.passe=true;j.vouf(l);}else if(l>24)this.passe=false;
    if(l<18){this.duo+=dt;if(this.duo>2){this.duo-=2;j.points(200,'Vol en duo');}}else this.duo=Math.max(0,this.duo-dt);}
  // cadrage à deux : je reste près du centre ; la caméra glisse, se tourne et recule juste assez pour que le partenaire entre dans l'image
  // c : vers le côté, h : vers le haut, dir : vers l'avant ; nuit : sous la roche, on reste près du sauteur
  cadre(c,h,dir,p,dt,nuit){const P=this.P,K=this.K||(this.K={x:0,y:0,z:0,a:0,b:0}),r=this.r||(this.r=new V3()),l=r.copy(P.p).sub(p).length(),v=this.enjeu&&P.e!=='pose'&&P.e!=='choc'?(1-sm(38,62,l))*(1-.7*sm(2,14,nuit)):0;
    let x=0,y=0,z=0,a=0,b=0;if(v>0){const cam=this.j.cam,t=Math.tan(cam.fov*Math.PI/360),ty=t*.80,tx=t*cam.aspect*.80,av=r.dot(dir),rx=r.dot(c),ry=r.dot(h);x=cl(rx*.35,-5,5);y=cl(ry*.3,-4,4);
      // angles sous lesquels la caméra voit chacun, pour un recul donné
      for(z=cl(-av,0,12);z<=12;z+=1){const m=3+z,o=Math.max(m+av,2),mx=-x/m,my=(-y-.7)/m,ox=(rx-x)/o,oy=(ry-y-.7)/o;a=cl(ox-cl(ox,-tx+.5/o,tx-.5/o),mx-tx*.5,mx+tx*.5);b=cl(oy-cl(oy,-ty+.5/o,ty-.5/o),my-ty*.45,my+ty*.62);if(Math.abs(ox-a)<tx&&Math.abs(oy-b)<ty)break;}
      a=cl(a,-.5,.5);b=cl(b,-.75,.75);}
    const k=1-Math.exp(-dt*2.6),q=v;K.x+=(x*q-K.x)*k;K.y+=(y*q-K.y)*k;K.z+=(Math.min(z,12)*q-K.z)*k;K.a+=(a*q-K.a)*k;K.b+=(b*q-K.b)*k;return K;}
  // le flou de vitesse épargne le partenaire : sa place à l'écran et son rayon
  nette(cam,o,m,vol){const P=this.P;o.set(0,0,0);{const q=this.c.copy(vol.p),l=q.distanceTo(cam.position);q.project(cam);m.set(q.x*.5+.5,q.y*.5+.5,l<1.5?.0001:1.1/(2*Math.tan(cam.fov*Math.PI/360)*l));}if(!this.enjeu||!vole(P))return;const l=P.p.distanceTo(cam.position),q=this.c.copy(P.p);if(P.e==='voile')q.y+=4;q.project(cam);if(q.z<1&&Math.abs(q.x)<1.2&&Math.abs(q.y)<1.2)o.set(q.x*.5+.5,q.y*.5+.5,Math.max(.022,(P.e==='voile'?6:1.25)*(this.ech||1)/(2*Math.tan(cam.fov*Math.PI/360)*l)));}
  // ───── événements reçus ─────
  message(m){if(!this.actif)return;const j=this.j;switch(m.e){
    case'bonjour':if(m.v!==VERSION){this.ferme();j.avis('Les deux téléphones n’ont pas la même version du jeu. Ferme-le puis rouvre-le sur chacun, avec Internet.',7000);return;}this.salue=true;j.avis(this.hote?'Vous êtes reliés ! Choisis la montagne, puis lance le saut.':'Vous êtes reliés ! Ton partenaire choisit la montagne.',5000);if(this.hote)this.dit({e:'carte',c:j.carte});return;
    case'carte':if(!this.hote)j.montre(m.c|0);return;
    case'lance':if(this.hote&&j.phase==='menu')this.lance();return;
    case'go':if(!this.hote)this.suit(m);return;
    case'pret':if(this.hote&&m.n===this.num)this.part();return;case'rate':if(this.hote)this.rate();return;
    case'part':if(!this.hote&&m.n===this.num)this.debut();return;
    case'veut':this.lui=true;if(this.moi)this.accord();else if(j.phase==='jeu')j.avis('Ton partenaire veut repartir du sommet : touche « Repartir » si tu es d’accord',6000);return;
    case'menu':if(j.phase!=='menu'){j.menu();j.avis('Ton partenaire est revenu au menu',4000);}this.repos();return;
    case'adieu':this.perdu(true);return;}}
  changeCarte(){if(this.hote)this.dit({e:'carte',c:this.j.carte});}
  // retour au menu, toujours reliés
  menu(){this.dit({e:'menu'});this.repos();}
  repos(){this.enjeu=false;this.attend=this.moi=this.lui=false;clearTimeout(this.tA);this.j.fumee.raz();if(this.corps)this.corps.groupe.visible=false;$('ami').style.opacity=0;}
  // ───── fin de la liaison ─────
  quitte(){this.dit({e:'adieu'});const l=this.lien;this.oublie();setTimeout(()=>l.ferme(true),250);}
  ferme(){const l=this.lien;this.oublie();l.ferme(true);}
  oublie(){this.repos();this.actif=false;this.corps?.groupe.removeFromParent();this.corps=null;this.j.separe();}
  perdu(volontaire){if(!this.actif)return;if(volontaire)this.lien.ferme(true);const seul=this.j.phase==='jeu';this.oublie();this.j.avis((volontaire?'Ton partenaire est parti.':'La liaison avec ton partenaire est coupée.')+(seul?' Tu continues seul.':''),5000);}
  // ───── affichage ─────
  // l'autre vole encore alors que j'ai fini : la caméra le suit
  get regarde(){return this.enjeu&&!this.P.fini&&(this.P.e==='vol'||this.P.e==='voile')&&this.j.phase==='fin';}
  camera(cam,dt,init){const P=this.P,o=this.o||(this.o={d:new V3(0,-.2,1),p:new V3()}),d=this.c.copy(P.v);if(d.lengthSq()<4)d.set(0,-.2,1).applyQuaternion(P.ori);d.normalize();const vo=P.e==='voile';if(init){o.d.copy(d);}o.d.lerp(d,1-Math.exp(-dt*4)).normalize();o.p.copy(P.p).addScaledVector(o.d,vo?-13:-5);o.p.y+=vo?3.2:1.5;const s=hauteur(o.p.x,o.p.z)+.8;if(o.p.y<s)o.p.y=s;cam.position.copy(o.p);cam.up.set(0,1,0);cam.lookAt(d.copy(P.p).addScaledVector(o.d,8));}
  hud(cam,now){const P=this.P,e=$('ami'),j=this.j;if(!this.enjeu)return;const a=this.c.copy(P.p);a.y+=P.e==='voile'?8:1.6;const av=a.clone().sub(cam.position).dot(cam.getWorldDirection(this.w||(this.w=new V3())));a.project(cam);this.dos=av<0;if(av<0){a.x=a.x>0?-1.5:1.5;a.y=-.45;}const b=1-2*72/innerWidth,cote=a.x>b?'d':a.x<-b?'g':'';e.dataset.cote=cote;a.x=cl(a.x,-b,b);a.y=cl(a.y,-.5,.62);const X=(a.x*.5+.5)*innerWidth;e.style.transform=`translate(${X}px,${j.placer(X,(-a.y*.5+.5)*innerHeight,64,28)}px)`;
    const pres=P.e==='attente'||this.loin<9&&!cote;e.style.opacity=j.phase==='jeu'&&!pres&&!(P.e==='pose'||P.e==='choc')?1:0;if(now-(this.tH||0)<200)return;this.tH=now;
    const muet=this.h()-this.recu>1.5;$('amiN').textContent=muet?'Partenaire…':'Partenaire '+(this.loin>995?(this.loin/1000).toFixed(1).replace('.',',')+' km':Math.round(this.loin)+' m')+(this.dos&&this.loin>9?' derrière':'');$('amiS').textContent=muet?'Liaison faible':'Partenaire '+fm(P.score);
    if(j.phase==='fin')this.bilan();}
  // qui gagne la manche : le meilleur score, une fois les deux sauts finis
  bilan(){const P=this.P,s=Math.round(this.j.etat().score),o=Math.round(P.score);let t;if(!P.fini)t=(P.e==='attente'?'Ton partenaire n’a pas encore sauté':P.e==='pose'?'Ton partenaire s’est posé':P.e==='choc'?'Ton partenaire est tombé':'Ton partenaire vole encore')+' : '+fm(o)+' points';else{if(!this.pris){this.pris=true;if(s!==o)this.manches[s>o?0:1]++;}t=(s>o?'Tu gagnes ! Ton partenaire : ':s<o?'Ton partenaire gagne : ':'Égalité : ')+fm(o)+' points';}
    $('fDuo').textContent=t+(this.manches[0]+this.manches[1]?`\nManches gagnées : ${this.manches[0]} à ${this.manches[1]}`:'');const b=$('encore');b.textContent=this.moi?'On attend ton partenaire…':this.lui?'Repartir ensemble':'Ressauter à deux';b.disabled=this.moi;}
}
