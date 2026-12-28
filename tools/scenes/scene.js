// Scènes épurées : murs et sol presque unis, peu d'objets, formes fines, ombres douces.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
// #strip-<lampe> : la pièce en bandeau. #obj-<lampe> : la lampe seule, sur fond transparent.
const sc=new T.Scene();
const [mode,K]=location.hash.slice(1).split('-');const STRIP=mode=='strip';
const M=(c,o={})=>new T.MeshLambertMaterial({color:c,...o});
const m={mur:M('#efe9e1'),sol:M('#e2d8cb'),clair:M('#f7f3ed'),camel:M('#c79a6b'),assise:M('#d0a578'),bois:M('#d9bd97'),trait:M('#7a6c5d'),lin:M('#ebe3d8'),sauge:M('#a9b5a0'),wood:M('#d9bd97'),white:M('#f7f3ed'),dark:M('#7a6c5d'),brass:M('#c8a878')};
const add=(g,mat,x,y,z,p=sc)=>{const o=new T.Mesh(g,mat);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o};
const box=(w,h,d,mat,x,y,z,r=.06,p=sc)=>add(new RoundedBoxGeometry(w,h,d,6,Math.min(r,w/2.01,h/2.01,d/2.01)),mat,x,y+h/2,z,p);
const cyl=(a,b,h,mat,x,y,z,p=sc)=>add(new T.CylinderGeometry(a,b,h,72),mat,x,y+h/2,z,p);
const sph=(r,mat,x,y,z,p=sc)=>add(new T.SphereGeometry(r,48,32),mat,x,y,z,p);
const lathe=(pts,mat,x,y,z)=>add(new T.LatheGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p,0)),false,'centripetal').getPoints(60).map(p=>new T.Vector2(Math.max(0,p.x),p.y)),96),mat,x,y,z);
const glow=[];const lit=(c,k,o={})=>{const x=M(c,o);x.userData.k=k;glow.push(x);return x};
const abat=(a,b,h,x,y,z)=>add(new T.CylinderGeometry(a,b,h,96,1,true),lit('#fbf4e8',.72,{side:T.DoubleSide}),x,y+h/2,z);
let bulb,jit=.2,through=1.6,P=11,cy=2.4;
if(STRIP){box(60,20,.4,m.mur,0,-3,-1.7,.01);if(K!='pendant')box(60,.4,20,m.sol,0,-.4,8.5,.01)}
const coussin=(w,h,t,mat,x,y,z,rx=0,rz=0)=>{const g=new T.BoxGeometry(w,h,1,28,28,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i)*2/w,v=p.getY(i)*2/h,e=Math.max(0,(1-u**4)*(1-v**4))**.45,c=1-.05*(1-u*u*v*v);p.setXYZ(i,p.getX(i)*c,p.getY(i)*c,Math.sign(p.getZ(i))*(.03+t/2*e))}g.computeVertexNormals();const o=add(g,mat,x,y,z);o.rotation.set(rx,0,rz);return o};
// salon : canapé en lin terracotta, table chêne et métal noir, baie à volet, pampas, meuble télé blanc
const chene=()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d'),t=['#c79c6c','#d0a878','#bd9161','#cba070'];for(let k=-3;k<10;k++)for(const q of[0,1]){x.fillStyle=t[(k*3+q*2+12)%4];x.beginPath();const a=k*32,b=a+64;x.moveTo(q*128,q?b:a);x.lineTo(q*128+128,q?a:b);x.lineTo(q*128+128,(q?a:b)+31);x.lineTo(q*128,(q?b:a)+31);x.fill()}const o=new T.CanvasTexture(c);o.colorSpace=T.SRGBColorSpace;o.wrapS=o.wrapT=T.RepeatWrapping;o.repeat.set(30,10);o.anisotropy=8;return o};
const salon=()=>{const terre=M('#a44e35'),terre2=M('#ae5a40'),noir=M('#2b2a29'),ecran=M('#1b1b1e'),paille=M('#cfab7a'),blanc=M('#fbfaf7');
 const sol=add(new T.PlaneGeometry(60,20),new T.MeshLambertMaterial({map:chene()}),0,.004,8.3);sol.rotation.x=-Math.PI/2;box(60,.2,.06,M('#b08a62'),0,0,-1.48,.01);
 // canapé housse, tombant jusqu'au sol
 const X=1.95;box(4.2,.72,1.9,terre,X,.06,.25,.1);box(4.2,1.5,.42,terre,X,.06,-.75,.16);for(const s of[-1,1])box(.42,1.22,1.95,terre,X+s*2.02,.06,.27,.15);
 for(const s of[-1,1])box(1.8,.34,1.6,terre2,X+s*.9,.7,.42,.15);
 for(const[x,z,a]of[[-1.2,-.3,.05],[0,-.26,-.03],[1.2,-.3,-.05]])coussin(1.3,1.12,.5,terre2,X+x,1.52,z,-.2,a);coussin(.95,.85,.42,m.clair,X-1.05,1.4,.22,-.28,.2);
 // baie coulissante, volet roulant baissé
 const F=2.75,G=2.32;box(3.1,1.62,.1,blanc,F,G,-1.47,.03);for(const s of[-1,1]){box(1.42,1.36,.05,M('#8f948f'),F+s*.74,G+.13,-1.42,.01);for(let i=0;i<11;i++)box(1.3,.105,.04,M('#d3d4ce'),F+s*.74,G+.16+i*.118,-1.385,.02);for(const q of[-1,1])box(.08,1.46,.07,blanc,F+s*.74+q*.7,G+.08,-1.37,.02)}
 // table basse
 box(2.1,.12,1.1,M('#dcb988'),5.15,.78,1.3,.02);for(const x of[4.16,6.14]){for(const z of[.82,1.78])box(.05,.78,.05,noir,x,0,z,.01);box(.05,.05,1,noir,x,.0,1.3,.01)}for(const z of[.82,1.78])box(2,.05,.05,noir,5.15,.73,z,.01);
 // malle tressée
 box(1.25,.72,.7,paille,5.0,0,-1,.06);box(1.31,.14,.76,M('#d9b98b'),5.0,.7,-1,.05);for(let i=1;i<7;i++)box(1.27,.02,.72,M('#b58f5e'),5.0,i*.1,-1,.01);
 // pampas dans un grand vase ambré
 const vx=6.75,vz=-.85;lathe([[0,0],[.3,.01],[.33,.2],[.33,.85],[.27,1],[.19,1.08],[.21,1.16]],M('#a87f45',{transparent:true,opacity:.72}),vx,0,vz);
 const tiges=[],plumes=[];let g=7;const h=()=>(g=(g*16807)%2147483647)/2147483647;
 for(let i=0;i<15;i++){const a=i*2.4,e=.16+.44*h(),H=2.2+.65*h(),q=t=>new T.Vector3(vx+Math.cos(a)*e*t*t*1.25,.3+(H-.3)*t,vz+Math.sin(a)*e*t*t*.5);tiges.push(new T.TubeGeometry(new T.CatmullRomCurve3([0,.3,.6,1].map(q)),16,.009,5));
  for(let k=0;k<85;k++){const t=.55+.45*k/85,b=q(t),w=h()*6.28,l=.2*Math.sin(Math.PI*Math.min(1,(1.06-t)/.51))+.05,d=new T.Vector3(Math.cos(w)*l*.62,l*1.15,Math.sin(w)*l*.62);plumes.push(new T.TubeGeometry(new T.QuadraticBezierCurve3(b,b.clone().addScaledVector(d,.6),b.clone().add(d).add(new T.Vector3(0,-.05,0))),4,.008,3))}}
 add(mergeGeometries(tiges),M('#c2a06d'),0,0,0);add(mergeGeometries(plumes),M('#e3c49a'),0,0,0);
 // meuble télé à casiers, téléviseur
 const u=8.75;box(2.9,.07,.8,blanc,u,.72,-.95,.01);box(2.9,.07,.8,blanc,u,.04,-.95,.01);box(2.9,.7,.04,m.lin,u,.06,-1.33,.01);for(let i=0;i<4;i++)box(.07,.7,.8,blanc,u-1.415+i*.943,.06,-.95,.01);for(const i of[0,1])box(.62,.38,.5,paille,u-.943+i*.943,.11,-.9,.07);
 box(2.5,1.42,.07,ecran,u+.1,.92,-1,.03);for(const q of[-.8,.8])box(.05,.14,.4,noir,u+.1+q,.79,-1,.01);
 // enceinte sur son bras mural : coque ovoïde, grand haut-parleur latéral bombé, petit disque à l'avant
 const D=new T.Group(),gris=M('#8d8b88'),clair=M('#c9c7c3');D.position.set(7.6,3.12,-.8);D.rotation.y=.62;D.scale.setScalar(1.22);sc.add(D);
 const coque=sph(.33,blanc,0,0,0,D);coque.scale.set(1.32,1,.98);
 const rond=(r,e,mat,x,z,face)=>{const o=add(new T.CylinderGeometry(r,r,e,64),mat,x,0,z,D);face?o.rotation.z=Math.PI/2:o.rotation.x=Math.PI/2;return o};
 rond(.245,.09,clair,.07,.3);rond(.215,.092,gris,.07,.303);const dome=sph(.2,M('#aeaca8'),.07,0,.315,D);dome.scale.set(1,1,.3);
 rond(.15,.04,clair,-.41,0,1);rond(.115,.044,gris,-.42,0,1);const tw=sph(.05,blanc,-.445,0,0,D);tw.scale.set(.5,1,1);
 const br=box(.1,.62,.08,blanc,8.0,2.72,-1.4,.03);br.rotation.z=-.25;box(.5,.07,.1,blanc,7.85,2.72,-1.15,.03)};
