// Le sauteur : corps animé, combinaison ailée (tissu entre les membres), casque, sac et parachute.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/GLTFLoader.js';
import {cl,mix,sm} from './monde.js';
const V3=THREE.Vector3,Q=THREE.Quaternion;const v=(x,y,z)=>new V3(x,y,z);
const ORANGE={hex:0xff5a1f,css:'#ff5a1f'};export const BLEU={hex:0x1673ff,css:'#1673ff'};
function toile(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;}
// tissu technique : plis, coutures et trame, calculés dans la pose de repos
function tissuDetail(m,P){m.onBeforeCompile=s=>{for(const k in P)s.uniforms['z'+k]={value:P[k]};s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vRep;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRep=position;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vRep;uniform vec3 zep,zco,zpo,zge,zpi,zcou,zteinte;
float hs(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float br(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}
float plis(vec3 p){float a=br(p*vec3(9.,26.,9.)),b=br(p*vec3(31.,64.,31.)+7.);return (1.-abs(a*2.-1.))*.0085+b*.0022;}`)
  .replace('#include <color_fragment>',`#include <color_fragment>\n{vec3 z=vRep;float ax=abs(z.x),px=max(fwidth(z.y)+fwidth(z.x),.0008)*.7;
 #define ZO(v,s) smoothstep(-px,px,(s)-(v))
 vec3 cO=zteinte;const vec3 cB=vec3(.86,.84,.79),cN=vec3(.0085,.0105,.0135),cM=vec3(.010,.032,.075);vec3 k=cO;
 float bras=ZO(zep.x*1.02,ax)*ZO(zep.y-.22,z.y),torse=(1.-bras)*ZO(zge.y+.42,z.y);
 // buste : empiècement marine aux épaules, bande blanche devant ; bras : manche blanche, liseré, gant
 float em=zcou.y-.115+.22*ax*step(0.,-z.z)+.10*ax;k=mix(k,cM,(torse+bras*(1.-ZO(zep.x+.10,ax)))*ZO(em,z.y));k=mix(k,cB,(torse+bras*(1.-ZO(zep.x+.10,ax)))*ZO(em-.012,z.y)*(1.-ZO(em,z.y)));
 k=mix(k,cB,torse*(1.-ZO(.035,ax))*step(0.,z.z)*(1.-ZO(em-.012,z.y)));
 k=mix(k,cB,bras*ZO(zco.x-.03,ax));k=mix(k,cN,bras*ZO(zco.x-.042,ax)*(1.-ZO(zco.x-.03,ax)));k=mix(k,cM,bras*ZO(zpo.x-.07,ax)*(1.-ZO(zpo.x-.055,ax)));k=mix(k,cN,bras*ZO(zpo.x-.035,ax));
 // jambes : genouillère, guêtre blanche, botte ; sangles du harnais
 float ja=1.-ZO(zge.y+.42,z.y),g=zge.y-.03;k=mix(k,cB,ja*(1.-ZO(g,z.y)));k=mix(k,cN,ja*ZO(g,z.y)*(1.-ZO(g+.013,z.y)));k=mix(k,cM,ja*step(0.,z.z)*ZO(g+.03,z.y)*(1.-ZO(g+.15-1.8*(ax-zge.x)*(ax-zge.x)*20.,z.y)));k=mix(k,cN,ja*(1.-ZO(zpi.y+.20,z.y)));k=mix(k,cO,ja*ZO(zpi.y+.155,z.y)*(1.-ZO(zpi.y+.165,z.y)));
 k=mix(k,cN,ZO(zge.y+.30+.55*(ax-.10),z.y)*(1.-ZO(zge.y+.338+.55*(ax-.10),z.y))*(1.-bras));k=mix(k,cN,(1.-bras)*ZO(zge.y+.455,z.y)*(1.-ZO(zge.y+.50,z.y)));
 k=mix(k,cN,(1.-bras)*ZO(zcou.y-.015,z.y));diffuseColor.rgb=k;}
{float a=br(vRep*22.);diffuseColor.rgb*=.80+.34*a;vec3 q=abs(fract(vRep*150.)-.5);float tr=smoothstep(.44,.5,max(q.x,q.y));diffuseColor.rgb*=1.-.13*tr*(1.-smoothstep(1.5,5.,length(vViewPosition)));}`)
  .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n{vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);float h=plis(vRep),hx=dFdx(h),hy=dFdy(h);vec3 r1=cross(dy,normal),r2=cross(normal,dx);float dt=dot(dx,r1);normal=normalize(abs(dt)*normal-sign(dt)*(hx*r1+hy*r2)*(1.-smoothstep(3.,8.,length(vViewPosition))));}');};}
export async function creerPerso(TE=ORANGE){const OR=TE.hex;
  const g=await new GLTFLoader().loadAsync('./assets/perso.gltf');const nt=await new THREE.TextureLoader().loadAsync('./assets/corps-n.jpg');nt.flipY=false;
  const groupe=new THREE.Group(),racine=g.scene;groupe.add(racine);let corps;racine.traverse(o=>{if(o.isSkinnedMesh)corps=o;});
  const os={};racine.traverse(o=>{if(o.isBone)os[o.name]=o;});groupe.updateMatrixWorld(true);
  // couleurs de la combinaison selon l'os dominant ; tissu légèrement gonflé
  {const ge=corps.geometry,p=ge.attributes.position,n=ge.attributes.normal,ji=ge.attributes.skinIndex,jw=ge.attributes.skinWeight,col=new Float32Array(p.count*3),C=new THREE.Color(),noms=corps.skeleton.bones.map(b=>b.name);
    const w=new V3();for(let i=0;i<p.count;i++){let b=0,m=-1;for(let k=0;k<4;k++)if(jw.getComponent(i,k)>m){m=jw.getComponent(i,k);b=ji.getComponent(i,k);}const N=noms[b];corps.getVertexPosition(i,w);corps.localToWorld(w);
      let e=.016,c=OR;if(/Head/.test(N)){e=-.012;c=0x15191e;}else if(/hand|index|middle|ring|pinky|thumb/.test(N)){e=.005;c=0x14181c;}else if(/foot|ball/.test(N)){e=.012;c=0x16191d;}
      else if(/calf/.test(N)){c=w.y<.30?0x16191d:0xf2f0ea;}else if(/lowerarm/.test(N))c=0xf2f0ea;else if(/spine|pelvis|clavicle/.test(N)){c=Math.abs(w.x)<.045?0xf2f0ea:OR;if(w.y>.98&&w.y<1.05)c=0x16191d;}else if(/neck/.test(N))c=0x16191d;
      C.setHex(c);col.set([C.r,C.g,C.b],i*3);p.setXYZ(i,p.getX(i)+n.getX(i)*e,p.getY(i)+n.getY(i)*e,p.getZ(i)+n.getZ(i)*e);}
    ge.setAttribute('color',new THREE.BufferAttribute(col,3));corps.material=new THREE.MeshStandardMaterial({roughness:.62,metalness:0,normalMap:nt,normalScale:new THREE.Vector2(.35,.35)});{const S=corps.skeleton,m4=new THREE.Matrix4(),pt=n=>new V3().setFromMatrixPosition(m4.copy(S.boneInverses[S.bones.findIndex(b=>b.name===n)]).invert());const co=pt('lowerarm_l'),po=pt('hand_l'),ge=pt('calf_l'),pi=pt('foot_l'),ep=pt('upperarm_l'),co2=pt('neck_01');tissuDetail(corps.material,{ep,co,po,ge,pi,cou:co2,teinte:new THREE.Color(TE.hex)});}corps.castShadow=corps.receiveShadow=true;corps.frustumCulled=false;}
  const mt=(c,r=.5,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
  const wp=n=>os[n].getWorldPosition(new V3());
  // casque
  {const h=wp('Head'),c=h.clone().add(v(0,.105,.018));const G=new THREE.Group();G.position.copy(c);
    const s=new THREE.SphereGeometry(.142,32,24),p=s.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);z*=1.12;x*=.93;if(y<0&&z>0){z+=-y*.32;}if(y<-.09)y=-.09-(-.09-y)*.4;p.setXYZ(i,x,y,z);}s.computeVertexNormals();const co=new THREE.Mesh(s,mt(0xf4f3ef,.28));
    const vi=new THREE.Mesh(new THREE.SphereGeometry(.1455,28,14,Math.PI*.5-1.02,2.04,1.12,.72),mt(0x0b1420,.06,.6));vi.scale.set(.975,1.03,1.165);
    const b=new THREE.Mesh(new THREE.TorusGeometry(.1445,.012,8,40,Math.PI),mt(OR,.4));b.rotation.y=Math.PI/2;b.scale.set(1.12,1,1);
    const cam=new THREE.Mesh(new THREE.BoxGeometry(.042,.036,.05),mt(0x15181c,.4));cam.position.set(0,.152,.05);G.add(co,vi,b,cam);G.traverse(o=>{if(o.isMesh)o.castShadow=true;});racine.add(G);G.updateMatrixWorld(true);os.Head.attach(G);}
  // chaussures de montagne
  for(const s of['l','r']){const c=wp('foot_'+s),b=wp('ball_'+s),d=b.clone().sub(c).setY(0).normalize(),G=new THREE.Group();const ti=new THREE.Mesh(arrondi(.108,.112,.285,.05),mt(0x1a1e23,.75)),se=new THREE.Mesh(arrondi(.116,.034,.298,.016),mt(0x0a0c0e,.9));ti.position.y=.066;{const p=ti.geometry.attributes.position;for(let i=0;i<p.count;i++)if(p.getZ(i)>0)p.setY(i,p.getY(i)-(p.getY(i)>0?p.getZ(i)*.30*(p.getY(i)/.056):0));ti.geometry.computeVertexNormals();}se.position.y=.017;G.add(ti,se);G.position.set(c.x+d.x*.055,0,c.z+d.z*.055);G.rotation.y=Math.atan2(d.x,d.z);G.traverse(o=>{if(o.isMesh)o.castShadow=true;});racine.add(G);G.updateMatrixWorld(true);os['foot_'+s].attach(G);}
  // sac-harnais
  const sac=new THREE.Group();{const s=wp('spine_03');sac.position.set(0,s.y-.05,s.z-.155);const trame=toile(128,128,(x,w,h)=>{x.fillStyle='#777';x.fillRect(0,0,w,h);for(let j=0;j<h;j+=4)for(let i=0;i<w;i+=4){x.fillStyle=(i+j)%8?'#999':'#555';x.fillRect(i,j,3,3);}});trame.colorSpace=THREE.NoColorSpace;trame.wrapS=trame.wrapT=THREE.RepeatWrapping;trame.repeat.set(3,4);const cord=mt(0x20272e,.8);cord.bumpMap=trame;cord.bumpScale=1.5;const b=new THREE.Mesh(arrondi(.30,.46,.13,.045),cord),et=toile(256,180,(x,w,h)=>{x.fillStyle=TE.css;x.fillRect(0,0,w,h);x.strokeStyle='rgba(70,14,0,.55)';x.lineWidth=2;x.setLineDash([6,4]);x.strokeRect(20,18,w-40,h-36);x.fillStyle='#fff6ea';x.font='italic 800 52px "Barlow Condensed",Arial Narrow,Arial';x.textAlign='center';x.textBaseline='middle';x.fillText('VERTIGE',w/2,h/2);}),or=mt(OR,.6),r=new THREE.Mesh(arrondi(.24,.17,.135,.04),[or,or,or,or,or,new THREE.MeshStandardMaterial({map:et,roughness:.6})]);r.position.set(0,-.09,-.012);const l=new THREE.Mesh(arrondi(.25,.05,.14,.02),mt(0xf2f0ea,.6));l.position.set(0,.1,-.01);sac.add(b,r,l);sac.traverse(o=>{if(o.isMesh)o.castShadow=true;});racine.add(sac);sac.updateMatrixWorld(true);os.spine_03.attach(sac);}
  // pose de repos : référence des articulations dans le repère du corps
  const ORD=[['spine_01','spine_02'],['spine_02','spine_03'],['spine_03','neck_01'],['neck_01','Head'],['Head',null],['clavicle_l','upperarm_l'],['upperarm_l','lowerarm_l'],['lowerarm_l','hand_l'],['hand_l','middle_01_l'],['clavicle_r','upperarm_r'],['upperarm_r','lowerarm_r'],['lowerarm_r','hand_r'],['hand_r','middle_01_r'],['thigh_l','calf_l'],['calf_l','foot_l'],['foot_l','ball_l'],['thigh_r','calf_r'],['calf_r','foot_r'],['foot_r','ball_r']];
  const rep={};for(const[n,f]of ORD){const q=os[n].getWorldQuaternion(new Q()),a=wp(n);rep[n]={q,d:f?wp(f).sub(a).normalize():v(0,1,0)};}
  const loc0={};for(const n in os)loc0[n]={q:os[n].quaternion.clone(),p:os[n].position.clone()};
  const mixeur=new THREE.AnimationMixer(racine),actes={};const anim={};for(const n in os)anim[n]={q:os[n].quaternion.clone(),p:os[n].position.clone()};for(const a of g.animations)actes[a.name]=mixeur.clipAction(a);let cour=null;
  const joue=(n,f=.25,une=false)=>{const a=actes[n];if(cour===a)return;a.reset();a.setLoop(une?THREE.LoopOnce:THREE.LoopRepeat);a.clampWhenFinished=une;a.play();if(cour)cour.crossFadeTo(a,f,false);cour=a;};
  // ---------- ailes ----------
  const dessinAile=toile(256,256,(x,w,h)=>{x.fillStyle=TE.css;x.fillRect(0,0,w,h);x.fillStyle='#f4f2ec';x.beginPath();x.moveTo(150,0);x.lineTo(205,0);x.lineTo(256,90);x.lineTo(256,190);x.fill();x.fillStyle='#17304a';x.beginPath();x.moveTo(205,0);x.lineTo(256,0);x.lineTo(256,90);x.fill();x.fillStyle='rgba(60,10,0,.28)';for(let i=0;i<6;i++)x.fillRect(0,i*46+20,w,2.5);x.fillStyle='#14181c';x.fillRect(0,0,w,7);x.fillRect(0,h-7,w,7);x.fillRect(w-7,0,7,h);});
  const bosseAile=toile(256,256,(x,w,h)=>{const d=x.createImageData(w,h);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const t=((j-21)/46%1+1)%1,g=Math.pow(Math.sin(Math.PI*t),.55),pl=Math.sin(i*.21+Math.sin(j*.09)*2.2+j*.05)*.5+Math.sin(i*.47+j*.13)*.3,b=(Math.sin(i*2.1)*Math.sin(j*2.1))*.02;const v=255*cl(.12+.70*g+.10*pl*(1.1-g)+b);d.data.set([v,v,v,255],(j*w+i)*4);}x.putImageData(d,0,0);});bosseAile.colorSpace=THREE.NoColorSpace;const NA=9,NB=9;const aile=()=>{const p=new THREE.PlaneGeometry(1,1,NA-1,NB-1);const m=new THREE.Mesh(p,new THREE.MeshStandardMaterial({map:dessinAile,side:THREE.DoubleSide,roughness:.58,bumpMap:bosseAile,bumpScale:5}));m.castShadow=m.receiveShadow=true;m.frustumCulled=false;groupe.add(m);return m;};
  const aG=aile(),aD=aile(),aJ=aile();const inv=new THREE.Matrix4(),J={},a1=v(),b1=v(),c1=v();
  const lp=(n,o)=>o.setFromMatrixPosition(os[n].matrixWorld).applyMatrix4(inv);
  const lig=(A,B,C,t,o)=>t<.5?o.lerpVectors(A,B,t*2):o.lerpVectors(B,C,t*2-1);
  let T=0;
  function tissu(gonf){groupe.updateMatrixWorld(true);inv.copy(groupe.matrixWorld).invert();for(const s of['l','r'])for(const n of['upperarm_','lowerarm_','hand_','thigh_','calf_','foot_'])lp(n+s,J[n+s]||(J[n+s]=v()));
    const fl=gonf*.012;for(const[m,s,sg]of[[aG,'l',1],[aD,'r',-1]]){const p=m.geometry.attributes.position;const ep=J['upperarm_'+s],hi=J['thigh_'+s];
      const e2=c1.copy(ep).add(a1.set(-.01*sg,-.09,0)).clone(),h2=hi.clone().add(a1.set(.05*sg,.02,0)),mol=J['calf_'+s].clone().lerp(J['foot_'+s],.45).add(a1.set(.04*sg,0,0)),gen=J['calf_'+s].clone().add(a1.set(.05*sg,.0,0));
      for(let j=0;j<NB;j++)for(let i=0;i<NA;i++){const t=i/(NA-1),k=j/(NB-1);lig(e2,J['lowerarm_'+s],J['hand_'+s],t,a1);lig(h2,gen,mol,t,b1);a1.lerp(b1,k);const cr=Math.sin(Math.PI*k);
        a1.x-=sg*cr*.05*t;const ph=T*31+i*1.1*sg+j*.9;a1.z-=(Math.sin(Math.PI*Math.min(1,t*.9+.05))*cr*.10*gonf+(Math.sin(ph)+.6*Math.sin(ph*1.73+2))*fl*(cr*.4+t*.8*(j>3?1:.3)));p.setXYZ(j*NA+i,a1.x,a1.y,a1.z);}
      p.needsUpdate=true;m.geometry.computeVertexNormals();}
    {const p=aJ.geometry.attributes.position;for(let j=0;j<NB;j++)for(let i=0;i<NA;i++){const t=i/(NA-1),k=j/(NB-1);lig(J.thigh_l,J.calf_l,J.foot_l,k,a1);lig(J.thigh_r,J.calf_r,J.foot_r,k,b1);a1.x+=.02;b1.x-=.02;a1.lerp(b1,t);const cr=Math.sin(Math.PI*t);a1.y-=k*k*.07*cr;const ph=T*29+i*1.4+j;a1.z-=cr*Math.sin(Math.PI*Math.min(1,k*.8+.1))*.10*gonf+(Math.sin(ph)+.6*Math.sin(ph*1.6))*fl*k*cr*1.6;p.setXYZ(j*NA+i,a1.x,a1.y-.02,a1.z);}p.needsUpdate=true;aJ.geometry.computeVertexNormals();}}
  // ---------- parachute ----------
  const voile=creerVoile(TE.css);voile.visible=false;groupe.add(voile);
  // ---------- pose calculée ----------
  const cur={},t1=new Q(),t2=new Q(),d1=v();
  const POS={
    vol:{spine_01:v(0,1,.02),spine_02:v(0,1,.0),spine_03:v(0,1,-.06),neck_01:v(0,.9,-.42),Head:v(0,.62,-.8),clavicle_l:v(.9,.25,-.12),clavicle_r:v(-.9,.25,-.12),upperarm_l:v(.93,-.30,-.06),lowerarm_l:v(.88,-.46,.02),hand_l:v(.75,-.65,.05),upperarm_r:v(-.93,-.30,-.06),lowerarm_r:v(-.88,-.46,.02),hand_r:v(-.75,-.65,.05),thigh_l:v(.27,-.96,.0),calf_l:v(.30,-.94,-.12),foot_l:v(.2,-.95,-.05),thigh_r:v(-.27,-.96,.0),calf_r:v(-.30,-.94,-.12),foot_r:v(-.2,-.95,-.05)},
    saut:{spine_01:v(0,1,.05),spine_02:v(0,1,.02),spine_03:v(0,1,-.1),neck_01:v(0,.95,-.2),Head:v(0,.85,-.5),clavicle_l:v(.9,.3,-.2),clavicle_r:v(-.9,.3,-.2),upperarm_l:v(.86,.38,-.35),lowerarm_l:v(.8,.55,-.1),hand_l:v(.7,.7,.0),upperarm_r:v(-.86,.38,-.35),lowerarm_r:v(-.8,.55,-.1),hand_r:v(-.7,.7,.0),thigh_l:v(.22,-.93,.30),calf_l:v(.16,-.82,-.55),foot_l:v(.1,-.8,-.4),thigh_r:v(-.2,-.98,-.02),calf_r:v(-.14,-.72,-.68),foot_r:v(-.1,-.7,-.6)},
    voile:{spine_01:v(0,1,.03),spine_02:v(0,1,.02),spine_03:v(0,1,.0),neck_01:v(0,1,.12),Head:v(0,1,.05),clavicle_l:v(.9,.45,0),clavicle_r:v(-.9,.45,0),upperarm_l:v(.62,.72,.22),lowerarm_l:v(-.10,.98,.12),hand_l:v(-.1,1,.1),upperarm_r:v(-.62,.72,.22),lowerarm_r:v(.10,.98,.12),hand_r:v(.1,1,.1),thigh_l:v(.13,-.93,.34),calf_l:v(.05,-.98,-.16),foot_l:v(.08,-.7,.65),thigh_r:v(-.13,-.96,.24),calf_r:v(-.05,-.97,-.22),foot_r:v(-.08,-.7,.65)}};
  function pose(parts){ // parts : [[nom,poids],…] ; le reste vient des animations
    const tot=parts.reduce((s,p)=>s+p[1],0);if(tot<.001)return;const P=api.cmd;
    os.root.getWorldQuaternion(t1);groupe.getWorldQuaternion(t2).invert();cur.root=t2.clone().multiply(t1);cur.pelvis=cur.root.clone().multiply(os.pelvis.quaternion.slerp(loc0.pelvis.q,tot));os.pelvis.position.lerp(loc0.pelvis.p,tot);
    for(const[n]of ORD){const b=os[n],pa=cur[b.parent.name];d1.set(0,0,0);for(const[k,w]of parts)d1.addScaledVector(POS[k][n],w/tot);
      const wv=(parts[0][0]==='vol'?1:.4);if(/arm|hand/.test(n)){const s=n.endsWith('l')?1:-1;const tr=Math.sin(T*23+s)*.012*P.v;d1.z+=tr;
          if(parts[parts.length-1][0]==='voile'||parts[0][0]==='voile'){const f=s>0?P.tg:P.td;if(n.startsWith('upper')){d1.y-=f*1.15;d1.z+=f*.15;}else{d1.y-=f*.25;d1.z+=f*.5;}}
          else{d1.y+=(-P.x*s*.16-P.p*.10)*wv;d1.z+=(P.x*s*.20-P.p*.05)*wv;}}
      else if(/thigh|calf/.test(n)&&wv===1){const s=n.endsWith('l')?1:-1;d1.x*=1-.35*Math.max(0,-P.p);d1.z+=P.x*s*.10-P.p*.10;d1.z+=Math.sin(T*19+s*2)*.008*P.v;}
      if(n==='Head'){d1.x-=P.x*.35*wv;}
      d1.normalize();t1.setFromUnitVectors(rep[n].d,d1).multiply(rep[n].q);t2.copy(pa).invert().multiply(t1);b.quaternion.slerp(t2,tot);cur[n]=pa.clone().multiply(b.quaternion);}}
  groupe.traverse(o=>{o.frustumCulled=false;});
  const api={groupe,racine,os,sac,voile,joue,mixeur,cmd:{x:0,p:0,v:0,tg:0,td:0},
    maj(dt,parts,gonf){T+=dt;for(const n in os){os[n].quaternion.copy(anim[n].q);if(n==='pelvis')os[n].position.copy(anim[n].p);}mixeur.update(dt);for(const n in os){anim[n].q.copy(os[n].quaternion);if(n==='pelvis')anim[n].p.copy(os[n].position);}pose(parts);tissu(gonf);},
    main(s,o){return o.setFromMatrixPosition(os['hand_'+s].matrixWorld);}};
  joue('Idle_Loop',0);return api;}
function arrondi(w,h,d,r){const g=new THREE.BoxGeometry(w,h,d,8,8,6),p=g.attributes.position,q=new V3(),c=new V3();for(let i=0;i<p.count;i++){q.fromBufferAttribute(p,i);c.set(cl(q.x,-w/2+r,w/2-r),cl(q.y,-h/2+r,h/2-r),cl(q.z,-d/2+r,d/2-r));q.sub(c);if(q.lengthSq()>0)q.normalize().multiplyScalar(r);q.add(c);p.setXYZ(i,q.x,q.y,q.z);}g.computeVertexNormals();return g;}
function creerVoile(OC){const G=new THREE.Group(),C=9,SP=C*6,CH=22,R=6.2,H=6.6,p=[],u=[],ix=[];
  const pt=(s,c,o)=>{ // s : envergure -1..1 ; c : 0..1 tour du profil (bord de fuite → dessus → nez → dessous)
    const a=s*.76,cel=Math.abs(Math.sin((s+1)/2*C*Math.PI)),fl=1-.35*Math.pow(Math.abs(s),3);const chord=2.75*fl;let x,y;if(c<.56){const t=1-c/.56;x=t;y=.17*(1.4845*Math.sqrt(t)-.63*t-1.758*t*t+1.4215*t*t*t-.518*t**4)*5*.2*4.2;}else{const t=(c-.56)/.44;x=t;y=-.035*Math.sin(Math.PI*t);}
    y=y*.62*chord+(c<.56?cel*.13*Math.sin(Math.PI*cl(x*.9+.08)):-cel*.03);const r=R+y;return o.set(Math.sin(a)*r,H-R+Math.cos(a)*r,(.42-x)*chord);};
  const o=v(0,0,0);for(let i=0;i<=SP;i++)for(let j=0;j<=CH;j++){pt(i/SP*2-1,j/CH,o);p.push(o.x,o.y,o.z);u.push(i/SP,j/CH);if(i<SP&&j<CH){const q=i*(CH+1)+j;ix.push(q,q+1,q+CH+1,q+1,q+CH+2,q+CH+1);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();
  const t=toile(1024,512,(x,w,h)=>{const c=w/C;for(let i=0;i<C;i++){x.fillStyle=['#17304a',OC,OC,'#f4f2ec',OC,'#f4f2ec',OC,OC,'#17304a'][i];x.fillRect(i*c,0,c+1,h);x.fillStyle='rgba(0,0,0,.20)';x.fillRect(i*c-1.5,0,3,h);x.fillStyle='rgba(0,0,0,.06)';x.fillRect(i*c+c/2-1,0,2,h);}
    x.fillStyle='#0d1319';x.fillRect(0,h*.553,w,h*.045); // ouvertures au bord d'attaque
    x.save();x.translate(w/2,h*.80);x.scale(-1,1);x.fillStyle='#17304a';x.font='800 88px "Barlow Condensed",Arial Narrow,Arial';x.textAlign='center';x.textBaseline='middle';x.lineWidth=14;x.strokeStyle='#f4f2ec';x.strokeText('VERTIGE',0,0);x.fillText('VERTIGE',0,0);x.restore();});
  const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:t,side:THREE.DoubleSide,roughness:.7,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.16}));m.castShadow=true;m.frustumCulled=false;G.add(m);
  const l=[];for(let i=0;i<=C;i++){const s=i/C*2-1;for(const c of[.60,.74,.88]){pt(s,c,o);const e=o.clone(),sg=s<-.01||(!s)?-1:1;const m1=v(sg*.55+s*1.0,1.45+(H-1.45)*.45,.05);l.push(e.x,e.y,e.z,m1.x,m1.y,m1.z);if(c===.74)l.push(m1.x,m1.y,m1.z,sg*.2,1.55,-.05);else l.push(m1.x,m1.y,m1.z,sg*.2,1.55,-.05);}}
  const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(l,3));const li=new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:0xe8ecef,transparent:true,opacity:.65}));li.frustumCulled=false;G.add(li);G.toile=m;return G;}
