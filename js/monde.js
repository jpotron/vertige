// Le décor : relief, ciel, sapins, eau, nuages, village, rochers à frôler.
import * as THREE from 'three';import {CARTES} from './cartes.js';import {pont,Q} from './image.js';
const V3=THREE.Vector3,A='./assets/';
export const cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,sm=(a,b,x)=>{const t=cl((x-a)/(b-a));return t*t*(3-2*t);};
// petit bruit 3D (rochers)
const h3=(x,y,z)=>{const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s);};
export function bruit(x,y,z){const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),f=t=>t*t*(3-2*t),u=f(x-X),v=f(y-Y),w=f(z-Z);let r=0;
  for(let i=0;i<8;i++){const a=i&1,b=i>>1&1,c=i>>2;r+=h3(X+a,Y+b,Z+c)*(a?u:1-u)*(b?v:1-v)*(c?w:1-w);}return r*2-1;}
const fb3=(x,y,z)=>bruit(x,y,z)*.55+bruit(x*2.1+5,y*2.1,z*2.1)*.28+bruit(x*4.3,y*4.3+7,z*4.3)*.15;

export const U={uSoleil:{value:new V3(-.42,.8,-.42).normalize()},uT:{value:0},uRelief:{value:null},uMasq:{value:null},uRoche:{value:null},uRocheN:{value:null},uFalaise:{value:null},uHerbe:{value:null},uNeigeN:{value:null},uCiel:{value:null},uOri:{value:new THREE.Vector2()},uTaille:{value:new THREE.Vector2(1,1)},
  // ambiance de la montagne choisie (js/cartes.js)
  uSolC:{value:new V3()},uBr1:{value:new V3()},uBr2:{value:new V3()},uRoc:{value:new V3()},uHerb:{value:new V3()},uArb:{value:new V3()},uCielT:{value:new V3()},uAlt:{value:0},uZB:{value:1},uGr:{value:0},uLampe:{value:0},...pont.uniforms};
// Brume : densité moyenne de l'air entre l'œil et le point vu, plus épaisse en bas. Tous les termes restent entre 0 et 1 :
// l'ancienne formule multipliait un nombre minuscule par un énorme, et des téléphones affichaient un écran blanc à 4 000 m.
const COMMUN=`
uniform vec3 uSoleil,uSolC,uBr1,uBr2;uniform float uT,uAlt,uZB,uGr,uLampe;
#define cSol uSolC
vec3 cieL(float ny){return mix(vec3(.30,.33,.33),vec3(.52,.70,1.05),.5+.5*ny);}
vec3 brume(vec3 c,vec3 wp){vec3 v=wp-cameraPosition;float d=length(v);vec3 r=v/d;float yb=clamp(min(wp.y,cameraPosition.y),0.,9000.),q=exp(-clamp(abs(v.y),0.,9000.)/2480.),q2=q*q;
  float g=clamp(exp(-yb/620.)*(7.+32.*q+12.*q2+32.*q2*q+7.*q2*q2)/90.,0.,1.);float f=1.-exp(-min(d,30000.)*(.000030+.000095*g));
  float s=pow(max(dot(r,uSoleil),0.),5.);return mix(c,mix(uBr1,uBr2,s*.75),f);}
`;
const FIN=`
#include <tonemapping_fragment>
#include <colorspace_fragment>
`;
export const terrain={};
const blocs=[];// dessinés du plus proche au plus lointain : ce qui est caché ne coûte presque rien
export function trier(c){for(const b of blocs){if(b.simple)b.m.geometry=b.s.center.distanceTo(c)-b.s.radius>1500?b.simple:b.fin;if(b.loin)b.m.visible=b.s.center.distanceTo(c)-b.s.radius<b.loin;b.m.renderOrder=b.o+cl((b.s.center.distanceTo(c)-b.s.radius*.6)/20000,0,.8);}}
let D,pos; // données du relief
export function hauteur(x,z){const zr=D.zr,K=D.K;let a=0,b=D.R-1;z=cl(z,D.Z0,D.Z1-1);while(b-a>1){const m=a+b>>1;if(zr[m]<=z)a=m;else b=m;}
  const t=(z-zr[a])/(zr[a+1]-zr[a]);return rang(a,x,K)*(1-t)+rang(a+1,x,K)*t;}
function rang(r,x,K){let i=0,j=K-1;const o=r*K;while(j-i>1){const m=i+j>>1;if(pos[(o+m)*3]<=x)i=m;else j=m;}
  const x0=pos[(o+i)*3],x1=pos[(o+i+1)*3],s=cl((x-x0)/(x1-x0||1));return pos[(o+i)*3+1]*(1-s)+pos[(o+i+1)*3+1]*s;}
const trace=(T,z)=>{const q=cl(z/40,0,T.length-1.001),i=q|0;return mix(T[i],T[i+1],q-i);};
// axes des trois parcours : grand canyon, Vallée blanche, la Faille
export const axe=z=>trace(D.axe,z),axeB=z=>trace(D.axeB,z),axeF=z=>trace(D.axeF,z),axeN=(k,z)=>trace(D[k],z);

const tex=(u,o={})=>new Promise((ok,ko)=>new THREE.TextureLoader().load(A+u,t=>{t.flipY=false;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=o.an?1:Q.aniso;if(o.srgb)t.colorSpace=THREE.SRGBColorSpace;if(o.nomip){t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;}ok(t);},undefined,()=>ko(Error('image '+u))));

