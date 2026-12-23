// Vertige — boucle de jeu, caméra, commandes, effets de vitesse, interface.
import * as THREE from 'three';
import {creerMonde,trier,U,DEPART,terrain,hauteur,obstacles,manches,axe,axeB,axeF,cl,mix,sm} from './monde.js';
import {creerPerso} from './perso.js';import {vol} from './vol.js';import {sons} from './sons.js';
const $=i=>document.getElementById(i),V3=THREE.Vector3,Y=new V3(0,1,0);
const TEST=new URLSearchParams(location.search).has('test');
const MOBILE=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>1;
const memo={lire(k,d){try{return JSON.parse(localStorage.getItem('vertige-'+k))??d;}catch(e){return d;}},ecrire(k,v){try{localStorage.setItem('vertige-'+k,JSON.stringify(v));}catch(e){}}};
// ---------- rendu ----------
const renderer=new THREE.WebGLRenderer({canvas:$('vue'),antialias:true,powerPreference:'high-performance'});
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;renderer.info.autoReset=false;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(70,1,.35,19000);
const soleil=new THREE.DirectionalLight(0xfff0da,3.1);soleil.castShadow=true;soleil.shadow.mapSize.set(1024,1024);soleil.shadow.radius=2;soleil.shadow.bias=-.0006;soleil.shadow.normalBias=.02;const sc=soleil.shadow.camera;sc.near=1;sc.far=700;scene.add(soleil,soleil.target,new THREE.HemisphereLight(0xbcd6ff,0x6d7a5a,.75));
// qualité automatique : la définition baisse si le téléphone peine, l'image reste fluide
const NIV=[[1.75,4],[1.45,2],[1.45,1],[1.2,1],[1,1],[.82,1]];// [définition, finesse des textures en biais]
let anis=0;let niv=MOBILE?1:0,flouOK=true;
function taille(){const w=innerWidth,h=innerHeight;renderer.setPixelRatio(Math.min(devicePixelRatio||1,NIV[niv][0]));if(U.uRoche.value&&anis!==NIV[niv][1]){anis=NIV[niv][1];for(const k of['uMasq','uRoche','uRocheN','uHerbe','uNeigeN']){const t=U[k].value;t.anisotropy=anis;t.needsUpdate=true;}}renderer.setSize(w,h,false);cam.aspect=w/h;const s=renderer.getDrawingBufferSize(new THREE.Vector2());if(flou.t)flou.t.dispose();flou.t=new THREE.FramebufferTexture(s.x,s.y);flou.t.minFilter=flou.t.magFilter=THREE.LinearFilter;flou.m.uniforms.t.value=flou.t;}
// flou radial de vitesse + bords assombris (recopie de l'image puis superposition)
const flou={t:null,m:new THREE.ShaderMaterial({uniforms:{t:{value:null},f:{value:0},c:{value:new THREE.Vector2(.5,.5)},r:{value:0}},transparent:true,depthTest:false,depthWrite:false,toneMapped:false,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`varying vec2 u;uniform sampler2D t;uniform float f,r;uniform vec2 c;void main(){vec2 d=u-c;float l=length(d);float k=smoothstep(.12,.62,l)*f;float g=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);vec3 a=vec3(0.);for(int i=0;i<10;i++){a+=texture2D(t,u-d*k*.27*((float(i)+g)/10.)).rgb;}a/=10.;a*=1.-smoothstep(.45,1.,l)*(.18+f*.36);a=mix(a,vec3(.75,.05,.02),r*smoothstep(.2,.8,l));gl_FragColor=vec4(a,1.);}`})};
const sf=new THREE.Scene(),cf=new THREE.OrthographicCamera(-1,1,1,-1,0,1);{const q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),flou.m);q.frustumCulled=false;sf.add(q);}
// filets d'air
const filets=(()=>{const N=MOBILE?170:220,g=new THREE.InstancedBufferGeometry(),q=new THREE.PlaneGeometry(1,1);g.index=q.index;g.setAttribute('position',q.attributes.position);const a=new Float32Array(N*3);for(let i=0;i<a.length;i++)a[i]=Math.random();g.setAttribute('g',new THREE.InstancedBufferAttribute(a,3));g.instanceCount=N;
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,uniforms:{d:{value:new V3(0,0,1)},l:{value:0},o:{value:0}},vertexShader:'attribute vec3 g;uniform vec3 d;uniform float l,o;varying float a;varying vec2 u;void main(){const float L=34.;vec3 p=mod(g*L-cameraPosition,L)-L*.5;float r=length(p);vec3 k=normalize(p);vec3 s=normalize(cross(d,k)+vec3(1e-4));vec3 w=cameraPosition+p+d*position.y*l+s*position.x*(.012+.0032*r);a=o*smoothstep(1.5,5.,r)*(1.-smoothstep(11.,17.,r));u=position.xy*2.;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader:'varying float a;varying vec2 u;void main(){gl_FragColor=vec4(vec3(.85,.93,1.)*a*(1.-abs(u.x))*(1.-u.y*u.y),1.);}'}));m.frustumCulled=false;m.renderOrder=9;scene.add(m);return m;})();
// ---------- commandes ----------
const cmd={x:0,y:0,id:null,x0:0,y0:0},K={};let inverse=memo.lire('inverse',false);
const zone=$('zone'),manette=$('manette'),pouce=$('pouce');
zone.addEventListener('pointerdown',e=>{if(phase!=='jeu')return;sons.init();if(vol.etat==='attente'){sauter();}if(cmd.id!==null)return;cmd.id=e.pointerId;cmd.x0=e.clientX;cmd.y0=e.clientY;try{zone.setPointerCapture(e.pointerId);}catch(_){}manette.style.transform=`translate(${e.clientX}px,${e.clientY}px)`;pouce.style.transform='';manette.classList.add('on');});
zone.addEventListener('pointermove',e=>{if(e.pointerId!==cmd.id)return;const R=Math.min(74,innerWidth*.19);let x=(e.clientX-cmd.x0)/R,y=(e.clientY-cmd.y0)/R;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l;}pouce.style.transform=`translate(${x*42}px,${y*42}px)`;const c=v=>Math.sign(v)*Math.pow(Math.abs(v),1.35);cmd.x=c(x);cmd.y=c(y)*(inverse?-1:1);});
const lache=e=>{if(e.pointerId!==cmd.id)return;cmd.id=null;cmd.x=cmd.y=0;manette.classList.remove('on');};zone.addEventListener('pointerup',lache);zone.addEventListener('pointercancel',lache);
addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('keydown',e=>{if(/^Arrow| /.test(e.key))e.preventDefault();if(e.repeat)return;K[e.key]=1;if(e.key===' '||e.key==='Enter'){if(phase==='menu')commencer();else if(phase==='fin')recommencer();else if(vol.etat==='attente')sauter();else ouvrir();}if(e.key==='Escape')retour();if(e.key==='r'&&phase!=='menu'){if(vol.etat==='voile')ressauter();else recommencer();}});addEventListener('keyup',e=>{K[e.key]=0;});
const lire=()=>{let x=cmd.x,y=cmd.y;const s=inverse?-1:1;if(K.ArrowLeft||K.q)x-=.85;if(K.ArrowRight||K.d)x+=.85;if(K.ArrowDown||K.s)y+=.85*s;if(K.ArrowUp||K.z)y-=.85*s;return[cl(x,-1,1),cl(y,-1,1)];};
// ---------- partie ----------
let phase='charge',perso,parties=0;const st={};const record=()=>memo.lire('record',0);
const cible=new V3(),cibles=[];
// ---------- parcours : le trajet se choisit en vol ----------
const NOMS={A:'Grand canyon',B:'Vallée blanche',F:'La Faille'};
function viser(i){cible.copy(cibles[i]);}
function suivreParcours(dt){const p=vol.p;if(vol.etat!=='vol')return;
  if(p.z>840&&p.z<2900){const b=p.x<(axe(p.z)+axeB(p.z))/2;if(b!==(st.route==='B')&&(st.route!=='F')){st.route=b?'B':'A';viser(b?1:0);if(b)dire(NOMS.B,1900);}}
  if(st.route==='A'&&p.z>1680&&p.z<2640){const x=axeF(p.z);if(x-axe(p.z)>95&&Math.abs(p.x-x)<65&&p.y<hauteur(x,p.z)+230){st.faille+=dt;if(st.faille>.8){st.route='F';dire(NOMS.F,1900);}}}
  if(st.route==='F'&&!st.failleOk&&p.z>2700){st.failleOk=true;points(800,'La Faille');}}
// panneaux flottants à l'entrée des bifurcations
const entrees=[{id:'B',p:new V3(),de:420,a:930},{id:'F',p:new V3(),de:1120,a:1760}];
function preparerEntrees(){entrees[0].p.set(axeB(900),0,900);entrees[1].p.set(axeF(1840),0,1840);for(const e of entrees)e.p.y=hauteur(e.p.x,e.p.z)+(e.id==='B'?150:120);}
function raz(){Object.assign(st,{score:0,prox:0,vmax:0,min:99,arche:false,zPrec:0,t:0,fin:0,secousse:0,tcoeur:0,serie:0,route:'A',faille:0,failleOk:false,ouvert:0,ko:null,rouge:0,palier:0,fete:false,bien:false});viser(0);vol.prete(DEPART);perso.voile.visible=false;perso.sac.visible=true;perso.joue('Idle_Loop',0);camI.dir.set(0,-.35,1).normalize();camI.init=true;poids.saut=poids.vol=poids.voile=0;ori.identity();$('ouvrir').classList.remove('on','urgent');$('alerte').textContent='';$('hud').classList.remove('on');dire('');}
function commencer(){sons.init();phase='jeu';$('menu').classList.remove('on');$('fin').classList.remove('on');$('consigne').classList.add('on');
  const d=document.documentElement;if(MOBILE&&!window.ReactNativeWebView&&!document.fullscreenElement&&d.requestFullscreen)d.requestFullscreen({navigationUI:'hide'}).catch(()=>{});}
// sous voile : on garde le record déjà atteint et on repart du sommet sans attendre l'atterrissage
function ressauter(){if(phase!=='jeu'||vol.etat!=='voile')return;const s=Math.round(st.score);if(s>record())memo.ecrire('record',s);$('gains').textContent='';recommencer();}
function recommencer(){cmd.id=null;cmd.x=cmd.y=0;manette.classList.remove('on');$('encoreVol').classList.remove('on');$('fin').classList.remove('on');raz();phase='jeu';$('consigne').classList.add('on');}
// touche retour du téléphone ou Échap : retour au menu ; depuis le menu, l'application Android se ferme
function retour(){if(phase==='charge'||phase==='menu'){window.ReactNativeWebView?.postMessage('quitter');return;}const s=Math.round(st.score);if(phase==='jeu'&&vol.etat==='voile'&&s>record())memo.ecrire('record',s);recommencer();$('consigne').classList.remove('on');$('gains').textContent='';phase='menu';afficherParcours();$('mRecord').textContent=record()?'Ton record : '+fm(record()):'';$('menu').classList.add('on');}
function sauter(){if(vol.etat!=='attente'||phase!=='jeu')return;parties++;vol.saute();sons.saut();sons.cri();dire('Yahooo !',1500);perso.joue('Jump_Loop',.2);$('consigne').classList.remove('on');$('hud').classList.add('on');vib(30);setTimeout(()=>{if(vol.etat==='vol'&&parties<3)dire('Glisse le doigt : pousse pour plonger, tire pour planer',4200);},1600);}
function ouvrir(){if(vol.haut<14&&vol.etat==='vol')return;if(!vol.ouvre())return;st.ouvert=vol.haut;sons.ouverture();$('ouvrir').classList.remove('on','urgent');vib([40,60,120]);st.secousse=.5;if(vol.haut<60){points(150,'Ouverture basse');}else if(parties<3)dire('Rejoins la cible. Tire vers toi juste avant de toucher le sol',5200);}
const vib=p=>{try{navigator.vibrate&&navigator.vibrate(p);}catch(e){}};
let tDire;function dire(t,d=2200){const m=$('message');clearTimeout(tDire);m.textContent=t;m.classList.toggle('on',!!t);if(t)tDire=setTimeout(()=>m.classList.remove('on'),d);}
function points(n,t){st.score+=n;const e=document.createElement('div');e.textContent=`${t}  +${n}`;$('gains').append(e);setTimeout(()=>e.remove(),2300);sons.bonus(st.palier%5);}
function finir(ev){st.fin=.001;st.ko=ev;$('ouvrir').classList.remove('on','urgent');$('alerte').textContent='';cmd.x=cmd.y=0;
  if(ev==='pose'){const vz=-vol.v.y,d=Math.hypot(vol.p.x-cible.x,vol.p.z-cible.z);const pente=Math.max(Math.abs(hauteur(vol.p.x+2,vol.p.z)-vol.sol),Math.abs(hauteur(vol.p.x,vol.p.z+2)-vol.sol))/2;st.dcible=d;st.vz=vz;vol.etat='pose';sons.pose();
    if(vz>6.6||pente>1.3){st.titre='Atterrissage brutal';st.sous=pente>1.3?'Le terrain était trop raide pour se poser.':'Tire vers toi juste avant le sol pour freiner.';perso.joue('Death01',.15,true);st.bien=false;vib(200);st.secousse=.8;}
    else{st.bien=true;perso.joue('Jump_Land',.1,true);const pr=Math.round(1500*Math.pow(1-sm(3,260,d),2));if(pr>0)points(pr,d<18?'Sur la cible':'Précision');if(vz<3.2)points(250,'Posé en douceur');points(300,'Saut réussi');st.titre=d<6?'En plein centre !':d<18?'Sur la cible !':d<120?'Beau saut':'Posé loin du but';st.sous=d<18?`À ${d.toFixed(1).replace('.',',')} m du centre.`:`À ${Math.round(d)} m de la cible.`;}}
  else{vol.etat='choc';sons.choc();vib([200,60,200]);st.secousse=1.6;st.rouge=.8;st.bien=false;st.titre=ev==='arbre'?'Dans les sapins':'Percuté la paroi';st.sous=ev==='arbre'?'Garde un peu plus de hauteur au-dessus de la forêt.':vol.p.y<260?'Ouvre le parachute plus tôt, en arrivant dans la vallée.':'Écarte-toi plus tôt des parois.';perso.joue('Jump_Loop',.1);}}
function resultat(){phase='fin';const s=Math.round(st.score),r=record(),neuf=s>r;if(neuf)memo.ecrire('record',s);if(st.bien)noterParcours(s);$('fParcours').textContent=NOMS[st.route];$('hud').classList.remove('on');$('fTitre').textContent=st.titre;$('fSous').textContent=st.sous;$('fScore').textContent=s.toLocaleString('fr-FR');$('fRecord').textContent=neuf?'Nouveau record':`Record : ${r.toLocaleString('fr-FR')}`;
  $('fV').textContent=Math.round(st.vmax*3.6)+' km/h';$('fT').textContent=Math.round(st.t)+' s';$('fP').textContent=st.min>90?'–':(st.min<10?st.min.toFixed(1).replace('.',','):Math.round(st.min))+' m';$('fin').classList.add('on');}
// meilleur score par parcours réussi, rappelé au menu
function noterParcours(s){const m=memo.lire('parcours',{});if(!(m[st.route]>=s)){m[st.route]=s;memo.ecrire('parcours',m);}}
function afficherParcours(){const m=memo.lire('parcours',{});$('mParcours').replaceChildren(...Object.entries(NOMS).map(([k,n])=>{const l=document.createElement('li'),v=document.createElement('span');l.textContent=n;v.textContent=m[k]?fm(m[k]):'à découvrir';l.append(v);return l;}));}
// ---------- caméra ----------
const camI={dir:new V3(0,-.3,1),pos:new V3(),reg:new V3(),up:new V3(0,1,0),init:true,fov:60,dist:4};const poids={saut:0,vol:0,voile:0};const ori=new THREE.Quaternion(),mB=new THREE.Matrix4(),qB=new THREE.Quaternion();
const a=new V3(),b=new V3(),c=new V3(),d=new V3();
function fovVue(h){const as=cam.aspect;if(as>=1)return h;return cl(2*Math.atan(Math.tan(h*Math.PI/360)*Math.min(1.75,.80/as))*57.296,h,119);}
function camera(dt,t){const p=vol.p,e=vol.etat,V=vol.v.length();let fov=62;
  if(e==='attente'){const m=phase==='menu',w=Math.sin(t*.23);const an=m?2.62+w*.34:2.93+w*.10;a.set(p.x+Math.sin(an)*(m?3.7:2.5),p.y+(m?2.75:3.3)+Math.sin(t*.31)*.15,p.z+Math.cos(an)*(m?3.7:2.0));b.set(p.x+(m?-.25:0),p.y+(m?-.1:-.9),p.z+(m?1.6:1.9));const k=camI.init?1:1-Math.exp(-dt*2.2);camI.pos.lerp(a,k);camI.reg.lerp(b,k);camI.up.lerp(Y,k).normalize();fov=m?56:62;}
  else if(e==='vol'||e==='choc'){a.copy(vol.v);if(e==='choc')a.copy(camI.dir);if(a.lengthSq()<1)a.set(0,-.2,1);a.normalize();camI.dir.lerp(a,1-Math.exp(-dt*(vol.t<2.5?2.6:5))).normalize();
    b.set(0,1,0).addScaledVector(camI.dir,-camI.dir.y);if(b.lengthSq()<.0025)b.set(Math.sin(vol.cap),0,Math.cos(vol.cap));b.normalize();c.crossVectors(b,camI.dir).normalize();
    const D=mix(3.1,2.55,sm(15,85,V))+(e==='choc'?Math.min(st.fin,1.2)*2.4:0),H=mix(.95,.78,sm(10,80,V))+(e==='choc'?Math.min(st.fin,1.2)*1.6:0);a.copy(p).addScaledVector(camI.dir,-D).addScaledVector(b,H).addScaledVector(c,vol.roulis*.42);
    const k=1-Math.exp(-dt*(vol.t<1.5?5:16));d.copy(vol.v).multiplyScalar(dt);if(e==='vol')camI.pos.add(d),camI.reg.add(d);camI.pos.lerp(a,k);b.multiplyScalar(.35);a.copy(p).addScaledVector(camI.dir,7).add(b);camI.reg.lerp(a,1-Math.exp(-dt*(vol.t<1.5?4:18)));
    b.normalize().addScaledVector(c,-Math.sin(vol.roulis)*.5).normalize();camI.up.lerp(b,1-Math.exp(-dt*5)).normalize();fov=mix(60,97,sm(12,84,V))+st.prox*4;}
  else{const f=e==='pose';camI.dir.lerp(a.set(Math.sin(vol.cap),f?-.25:-.42,Math.cos(vol.cap)).normalize(),1-Math.exp(-dt*(f?1.2:2.2))).normalize();const D=f?5.4:mix(4.7,11.5,sm(.3,2,vol.tv));a.copy(p).addScaledVector(camI.dir,-D);a.y+=f?1.4:mix(1,2.3,sm(.3,2,vol.tv));d.copy(vol.v).multiplyScalar(f?0:dt);camI.pos.add(d).lerp(a,1-Math.exp(-dt*3.2));b.copy(p);b.y+=f?1.0:mix(0,1.2,sm(.3,2,vol.tv));b.addScaledVector(camI.dir,f?0:3);camI.reg.add(d).lerp(b,1-Math.exp(-dt*5));camI.up.lerp(Y,1-Math.exp(-dt*3)).normalize();fov=f?52:60;}
  // la caméra n'entre jamais dans le rocher
  if(e!=='attente')for(let i=0;i<8&&camI.pos.y<hauteur(camI.pos.x,camI.pos.z)+.7;i++){camI.pos.lerp(a.copy(p).setY(p.y+.8),.22);}
  camI.init=false;cam.position.copy(camI.pos);const r=st.secousse*.10+(e==='vol'?Math.min(1.4,Math.pow(V/80,2.6))*.045+st.prox*.03:0);if(r>0){cam.position.x+=(Math.sin(t*71)+Math.sin(t*113+1))*r*.5;cam.position.y+=(Math.sin(t*83+2)+Math.sin(t*127))*r*.5;}
  cam.up.copy(camI.up);cam.lookAt(camI.reg);if(r>0)cam.rotateZ(Math.sin(t*61)*r*.10);
  camI.fov+=(fovVue(fov)-camI.fov)*(1-Math.exp(-dt*3));cam.fov=camI.fov;cam.updateProjectionMatrix();}
// ---------- boucle ----------
let tp=0,T=0;const fps={s:0,n:0,mauv:0};
function pas(dt){T+=dt;U.uT.value=T;const e0=vol.etat;const[cx,cy]=phase==='jeu'?lire():[0,0];
  if(st.fin===0&&(e0==='vol'||e0==='voile')){const ev=vol.maj(dt,cx,cy);st.t+=dt;const V=vol.v.length();st.vmax=Math.max(st.vmax,V);
    if(e0==='vol'&&vol.t>4.5){const D=vol.dist;st.min=Math.min(st.min,Math.max(.6,D));const pr=1-sm(4,25,D);st.prox+=(pr-st.prox)*(1-Math.exp(-dt*8));if(D<25){const g=(D<6?300:D<12?120:40)*cl(V/50,.5,1.5)*dt;st.score+=g;st.serie+=g;const n=Math.floor(st.serie/400);if(n>st.palier){st.palier=n;sons.bonus(n%5);dire(['Au ras du rocher !','Magnifique !','Quelle ligne !','Incroyable !'][n%4],1300);}}
      if(!st.arche&&st.zPrec<obstacles.archeZ&&vol.p.z>=obstacles.archeZ&&Math.abs(vol.p.x-obstacles.archeX)<70&&vol.p.y<obstacles.archeY){st.arche=true;points(500,'Sous l’arche');}}
    else st.prox*=Math.exp(-dt*5);suivreParcours(dt);st.zPrec=vol.p.z;if(ev)finir(ev);}
  else if(e0==='attente'){if(phase==='jeu'){st.tcoeur-=dt;if(st.tcoeur<0){st.tcoeur=.95;sons.coeur();}}}
  if(st.fin>0){st.fin+=dt;st.prox*=Math.exp(-dt*4);if(phase==='jeu'&&st.fin>(st.bien?2.6:1.7))resultat();}
  if(st.bien&&st.fin>1.5&&!st.fete){st.fete=true;perso.joue(st.dcible<18?'Dance_Loop':'Idle_Loop',.4);}
  st.secousse*=Math.exp(-dt*3.2);st.rouge*=Math.exp(-dt*2.2);
  // orientation du corps
  const e=vol.etat,V=vol.v.length(),G=perso.groupe;const k=(n,v,r)=>poids[n]+=(v-poids[n])*(1-Math.exp(-dt*r));const enV=e==='vol'||e==='choc';k('saut',enV?1-sm(.9,2.1,vol.t):0,7);k('vol',enV?sm(.7,1.9,vol.t):0,7);k('voile',e==='voile'?1:0,e==='pose'?9:4);
  G.position.copy(vol.p);
  if(e==='attente'){ori.setFromAxisAngle(Y,0);}
  else if(enV){if(e==='vol'){d.copy(vol.v).normalize();b.set(0,1,0).addScaledVector(d,-d.y);if(b.lengthSq()<.001)b.set(0,0,1);b.normalize();c.crossVectors(b,d).normalize();const inc=mix(.10,.62,sm(-.2,1,vol.tang))*sm(1,2.6,vol.t)-.05;a.copy(d).multiplyScalar(Math.cos(inc)).addScaledVector(b,Math.sin(inc));b.crossVectors(a,c).normalize();b.crossVectors(d,c).negate();b.crossVectors(a,c);if(b.dot(Y)<0&&Math.abs(d.y)<.98)b.negate();
        const r=vol.roulis;b.applyAxisAngle(a,r);c.copy(b).negate();mB.makeBasis(d.crossVectors(a,c),a,c);qB.setFromRotationMatrix(mB);ori.slerp(qB,1-Math.exp(-dt*(vol.t<2?1.0+vol.t*2.2:9)));}
      else{ori.multiply(qB.setFromAxisAngle(a.set(1,.3,.2).normalize(),dt*5*Math.exp(-st.fin*2)));}}
  else{qB.setFromEuler(new THREE.Euler((e==='voile'?-.05-Math.max(0,vol.tang)*.28+Math.max(0,-vol.tang)*.15+Math.sin(T*1.3)*.03:0)+(vol.tv<1.6&&e==='voile'?-Math.sin(vol.tv*3)*.5*Math.exp(-vol.tv*1.4):0),vol.cap,e==='voile'?vol.roulis*.42+Math.sin(T*1.1)*.03:0,'YXZ'));ori.slerp(qB,1-Math.exp(-dt*(e==='pose'?10:4.5)));}
  G.quaternion.copy(ori);
  // le corps tourne autour du bassin en vol, autour des pieds au sol
  const bas=Math.max(poids.saut*sm(.1,.7,vol.t),poids.vol);if(bas>.01){a.set(0,1,0).applyQuaternion(ori);G.position.addScaledVector(a,-.98*bas);if(e!=='attente')G.position.y+=.98*bas*(vol.t<1.2&&e==='vol'?1-sm(.1,1.2,vol.t)*.45:.35*(1-sm(1.2,2.4,vol.t)));}
  perso.cmd.x=vol.roulis/1.18;perso.cmd.p=vol.tang;perso.cmd.v=cl(V/60)+st.prox*.3;perso.cmd.tg=cl(-vol.roulis+Math.max(0,vol.tang));perso.cmd.td=cl(vol.roulis+Math.max(0,vol.tang));if(e!=='voile')perso.cmd.tg=perso.cmd.td=0;
  perso.maj(dt,poids.voile>.02?[['voile',poids.voile],['vol',poids.vol*(1-poids.voile)]]:[['vol',poids.vol],['saut',poids.saut]],poids.vol);
  if(e==='voile'){const o=sm(.12,1.5,vol.tv),v=perso.voile;v.visible=true;const s=mix(.06,1,Math.pow(o,1.4))*(1+Math.sin(vol.tv*9)*.06*Math.exp(-vol.tv*1.3));v.scale.set(s,mix(.35,1,sm(0,.5,vol.tv)),mix(.12,1,o));v.rotation.z=0;v.rotation.x=mix(-.9,0,sm(0,1.3,vol.tv));v.position.set(0,0,0);}
  else if(e==='pose'&&perso.voile.visible){const o=st.fin;const v=perso.voile;v.rotation.x=-sm(0,1.7,o)*1.45;v.scale.y=mix(1,.82,sm(0,1.7,o));v.scale.x=mix(1,.8,sm(.4,2,o));if(o>1.75)v.visible=false;}
  if(e==='choc'){a.copy(vol.v).multiplyScalar(-.02*Math.exp(-st.fin*2)*dt*60);vol.p.addScaledVector(a,.3);}
  // lumière et ombre centrées sur le sauteur
  const S=e==='voile'||e==='pose'?9:3.2;if(sc.right!==S){sc.left=sc.bottom=-S;sc.right=sc.top=S;sc.updateProjectionMatrix();}soleil.target.position.copy(vol.p);soleil.target.position.y+=e==='voile'?3:0;soleil.position.copy(soleil.target.position).addScaledVector(U.uSoleil.value,40);
  for(const m of manches){m.sac.rotation.y=2.2+Math.sin(T*.7)*.2;m.sac.rotation.z=-.35+Math.sin(T*2.3)*.08;}
  camera(dt,T);
  const fu=filets.material.uniforms;fu.d.value.copy(vol.v).normalize();fu.l.value=.2+V*.058;fu.o.value=e==='vol'?sm(18,72,V)*.95:0;filets.visible=fu.o.value>.01;
  sons.maj(e==='attente'?7:V,e==='vol'?st.prox:0,e==='vol'?poids.vol:e==='voile'?.25:0);interfaceJeu(V);}
const fm=n=>Math.round(n).toLocaleString('fr-FR');let tHud=0;
function interfaceJeu(V){if(phase!=='jeu')return;const now=performance.now();const e=vol.etat;
  if(e==='vol'||e==='voile'){a.copy(cible);a.y+=8;const D=vol.p.distanceTo(cible);a.project(cam);const vu=a.z<1&&Math.abs(a.x)<.92&&a.y<.68&&a.y>-.9;const r=$('repere');r.style.opacity=vu&&D>45?1:0;if(vu)r.style.transform=`translate(${(a.x*.5+.5)*innerWidth}px,${(-a.y*.5+.5)*innerHeight}px)`;if(now-tHud>90)$('rDist').textContent=D>995?(D/1000).toFixed(1).replace('.',',')+' km':Math.round(D/5)*5+' m';}
  for(const q of entrees){const r=$('entree'+q.id),z=vol.p.z;let vu=e==='vol'&&vol.t>2.5&&st.route==='A'&&z>q.de&&z<q.a;if(vu){a.copy(q.p).project(cam);b.copy(q.p).sub(cam.position);vu=b.dot(vol.v)>0;const bo=1-2*(q.id==='B'?92:58)/innerWidth;r.dataset.cote=a.x>bo?'d':a.x<-bo?'g':'';a.x=cl(a.x,-bo,bo);a.y=cl(a.y,-.25,.5);if(vu)r.style.transform=`translate(${(a.x*.5+.5)*innerWidth}px,${(-a.y*.5+.5)*innerHeight}px)`;}r.style.opacity=vu?1:0;}
  if(now-tHud<90)return;tHud=now;$('vit').textContent=Math.round(V*3.6);$('alt').textContent=fm(Math.max(0,vol.p.y-hauteur(cible.x,cible.z)));$('score').textContent=fm(st.score);
  const pr=e==='vol'&&vol.t>4.5&&vol.dist<25;$('prox').classList.toggle('on',pr);if(pr){$('pDist').textContent=vol.dist<10?vol.dist.toFixed(1).replace('.',','):Math.round(vol.dist);$('prox').dataset.n=vol.dist<6?3:vol.dist<12?2:1;}
  const zv=st.route==='B'?1900:2750,bas=e==='vol'&&vol.p.z>zv&&vol.haut<240,ur=bas||(e==='vol'&&vol.p.z>zv-150&&vol.p.y<330);$('ouvrir').classList.toggle('on',e==='vol'&&vol.t>2.5);$('ouvrir').classList.toggle('urgent',ur);$('encoreVol').classList.toggle('on',e==='voile'&&vol.tv>1.2);$('alerte').textContent=ur?'Ouvre le parachute !':e==='voile'&&vol.haut<16&&vol.haut>1&&vol.tang<.4?'Tire vers toi pour freiner':'';}
function rendu(){trier(cam.position);renderer.info.reset();renderer.render(scene,cam);const V=vol.v.length(),f=vol.etat==='vol'?sm(24,76,V)+st.prox*.3:0;if(flouOK&&(f>.03||st.rouge>.02)){const u=flou.m.uniforms;u.f.value=f;u.r.value=st.rouge;a.copy(vol.v).normalize().multiplyScalar(300).add(cam.position).project(cam);u.c.value.set(cl(a.x*.5+.5,.2,.8),cl(a.y*.5+.5,.2,.8));renderer.copyFramebufferToTexture(flou.t);renderer.autoClear=false;renderer.render(sf,cf);renderer.autoClear=true;}}
function boucle(t){requestAnimationFrame(boucle);const brut=(t-tp)/1000;tp=t;if(brut>.5||brut<=0)return;const dt=Math.min(brut,.05);pas(dt);rendu();
  // mesure de fluidité, toutes les 30 images
  if(document.hidden||TEST)return;fps.s+=brut;if(++fps.n>=30){const m=fps.s/fps.n;fps.s=fps.n=0;if(m>.0215){if(++fps.mauv>=2||m>.034){fps.mauv=0;if(niv<NIV.length-1){niv=Math.min(NIV.length-1,niv+(m>.034?2:1));taille();}else flouOK=false;}}else fps.mauv=0;}}
addEventListener('resize',()=>taille());document.addEventListener('visibilitychange',()=>{sons.pause(document.hidden);fps.n=fps.s=0;});
// ---------- démarrage ----------
$('jouer').addEventListener('click',commencer);$('encore').addEventListener('click',recommencer);$('encoreVol').addEventListener('click',ressauter);$('ouvrir').addEventListener('pointerdown',e=>{e.preventDefault();ouvrir();});
$('son').addEventListener('click',()=>{sons.init();const m=sons.basculer();$('son').textContent=m?'Son coupé':'Son activé';});
const majInv=()=>$('inv').textContent=inverse?'Tirer = plonger':'Tirer = planer';majInv();$('inv').addEventListener('click',()=>{inverse=!inverse;memo.ecrire('inverse',inverse);majInv();});
(async()=>{try{taille();const [,p]=await Promise.all([creerMonde(scene,renderer,q=>{$('jauge').style.transform=`scaleX(${q})`;}),creerPerso()]);perso=p;scene.add(perso.groupe);taille();
  for(const c of terrain.D.cibles)cibles.push(new V3(c.x,hauteur(c.x,c.z),c.z));preparerEntrees();sons.prepareCri();raz();afficherParcours();camI.fov=fovVue(56);phase='menu';if(record())$('mRecord').textContent='Ton record : '+fm(record());pas(.016);
  try{await renderer.compileAsync(scene,cam);}catch(e){}
  rendu();$('charge').classList.remove('on');$('menu').classList.add('on');tp=performance.now();
  if(TEST)window.V={vol,st,cam,camI,renderer,scene,perso,pas,rendu,commencer,sauter,ouvrir,recommencer,cmd,taille,hauteur,axe,axeB,axeF,obstacles,cible,U,sons,get phase(){return phase;},set niv(n){niv=n;taille();}};
  if(!new URLSearchParams(location.search).has('fige'))requestAnimationFrame(boucle);}
 catch(e){console.error(e);$('charge').querySelector('p').textContent='Le chargement a échoué. Vérifie la connexion puis recharge la page. ('+e.message+')';}})();
if('serviceWorker'in navigator&&location.protocol==='https:'&&self===top)navigator.serviceWorker.register('sw.js').catch(()=>{});
