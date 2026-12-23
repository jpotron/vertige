// Le décor : relief, ciel, sapins, eau, nuages, village, rochers à frôler.
import * as THREE from 'three';
const V3=THREE.Vector3,A='./assets/';
export const cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,sm=(a,b,x)=>{const t=cl((x-a)/(b-a));return t*t*(3-2*t);};
// petit bruit 3D (rochers)
const h3=(x,y,z)=>{const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s);};
export function bruit(x,y,z){const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),f=t=>t*t*(3-2*t),u=f(x-X),v=f(y-Y),w=f(z-Z);let r=0;
  for(let i=0;i<8;i++){const a=i&1,b=i>>1&1,c=i>>2;r+=h3(X+a,Y+b,Z+c)*(a?u:1-u)*(b?v:1-v)*(c?w:1-w);}return r*2-1;}
const fb3=(x,y,z)=>bruit(x,y,z)*.55+bruit(x*2.1+5,y*2.1,z*2.1)*.28+bruit(x*4.3,y*4.3+7,z*4.3)*.15;

export const U={uSoleil:{value:new V3(-.42,.8,-.42).normalize()},uT:{value:0},uRelief:{value:null},uMasq:{value:null},uRoche:{value:null},uRocheN:{value:null},uHerbe:{value:null},uNeigeN:{value:null},uCiel:{value:null},uOri:{value:new THREE.Vector2()},uTaille:{value:new THREE.Vector2(1,1)}};
const COMMUN=`
uniform vec3 uSoleil;uniform float uT;
const vec3 cSol=vec3(3.5,3.12,2.62);
vec3 cieL(float ny){return mix(vec3(.30,.33,.33),vec3(.52,.70,1.05),.5+.5*ny);}
vec3 brume(vec3 c,vec3 wp){vec3 v=wp-cameraPosition;float d=length(v);vec3 r=v/d;float H=620.;float x=r.y*d/H;
  float g=abs(x)<.002?1.:(1.-exp(-x))/x;float k=d*(.000046+.00014*exp(-cameraPosition.y/H)*g);float f=1.-exp(-k);
  float s=pow(max(dot(r,uSoleil),0.),5.);return mix(c,mix(vec3(.47,.66,.94),vec3(1.1,.95,.75),s*.6),f);}
`;
const FIN=`
#include <tonemapping_fragment>
#include <colorspace_fragment>
`;
export const terrain={};
const blocs=[];// dessinés du plus proche au plus lointain : ce qui est caché ne coûte presque rien
export function trier(c){for(const b of blocs)b.m.renderOrder=b.o+cl((b.s.center.distanceTo(c)-b.s.radius*.6)/20000,0,.8);}
let D,pos; // données du relief
export function hauteur(x,z){const zr=D.zr,K=D.K;let a=0,b=D.R-1;z=cl(z,D.Z0,D.Z1-1);while(b-a>1){const m=a+b>>1;if(zr[m]<=z)a=m;else b=m;}
  const t=(z-zr[a])/(zr[a+1]-zr[a]);return rang(a,x,K)*(1-t)+rang(a+1,x,K)*t;}
function rang(r,x,K){let i=0,j=K-1;const o=r*K;while(j-i>1){const m=i+j>>1;if(pos[(o+m)*3]<=x)i=m;else j=m;}
  const x0=pos[(o+i)*3],x1=pos[(o+i+1)*3],s=cl((x-x0)/(x1-x0||1));return pos[(o+i)*3+1]*(1-s)+pos[(o+i+1)*3+1]*s;}
const trace=(T,z)=>{const q=cl(z/40,0,T.length-1.001),i=q|0;return mix(T[i],T[i+1],q-i);};
// axes des trois parcours : grand canyon, Vallée blanche, la Faille
export const axe=z=>trace(D.axe,z),axeB=z=>trace(D.axeB,z),axeF=z=>trace(D.axeF,z);

const tex=(u,o={})=>new Promise((ok,ko)=>new THREE.TextureLoader().load(A+u,t=>{t.flipY=false;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=1;if(o.srgb)t.colorSpace=THREE.SRGBColorSpace;if(o.nomip){t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;}ok(t);},undefined,()=>ko(Error('image '+u))));

