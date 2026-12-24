// Liaison directe entre deux téléphones sur le même Wi-Fi (WebRTC), sans aucun serveur : chacun montre un QR code à l'autre.
// Un code ne contient que l'indispensable (adresse sur le Wi-Fi, empreinte, mot de passe de liaison) : il tient dans un petit QR code.
export const VERSION=34;
const LIEN='https://jpotron.github.io/vertige/#duo=';
const b64=o=>btoa(String.fromCharCode(...o)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),oct=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const B='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
// adresse d'un réseau local ; les données mobiles et l'Internet public ne servent à rien ici
const rang=a=>/^192\.168\./.test(a)?0:/^172\.(1[6-9]|2\d|3[01])\./.test(a)?1:/^10\./.test(a)?2:/\.local$/.test(a)?3:9;
// description WebRTC → octets
function serre(sdp,type){const v=k=>(sdp.match(new RegExp('a='+k+':(.*)'))||[])[1]?.trim(),u=v('ice-ufrag'),p=v('ice-pwd'),f=(v('fingerprint')||'').split(' ')[1];if(!u||!p||!f)throw Error('liaison impossible');
  const C=[...sdp.matchAll(/a=candidate:\S+ 1 (udp|UDP) \d+ (\S+) (\d+) typ host/g)].map(m=>[m[2],+m[3]]).filter(([a])=>rang(a)<9||/^[\d.]+$/.test(a)).sort((a,b)=>rang(a[0])-rang(b[0])).slice(0,3);
  const o=[VERSION<<2|(type==='offer'?0:1)],t=s=>{const x=[...s].map(c=>B.indexOf(c));if(s.length%4||x.includes(-1)){o.push(128|s.length,...[...s].map(c=>c.charCodeAt(0)));return;}o.push(s.length);for(let i=0;i<x.length;i+=4)o.push(x[i]<<2|x[i+1]>>4,(x[i+1]&15)<<4|x[i+2]>>2,(x[i+2]&3)<<6|x[i+3]);};t(u);t(p);o.push(...f.split(':').map(h=>parseInt(h,16)));
  for(const [a,port]of C){if(/\.local$/.test(a))o.push(2,...a.slice(0,-6).replace(/-/g,'').match(/../g).map(h=>parseInt(h,16)));else o.push(1,...a.split('.').map(Number));o.push(port>>8,port&255);}
  return{o:Uint8Array.from(o),n:C.length};}
// octets → description WebRTC
function ouvre(o){let i=0;const e=o[i++];if(e>>2!==VERSION)throw Error('version');const type=e&1?'answer':'offer',t=()=>{const l=o[i++];let s='';if(l&128){for(let k=0;k<(l&127);k++)s+=String.fromCharCode(o[i++]);return s;}for(let k=0;k<l;k+=4){const [a,b,c]=[o[i++],o[i++],o[i++]];s+=B[a>>2]+B[(a&3)<<4|b>>4]+B[(b&15)<<2|c>>6]+B[c&63];}return s;},u=t(),p=t(),h=x=>x.toString(16).padStart(2,'0'),f=[...o.slice(i,i+32)].map(x=>h(x).toUpperCase()).join(':');i+=32;const C=[];
  while(i<o.length){const g=o[i++];let a;if(g===1)a=[...o.slice(i,i+=4)].join('.');else if(g===2){const s=[...o.slice(i,i+=16)].map(h).join('');a=[s.slice(0,8),s.slice(8,12),s.slice(12,16),s.slice(16,20),s.slice(20)].join('-')+'.local';}else throw Error('code illisible');C.push([a,o[i++]<<8|o[i++]]);}
  if(!u||!p||i!==o.length||f.length!==95)throw Error('code illisible');
  return{type,sdp:['v=0','o=- 4611731400430051336 2 IN IP4 127.0.0.1','s=-','t=0 0','a=group:BUNDLE 0','a=msid-semantic: WMS','m=application 9 UDP/DTLS/SCTP webrtc-datachannel','c=IN IP4 0.0.0.0',...C.map(([a,p],k)=>`a=candidate:${k+1} 1 udp ${2122260223-k*256} ${a} ${p} typ host generation 0`),'a=ice-ufrag:'+u,'a=ice-pwd:'+p,'a=fingerprint:sha-256 '+f,'a=setup:'+(type==='offer'?'actpass':'active'),'a=mid:0','a=sctp-port:5000','a=max-message-size:262144',''].join('\r\n')};}
