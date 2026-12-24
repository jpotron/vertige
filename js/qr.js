// QR codes faits maison : écriture (niveau L, octets, versions 1 à 13) et lecture dans une image de l'appareil photo.
// [correction par bloc, blocs, octets par bloc, blocs plus longs d'un octet]
const TAB=[0,[7,1,19,0],[10,1,34,0],[15,1,55,0],[20,1,80,0],[26,1,108,0],[18,2,68,0],[20,2,78,0],[24,2,97,0],[30,2,116,0],[18,2,68,2],[20,4,81,0],[24,2,92,2],[26,4,107,0]];
const ALI=[0,[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50],[6,30,54],[6,32,58],[6,34,62]];
const EXP=new Uint8Array(512),LOG=new Uint8Array(256);{let x=1;for(let i=0;i<255;i++){EXP[i]=x;LOG[x]=i;x<<=1;if(x&256)x^=285;}for(let i=255;i<512;i++)EXP[i]=EXP[i-255];}
const mu=(a,b)=>a&&b?EXP[LOG[a]+LOG[b]]:0,inv=a=>EXP[255-LOG[a]];
const MASQUE=[(y,x)=>(y+x)%2===0,y=>y%2===0,(y,x)=>x%3===0,(y,x)=>(y+x)%3===0,(y,x)=>((y>>1)+(x/3|0))%2===0,(y,x)=>y*x%2+y*x%3===0,(y,x)=>(y*x%2+y*x%3)%2===0,(y,x)=>((y+x)%2+y*x%3)%2===0];
const bch=(v,g,n)=>{const l=32-Math.clz32(g);let r=v<<n;while(32-Math.clz32(r)>=l)r^=g<<(32-Math.clz32(r)-l);return v<<n|r;};
const format=m=>bch(8|m,0x537,10)^0x5412;   // niveau L = 01
// repères, pointillés, zones réservées d'une version : m = modules, r = réservé
function gabarit(v){const n=17+4*v,m=new Uint8Array(n*n),r=new Uint8Array(n*n),P=(y,x,b)=>{if(y>=0&&x>=0&&y<n&&x<n){m[y*n+x]=b;r[y*n+x]=1;}};
  for(const [Y,X]of[[0,0],[0,n-7],[n-7,0]])for(let y=-1;y<8;y++)for(let x=-1;x<8;x++){const d=Math.max(Math.abs(y-3),Math.abs(x-3));P(Y+y,X+x,d===2||d>3?0:1);}
  const A=ALI[v];for(const y of A)for(const x of A){if(r[y*n+x])continue;for(let j=-2;j<3;j++)for(let i=-2;i<3;i++)P(y+j,x+i,Math.max(Math.abs(i),Math.abs(j))===1?0:1);}
  for(let i=8;i<n-8;i++){if(!r[6*n+i])P(6,i,i%2?0:1);if(!r[i*n+6])P(i,6,i%2?0:1);}
  for(let i=0;i<9;i++){if(!r[8*n+i])P(8,i,0);if(!r[i*n+8])P(i,8,0);}for(let i=0;i<8;i++){P(8,n-1-i,0);P(n-1-i,8,0);}P(n-8,8,1);
  if(v>6){const b=bch(v,0x1f25,12);for(let i=0;i<18;i++){const k=b>>i&1,a=i/3|0,c=n-11+i%3;P(a,c,k);P(c,a,k);}}
  return{n,m,r};}