// ---------- matière du relief (roche, herbe, neige) ----------
const VERT=`
#include <common>
#include <shadowmap_pars_vertex>
varying vec3 vP;
#ifdef OBJET
attribute float ao;varying vec3 vN;varying float vAo;
#endif
void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;
#ifdef OBJET
vN=normalize(mat3(modelMatrix)*normal);vAo=ao;
#endif
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
vDirectionalShadowCoord[0]=directionalShadowMatrix[0]*w;
#endif
gl_Position=projectionMatrix*viewMatrix*w;}`;
const FRAG=`
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
varying vec3 vP;uniform sampler2D uRelief,uMasq,uRoche,uRocheN,uHerbe,uNeigeN;uniform vec2 uOri,uTaille;uniform float uVis;
#ifdef OBJET
varying vec3 vN;varying float vAo;
#endif
${COMMUN}
void main(){
  vec3 w=vP;float dist=length(w-cameraPosition);
#ifdef OBJET
  vec3 n=normalize(vN);float ao=vAo,vis=uVis;vec3 M=vec3(smoothstep(.62,.85,n.y)*smoothstep(1500.,1900.,w.y),smoothstep(.6,.85,n.y)*(1.-smoothstep(1300.,1600.,w.y)),0.);
#else
  vec2 uv=(w.xz-uOri)/uTaille;vec4 R=texture2D(uRelief,uv);vec3 M=texture2D(uMasq,uv).rgb;
  vec2 nn=(R.xy-.502)*2.;vec3 n=normalize(vec3(nn.x,sqrt(max(.01,1.-dot(nn,nn))),nn.y));float ao=R.z,vis=R.w;
#endif
  // roche : projection sur deux faces verticales
  float bw=smoothstep(.3,.7,abs(n.x)/(abs(n.x)+abs(n.z)+1e-3));
  vec2 ua=w.zy/9.,ub=w.xy/9.;
  float loin=smoothstep(60.,900.,dist);float ra=.085,rb=.085;vec3 ta=vec3(0.,0.,1.),tb=ta;
  vec2 ax=dFdx(ua),ay=dFdy(ua),bx=dFdx(ub),by=dFdy(ub);bool pres=dist<900.;
  if(pres&&bw>.02){ra=textureGrad(uRoche,ua,ax,ay).g;ta=textureGrad(uRocheN,ua,ax,ay).xyz*2.-1.;}
  if(pres&&bw<.98){rb=textureGrad(uRoche,ub,bx,by).g;tb=textureGrad(uRocheN,ub,bx,by).xyz*2.-1.;}
  float s=(w.x+w.z)*.7;
  float gr=texture2D(uRoche,vec2(s,w.y)/83.).g;
  float strat=texture2D(uRoche,vec2(s*.0016,w.y*.011+s*.0006)).g;
  float coul=texture2D(uRoche,vec2(s*.021,w.y*.0014)).g;
  const float MO=.085;float det=mix(rb,ra,bw)/MO;gr/=MO;strat/=MO;coul/=MO;det=min(det,2.6);gr=min(gr,2.2);
  vec3 h1=texture2D(uHerbe,w.xz/10.).rgb,h2=texture2D(uHerbe,w.zx/97.).rgb;h1=mix(h1,texture2D(uHerbe,w.xz/10.,5.).rgb,smoothstep(40.,420.,dist)*.9);float hl=dot(h1,vec3(.4,.5,.1));
  det=mix(det,1.,loin*.7);
  vec3 roc=mix(vec3(.150,.147,.145),vec3(.265,.225,.180),smoothstep(.55,1.7,strat));
  roc*=(.50+.50*det)*(.50+.50*gr)*mix(.55,1.15,smoothstep(.45,1.35,coul));
  float plat=smoothstep(.72,.9,n.y);roc=mix(roc,vec3(.19,.18,.165)*(hl/.13),plat*.7);
  // relief fin
    vec2 tg=texture2D(uRocheN,vec2(s,w.y)/47.).xy*2.-1.;
  vec3 bump=(vec3(0.,ta.y,ta.x)*bw+vec3(tb.x,tb.y,0.)*(1.-bw))*(1.1-.8*loin)+vec3(tg.x*.8,tg.y,tg.x*.8)*.9;
  // végétation et neige, limites découpées par la texture
  float vg=smoothstep(.34,.62,M.g+(hl-.17)*1.4),sn=smoothstep(.36,.6,M.r+(gr-1.)*.16+(det-1.)*.06);
  vec3 her=h1*mix(vec3(1.),h2/vec3(.17,.12,.03),.45)*vec3(.62,1.02,.95);her=mix(her,vec3(.085,.15,.03)*(hl/.16),.45);
  her=mix(her,vec3(.022,.046,.017)*(.6+.8*gr),smoothstep(.15,.8,M.b)*mix(.72,1.,loin));
  vec3 c=mix(roc,her,vg);vec3 sb=texture2D(uNeigeN,w.xz/6.).xyz*2.-1.;
  c=mix(c,vec3(.50,.56,.66)*(.86+.09*min(gr,1.6)+.05*min(det,1.6)),sn);
  vec3 nb=mix(bump*(1.-.75*plat),vec3(ta.x,0.,tb.y)*.35*(1.-loin),vg);nb=mix(nb,vec3(sb.x,0.,sb.y)*.45*(1.-loin)+bump*.12,sn);
  n=normalize(n+nb*.85);
  float ombre=1.;
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
  ombre=getShadowMask();
#endif
  float nl=max(dot(n,uSoleil),0.);
  vec3 lum=cSol*nl*vis*ombre+cieL(n.y)*(.32+.68*ao)*1.8+vec3(.42,.36,.28)*(1.-n.y*.5)*(.35+.65*ao)*.62;
  lum+=sn*vec3(.05,.09,.16)*ao;
  c*=lum*.62;
  gl_FragColor=vec4(brume(c,w),1.);${FIN}}`;
