// Sculpte les montagnes du jeu (hors ligne) : node outils/generer-terrain.js [1|2]   (2 = les Dents du Diable)
// → assets/terrain2.json + terrain.bin (maillage, sapins) et outils/cartes/*.raw (normales, ombres, neige… converties par atelier.html)
const fs=require('fs'),path=require('path');
const {Worker,isMainThread,workerData,parentPort}=require('worker_threads');const NW=Math.max(2,require('os').cpus().length-1);
const A=path.join(__dirname,'..','assets'),C=path.join(__dirname,'cartes');fs.mkdirSync(C,{recursive:true});
const CARTE=isMainThread?+(process.argv[2]||1):workerData.carte,C2=CARTE===2;
// DZ : la vallée est plus loin sur la deuxième montagne ; ALT : neige et forêts y montent plus haut
const X0=C2?-3200:-4000,X1=-X0,Z0=C2?-1400:-1800,Z1=C2?11400:8200,YMAX=C2?6000:3600,DZ=C2?3200:0,ALT=C2?900:0;
const SUN=(()=>{const v=C2?[-.60,.56,.57]:[-.64,.68,.36],l=Math.hypot(...v);return v.map(a=>a/l);})();
// ---------- bruit de gradient ----------
let seed=20261;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
const P=new Uint8Array(512);{const p=[...Array(256).keys()];for(let i=255;i>0;i--){const j=Math.floor(rnd()*(i+1));[p[i],p[j]]=[p[j],p[i]];}for(let i=0;i<512;i++)P[i]=p[i&255];}
const GX=new Float64Array(256),GY=new Float64Array(256);for(let i=0;i<256;i++){const a=rnd()*Math.PI*2;GX[i]=Math.cos(a);GY[i]=Math.sin(a);}
function noise(x,y){const xi=Math.floor(x),yi=Math.floor(y),fx=x-xi,fy=y-yi,X=xi&255,Y=yi&255;
  const u=fx*fx*fx*(fx*(fx*6-15)+10),v=fy*fy*fy*(fy*(fy*6-15)+10);
  const a=P[P[X]+Y],b=P[P[X+1]+Y],c=P[P[X]+Y+1],d=P[P[X+1]+Y+1];
  const n0=GX[a]*fx+GY[a]*fy,n1=GX[b]*(fx-1)+GY[b]*fy,n2=GX[c]*fx+GY[c]*(fy-1),n3=GX[d]*(fx-1)+GY[d]*(fy-1);
  return 1.5*(n0+(n1-n0)*u+(n2+(n3-n2)*u-n0-(n1-n0)*u)*v);}
const fbm=(x,y,o)=>{let s=0,a=.5;for(let i=0;i<o;i++){s+=a*noise(x,y);x=x*2.03+17.1;y=y*2.03-9.7;a*=.5;}return s;};
function ridged(x,y,o){let s=0,a=.5,w=1;for(let i=0;i<o;i++){let n=1-Math.abs(noise(x,y));n*=n;s+=a*n*w;w=Math.min(1,Math.max(0,n*1.6));const t=x*.8-y*.6;y=(x*.6+y*.8)*2.05+31.4;x=t*2.05+11.7;a*=.5;}return s;}
const cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,sm=(a,b,x)=>{const t=cl((x-a)/(b-a));return t*t*(3-2*t);};
function pchip(pts){const n=pts.length,xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),h=[],d=[],m=[];
  for(let i=0;i<n-1;i++){h[i]=xs[i+1]-xs[i];d[i]=(ys[i+1]-ys[i])/h[i];}
  m[0]=d[0];m[n-1]=d[n-2];for(let i=1;i<n-1;i++){if(d[i-1]*d[i]<=0)m[i]=0;else{const a=2*h[i]+h[i-1],b=h[i]+2*h[i-1];m[i]=(a+b)/(a/d[i-1]+b/d[i]);}}
  return x=>{if(x<=xs[0])return ys[0];if(x>=xs[n-1])return ys[n-1];let i=0;while(x>xs[i+1])i++;const t=(x-xs[i])/h[i],t2=t*t,t3=t2*t;
    return (2*t3-3*t2+1)*ys[i]+(t3-2*t2+t)*h[i]*m[i]+(-2*t3+3*t2)*ys[i+1]+(t3-t2)*h[i]*m[i+1];};}