// positions des deux copies de l'information de format, du bit 0 au bit 14
const posFormat=n=>{const a=[],b=[];for(let i=0;i<15;i++){a.push(i<6?[i,8]:i<8?[i+1,8]:i===8?[8,7]:[8,14-i]);b.push(i<8?[8,n-1-i]:[n-15+i,8]);}return[a,b];};
// ordre de lecture des modules libres : colonnes par deux, en zigzag depuis le bas à droite
function*chemin({n,r}){let haut=true;for(let x=n-1;x>0;x-=2){if(x===6)x--;for(let i=0;i<n;i++){const y=haut?n-1-i:i;for(const c of[x,x-1])if(!r[y*n+c])yield y*n+c;}haut=!haut;}}
const blocs=v=>{const [e,b,d,p]=TAB[v];return{e,L:Array.from({length:b+p},(_,i)=>i<b?d:d+1)};};
export function ecrit(texte){const o=new TextEncoder().encode(texte);let v=1;const place=v=>blocs(v).L.reduce((a,b)=>a+b,0);while(v<14&&place(v)*8<4+(v>9?16:8)+o.length*8)v++;if(v>13)throw Error('texte trop long pour un QR code');
  const bits=[],met=(x,k)=>{for(let i=k-1;i>=0;i--)bits.push(x>>i&1);};met(4,4);met(o.length,v>9?16:8);for(const x of o)met(x,8);const tot=place(v)*8;for(let i=0;i<4&&bits.length<tot;i++)bits.push(0);while(bits.length%8)bits.push(0);for(let i=0;bits.length<tot;i++)met(i%2?17:236,8);
  const D=[];for(let i=0;i<tot;i+=8)D.push(parseInt(bits.slice(i,i+8).join(''),2));const {e,L}=blocs(v);let g=[1];for(let i=0;i<e;i++){const h=new Array(g.length+1).fill(0);g.forEach((c,k)=>{h[k]^=c;h[k+1]^=mu(c,EXP[i]);});g=h;}
  let q=0;const B=L.map(l=>D.slice(q,q+=l)),C=B.map(b=>{const r=[...b,...new Array(e).fill(0)];for(let i=0;i<b.length;i++){const c=r[i];if(c)for(let k=0;k<g.length;k++)r[i+k]^=mu(g[k],c);}return r.slice(b.length);}),S=[];
  for(let i=0;i<Math.max(...L);i++)for(const b of B)if(i<b.length)S.push(b[i]);for(let i=0;i<e;i++)for(const c of C)S.push(c[i]);
  const G=gabarit(v),n=G.n,brut=new Uint8Array(G.m);let k=0;for(const p of chemin(G)){brut[p]=k<S.length*8?S[k>>3]>>(7-(k&7))&1:0;k++;}
  let mieux=null,mb=1e9;for(let M=0;M<8;M++){const m=new Uint8Array(brut);for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(!G.r[y*n+x]&&MASQUE[M](y,x))m[y*n+x]^=1;const f=format(M);for(const c of posFormat(n))c.forEach(([y,x],i)=>m[y*n+x]=f>>i&1);const s=note(m,n);if(s<mb){mb=s;mieux=m;}}
  return{n,m:mieux};}
// pénalités de la norme : longues suites, pavés, faux repères, déséquilibre
function note(m,n){let s=0,noir=0;for(let t=0;t<2;t++)for(let a=0;a<n;a++){let c=-1,l=0,h=0;for(let b=0;b<n;b++){const k=t?m[b*n+a]:m[a*n+b];if(k===c){l++;if(l===5)s+=3;else if(l>5)s++;}else{c=k;l=1;}h=(h<<1|k)&2047;if(b>9&&(h===0b10111010000||h===0b00001011101))s+=40;if(!t)noir+=k;}}
  for(let y=1;y<n;y++)for(let x=1;x<n;x++){const k=m[y*n+x];if(k===m[y*n+x-1]&&k===m[y*n-n+x]&&k===m[y*n-n+x-1])s+=3;}return s+Math.floor(Math.abs(noir/(n*n)-.5)*20)*10;}
// dessine le code dans une toile, marge blanche comprise
export function dessine(cv,texte){const {n,m}=ecrit(texte),k=Math.max(4,Math.floor(720/(n+8)));cv.width=cv.height=(n+8)*k;const g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,cv.width,cv.height);g.fillStyle='#000';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(m[y*n+x])g.fillRect((x+4)*k,(y+4)*k,k,k);}

