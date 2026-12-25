// Niveaux d'image et ambiances ; le rendu lui-même est dans moteur/ (partagé par tous les jeux).
import * as THREE from 'three';import {Pont} from '../moteur/trois.js';import {niveau,puceDe} from '../moteur/puce.js';
// h : définition la plus haute (petit côté de l'écran) ; msaa : bords lissés ; ombre : carte du soleil ; rayons : lumière dans l'air ; aniso : finesse des matières vues de biais
const NIVEAUX={
  leger:{h:720,msaa:0,rayons:0,net:1,direct:1,ombre:0,aniso:1,perso:1024,filets:170,panache:110},
  moyen:{h:900,msaa:2,rayons:0,net:1,ombre:2048,aniso:2,perso:1024,filets:200,panache:130},
  beau:{h:1000,msaa:4,rayons:7,net:1,ombre:2048,aniso:4,perso:1536,filets:220,panache:150,rond:1},
  ultra:{h:1080,msaa:4,rayons:12,net:1,ombre:3072,aniso:8,perso:2048,filets:240,panache:170,rond:1,riche:1}};
export const NOMS=Object.keys(NIVEAUX);
const lu=k=>{try{return JSON.parse(localStorage.getItem('vertige-'+k));}catch(e){return null;}},ecrit=(k,v)=>{try{localStorage.setItem('vertige-'+k,JSON.stringify(v));}catch(e){}};
// niveau : celui du menu, sinon d'après la puce graphique, sans dépasser celui où cet appareil a déjà peiné
const PUCE=(()=>{try{return puceDe();}catch(e){return '';}})();
export const CHOIX=(()=>{const q=new URLSearchParams(location.search).get('qualite')||lu('image');return NOMS.includes(q)?q:'auto';})();
export const NIV=CHOIX==='auto'?Math.min(niveau(PUCE),lu('plafond')??3):NOMS.indexOf(CHOIX);
export const Q={...NIVEAUX[NOMS[NIV]]};
for(const x of(new URLSearchParams(location.search).get('regl')||'').split(',')){const[a,b]=x.split(':');if(b!==undefined)Q[a]=+b;}// essais : ?regl=ombre:0,rayons:0
export const choisir=q=>{ecrit('image',q==='auto'?null:q);if(q==='auto')ecrit('plafond',null);};
export const tropLourd=()=>{if(CHOIX==='auto'&&NIV>0)ecrit('plafond',NIV-1);};
// ambiance de chaque montagne : air [rayons, portée, 0, vers le soleil], oeil [clarté, mini, maxi, repère], ton [clarté, contraste, couleur, bords sombres]
export const AMBIANCES={
  1:{air:[.00012,150,0,.60],oeil:[1.0,.45,5,.42],ton:[1,2.5,1.30,.45],teinteO:[.86,.94,1.08],teinteC:[1.02,1,.97],halo:.05,net:.20},
  2:{air:[.00012,150,0,.62],oeil:[.9,.45,5.5,.42],ton:[1,2.5,1.25,.50],teinteO:[.88,.94,1.07],teinteC:[1.03,1,.95],halo:.06,net:.20}};
export const r={...AMBIANCES[1]};export const ambiance=n=>Object.assign(r,AMBIANCES[n]);
export const pont=new Pont(THREE,document.getElementById('vue'),Q,r,{defs:['VITESSE','NETS','GOUTTES','CASQUE','BORD'],rayon:170,profondeur:1600});
