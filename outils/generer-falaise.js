// Matière de falaise (bancs, fractures, facettes), répétable : node outils/generer-falaise.js → outils/cartes/falaise.raw (atelier.html?quoi=falaise en fait une image)
// rouge, vert = relief ; bleu = teinte × creux
const fs=require('fs'),path=require('path');const {Worker,isMainThread,workerData:W}=require('worker_threads');const N=+process.argv[2]||(W&&W.N)||2048;
let sd=77;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
const cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,sm=(a,b,x)=>{const t=cl((x-a)/(b-a));return t*t*(3-2*t);},mix=(a,b,t)=>a+(b-a)*t;
const h2=(i,j,s)=>{let h=(i*374761393+j*668265263+s*1274126177)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296;};
// bruit répétable : px cases en largeur, py en hauteur
function bn(u,v,px,py,s){const x=u*px,y=v*py,i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,a=f*f*(3-2*f),b=g*g*(3-2*g),w=(i,p)=>((i%p)+p)%p;const q=(m,n)=>h2(w(i+m,px),w(j+n,py),s);return(q(0,0)*(1-a)+q(1,0)*a)*(1-b)+(q(0,1)*(1-a)+q(1,1)*a)*b;}
const fb=(u,v,px,py,s,o)=>{let r=0,a=.5,t=0;for(let k=0;k<o;k++){r+=a*bn(u,v,px<<k,py<<k,s+k);t+=a;a*=.55;}return r/t;};
// facettes : cellules inclinées au hasard → plans cassés de la roche ; renvoie [hauteur, distance à la fracture]
function facette(u,v,px,py,s,inc){const x=u*px,y=v*py,i=Math.floor(x),j=Math.floor(y);let d1=9,d2=9,h=0;for(let m=-1;m<=1;m++)for(let n=-1;n<=1;n++){const a=(((i+m)%px)+px)%px,b=(((j+n)%py)+py)%py;const cx=i+m+h2(a,b,s)-x,cy=j+n+h2(a,b,s+1)-y,d=Math.abs(cx)*.55+Math.hypot(cx,cy)*.6;if(d<d1){d2=d1;d1=d;h=(h2(a,b,s+2)-.5)+(cx*(h2(a,b,s+3)-.5)+cy*(h2(a,b,s+4)-.62))*inc;}else if(d<d2)d2=d;}return[h,d2-d1];}
const part=n=>new Float32Array(new SharedArrayBuffer(n*4));const H=W?W.H:part(N*N),C=W?W.C:part(N*N);
// strates : bruit très étiré à l'horizontale, transformé en marches douces d'épaisseurs inégales
const TY=(()=>{const t=[0];while(t[t.length-1]<.965)t.push(t[t.length-1]+.022+.10*rnd()*rnd());t[t.length-1]=1;return t.map((y,i)=>({y,p:rnd(),c:rnd()}));})();
function ligne(j){for(let i=0;i<N;i++){const u=i/N,v=1-j/N;
  let y=v+.075*(fb(u,v,2,2,5,3)-.5)+.022*(fb(u,v,11,8,9,4)-.5);y=((y%1)+1)%1;let k=0;while(k<TY.length-2&&y>TY[k+1].y)k++;const t=(y-TY[k].y)/(TY[k+1].y-TY[k].y),force=sm(.30,.66,fb(u,v,3,9,21,3));
  // gros piliers et dièdres : grandes facettes plus hautes que larges, contours déformés
  const du=.030*(fb(u,v,10,7,31,3)-.5),dv=.045*(fb(u,v,8,9,35,3)-.5);
  const[a0,e0]=facette(u+du,v+dv,7,3,41,2.0),[a1,e1]=facette(u+du*.8,v+dv*.6,19,11,81,1.9),[a2,e2]=facette(u+du*.5,v+dv*.4,47,34,91,1.7),[a3,e3]=facette(u+du*.2,v+dv*.2,121,96,101,1.5);
  let h=.62*a0+.30*a1+.13*a2+.05*a3;
  const f0=1-sm(0,.07,e0),f1=(1-sm(0,.07,e1))*sm(.42,.6,bn(u,v,9,7,45)),f2=1-sm(0,.10,e2);h-=.13*f0+.075*f1+.022*f2;
  // banc : avance en haut, se creuse à la base, plus ou moins marqué selon l'endroit
  h+=force*(.20*TY[k].p*sm(0,.22,t)*(1-.7*sm(.72,1,t))+.10*sm(0,.12,t))+.13*(fb(u+du,v,3,44,111,4)-.5)+.10*(fb(u,v,16,16,117,5)-.5)+.04*(fb(u,v,110,130,121,3)-.5);
  H[j*N+i]=h;C[j*N+i]=(.86+.20*force*(TY[k].c-.5)+.30*(fb(u,v,4,5,131,5)-.5)+.22*(fb(u+du,v,3,30,135,4)-.5)+.20*(fb(u,v,70,70,141,3)-.5)+.16*a1)*(1-.30*f0)*(1-.28*f1)*(1-.12*f2);}}
