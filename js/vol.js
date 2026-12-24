// Physique du vol : portance et traînée d'une combinaison ailée, puis voile de parachute.
import * as THREE from 'three';
import {hauteur,distRochers,arbreTouche,cl,mix,sm} from './monde.js';
const V3=THREE.Vector3,G=9.81;
// commande de tangage : [-1 piqué, 0 neutre, .4 finesse maxi, 1 cabré] → coefficients par unité de V²
const KP=[-1,0,.4,1],KL=[.0009,.0025,.0040,.0068],KD=[.0010,.00101,.00108,.0030];
const tab=(T,p)=>{let i=0;while(i<2&&p>KP[i+1])i++;return mix(T[i],T[i+1],cl((p-KP[i])/(KP[i+1]-KP[i])));};
export const vol={etat:'attente',p:new V3(),v:new V3(),cap:0,roulis:0,tang:0,t:0,tv:0,dist:99,elan:0,cote:0,sol:0,haut:0,e:1,
  prete(d){this.etat='attente';this.p.copy(d);this.v.set(0,0,0);this.cap=0;this.roulis=0;this.tang=0;this.t=0;this.tv=0;this.dist=99;this.elan=0;this.e=1;this.sol=d.y;},
  saute(){this.etat='vol';this.t=0;this.v.set(0,2.1,4.3);},
  ouvre(){if(this.etat!=='vol'||this.t<1.2)return false;this.etat='voile';this.tv=0;this.cap=Math.atan2(this.v.x,this.v.z);return true;},
  maj(dt,cx,cy){const n=Math.max(1,Math.ceil(dt/.009)),h=dt/n;let ev=null;for(let i=0;i<n&&!ev;i++)ev=this.etat==='vol'?this.pasVol(h,cx,cy):this.etat==='voile'?this.pasVoile(h,cx,cy):null;this.mesure();return ev;},
  pasVol(h,cx,cy){this.t+=h;const v=this.v,p=this.p;const act=sm(.8,2.2,this.t);this.roulis+=(cx*1.18*act-this.roulis)*(1-Math.exp(-h*7));this.tang+=((cy*act)-this.tang)*(1-Math.exp(-h*5));
    let V=v.length();const V2=V*V,d=v.clone().divideScalar(V||1);const deploi=sm(.7,1.9,this.t);
    const L=new V3(0,1,0).addScaledVector(d,-d.y);const ll=L.length();if(ll>1e-3)L.divideScalar(ll);else L.set(Math.sin(this.cap),0,Math.cos(this.cap));
    const kl=tab(KL,this.tang)*deploi*Math.pow(Math.cos(this.roulis),.35),kd=mix(.0011,tab(KD,this.tang)*(1+.15*this.roulis*this.roulis),deploi);
    v.addScaledVector(L,kl*V2*h).addScaledVector(d,-kd*V2*h);v.y-=G*h;if(this.elan>0){this.elan-=h;v.addScaledVector(d,15*h);}
    const w=-Math.tan(this.roulis)*G*3.7/Math.max(V,24)*Math.min(1,V2/800);v.applyAxisAngle(HAUT,w*h);
    p.addScaledVector(v,h);if(Math.hypot(v.x,v.z)>1)this.cap=Math.atan2(v.x,v.z);
    if(this.t>.5){if(p.y-.55<hauteur(p.x,p.z))return'choc';if(distRochers(p)<.6)return'choc';if(arbreTouche(p.x,p.y,p.z,.35))return'arbre';}},
  pasVoile(h,cx,cy){this.t+=h;this.tv+=h;const v=this.v,p=this.p,o=sm(.45,1.7,this.tv);this.roulis+=(cx-this.roulis)*(1-Math.exp(-h*3));this.tang+=(cy-this.tang)*(1-Math.exp(-h*4.5));
    this.cap-=this.roulis*1.05*o*h;const b=this.tang;let sink=5.1+Math.max(0,-b)*3.4+Math.abs(this.roulis)*1.6,av=13+Math.max(0,-b)*4.5-Math.max(0,b)*4.5;
    if(b>.45){this.e=Math.max(0,this.e-h/2.4);sink-=3.7*sm(.45,.9,b)*sm(0,.35,this.e);if(this.e<=0)sink+=1.6;}else this.e=Math.min(1,this.e+h/2.5);
    const tx=Math.sin(this.cap)*av,tz=Math.cos(this.cap)*av;if(o<=0){v.addScaledVector(v.clone().normalize(),-.0016*v.lengthSq()*h);v.y-=G*h;}else{const k=1-Math.exp(-h*mix(.6,2.4,o));v.x+=(tx-v.x)*k;v.z+=(tz-v.z)*k;v.y+=(-sink-v.y)*k*1.15;}
    p.addScaledVector(v,h);const s=hauteur(p.x,p.z);if(p.y<=s+.02){p.y=s+.02;return'pose';}if(distRochers(p)<.8)return'choc';if(this.tv>1&&arbreTouche(p.x,p.y+1,p.z,.3))return'arbre';},
  mesure(){const p=this.p;this.sol=hauteur(p.x,p.z);this.haut=p.y-this.sol;let d=Math.min(this.haut,distRochers(p)),co=0;for(let a=0;a<8;a++){const c=Math.cos(a*.7854),s=Math.sin(a*.7854);for(const r of[2.5,5,8,12,18,26]){if(r>d)break;const k=p.y-hauteur(p.x+c*r,p.z+s*r);const q=k<=0?r:Math.hypot(r,k);if(q<d){d=q;co=s*Math.sin(this.cap)-c*Math.cos(this.cap);}}}this.dist=Math.max(0,d);this.cote+=(co-this.cote)*.2;}};
const HAUT=new V3(0,1,0);