// ---------- matière du relief (roche, herbe, neige) ----------
const VERT=`
#include <common>
#include <shadowmap_pars_vertex>
varying vec3 vP;
#ifdef OBJET
attribute float ao;varying vec3 vN;varying float vAo;
#endif
#ifdef BLOC
attribute vec4 inst;attribute vec2 inst2;varying float vVis;
#endif
void main(){vec4 w=modelMatrix*vec4(position,1.);
#ifdef BLOC
float ra=inst2.x*6.2832,cr=cos(ra),sr=sin(ra);mat3 ro=mat3(cr,0.,-sr,0.,1.,0.,sr,0.,cr);w=vec4(inst.xyz+ro*(position*vec3(1.,.62+.5*fract(inst2.x*7.),1.))*inst.w,1.);vVis=inst2.y;
#endif
vP=w.xyz;
#ifdef OBJET
vN=normalize(mat3(modelMatrix)*normal);vAo=ao;
#ifdef BLOC
vN=ro*normal;
#endif
#endif
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
vDirectionalShadowCoord[0]=directionalShadowMatrix[0]*w;
#endif
gl_Position=projectionMatrix*viewMatrix*w;}`;
const FRAG=`
#include <common>
${COMMUN}${pont.glsl('uSoleil')}
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
varying vec3 vP;uniform sampler2D uRelief,uMasq,uRoche,uRocheN,uHerbe,uNeigeN,uFalaise;uniform vec2 uOri,uTaille;uniform float uVis;uniform vec3 uRoc,uHerb;
#ifdef OBJET
varying vec3 vN;varying float vAo;
#endif
#ifdef BLOC
varying float vVis;
#endif
const float MO=.085;
void main(){
  vec3 w=vP;float dist=length(w-cameraPosition),wy=w.y-uAlt;
#ifdef OBJET
  vec3 n=normalize(vN);float ao=vAo,vis=uVis;vec3 M=vec3(smoothstep(.62,.85,n.y)*smoothstep(1500.,1900.,wy)*smoothstep(.070,.140,texture2D(uRoche,w.xz/47.+.31).g*.62+texture2D(uRoche,w.zx/9.).g*.38),smoothstep(.75,.95,n.y)*(1.-smoothstep(1300.,1600.,wy))*.55,0.);
  
#ifdef BLOC
  vis=max(vVis,0.);ao*=vVis<0.?.04:.58;const float EM=1./23.,EN=1./7.;
#else
  const float EM=1./64.,EN=1./15.;
#endif
#else
  vec2 uv=(w.xz-uOri)/uTaille;vec4 R=texture2D(uRelief,uv);vec3 M=texture2D(uMasq,uv).rgb;
  vec2 nn=(R.xy-.502)*2.;float ny0=sqrt(max(.01,1.-dot(nn,nn)));
  // dans les parois la carte vue du ciel s'étire : on la lisse, la matière de falaise prend le relais
  {float e=1.-smoothstep(.5,.78,ny0);if(e>.01){vec4 Rb=textureLod(uRelief,uv,2.3);R=mix(R,Rb,e*.9);nn=(R.xy-.502)*2.;}}
  vec3 n=normalize(vec3(nn.x,sqrt(max(.01,1.-dot(nn,nn))),nn.y));float ao=R.z,vis=R.w;
  const float EM=1./185.,EN=1./41.;
#endif
  vec3 nG=n;float raide=1.-smoothstep(.56,.80,n.y),loin=smoothstep(60.,700.,dist),lo2=smoothstep(500.,2600.,dist);
  float bw=smoothstep(.3,.7,abs(n.x)/(abs(n.x)+abs(n.z)+1e-3));
  float g1=texture2D(uRoche,w.xz/310.).g/MO,g2=texture2D(uRoche,w.zx/61.+.4).g/MO;
  // ---- falaise : grandes structures, blocs, grain ; deux faces verticales
  vec3 roc=vec3(.2),bump=vec3(0.);float led=0.,cre=1.;
  vec2 a=w.zy,b=w.xy,ax=dFdx(a),ay=dFdy(a),bx=dFdx(b),by=dFdy(b);
  if(raide>.01){
    vec3 A=vec3(.5),B=A,A2=A,B2=A;const mat2 r=mat2(.986,.165,-.165,.986);
    if(bw>.03){A=textureGrad(uFalaise,a*EM,ax*EM,ay*EM).rgb;A2=textureGrad(uFalaise,r*a*EN+.37,ax*EN,ay*EN).rgb;}
    if(bw<.97){B=textureGrad(uFalaise,b*EM+.21,bx*EM,by*EM).rgb;B2=textureGrad(uFalaise,r*b*EN+.61,bx*EN,by*EN).rgb;}
    vec2 ta=(A.xy-.5)*2.+(A2.xy-.5)*1.5*(1.-.7*lo2),tb=(B.xy-.5)*2.+(B2.xy-.5)*1.5*(1.-.7*lo2);
    float l1=mix(B.z,A.z,bw)*2.,l2=mix(B2.z,A2.z,bw)*2.;led=mix(tb.y,ta.y,bw);
    float de=1.;if(dist<700.){vec3 na,nb;float da=1.,db=1.;const float P=1./8.;
      if(bw>.03){da=textureGrad(uRoche,a*P,ax*P,ay*P).g/MO;na=textureGrad(uRocheN,a*P,ax*P,ay*P).xyz*2.-1.;ta+=na.xy*.8*(1.-loin);}
      if(bw<.97){db=textureGrad(uRoche,b*P,bx*P,by*P).g/MO;nb=textureGrad(uRocheN,b*P,bx*P,by*P).xyz*2.-1.;tb+=nb.xy*.8*(1.-loin);}
      de=mix(min(mix(db,da,bw),2.4),1.,loin);}
    bump=vec3(0.,ta.y,ta.x)*bw+vec3(tb.x,tb.y,0.)*(1.-bw);
    // teintes : calcaire gris, veines ocre par bancs, coulures sombres
    float st=texture2D(uRoche,vec2((w.x+w.z)*.0011,w.y*.0085+(w.x-w.z)*.0006)).g/MO,co=texture2D(uRoche,vec2((w.x+w.z)*.014,w.y*.0016)).g/MO;
    vec3 t=mix(vec3(.205,.200,.194),vec3(.330,.262,.190),smoothstep(.75,1.75,st)*.85);t=mix(t,vec3(.285,.280,.268),smoothstep(.9,1.7,g1)*.5);
    cre=mix(l1,1.,.26);roc=t*cre*mix(1.,l2,.85-.35*lo2)*(.45+.55*de)*mix(.62,1.12,smoothstep(.45,1.25,co));
  }
  // ---- sol nu : éboulis et gravier
  {float e=1.-raide;if(e>.01){float q=texture2D(uRoche,w.xz/11.).g/MO,q2=texture2D(uRoche,w.zx/43.+.2).g/MO;vec3 gv=mix(vec3(.175,.168,.158),vec3(.27,.25,.22),smoothstep(.5,1.6,q2))*(.40+.60*min(mix(q,1.,loin*.8),2.2));roc=mix(roc,gv,e);vec3 q3=texture2D(uRocheN,w.xz/11.).xyz*2.-1.;bump=mix(bump,vec3(q3.x,0.,q3.y)*.8*(1.-loin),e);}}
  // ---- prairie d'alpage : trois tailles tournées l'une par rapport à l'autre, aucune grille visible
  const mat2 r1=mat2(.80,.60,-.60,.80),r2=mat2(.47,.883,-.883,.47);
  vec3 h1=texture2D(uHerbe,r1*w.xz/9.).rgb,h2=texture2D(uHerbe,r2*w.xz/37.).rgb;h1=mix(h1,vec3(.17,.12,.03),smoothstep(25.,260.,dist));h2=mix(h2,vec3(.17,.12,.03),smoothstep(200.,1500.,dist)*.8);
  float hl=dot(h1,vec3(.4,.5,.1))*.55+dot(h2,vec3(.4,.5,.1))*.45;
  vec3 her=mix(vec3(.060,.098,.022),vec3(.150,.142,.046),smoothstep(.50,1.55,g1*.6+g2*.4))*(hl/.13);her=mix(her,h2*vec3(.55,.80,.62),.30);her*=.62+.38*min(g2,1.7);
  float bos=smoothstep(1.15,1.55,g2+.35*(g1-1.))*(1.-smoothstep(1500.,1700.,wy));her=mix(her,vec3(.036,.066,.020)*(.5+hl*4.),bos*.65);
  her=mix(her,vec3(.020,.040,.015)*(.55+.55*g2),smoothstep(.15,.8,M.b)*mix(.72,1.,loin));
  roc*=uRoc;her*=uHerb;
  float gr=g2;float vg=smoothstep(.34,.62,M.g+(hl-.13)*1.3+(g2-1.)*.10),sn=smoothstep(.34,.62,M.r+(gr-1.)*.26+(g1-1.)*.24);
  // vires : la neige ou l'herbe s'accroche sur les replats de la paroi
  float zb=uZB*(1.-smoothstep(-620.,-200.,w.x))*smoothstep(-3700.,-3000.,w.x)*smoothstep(820.,1150.,w.z)*(1.-smoothstep(3500.,4300.,w.z)),alt=max(smoothstep(1300.,1950.,wy+(g1-1.)*220.),zb*.9);
  float vire=raide*smoothstep(.34,.72,led+(n.y-.35)*.9);sn=max(sn,vire*smoothstep(.25,.7,alt));vg=max(vg,vire*(1.-smoothstep(.0,.35,alt))*smoothstep(.75,1.3,g2)*.75);
  vec3 c=mix(roc,her,vg);vec3 sb=texture2D(uNeigeN,w.xz/7.).xyz*2.-1.,sc=texture2D(uNeigeN,w.zx/53.).xyz*2.-1.;
  c=mix(c,vec3(.47,.515,.585)*(.84+.16*min(g2,1.6)),sn);
  vec3 nb=mix(bump,vec3(h1.r-h1.g,0.,h1.g-.12)*1.2*(1.-loin)*(1.-raide)+bump*.2,vg);nb=mix(nb,vec3(sb.x+sc.y*.8,0.,sb.y+sc.x*.8)*.62*(1.-.7*loin)+bump*.10,sn);
  n=normalize(n+nb*.92);
  float ombre=1.;
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
  ombre=getShadowMask();
#endif
#ifdef OMBRE
  vis=ombreL(w,nG,gl_FragCoord.xy,vis);
#endif
  float nl=max(dot(n,uSoleil),0.);vis*=mix(1.,smoothstep(.10,.75,cre),raide*(1.-sn));
  vec3 lum=cSol*nl*vis*ombre+cieL(n.y)*(.25+.75*ao)*1.62+vec3(.46,.37,.26)*(1.-n.y*.5)*(.30+.70*ao)*.66;
  lum+=sn*vec3(.05,.09,.17)*ao;
  // sous la roche : presque noir, seulement les cristaux et la lampe du casque
  float nu=uGr*(1.-smoothstep(.03,.20,ao));if(nu>0.){float cq=.5+.5*cos(w.z*.3927+g2*1.6+w.y*.05);lum*=1.-.82*nu;lum+=nu*mix(vec3(.10,.46,.62),vec3(.72,.20,.05),step(4100.,w.z))*(.42+.62*cq*cq)*(.4+.6*g2);}
  // la lumière traverse l'herbe et la neige à contre-jour
  vec3 vd=(cameraPosition-w)/dist;lum+=uLampe*vec3(1.,.90,.74)*(.25+.75*max(dot(n,vd),0.))*exp(-dist*.021);float cj=pow(max(dot(-vd,uSoleil),0.),4.);lum+=cSol*vis*ombre*cj*(vg*(1.-sn)*vec3(.30,.34,.10)+sn*.10);
  c*=lum*.62;
  // éclat rasant de la neige et de la roche humide
  float ec=pow(max(dot(n,normalize(vd+uSoleil)),0.),48.);c+=cSol*ec*vis*ombre*(sn*.16+(1.-vg)*(1.-sn)*raide*.035);
  gl_FragColor=vec4(brume(c,w),1.);${FIN}}`;
export function matRoche(objet,vis=1,bloc){const m=new THREE.ShaderMaterial({vertexShader:VERT,fragmentShader:FRAG,lights:true,uniforms:{...THREE.UniformsUtils.clone(THREE.UniformsLib.lights),...U,uVis:{value:vis}},defines:bloc?{OBJET:1,BLOC:1}:objet?{OBJET:1}:{}});return m;}

function objetRoche(g,f){ // déplace les sommets et calcule normales + occlusion simple
  const p=g.attributes.position;const v=new V3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);f(v);p.setXYZ(i,v.x,v.y,v.z);}g.computeVertexNormals();
  const n=g.attributes.normal,a=new Float32Array(p.count);for(let i=0;i<p.count;i++)a[i]=.55+.45*cl(.5+.5*n.getY(i)+.25);g.setAttribute('ao',new THREE.BufferAttribute(a,1));return g;}