// ---------- tracé du canyon ----------
const cx=C2?z=>sm(180,520,z)*(1-sm(5850,6450,z))*(140*Math.sin((z-250)/250)+45*Math.sin(z/150+2)+90*Math.sin(z/610)):z=>{const e=sm(180,520,z)*(1-sm(2650,3250,z));return e*(130*Math.sin((z-250)/223)+45*Math.sin(z/140+1));};
// pente générale renforcée : départ à 4 000 m
const raidi=p=>p.map(([z,y])=>[z,y>54?54+(y-54)*1.145:y]);
const F=pchip(C2?raidi([[-1400,2950],[-500,3450],[-60,3498],[-3,3500],[3,3485],[22,3350],[60,3130],[125,2850],[175,2775],[400,2680],[1000,2445],[1600,2210],[1960,2070],[2000,2055],[2012,2025],[2070,1815],[2115,1785],[2700,1555],[3300,1320],[3900,1085],[4320,920],[4332,890],[4385,715],[4430,690],[5000,470],[5600,245],[5900,140],[6200,88],[6460,54],[6800,40],[7400,30],[11400,24]]):[[-1800,1650],[-500,1975],[-60,1999],[-3,2000],[3,1985],[22,1870],[60,1700],[125,1470],[175,1432],[400,1335],[1400,930],[1440,922],[1452,900],[1500,712],[1545,682],[2000,500],[2700,215],[3000,115],[3260,54],[3600,40],[4200,30],[8200,24]]);
// même pente générale mais sans les deux grandes marches : loin du canyon, les falaises ne traversent pas toute la montagne
const Fs=pchip(C2?raidi([[-1400,3000],[-400,3460],[100,3300],[700,2800],[1500,2270],[2500,1700],[3500,1270],[4500,830],[5300,480],[5900,200],[6300,110],[6600,55],[11400,24]]):[[-1800,1700],[-400,1960],[100,1840],[700,1420],[1500,880],[2100,560],[2700,300],[3000,175],[3400,55],[8200,24]]);
const W=pchip(C2?[[-1400,150],[-100,150],[0,210],[170,185],[420,88],[900,62],[1500,54],[1960,70],[2080,120],[2250,88],[2700,54],[3300,50],[3900,62],[4300,72],[4400,115],[4650,72],[5200,52],[5650,62],[6100,200],[6500,600],[7100,950],[8200,1150],[11400,1250]]:[[-1800,150],[-100,150],[0,210],[170,190],[420,95],[900,58],[1330,72],[1450,120],[1560,100],[1800,50],[2300,42],[2650,62],[3000,220],[3400,620],[3900,950],[5000,1150],[8200,1250]]);
const C1=pchip(C2?[[-1400,20],[-60,30],[60,140],[300,230],[900,270],[2000,300],[3000,290],[4300,290],[5300,270],[5800,260],[6400,330],[7200,430],[11400,380]]:[[-1800,20],[-60,30],[60,130],[300,200],[900,230],[1400,200],[1900,250],[2600,260],[3200,330],[4000,430],[8200,380]]);
const riv=z=>cx(z)+sm(2750+DZ,3250+DZ,z)*(190+60*Math.sin(z/170));
// ---------- deuxième parcours : le canyon se sépare vers la Vallée blanche (x négatif = à droite du joueur) ----------
const bx=(()=>{const p=pchip([[600,cx(600)],[720,cx(720)-6],[800,40],[900,-80],[1000,-230],[1200,-560],[1500,-1000],[1800,-1330],[2100,-1560],[2400,-1680],[2800,-1720],[3500,-1700]]);return z=>z<620?cx(z):p(z);})();
const FB=pchip([[600,F(600)],[800,F(800)],[900,1105],[1000,1025],[1200,855],[1460,682],[1475,662],[1520,545],[1560,526],[1800,380],[2100,212],[2350,162],[3400,150]]);
const WB=pchip([[600,66],[900,62],[1200,64],[1460,92],[1600,80],[1850,72],[2050,140],[2300,340],[2600,440],[3000,400],[3300,240],[3500,60]]);
// ---------- la Faille : passage très étroit qui quitte le canyon et le rejoint ----------
const FZ0=C2?860:1590,FZ1=C2?1820:2730;
const fx=z=>{const t=cl((z-FZ0)/(FZ1-FZ0));return cx(z)+340*Math.pow(Math.sin(Math.PI*t),2);};
const FF=z=>F(z)-28*Math.pow(Math.sin(Math.PI*cl((z-FZ0)/(FZ1-FZ0))),2),WF=C2?z=>23+3*Math.sin(z/70):z=>36+5*Math.sin(z/70);
const pente=(f,z)=>1/Math.hypot(1,(f(z+4)-f(z-4))/8);
const dansB=z=>!C2&&z>640&&z<3560,dansF=z=>z>FZ0&&z<FZ1;
// ---------- passages couverts : une tranchée taillée dans la montagne, refermée dans le jeu par une voûte ----------
const loin2=(z0,z1,a)=>z=>cx(z)+a*Math.pow(Math.sin(Math.PI*cl((z-z0)/(z1-z0))),2);
const TUN=C2?[{id:'G',z0:2380,z1:3240,ax:loin2(2380,3240,-285),w:z=>24+3*Math.sin(z/47),H:54},{id:'C',z0:3370,z1:3550,ax:cx,w:z=>19,H:50},{id:'D',z0:4820,z1:5690,ax:loin2(4820,5690,265),w:z=>18+2.5*Math.sin(z/41),H:44}]:[];
const dT=(t,x,z)=>Math.abs(x-t.ax(z))*pente(t.ax,z);
// le Chas : une lame de roche barre la gorge, percée au ras du torrent
const lame=(x,z)=>{const q=sm(3415,3434,z+5*noise(x/22,3))*(1-sm(3486,3505,z+5*noise(x/19,7)));return q>0?[q,F(3460)+178+26*noise(x/46,2)+9*noise(x/13,5)]:null;};
const rivB=z=>bx(z)+14*Math.sin(z/90);
const LACB={x:C2?1e6:-1715,z:2920,rx:230,rz:270,y:146},PREB={x:C2?1e6:-1690,z:2440};
// distance au bord du canyon le plus proche (négative = à l'intérieur)
const bord=(x,z)=>{let u=Math.abs(x-cx(z))-W(z);if(dansB(z))u=Math.min(u,Math.abs(x-bx(z))*pente(bx,z)-WB(z));if(dansF(z))u=Math.min(u,Math.abs(x-fx(z))*pente(fx,z)-WF(z));for(const t of TUN)if(z>t.z0&&z<t.z1)u=Math.min(u,dT(t,x,z)-t.w(z));return u;};
const blanc=(x,z)=>C2?0:sm(-200,-620,x)*sm(-3700,-3000,x)*sm(820,1150,z)*(1-sm(3500,4300,z));
function bras(x,z,ax,k,w,f,c,sd){const d=Math.abs(x-ax)*k,wn=fbm(x/150+sd,z/150,4)*Math.min(60,w*.8)+noise(x/31+sd,z/31)*6;let u=d-w+wn*sm(.55*w,w,d)*Math.min(1,w/60);if(u>1500)return 1e4;const side=x<ax?0:1;
  const c1=c*(1+.3*noise(z/380+side*40+sd,sd)),n1=28+14*noise(z/90,side*7+sd);const prof=u=>c1*sm(0,n1+c1*.06,u)+Math.max(0,u-20)*.42+150*sm(130,175,u-40*noise(z/210,side*5+sd))+Math.max(0,u-190)*1.15;let wa=prof(u);{const e=sm(3,22,u)*(1-sm(300,480,u));if(e>0)wa=prof(u+e*bosse(x,z,f+wa,w));}let h=f+Math.pow(cl(d/w,0,1.2),2)*Math.min(24,w*.3)*(w>200?.4:1)+wa;
  const sl=sm(0,14,u)*(1-sm(330,520,u));if(sl>0){const q=(h+14*noise(x/140,z/140))/34,i=Math.floor(q);h=mix(h,h+(i+sm(.1,.62,q-i)-q)*34,.55*sl);h=bancs(x,z,h,.6*sl);}return h;}
