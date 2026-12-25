// Vertige — boucle de jeu, caméra, commandes, effets de vitesse, interface.
import * as THREE from 'three';
import {creerMonde,trier,soleilVu,U,DEPART,DEPARTS,terrain,hauteur,obstacles,manches,voutes,dansVoute,distRochers,axe,axeB,axeF,axeN,cl,mix,sm} from './monde.js';import {CARTES} from './cartes.js';import {creerPanache,creerOiseaux,creerFumee} from './effets.js';
import {creerPerso,BLEU} from './perso.js';import {Salon} from './salon.js';import {Duo} from './duo.js';import {vol} from './vol.js';import {sons} from './sons.js';import {pont,Q,r as rendre,ambiance,choisir,tropLourd,CHOIX,NOMS as NIVEAUX} from './image.js';import {Cadence} from '../moteur/cadence.js';import {majour} from '../moteur/majour.js';
const $=i=>document.getElementById(i),V3=THREE.Vector3,Y=new V3(0,1,0);
const TEST=new URLSearchParams(location.search).has('test');
const MOBILE=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>1;
const memo={lire(k,d){try{return JSON.parse(localStorage.getItem('vertige-'+k))??d;}catch(e){return d;}},ecrire(k,v){try{localStorage.setItem('vertige-'+k,JSON.stringify(v));}catch(e){}}};
// ---------- rendu ----------
// three.js garde la scène et les animations ; lumière, ombres et image viennent du moteur commun (js/image.js, moteur/)
const renderer=pont.renderer;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(70,1,.35,19000);
const soleil=new THREE.DirectionalLight(0xfff0da,3.1);soleil.castShadow=true;soleil.shadow.mapSize.set(Q.perso,Q.perso);soleil.shadow.radius=2;soleil.shadow.bias=-.0006;soleil.shadow.normalBias=.02;const sc=soleil.shadow.camera;sc.near=1;sc.far=700;const jour=new THREE.HemisphereLight(0xbcd6ff,0x6d7a5a,.75);scene.add(soleil,soleil.target,jour);
// la finesse de l'image s'ajuste pendant le saut pour rester à 60 images par seconde
let finesse=1;const cadence=new Cadence({min:.55,trop:tropLourd});
function taille(){cam.aspect=innerWidth/innerHeight;pont.taille(finesse);}
// filets d'air
const filets=(()=>{const N=Q.filets,g=new THREE.InstancedBufferGeometry(),q=new THREE.PlaneGeometry(1,1);g.index=q.index;g.setAttribute('position',q.attributes.position);const a=new Float32Array(N*3);for(let i=0;i<a.length;i++)a[i]=Math.random();g.setAttribute('g',new THREE.InstancedBufferAttribute(a,3));g.instanceCount=N;
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,uniforms:{d:{value:new V3(0,0,1)},l:{value:0},o:{value:0}},vertexShader:'attribute vec3 g;uniform vec3 d;uniform float l,o;varying float a;varying vec2 u;void main(){const float L=34.;vec3 p=mod(g*L-cameraPosition,L)-L*.5;float r=length(p);vec3 k=normalize(p);vec3 s=normalize(cross(d,k)+vec3(1e-4));vec3 w=cameraPosition+p+d*position.y*l+s*position.x*(.012+.0032*r);a=o*smoothstep(1.5,5.,r)*(1.-smoothstep(11.,17.,r));u=position.xy*2.;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader:'varying float a;varying vec2 u;void main(){gl_FragColor=vec4(vec3(.85,.93,1.)*a*(1.-abs(u.x))*(1.-u.y*u.y),1.);}'}));m.frustumCulled=false;m.renderOrder=9;scene.add(m);return m;})();
const panache=creerPanache(scene,Q.panache),oiseaux=creerOiseaux(scene,()=>sons.choucas());
const CALME=matchMedia('(prefers-reduced-motion:reduce)').matches;
// ---------- commandes ----------
const cmd={x:0,y:0,id:null,x0:0,y0:0},K={};let inverse=memo.lire('inverse',false);
const zone=$('zone'),manette=$('manette'),pouce=$('pouce');
zone.addEventListener('pointerdown',e=>{if(phase!=='jeu')return;sons.init();if(vol.etat==='attente'){sauter();}if(cmd.id!==null)return;cmd.id=e.pointerId;cmd.x0=e.clientX;cmd.y0=e.clientY;try{zone.setPointerCapture(e.pointerId);}catch(_){}manette.style.transform=`translate(${e.clientX}px,${e.clientY}px)`;pouce.style.transform='';manette.classList.add('on');});
zone.addEventListener('pointermove',e=>{if(e.pointerId!==cmd.id)return;const R=Math.min(74,innerWidth*.19);let x=(e.clientX-cmd.x0)/R,y=(e.clientY-cmd.y0)/R;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l;}pouce.style.transform=`translate(${x*42}px,${y*42}px)`;const c=v=>Math.sign(v)*Math.pow(Math.abs(v),1.35);cmd.x=c(x);cmd.y=c(y)*(inverse?-1:1);});
const lache=e=>{if(e.pointerId!==cmd.id)return;cmd.id=null;cmd.x=cmd.y=0;manette.classList.remove('on');};zone.addEventListener('pointerup',lache);zone.addEventListener('pointercancel',lache);
addEventListener('contextmenu',e=>{if(!e.target.closest?.('input'))e.preventDefault();});
addEventListener('keydown',e=>{if(e.target.matches?.('input')||phase==='salon'){if(e.key==='Escape')retour();return;}if(/^Arrow| /.test(e.key))e.preventDefault();if(e.repeat)return;K[e.key]=1;if(e.key===' '||e.key==='Enter'){if(phase==='menu')commencer();else if(phase==='fin')encore();else if(vol.etat==='attente')sauter();else ouvrir();}if(e.key==='Escape')retour();if(e.key==='r'&&phase!=='menu'){if(vol.etat==='voile')ressauter();else encore();}});addEventListener('keyup',e=>{K[e.key]=0;});
const lire=()=>{let x=cmd.x,y=cmd.y;const s=inverse?-1:1;if(K.ArrowLeft||K.q)x-=.85;if(K.ArrowRight||K.d)x+=.85;if(K.ArrowDown||K.s)y+=.85*s;if(K.ArrowUp||K.z)y-=.85*s;return[cl(x,-1,1),cl(y,-1,1)];};
// ---------- partie ----------
let phase='charge',perso,parties=0,duo=null,gesteCour='Idle_Loop';const st={};
// chaque montagne a ses records
let nCarte=CARTES[memo.lire('carte',1)]?memo.lire('carte',1):1,carte=CARTES[nCarte];const cle=k=>nCarte===1?k:k+nCarte;const record=()=>memo.lire(cle('record'),0),noterRecord=s=>memo.ecrire(cle('record'),s);
const cible=new V3(),cibles=[];
// ---------- parcours : le trajet se choisit en vol ----------
const NOMS={A:'Grand canyon',B:'Vallée blanche',F:'La Faille'};
function viser(i){cible.copy(cibles[i]);}
function suivreParcours(dt){const p=vol.p;if(vol.etat!=='vol')return;if(nCarte!==1)return suivrePassages();
  if(p.z>840&&p.z<2900){const b=p.x<(axe(p.z)+axeB(p.z))/2;if(b!==(st.route==='B')&&(st.route!=='F')){st.route=b?'B':'A';viser(b?1:0);if(b)dire(NOMS.B,1900);}}
  if(st.route==='A'&&p.z>1680&&p.z<2640){const x=axeF(p.z);if(x-axe(p.z)>95&&Math.abs(p.x-x)<65&&p.y<hauteur(x,p.z)+230){st.faille+=dt;if(st.faille>.8){st.route='F';dire(NOMS.F,1900);}}}
  if(st.route==='F'&&!st.failleOk&&p.z>2700){st.failleOk=true;points(800,'La Faille');}}
// passages périlleux : gagnés à la sortie, si on y est resté presque tout du long
function limites(q){const v=q.voute!==undefined?voutes[q.voute]:null;return v?[v.za,v.zb]:[q.z0,q.z1];}
function suivrePassages(){const p=vol.p,dz=p.z-st.zPrec;if(dz<=0)return;for(const q of carte.passages){if(st.pass[q.id]===true)continue;const[z0,z1]=limites(q);if(st.zPrec<z0||st.zPrec>z1+30)continue;
    if(p.z<=z1){const x=axeN(q.axe,p.z);if(q.id==='S'?p.y<obstacles.pont.y(p.x)-.5:q.voute!==undefined?dansVoute(p.x,p.y,p.z)>0:Math.abs(p.x-x)<q.r&&vol.haut<q.h){if(!st.pass[q.id]&&q.id!=='S')dire(q.nom,1500);st.pass[q.id]=(st.pass[q.id]||0)+dz;}}
    else{if(st.pass[q.id]>(z1-z0)*.72)gagner(q);else st.pass[q.id]=-1e9;}}
  // le rideau d'eau de la grotte
  const v=voutes[0];if(v?.rideau&&st.zPrec<v.rideau&&p.z>=v.rideau&&Math.abs(p.x-axeN('axeG',p.z))<36&&p.y<v.s[0][3]+14){st.eau=1;st.secousse=Math.max(st.secousse,.9);sons.cascade();vib([30,20,60,20,30]);}}
function gagner(q){st.pass[q.id]=true;st.nPass++;// le vent s'engouffre et relance le sauteur
  vol.elan=1.1;points(q.pts,q.nom);st.souffle=1;vib([40,30,90]);sons.vouf(0,1);const m=memo.lire(cle('parcours'),{});m[q.id]=(m[q.id]||0)+1;memo.ecrire(cle('parcours'),m);if(st.nPass===carte.passages.length)setTimeout(()=>{points(5000,'Tous les passages');dire('Légende !',3000);},900);}
// panneaux flottants à l'entrée des bifurcations et des passages
let entrees=[];
function preparerEntrees(){for(const e of entrees)e.el.remove();entrees=nCarte===1?[{id:'B',nom:NOMS.B,x:axeB(900),z:900,h:150,de:420,a:930},{id:'F',nom:NOMS.F,x:axeF(1840),z:1840,h:120,de:1120,a:1760}]:carte.passages.map(q=>{const z=limites(q)[0];return{id:q.id,nom:q.nom+'  +'+q.pts,x:axeN(q.axe,z),z,h:q.voute!==undefined?26:q.id==='S'?70:60,de:q.vu[0],a:q.vu[1],q};});
  for(const e of entrees){e.p=new V3(e.x,hauteur(e.x,e.z)+e.h,e.z);const d=e.el=document.createElement('div'),i=document.createElement('div');d.className='entree';i.textContent=e.nom;d.append(i);$('repere').after(d);e.l=i.textContent.length*3.4+10;}}
function raz(){Object.assign(st,{score:0,prox:0,vmax:0,min:99,arche:false,zPrec:0,t:0,fin:0,secousse:0,tcoeur:0,serie:0,route:'A',faille:0,failleOk:false,ouvert:0,ko:null,rouge:0,palier:0,fete:false,bien:false,pass:{},nPass:0,eau:0,souffle:0,palierV:0,dObs:99,nuit:0,frisson:0,repos:0,tvib:0,compte:0,regarde:false});oiseaux.raz();viser(0);vol.prete(duo?DEPARTS[duo.hote?0:1]:DEPART);perso.voile.visible=false;perso.sac.visible=true;perso.joue('Idle_Loop',0);camI.dir.set(0,-.35,1).normalize();camI.init=camI.coupe=true;poids.saut=poids.vol=poids.voile=0;ori.identity();$('ouvrir').classList.remove('on','urgent');$('vue2').classList.remove('on');$('alerte').textContent='';$('hud').classList.remove('on');dire('');}
function commencer(){sons.init();if(duo)return duo.veut();phase='jeu';$('menu').classList.remove('on');$('fin').classList.remove('on');$('consigne').classList.add('on');
  const d=document.documentElement;if(MOBILE&&!window.ReactNativeWebView&&!document.fullscreenElement&&d.requestFullscreen)d.requestFullscreen({navigationUI:'hide'}).catch(()=>{});}
// sous voile : on garde le record déjà atteint et on repart du sommet sans attendre l'atterrissage
function ressauter(){if(phase!=='jeu')return;if(duo){if(!duo.lui)avis('Demande envoyée à ton partenaire',2500);duo.veut();return;}if(vol.etat!=='voile')return;garderScore();$('gains').textContent='';recommencer();}
function garderScore(){const s=Math.round(st.score);if(phase==='jeu'&&vol.etat==='voile'&&s>record())noterRecord(s);}
// à deux, on ne repart que d'un commun accord
function encore(){if(duo)duo.veut();else recommencer();}
function recommencer(){$('consigne').firstElementChild.textContent='Touche pour sauter';cmd.id=null;cmd.x=cmd.y=0;manette.classList.remove('on');$('encoreVol').classList.remove('on');$('fin').classList.remove('on');raz();phase='jeu';$('consigne').classList.add('on');}
// touche retour du téléphone ou Échap : retour au menu ; depuis le menu, l'application Android se ferme
function retour(){if(phase==='salon')return salon.retour();if(duo&&phase==='menu')return duo.quitte();if(phase==='charge'||phase==='menu'){window.ReactNativeWebView?.postMessage('quitter');return;}if(duo)duo.menu();versMenu();}
function versMenu(){garderScore();recommencer();$('consigne').classList.remove('on');$('gains').textContent='';phase='menu';afficherParcours();$('menu').classList.add('on');}
function sauter(){if(vol.etat!=='attente'||phase!=='jeu'||st.compte>0)return;parties++;vol.saute();sons.saut();sons.cri();dire('Yahooo !',1500);perso.joue('Jump_Loop',.2);$('consigne').classList.remove('on');$('hud').classList.add('on');vib(30);setTimeout(()=>{if(vol.etat==='vol'&&parties<3)dire('Glisse le doigt : pousse pour plonger, tire pour planer',4200);},1600);}
function ouvrir(){if(vol.haut<14&&vol.etat==='vol')return;if(vol.etat==='vol'&&st.nuit>0){dire('Pas sous la roche !',1200);return;}if(!vol.ouvre())return;st.ouvert=vol.haut;sons.ouverture();$('ouvrir').classList.remove('on','urgent');vib([40,60,120]);st.secousse=.5;if(vol.haut<60){points(150,'Ouverture basse');}else if(parties<3)dire('Rejoins la cible. Tire vers toi juste avant de toucher le sol',5200);}
const vib=p=>{try{navigator.vibrate&&navigator.vibrate(p);}catch(e){}};
let tDire;function dire(t,d=2200){const m=$('message');clearTimeout(tDire);m.textContent=t;m.classList.toggle('on',!!t);if(t)tDire=setTimeout(()=>m.classList.remove('on'),d);}
function points(n,t){st.score+=n;const e=document.createElement('div');e.textContent=`${t}  +${n}`;$('gains').append(e);setTimeout(()=>e.remove(),2300);sons.bonus(st.palier%5);}
function finir(ev){st.fin=.001;st.ko=ev;$('ouvrir').classList.remove('on','urgent');$('alerte').textContent='';cmd.x=cmd.y=0;
  if(ev==='pose'){const vz=-vol.v.y,d=Math.hypot(vol.p.x-cible.x,vol.p.z-cible.z);const pente=Math.max(Math.abs(hauteur(vol.p.x+2,vol.p.z)-vol.sol),Math.abs(hauteur(vol.p.x,vol.p.z+2)-vol.sol))/2;st.dcible=d;st.vz=vz;vol.etat='pose';sons.pose();
    if(vz>6.6||pente>1.3){st.titre='Atterrissage brutal';st.sous=pente>1.3?'Le terrain était trop raide pour se poser.':'Tire vers toi juste avant le sol pour freiner.';perso.joue('Death01',.15,true);st.bien=false;vib(200);st.secousse=.8;}
    else{st.bien=true;perso.joue('Jump_Land',.1,true);const pr=Math.round(1500*Math.pow(1-sm(3,260,d),2));if(pr>0)points(pr,d<18?'Sur la cible':'Précision');if(vz<3.2)points(250,'Posé en douceur');points(300,'Saut réussi');st.titre=d<6?'En plein centre !':d<18?'Sur la cible !':d<120?'Beau saut':'Posé loin du but';st.sous=d<18?`À ${d.toFixed(1).replace('.',',')} m du centre.`:`À ${Math.round(d)} m de la cible.`;}}
  else{vol.etat='choc';sons.choc();vib([200,60,200]);st.secousse=1.6;st.rouge=.8;st.bien=false;st.titre=ev==='arbre'?'Dans les sapins':'Percuté la paroi';st.sous=ev==='arbre'?'Garde un peu plus de hauteur au-dessus de la forêt.':vol.p.y<260?'Ouvre le parachute plus tôt, en arrivant dans la vallée.':'Écarte-toi plus tôt des parois.';perso.joue('Jump_Loop',.1);}}
function resultat(){phase='fin';const s=Math.round(st.score),r=record(),neuf=s>r;if(neuf)noterRecord(s);if(st.bien&&nCarte===1)noterParcours(s);$('fParcours').textContent=nCarte===1?NOMS[st.route]:st.nPass?`Passages franchis : ${st.nPass} sur ${carte.passages.length}`:'Aucun passage franchi : suis les panneaux';$('hud').classList.remove('on');$('fTitre').textContent=st.titre;$('fSous').textContent=st.sous;$('fScore').textContent=s.toLocaleString('fr-FR');$('fRecord').textContent=neuf?'Nouveau record':`Record : ${r.toLocaleString('fr-FR')}`;
  $('fV').textContent=Math.round(st.vmax*3.6)+' km/h';$('fT').textContent=Math.round(st.t)+' s';$('fP').textContent=st.min>90?'–':(st.min<10?st.min.toFixed(1).replace('.',','):Math.round(st.min))+' m';$('fDuo').textContent='';if(duo)duo.bilan();$('fin').classList.add('on');}
// meilleur score par parcours réussi, rappelé au menu
function noterParcours(s){const m=memo.lire(cle('parcours'),{});if(!(m[st.route]>=s)){m[st.route]=s;memo.ecrire(cle('parcours'),m);}}
function afficherParcours(){const m=memo.lire(cle('parcours'),{}),u=$('mParcours');u.classList.toggle('deux',nCarte!==1);u.replaceChildren(...(nCarte===1?Object.entries(NOMS):carte.passages.map(q=>[q.id,q.nom])).map(([k,n])=>{const l=document.createElement('li'),v=document.createElement('span');l.textContent=n;v.textContent=nCarte===1?m[k]?fm(m[k]):'à découvrir':m[k]?'✓':'–';l.append(v);return l;}));
  $('mRecord').textContent=record()?'Ton record : '+fm(record()):'';$('depart').textContent=carte.texte;for(const b of $('cartes').children)b.setAttribute('aria-pressed',+b.dataset.n===nCarte);}
for(const n in CARTES){const b=document.createElement('button'),t=document.createElement('b'),i=document.createElement('span');b.dataset.n=n;t.textContent=CARTES[n].nom;i.textContent='Départ à '+CARTES[n].depart.toLocaleString('fr-FR')+' m';b.append(t,i);b.addEventListener('click',()=>choisirCarte(+n));$('cartes').append(b);}
async function choisirCarte(n){if(n===nCarte||phase!=='menu'||duo&&!duo.hote)return;try{await installer(n);memo.ecrire('carte',n);duo?.changeCarte();}catch(e){}}
async function installer(n){const av=nCarte;try{await chargerCarte(n);}catch(e){console.error(e);nCarte=av;carte=CARTES[av];phase='menu';$('charge').classList.remove('on');$('menu').classList.add('on');$('mRecord').textContent='Cette montagne n’a pas pu être chargée. Vérifie la connexion et réessaie.';throw e;}}
// télécharge et installe une montagne, puis revient au menu
async function chargerCarte(n){phase='charge';$('jauge').style.transform='scaleX(0)';$('menu').classList.remove('on');$('charge').classList.add('on');await creerMonde(scene,renderer,q=>{$('jauge').style.transform=`scaleX(${q})`;},n);nCarte=n;carte=CARTES[n];ambiance(n);{const k=new V3(...carte.sol),m=Math.max(k.x,k.y,k.z);soleil.color.setRGB(k.x/m,k.y/m,k.z/m);}taille();
  cibles.length=0;for(const c of terrain.D.cibles)cibles.push(new V3(c.x,hauteur(c.x,c.z),c.z));preparerEntrees();raz();afficherParcours();camI.fov=fovVue(56);phase='menu';pas(.016);await pont.compile(scene,cam);rendu();$('charge').classList.remove('on');$('menu').classList.add('on');}
// ---------- caméra ----------
const camI={dir:new V3(0,-.3,1),pos:new V3(),reg:new V3(),up:new V3(0,1,0),init:true,fov:60,dist:4};const poids={saut:0,vol:0,voile:0};const ori=new THREE.Quaternion(),mB=new THREE.Matrix4(),qB=new THREE.Quaternion();
const a=new V3(),b=new V3(),c=new V3(),d=new V3();
function fovVue(h){const as=cam.aspect;if(as>=1)return h;return cl(2*Math.atan(Math.tan(h*Math.PI/360)*Math.min(1.75,.80/as))*57.296,h,119);}
function camera(dt,t){const p=vol.p,e=vol.etat,V=vol.v.length();let fov=62;
  if(e==='attente'){const m=phase==='menu'||phase==='salon',w=Math.sin(t*.23);const an=m?2.62+w*.34:2.93+w*.10;a.set(p.x+Math.sin(an)*(m?3.7:2.5),p.y+(m?2.75:3.3)+Math.sin(t*.31)*.15,p.z+Math.cos(an)*(m?3.7:2.0));b.set(p.x+(m?-.25:0),p.y+(m?-.1:-.9),p.z+(m?1.6:1.9));if(duo?.enjeu&&!m){a.x-=p.x*.9;a.z-=1.5;a.y+=.25;b.x-=p.x*.9;b.y+=.25;}const k=camI.init?1:1-Math.exp(-dt*2.2);camI.pos.lerp(a,k);camI.reg.lerp(b,k);camI.up.lerp(Y,k).normalize();fov=m?56:62;}
  else if(e==='vol'||e==='choc'){a.copy(vol.v);if(e==='choc')a.copy(camI.dir);if(a.lengthSq()<1)a.set(0,-.2,1);a.normalize();camI.dir.lerp(a,1-Math.exp(-dt*(vol.t<2.5?2.6:5))).normalize();
    b.set(0,1,0).addScaledVector(camI.dir,-camI.dir.y);if(b.lengthSq()<.0025)b.set(Math.sin(vol.cap),0,Math.cos(vol.cap));b.normalize();c.crossVectors(b,camI.dir).normalize();
    const D=mix(3.1,2.55,sm(15,85,V))+(e==='choc'?Math.min(st.fin,1.2)*2.4:0),H=mix(.95,.78,sm(10,80,V))+(e==='choc'?Math.min(st.fin,1.2)*1.6:0);a.copy(p).addScaledVector(camI.dir,-D).addScaledVector(b,H).addScaledVector(c,vol.roulis*.42);
    // à deux : le cadre s'élargit et glisse vers le partenaire quand il vole tout près
    const du=duo?duo.cadre(c,b,camI.dir,p,dt,st.nuit):null;if(du)a.addScaledVector(camI.dir,-du.z).addScaledVector(b,du.y+.06*du.z).addScaledVector(c,du.x);
    const k=1-Math.exp(-dt*(vol.t<1.5?5:16));d.copy(vol.v).multiplyScalar(dt);if(e==='vol')camI.pos.add(d),camI.reg.add(d);camI.pos.lerp(a,k);a.copy(p).addScaledVector(camI.dir,7).addScaledVector(b,.35);if(du){const l=du.z+10;a.addScaledVector(c,du.x+du.a*l).addScaledVector(b,du.y+du.b*l);}camI.reg.lerp(a,1-Math.exp(-dt*(vol.t<1.5?4:18)));
    b.normalize().addScaledVector(c,-Math.sin(vol.roulis)*.72).normalize();camI.up.lerp(b,1-Math.exp(-dt*5)).normalize();fov=mix(60,99,sm(12,82,V))+st.prox*5+st.souffle*9;
    if(casque&&e==='vol'&&vol.t>1.1){b.normalize();camI.pos.lerp(a.copy(p).addScaledVector(camI.dir,.98).addScaledVector(b,.10),1-Math.exp(-dt*40));fov+=5;}}
  else{const f=e==='pose';camI.dir.lerp(a.set(Math.sin(vol.cap),f?-.25:-.42,Math.cos(vol.cap)).normalize(),1-Math.exp(-dt*(f?1.2:2.2))).normalize();const D=f?5.4:mix(4.7,11.5,sm(.3,2,vol.tv));a.copy(p).addScaledVector(camI.dir,-D);a.y+=f?1.4:mix(1,2.3,sm(.3,2,vol.tv));d.copy(vol.v).multiplyScalar(f?0:dt);camI.pos.add(d).lerp(a,1-Math.exp(-dt*3.2));b.copy(p);b.y+=f?1.0:mix(0,1.2,sm(.3,2,vol.tv));b.addScaledVector(camI.dir,f?0:3);camI.reg.add(d).lerp(b,1-Math.exp(-dt*5));camI.up.lerp(Y,1-Math.exp(-dt*3)).normalize();fov=f?52:60;}
  // la caméra n'entre jamais dans le rocher
  if(e!=='attente')for(let i=0;i<8&&(camI.pos.y<hauteur(camI.pos.x,camI.pos.z)+.7||st.nuit>0&&distRochers(camI.pos)<.5);i++){camI.pos.lerp(a.copy(p).setY(p.y+.8),.22);}
  perso.groupe.visible=!(casque&&e==='vol'&&vol.t>1.35);camI.init=false;cam.position.copy(camI.pos);const rafale=e==='vol'?Math.pow(Math.max(0,Math.sin(t*.9)*Math.sin(t*.37+1)),3)*sm(30,60,V):0;st.rafale=rafale;const r=st.secousse*.10+rafale*.05+(e==='vol'?Math.min(1.4,Math.pow(V/80,2.6))*.045+st.prox*.03:0);if(r>0){cam.position.x+=(Math.sin(t*71)+Math.sin(t*113+1))*r*.5;cam.position.y+=(Math.sin(t*83+2)+Math.sin(t*127))*r*.5;}
  cam.up.copy(camI.up);cam.lookAt(camI.reg);if(r>0)cam.rotateZ(Math.sin(t*61)*r*.10);
  camI.fov+=(fovVue(fov)-camI.fov)*(1-Math.exp(-dt*3));cam.fov=camI.fov;cam.updateProjectionMatrix();}
// ---------- boucle ----------
let T=0;
// frôlements, obscurité, paliers de vitesse
function sensations(dt,V){const p=vol.p;st.nuit=dansVoute(p.x,p.y,p.z);st.repos-=dt;
  const o=distRochers(p);if(o<17&&o>st.dObs&&!st.passe){st.passe=true;sons.vouf(vol.cote,cl(1.25-o/17));if(o<9)vib(25);if(o<4.5&&V>38)frisson();}if(o>st.dObs+3||o>25)st.passe=o<25;if(o<st.dObs-.5)st.passe=false;st.dObs=o;
  if(vol.dist<3&&V>45&&vol.t>4.5)frisson();if(vol.dist<7&&vol.t>4.5){st.tvib-=dt;if(st.tvib<0){st.tvib=.16;vib(vol.dist<4?35:16);}}
  const n=V*3.6>=300?3:V*3.6>=250?2:V*3.6>=200?1:0;if(n>st.palierV){st.palierV=n;dire([0,200,250,300][n]+' km/h !',1000);st.souffle=Math.max(st.souffle,.5);sons.vouf(0,.7);}}
// une demi-seconde au ralenti quand ça passe vraiment tout près
function frisson(){if(st.repos>0||CALME||st.fin||duo)return;st.repos=5;st.frisson=.62;sons.coeur();}
// poids des poses, puis corps et voile : les mêmes pour moi et pour mon partenaire
function doser(s,dt){const e=s.e,P=s.poids,k=(n,v,r)=>P[n]+=(v-P[n])*(1-Math.exp(-dt*r)),enV=e==='vol'||e==='choc';k('saut',enV?1-sm(.9,2.1,s.t):0,7);k('vol',enV?sm(.7,1.9,s.t):0,7);k('voile',e==='voile'?1:0,e==='pose'?9:4);}
function habiller(pe,s,dt){const e=s.e,V=s.v.length(),G=pe.groupe;G.position.copy(s.p);if(e==='attente'||e==='vol')pe.voile.visible=false;
  G.quaternion.copy(s.ori);
  // le corps tourne autour du bassin en vol, autour des pieds au sol
  const bas=Math.max(s.poids.saut*sm(.1,.7,s.t),s.poids.vol);if(bas>.01){a.set(0,1,0).applyQuaternion(s.ori);G.position.addScaledVector(a,-.98*bas*G.scale.x);if(e!=='attente')G.position.y+=.98*bas*(s.t<1.2&&e==='vol'?1-sm(.1,1.2,s.t)*.45:.35*(1-sm(1.2,2.4,s.t)));}
  pe.cmd.x=s.roulis/1.18;pe.cmd.p=s.tang;pe.cmd.v=cl(V/60)+s.prox*.3;pe.cmd.tg=cl(-s.roulis+Math.max(0,s.tang));pe.cmd.td=cl(s.roulis+Math.max(0,s.tang));if(e!=='voile')pe.cmd.tg=pe.cmd.td=0;
  pe.maj(dt,s.poids.voile>.02?[['voile',s.poids.voile],['vol',s.poids.vol*(1-s.poids.voile)]]:[['vol',s.poids.vol],['saut',s.poids.saut]],s.poids.vol);
  if(e==='voile'){const o=sm(.12,1.5,s.tv),v=pe.voile;v.visible=true;const ech=mix(.06,1,Math.pow(o,1.4))*(1+Math.sin(s.tv*9)*.06*Math.exp(-s.tv*1.3));v.scale.set(ech,mix(.35,1,sm(0,.5,s.tv)),mix(.12,1,o));v.rotation.z=0;v.rotation.x=mix(-.9,0,sm(0,1.3,s.tv));v.position.set(0,0,0);}
  else if(e==='pose'&&pe.voile.visible){const o=s.fin;const v=pe.voile;v.rotation.x=-sm(0,1.7,o)*1.45;v.scale.y=mix(1,.82,sm(0,1.7,o));v.scale.x=mix(1,.8,sm(.4,2,o));if(o>1.75)v.visible=false;}
}
const S0={poids,ori,p:vol.p,v:vol.v};const etatMoi=()=>{S0.e=vol.etat;S0.t=vol.t;S0.tv=vol.tv;S0.roulis=vol.roulis;S0.tang=vol.tang;S0.prox=st.prox;S0.fin=st.fin;S0.geste=gesteCour;S0.score=st.score;S0.fini=phase==='fin';S0.nPass=st.nPass;S0.nuit=st.nuit;return S0;};
// à deux : trois, deux, un… et les deux sautent au même instant, sinon ils se perdent de vue dès le départ
function compter(dt){if(!(st.compte>0))return;const n=Math.ceil(st.compte);st.compte-=dt;const m=Math.ceil(st.compte),t=$('consigne').firstElementChild;if(m>0){if(t.textContent!==String(m)){t.textContent=m;vib(20);}}else if(n>0){vib(90);sons.vouf(0,.6);sauter();}}
let vu=1,noir=0;
function pas(dt){T+=dt;U.uT.value=T;const e0=vol.etat;const[cx,cy]=phase==='jeu'?lire():[0,0];
  if(st.fin===0&&(e0==='vol'||e0==='voile')){const ev=vol.maj(dt,cx,cy);st.t+=dt;if(duo&&e0==='vol'&&!ev)duo.rapproche(vol,dt);const V=vol.v.length();st.vmax=Math.max(st.vmax,V);
    if(e0==='vol'&&vol.t>4.5){const D=vol.dist;st.min=Math.min(st.min,Math.max(.6,D));const pr=1-sm(4,25,D);st.prox+=(pr-st.prox)*(1-Math.exp(-dt*8));if(D<25){const g=(D<6?300:D<12?120:40)*cl(V/50,.5,1.5)*dt;st.score+=g;st.serie+=g;const n=Math.floor(st.serie/400);if(n>st.palier){st.palier=n;sons.bonus(n%5);dire(['Au ras du rocher !','Magnifique !','Quelle ligne !','Incroyable !'][n%4],1300);}}
      if(!st.arche&&st.zPrec<obstacles.archeZ&&vol.p.z>=obstacles.archeZ&&Math.abs(vol.p.x-obstacles.archeX)<70&&vol.p.y<obstacles.archeY){st.arche=true;points(500,'Sous l’arche');}}
    else st.prox*=Math.exp(-dt*5);suivreParcours(dt);if(e0==='vol')sensations(dt,V);st.zPrec=vol.p.z;if(ev)finir(ev);}
  else if(e0==='attente'){if(phase==='jeu'){compter(dt);st.tcoeur-=dt;if(st.tcoeur<0){st.tcoeur=.95;sons.coeur();}}}
  if(st.fin>0){st.fin+=dt;st.prox*=Math.exp(-dt*4);if(phase==='jeu'&&st.fin>(st.bien?2.6:1.7))resultat();}
  if(st.bien&&st.fin>1.5&&!st.fete){st.fete=true;perso.joue(st.dcible<18?'Dance_Loop':'Idle_Loop',.4);}
  st.secousse*=Math.exp(-dt*3.2);st.rouge*=Math.exp(-dt*2.2);
  // orientation du corps
  const e=vol.etat,V=vol.v.length(),enV=e==='vol'||e==='choc';etatMoi();doser(S0,dt);
  if(e==='attente'){ori.setFromAxisAngle(Y,0);}
  else if(enV){if(e==='vol'){d.copy(vol.v).normalize();b.set(0,1,0).addScaledVector(d,-d.y);if(b.lengthSq()<.001)b.set(0,0,1);b.normalize();c.crossVectors(b,d).normalize();const inc=mix(.10,.62,sm(-.2,1,vol.tang))*sm(1,2.6,vol.t)-.05;a.copy(d).multiplyScalar(Math.cos(inc)).addScaledVector(b,Math.sin(inc));b.crossVectors(a,c).normalize();b.crossVectors(d,c).negate();b.crossVectors(a,c);if(b.dot(Y)<0&&Math.abs(d.y)<.98)b.negate();
        const r=vol.roulis;b.applyAxisAngle(a,r);c.copy(b).negate();mB.makeBasis(d.crossVectors(a,c),a,c);qB.setFromRotationMatrix(mB);ori.slerp(qB,1-Math.exp(-dt*(vol.t<2?1.0+vol.t*2.2:9)));}
      else{ori.multiply(qB.setFromAxisAngle(a.set(1,.3,.2).normalize(),dt*5*Math.exp(-st.fin*2)));}}
  else{qB.setFromEuler(new THREE.Euler((e==='voile'?-.05-Math.max(0,vol.tang)*.28+Math.max(0,-vol.tang)*.15+Math.sin(T*1.3)*.03:0)+(vol.tv<1.6&&e==='voile'?-Math.sin(vol.tv*3)*.5*Math.exp(-vol.tv*1.4):0),vol.cap,e==='voile'?vol.roulis*.42+Math.sin(T*1.1)*.03:0,'YXZ'));ori.slerp(qB,1-Math.exp(-dt*(e==='pose'?10:4.5)));}
  habiller(perso,S0,dt);
  if(e==='choc'){a.copy(vol.v).multiplyScalar(-.02*Math.exp(-st.fin*2)*dt*60);vol.p.addScaledVector(a,.3);}
  // lumière et ombre centrées sur le sauteur
  const S=e==='voile'||e==='pose'?9:3.2;if(sc.right!==S){sc.left=sc.bottom=-S;sc.right=sc.top=S;sc.updateProjectionMatrix();}soleil.target.position.copy(st.regarde?duo.P.p:vol.p);soleil.target.position.y+=e==='voile'?3:0;soleil.position.copy(soleil.target.position).addScaledVector(U.uSoleil.value,40);
  for(const m of manches){m.sac.rotation.y=2.2+Math.sin(T*.7)*.2;m.sac.rotation.z=-.35+Math.sin(T*2.3)*.08;}
  st.eau*=Math.exp(-dt*.75);st.souffle*=Math.exp(-dt*2.4);if(st.fin||e!=='vol')st.nuit=e==='choc'?st.nuit:0;if(st.regarde){const p=duo.P.p;st.nuit=dansVoute(p.x,p.y,p.z);}
  // le sauteur est au soleil, à l'ombre d'une paroi ou sous la roche ; l'œil s'habitue tout seul (moteur)
  {const no=sm(2,45,st.nuit),q=st.regarde?duo.P.p:vol.p,s=no>.5?0:soleilVu(q.x,q.z,q.y);noir+=(no-noir)*(1-Math.exp(-dt*5));vu+=(s*(1-no)-vu)*(1-Math.exp(-dt*7));soleil.intensity=5.2*vu+.02;jour.intensity=1.1*(1-.9*noir);scene.environmentIntensity=1.25*(1-.82*noir);U.uLampe.value+=(no*1.5-U.uLampe.value)*(1-Math.exp(-dt*4));}
  panache.maj(dt,vol,T);oiseaux.maj(dt,vol);
  if(duo){etatMoi();duo.pas(dt);}camera(dt,T);
  // mon saut est fini, l'autre vole encore : on le regarde
  {const r=!!duo?.regarde;if(r){duo.camera(cam,dt,!st.regarde);cam.fov=fovVue(66);cam.updateProjectionMatrix();}st.regarde=r;}
  const fu=filets.material.uniforms;fu.d.value.copy(vol.v).normalize();fu.l.value=.2+V*.058;fu.o.value=e==='vol'?sm(18,72,V)*.95:0;filets.visible=fu.o.value>.01;
  sons.maj(e==='attente'?7:V*(1+(st.rafale||0)*.35),e==='vol'?st.prox:0,e==='vol'?poids.vol:e==='voile'?.25:0,e==='vol'?vol.cote:0,sm(1,30,st.nuit));interfaceJeu(V);duo?.hud(cam,performance.now());}
const fm=n=>Math.round(n).toLocaleString('fr-FR');let tHud=0;
// les étiquettes flottantes contournent le personnage et ne se chevauchent pas : x,y = pointe ; l = demi-largeur ; h = hauteur
const pris=[];function placer(x,y,l,h){for(let n=0;n<2;n++)for(const r of pris)if(x+l>r[0]&&x-l<r[2]&&y>r[1]&&y-h<r[3])y=r[1]-4;pris.push([x-l,y-h,x+l,y]);return y;}
function reserver(){pris.length=0;const e=vol.etat;if(casque&&e==='vol')return;a.copy(vol.p);if(e==='voile')a.y+=.9;const l=a.distanceTo(cam.position);a.project(cam);if(a.z>1)return;const r=innerHeight/(2*Math.tan(cam.fov*Math.PI/360)*l),x=(a.x*.5+.5)*innerWidth,y=(-a.y*.5+.5)*innerHeight;pris.push([x-1.25*r,y-(e==='voile'?1.3:.75)*r,x+1.25*r,y+(e==='voile'?1.2:.8)*r]);}
function interfaceJeu(V){if(phase!=='jeu')return;const now=performance.now();const e=vol.etat;reserver();
  if(e==='vol'||e==='voile'){a.copy(cible);a.y+=8;const D=vol.p.distanceTo(cible);a.project(cam);const vu=a.z<1&&Math.abs(a.x)<.92&&a.y<.68&&a.y>-.9;const r=$('repere');r.style.opacity=vu&&D>45?1:0;if(vu&&D>45){const x=(a.x*.5+.5)*innerWidth;r.style.transform=`translate(${x}px,${placer(x,(-a.y*.5+.5)*innerHeight,20,26)}px)`;}if(now-tHud>90)$('rDist').textContent=D>995?(D/1000).toFixed(1).replace('.',',')+' km':Math.round(D/5)*5+' m';}
  for(const q of entrees){const r=q.el,z=vol.p.z;let vu=e==='vol'&&vol.t>2.5&&(st.route==='A'||nCarte!==1)&&z>q.de&&z<q.a;if(vu){a.copy(q.p).project(cam);b.copy(q.p).sub(cam.position);vu=b.dot(vol.v)>0;const bo=1-2*(q.l+14)/innerWidth;r.dataset.cote=a.x>bo?'d':a.x<-bo?'g':'';a.x=cl(a.x,-bo,bo);a.y=cl(a.y,-.25,.5);if(vu){const x=(a.x*.5+.5)*innerWidth;r.style.transform=`translate(${x}px,${placer(x,(-a.y*.5+.5)*innerHeight,q.l,28)}px)`;}}r.style.opacity=vu?1:0;}
  if(now-tHud<90)return;tHud=now;$('vit').textContent=Math.round(V*3.6);$('alt').textContent=fm(Math.max(0,vol.p.y-hauteur(cible.x,cible.z)));$('score').textContent=fm(st.score);
  const pr=e==='vol'&&vol.t>4.5&&vol.dist<25;$('prox').classList.toggle('on',pr);if(pr){$('pDist').textContent=vol.dist<10?vol.dist.toFixed(1).replace('.',','):Math.round(vol.dist);$('prox').dataset.n=vol.dist<6?3:vol.dist<12?2:1;}
  const zv=st.route==='B'?1900:carte.voile,bas=e==='vol'&&vol.p.z>zv&&vol.haut<240,ur=bas||(e==='vol'&&vol.p.z>zv-150&&vol.p.y<330);$('ouvrir').classList.toggle('on',e==='vol'&&vol.t>2.5);$('ouvrir').classList.toggle('urgent',ur);{const rep=duo?!duo.moi&&(duo.lui&&vol.t>1||e==='voile'&&vol.tv>1.2):e==='voile'&&vol.tv>1.2;$('vue2').classList.toggle('on',e==='vol'&&vol.t>1&&!rep);$('encoreVol').classList.toggle('on',rep);}$('alerte').textContent=ur?'Ouvre le parachute !':e==='voile'&&vol.haut<16&&vol.haut>1&&vol.tang<.4?'Tire vers toi pour freiner':'';}
const nets=new Float32Array(6),n1=new V3(),n2=new V3(),devant=new V3();let dernier=1/60;
function rendu(){pont.taille(finesse);trier(cam.position);renderer.info.reset();const V=vol.v.length(),enVol=vol.etat==='vol',f=enVol?sm(24,76,V)+st.prox*.3:0;
  // la carte d'ombre est centrée un peu devant, là où l'on regarde
  cam.updateMatrixWorld();cam.getWorldDirection(devant);devant.y*=.6;pont.ombre(scene,U.uSoleil.value,devant.multiplyScalar(pont.rayon*.55).add(cam.position));
  a.copy(vol.v).normalize().multiplyScalar(300).add(cam.position).project(cam);if(duo)duo.nette(cam,n1,n2,vol);else{n1.set(0,0,0);n2.set(0,0,0);}n1.toArray(nets,0);n2.toArray(nets,3);
  pont.rendu(scene,cam,{dt:dernier,soleil:U.uSoleil.value,couleur:carte.sol,saut:camI.coupe,vite:f*.09,vers:f>0?[cl(a.x*.5+.5,.2,.8),cl(a.y*.5+.5,.2,.8)]:[.5,.5],nets,eau:st.eau,casque:casque&&enVol?1:0,bord:[.60,.03,.01,st.rouge*.6]});camI.coupe=false;}
function boucle(t){requestAnimationFrame(boucle);const brut=cadence.tic(t);if(!brut||brut>.5)return;let dt=Math.min(brut,.05);dernier=dt;if(st.frisson>0){st.frisson-=dt;dt*=mix(1,.38,sm(0,.18,st.frisson)*(1-sm(.52,.62,st.frisson)));}pas(dt);rendu();
  if(document.hidden||TEST)return;const e=cadence.image(brut*1000,finesse);if(e)finesse=e;}
addEventListener('resize',()=>taille());document.addEventListener('visibilitychange',()=>{sons.pause(document.hidden);});
// ---------- à deux ----------
let tAvis;function avis(t,d=6000){const m=$('avis');clearTimeout(tAvis);if(t)m.textContent=t;m.classList.toggle('on',!!t);if(t)tAvis=setTimeout(()=>m.classList.remove('on'),d);}
let suite=Promise.resolve();
// ce que le mode à deux a le droit de demander au jeu
const PONT={cam,avis,placer,fumee:creerFumee(scene),doser,habiller,get phase(){return phase;},get carte(){return nCarte;},etat:etatMoi,depart:h=>DEPARTS[h?0:1],
  async partenaire(){const c=await creerPerso(BLEU);scene.add(c.groupe);await pont.compile(scene,cam);return c;},
  // l'invité installe la montagne choisie par l'autre
  montagne(n){return suite=suite.catch(()=>{}).then(async()=>{if(!CARTES[n])throw Error('montagne inconnue');for(let i=0;i<200&&phase==='charge';i++)await new Promise(r=>setTimeout(r,100));if(n===nCarte)return;if(phase!=='menu')versMenu();await installer(n);});},
  montre(n){if(phase==='menu')this.montagne(n).catch(()=>{});},
  auDepart(){garderScore();$('gains').textContent='';$('menu').classList.remove('on');recommencer();st.compte=3;$('consigne').firstElementChild.textContent='3';},
  parti(){if(vol.etat==='attente')avis('Ton partenaire a sauté !',1800);},
  points(n,t){if(phase==='jeu'&&!st.fin)points(n,t);},vouf(){const P=duo.P.p,x=P.x-vol.p.x,z=P.z-vol.p.z,l=Math.hypot(x,z)||1;sons.vouf((z*Math.sin(vol.cap)-x*Math.cos(vol.cap))/l,1);vib(30);},
  menu(){if(phase!=='charge'&&phase!=='menu')versMenu();},separe(){duo=null;st.compte=0;relies();}};
function relies(){const l=!!duo;document.body.classList.toggle('lie',l);document.body.classList.toggle('invite',l&&!duo.hote);$('jouer').textContent=l?'Sauter à deux':'Au bord du vide';$('adeux').textContent=l?'Se séparer':'À deux';$('encoreVol').textContent=l?'Repartir':'Ressauter';const b=$('encore');b.disabled=false;b.textContent=l?'Ressauter à deux':'Ressauter';if(!l){$('ami').style.opacity=0;$('fDuo').textContent='';if(vol.etat==='attente')$('consigne').firstElementChild.textContent='Touche pour sauter';}}
const relier=(lien,hote)=>{phase='menu';$('salon').classList.remove('on');$('menu').classList.add('on');duo=new Duo(PONT,lien,hote);relies();vib(60);};
const salon=new Salon({avis,demarre:()=>sons.init(),libre:()=>phase==='menu'&&!duo,ouvre(){phase='salon';$('menu').classList.remove('on');$('salon').classList.add('on');},ferme(){phase='menu';$('salon').classList.remove('on');$('menu').classList.add('on');},relie:relier});
$('adeux').addEventListener('click',()=>{sons.init();if(duo)duo.quitte();else if(phase==='menu')salon.ouvre();});
// ---------- démarrage ----------
$('jouer').addEventListener('click',commencer);$('encore').addEventListener('click',encore);$('encoreVol').addEventListener('click',ressauter);$('ouvrir').addEventListener('pointerdown',e=>{e.preventDefault();ouvrir();});
$('son').addEventListener('click',()=>{sons.init();const m=sons.basculer();$('son').textContent=m?'Son coupé':'Son activé';});
let casque=memo.lire('casque',false);const majVue=()=>$('vue2').setAttribute('aria-pressed',casque);majVue();$('vue2').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();casque=!casque;memo.ecrire('casque',casque);majVue();});
const TITRES={auto:'auto',leger:'légère',moyen:'moyenne',beau:'belle',ultra:'ultra'};$('qual').textContent='Image : '+TITRES[CHOIX];$('qual').addEventListener('click',()=>{const o=$('quals');o.hidden=!o.hidden;});for(const n of['auto',...NIVEAUX]){const b=document.createElement('button');b.textContent=TITRES[n][0].toUpperCase()+TITRES[n].slice(1);b.setAttribute('aria-pressed',n===CHOIX);b.addEventListener('click',()=>{choisir(n);location.replace(location.pathname);});$('quals').append(b);}
const majInv=()=>$('inv').textContent=inverse?'Tirer = plonger':'Tirer = planer';majInv();$('inv').addEventListener('click',()=>{inverse=!inverse;memo.ecrire('inverse',inverse);majInv();});
(async()=>{try{taille();perso=await creerPerso();scene.add(perso.groupe);{const j=perso.joue;perso.joue=(n,f,u)=>{gesteCour=n;j(n,f,u);};}sons.prepareCri();
  try{await chargerCarte(nCarte);}catch(e){if(nCarte===1)throw e;console.error(e);nCarte=1;carte=CARTES[1];await chargerCarte(1);}
  if(TEST)window.V={vol,st,cam,camI,renderer,scene,perso,pas,rendu,commencer,sauter,ouvrir,recommencer,cmd,taille,hauteur,axe,axeB,axeF,obstacles,voutes,dansVoute,distRochers,axeN,terrain,cible,U,sons,choisirCarte,retour,relier,salon,resultat,PONT,get duo(){return duo;},get carte(){return nCarte;},set casque(c){casque=c;},get phase(){return phase;},r:rendre,pont,Q,taille2:()=>[pont.e.W,pont.e.H],set niv(n){finesse=1;taille();},set finesse(f){finesse=f;}};
  if(!new URLSearchParams(location.search).has('fige'))requestAnimationFrame(boucle);salon.adresse();}
 catch(e){console.error(e);$('charge').querySelector('p').textContent='Le chargement a échoué. Vérifie la connexion puis recharge la page. ('+e.message+')';}})();
if('serviceWorker'in navigator&&location.protocol==='https:'&&self===top)navigator.serviceWorker.register('sw.js').catch(()=>{});
if(!TEST&&self===top)majour({ou:$('menu').lastElementChild,libre:()=>phase==='menu'&&!duo&&!$('salon').classList.contains('on')&&$('menu').classList.contains('on')});