// ───── lecture ─────
// correction d'un bloc (Reed-Solomon) ; null si trop abîmé
function corrige(b,e){const S=[];let mal=0;for(let i=0;i<e;i++){let s=0;for(const c of b)s=mu(s,EXP[i])^c;S.push(s);mal|=s;}if(!mal)return b;
  let C=[1],B=[1],L=0,m=1,bb=1;for(let i=0;i<e;i++){let d=S[i];for(let k=1;k<=L;k++)d^=mu(C[k]||0,S[i-k]);if(!d){m++;continue;}const T=[...C],q=mu(d,inv(bb));B.forEach((c,k)=>{C[k+m]=(C[k+m]||0)^mu(q,c);});for(let k=0;k<C.length;k++)C[k]=C[k]||0;if(2*L<=i){L=i+1-L;B=T;bb=d;m=1;}else m++;}
  if(L*2>e)return null;const n=b.length,pos=[];for(let i=0;i<n;i++){let s=0;const x=EXP[(255-i)%255];for(let k=C.length-1;k>=0;k--)s=mu(s,x)^C[k];if(!s)pos.push(i);}if(pos.length!==L)return null;
  const O=[];for(let i=0;i<e;i++){let s=0;for(let k=0;k<=i;k++)s^=mu(S[i-k],C[k]||0);O.push(s);}const r=[...b];
  for(const i of pos){const x=EXP[(255-i)%255];let a=0,d=0;for(let k=e-1;k>=0;k--)a=mu(a,x)^O[k];for(let k=1;k<C.length;k+=2)d^=mu(C[k],puis(x,k-1));if(!d)return null;r[n-1-i]^=mu(EXP[i%255],mu(a,inv(d)));}
  for(let i=0;i<e;i++){let s=0;for(const c of r)s=mu(s,EXP[i])^c;if(s)return null;}return r;}
const puis=(x,k)=>k===0?1:x?EXP[LOG[x]*k%255]:0;
const poids=x=>{let n=0;while(x){x&=x-1;n++;}return n;};
// modules (0/1) d'une version donnée → texte
function dechiffre(m,v){const G=gabarit(v),n=G.n;let M=-1,md=4;for(const c of posFormat(n)){let f=0;c.forEach(([y,x],i)=>f|=m[y*n+x]<<i);for(let k=0;k<8;k++){const d=poids(f^format(k));if(d<md){md=d;M=k;}}}if(M<0)return null;
  const {e,L}=blocs(v),tot=L.reduce((a,b)=>a+b,0)+e*L.length,S=new Uint8Array(tot);let k=0;for(const p of chemin(G)){if(k>=tot*8)break;const y=p/n|0,x=p%n;S[k>>3]|=(m[p]^(MASQUE[M](y,x)?1:0))<<(7-(k&7));k++;}
  const B=L.map(()=>[]);let q=0;for(let i=0;i<Math.max(...L);i++)B.forEach((b,j)=>{if(i<L[j])b.push(S[q++]);});for(let i=0;i<e;i++)for(const b of B)b.push(S[q++]);
  const D=[];for(let j=0;j<B.length;j++){const r=corrige(B[j],e);if(!r)return null;D.push(...r.slice(0,L[j]));}
  let p=0;const lit=k=>{let x=0;for(let i=0;i<k;i++,p++)x=x<<1|(D[p>>3]>>(7-(p&7))&1);return x;};if(lit(4)!==4)return null;const l=lit(v>9?16:8);if(l*8+p>D.length*8)return null;const o=new Uint8Array(l);for(let i=0;i<l;i++)o[i]=lit(8);try{return new TextDecoder('utf-8',{fatal:true}).decode(o);}catch{return null;}}
// transformation du plan qui envoie 4 points sur 4 autres
function plan(A,B){const M=[];for(let i=0;i<4;i++){const [x,y]=A[i],[u,v]=B[i];M.push([x,y,1,0,0,0,-u*x,-u*y,u],[0,0,0,x,y,1,-v*x,-v*y,v]);}
  for(let c=0;c<8;c++){let p=c;for(let r=c+1;r<8;r++)if(Math.abs(M[r][c])>Math.abs(M[p][c]))p=r;if(Math.abs(M[p][c])<1e-9)return null;[M[c],M[p]]=[M[p],M[c]];for(let r=0;r<8;r++){if(r===c)continue;const f=M[r][c]/M[c][c];if(f)for(let k=c;k<9;k++)M[r][k]-=f*M[c][k];}}
  const h=M.map((r,i)=>r[8]/r[i]);return(x,y)=>{const w=h[6]*x+h[7]*y+1;return[(h[0]*x+h[1]*y+h[2])/w,(h[3]*x+h[4]*y+h[5])/w];};}
