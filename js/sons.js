// Tous les sons sont fabriqués en direct : vent, tissu, cœur, parachute, choc.
import {yahou} from './cri.js';
const cris=[];let nCri=0;
let C,G,vent,fV,vent2,fV2,tissu,gT,coupe=false;const cl=(v,a,b)=>v<a?a:v>b?b:v;
function bruitBuf(s){const b=C.createBuffer(1,C.sampleRate*s,C.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;l=l*.6+w*.4;d[i]=l;}return b;}
const boucle=(buf,type,f,q)=>{const s=C.createBufferSource();s.buffer=buf;s.loop=true;const F=C.createBiquadFilter();F.type=type;F.frequency.value=f;F.Q.value=q;const g=C.createGain();g.gain.value=0;s.connect(F).connect(g).connect(G);s.start();return[g,F];};
export const sons={
  init(){try{if(C){C.resume();return;}C=new(window.AudioContext||window.webkitAudioContext)();G=C.createGain();G.gain.value=coupe?0:.8;const k=C.createDynamicsCompressor();G.connect(k).connect(C.destination);const b=bruitBuf(3);[vent,fV]=boucle(b,'bandpass',300,.5);[vent2,fV2]=boucle(b,'bandpass',1500,1.1);[tissu]=boucle(b,'lowpass',180,.7);
      const o=C.createOscillator();gT=C.createGain();o.type='sawtooth';o.frequency.value=21;gT.gain.value=0;o.connect(gT).connect(tissu.gain);o.start();}catch(e){C=null;}},
  maj(V,prox,ailes){if(!C)return;const t=C.currentTime,k=cl(V/80,0,1.1);vent.gain.setTargetAtTime(.10+k*k*1.6,t,.12);fV.frequency.setTargetAtTime(220+k*700,t,.12);vent2.gain.setTargetAtTime(k*k*k*.85+prox*.6,t,.08);fV2.frequency.setTargetAtTime(900+k*1700+prox*500,t,.08);tissu.gain.setTargetAtTime(ailes*k*.5,t,.1);gT.gain.setTargetAtTime(ailes*k*.35,t,.1);},
  coup(f0,f1,d,vol,type='sine'){if(!C)return;const t=C.currentTime,o=C.createOscillator(),g=C.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.008);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(G);o.start(t);o.stop(t+d+.02);},
  souffle(f0,f1,d,vol){if(!C)return;const t=C.currentTime,s=C.createBufferSource(),F=C.createBiquadFilter(),g=C.createGain();s.buffer=bruitBuf(d+.1);F.type='bandpass';F.Q.value=.8;F.frequency.setValueAtTime(f0,t);F.frequency.exponentialRampToValueAtTime(f1,t+d);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(F).connect(g).connect(G);s.start(t);},
  // le cri, puis son écho renvoyé par les parois
  prepareCri(){while(cris.length<3)cris.push(yahou(24000));},
  cri(){if(!C)return;this.prepareCri();const d=cris[nCri++%3],b=C.createBuffer(1,d.length,24000);b.copyToChannel(d,0);const s=C.createBufferSource(),g=C.createGain();s.buffer=b;g.gain.value=1.15;s.connect(g).connect(G);for(const[r,v,f,p]of[[.62,.42,1500,-.7],[1.15,.24,1050,.7],[1.85,.13,750,-.3]]){const l=C.createDelay(3),F=C.createBiquadFilter(),k=C.createGain();l.delayTime.value=r;F.type='lowpass';F.frequency.value=f;k.gain.value=v;s.connect(l).connect(F).connect(k);if(C.createStereoPanner){const P=C.createStereoPanner();P.pan.value=p;k.connect(P).connect(G);}else k.connect(G);}s.start(C.currentTime+.10);},
  coeur(){this.coup(62,38,.16,.9);setTimeout(()=>this.coup(54,34,.18,.6),190);},
  saut(){this.souffle(300,1400,.6,.5);},ouverture(){this.souffle(500,2600,.45,1.2);setTimeout(()=>{this.coup(130,42,.35,1.2);this.souffle(1800,300,.5,1.6);},480);},
  choc(){this.coup(110,28,.5,1.6);this.souffle(900,120,.6,2);},pose(){this.coup(90,45,.18,.8);this.souffle(700,250,.25,.6);},
  bonus(n=0){[0,4,7,12].forEach((k,i)=>setTimeout(()=>this.coup(523*2**((k+n)/12),523*2**((k+n)/12),.35,.16,'triangle'),i*70));},
  get coupe(){return coupe;},basculer(){coupe=!coupe;if(C)G.gain.setTargetAtTime(coupe?0:.8,C.currentTime,.05);return coupe;},
  pause(p){if(C)p?C.suspend():C.resume();}};