export function matRoche(objet,vis=1){const m=new THREE.ShaderMaterial({vertexShader:VERT,fragmentShader:FRAG,lights:true,uniforms:{...THREE.UniformsUtils.clone(THREE.UniformsLib.lights),...U,uVis:{value:vis}},defines:objet?{OBJET:1}:{}});return m;}

function objetRoche(g,f){ // déplace les sommets et calcule normales + occlusion simple
  const p=g.attributes.position;const v=new V3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);f(v);p.setXYZ(i,v.x,v.y,v.z);}g.computeVertexNormals();
  const n=g.attributes.normal,a=new Float32Array(p.count);for(let i=0;i<p.count;i++)a[i]=.55+.45*cl(.5+.5*n.getY(i)+.25);g.setAttribute('ao',new THREE.BufferAttribute(a,1));return g;}

export async function creerMonde(scene,renderer,prog){
  const n=11;let k=0;const p=x=>x.then(v=>{prog(++k/n);return v;});
  const [dj,bin,relief,masq,roche,rocheN,herbe,neigeN,ciel,sapin]=await Promise.all([p(fetch(A+'terrain.json').then(r=>r.json())),p(fetch(A+'terrain.bin').then(r=>{if(!r.ok)throw Error('terrain');return r.arrayBuffer();})),
    p(tex('relief.jpg',{nomip:1,an:1})),p(tex('masques.jpg')),p(tex('roche.jpg',{srgb:1})),p(tex('roche-n.jpg')),p(tex('herbe.jpg',{srgb:1})),p(tex('neige-n.jpg')),p(tex('ciel.jpg',{srgb:1,nomip:1,an:1})),p(tex('sapin.png',{srgb:1}))]);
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
    const m=new THREE.Mesh(g,mt);m.receiveShadow=true;m.matrixAutoUpdate=false;scene.add(m);blocs.push({m,s:g.boundingSphere,o:.1});}
  creerCiel(scene);creerLointain(scene);creerSapins(scene,new Uint16Array(bin,R*K*4),sapin);creerEau(scene);creerRochers(scene);creerVallee(scene);creerNuages(scene);
  // reflets pour le casque et les tissus
  const c=document.createElement('canvas');c.width=512;c.height=256;const x=c.getContext('2d');x.fillStyle='#5f6d5c';x.fillRect(0,0,512,256);x.drawImage(ciel.image,0,0,512,144);const e=new THREE.CanvasTexture(c);e.mapping=THREE.EquirectangularReflectionMapping;e.colorSpace=THREE.SRGBColorSpace;
  const pm=new THREE.PMREMGenerator(renderer);scene.environment=pm.fromEquirectangular(e).texture;scene.environmentIntensity=.75;pm.dispose();prog(1);
}
const CIEL=`uniform sampler2D uCiel;vec3 ciel(vec3 d){float u=(atan(d.z,d.x)-atan(uSoleil.z,uSoleil.x))/6.28318+.595;float v=acos(clamp(d.y,-1.,1.))/3.14159;
  vec3 c=texture2D(uCiel,vec2(u,min(v,.497)/.5625)).rgb;c=pow(c,vec3(.9))*1.12;return mix(c,vec3(.42,.58,.80),smoothstep(.10,-.02,d.y));}`;
function creerCiel(scene){const m=new THREE.Mesh(new THREE.SphereGeometry(1,32,20),new THREE.ShaderMaterial({uniforms:U,side:THREE.BackSide,depthWrite:false,depthTest:true,toneMapped:false,
  vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
  fragmentShader:`varying vec3 d;${COMMUN}${CIEL}void main(){gl_FragColor=vec4(ciel(normalize(d)),1.);\n#include <colorspace_fragment>\n}`}));m.frustumCulled=false;m.renderOrder=5;scene.add(m);}