// image : {data (RVBA), width, height} → texte du QR code, ou null
export function lit({data,width:W,height:H}){const g=new Uint8Array(W*H);for(let i=0,k=0;i<g.length;i++,k+=4)g[i]=(data[k]*77+data[k+1]*150+data[k+2]*29)>>8;
  // noir ou blanc selon la moyenne des alentours
  const I=new Float64Array((W+1)*(H+1));for(let y=0;y<H;y++){let s=0;for(let x=0;x<W;x++){s+=g[y*W+x];I[(y+1)*(W+1)+x+1]=I[y*(W+1)+x+1]+s;}}
  for(const part of[8,3.5]){const R=Math.round(Math.min(W,H)/part),b=new Uint8Array(W*H);for(let y=0;y<H;y++){const y0=Math.max(0,y-R),y1=Math.min(H,y+R+1);for(let x=0;x<W;x++){const x0=Math.max(0,x-R),x1=Math.min(W,x+R+1),s=I[y1*(W+1)+x1]-I[y0*(W+1)+x1]-I[y1*(W+1)+x0]+I[y0*(W+1)+x0];b[y*W+x]=g[y*W+x]*(x1-x0)*(y1-y0)<s*.94?1:0;}}const t=cherche(b,W,H);if(t)return t;}return null;}