const LAC={x:120,z:5350+DZ,rx:560,rz:1050,y:22};
const PRE={x:-20,z:3400+DZ}; // cible d'atterrissage
function mtn(x,z){const wx=fbm(x/1500+3,z/1500,3)*700,wz=fbm(x/1500-8,z/1500+5,3)*700;
  const r=ridged((x+wx)/2500+1.7,(z+wz)/2500+.3,7);const m=.5+.5*noise(x/3600+9,z/3600+2);
  return 750+(C2?.42*Fs(z):0)+(850+1500*m)*Math.pow(r*1.12,1.35)+260*sm(-200,-1500,z);}
const bosse=(x,z,h,w)=>Math.min(1,w/75)*(9*noise((x+z)/64+h/71,(x-z)/64-h/88+5)+5*noise(h/47+3*noise(x/310,z/310),(x-z)/170+2));
const bancs=(x,z,h,k)=>{const q=(h+9*noise(x/210+4,z/210))/12.5,i=Math.floor(q),t=q-i;return h+(i+sm(.16,.6,t)-q)*12.5*k*(.55+.45*noise(x/90,z/90+h/60));};
function nat(x,z0){
  const ax=Math.abs(x);const z=z0+(z0<700?(noise(x/150+3,1.5)*34+noise(x/47,8.5)*10)*sm(14,90,ax)*sm(-160,-20,z0)*(1-sm(300,700,z0)):0);
  const f=mix(F(z),Fs(z),sm(70,430,ax-W(z))),w=W(z);const wn=fbm(x/170+4,z/170,4)*62+noise(x/31,z/31)*7;const side=x<cx(z)?0:1;
  const d=Math.abs(x-cx(z)),near=sm(.55*w,w,d);let u=d-w+wn*near*Math.min(1,w/60);
  const c1=C1(z)*(1+.35*noise(z/420+side*50,side*9+2)),c2=(170+110*noise(z/500+side*30+7,3.3))*sm(-120,60,z);
  const n1=30+16*noise(z/90,side*7+x/300);
  const prof=u=>c1*sm(0,n1+c1*.06,u)+Math.max(0,u-20)*.42+c2*sm(130,178+c2*.05,u-40*noise(z/210,side*5+1));let wall=prof(u);{const e=sm(3,22,u)*(1-sm(300,480,u))*sm(120,260,z);if(e>0)wall=prof(u+e*bosse(x,z,f+wall,w));}
  let fl=f+Math.pow(cl(d/w,0,1.2),2)*Math.min(26,w*.3)*(1-sm(3000+DZ,3300+DZ,z));
  let h=fl+wall;
  // falaise : corniches horizontales
  const sl=sm(0,14,u)*(1-sm(330,520,u));
  if(sl>0){const s=34,q=(h+14*noise(x/140,z/140))/s,i=Math.floor(q),t=q-i;const th=h+(i+sm(.1,.62,t)-q)*s;h=mix(h,th,.55*sl);h=bancs(x,z,h,.6*sl);}
  // grande face sous le départ : piliers et vires
  const fz=sm(4,30,z)*(1-sm(110,170,z));if(fz>0){const q=h/41+.6*noise(x/70,3),i=Math.floor(q),t=q-i;h=mix(h,(i+sm(.12,.6,t)-.6*noise(x/70,3))*41,.5*fz);h+=fz*(ridged(x/85,z/160+3,4)-.5)*52;}
  // hautes montagnes
  const k=sm(170,1150,u)*(z<0?sm(40,900,Math.hypot(x*.8,z)):1);const kk=Math.max(k,sm(6600+DZ,8000+DZ,z+.25*Math.abs(x)));
  if(kk>0)h=mix(h,Math.max(mtn(x,z),z<3000+DZ?h*.72:h*.4),kk);
  if(dansB(z0)&&x<700&&x>-3300)h=Math.min(h,bras(x,z0,bx(z0),pente(bx,z0),WB(z0),FB(z0)+Math.max(0,z0-3300)*1.5,240,3));
  if(dansF(z0)&&Math.abs(x)<1100)h=Math.min(h,bras(x,z0,fx(z0),pente(fx,z0),WF(z0),FF(z0),250,11));
  if(C2){const l=lame(x,z0);if(l&&l[1]>h)h=mix(h,l[1],l[0]);}
  return h;}