const LX=6.1;
if(K=='floor'){const X=STRIP?5.45:0,Y=0;if(STRIP)salon();cyl(.5,.52,.05,m.trait,X,Y,0);cyl(.028,.028,3.5,m.trait,X,Y,0);abat(.5,.82,.95,X,3.3,0);bulb=[X,3.75,0]}
if(K=='rattan'){const X=STRIP?5.35:0,Z=0,Y=STRIP?2.5:0,H=2.15,S=STRIP?.64:1;if(STRIP)salon();const n0=sc.children.length;
 // haute cloche en paille claire : bandes serrées et bandes ajourées
 const paille=c=>{const x=lit(c,.2);x.userData.c=c;return x},A=paille('#ffd198'),B=paille('#f3bf7c'),C=paille('#ffe2b4');
 const R=t=>1.44*Math.max(.02,1-(t*.985)**2.7)**.5;
 const tube=(p,r,mat,ferme)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(p,ferme),ferme?260:60,r,6,ferme),mat,X,Y,Z);
 const rang=(t,r,mat,amp,n,ph,dy=0)=>{const p=[];for(let i=0;i<n*4;i++){const a=i/(n*4)*Math.PI*2,w=Math.sin(a*n+ph);p.push(new T.Vector3(Math.cos(a)*(R(t)+w*amp),H*t+Math.cos(a*n+ph)*dy,Math.sin(a)*(R(t)+w*amp)))}tube(p,r,mat,true)};
 const N=54,mats=[A,B,C];let q=0;
 for(const[a,b,k]of[[0,.04,4],[.19,.235,4],[.39,.435,4],[.59,.635,4],[.77,.81,3],[.92,.96,3]])for(let i=0;i<k;i++){const t=a+(b-a)*i/Math.max(1,k-1);rang(t,.015,mats[q++%3],.012,N,i%2?Math.PI:0,.007)}
 for(const t of[.07,.1,.13,.16,.265,.295,.325,.355,.465,.495,.525,.555,.665,.7,.735,.845,.88])rang(t,.0085,mats[q++%3],.012,N,q%2?Math.PI:0,.012);
 // brins en zigzag d'une bande à l'autre
 for(let i=0;i<N*2;i++){const p=[],a0=i/(N*2)*Math.PI*2,s=i%2?1:-1;for(let k=0;k<=24;k++){const t=k/24,z=Math.abs(((t*2.5)%1)*2-1)-.5,a=a0+s*z*.1;p.push(new T.Vector3(Math.cos(a)*R(t),H*t,Math.sin(a)*R(t)))}tube(p,.0095,mats[i%3],false)}
 cyl(.3,.32,.08,m.wood,X,Y+H-.04,Z);cyl(.022,.022,3,m.white,X,Y+H,Z);cyl(.1,.1,.35,m.white,X,Y+H-.4,Z);
 sph(.26,lit('#fff6e6',1.1),X,Y+1.2,Z).castShadow=false;
 // la cloche est construite à sa taille puis réduite d'un bloc
 const g=new T.Group();for(const o of sc.children.slice(n0)){sc.remove(o);g.add(o)}g.children.slice().forEach(o=>{o.position.x-=X;o.position.y-=Y;o.position.z-=Z});g.position.set(X,Y,Z);g.scale.setScalar(S);sc.add(g);
 bulb=[X,Y+1.1*S,Z];jit=STRIP?.5:.3;through=1.8;P=15}