// ce qu'on lit dans un QR code ou un texte collé : adresse complète du jeu ou code seul
export const extrait=t=>{const m=String(t||'').trim().match(/(?:#duo=|^)([\w-]{60,})$/);return m?m[1]:null;};
export const sens=c=>{try{const o=oct(c);return o[0]>>2!==VERSION?'version':o[0]&1?'reponse':'offre';}catch{return null;}};
export class Liaison{
  // surOuvert(), surMessage(objet), surEtat(octets), surPerdu(), surFaible(oui)
  constructor(o){Object.assign(this,o);this.ouvert=false;this.fini=false;this.pc=null;}
  prepare(){this.ferme(true);this.fini=false;const pc=this.pc=new RTCPeerConnection({iceServers:[]});
    // une voie sûre pour les événements, une voie rapide pour les positions (une image perdue n'est jamais renvoyée)
    this.sur=pc.createDataChannel('sur',{negotiated:true,id:0});this.vif=pc.createDataChannel('vif',{negotiated:true,id:1,ordered:false,maxRetransmits:0});this.vif.binaryType='arraybuffer';
    const ou=()=>{if(!this.ouvert&&pc===this.pc&&this.sur.readyState==='open'&&this.vif.readyState==='open'){this.ouvert=true;this.surOuvert?.();}};this.sur.onopen=this.vif.onopen=ou;this.sur.onclose=()=>{if(pc===this.pc)this.perdu();};
    this.sur.onmessage=e=>{let m;try{m=JSON.parse(e.data);}catch{return;}if(m&&typeof m==='object')this.surMessage?.(m);};this.vif.onmessage=e=>{if(e.data instanceof ArrayBuffer)this.surEtat?.(e.data);};
    pc.onconnectionstatechange=()=>{if(pc!==this.pc)return;const s=pc.connectionState;if(this.ouvert)this.surFaible?.(s==='disconnected');if(s==='failed'&&this.ouvert)this.perdu();if(s==='failed'&&!this.ouvert)this.surEchec?.();};return pc;}
  // toutes les adresses sont connues en une fraction de seconde : pas de serveur à interroger
  async adresses(){const pc=this.pc;if(pc.iceGatheringState!=='complete')await new Promise(r=>{const t=setTimeout(r,2500);pc.addEventListener('icegatheringstatechange',()=>{if(pc.iceGatheringState==='complete'){clearTimeout(t);r();}});});const {o,n}=serre(pc.localDescription.sdp,pc.localDescription.type);if(!n)throw Error('sans-wifi');return b64(o);}
  // l'hôte : premier code
  async offre(){const pc=this.prepare();await pc.setLocalDescription(await pc.createOffer());return LIEN+await this.adresses();}
  // l'invité : lit le premier code, renvoie le second
  async repond(code){const d=ouvre(oct(code));if(d.type!=='offer')throw Error('sens');const pc=this.prepare();await pc.setRemoteDescription(d);await pc.setLocalDescription(await pc.createAnswer());return LIEN+await this.adresses();}
  // l'hôte : lit le second code
  async accepte(code){const d=ouvre(oct(code));if(d.type!=='answer')throw Error('sens');await this.pc.setRemoteDescription(d);}
  dit(m){if(this.ouvert&&this.sur.readyState==='open')this.sur.send(JSON.stringify(m));}
  // positions : si le téléphone a pris du retard, on saute un envoi plutôt que d'empiler
  etat(b){if(this.ouvert&&this.vif.readyState==='open'&&this.vif.bufferedAmount<8000)this.vif.send(b);}
  perdu(){if(this.fini)return;const o=this.ouvert;this.ferme(true);if(o)this.surPerdu?.();}
  ferme(muet){const pc=this.pc;this.fini=true;this.ouvert=false;this.pc=null;if(pc){pc.onconnectionstatechange=null;for(const c of[this.sur,this.vif]){c.onopen=c.onclose=c.onmessage=null;}pc.close();}if(!muet)this.surPerdu?.();}
}