function base(x,z){let h=nat(x,z);for(const t of TUN)if(z>t.z0&&z<t.z1){const d=dT(t,x,z),w=t.w(z);if(d<w+90){const u=d-w+2.6*noise(x/17+z/13,z/19)+1.4*noise(x/6,z/7);h=Math.min(h,F(z)+2+Math.pow(cl(d/w),2)*5+Math.max(0,u)*9);}}return h;}
// zone couverte de chaque passage : la montagne dépasse nettement le haut de la voûte
for(const t of TUN){let a=0,m=[0,0];for(let z=t.z0;z<=t.z1;z+=2){const ok=z<t.z1&&nat(t.ax(z),z)>F(z)+t.H+12;if(ok&&!a)a=z;if(!ok&&a){if(z-a>m[1]-m[0])m=[a,z-2];a=0;}}[t.za,t.zb]=m;}
const couvert=(x,z)=>{for(const t of TUN)if(z>t.za&&z<t.zb&&dT(t,x,z)<t.w(z)+16+(nat(t.ax(z),z)-F(z))/7.5)return Math.max(1,Math.min(z-t.za,t.zb-z));return 0;};
function detail(x,z,h){const d=Math.abs(x-cx(z)),w=W(z);let inn=1-sm(w*.7,w*1.1,d),innB=0;if(dansB(z)){const wb=WB(z);innB=1-sm(wb*.7,wb*1.1,Math.abs(x-bx(z))*pente(bx,z));}
  const innF=dansF(z)?1-sm(WF(z)*.7,WF(z)*1.1,Math.abs(x-fx(z))*pente(fx,z)):0;
  let innT=0;for(const t of TUN)if(z>t.z0&&z<t.z1){const wt=t.w(z);innT=Math.max(innT,1-sm(wt*.8,wt*1.6,dT(t,x,z)));}
  const pre=sm(90,330,Math.hypot((x-PRE.x),(z-PRE.z)))*sm(70,240,Math.hypot(x-PREB.x,z-PREB.z));const flat=Math.max(sm(3000+DZ,3400+DZ,z)*inn,sm(2050,2350,z)*innB);inn=Math.max(inn,innB,innF,innT);
  const amp=mix(1,.22,flat)*pre*(1-.75*innT)*(1-.93*(1-sm(12,45,Math.hypot(x*.7,z+8)))*(z<3?1:0));
  h+=amp*(fbm(x/115+2,z/115,3)*20+fbm(x/24,z/24+8,3)*5.5+ (1-inn)*fbm(x/60,z/60+3,4)*16);
  // lit du torrent
  if(z>150){const r=Math.abs(x-riv(z)),rw=mix(5,11,sm(2700+DZ,3400+DZ,z));h-=(1-sm(rw*.6,rw*2.4,r))*mix(5,3.2,sm(2700+DZ,3400+DZ,z))*(z<4700+DZ?1:0);}
  if(z>980&&z<2720&&innB>0){const r=Math.abs(x-rivB(z))*pente(bx,z);h-=(1-sm(3.5,13,r))*4;}
  if(innB>.01&&z>2450){const l=Math.hypot((x-LACB.x)/LACB.rx,(z-LACB.z)/LACB.rz)+.12*noise(x/120,z/120);h=mix(h,Math.min(h,LACB.y-10),1-sm(.86,1.05,l));if(l>1&&l<1.5)h=Math.max(h,LACB.y+1.2);}
  const l=Math.hypot((x-LAC.x)/LAC.rx,(z-LAC.z)/LAC.rz)+.13*noise(x/210,z/210);h=mix(h,Math.min(h,LAC.y-16),1-sm(.86,1.05,l));
  if(z>3300+DZ&&l>1.0)h=Math.max(h,LAC.y+1.5+(z<4700+DZ?(-3)*(1-sm(8,24,Math.abs(x-riv(z)))):0));
  return h;}
// ---------- érosion par gouttes d'eau (grille 8 m) ----------
const EC=8,EW=(X1-X0)/EC+1,EH=(Z1-Z0)/EC+1;const T=2048,CX=(X1-X0)/T,CZ=(Z1-Z0)/T;
// rangées du maillage, serrées là où le relief change vite
const zr=[];{let z=Z0;const pas2=z=>z<-260?60:z<-45?14:z<190?3.2:z<1990?9:z<2120?3.4:z<2380?9:z<3240?6.5:z<3405?9:z<3515?2.6:z<4315?9:z<4435?3.4:z<4820?9:z<5690?6.5:z<6700?9:z<7500?20:62;
  while(z<Z1){zr.push(z);let s;if(C2)s=pas2(z);else if(z<-260)s=60;else if(z<-45)s=14;else if(z<190)s=3.2;else if(z<1425)s=8;else if(z<1530)s=3.4;else if(z<3500)s=8;else if(z<4300)s=20;else s=62;
  z+=s;}zr.push(Z1);}