if(K=='pendant'){const X=STRIP?LX-.4:0,Y=STRIP?2.75:0;if(STRIP){box(60,.1,1.5,m.bois,0,.5,-.7,.03);box(60,4,1.4,m.clair,0,-3.5,-.7,.02);
  lathe([[.02,0],[.28,.02],[.6,.26],[.7,.46],[.66,.46],[.52,.24],[.02,.1]],m.lin,X,.6,-.55);for(const[x,z]of[[-.2,-.5],[.2,-.65],[.06,-.35]])sph(.21,m.sauge,X+x,1.02,z);
  lathe([[0,0],[.22,.01],[.32,.25],[.28,.55],[.1,.8],[.1,1],[.08,1]],m.clair,2.2,.6,-.7);cyl(.2,.19,.55,m.sauge,2.95,.6,-.6);cyl(.17,.16,.4,m.camel,3.45,.6,-.7)}
 cyl(.016,.016,5,m.trait,X,Y+.86,0);cyl(.07,.1,.16,m.trait,X,Y+.74,0);lathe([[.09,.78],[.25,.76],[.6,.55],[.85,.24],[.92,0]],M('#6d7a6c',{side:T.DoubleSide}),X,Y,0);
 sph(.2,lit('#fff6e6',1.1),X,Y+.05,0).castShadow=false;bulb=[X,Y-.03,0];through=.5;P=15}
