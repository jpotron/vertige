// Mise en relation de deux téléphones : l'un montre un QR code, l'autre le vise, puis l'inverse. Aucun serveur, aucun compte.
import {dessine,lit} from './qr.js';import {Liaison,extrait,sens} from './liaison.js';
const $=i=>document.getElementById(i);
const REFUS='L’appareil photo n’est pas disponible. Autorise-le pour ce jeu dans les réglages du téléphone, ou envoyez-vous les codes par message (« Sans appareil photo », plus bas).';
export class Salon{
  // j : {demarre(), ouvre(), ferme(), libre(), avis(texte), relie(liaison, hote)}
  constructor(j){this.j=j;this.pas='';this.lien=null;this.code=null;const clic=(id,f)=>$(id).addEventListener('click',e=>{e.preventDefault();f();});
    clic('sacree',()=>{j.demarre();this.cree();});clic('sajoint',()=>{j.demarre();this.code?this.rejoint(this.code):this.vise();});clic('sarien',()=>this.retour());clic('sareco',()=>this.pas==='creer'||this.pas==='relie'?this.cree():this.vise());
    clic('sacopie',()=>{const t=$('samien').value;(navigator.clipboard?.writeText(t)||Promise.reject()).then(()=>this.dit('Code copié : colle-le dans un message à ton partenaire.'),()=>{$('samien').select();document.execCommand?.('copy');});});
    clic('saok',()=>{const t=$('sacode').value;$('sacode').value='';if(!this.lu(t))this.dit('Ce texte n’est pas un code du jeu.');});addEventListener('hashchange',()=>this.adresse());}
  // le code peut aussi arriver par l'adresse, quand on vise le premier QR code avec l'appareil photo du téléphone
  adresse(){const c=extrait(location.hash);if(!c)return;history.replaceState(null,'',location.pathname+location.search);if(!this.j.libre())return;if(sens(c)==='offre')this.ouvre(c);else if(sens(c)==='version')this.j.avis('Ce code vient d’une autre version du jeu. Ferme puis rouvre le jeu sur les deux téléphones.');}
  ouvre(code=null){this.coupe();this.code=code;this.j.ouvre();this.montre('choix');$('sacree').hidden=!!code;$('sajoint').textContent=code?'Rejoindre le saut':'Rejoindre';this.dit(code?'Ton partenaire t’attend pour sauter à deux.':'');}
  montre(p){this.pas=p;$('salon').dataset.pas=p;$('sareco').hidden=true;$('salon').scrollTop=0;}
  dit(t){$('satxt').textContent=t;}
  // ───── celui qui crée ─────
  // l'appareil photo d'abord : il lira la réponse, et sans lui certains téléphones cachent leur adresse sur le Wi-Fi
  async cree(){this.coupe();this.montre('creer');this.dit('Préparation…');$('saqr').hidden=true;const l=this.lien=this.nouveau(true);const oeil=await this.camera();if(this.lien!==l)return;
    try{const t=await l.offre();if(this.lien!==l)return;this.qr(t);this.dit((oeil?'':REFUS+'\n')+'1. Sur l’autre téléphone : « À deux », « Rejoindre », puis vise ce code.\n2. Avec ce téléphone-ci, vise ensuite le code qui s’affiche sur l’autre.');}catch(e){if(this.lien===l)this.rate(e);}}
  // ───── celui qui rejoint ─────
  async vise(){this.coupe();this.montre('viser');this.dit('Vise le code affiché sur l’autre téléphone.');$('saqr').hidden=true;if(!await this.camera()&&this.pas==='viser')this.dit(REFUS);}
  async rejoint(code){this.coupe();this.montre('montrer');this.dit('Préparation…');$('saqr').hidden=true;const l=this.lien=this.nouveau(false);l.surEchec=()=>{if(this.lien===l&&this.pas==='montrer')this.rejoint(code);};
    try{const t=await l.repond(code);if(this.lien!==l)return;this.qr(t);this.dit('Montre ce code à ton partenaire : son téléphone doit le viser à son tour. Ensuite tout se fait tout seul.');}catch(e){if(this.lien===l)this.rate(e);}}
  nouveau(hote){const l=new Liaison({surOuvert:()=>{if(this.lien!==l)return;this.lien=null;this.coupe();this.code=null;this.pas='';this.j.relie(l,hote);}});return l;}
  rate(e){console.warn(e);const m=String(e?.message||e);this.dit(m==='sans-wifi'?'Aucun réseau trouvé. Connecte les deux téléphones au même Wi-Fi, ou l’un au partage de connexion de l’autre.':m==='version'?'Les deux téléphones n’ont pas la même version du jeu. Ferme-le puis rouvre-le sur chacun, avec Internet.':'La liaison n’a pas pu être préparée ('+m+').');$('sareco').hidden=false;}
  // un texte lu dans un QR code ou collé ; vrai si c'est un code du jeu
  lu(t){const c=extrait(t),s=c&&sens(c);if(!s)return false;if(s==='version'){this.rate(Error('version'));return true;}
    if(this.pas==='creer'){if(s!=='reponse'){if(!this.monCode?.includes(c))this.dit('C’est un premier code. Sur l’autre téléphone, choisis « Rejoindre » et vise le code affiché ici.');return true;}this.arrete();this.montre('relie');this.dit('Connexion…');const l=this.lien;l.accepte(c).catch(e=>this.rate(e));clearTimeout(this.tR);this.tR=setTimeout(()=>{if(this.lien===l&&this.pas==='relie'){this.dit('La connexion n’aboutit pas. Vérifie que les deux téléphones sont sur le même Wi-Fi, ou relie l’un au partage de connexion de l’autre, puis recommence.');$('sareco').hidden=false;}},14000);return true;}
    if(this.pas==='viser'||this.pas==='choix'){if(s==='offre')this.rejoint(c);else this.dit('C’est le second code. Vise celui de la personne qui a choisi « Créer ».');}return true;}
  qr(t){this.monCode=t;$('samien').value=t;const c=$('saqr');dessine(c,t);c.hidden=false;}
  // ───── appareil photo ─────
  async camera(){this.arrete();const n=this.nCam=(this.nCam||0)+1;if(!navigator.mediaDevices?.getUserMedia)return false;let f;try{f=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}}});}catch(e){console.warn(e);return false;}
    if(n!==this.nCam){f.getTracks().forEach(t=>t.stop());return false;}this.flux=f;const v=$('savideo');v.srcObject=f;v.play?.().catch(()=>{});$('saoeil').hidden=false;try{this.det??=window.BarcodeDetector&&(await BarcodeDetector.getSupportedFormats()).includes('qr_code')?new BarcodeDetector({formats:['qr_code']}):null;}catch{this.det=null;}
    const c=this.toile||(this.toile=document.createElement('canvas')),g=c.getContext('2d',{willReadFrequently:true}),tour=async()=>{if(n!==this.nCam)return;if(v.readyState>=2&&v.videoWidth){const k=Math.min(1,560/Math.min(v.videoWidth,v.videoHeight));c.width=v.videoWidth*k|0;c.height=v.videoHeight*k|0;g.drawImage(v,0,0,c.width,c.height);let t=null;try{t=this.det?(await this.det.detect(c))[0]?.rawValue:lit(g.getImageData(0,0,c.width,c.height));}catch{this.det=null;}if(n!==this.nCam)return;if(t&&t!==this.dernier){this.dernier=t;this.lu(t);}}if(n===this.nCam)this.tC=setTimeout(tour,130);};this.dernier=null;tour();return true;}
  arrete(){this.nCam=(this.nCam||0)+1;clearTimeout(this.tC);this.flux?.getTracks().forEach(t=>t.stop());this.flux=null;$('savideo').srcObject=null;$('saoeil').hidden=true;}
  coupe(){clearTimeout(this.tR);this.arrete();const l=this.lien;this.lien=null;l?.ferme(true);}
  retour(){this.coupe();if(this.pas==='choix'||this.code){this.code=null;this.pas='';this.j.ferme();}else this.ouvre();}
}