const R=zr.length,K=304;const NS=2400,sx=[];for(let i=0;i<=NS;i++)sx.push(i/NS*2-1);// échantillonnage transversal non uniforme
const part8=n=>new Float64Array(new SharedArrayBuffer(n*8));
const part=n=>new Float32Array(new SharedArrayBuffer(n*4));
const S=isMainThread?{e0:part(EW*EH),er:part(EW*EH),hm:part(T*T),hr:C2?part(T*T):null,colX:part8(R*K),fin:part8(R),smX:part8(R*K),my:part(R*K),ny:part(T*T),cn:[0,1,2,3].map(()=>new Uint8Array(new SharedArrayBuffer(T*T))),mk:new Uint8Array(new SharedArrayBuffer(T*T*3))}:workerData.S;
const {e0,er,hm,hr,ny,cn,mk,colX,fin,smX,my}=S;
// répartit une boucle de lignes sur tous les cœurs
const enParallele=(job,n)=>{console.time(job);const ctr=new Int32Array(new SharedArrayBuffer(4));return Promise.all([...Array(NW)].map(()=>new Promise((ok,ko)=>{const w=new Worker(__filename,{workerData:{S,job,n,ctr,carte:CARTE}});w.on('error',ko);w.on('exit',ok);}))).then(()=>console.timeEnd(job));};
const lignes=f=>{const {n,ctr}=workerData;for(;;){const j=Atomics.add(ctr,0,1);if(j>=n)return;f(j);}};
const eros=(x,z)=>{const gx=cl((x-X0)/EC,0,EW-1.001),gz=cl((z-Z0)/EC,0,EH-1.001),i=gx|0,j=gz|0,a=gx-i,b=gz-j,o=j*EW+i;return (er[o]*(1-a)+er[o+1]*a)*(1-b)+(er[o+EW]*(1-a)+er[o+EW+1]*a)*b;};
const H=(x,z)=>Math.max(0,detail(x,z,base(x,z)+eros(x,z))),HN=(x,z)=>Math.max(0,detail(x,z,nat(x,z)+eros(x,z)));
function lumiere(){
// ---------- cartes 2048² ----------
const ho=hr||hm;const hq=(x,z)=>{const gx=cl((x-X0)/CX-.5,0,T-1.001),gz=cl((z-Z0)/CZ-.5,0,T-1.001),i=gx|0,j=gz|0,a=gx-i,b=gz-j,o=j*T+i;return (ho[o]*(1-a)+ho[o+1]*a)*(1-b)+(ho[o+T]*(1-a)+ho[o+T+1]*a)*b;};
const DIR=[...Array(10).keys()].map(k=>[Math.cos(k/10*6.2832+.2),Math.sin(k/10*6.2832+.2)]);
lignes(j=>{for(let i=0;i<T;i++){const o=j*T+i,x=X0+(i+.5)*CX,z=Z0+(j+.5)*CZ,h=hm[o];
  const l=hm[o-(i>0?1:0)],r=hm[o+(i<T-1?1:0)],u=hm[o-(j>0?T:0)],d=hm[o+(j<T-1?T:0)];let nx=(l-r)/(2*CX),nz=(u-d)/(2*CZ);const L=Math.hypot(nx,1,nz);nx/=L;nz/=L;ny[o]=1/L;
  let vis=1;const sh=Math.hypot(SUN[0],SUN[2]);for(let t=6,n=0;t<2600&&n<64;n++){const y=h+2+t*SUN[1]/sh,px=x+t*SUN[0]/sh,pz=z+t*SUN[2]/sh;if(px<X0||pz<Z0||y>3100+DZ*.5)break;const c=(y-hq(px,pz))/t;if(c<.045){vis=Math.min(vis,sm(-.03,.045,c));if(vis<=0)break;}t*=1.075;t+=2.5;}
  let ao=0;for(const[a,b]of DIR){let m=0;for(let t=7;t<420;t*=1.75){const s=(hq(x+a*t,z+b*t)-h)/t;if(s>m)m=s;}ao+=1-m/Math.sqrt(1+m*m);}ao/=10;
  let cv=C2?couvert(x,z):0;if(cv&&(h>F(z)+64||nat(x,z)<F(z)+45&&TUN.every(t=>dT(t,x,z)>t.w(z)+9)))cv=0;if(cv){vis=0;ao=.5*Math.exp(-cv/26);}else if(C2)ao=Math.max(ao,.24);
  cn[0][o]=Math.round((nx*.5+.5)*255);cn[1][o]=Math.round((nz*.5+.5)*255);cn[2][o]=Math.round(cl(ao)*255);cn[3][o]=Math.round(vis*255);
  const n1=fbm(x/240,z/240+5,4),n2=fbm(x/55+9,z/55,3),Y=ny[o];
  const bl=sm(.15,.5,blanc(x,z)+n1*.2),snow=Math.max(sm(1380+ALT,1980+ALT,h+n1*420+n2*130)*sm(.5,.72,Y+.08*n2+(h>2200+ALT?.08:0))*(cv?0:1),bl*sm(.34,.6,Y+.10*n2));
  const veg=(1-sm(1480+ALT,1800+ALT,h+n1*260))*sm(.52,.74,Y+.1*n2)*(cv?Math.exp(-cv/9):1);
  const iB=dansB(z)&&x<cx(z)-40,rv=iB?Math.min(Math.abs(x-riv(z)),Math.abs(x-rivB(z))*pente(bx,z)):Math.abs(x-riv(z)),pd=Math.min(Math.hypot(x-PRE.x,z-PRE.z),Math.hypot(x-PREB.x,z-PREB.z)*1.25),la=Math.min(Math.hypot((x-LAC.x)/LAC.rx,(z-LAC.z)/LAC.rz),Math.hypot((x-LACB.x)/LACB.rx,(z-LACB.z)/LACB.rz));
  let dc=Math.abs(x-cx(z));if(iB)dc=Math.min(dc,Math.abs(x-bx(z))*pente(bx,z));if(dansF(z))dc=Math.min(dc,Math.abs(x-fx(z))*pente(fx,z)*.9); for(const t of TUN)if(z>t.z0&&z<t.z1)dc=Math.min(dc,Math.max(0,dT(t,x,z)-t.w(z)-22));let forest=veg*(1-sm(1380+ALT,1620+ALT,h+n1*260))*sm(-.16,.1,fbm(x/330+20,z/330,3)+(z>3000+DZ&&dc<W(z)*.8||iB&&z>2150&&dc<WB(z)*.8?-.3:.12))*sm(.66,.78,Y);
  const rw=mix(5,11,sm(2700+DZ,3400+DZ,z)),berge=z>280&&z<4700+DZ?sm(rw*1.05,rw*2.3+5*n2,rv+n2*7):1,vegB=Math.min(berge,sm(1.0,1.05,la+n2*.03));
  forest*=sm(14,34,rv)*sm(210,330,pd)*(la<1.12?0:1)*(z<3000+DZ?sm(16,40,dc):1)*(1-sm(6800,7400,z)*.0);
  mk[o*3]=Math.round(cl(snow)*255);mk[o*3+1]=Math.round(cl(veg*vegB)*255);mk[o*3+2]=Math.round(cl(forest)*255);}});
}
function lisser(){for(let r=0;r<R;r++)for(let k=0;k<K;k++){let s=0,n=0;for(let d=-6;d<=6;d++){if(r+d<0||r+d>=R)continue;const w=7-Math.abs(d);n+=w;s+=colX[(r+d)*K+k]*w;}smX[r*K+k]=s/n;}}
(async()=>{
if(isMainThread){
await enParallele('base',EH);er.set(e0);console.time('erosion');
const cle=require('crypto').createHash('md5').update(Buffer.from(e0.buffer)).digest('hex'),fc=path.join(C,'erosion-'+cle+'.raw');
if(fs.existsSync(fc)){const b=fs.readFileSync(fc);er.set(new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length)));}else{
{const N=600000;for(let n=0;n<N;n++){let x=rnd()*(EW-3)+1,y=rnd()*(EH-3)+1,dx=0,dy=0,v=1,wa=1,s=0;
  for(let st=0;st<48;st++){const i=x|0,j=y|0,fx=x-i,fy=y-j,o=j*EW+i;const a=er[o],b=er[o+1],c=er[o+EW],d=er[o+EW+1];
    const gx=(b-a)*(1-fy)+(d-c)*fy,gy=(c-a)*(1-fx)+(d-b)*fx,h=(a*(1-fx)+b*fx)*(1-fy)+(c*(1-fx)+d*fx)*fy;
    dx=dx*.08-gx*.92;dy=dy*.08-gy*.92;const l=Math.hypot(dx,dy);if(l<1e-6)break;dx/=l;dy/=l;x+=dx;y+=dy;if(x<1||y<1||x>=EW-2||y>=EH-2)break;
    const i2=x|0,j2=y|0,gx2=x-i2,gy2=y-j2,o2=j2*EW+i2;const h2=(er[o2]*(1-gx2)+er[o2+1]*gx2)*(1-gy2)+(er[o2+EW]*(1-gx2)+er[o2+EW+1]*gx2)*gy2,dh=h2-h;
    const cap=Math.max(-dh/EC,.01)*v*wa*5;
    if(s>cap||dh>0){const q=dh>0?Math.min(dh,s):(s-cap)*.25;s-=q;er[o]+=q*(1-fx)*(1-fy);er[o+1]+=q*fx*(1-fy);er[o+EW]+=q*(1-fx)*fy;er[o+EW+1]+=q*fx*fy;}
    else{const q=Math.min((cap-s)*.28,-dh);s+=q;er[o]-=q*(1-fx)*(1-fy);er[o+1]-=q*fx*(1-fy);er[o+EW]-=q*(1-fx)*fy;er[o+EW+1]-=q*fx*fy;}
    v=Math.sqrt(Math.max(0,v*v-dh/EC*2))||0;v=Math.min(v,5);wa*=.985;}}}
fs.writeFileSync(fc,Buffer.from(er.buffer));}
console.timeEnd('erosion');
for(let j=0;j<EH;j++)for(let i=0;i<EW;i++){const x=X0+i*EC,z=Z0+j*EC,u=bord(x,z);er[j*EW+i]=cl(er[j*EW+i]-e0[j*EW+i],-90,60)*sm(60,420,u)*(z<250&&z>-200?sm(200,500,Math.abs(x)):1);}
await enParallele('cartes',T);await enParallele('lumiere',T);await enParallele('colonnes',R);lisser();await enParallele('sommets',R);console.time('ecriture');
}
if(!isMainThread&&workerData.job==='base')return lignes(j=>{for(let i=0;i<EW;i++)e0[j*EW+i]=base(X0+i*EC,Z0+j*EC);});
if(!isMainThread&&workerData.job==='cartes')return lignes(j=>{for(let i=0;i<T;i++){const x=X0+(i+.5)*CX,z=Z0+(j+.5)*CZ;hm[j*T+i]=H(x,z);if(hr)hr[j*T+i]=couvert(x,z)?HN(x,z):hm[j*T+i];}});
if(!isMainThread&&workerData.job==='colonnes')return lignes(r=>{const z=zr[r],c=cx(z),w=W(z);const xs=new Float64Array(NS+1),cd=new Float64Array(NS+1);
  for(let i=0;i<=NS;i++){const t=sx[i];const off=t*(900+3100*t*t);xs[i]=cl(c*(1-Math.abs(t))+off,X0,X1);}xs[0]=X0;xs[NS]=X1;
  let ph=H(xs[0],z);for(let i=1;i<=NS;i++){const h=H(xs[i],z),dx=Math.max(xs[i]-xs[i-1],1e-4),d=Math.max(0,bord((xs[i]+xs[i-1])/2,z)+w*.2);const sp=6.5+Math.pow(d/330,1.55)*17;
    cd[i]=cd[i-1]+(dx+.85*Math.min(Math.abs(h-ph),dx*9)*(1-.8*sm(500,1200,d)))/sp;ph=h;}
  const t=cd[NS];fin[r]=t;let i=0;for(let k=0;k<K;k++){const q=k/(K-1)*t;while(i<NS-1&&cd[i+1]<q)i++;colX[r*K+k]=mix(xs[i],xs[i+1],cl((q-cd[i])/(cd[i+1]-cd[i]||1)));}});