if(K=='bedside'){const X=STRIP?LX-.2:0,Y=STRIP?1.45:0;if(STRIP){box(6.4,1.75,.22,m.bois,-.1,.4,-1.1,.1);box(6.1,.6,3.4,m.clair,-.1,.3,.9,.16);box(6.3,.38,2.1,m.camel,-.1,.62,1.7,.18);for(const x of[-1.6,1.5]){const o=box(2,.85,.4,m.clair,x,.95,-.35,.2);o.rotation.x=-.3}
  box(1.7,.07,1,m.bois,X,1.38,-.3,.03);box(1.5,.5,.9,m.lin,X,.88,-.3,.05);for(const s of[-1,1])cyl(.03,.02,1.38,m.trait,X+s*.74,0,.1);box(.6,.07,.42,m.sauge,X+.48,1.45,-.05,.02)}
 lathe([[0,0],[.26,0],[.34,.2],[.3,.48],[.1,.68],[.05,.9]],m.lin,X-.1,Y,-.35);abat(.38,.66,.7,X-.1,Y+.82,-.35);bulb=[X-.1,Y+1.15,-.35];P=8}
// cadrage
const view=STRIP?{W:1500,H:370,U:9,cy:K=='pendant'?2.4:K=='bedside'?2.13:1.95}:{floor:{U:2.35,cy:2.12},rattan:{U:1.75,cy:1.25},pendant:{U:1.2,cy:.62},bedside:{U:.95,cy:.77}}[K];
const W=view.W??420,Hh=view.H??420,U=view.U,V=U*Hh/W;cy=view.cy;const el=STRIP?(K=='floor'||K=='rattan'?.13:.09):.06;
const cam=new T.OrthographicCamera(-U,U,V,-V,.1,200);const dir=new T.Vector3(STRIP?.12:.0,Math.sin(el),Math.cos(el));
cam.position.copy(dir).multiplyScalar(60).add(new T.Vector3(0,cy,0));cam.lookAt(0,cy,0);
const r=new T.WebGLRenderer({antialias:false});r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;r.setSize(W,Hh);r.outputColorSpace=T.LinearSRGBColorSpace;r.setClearColor(0,0);
const rt=new T.WebGLRenderTarget(W,Hh,{type:T.FloatType});
const l=new T.DirectionalLight('#fff',Math.PI);l.castShadow=true;l.shadow.mapSize.set(2048,2048);Object.assign(l.shadow.camera,{left:-13,right:13,top:12,bottom:-12,near:1,far:160});l.shadow.normalBias=.03;l.shadow.bias=-.0005;sc.add(l,l.target);
const p1=new T.PointLight('#fff',P,20,1.6),p2=new T.PointLight('#fff',through,16,1.5);p1.castShadow=true;p1.shadow.mapSize.set(2048,2048);p1.shadow.camera.near=.05;p1.shadow.normalBias=.03;p1.shadow.bias=-.002;p2.position.set(bulb[0],bulb[1],bulb[2]+1.3);
const buf=new Float32Array(W*Hh*4);
const pass=(n,fn)=>{const a=new Float32Array(W*Hh*4);for(let i=0;i<n;i++){fn(i,n);cam.setViewOffset(W,Hh,((i*.7548)%1)-.5,((i*.5698)%1)-.5,W,Hh);r.setRenderTarget(rt);r.clear();r.render(sc,cam);r.readRenderTargetPixels(rt,0,0,W,Hh,buf);for(let k=0;k<a.length;k++)a[k]+=buf[k]/n}return a};
const at=(x,y,z)=>l.position.set(x,y,z).normalize().multiplyScalar(70);
const enc=x=>{x=Math.max(0,x);x=x<.8?x:.8+.2*(1-Math.exp(-(x-.8)/.2));return x<=.0031308?12.92*x:1.055*x**(1/2.4)-.055};
const save=px=>{const c=document.createElement('canvas');c.width=W;c.height=Hh;const x=c.getContext('2d'),d=x.createImageData(W,Hh);for(let y=0;y<Hh;y++)for(let i=0;i<W;i++){const s=((Hh-1-y)*W+i)*4,o=(y*W+i)*4;for(let j=0;j<4;j++)d.data[o+j]=255*(j==3&&STRIP?1:px[s+j])}x.putImageData(d,0,0);return c.toDataURL('image/webp',.88)};
window.go=()=>{
 const sun=pass(48,i=>{const t=i*2.4,q=Math.sqrt((i+.5)/48)*.42;at(-.45+Math.cos(t)*q,.85+Math.sin(t)*q*.6,1.05)});
 const dome=pass(80,(i,n)=>{const u=(i+.5)/n,ph=i*2.39996,s=Math.sqrt(u);at(Math.cos(ph)*s,Math.sqrt(1-u)+.03,Math.sin(ph)*s)});
 l.visible=false;sc.add(p1,p2);glow.forEach(g=>{g.emissive=new T.Color(g.userData.c??'#fff');g.emissiveIntensity=g.userData.k;g.needsUpdate=true});
 const lamp=pass(32,i=>{const t=i*2.4,q=Math.sqrt((i+.5)/32)*jit;p1.position.set(bulb[0]+Math.cos(t)*q,bulb[1]+(i%4-1.5)*jit/4,bulb[2]+Math.sin(t)*q)});
 const mix=(a,b)=>{const o=new Float32Array(sun.length);for(let k=0;k<o.length;k+=4){const al=Math.max(dome[k+3],.001);for(let j=0;j<3;j++)o[k+j]=enc((sun[k+j]*a[j]+dome[k+j]*b[j])/al);o[k+3]=dome[k+3]}return o};
 const day=mix(STRIP?[.69,.65,.6]:[.5,.475,.43],STRIP?[1.16,1.14,1.1]:[.88,.89,.9]),night=mix([.008,.011,.022],[.04,.05,.092]);const L=new Float32Array(sun.length);
 if(STRIP){for(let k=0;k<L.length;k+=4)for(let j=0;j<3;j++){const n=night[k+j],on=enc(sun[k+j]*[.008,.011,.022][j]+dome[k+j]*([.04,.05,.092][j]+.07)+lamp[k+j]);L[k+j]=Math.max(0,1-(1-on)/Math.max(.02,1-n))}
  return{day:save(day),night:save(night),light:save(L)}}
 for(let k=0;k<L.length;k+=4){const al=Math.max(dome[k+3],.001);let a=0;const e=[0,1,2].map(j=>enc(lamp[k+j]/al));a=Math.min(1,Math.max(...e)*1.05);L[k+3]=a*dome[k+3];for(let j=0;j<3;j++)L[k+j]=a?Math.min(1,e[j]/a):0}
 return{day:save(day),light:save(L)}};
