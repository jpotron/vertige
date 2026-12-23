// Le « Yahooo ! » du saut : une vraie petite voix de synthèse (souffle + cordes vocales + résonances de la bouche), calculée en direct.
const interp=(k,t)=>{let i=0;while(i<k.length-2&&t>k[i+1][0])i++;const a=k[i],b=k[i+1],u=Math.max(0,Math.min(1,(t-a[0])/(b[0]-a[0])));const s=u*u*(3-2*u);return a[1]+(b[1]-a[1])*s;};
export function yahou(SR,hasard=Math.random){
  const D=2.0,N=Math.floor(SR*D),o=new Float32Array(N),h=.94+hasard()*.12,lg=.92+hasard()*.2;const T=t=>t<.42?t:.42+(t-.42)*lg;
  // hauteur de la voix, volume voisé, souffle, puis formants (fréquences de résonance) au fil du temps : i-a-h-ou…
  const f0=[[0,205],[.10,250],[.27,300],[.36,290],[.46,350],[.62,415],[.95,405],[1.35,340],[1.72,215]].map(p=>[T(p[0]),p[1]*h]);
  const av=[[0,0],[.035,.75],[.12,1],[.25,.95],[.315,.12],[.36,.10],[.42,.9],[.55,1],[1.05,.85],[1.4,.5],[1.72,0]].map(p=>[T(p[0]),p[1]]);
  const ah=[[0,.02],[.25,.03],[.31,.42],[.37,.42],[.44,.06],[1.0,.05],[1.5,.07],[1.75,0]].map(p=>[T(p[0]),p[1]]);
  const F=[[[0,300],[.05,310],[.14,820],[.26,800],[.36,460],[.46,400],[.7,430],[1.2,400],[1.7,350]],[[0,2250],[.05,2150],[.15,1350],[.26,1250],[.36,1000],[.46,880],[.7,840],[1.2,860],[1.7,800]],[[0,3000],[.15,2600],[.4,2400],[1.7,2350]],[[0,3600],[1.7,3400]],[[0,4300],[1.7,4200]]].map(k=>k.map(p=>[T(p[0]),p[1]*(1+(h-1)*.4)]));
  const BW=[95,110,150,220,300],y1=[0,0,0,0,0],y2=[0,0,0,0,0];let ph=0,br=0,jit=0,g1=0,dc=0,m=0;
  for(let n=0;n<N;n++){const t=n/SR;jit+=(hasard()-.5)*.02-jit*.004;const vib=1+.017*Math.sin(2*Math.PI*5.8*t)*Math.min(1,Math.max(0,(t-.7)*3))+jit*.05;const p=interp(f0,t)*vib/SR;ph+=p;if(ph>=1)ph-=1;
    // impulsion des cordes vocales (Rosenberg), dérivée par le rayonnement des lèvres
    const q=.60,g=ph<q*.68?.5*(1-Math.cos(Math.PI*ph/(q*.68))):ph<q?Math.cos(Math.PI/2*(ph-q*.68)/(q*.32)):0;const dg=(g-g1)/(p*7);g1=g;br=br*.35+(hasard()*2-1)*.65;
    let x=dg*interp(av,t)+br*interp(ah,t)*(.5+.5*g)*1.1;
    for(let k=0;k<5;k++){const f=interp(F[k],t),r=Math.exp(-Math.PI*BW[k]/SR),B=2*r*Math.cos(2*Math.PI*f/SR),C=-r*r,A=1-B-C;const y=A*x+B*y1[k]+C*y2[k];y2[k]=y1[k];y1[k]=y;x=y;}
    dc+=(x-dc)*.004;o[n]=x-dc;m=Math.max(m,Math.abs(o[n]));}
  // niveau régulier (les voyelles ne s'écrasent pas entre elles), léger arrondi des crêtes seulement
  let ev=0;const at=1-Math.exp(-1/(SR*.012)),re=1-Math.exp(-1/(SR*.09));for(let n=0;n<N;n++){const v=Math.abs(o[n])/(m||1);ev+=(v-ev)*(v>ev?at:re);o[n]=Math.tanh(o[n]/(m||1)*.55/(ev*.75+.13))*.95*Math.min(1,(N-n)/(SR*.05));}return o;}