if(!isMainThread&&workerData.job==='sommets')return lignes(r=>{for(let k=0;k<K;k++)my[r*K+k]=H(smX[r*K+k],zr[r]);});
if(!isMainThread)return lumiere();
// ---------- maillage : rangées à z constant, sommets répartis selon la longueur d'arc (denses dans les falaises) ----------
console.log('rangées',R,'colonnes',K,'triangles',(R-1)*(K-1)*2);
const mesh=new Uint16Array(R*K*2);for(let i=0;i<R*K;i++){mesh[i*2]=Math.round((smX[i]-X0)/(X1-X0)*65535);mesh[i*2+1]=Math.round(my[i]/YMAX*65535);}
// atlas gris 4096² (nx | nz / ao | soleil)
const at=Buffer.alloc(4*T*T);for(let q=0;q<4;q++)for(let j=0;j<T;j++)at.set(cn[q].subarray(j*T,(j+1)*T),((q>>1)*T+j)*2*T+(q&1)*T);
const SUF=C2?'-gorge':'';console.timeEnd('ecriture');fs.writeFileSync(path.join(C,'gris4096'+SUF+'.raw'),at);fs.writeFileSync(path.join(C,'masques2048'+SUF+'.raw'),mk);
// ---------- hauteur identique au maillage affiché ----------
const HM=(x,z)=>{let a=0,b=R-1;while(b-a>1){const m=a+b>>1;zr[m]<=z?a=m:b=m;}const t=(z-zr[a])/(zr[a+1]-zr[a]);const q=r=>{let i=0,j=K-1;const c=smX.subarray(r*K,r*K+K);while(j-i>1){const m=i+j>>1;c[m]<=x?i=m:j=m;}const s=cl((x-c[i])/(c[i+1]-c[i]));return my[r*K+i]*(1-s)+my[r*K+i+1]*s;};return q(a)*(1-t)+q(a+1)*t;};
// ---------- sapins ----------
const tr=[];const occ=new Set();
for(let n=0;n<900000&&tr.length<33000;n++){const near=n%5!==0,br=!C2&&n%5>2;const z=br?760+rnd()*2750:200+rnd()*(near?4400+DZ:6800+DZ),x=br?bx(z)+(rnd()+rnd()-1)*(z>2000?800:560):near?cx(z)+(rnd()+rnd()-1)*(z>2900+DZ?1500:820):X0*.6+rnd()*(X1-X0)*.6;
  const i=((x-X0)/CX)|0,j=((z-Z0)/CZ)|0,f=mk[(j*T+i)*3+2]/255;if(rnd()>f*1.05-.05)continue;
  const g=near?7:15,key=Math.round(x/g)+'_'+Math.round(z/g);if(occ.has(key))continue;occ.add(key);
  const y=HM(x,z);const s=(11+rnd()*rnd()*17)*(1-.45*sm(1100+ALT,1600+ALT,y))*(near?1:1.25);tr.push([x,y-.5,z,s]);}