// ---------- chargement d'une montagne ; la précédente est effacée ----------
let monde=null,commun=null,carte=CARTES[1];
export const carteCourante=()=>carte;
function effacer(scene){if(!monde)return;scene.remove(monde);monde.traverse(o=>{o.geometry?.dispose();for(const m of[].concat(o.material||[])){m.map?.dispose();m.dispose();}if(o.isInstancedMesh)o.dispose();});monde=null;for(const b of blocs)if(b.simple){b.fin.dispose();b.simple.dispose();}blocs.length=0;grille.clear();manches.length=0;voutes.length=0;obstacles.aiguilles.length=0;obstacles.arche.length=0;obstacles.pont=null;pont.oublie();U.uRelief.value?.dispose();U.uMasq.value?.dispose();scene.environment?.dispose();scene.environment=null;}
export async function creerMonde(racine,renderer,prog,numero=1){
  const nv=CARTES[numero],n=commun?5:12;let k=0;const p=x=>x.then(v=>{prog(++k/n);return v;});
  const [dj,bin,relief,masq,tc]=await Promise.all([p(fetch(A+nv.fichiers[0]+'.json').then(r=>r.json())),p(fetch(A+nv.fichiers[0]+'.bin').then(r=>{if(!r.ok)throw Error('terrain');return r.arrayBuffer();})),
    p(tex(nv.fichiers[1],{nomip:1,an:1})),p(tex(nv.fichiers[2])),commun||Promise.all([p(tex('roche.jpg',{srgb:1})),p(tex('roche-n.jpg')),p(tex('herbe.jpg',{srgb:1})),p(tex('neige-n.jpg')),p(tex('ciel.jpg',{srgb:1,nomip:1,an:1})),p(tex('sapin2.png',{an:1})),p(tex('falaise.jpg'))])]);
  // tout est téléchargé : on peut remplacer l'ancienne montagne
  effacer(racine);commun=tc;carte=nv;const [roche,rocheN,herbe,neigeN,ciel,sapin,falaise]=tc;U.uFalaise.value=falaise;const scene=monde=new THREE.Group();racine.add(monde);
  for(const[k,v]of[['uSolC',nv.sol],['uBr1',nv.brume],['uBr2',nv.brumeSoleil],['uRoc',nv.roche],['uHerb',nv.herbe],['uArb',nv.arbre],['uCielT',nv.ciel]])U[k].value.set(...v);U.uAlt.value=nv.alt;U.uZB.value=nv.neigeVallee;U.uGr.value=nv.sombre;U.uLampe.value=0;
  D=dj;terrain.D=D;U.uSoleil.value.set(...D.soleil);U.uOri.value.set(D.X0,D.Z0);U.uTaille.value.set(D.X1-D.X0,D.Z1-D.Z0);
  masq.wrapS=masq.wrapT=THREE.ClampToEdgeWrapping;U.uMasq.value=masq;U.uRoche.value=roche;U.uRocheN.value=rocheN;U.uHerbe.value=herbe;U.uNeigeN.value=neigeN;ciel.wrapT=THREE.ClampToEdgeWrapping;U.uCiel.value=ciel;
  // les 4 cartes grises sont réunies en une seule texture RGBA
  {const rt=new THREE.WebGLRenderTarget(2048,2048,{generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,anisotropy:4,depthBuffer:false});
    const s=new THREE.Scene(),q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:{t:{value:relief}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:'varying vec2 u;uniform sampler2D t;void main(){vec2 v=clamp(u,.0003,.9997)*.5;gl_FragColor=vec4(texture2D(t,v).r,texture2D(t,v+vec2(.5,0.)).r,texture2D(t,v+vec2(0.,.5)).r,texture2D(t,v+.5).r);}',depthTest:false,toneMapped:false}));
    s.add(q);renderer.setRenderTarget(rt);renderer.render(s,new THREE.Camera());renderer.setRenderTarget(null);U.uRelief.value=rt.texture;relief.dispose();q.geometry.dispose();q.material.dispose();}
  // relief
  const{R,K}=D,u16=new Uint16Array(bin,0,R*K*2);pos=new Float32Array(R*K*3);
  for(let r=0;r<R;r++)for(let c=0;c<K;c++){const o=r*K+c;pos[o*3]=D.X0+u16[o*2]/65535*(D.X1-D.X0);pos[o*3+1]=u16[o*2+1]/65535*D.YMAX;pos[o*3+2]=D.zr[r];}
  const pa=new THREE.BufferAttribute(pos,3),mt=matRoche(false),PR=36,PK=56;
  for(let r0=0;r0<R-1;r0+=PR)for(let c0=0;c0<K-1;c0+=PK){const r1=Math.min(R-1,r0+PR),c1=Math.min(K-1,c0+PK),ix=[];const b=new THREE.Box3(),v=new V3();
    for(let r=r0;r<r1;r++)for(let c=c0;c<c1;c++){const a=r*K+c,d=a+K;const h=Math.abs(pos[a*3+1]-pos[(d+1)*3+1]),g=Math.abs(pos[(a+1)*3+1]-pos[d*3+1]);if(h<g)ix.push(a,d,d+1,a,d+1,a+1);else ix.push(a,d,a+1,a+1,d,d+1);}
    for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++)b.expandByPoint(v.fromArray(pos,(r*K+c)*3));
    const g=new THREE.BufferGeometry();g.setAttribute('position',pa);g.setIndex(new THREE.BufferAttribute(new Uint32Array(ix),1));g.boundingBox=b;g.boundingSphere=b.getBoundingSphere(new THREE.Sphere());
    const m=new THREE.Mesh(g,mt);m.receiveShadow=true;m.matrixAutoUpdate=false;scene.add(m);pont.porte(m);
    // au loin, une rangée sur deux ; les bords gardent tous leurs points pour ne laisser aucune fente
    const il=[];for(let r=r0;r<r1;r+=2)for(let c=c0;c<c1;c+=2){const R2=Math.min(r1,r+2),C2=Math.min(c1,c+2),q=[r*K+c];if(c===c0&&R2-r>1)q.push((r+1)*K+c);q.push(R2*K+c);if(R2===r1&&C2-c>1)q.push(R2*K+c+1);q.push(R2*K+C2);if(C2===c1&&R2-r>1)q.push((r+1)*K+C2);q.push(r*K+C2);if(r===r0&&C2-c>1)q.push(r*K+c+1);for(let i=1;i<q.length-1;i++)il.push(q[0],q[i],q[i+1]);}
    const gl=new THREE.BufferGeometry();gl.setAttribute('position',pa);gl.setIndex(new THREE.BufferAttribute(new Uint32Array(il),1));gl.boundingBox=b;gl.boundingSphere=g.boundingSphere;blocs.push({m,s:g.boundingSphere,o:.1,fin:g,simple:gl});}
  creerCiel(scene);creerLointain(scene);creerSapins(scene,new Uint16Array(bin,R*K*4),sapin);const me=creerEau(scene);creerRochers(scene);creerVoutes(scene,me);if(nv.passerelle)creerPasserelle(scene,nv.passerelle);creerBlocs(scene);creerVallee(scene);creerNuages(scene);
  // reflets pour le casque et les tissus
  {const v=racine.children.filter(o=>o!==monde&&o.visible&&!o.isLight);v.forEach(o=>o.visible=false);racine.environment=pont.environnement(racine,new V3(axe(520),hauteur(axe(520),520)+330,520));v.forEach(o=>o.visible=true);}prog(1);
}
const CIEL=`uniform sampler2D uCiel;uniform vec3 uCielT;vec3 ciel(vec3 d){float u=(atan(d.z,d.x)-atan(uSoleil.z,uSoleil.x))/6.28318+.595;float e=asin(clamp(d.y,-1.,1.)),es=asin(uSoleil.y);e=e<es?e*.8378/es:.8378+(e-es)*(1.5708-.8378)/(1.5708-es);float v=.5-e/3.14159;
  vec3 c=texture2D(uCiel,vec2(u,min(v,.497)/.5625)).rgb;c*=uCielT;float m=max(c.r,max(c.g,c.b));c*=.52/max(1.10-m,.07);c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.25);return mix(c,uBr1*.95,smoothstep(.10,-.02,d.y));}`;
function creerCiel(scene){const m=new THREE.Mesh(new THREE.SphereGeometry(1,32,20),new THREE.ShaderMaterial({uniforms:U,side:THREE.BackSide,depthWrite:false,depthTest:true,toneMapped:false,
  vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
  fragmentShader:`varying vec3 d;${COMMUN}${CIEL}void main(){vec3 k=normalize(d);float s=dot(k,uSoleil);vec3 c=ciel(k);c+=cSol*(smoothstep(.99965,.99992,s)*60.+pow(max(s,0.),900.)*3.+pow(max(s,0.),60.)*.22)*step(-.02,k.y);gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n}`}));m.frustumCulled=false;m.renderOrder=5;scene.add(m);}