// chaînes de montagnes à l'horizon
function creerLointain(scene){const N=300,M=9,p=[],ix=[];for(let j=0;j<M;j++)for(let i=0;i<=N;i++){const a=i/N*6.28318,r=7600+j*1150,x=Math.cos(a)*r*.95,z=3200+Math.sin(a)*r;
    let h=0,am=1,f=1/2600;for(let o=0;o<5;o++){h+=(1-Math.abs(bruit(Math.cos(a)*r*f+7*o,o*3.1,Math.sin(a)*r*f)))**2*am;am*=.5;f*=2.1;}p.push(x,j===0?-200:500+h*1050*(1-.035*j),z);if(j<M-1&&i<N){const q=j*(N+1)+i;ix.push(q,q+1,q+N+1,q+1,q+N+2,q+N+1);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:U,side:THREE.DoubleSide,vertexShader:'varying vec3 vP,vN;void main(){vP=position;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 vP,vN;${COMMUN}void main(){vec3 n=normalize(vN);if(n.y<0.)n=-n;float s=smoothstep(1750.,2500.,vP.y+n.y*700.-300.);vec3 c=mix(vec3(.15,.16,.15),vec3(.42,.47,.55),s)*(cSol*max(dot(n,uSoleil),0.)+cieL(n.y))*.6;gl_FragColor=vec4(brume(c,vP),1.);${FIN}}`}));m.frustumCulled=false;scene.add(m);}
// ---------- sapins : images de vrais arbres 3D vues sous 4 angles ----------
const grille=new Map();const CL=(x,z)=>(Math.floor(x/16)+2000)*5000+Math.floor(z/16)+500;
export function arbreTouche(x,y,z,r){const a=Math.floor(x/16),b=Math.floor(z/16);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const l=grille.get((a+i+2000)*5000+b+j+500);if(l)for(const t of l){const h=(y-t[1])/t[3];if(h>1||h<0)continue;const rr=r+t[3]*.16*(1-h);if((x-t[0])**2+(z-t[2])**2<rr*rr)return true;}}return false;}
function creerSapins(scene,b,t){t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.premultiplyAlpha=true;t.needsUpdate=true;const n=D.arbres,all=new Float32Array(n*4);
  for(let i=0;i<n;i++){const a=[D.X0+b[i*4]/65535*(D.X1-D.X0),b[i*4+1]/65535*D.YMAX,D.Z0+b[i*4+2]/65535*(D.Z1-D.Z0),b[i*4+3]/1000];all.set(a,i*4);const k=CL(a[0],a[2]);if(!grille.has(k))grille.set(k,[]);grille.get(k).push(a);}
  const m=new THREE.ShaderMaterial({uniforms:{...U,uS:{value:t}},alphaToCoverage:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.ZeroFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,vertexShader:`attribute vec4 inst;varying vec2 vU;varying vec3 vP,vL;varying float vF,vR,vN;uniform vec3 uSoleil;uniform sampler2D uRelief;uniform vec2 uOri,uTaille;
    void main(){vec3 c=inst.xyz+vec3(0.,inst.w*.5,0.);vec3 k=normalize(cameraPosition-c);vec3 r=cross(vec3(0.,1.,0.),k);float l=length(r);vec3 cr=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);r=normalize(mix(cr,r/max(l,1e-3),smoothstep(.02,.12,l)));vec3 u=normalize(cross(k,r));
    float h=fract(sin(dot(inst.xz,vec2(12.9,78.2)))*43758.5);vec2 q=position.xy;vec3 w=c+(r*q.x*(h>.5?1.:-1.)+u*q.y)*inst.w*.515+k*inst.w*.08;
    vU=q*.5+.5;vR=h;vN=(1.-smoothstep(-620.,-200.,inst.x))*smoothstep(-3700.,-3000.,inst.x)*smoothstep(820.,1150.,inst.z)*(1.-smoothstep(3500.,4300.,inst.z));vF=clamp(degrees(asin(clamp(k.y,-1.,1.)))/30.,0.,2.95);vP=w;
    vec4 R=textureLod(uRelief,(inst.xz-uOri)/uTaille,1.);vec3 nn=normalize(r*q.x*.75+u*q.y*.55+k*.55+vec3(0.,.25,0.));vL=vec3(max(dot(nn,uSoleil)*.75+.25,0.)*R.w,mix(R.z,1.,.25)*(.62+.38*q.y),0.);
    gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader:`uniform sampler2D uS;varying vec2 vU;varying vec3 vP,vL;varying float vF,vR,vN;${COMMUN}
    vec4 s(float f){return texture2D(uS,vec2((f+clamp(vU.x,.004,.996))*.25,(floor(fract(vR*7.)*2.)+1.-clamp(vU.y,.006,.994))*.5));}
    void main(){float i=floor(vF),q=smoothstep(.3,.7,vF-i);vec4 c=mix(s(i),s(i+1.),q);float a=c.a;a=(a-.38)/max(fwidth(a),.02)+.5;if(a<.15)discard;
    vec3 b=c.rgb/pow(max(c.a,.22),1.06);b*=mix(vec3(.55,.80,.62),vec3(.95,1.02,.62),vR*vR)*1.75;b=mix(b,vec3(.75,.8,.86),max(smoothstep(1420.,1650.,vP.y)*.45,vN*.8)*vU.y);
    vec3 l=cSol*vL.x+cieL(.5)*vL.y*2.1;gl_FragColor=vec4(brume(b*l*.68,vP),clamp(a,0.,1.));${FIN}}`});
  const q=new THREE.PlaneGeometry(2,2),P=520;for(let o=0;o<n;o+=P){const c=Math.min(P,n-o),g=new THREE.InstancedBufferGeometry();g.index=q.index;g.setAttribute('position',q.attributes.position);g.setAttribute('inst',new THREE.InstancedBufferAttribute(all.subarray(o*4,(o+c)*4),4));g.instanceCount=c;
    const bx=new THREE.Box3(),v=new V3();for(let i=o;i<o+c;i++)bx.expandByPoint(v.fromArray(all,i*4));g.boundingSphere=bx.getBoundingSphere(new THREE.Sphere());g.boundingSphere.radius+=30;const me=new THREE.Mesh(g,m);scene.add(me);blocs.push({m:me,s:g.boundingSphere,o:2});}}
// ---------- eau ----------
function creerEau(scene){
  const ruban=(pts,larg,cascade)=>{const p=[],u=[],s=[],ix=[];let L=0;const C=4;for(let i=0;i<pts.length;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],q=pts[i];let dx=b[0]-a[0],dz=b[2]-a[2];const dh=Math.hypot(dx,dz)||1,pe=Math.abs(b[1]-a[1])/dh;dx/=dh;dz/=dh;if(i)L+=Math.hypot(q[0]-pts[i-1][0],q[1]-pts[i-1][1],q[2]-pts[i-1][2]);const w=larg(q,i/pts.length)*1.35;
      for(let c=0;c<=C;c++){const t=(c/C-.5)*2,x=q[0]-dz*t*w,z=q[2]+dx*t*w;const y=Math.max(q[1],cascade?hauteur(x,z):Math.min(q[1]+2.2,hauteur(x,z)-.15));p.push(x+(cascade?dx*1.6*Math.min(1,pe):0),y+(cascade?1.2:.55),z+(pe>1?1.5:0));u.push(t,L);s.push(cl(pe*1.6));}
      if(i)for(let c=0;c<C;c++){const o=(i-1)*(C+1)+c;ix.push(o,o+1,o+C+1,o+1,o+C+2,o+C+1);}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setAttribute('pente',new THREE.Float32BufferAttribute(s,1));g.setIndex(ix);return g;};
  const m=new THREE.ShaderMaterial({uniforms:U,transparent:true,side:THREE.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,vertexShader:'attribute float pente;varying vec2 vU;varying vec3 vP;varying float vS;void main(){vU=uv;vP=position;vS=pente;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 vU;varying vec3 vP;varying float vS;uniform sampler2D uNeigeN,uRoche;${COMMUN}void main(){float v=mix(5.,26.,vS);
      float a=texture2D(uRoche,vec2(vU.x*.35+vU.y*.004,(vU.y-uT*v)*.022)).g/.085,b=texture2D(uRoche,vec2(vU.x*.8+.3,(vU.y-uT*v*1.4)*.05)).g/.085,bd=texture2D(uRoche,vec2(vU.y*.013,vU.x*.02)).g/.085;float e=a*b;
      float f=smoothstep(mix(1.5,.35,vS),mix(2.2,1.3,vS),e);vec3 c=mix(vec3(.035,.13,.14),vec3(.62,.70,.74),f*.9+vS*.1)*1.25;float al=(1.-smoothstep(.45,.95,abs(vU.x)+(bd-1.)*.30+(b-1.)*.08))*mix(.9,.35+.65*f,vS);gl_FragColor=vec4(brume(c,vP),al);${FIN}}`});
  const e=[];D.torrents.forEach((T,nT)=>{const tr=[];for(let i=0;i<T.length-1;i++){const a=T[i],b=T[i+1],n=Math.max(1,Math.round((b[2]-a[2])/4));for(let k=0;k<n;k++){const t=k/n,x=mix(a[0],b[0],t),z=mix(a[2],b[2],t);tr.push([x,Math.max(hauteur(x,z),hauteur(x-2,z)-.5,hauteur(x+2,z)-.5),z]);}}
  e.push(new THREE.Mesh(ruban(tr,q=>mix(4.2,9,sm(2700,3400,q[2]))*(nT?mix(.12,1,sm(980,1120,q[2])):mix(.12,1,sm(300,440,q[2])))),m));});
  for(const c of D.cascades)e.push(new THREE.Mesh(ruban(c.filter((q,i)=>1),(q,t)=>5+7*t,1),m));
  e.forEach(x=>{x.renderOrder=3;scene.add(x);});
  const g=new THREE.CircleGeometry(1,64);g.rotateX(-Math.PI/2);const ml=new THREE.ShaderMaterial({uniforms:U,transparent:true,vertexShader:'varying vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:`varying vec3 vP;uniform sampler2D uNeigeN;${COMMUN}${CIEL}void main(){vec3 k=normalize(vP-cameraPosition);float d=length(vP-cameraPosition);vec2 a=texture2D(uNeigeN,vP.xz/60.+uT*.012).xy+texture2D(uNeigeN,vP.zx/23.-uT*.02).xy-1.;vec3 n=normalize(vec3(a.x,9.+d*.004,a.y));vec3 r=reflect(k,n);r.y=abs(r.y);float f=.03+.97*pow(1.-max(dot(-k,n),0.),5.);vec3 c=mix(vec3(.02,.17,.20),ciel(r)*1.0,f);c+=vec3(2.,1.8,1.4)*pow(max(dot(r,uSoleil),0.),220.);gl_FragColor=vec4(brume(c,vP),.96);${FIN}}`});
  for(const l of D.lacs){const lac=new THREE.Mesh(g,ml);lac.position.set(l.x,l.y+.6,l.z);lac.scale.set(l.rx*1.35,1,l.rz*1.35);lac.renderOrder=3;scene.add(lac);}}
// ---------- rochers : plongeoir, aiguilles, arche ----------
export const obstacles={aiguilles:[],arche:[],archeZ:1985};
export const DEPART=new V3(0,0,6.1);
function creerRochers(scene){const mr=(v)=>matRoche(true,v);
  // le plongeoir de pierre au-dessus du vide
  const top=hauteur(0,-7)+.25;const g=objetRoche(new THREE.BoxGeometry(4.6,3.4,17,26,18,80),v=>{const t=(v.z+8.5)/17;const e=mix(1,.52,sm(.25,1,t));v.x*=e*(1+.0*t);v.y=v.y>0?v.y:v.y*mix(1.5,.42,sm(.1,1,t));
      const b=fb3(v.x*.55+3,v.y*.6,v.z*.45),c=fb3(v.x*1.7,v.y*1.7,v.z*1.5);const h=mix(1,.12,sm(-.2,1.7,v.y)),k=mix(1,.45,sm(.6,1.7,v.y));v.x+=(b*1.1+c*.4)*k;v.y+=(b*1.3+c*.4)*h;v.z+=(b*.8+c*.3)*k*mix(.5,1,sm(.8,1,t));});
  const l=new THREE.Mesh(g,mr(1));l.position.set(0,top-1.7,0);l.receiveShadow=true;scene.add(l);
  // cherche le bord réel du rocher : les orteils dépassent au-dessus du vide
  {l.updateMatrixWorld(true);const rc=new THREE.Raycaster(),bas=new V3(0,-1,0),o=new V3();const sol=z=>{let m=1e9;for(const x of[-.14,.14]){rc.set(o.set(x,top+3,z),bas);const h=rc.intersectObject(l,false)[0];m=Math.min(m,h?h.point.y:-1e9);}return m;};
    let z=5,y=sol(5);for(let k=5;k<11;k+=.06){const h=sol(k);if(h<y-.16||h<top-.8)break;z=k;y=h;}DEPART.z=z-.10;DEPART.y=sol(z-.10)+.02;}
  for(const[x,z,s]of[[-3.4,-4,1.1],[3.6,-6,1.5],[-5.5,-9,2.2],[2.9,-1.5,.6],[7,-3,1.8],[-8,-2,1.4]]){const b=new THREE.Mesh(objetRoche(new THREE.IcosahedronGeometry(1,4),v=>{const k=1+fb3(v.x*1.3+x,v.y*1.3,v.z*1.3+z)*.6;v.multiplyScalar(k*s);v.y*=.75;}),mr(1));b.position.set(x,hauteur(x,z)+s*.15,z);b.receiveShadow=true;scene.add(b);}
  // aiguilles dans le canyon : [z, décalage, hauteur, rayon]
  for(const[z,d,h,r,ax=axe]of[[660,-34,165,17],[1010,26,140,14],[1235,-30,120,13],[1735,24,150,15],[2330,-16,120,11],[2620,-36,130,14],[1290,30,140,13,axeB],[1690,-26,130,12,axeB],[2010,34,110,12,axeB]]){const x=ax(z)+d,y=hauteur(x,z)-12;const f=new THREE.CylinderGeometry(.16,1,1,26,44,false);
    objetRoche(f,v=>{const t=v.y+.5;const a=1+.35*fb3(v.x*2+z,t*7,v.z*2)+.18*bruit(v.x*3,t*22,v.z*3+z);const e=(1-.35*t*t)*a*(.75+.5*(1-t));v.x*=r*e;v.z*=r*e;v.y=t*(h+12)+fb3(v.x*.2,z,v.z*.2)*3*t;});const m=new THREE.Mesh(f,mr(.75));m.position.set(x,y,z);m.receiveShadow=true;f.computeBoundingSphere();scene.add(m);obstacles.aiguilles.push({x,z,y0:y,h:h+12,r});}
  // arche naturelle
  const z=obstacles.archeZ,c=axe(z),f=hauteur(c,z);// les pieds de l'arche s'enfoncent dans les deux parois
  const pied=s=>{let d=40;while(d<220&&hauteur(c+s*d,z+s*d*.12)<f+74)d+=3;return d+16;};const g0=pied(-1),d0=pied(1);const cv=new THREE.CatmullRomCurve3([[-g0,52],[-g0*.72,94],[-g0*.38,132],[0,146],[d0*.38,131],[d0*.72,93],[d0,50]].map(q=>new V3(c+q[0],f+q[1],z+q[0]*.12)));obstacles.archeX=c;obstacles.archeY=f+130;
  const ag=new THREE.TubeGeometry(cv,110,1,22,false),pp=ag.attributes.position,q=new V3(),o=new V3();const S=23;for(let i=0;i<pp.count;i++){const s=Math.floor(i/S)/110;cv.getPointAt(s,o);q.fromBufferAttribute(pp,i).sub(o);const k=(13+9*Math.pow(Math.abs(s-.5)*2,2))*(1+.42*fb3(q.x*.9+s*9,q.y*.9,q.z*.9)+.2*fb3(q.x*2+s*40,q.y*2,q.z*2+s*30));q.x*=k;q.z*=k*1.15;q.y*=k*.85;q.add(o);pp.setXYZ(i,q.x,q.y,q.z);}
  objetRoche(ag,()=>{});const am=new THREE.Mesh(ag,mr(.85));am.receiveShadow=true;scene.add(am);for(let i=0;i<=40;i++){const s=i/40;cv.getPointAt(s,o);obstacles.arche.push([o.x,o.y,o.z,12+9*Math.pow(Math.abs(s-.5)*2,2)]);}}
// distance au rocher le plus proche (aiguilles, arche)
export function distRochers(p){let d=1e9;for(const a of obstacles.aiguilles){const t=cl((p.y-a.y0)/a.h),r=a.r*(1-.35*t*t)*(.75+.5*(1-t))*mix(1,.16,t),h=Math.hypot(p.x-a.x,p.z-a.z)-r,v=p.y-a.y0-a.h;d=Math.min(d,v>0?Math.hypot(Math.max(h,0),v):h);}
  if(Math.abs(p.z-obstacles.archeZ)<80)for(const a of obstacles.arche)d=Math.min(d,Math.hypot(p.x-a[0],p.y-a[1],p.z-a[2])-a[3]);return d;}
// ---------- vallée : cible, chalets, manche à air ----------
export const manches=[];
function creerVallee(scene){const S=512,k=document.createElement('canvas');k.width=k.height=S;const x=k.getContext('2d');x.translate(S/2,S/2);for(const[r,f]of[[250,'#ffffff'],[222,'#ff5a1f'],[170,'#ffffff'],[118,'#ff5a1f'],[66,'#ffffff'],[26,'#14202b']]){x.beginPath();x.arc(0,0,r,0,7);x.fillStyle=f;x.fill();}
  const t=new THREE.CanvasTexture(k);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;const mc=new THREE.MeshLambertMaterial({map:t,transparent:true,opacity:.93,polygonOffset:true,polygonOffsetFactor:-2});for(const c of D.cibles){const g=new THREE.RingGeometry(.01,18,48,10);g.rotateX(-Math.PI/2);const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,hauteur(c.x+p.getX(i),c.z+p.getZ(i))+.22);
  const m=new THREE.Mesh(g,mc);m.position.set(c.x,0,c.z);m.receiveShadow=true;scene.add(m);}
  // chalets
  const fc=document.createElement('canvas');fc.width=256;fc.height=128;const y=fc.getContext('2d');y.fillStyle='#d9d2c4';y.fillRect(0,84,256,44);y.fillStyle='#6b4327';y.fillRect(0,0,256,84);for(let i=0;i<84;i+=7){y.fillStyle=i%14?'#5c3820':'#754c2d';y.fillRect(0,i,256,5);}for(let i=0;i<4;i++)for(const[a,b]of[[22,22],[92,16]]){y.fillStyle='#e9e2d2';y.fillRect(16+i*62,a-3,30,b+6);y.fillStyle='#1c2a35';y.fillRect(19+i*62,a,24,b);y.fillStyle='#a33a22';if(a<50){y.fillRect(9+i*62,a-3,7,b+6);y.fillRect(46+i*62,a-3,7,b+6);}}
  const ft=new THREE.CanvasTexture(fc);ft.colorSpace=THREE.SRGBColorSpace;const L=[[-150,3585],[-185,3610],[-212,3572],[-250,3600],[-172,3660],[-228,3655],[-275,3645],[-140,3705],[-200,3712],[-262,3700],[-320,3610],[90,3640],[120,3700],[-340,3480],[-1560,2330],[-1535,2375],[-1500,2320],[-1545,2430],[-1490,2400],[-1860,2380],[-1890,2440]];
  const bg=new THREE.BoxGeometry(11,6.5,9);bg.translate(0,3.25,0);const rg=new THREE.BufferGeometry(),a=6.9,h0=5.9,h1=10.2,zz=6.2;
  rg.setAttribute('position',new THREE.Float32BufferAttribute([-a,h0,-zz,-a,h0,zz,0,h1,zz,-a,h0,-zz,0,h1,zz,0,h1,-zz, a,h0,zz,a,h0,-zz,0,h1,-zz,a,h0,zz,0,h1,-zz,0,h1,zz, -5.5,6.4,4.5,5.5,6.4,4.5,0,h1-.3,4.5, 5.5,6.4,-4.5,-5.5,6.4,-4.5,0,h1-.3,-4.5],3));rg.computeVertexNormals();
  const im=new THREE.InstancedMesh(bg,new THREE.MeshLambertMaterial({map:ft}),L.length),ir=new THREE.InstancedMesh(rg,new THREE.MeshLambertMaterial({color:0x4a3a33,side:THREE.DoubleSide}),L.length);const o=new THREE.Object3D();
  L.forEach(([X,Z],i)=>{o.position.set(X,hauteur(X,Z)-.4,Z);o.rotation.y=Math.sin(i*5.3)*.5+(i%3?0:1.4);const s=.9+.35*Math.abs(Math.sin(i*2.1));o.scale.set(s,s,s);o.updateMatrix();im.setMatrixAt(i,o.matrix);ir.setMatrixAt(i,o.matrix);});scene.add(im,ir);im.computeBoundingSphere();ir.computeBoundingSphere();
  // manche à air
  for(const c of D.cibles){const manche=new THREE.Group();const mat=new THREE.Mesh(new THREE.CylinderGeometry(.06,.08,7),new THREE.MeshLambertMaterial({color:0xeeeeee}));mat.position.y=3.5;const s=new THREE.Mesh(new THREE.CylinderGeometry(.2,.5,3.4,12,5,true).rotateZ(Math.PI/2).translate(1.7,0,0),new THREE.MeshLambertMaterial({color:0xff5a1f,side:THREE.DoubleSide}));s.position.y=6.9;manche.add(mat,s);manche.sac=s;manche.position.set(c.x+30,hauteur(c.x+30,c.z+6),c.z+6);scene.add(manche);manches.push(manche);}}
// ---------- nuages accrochés aux parois ----------
function creerNuages(scene){const S=256,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d');let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<210;i++){const a=r()*6.283,d=Math.pow(r(),.7)*78,X=128+Math.cos(a)*d*1.15,Y=132+Math.sin(a)*d*.55,R=14+r()*34*(1-d/110);const g=x.createRadialGradient(X,Y,0,X,Y,R);const v=205+(50*cl((150-Y)/70))|0;g.addColorStop(0,`rgba(${v},${v},${v},.16)`);g.addColorStop(1,`rgba(${v},${v},${v},0)`);x.fillStyle=g;x.fillRect(0,0,S,S);}
  const t=new THREE.CanvasTexture(c);const L=[];const add=(X,Y,Z,s,a)=>L.push([X,Y,Z,s,a]);
  add(-230,1610,420,170,.6);add(190,1660,330,150,.55);add(40,1560,560,190,.38);add(-420,1760,250,230,.7);add(420,1800,380,240,.7);
  for(let i=0;i<20;i++){const z=700+i*230+r()*100,sd=i%2?1:-1,X=(z<3000?axe(z):0)+sd*(z<3000?300+r()*420:950+r()*500),h=hauteur(X,z);add(X,Math.min(1750,h+40+r()*130),z,170+r()*200,.5+r()*.3);}
  const g=new THREE.InstancedBufferGeometry(),q=new THREE.PlaneGeometry(2,2);g.index=q.index;g.setAttribute('position',q.attributes.position);const a=new Float32Array(L.length*4),b=new Float32Array(L.length);L.sort((p,q)=>q[2]-p[2]).forEach((l,i)=>{a.set(l.slice(0,4),i*4);b[i]=l[4];});g.setAttribute('inst',new THREE.InstancedBufferAttribute(a,4));g.setAttribute('op',new THREE.InstancedBufferAttribute(b,1));g.instanceCount=L.length;
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:{...U,uN:{value:t}},transparent:true,depthWrite:false,vertexShader:`attribute vec4 inst;attribute float op;varying vec2 vU;varying float vA;varying vec3 vP;uniform float uT;void main(){vec3 c=inst.xyz+vec3(sin(uT*.02+inst.z)*25.,0.,uT*1.2);vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),u=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
    float f=mod(inst.x,2.)>1.?1.:-1.;vec3 w=c+(r*position.x*f+u*position.y*.62)*inst.w;vP=w;vU=position.xy*.5+.5;float d=length(c-cameraPosition);vA=op*smoothstep(inst.w*.25,inst.w*1.5,d);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader:`uniform sampler2D uN;varying vec2 vU;varying float vA;varying vec3 vP;${COMMUN}void main(){vec4 c=texture2D(uN,vU);vec3 l=mix(vec3(.62,.74,.95),vec3(1.5,1.46,1.4),smoothstep(.78,1.,c.r)*(.4+.6*vU.y));gl_FragColor=vec4(brume(l,vP),c.a*vA);${FIN}}`}));m.frustumCulled=false;m.renderOrder=6;scene.add(m);}