tr.sort((a,b)=>a[2]-b[2]);console.log('sapins',tr.length);
const tb=new Uint16Array(tr.length*4);tr.forEach((t,i)=>{tb[i*4]=Math.round((t[0]-X0)/(X1-X0)*65535);tb[i*4+1]=Math.round(t[1]/YMAX*65535);tb[i*4+2]=Math.round((t[2]-Z0)/(Z1-Z0)*65535);tb[i*4+3]=Math.round(t[3]*1000);});
// ---------- eau : torrent et cascades (rubans posés sur le relief) ----------
const torrent=[];for(let z=300;z<4420+DZ;z+=(C2?z>1990&&z<2125||z>4310&&z<4440:z>1430&&z<1530)?4:12){const x=riv(z);torrent.push([+x.toFixed(1),+HM(x,z).toFixed(1),z]);}
const torrentB=[];if(!C2)for(let z=980;z<2690;z+=z>1455&&z<1535?4:12){const x=rivB(z);torrentB.push([+x.toFixed(1),+HM(x,z).toFixed(1),z]);}
const casc=(z,side,x0,x1)=>{const o=[];const c=cx(z);for(let d=x1;d>=x0;d-=3){const x=c+side*d,y=HM(x,z);o.push([+x.toFixed(1),+y.toFixed(1),z]);}return o;};
const cascades=C2?[casc(1330,-1,40,170),casc(2260,1,50,190),casc(3180,1,36,170),casc(3960,-1,40,180),casc(4480,-1,70,210),casc(5250,-1,36,170)]:[casc(760,1,40,150),casc(2480,-1,40,170),casc(3700,-1,560,1000),casc(2050,1,30,130)];
// cascade gelée au fond de la Vallée blanche
if(!C2){const o=[];for(let d=700;d>=300;d-=4){const x=bx(2650)-d;o.push([+x.toFixed(1),+HM(x,2650).toFixed(1),2650]);}cascades.push(o);}
const trace=f=>[...Array(C2?190:90).keys()].map(i=>+f(i*40).toFixed(1));
// voûtes : [x, z, sol, plafond, demi-largeur du haut, hauteurs du dessus]
const voutes=TUN.map(t=>{const s=[],n=Math.max(6,Math.round((t.zb-t.za)/7));for(let i=0;i<=n;i++){const z=mix(t.za,t.zb,i/n),x=t.ax(z),w=t.w(z),p=pente(t.ax,z),dx=(t.ax(z+2)-t.ax(z-2))/4,l=Math.hypot(1,dx),f=F(z)+2,N=nat(x,z),L=w+16+Math.max(0,N-f)/7.5;
  s.push([x,z,HM(x,z),f+t.H+(t.id==='G'?36:t.id==='D'?34:0)*(1-sm(0,95,z-t.za)),w,L,...[...Array(17).keys()].map(i=>i/8-1).map(q=>HN(x+q*L/l,z-q*L*dx/l))].map(v=>+v.toFixed(1)));}console.log('voûte',t.id,t.za,t.zb,'longueur',(t.zb-t.za));return{id:t.id,H:t.H,s};});