// chaînes de montagnes à l'horizon
function creerLointain(scene){const N=carte.dz?620:300,M=carte.dz?15:9,pasR=carte.dz?640:1150,p=[],ix=[];for(let j=0;j<M;j++)for(let i=0;i<=N;i++){const a=i/N*6.28318,r=7600+j*pasR,x=Math.cos(a)*r*.95,z=(carte.dz?5000:3200)+Math.sin(a)*r;
    let h=0,am=1,f=1/2600;for(let o=0;o<(carte.dz?7:5);o++){h+=(1-Math.abs(bruit(Math.cos(a)*r*f+7*o,o*3.1,Math.sin(a)*r*f)))**2*am;am*=.5;f*=2.1;}p.push(x,j===0?-200:500+carte.alt*1.2+h*1050*(1-.035*j),z);if(j<M-1&&i<N){const q=j*(N+1)+i;ix.push(q,q+1,q+N+1,q+1,q+N+2,q+N+1);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:U,side:THREE.DoubleSide,vertexShader:'varying vec3 vP,vN;void main(){vP=position;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 vP,vN;${COMMUN}void main(){vec3 n=normalize(vN);if(n.y<0.)n=-n;float s=smoothstep(1750.,2500.,vP.y-uAlt*1.2+n.y*700.-300.);vec3 c=mix(vec3(.15,.16,.15),vec3(.42,.47,.55),s)*(cSol*max(dot(n,uSoleil),0.)+cieL(n.y))*.6;c=brume(c,vP);c=mix(c,uBr1*.92,uGr*(.42+.36*smoothstep(9000.,15000.,length(vP-cameraPosition))));gl_FragColor=vec4(c,1.);${FIN}}`}));m.frustumCulled=false;scene.add(m);}
// ---------- sapins : images de vrais arbres 3D vues sous 4 angles ----------
const grille=new Map();const CL=(x,z)=>(Math.floor(x/16)+2000)*5000+Math.floor(z/16)+500;
export function arbreTouche(x,y,z,r){const a=Math.floor(x/16),b=Math.floor(z/16);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const l=grille.get((a+i+2000)*5000+b+j+500);if(l)for(const t of l){const h=(y-t[1])/t[3];if(h>1||h<0)continue;const rr=r+t[3]*.16*(1-h);if((x-t[0])**2+(z-t[2])**2<rr*rr)return true;}}return false;}
function creerSapins(scene,b,t){t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.premultiplyAlpha=true;t.needsUpdate=true;const n=D.arbres,all=new Float32Array(n*4);
  for(let i=0;i<n;i++){const a=[D.X0+b[i*4]/65535*(D.X1-D.X0),b[i*4+1]/65535*D.YMAX,D.Z0+b[i*4+2]/65535*(D.Z1-D.Z0),b[i*4+3]/1000];all.set(a,i*4);const k=CL(a[0],a[2]);if(!grille.has(k))grille.set(k,[]);grille.get(k).push(a);}
  const m=new THREE.ShaderMaterial({uniforms:{...U,uS:{value:t}},alphaToCoverage:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.ZeroFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,vertexShader:`attribute vec4 inst;varying float vH;varying vec2 vU;varying vec3 vP,vL;varying float vF,vR,vN;flat varying vec3 vX,vY;uniform vec3 uSoleil;uniform float uZB;uniform sampler2D uRelief;uniform vec2 uOri,uTaille;
    void main(){vec3 c=inst.xyz+vec3(0.,inst.w*.5,0.);vec3 k=normalize(cameraPosition-c);vec3 r=cross(vec3(0.,1.,0.),k);float l=length(r);vec3 cr=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);r=normalize(mix(cr,r/max(l,1e-3),smoothstep(.02,.12,l)));vec3 u=normalize(cross(k,r));
    float h=fract(sin(dot(inst.xz,vec2(12.9,78.2)))*43758.5);vec2 q=position.xy;vec3 w=c+(r*q.x*(h>.5?1.:-1.)+u*q.y)*inst.w*.515+k*inst.w*.08;
    vU=q*.5+.5;vR=h;vX=r*(h>.5?1.:-1.);vY=u;vN=uZB*(1.-smoothstep(-620.,-200.,inst.x))*smoothstep(-3700.,-3000.,inst.x)*smoothstep(820.,1150.,inst.z)*(1.-smoothstep(3500.,4300.,inst.z));vF=clamp(degrees(asin(clamp(k.y,-1.,1.)))/30.,0.,2.95);vP=w;
    vec4 R=textureLod(uRelief,(inst.xz-uOri)/uTaille,1.);vL=vec3(R.w,mix(R.z,1.,.2)*(.66+.34*q.y),0.);
    vH=inst.w;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader:`uniform sampler2D uS;varying float vH;varying vec2 vU;varying vec3 vP,vL;varying float vF,vR,vN;flat varying vec3 vX,vY;uniform vec3 uArb;${COMMUN}${pont.glsl('uSoleil')}
    vec4 s(float f){return texture2D(uS,vec2((f+clamp(vU.x,.004,.996))*.25,(floor(fract(vR*7.)*2.)+1.-clamp(vU.y,.006,.994))*.5),${Q.msaa?"-1.1":"-.5"});}
    void main(){float i=floor(vF),q=smoothstep(.3,.7,vF-i);vec4 c=mix(s(i),s(i+1.),q);float a=c.a;a=(a-.38)/max(fwidth(a),.02)+.5;if(a<${Q.msaa?'.15':'.5'})discard;
    vec3 e=c.rgb/max(c.a,.12);vec2 q2=(e.xy-.502)*2.;vec3 vZ=cross(vX,vY)*(vR>.5?1.:-1.),n=normalize(vX*q2.x+vY*q2.y+vZ*sqrt(max(.04,1.-dot(q2,q2))));float lu=e.z;
    vec3 b=mix(vec3(.040,.066,.030),vec3(.084,.092,.034),vR*vR)*(.25+1.75*lu);
    b*=mix(vec3(1.),uArb*(.75+.5*fract(vR*13.)),step(.24,vR));float al=smoothstep(1420.,1700.,vP.y-uAlt)*.35,ne=smoothstep(.62-.55*max(vN,al),.95-.40*max(vN,al),n.y*.62+lu*.62)*max(vN*.95,al);b=mix(b,vec3(.62,.66,.73),ne);
    vec3 vd=normalize(cameraPosition-vP);float so=dot(n,uSoleil),cj=pow(max(dot(-vd,uSoleil),0.),3.);
    float vis=vL.x;
#ifdef OMBRE
    vis=ombreL(vP+uSoleil*vH*.30,vec3(0.,1.,0.),gl_FragCoord.xy,vis);
#endif
    vec3 l=cSol*vis*(max(so*.82+.18,0.)*smoothstep(.02,.45,lu)+cj*.35*lu)+cieL(n.y)*vL.y*(.35+1.0*lu)*1.7+vec3(.30,.28,.18)*vL.y*.35;gl_FragColor=vec4(brume(b*l*.68,vP),clamp(a,0.,1.));${FIN}}`});
  // son ombre : la même image, tournée vers le soleil
  const mo=pont.om&&pont.matiereOmbre({uniforms:{...U,uS:{value:t}},vertexShader:`attribute vec4 inst;varying vec2 vU;varying float vR;uniform vec3 uSoleil;void main(){vec3 c=inst.xyz+vec3(0.,inst.w*.5,0.),r=normalize(cross(vec3(0.,1.,0.),uSoleil)),u=normalize(cross(uSoleil,r));vR=fract(sin(dot(inst.xz,vec2(12.9,78.2)))*43758.5);vU=position.xy*.5+.5;gl_Position=projectionMatrix*viewMatrix*vec4(c+(r*position.x*(vR>.5?1.:-1.)+u*position.y)*inst.w*.515,1.);}`,fragmentShader:'varying vec2 vU;varying float vR;uniform sampler2D uS;void main(){if(texture2D(uS,vec2((1.+clamp(vU.x,.004,.996))*.25,(floor(fract(vR*7.)*2.)+1.-clamp(vU.y,.006,.994))*.5)).a<.42)discard;gl_FragColor=vec4(0.);}'});
  const q=new THREE.PlaneGeometry(2,2),P=520;for(let o=0;o<n;o+=P){const c=Math.min(P,n-o),g=new THREE.InstancedBufferGeometry();g.index=q.index;g.setAttribute('position',q.attributes.position);g.setAttribute('inst',new THREE.InstancedBufferAttribute(all.subarray(o*4,(o+c)*4),4));g.instanceCount=c;
    const bx=new THREE.Box3(),v=new V3();for(let i=o;i<o+c;i++)bx.expandByPoint(v.fromArray(all,i*4));g.boundingSphere=bx.getBoundingSphere(new THREE.Sphere());g.boundingSphere.radius+=30;const me=new THREE.Mesh(g,m);scene.add(me);pont.porte(me,mo);blocs.push({m:me,s:g.boundingSphere,o:2});}}
// ---------- eau ----------
function creerEau(scene){
  const ruban=(pts,larg,cascade)=>{const p=[],u=[],s=[],ix=[];let L=0;const C=4;for(let i=0;i<pts.length;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],q=pts[i];let dx=b[0]-a[0],dz=b[2]-a[2];const dh=Math.hypot(dx,dz)||1,pe=Math.abs(b[1]-a[1])/dh;dx/=dh;dz/=dh;if(i)L+=Math.hypot(q[0]-pts[i-1][0],q[1]-pts[i-1][1],q[2]-pts[i-1][2]);const w=larg(q,i/pts.length)*1.35;
      for(let c=0;c<=C;c++){const t=(c/C-.5)*2,x=q[0]-dz*t*w,z=q[2]+dx*t*w;const y=Math.max(q[1],cascade?hauteur(x,z):Math.min(q[1]+2.2,hauteur(x,z)-.15));p.push(x+(cascade?dx*1.6*Math.min(1,pe):0),y+(cascade?1.2:.55),z+(pe>1?1.5:0));u.push(t,L);s.push(cl(pe*1.6));}
      if(i)for(let c=0;c<C;c++){const o=(i-1)*(C+1)+c;ix.push(o,o+1,o+C+1,o+1,o+C+2,o+C+1);}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setAttribute('pente',new THREE.Float32BufferAttribute(s,1));g.setIndex(ix);return g;};
  const m=new THREE.ShaderMaterial({uniforms:U,transparent:true,side:THREE.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,vertexShader:'attribute float pente;varying vec2 vU;varying vec3 vP;varying float vS;void main(){vU=uv;vP=position;vS=pente;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 vU;varying vec3 vP;varying float vS;uniform sampler2D uNeigeN,uRoche;${COMMUN}void main(){float v=mix(5.,26.,vS);
      float a=texture2D(uRoche,vec2(vU.x*.35+vU.y*.004,(vU.y-uT*v)*.022)).g/.085,b=texture2D(uRoche,vec2(vU.x*.8+.3,(vU.y-uT*v*1.4)*.05)).g/.085,bd=texture2D(uRoche,vec2(vU.y*.013,vU.x*.02)).g/.085;float e=a*b;
      float f=smoothstep(mix(1.5,.35,vS),mix(2.2,1.3,vS),e);vec3 c=mix(vec3(.018,.060,.062),vec3(.62,.70,.74),f*.9+vS*.1)*1.25;float b2=texture2D(uRoche,vP.xz*.031).g/.085,zb=uZB*(1.-smoothstep(-620.,-200.,vP.x))*smoothstep(820.,1150.,vP.z);
      float al=(1.-smoothstep(.50,.86,abs(vU.x)+(bd-1.)*.34+(b2-1.)*.24))*mix(.93,.35+.65*f,vS);
      if(vS<.5){vec3 k=normalize(vP-cameraPosition);float fr=pow(1.-max(-k.y,0.),3.);c=mix(c,vec3(.42,.52,.62),fr*.45*(1.-f));vec3 h=normalize(uSoleil-k);c+=cSol*pow(max(h.y+(a-1.)*.03,0.),160.)*.35;}
      c=mix(c,mix(vec3(.20,.36,.42),vec3(.46,.52,.60),smoothstep(.7,1.4,b2)),zb*(1.-vS)*.8);al*=1.-zb*(1.-vS)*smoothstep(1.0,1.5,b2+(bd-1.)*.6);
#ifdef RIDEAU
      float fi=texture2D(uRoche,vec2(vU.x*1.3,(vU.y-uT*30.)*.009)).g/.085,fj=texture2D(uRoche,vec2(vU.x*3.1+.4,(vU.y-uT*38.)*.021)).g/.085;f=smoothstep(.35,1.9,fi*fj);c=mix(vec3(.16,.23,.27),vec3(.66,.74,.78),f);al=(.10+.72*f)*(1.-smoothstep(.55,1.,abs(vU.x)+(fi-1.)*.22))*smoothstep(0.,7.,vU.y);
#endif
      gl_FragColor=vec4(brume(c,vP),al);${FIN}}`});
  const e=[];D.torrents.forEach((T,nT)=>{const tr=[];for(let i=0;i<T.length-1;i++){const a=T[i],b=T[i+1],n=Math.max(1,Math.round((b[2]-a[2])/4));for(let k=0;k<n;k++){const t=k/n,x=mix(a[0],b[0],t),z=mix(a[2],b[2],t);tr.push([x,Math.max(hauteur(x,z),hauteur(x-2,z)-.5,hauteur(x+2,z)-.5),z]);}}
  e.push(new THREE.Mesh(ruban(tr,q=>mix(4.2,9,sm(2700+carte.dz,3400+carte.dz,q[2]))*(nT?mix(.12,1,sm(980,1120,q[2])):mix(.12,1,sm(300,440,q[2])))),m));});
  for(const c of D.cascades)e.push(new THREE.Mesh(ruban(c.filter((q,i)=>1),(q,t)=>5+7*t,1),m));
  e.forEach(x=>{x.renderOrder=3;scene.add(x);});
  const g=new THREE.CircleGeometry(1,64);g.rotateX(-Math.PI/2);const ml=new THREE.ShaderMaterial({uniforms:U,transparent:true,vertexShader:'varying vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:`varying vec3 vP;uniform sampler2D uNeigeN;${COMMUN}${CIEL}void main(){vec3 k=normalize(vP-cameraPosition);float d=length(vP-cameraPosition);vec2 a=texture2D(uNeigeN,vP.xz/60.+uT*.012).xy+texture2D(uNeigeN,vP.zx/23.-uT*.02).xy-1.;vec3 n=normalize(vec3(a.x,9.+d*.004,a.y));vec3 r=reflect(k,n);r.y=abs(r.y);float f=.03+.97*pow(1.-max(dot(-k,n),0.),5.);vec3 c=mix(vec3(.02,.17,.20),ciel(r)*1.0,f);c+=vec3(2.,1.8,1.4)*pow(max(dot(r,uSoleil),0.),220.);gl_FragColor=vec4(brume(c,vP),.96);${FIN}}`});
  for(const l of D.lacs){const lac=new THREE.Mesh(g,ml);lac.position.set(l.x,l.y+.6,l.z);lac.scale.set(l.rx*1.35,1,l.rz*1.35);lac.renderOrder=3;scene.add(lac);}return m;}
// ---------- rochers : plongeoir, aiguilles, arche ----------
export const obstacles={aiguilles:[],arche:[],archeZ:1985,pont:null};
export const DEPART=new V3(0,0,6.1),DEPARTS=[new V3(.62,0,6.1),new V3(-.62,0,6.1)];// seul au milieu, ou côte à côte
function creerRochers(scene){const mr=(v)=>matRoche(true,v);
  // le plongeoir de pierre au-dessus du vide
  const top=hauteur(0,-7)+.25;const g=objetRoche(new THREE.BoxGeometry(4.6,3.4,17,26,18,80),v=>{const t=(v.z+8.5)/17;const e=mix(1,.52,sm(.25,1,t));v.x*=e*(1+.0*t);v.y=v.y>0?v.y:v.y*mix(1.5,.42,sm(.1,1,t));
      const b=fb3(v.x*.55+3,v.y*.6,v.z*.45),c=fb3(v.x*1.7,v.y*1.7,v.z*1.5);const h=mix(1,.12,sm(-.2,1.7,v.y)),k=mix(1,.45,sm(.6,1.7,v.y));v.x+=(b*1.1+c*.4)*k;v.y+=(b*1.3+c*.4)*h;v.z+=(b*.8+c*.3)*k*mix(.5,1,sm(.8,1,t));});
  const l=new THREE.Mesh(g,mr(1));l.position.set(0,top-1.7,0);l.receiveShadow=true;scene.add(l);pont.porte(l);
  // cherche le bord réel du rocher : les orteils dépassent au-dessus du vide
  {l.updateMatrixWorld(true);const rc=new THREE.Raycaster(),bas=new V3(0,-1,0),o=new V3();const sol=(z,cx)=>{let m=1e9;for(const x of[cx-.14,cx+.14]){rc.set(o.set(x,top+3,z),bas);const h=rc.intersectObject(l,false)[0];m=Math.min(m,h?h.point.y:-1e9);}return m;};
    for(const P of[DEPART,...DEPARTS]){let z=5,y=sol(5,P.x);for(let k=5;k<11;k+=.06){const h=sol(k,P.x);if(h<y-.16||h<top-.8)break;z=k;y=h;}P.z=z-.10;P.y=sol(z-.10,P.x)+.02;}}
  for(const[x,z,s]of[[-3.4,-4,1.1],[3.6,-6,1.5],[-5.5,-9,2.2],[2.9,-1.5,.6],[7,-3,1.8],[-8,-2,1.4]]){const b=new THREE.Mesh(objetRoche(new THREE.IcosahedronGeometry(1,4),v=>{const k=1+fb3(v.x*1.3+x,v.y*1.3,v.z*1.3+z)*.6;v.multiplyScalar(k*s);v.y*=.75;}),mr(1));b.position.set(x,hauteur(x,z)+s*.15,z);b.receiveShadow=true;scene.add(b);}
  // aiguilles dans le canyon : [z, décalage, hauteur, rayon]
  for(const[z,d,h,r,na='axe']of carte.aiguilles){const ax=v=>axeN(na,v),x=ax(z)+d,y=hauteur(x,z)-12;const f=new THREE.CylinderGeometry(.16,1,1,26,44,false);
    objetRoche(f,v=>{const t=v.y+.5;const a=1+.35*fb3(v.x*2+z,t*7,v.z*2)+.18*bruit(v.x*3,t*22,v.z*3+z);const e=(1-.35*t*t)*a*(.75+.5*(1-t));v.x*=r*e;v.z*=r*e;v.y=t*(h+12)+fb3(v.x*.2,z,v.z*.2)*3*t;});const m=new THREE.Mesh(f,mr(.75));m.position.set(x,y,z);m.receiveShadow=true;f.computeBoundingSphere();scene.add(m);pont.porte(m);obstacles.aiguilles.push({x,z,y0:y,h:h+12,r});}
  // arche naturelle
  obstacles.archeZ=carte.arche||1e9;if(!carte.arche)return;const z=obstacles.archeZ,c=axe(z),f=hauteur(c,z);// les pieds de l'arche s'enfoncent dans les deux parois
  const pied=s=>{let d=40;while(d<220&&hauteur(c+s*d,z+s*d*.12)<f+74)d+=3;return d+16;};const g0=pied(-1),d0=pied(1);const cv=new THREE.CatmullRomCurve3([[-g0,52],[-g0*.72,94],[-g0*.38,132],[0,146],[d0*.38,131],[d0*.72,93],[d0,50]].map(q=>new V3(c+q[0],f+q[1],z+q[0]*.12)));obstacles.archeX=c;obstacles.archeY=f+130;
  const ag=new THREE.TubeGeometry(cv,110,1,22,false),pp=ag.attributes.position,q=new V3(),o=new V3();const S=23;for(let i=0;i<pp.count;i++){const s=Math.floor(i/S)/110;cv.getPointAt(s,o);q.fromBufferAttribute(pp,i).sub(o);const k=(13+9*Math.pow(Math.abs(s-.5)*2,2))*(1+.42*fb3(q.x*.9+s*9,q.y*.9,q.z*.9)+.2*fb3(q.x*2+s*40,q.y*2,q.z*2+s*30));q.x*=k;q.z*=k*1.15;q.y*=k*.85;q.add(o);pp.setXYZ(i,q.x,q.y,q.z);}
  objetRoche(ag,()=>{});const am=new THREE.Mesh(ag,mr(.85));am.receiveShadow=true;scene.add(am);pont.porte(am);for(let i=0;i<=40;i++){const s=i/40;cv.getPointAt(s,o);obstacles.arche.push([o.x,o.y,o.z,12+9*Math.pow(Math.abs(s-.5)*2,2)]);}}
// éboulis : blocs au pied des parois et le long des torrents, serrés par paquets
export const soleilVu=(x,z,y)=>{const S=U.uSoleil.value,h=Math.hypot(S.x,S.z);for(let t=5;t<700;t*=1.35)if(hauteur(x+S.x/h*t,z+S.z/h*t)>y+2+t*S.y/h)return 0;return 1;};
function creerBlocs(scene){let g=4321;const r=()=>(g=(g*16807)%2147483647)/2147483647;const F=[0,1,2].map(k=>{const q=objetRoche(new THREE.IcosahedronGeometry(1,k<2?1:3),v=>{const o=k*9.7;let m=1+fb3(v.x*1.1+o,v.y*1.1,v.z*1.1)*.75;v.multiplyScalar(m);for(let i=0;i<5;i++){const a=i*2.4+k,c=Math.cos(a),s=Math.sin(a),y=Math.sin(i*1.9+k)*.6,l=Math.hypot(1,y),d=(v.x*c+v.z*s+v.y*y)/l;if(d>.62){v.x-=c/l*(d-.62);v.z-=s/l*(d-.62);v.y-=y/l*(d-.62);}}});return q;});
  const L=[[],[],[]],met=(x,z,t)=>{const y=hauteur(x,z);if(D.cibles.some((c,i)=>Math.hypot(x-c.x,z-c.z)<(i?120:150)))return;const k=t>1.9?2:r()*2|0;L[k].push([x,y+t*.10,z,t,r(),dansVoute(x,y+1,z)?-1:soleilVu(x,z,y+t)]);};
  for(const[na,z0,z1,n]of carte.blocs)for(let i=0;i<n;i++){const z=z0+r()*(z1-z0),c=axeN(na,z),sd=r()<.5?-1:1,f=hauteur(c,z);let d=8;while(d<190&&hauteur(c+sd*d,z)-f<14)d+=4;const n2=2+r()*5|0;for(let k=0;k<n2;k++){const e=d-r()*r()*34,t=.5+3.4*r()*r()*r()+(k===0?.9:0);met(c+sd*Math.max(6,e),z+(r()-.5)*22,t);}}
  for(const T of D.torrents)for(let i=0;i<T.length;i++)for(let k=0;k<2;k++){const q=T[i],z=q[2]+(r()-.5)*12,w=mix(6,13,sm(2700+carte.dz,3400+carte.dz,z));met(q[0]+(r()<.5?-1:1)*(w*(.75+r()*.9)),z,.35+1.3*r()*r());}
  const m=matRoche(true,1,true),mo=pont.om&&pont.matiereOmbre({vertexShader:'attribute vec4 inst;attribute vec2 inst2;void main(){float ra=inst2.x*6.2832,cr=cos(ra),sr=sin(ra);mat3 ro=mat3(cr,0.,-sr,0.,1.,0.,sr,0.,cr);gl_Position=projectionMatrix*viewMatrix*vec4(inst.xyz+ro*(position*vec3(1.,.62+.5*fract(inst2.x*7.),1.))*inst.w,1.);}'});L.forEach((l,k)=>{l.sort((a,b)=>a[2]-b[2]);for(let o=0;o<l.length;o+=170){const p=l.slice(o,o+170),q=new THREE.InstancedBufferGeometry();q.index=F[k].index;for(const n of['position','normal','ao'])q.setAttribute(n,F[k].attributes[n]);q.setAttribute('inst',new THREE.InstancedBufferAttribute(new Float32Array(p.flatMap(b=>b.slice(0,4))),4));q.setAttribute('inst2',new THREE.InstancedBufferAttribute(new Float32Array(p.flatMap(b=>b.slice(4,6))),2));q.instanceCount=p.length;
    const bx=new THREE.Box3(),v=new V3();for(const b of p)bx.expandByPoint(v.set(b[0],b[1],b[2]));q.boundingSphere=bx.getBoundingSphere(new THREE.Sphere());q.boundingSphere.radius+=5;const me=new THREE.Mesh(q,m);me.matrixAutoUpdate=false;scene.add(me);if(k===2)pont.porte(me,mo);blocs.push({m:me,s:q.boundingSphere,o:.05,loin:k<2?650:1300});}});}
// distance au rocher le plus proche (aiguilles, arche)
export function distRochers(p){let d=1e9;for(const a of obstacles.aiguilles){const t=cl((p.y-a.y0)/a.h),r=a.r*(1-.35*t*t)*(.75+.5*(1-t))*mix(1,.16,t),h=Math.hypot(p.x-a.x,p.z-a.z)-r,v=p.y-a.y0-a.h;d=Math.min(d,v>0?Math.hypot(Math.max(h,0),v):h);}
  if(Math.abs(p.z-obstacles.archeZ)<80)for(const a of obstacles.arche)d=Math.min(d,Math.hypot(p.x-a[0],p.y-a[1],p.z-a[2])-a[3]);
  const P=obstacles.pont;if(P&&Math.abs(p.z-P.z)<60)d=Math.min(d,Math.hypot(Math.max(0,Math.abs(p.z-P.z)-1.1),Math.max(0,Math.abs(p.y-P.y(p.x)-.4)-.7)));
  return voutes.length?Math.min(d,distVoute(p)):d;}
// ---------- vallée : cible, chalets, manche à air ----------
export const manches=[];
function creerVallee(scene){const S=512,k=document.createElement('canvas');k.width=k.height=S;const x=k.getContext('2d');x.translate(S/2,S/2);for(const[r,f]of[[250,'#ffffff'],[222,'#ff5a1f'],[170,'#ffffff'],[118,'#ff5a1f'],[66,'#ffffff'],[26,'#14202b']]){x.beginPath();x.arc(0,0,r,0,7);x.fillStyle=f;x.fill();}
  const t=new THREE.CanvasTexture(k);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;const mc=new THREE.MeshLambertMaterial({map:t,transparent:true,opacity:.93,polygonOffset:true,polygonOffsetFactor:-2});for(const c of D.cibles){const g=new THREE.RingGeometry(.01,18,48,10);g.rotateX(-Math.PI/2);const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,hauteur(c.x+p.getX(i),c.z+p.getZ(i))+.22);
  const m=new THREE.Mesh(g,mc);m.position.set(c.x,0,c.z);m.receiveShadow=true;scene.add(m);}
  // chalets
  const fc=document.createElement('canvas');fc.width=256;fc.height=128;const y=fc.getContext('2d');y.fillStyle='#d9d2c4';y.fillRect(0,84,256,44);y.fillStyle='#6b4327';y.fillRect(0,0,256,84);for(let i=0;i<84;i+=7){y.fillStyle=i%14?'#5c3820':'#754c2d';y.fillRect(0,i,256,5);}for(let i=0;i<4;i++)for(const[a,b]of[[22,22],[92,16]]){y.fillStyle='#e9e2d2';y.fillRect(16+i*62,a-3,30,b+6);y.fillStyle='#1c2a35';y.fillRect(19+i*62,a,24,b);y.fillStyle='#a33a22';if(a<50){y.fillRect(9+i*62,a-3,7,b+6);y.fillRect(46+i*62,a-3,7,b+6);}}
  const ft=new THREE.CanvasTexture(fc);ft.colorSpace=THREE.SRGBColorSpace;const L=[[-150,3585],[-185,3610],[-212,3572],[-250,3600],[-172,3660],[-228,3655],[-275,3645],[-140,3705],[-200,3712],[-262,3700],[-320,3610],[90,3640],[120,3700],[-340,3480],[-1560,2330],[-1535,2375],[-1500,2320],[-1545,2430],[-1490,2400],[-1860,2380],[-1890,2440]].filter(l=>!carte.dz||l[0]>-900).map(l=>[l[0],l[1]+carte.dz]);
  const bg=new THREE.BoxGeometry(11,6.5,9);bg.translate(0,3.25,0);const rg=new THREE.BufferGeometry(),a=6.9,h0=5.9,h1=10.2,zz=6.2;
  rg.setAttribute('position',new THREE.Float32BufferAttribute([-a,h0,-zz,-a,h0,zz,0,h1,zz,-a,h0,-zz,0,h1,zz,0,h1,-zz, a,h0,zz,a,h0,-zz,0,h1,-zz,a,h0,zz,0,h1,-zz,0,h1,zz, -5.5,6.4,4.5,5.5,6.4,4.5,0,h1-.3,4.5, 5.5,6.4,-4.5,-5.5,6.4,-4.5,0,h1-.3,-4.5],3));rg.computeVertexNormals();
  const im=new THREE.InstancedMesh(bg,new THREE.MeshStandardMaterial({map:ft,roughness:.9}),L.length),ir=new THREE.InstancedMesh(rg,new THREE.MeshStandardMaterial({roughness:.85,side:THREE.DoubleSide}),L.length);const o=new THREE.Object3D();
  L.forEach(([X,Z],i)=>{o.position.set(X,hauteur(X,Z)-.4,Z);o.rotation.y=Math.sin(i*5.3)*.5+(i%3?0:1.4);const s=.9+.35*Math.abs(Math.sin(i*2.1));o.scale.set(s,s,s);o.updateMatrix();im.setMatrixAt(i,o.matrix);ir.setMatrixAt(i,o.matrix);ir.setColorAt(i,X<-900?new THREE.Color(.72,.76,.82):new THREE.Color(.24,.22,.205).multiplyScalar(.8+.5*Math.abs(Math.sin(i*7.7))));});scene.add(im,ir);im.computeBoundingSphere();ir.computeBoundingSphere();
  // manche à air
  for(const c of D.cibles){const manche=new THREE.Group();const mat=new THREE.Mesh(new THREE.CylinderGeometry(.06,.08,7),new THREE.MeshLambertMaterial({color:0xeeeeee}));mat.position.y=3.5;const s=new THREE.Mesh(new THREE.CylinderGeometry(.2,.5,3.4,12,5,true).rotateZ(Math.PI/2).translate(1.7,0,0),new THREE.MeshLambertMaterial({color:0xff5a1f,side:THREE.DoubleSide}));s.position.y=6.9;manche.add(mat,s);manche.sac=s;manche.position.set(c.x+30,hauteur(c.x+30,c.z+6),c.z+6);scene.add(manche);manches.push(manche);}}
// ---------- nuages accrochés aux parois ----------
function creerNuages(scene){const S=256,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d');let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<210;i++){const a=r()*6.283,d=Math.pow(r(),.7)*78,X=128+Math.cos(a)*d*1.15,Y=132+Math.sin(a)*d*.55,R=14+r()*34*(1-d/110);const g=x.createRadialGradient(X,Y,0,X,Y,R);const v=205+(50*cl((150-Y)/70))|0;g.addColorStop(0,`rgba(${v},${v},${v},.16)`);g.addColorStop(1,`rgba(${v},${v},${v},0)`);x.fillStyle=g;x.fillRect(0,0,S,S);}
  const t=new THREE.CanvasTexture(c),HN=carte.hautNuages;const L=[];const add=(X,Y,Z,s,a)=>L.push([X,Y+(Z<600?HN:0),Z,s,a]);
  add(-230,1610,420,170,.6);add(190,1660,330,150,.55);add(40,1560,560,190,.38);add(-420,1760,250,230,.7);add(420,1800,380,240,.7);
  for(let i=0;i<carte.nuages[0];i++){const z=700+i*carte.nuages[1]+r()*100,sd=i%2?1:-1,X=(z<3000+carte.dz?axe(z):0)+sd*(z<3000+carte.dz?300+r()*420:950+r()*500),h=hauteur(X,z);add(X,Math.min(1750+HN,h+40+r()*130),z,170+r()*200,.5+r()*.3);}
  const g=new THREE.InstancedBufferGeometry(),q=new THREE.PlaneGeometry(2,2);g.index=q.index;g.setAttribute('position',q.attributes.position);const a=new Float32Array(L.length*4),b=new Float32Array(L.length);L.sort((p,q)=>q[2]-p[2]).forEach((l,i)=>{a.set(l.slice(0,4),i*4);b[i]=l[4];});g.setAttribute('inst',new THREE.InstancedBufferAttribute(a,4));g.setAttribute('op',new THREE.InstancedBufferAttribute(b,1));g.instanceCount=L.length;
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:{...U,uN:{value:t}},transparent:true,depthWrite:false,vertexShader:`attribute vec4 inst;attribute float op;varying vec2 vU;varying float vA;varying vec3 vP;uniform float uT;void main(){vec3 c=inst.xyz+vec3(sin(uT*.02+inst.z)*25.,0.,uT*1.2);vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),u=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
    float f=mod(inst.x,2.)>1.?1.:-1.;vec3 w=c+(r*position.x*f+u*position.y*.62)*inst.w;vP=w;vU=position.xy*.5+.5;float d=length(c-cameraPosition);vA=op*smoothstep(inst.w*.25,inst.w*1.5,d);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader:`uniform sampler2D uN;varying vec2 vU;varying float vA;varying vec3 vP;${COMMUN}void main(){vec4 c=texture2D(uN,vU);vec3 l=mix(vec3(.62,.74,.95),vec3(1.5,1.46,1.4),smoothstep(.78,1.,c.r)*(.4+.6*vU.y));gl_FragColor=vec4(brume(l,vP),c.a*vA);${FIN}}`}));m.frustumCulled=false;m.renderOrder=6;scene.add(m);}
// ---------- voûtes : passages sous la roche ----------
export const voutes=[];
// section [x, z, sol, plafond, demi-largeur, demi-largeur du dessus, 17 hauteurs du dessus] interpolée à z
function section(v,z){const n=v.s.length-1,q=cl((z-v.za)/(v.zb-v.za))*n,i=Math.min(n-1,q|0),t=q-i,a=v.s[i],b=v.s[i+1];return a.map((x,k)=>mix(x,b[k],t));}
// hauteur du dessus à l'écart e de l'axe ; étendue de la roche d'un côté : elle s'arrête où la montagne retombe
const dessusV=(S,e)=>{const t=cl(e/S[5]*.5+.5)*16,i=Math.min(15,t|0);return mix(S[6+i],S[7+i],t-i);};
const largeur=(S,sg)=>{const s=sg<0?-1:1;for(let k=1;k<=8;k++)if(S[14+s*k]<S[3]+4)return Math.max(S[4]+10,(k-1)/8*S[5]);return S[5];};
const plafond=(S,H,d)=>S[3]-H+H*(.45+.55*Math.pow(Math.max(0,1-(d/(S[4]+7))**2),.4));
// profondeur sous la roche, en mètres depuis l'entrée la plus proche (0 : dehors)
export function dansVoute(x,y,z){for(const v of voutes)if(z>v.za&&z<v.zb){const S=section(v,z),d=Math.abs(x-S[0])*v.cos(z);if(d<S[4]+7&&y<plafond(S,v.H,d)+3)return Math.max(.1,Math.min(z-v.za,v.zb-z));}return 0;}
function distVoute(p){let m=1e9;for(const v of voutes){const dz=Math.max(v.za-p.z,p.z-v.zb,0);if(dz>40)continue;const S=section(v,p.z),k=v.cos(p.z),e=(p.x-S[0])*k,d=Math.abs(e),L=Math.min(largeur(S,e),S[4]+10+Math.max(0,p.y-S[3]+v.H)/7.5),w=S[4]+6,h=Math.max(dessusV(S,e),S[3]+6)+1;
    let q;if(p.y>h||d>L)q=Math.hypot(Math.max(0,p.y-h),Math.max(0,d-L));else if(d>w)q=w-d-.01;else{const c=plafond(S,v.H,d)-1.6;q=p.y>c?c-p.y:Math.min(c-p.y,w-d);}
    m=Math.min(m,dz>0?Math.hypot(dz,Math.max(0,p.y>h||d>L?q:d>w?0:-q>0?0:Math.min(q,40))):q);}return m;}
function creerVoutes(scene,eau){if(!D.voutes)return;const N=18;
  for(const d of D.voutes){const s=d.s,v={id:d.id,H:d.H,s,za:s[0][1],zb:s[s.length-1][1]};v.cos=z=>{const a=section(v,z-8),b=section(v,z+8),l=b[1]-a[1]||1;return 1/Math.hypot(1,(b[0]-a[0])/l);};voutes.push(v);
    const dessous=[],dessus=[],ao=[];const pt=(S,z,l)=>{const a=section(v,z-8),b=section(v,z+8),dx=(b[0]-a[0])/((b[1]-a[1])||1),k=Math.hypot(1,dx);return[S[0]+l/k,z-l*dx/k];};
    s.forEach((S,i)=>{const z=S[1],pr=Math.min(z-v.za,v.zb-z);for(let j=0;j<=N;j++){const q=j/N*2-1,l=q*(S[4]+7),[x,zz]=pt(S,z,l),b0=plafond(S,d.H,Math.abs(l));let y=b0+fb3(x*.07,i*.30,j*.45)*6+bruit(x*.35,zz*.35,i)*1.3;const st=bruit(x*.21+9,3,zz*.21);y-=Math.max(0,st-.35)*13*sm(10,40,pr)*(1-q*q);y=Math.max(y,b0-1.4-(1-Math.abs(q))*.2);dessous.push([x,y,zz]);ao.push(.55*Math.exp(-pr/24));
      const Lm=largeur(S,q),L=q*Lm,[X,Z]=pt(S,z,L),h=dessusV(S,L);dessus.push([X,Math.max(h+.6+bruit(X*.07,Z*.07,4)*1.5,b0+9+fb3(X*.12,Z*.12,2)*4),Z]);}});
    const faire=(P,ix,vis,A)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P.flat(),3));g.setIndex(ix);g.computeVertexNormals();g.setAttribute('ao',new THREE.Float32BufferAttribute(A||P.map(()=>.8),1));const m=new THREE.Mesh(g,matRoche(true,vis));m.receiveShadow=true;scene.add(m);pont.porte(m);return m;};
    const g1=[],g2=[],K=N+1;for(let i=0;i<s.length-1;i++)for(let j=0;j<N;j++){const a=i*K+j,b=a+K;g1.push(a,a+1,b,a+1,b+1,b);g2.push(a,b,a+1,a+1,b,b+1);}
    faire(dessous,g1,0,ao);faire(dessus,g2,.9);
    // flancs : du bord de la voûte jusqu'au sol, visibles seulement du côté libre
    for(const j of[0,N]){const M=6,P=[],ix=[],sg=j?1:-1;s.forEach((S,i)=>{for(let e=0;e<=M;e++){const a=dessous[i*K+j],b=dessus[i*K+j];let x,y,z;if(e<=2){x=mix(b[0],a[0],e/2*.3);z=mix(b[2],a[2],e/2*.3);y=mix(b[1],a[1],e/2);}else{x=mix(b[0],a[0],.3);z=mix(b[2],a[2],.3);y=mix(a[1],Math.min(a[1]-1,hauteur(x,z)-3),(e-2)/(M-2));}const n=e?fb3(x*.1,y*.1,z*.1)*4:0;P.push([x+n,y,z+n*.5]);}});
      for(let i=0;i<s.length-1;i++)for(let e=0;e<M;e++){const a=i*(M+1)+e,b=a+M+1;if(sg>0)ix.push(a,b,a+1,a+1,b,b+1);else ix.push(a,a+1,b,a+1,b+1,b);}const m=faire(P,ix,.4);m.material.side=THREE.DoubleSide;}
    // les deux façades, bosselées
    for(const[i,sg]of[[0,-1],[s.length-1,1]]){const M=7,P=[],ix=[];for(let e=0;e<=M;e++)for(let j=0;j<=N;j++){const a=dessous[i*K+j],b=dessus[i*K+j],t=e/M,x=mix(a[0],b[0],t),y=mix(a[1],b[1],t),z=mix(a[2],b[2],t)+(e&&e<M?sg*(fb3(x*.08,y*.08,i)*7-1):0);P.push([x,y,z]);}
      for(let e=0;e<M;e++)for(let j=0;j<N;j++){const a=e*K+j,b=a+K;if(sg<0)ix.push(a,b,a+1,a+1,b,b+1);else ix.push(a,a+1,b,a+1,b+1,b);}faire(P,ix,sg<0?.25:1);}
    // cristaux lumineux au pied des parois
    if(d.id!=='C'){const cs=[];let g=77;const r=()=>(g=(g*16807)%2147483647)/2147483647;for(let z=Math.ceil((v.za+18)/16)*16,k=0;z<v.zb-12;z+=16,k++){const S=section(v,z),sd=k%2?1:-1;let l=S[4]*.5;for(;l<S[4]+9;l+=.5){const[x,zz]=pt(S,z,sd*l);if(hauteur(x,zz)>S[2]+7+r()*4)break;}for(let i=0;i<4;i++){const[x,zz]=pt(S,z+(r()-.5)*6,sd*(l-.3));cs.push([x,hauteur(x,zz)-.4,zz,1.4+r()*3.6,-sd*(.5+r()*.5),r()*6]);}}
      const im=new THREE.InstancedMesh(new THREE.ConeGeometry(.28,1,5).translate(0,.5,0),new THREE.MeshBasicMaterial({color:d.id==='G'?new THREE.Color(.10,1.7,2.6):new THREE.Color(5.2,.85,.10)}),cs.length),o=new THREE.Object3D();cs.forEach((c,i)=>{o.position.set(c[0],c[1],c[2]);o.rotation.set((r()-.5)*.6,c[5],-c[4]);o.scale.set(c[3]*.8,c[3]*1.5,c[3]*.8);o.updateMatrix();im.setMatrixAt(i,o.matrix);});im.computeBoundingSphere();scene.add(im);}
    // rideau d'eau devant l'entrée de la grotte
    if(d.id==='G'){const S=s[0],z0=v.za-7,P=[],u=[],pe=[],ix=[],n=14,m=10,bas=S[2]-1;for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){const t=j/m*2-1,l=t*(S[4]+5),[x,z]=pt(S,z0,l),h=dessus.slice(0,K).reduce((m,q)=>Math.abs(q[0]-x)<Math.abs(m[0]-x)?q:m)[1]-1,ht=Math.min(h,S[3]+34+7*Math.sin(j*2.1)),y=mix(ht,bas,i/n);P.push(x,y,z+4-Math.sin(i/n*1.5)*5);u.push(t,(ht-y));pe.push(1);if(i&&j){const a=(i-1)*(m+1)+j-1;ix.push(a,a+1,a+m+1,a+1,a+m+2,a+m+1);}}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setAttribute('pente',new THREE.Float32BufferAttribute(pe,1));g.setIndex(ix);const er=eau.clone();er.uniforms=eau.uniforms;er.defines={RIDEAU:1};const r=new THREE.Mesh(g,er);r.renderOrder=3;scene.add(r);v.rideau=z0;}}}
// ---------- passerelle suspendue en travers de la gorge ----------
function creerPasserelle(scene,z){const c=axe(z),f=hauteur(c,z),h=f+96,bord=s=>{let d=20;while(d<260&&hauteur(c+s*d,z)<h)d+=1;return c+s*d;},x0=bord(-1),x1=bord(1),y=x=>h-9*(1-((x-(x0+x1)/2)/((x1-x0)/2))**2);obstacles.pont={z,y,x0,x1};
  const n=Math.round((x1-x0)/.55),o=new THREE.Object3D(),bois=new THREE.InstancedMesh(new THREE.BoxGeometry(.42,.09,1.9),new THREE.MeshStandardMaterial({color:0x7a5535,roughness:.9}),n);for(let i=0;i<n;i++){const x=mix(x0,x1,(i+.5)/n);o.position.set(x,y(x),z);o.rotation.set((h3(i,1,2)-.5)*.08,(h3(i,3,2)-.5)*.10,Math.atan((y(x+1)-y(x-1))/2));o.updateMatrix();bois.setMatrixAt(i,o.matrix);}bois.computeBoundingSphere();scene.add(bois);
  const mc=new THREE.MeshStandardMaterial({color:0x2c2622,roughness:.8});for(const[dy,dz]of[[0,-.95],[0,.95],[1.15,-1.05],[1.15,1.05]]){const cv=new THREE.CatmullRomCurve3([...Array(17).keys()].map(i=>{const x=mix(x0-3,x1+3,i/16);return new V3(x,y(x)+dy,z+dz);}));scene.add(new THREE.Mesh(new THREE.TubeGeometry(cv,60,.045,5,false),mc));}
  // drapeaux de prière
  const nf=Math.round((x1-x0)/1.6),dr=new THREE.InstancedMesh(new THREE.PlaneGeometry(.55,.62),new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:.9}),nf),K=[0x2f6fd0,0xf2f0ea,0xd23a2a,0x2f9a56,0xf0b92c].map(k=>new THREE.Color(k));for(let i=0;i<nf;i++){const x=mix(x0,x1,(i+.5)/nf);o.position.set(x,y(x)+.80,z-1.08);o.rotation.set(.25+Math.sin(i*2.3)*.35,Math.sin(i*1.7)*.2,0);o.updateMatrix();dr.setMatrixAt(i,o.matrix);dr.setColorAt(i,K[i%5]);}dr.computeBoundingSphere();scene.add(dr);}
