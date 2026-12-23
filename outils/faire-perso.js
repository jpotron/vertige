// Assemble le sauteur : corps Quaternius (CC0) + quelques animations UAL → assets/perso.gltf + perso.bin
const fs=require('fs'),path=require('path');const E=path.join(__dirname,'..','..','Jeu balai magique','assets','characters'),A=path.join(__dirname,'..','assets');
const g=JSON.parse(fs.readFileSync(path.join(E,'Superhero_Male_FullBody.gltf')));const sb=fs.readFileSync(path.join(E,'Superhero_Male_FullBody.bin'));
const ub=fs.readFileSync(path.join(E,'UAL1_Standard.glb'));const n=ub.readUInt32LE(12),u=JSON.parse(ub.slice(20,20+n)),ud=ub.slice(20+n+8);
const out={asset:{version:'2.0',generator:'Vertige'},scene:0,scenes:g.scenes,nodes:g.nodes,meshes:[],skins:g.skins,materials:[],accessors:[],bufferViews:[],buffers:[],animations:[]};
const chunks=[];let off=0;const NC={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16},SZ={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4};
function add(G,B,i){const a=G.accessors[i],v=G.bufferViews[a.bufferView],es=NC[a.type]*SZ[a.componentType],st=v.byteStride||es,o0=(v.byteOffset||0)+(a.byteOffset||0);
  const b=Buffer.alloc(es*a.count);for(let k=0;k<a.count;k++)B.copy(b,k*es,o0+k*st,o0+k*st+es);while(off%4){chunks.push(Buffer.alloc(1));off++;}
  out.bufferViews.push({buffer:0,byteOffset:off,byteLength:b.length});chunks.push(b);off+=b.length;const {bufferView,byteOffset,...r}=a;out.accessors.push({...r,bufferView:out.bufferViews.length-1});return out.accessors.length-1;}
// corps seul (le casque cache le visage)
out.nodes.forEach(nd=>{if(nd.mesh===undefined)return;const m=g.meshes[nd.mesh];if(!/SuperHero/i.test(nd.name)){delete nd.mesh;delete nd.skin;return;}
  const p=m.primitives[0];out.meshes=[{name:'corps',primitives:[{attributes:{POSITION:add(g,sb,p.attributes.POSITION),NORMAL:add(g,sb,p.attributes.NORMAL),TEXCOORD_0:add(g,sb,p.attributes.TEXCOORD_0),JOINTS_0:add(g,sb,p.attributes.JOINTS_0),WEIGHTS_0:add(g,sb,p.attributes.WEIGHTS_0)},indices:add(g,sb,p.indices)}]}];nd.mesh=0;});
out.skins.forEach(s=>s.inverseBindMatrices=add(g,sb,s.inverseBindMatrices));
const idx={};out.nodes.forEach((nd,i)=>idx[nd.name]=i);
for(const nom of['Idle_Loop','Sprint_Loop','Jump_Start','Jump_Loop','Jump_Land','Jog_Fwd_Loop','Death01','Dance_Loop']){const an=u.animations.find(a=>a.name===nom);const r={name:nom,samplers:[],channels:[]};
  for(const c of an.channels){const nn=u.nodes[c.target.node].name;if(!(nn in idx)||c.target.path==='scale'||(c.target.path==='translation'&&nn!=='pelvis')||/index|middle|ring|pinky|thumb|leaf/.test(nn))continue;
    const s=an.samplers[c.sampler];r.samplers.push({input:add(u,ud,s.input),output:add(u,ud,s.output),interpolation:s.interpolation||'LINEAR'});r.channels.push({sampler:r.samplers.length-1,target:{node:idx[nn],path:c.target.path}});}
  out.animations.push(r);console.log(nom,r.channels.length);}
out.buffers=[{uri:'perso.bin',byteLength:off}];delete out.materials;fs.writeFileSync(path.join(A,'perso.bin'),Buffer.concat(chunks));fs.writeFileSync(path.join(A,'perso.gltf'),JSON.stringify(out));
const w={};const vis=(i,d)=>{const nd=out.nodes[i];if(!/leaf|index|middle|ring|pinky|thumb/.test(nd.name))console.log(' '.repeat(d)+nd.name,(nd.translation||[]).map(v=>v.toFixed(3)).join(),(nd.rotation||[]).map(v=>v.toFixed(2)).join(),nd.scale||'');(nd.children||[]).forEach(c=>vis(c,d+1));};out.scenes[0].nodes.forEach(i=>vis(i,0));
console.log('octets',off);