const NOMF=C2?'gorge':'terrain2';fs.writeFileSync(path.join(A,NOMF+'.bin'),Buffer.concat([Buffer.from(mesh.buffer),Buffer.from(tb.buffer)]));
fs.writeFileSync(path.join(A,NOMF+'.json'),JSON.stringify({...(C2?{voutes,axeG:trace(TUN[0].ax),axeD:trace(TUN[2].ax)}:{}),X0,X1,Z0,Z1,YMAX,R,K,zr:zr.map(z=>+z.toFixed(2)),arbres:tr.length,soleil:SUN,lacs:C2?[LAC]:[LAC,LACB],cibles:C2?[PRE]:[PRE,PREB],torrents:C2?[torrent]:[torrent,torrentB],...(C2?{}:{axeB:trace(bx)}),axeF:trace(fx),cascades,axe:trace(cx)}));
// contrôle : la ligne de vol idéale (finesse 2) passe-t-elle au-dessus du relief ?
for(let z=0;z<3600+DZ;z+=200)console.log(z,'sol',HM(cx(z),z).toFixed(0),'g',HM(cx(z)-W(z)-60,z).toFixed(0),'d',HM(cx(z)+W(z)+60,z).toFixed(0),'±700',HM(cx(z)-700,z).toFixed(0),HM(cx(z)+700,z).toFixed(0));
if(C2)for(const t of TUN)for(let z=t.z0+20;z<t.z1;z+=t.id==='C'?12:60){const x=t.ax(z);console.log(t.id,z,'sol',HM(x,z).toFixed(0),'F',F(z).toFixed(0),'mur±w+8',HM(x-t.w(z)-12,z).toFixed(0),HM(x+t.w(z)+12,z).toFixed(0),'mont',HN(x,z).toFixed(0),z>t.za&&z<t.zb?'couvert':'');}
if(C2)for(let z=FZ0;z<FZ1;z+=80)console.log('F',z,'sol',HM(fx(z),z).toFixed(0),'g',HM(fx(z)-60,z).toFixed(0),'d',HM(fx(z)+60,z).toFixed(0));
if(!C2)for(let z=700;z<3500;z+=200)console.log('B',z,Math.round(bx(z)),'sol',HM(bx(z),z).toFixed(0),'g',HM(bx(z)-WB(z)*1.3-70,z).toFixed(0),'d',HM(bx(z)+WB(z)*1.3+70,z).toFixed(0),z>1590&&z<2730?'F '+Math.round(fx(z))+' sol '+HM(fx(z),z).toFixed(0)+' g '+HM(fx(z)-80,z).toFixed(0)+' d '+HM(fx(z)+80,z).toFixed(0):'');
for(const r of C2?[100,250,350,430,600,800]:[100,250,350,430]){console.log('z',zr[r],'finesse colonnes',(fin[r]/K).toFixed(2));}
console.log('départ',[-6,-3,0,3,6,10,20,30,40].map(z=>z+':'+HM(0,z).toFixed(1)).join(' '));
})();
