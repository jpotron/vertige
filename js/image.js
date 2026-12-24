// Traitement de l'image finale : halo des hautes lumières, rayons de soleil, flou de vitesse, étalonnage, netteté, grain.
import * as THREE from 'three';
const V='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const mat=(f,un)=>new THREE.ShaderMaterial({uniforms:un,vertexShader:V,fragmentShader:'varying vec2 u;'+f,depthTest:false,depthWrite:false,toneMapped:false});
const v2=()=>({value:new THREE.Vector2()}),t=()=>({value:null}),n=(v=0)=>({value:v});
export function creerImage(renderer){
  const sc=new THREE.Scene(),cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),q=new THREE.Mesh(new THREE.PlaneGeometry(2,2));q.frustumCulled=false;sc.add(q);
  // 1. ce qui brille, en très petite taille
  const seuil=mat('uniform sampler2D t;uniform vec2 p;void main(){vec3 c=(texture2D(t,u+p).rgb+texture2D(t,u-p).rgb+texture2D(t,u+vec2(p.x,-p.y)).rgb+texture2D(t,u+vec2(-p.x,p.y)).rgb)*.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.74,1.,l),1.);}',{t:t(),p:v2()});
  const flou=mat('uniform sampler2D t;uniform vec2 p;void main(){gl_FragColor=texture2D(t,u)*.227+(texture2D(t,u+p*1.3846)+texture2D(t,u-p*1.3846))*.316+(texture2D(t,u+p*3.2308)+texture2D(t,u-p*3.2308))*.0703;}',{t:t(),p:v2()});
  // 2. rayons : le ciel clair est étiré depuis le soleil, les montagnes les coupent
  const rayons=mat('uniform sampler2D t;uniform vec2 s;void main(){vec2 d=(s-u)*.045,q=u+d*fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.2)))*43758.5);vec3 c=vec3(0.);float w=1.;for(int i=0;i<18;i++){c+=texture2D(t,q).rgb*w;w*=.94;q+=d;}gl_FragColor=vec4(c/11.5,1.);}',{t:t(),s:v2()});
  const fin=mat(`uniform sampler2D t,b,g;uniform vec2 c,p,s;uniform vec3 net,net2;uniform float f,r,h,ry,T,e,o;
    float lu(vec3 c){return dot(c,vec3(.3,.59,.11));}
    // gouttes d'eau sur la visière
    vec2 goutte(vec2 q,float n){vec2 g=vec2(n,n*p.x/p.y);vec2 i=floor(q*g),k=fract(q*g)-.5;float a=fract(sin(dot(i+n,vec2(127.1,311.7)))*43758.5),b=fract(a*57.3),s=.10+.30*b;k+=(vec2(a,b)-.5)*.45;float z=length(k*vec2(1.,.8));return a<e*1.05?k*(1.-smoothstep(s*.55,s,z))*-1.7/g:vec2(0.);}
    void main(){vec2 u=vec2(u);if(e>.02){u+=goutte(u,9.)+goutte(u+.37,17.);u=clamp(u,.002,.998);}vec2 d=u-c;float l=length(d),k=smoothstep(.24,.75,l)*f*(net.z>0.?smoothstep(1.,2.4,length((u-net.xy)*vec2(p.y/p.x,1.))/net.z)*smoothstep(1.,2.4,length((u-net2.xy)*vec2(p.y/p.x,1.))/net2.z):1.),gr=fract(sin(dot(gl_FragCoord.xy+fract(T)*61.,vec2(12.9898,78.233)))*43758.5453);vec3 a;
     if(k>.02){a=vec3(0.);for(int i=0;i<10;i++)a+=texture2D(t,u-d*k*.19*((float(i)+gr)/10.)).rgb;a/=10.;}
     else{a=texture2D(t,u).rgb;vec3 e=texture2D(t,u+vec2(p.x,0.)).rgb,o=texture2D(t,u-vec2(p.x,0.)).rgb,N=texture2D(t,u+vec2(0.,p.y)).rgb,S=texture2D(t,u-vec2(0.,p.y)).rgb;a=clamp(a+(a*4.-e-o-N-S)*.16,min(a,min(min(e,o),min(N,S))),max(a,max(max(e,o),max(N,S))));}
     a=1.-(1.-a)*(1.-texture2D(b,u).rgb*.42*h);
     float so=length((u-s)*vec2(p.y/p.x,1.));a+=(texture2D(g,u).rgb*.50+exp(-so*2.6)*.10)*vec3(1.,.86,.64)*ry*(1.-a*.55);
     // étalonnage : ombres légèrement bleutées, lumières dorées, contraste doux
     float m=lu(a);a=mix(vec3(m),a,.94);a=mix(a*vec3(.93,.99,1.05),a*vec3(1.035,1.,.94),smoothstep(.12,.72,m));a=mix(a,a*a*(3.-2.*a),.30);
     vec2 q=u-.5;a*=1.-smoothstep(.42,1.02,length(q)*1.35)*(.20+f*.28);a=mix(a,vec3(.75,.05,.02),r*smoothstep(.2,.8,l));
     if(o>0.){float b=length(q*vec2(1.,.92)*vec2(1.,1.));a*=1.-smoothstep(.60,.72,b)*.85;}a+=(gr-.5)*.022;gl_FragColor=vec4(a,1.);}`,{net:{value:new THREE.Vector3()},net2:{value:new THREE.Vector3()},t:t(),b:t(),g:t(),c:v2(),p:v2(),s:v2(),f:n(),r:n(),e:n(),o:n(),h:n(1),ry:n(),T:n()});
  const cible=(w,h)=>new THREE.WebGLRenderTarget(w,h,{depthBuffer:false,generateMipmaps:false});let src,c1,c2,c3,ok=false;
  const passe=(m,c)=>{q.material=m;renderer.setRenderTarget(c||null);renderer.render(sc,cam);};const a=new THREE.Vector3();
  return{fin:fin.uniforms,
    taille(){const s=renderer.getDrawingBufferSize(new THREE.Vector2());for(const x of[src,c1,c2,c3])x&&x.dispose();src=new THREE.FramebufferTexture(s.x,s.y);src.minFilter=src.magFilter=THREE.LinearFilter;const w=Math.max(8,s.x>>3),h=Math.max(8,s.y>>3);c1=cible(w,h);c2=cible(w,h);c3=cible(w,h);seuil.uniforms.p.value.set(2/s.x,2/s.y);fin.uniforms.p.value.set(1/s.x,1/s.y);},
    // soleil : direction ; halo : faux sur les petits téléphones
    rendu(scene,cam3,soleil,halo){const av=renderer.autoClear;renderer.copyFramebufferToTexture(src);renderer.autoClear=false;const F=fin.uniforms;F.t.value=src;F.h.value=halo?1:0;let ry=0;
      if(halo){seuil.uniforms.t.value=src;passe(seuil,c1);flou.uniforms.t.value=c1.texture;flou.uniforms.p.value.set(1/c1.width,0);passe(flou,c2);flou.uniforms.t.value=c2.texture;flou.uniforms.p.value.set(0,1/c1.height);passe(flou,c1);
        cam3.getWorldDirection(a);const de=a.dot(soleil);if(de>.02){a.copy(soleil).multiplyScalar(1000).add(cam3.position).project(cam3);const x=a.x*.5+.5,y=a.y*.5+.5;ry=Math.min(1,de*4)*Math.max(0,Math.min(1,1.7-Math.hypot(x-.5,y-.5)*.85));if(ry>0){rayons.uniforms.s.value.set(x,y);F.s.value.set(x,y);rayons.uniforms.t.value=c1.texture;passe(rayons,c3);}}
        F.b.value=c1.texture;F.g.value=c3.texture;}
      F.ry.value=ry;passe(fin,null);renderer.autoClear=av;}};}