if(!isMainThread){for(;;){const j=Atomics.add(W.n,0,1);if(j>=N)break;ligne(j);}return;}
const cpt=new Int32Array(new SharedArrayBuffer(4));Promise.all([...Array(Math.max(2,require('os').cpus().length-1))].map(()=>new Promise((ok,ko)=>{const w=new Worker(__filename,{workerData:{N,H,C,n:cpt}});w.on('error',ko);w.on('exit',ok);}))).then(()=>{
// creux : différence avec la moyenne autour, à trois tailles
const flou=(S,r)=>{const o=new Float32Array(N*N),p=new Float32Array(N*N),n=2*r+1;for(let j=0;j<N;j++){let s=0;for(let i=-r;i<=r;i++)s+=S[j*N+((i+N)%N)];for(let i=0;i<N;i++){o[j*N+i]=s/n;s+=S[j*N+(i+r+1)%N]-S[j*N+(i-r+N)%N];}}for(let i=0;i<N;i++){let s=0;for(let j=-r;j<=r;j++)s+=o[((j+N)%N)*N+i];for(let j=0;j<N;j++){p[j*N+i]=s/n;s+=o[((j+r+1)%N)*N+i]-o[((j-r+N)%N)*N+i];}}return p;};
const F=[5,18,60].map(r=>Math.max(1,Math.round(r*N/2048))).map(r=>flou(flou(H,r),r));
// coulures sombres sous les saillies
const O=Buffer.alloc(N*N*3);let mo=0;const L=new Float32Array(N*N);
for(let j=0;j<N;j++)for(let i=0;i<N;i++){const o=j*N+i,h=H[o];const ao=cl(1+1.5*Math.min(0,h-F[0][o])+1.35*Math.min(.02,h-F[1][o])+1.0*Math.min(.05,h-F[2][o]),.16,1.15);const u=i/N,v=1-j/N,co=sm(.52,.72,fb(u,v,40,3,151,3))*sm(.42,.62,fb(u,v,4,4,161,2));L[o]=cl(C[o]*ao*(1-.34*co),.05,1.4);mo+=L[o];}
mo/=N*N;const K=N*.0165;let mx=0;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const o=j*N+i,l=H[j*N+(i+N-1)%N],r=H[j*N+(i+1)%N],up=H[((j+N-1)%N)*N+i],dn=H[((j+1)%N)*N+i];let nx=(l-r)*K,ny=(dn-up)*K;const q=Math.hypot(nx,ny,1);nx/=q;ny/=q;O[o*3]=Math.round((nx*.5+.5)*255);O[o*3+1]=Math.round((ny*.5+.5)*255);O[o*3+2]=Math.round(cl(L[o]/mo*.5)*255);mx+=Math.hypot(nx,ny);}
fs.writeFileSync(path.join(__dirname,'cartes','falaise.raw'),O);console.log('falaise',N,'moyenne',mo.toFixed(3),'pente moyenne',(mx/N/N).toFixed(3));
});