function cherche(b,W,H){const at=(x,y)=>{x|=0;y|=0;return x<0||y<0||x>=W||y>=H?0:b[y*W+x];};
  // suites noir-blanc-noir-blanc-noir de proportions 1:1:3:1:1
  const juste=c=>{const t=c[0]+c[1]+c[2]+c[3]+c[4];if(t<7)return 0;const u=t/7,e=u*.62;return Math.abs(c[0]-u)<e&&Math.abs(c[1]-u)<e&&Math.abs(c[2]-3*u)<e*2.4&&Math.abs(c[3]-u)<e&&Math.abs(c[4]-u)<e?u:0;};
  const croise=(x,y,dx,dy,max)=>{const c=[0,0,0,0,0];if(!at(x,y))return null;let a=0,k=2;for(let s=1;;s++){const p=at(x-dx*s,y-dy*s),hors=x-dx*s<0||y-dy*s<0;if(k===2?!p:k===1?p:!p||hors){if(k===0||hors)break;k--;}c[k]++;if(c[k]>max)return null;}const av=c[2];k=2;c[2]++;for(let s=1;;s++){const p=at(x+dx*s,y+dy*s),hors=x+dx*s>=W||y+dy*s>=H;if(k===2?!p:k===3?p:!p||hors){if(k===4||hors)break;k++;}c[k]++;if(c[k]>max*2)return null;}const u=juste(c);return u?{u,d:(c[2]-1-av-av)/2}:null;};
  const R=[];const pasY=Math.max(1,H/360|0);for(let y=0;y<H;y+=pasY){let c=[0,0,0,0,0],k=0,x=0;const L=[];let d=0;for(x=1;x<=W;x++)if(x===W||b[y*W+x]!==b[y*W+d]){L.push([d,x-d,b[y*W+d]]);d=x;}
    for(let i=0;i+4<L.length;i++){if(!L[i][2])continue;c=[L[i][1],L[i+1][1],L[i+2][1],L[i+3][1],L[i+4][1]];const u=juste(c);if(!u)continue;let cx=L[i+2][0]+L[i+2][1]/2;const V=croise(cx|0,y,0,1,u*5);if(!V)continue;const cy=y+V.d+.5,Z=croise(cx|0,cy|0,1,0,u*5);if(!Z)continue;cx=(cx|0)+Z.d+.5;const t=(V.u+Z.u)/2;if(Math.abs(V.u-Z.u)>t*.6)continue;
      const o=R.find(o=>Math.hypot(o.x-cx,o.y-cy)<o.u*2.5&&Math.abs(o.u-t)<o.u*.6);if(o){o.x=(o.x*o.n+cx)/(o.n+1);o.y=(o.y*o.n+cy)/(o.n+1);o.u=(o.u*o.n+t)/(o.n+1);o.n++;}else R.push({x:cx,y:cy,u:t,n:1});}}
  R.sort((a,c)=>c.n-a.n);const F=R.slice(0,9),T=[];for(let i=0;i<F.length;i++)for(let j=i+1;j<F.length;j++)for(let k=j+1;k<F.length;k++){const p=[F[i],F[j],F[k]],um=Math.max(...p.map(o=>o.u)),ui=Math.min(...p.map(o=>o.u));if(um>ui*1.8)continue;
      const D=[[0,1,2],[0,2,1],[1,2,0]].map(([a,c,o])=>[Math.hypot(p[a].x-p[c].x,p[a].y-p[c].y),a,c,o]).sort((a,c)=>c[0]-a[0]),[h,a,c,o]=D[0],r=h/Math.hypot(D[1][0],D[2][0]),q=D[1][0]/D[2][0];if(r<.75||r>1.25||q>1.7||D[2][0]<(um+ui)/2*10)continue;T.push({s:Math.abs(1-r)+(q-1)*.6+(um/ui-1)*.5-Math.min(...p.map(o=>o.n))*.01,o:p[o],a:p[a],c:p[c]});}
  T.sort((a,c)=>a.s-c.s);for(const t of T.slice(0,5)){let {o,a,c}=t;if((a.x-o.x)*(c.y-o.y)-(a.y-o.y)*(c.x-o.x)<0)[a,c]=[c,a];   // a = haut droite, c = bas gauche
    // module mesuré le long de chaque côté : la perspective les rend inégaux
    const lon=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y),pas=(p,q)=>{const l=lon(p,q),dx=(q.x-p.x)/l,dy=(q.y-p.y)/l;const bord=(p,s)=>{let k=0,i=0,v=1;for(;i<l;i+=.25){const z=at(p.x+dx*i*s,p.y+dy*i*s);if(z!==v){v=z;if(++k===3)break;}}return i/3.5;};return(bord(p,1)+bord(p,-1)+bord(q,1)+bord(q,-1))/4;};
    const nm=(lon(o,a)/pas(o,a)+lon(o,c)/pas(o,c))/2+7,v0=Math.round((nm-17)/4);for(const v of[v0,v0+1,v0-1,v0+2,v0-2]){if(v<1||v>13)continue;const n=17+4*v,ex=[(a.x-o.x)/(n-7),(a.y-o.y)/(n-7)],ey=[(c.x-o.x)/(n-7),(c.y-o.y)/(n-7)];
      const coins=[[3.5,3.5],[n-3.5,3.5],[3.5,n-3.5]],vus=[[o.x,o.y],[a.x,a.y],[c.x,c.y]],essais=[];
      if(v>1){// petit repère en bas à droite : on compare à son dessin tout autour de l'endroit prévu
        const x0=o.x+ex[0]*(n-10)+ey[0]*(n-10),y0=o.y+ex[1]*(n-10)+ey[1]*(n-10),L=[],Q=Math.min(9,3+n*.12);for(let j=-Q;j<=Q;j+=.5)for(let i=-Q;i<=Q;i+=.5){const x=x0+ex[0]*i+ey[0]*j,y=y0+ex[1]*i+ey[1]*j;if(!at(x,y))continue;let s=0;for(let q=-2;q<3;q++)for(let p=-2;p<3;p++)if(at(x+ex[0]*p+ey[0]*q,y+ex[1]*p+ey[1]*q)===(Math.max(Math.abs(p),Math.abs(q))===1?0:1))s++;if(s>20)L.push([s-Math.hypot(i,j)*.12,x,y]);}
        L.sort((a,c)=>c[0]-a[0]);const G=[];for(const l of L){const g=G.find(g=>Math.hypot(g[0]/g[2]-l[1],g[1]/g[2]-l[2])<Math.hypot(...ex)*1.6);if(g){if(l[0]>g[3]-2.5){g[0]+=l[1];g[1]+=l[2];g[2]++;}}else if(G.length<3)G.push([l[1],l[2],1,l[0]]);}for(const g of G)essais.push([[n-6.5,n-6.5],[g[0]/g[2],g[1]/g[2]]]);}
      essais.push([[n-3.5,n-3.5],[a.x+c.x-o.x,a.y+c.y-o.y]]);
      for(const [q,p]of essais){const f=plan([...coins,q],[...vus,p]);if(!f)continue;const m=new Uint8Array(n*n);for(let y=0;y<n;y++)for(let x=0;x<n;x++){let s=0;for(const [i,j]of[[.5,.5],[.32,.5],[.68,.5],[.5,.32],[.5,.68]]){const [u,w]=f(x+i,y+j);s+=at(u,w);}m[y*n+x]=s>2?1:0;}const r=dechiffre(m,v);if(r!==null)return r;}}}
  return null;}
