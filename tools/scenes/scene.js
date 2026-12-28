// Scènes 3D de la carte, calculées une fois par render.mjs. La carte n'embarque que les images obtenues.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
const sc=new T.Scene();
const M=(c,o={})=>new T.MeshLambertMaterial({color:c,...o});
const m={mur:M('#e9d3bd'),sol:M('#c48a5c'),teal:M('#2f8f93'),plinthe:M('#fff4e2'),pot:M('#e0705a'),ocre:M('#eeb04a'),dark:M('#3c4a63'),white:M('#fff8ec'),leaf:M('#5fa65a'),leaf2:M('#78b968'),trunk:M('#8d6246'),wood:M('#c98a5a'),red:M('#e0533f'),g3:M('#9ccfb0'),stone:M('#e6d6bc'),blind:M('#e9edf2'),brass:M('#d9a34a')};
const add=(g,mat,x,y,z,p=sc)=>{const o=new T.Mesh(g,mat);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o};
const box=(w,h,d,mat,x,y,z,r=.06,p=sc)=>add(new RoundedBoxGeometry(w,h,d,4,Math.min(r,w/2.01,h/2.01,d/2.01)),mat,x,y+h/2,z,p);
const cyl=(a,b,h,mat,x,y,z,p=sc)=>add(new T.CylinderGeometry(a,b,h,64),mat,x,y+h/2,z,p);
const sph=(r,mat,x,y,z,p=sc)=>add(new T.SphereGeometry(r,48,32),mat,x,y,z,p);
const lathe=(pts,mat,x,y,z)=>add(new T.LatheGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p,0)),false,'centripetal').getPoints(60).map(p=>new T.Vector2(Math.max(0,p.x),p.y)),96),mat,x,y,z);
const plante=(x,y,z,k=1)=>{cyl(.42*k,.3*k,.7*k,m.pot,x,y,z);for(let i=0;i<9;i++){const g=new T.Group();g.position.set(x,y+.65*k,z);g.rotation.y=i*2.4;sc.add(g);const f=sph(.34*k,i%2?m.leaf:m.leaf2,0,0,0,g);f.scale.set(.42,1.9,.2);f.position.set(0,.6*k,.12*k);const q=new T.Group();g.add(q);q.add(f);q.rotation.x=.25+(i%3)*.28}};
box(40,16,.4,m.mur,0,-1,-1.7,.01);
const sol=()=>{box(40,.4,16,m.sol,0,-.4,6.5,.01);for(let i=0;i<12;i++)box(40,.02,.03,m.trunk,0,-.005,-.6+i*.9,.005);box(40,.45,.12,m.plinthe,0,0,-1.42,.04)};
const glow=[];const lit=(c,k,o={})=>{const x=M(c,o);x.userData.k=k;glow.push(x);return x};
const abat=(a,b,h,x,y,z)=>add(new T.CylinderGeometry(a,b,h,72,1,true),lit('#fff1d6',.62,{side:T.DoubleSide}),x,y+h/2,z);

let jit=.2,bulb,through=2.6,P=20,cy=2.85;
const K=location.hash.slice(1);
const salon=()=>{sol();const X=-2.7,camel=M('#b0713a'),assise=M('#bd7d43');
 box(6,.42,2.3,camel,X,.55,.6,.14);box(6,2.05,.5,camel,X,.6,-.6,.2);for(const s of[-1,1])box(.42,1.3,2.4,camel,X+s*3.05,.55,.6,.18);
 for(const s of[-1,1]){box(2.78,.4,2.05,assise,X+s*1.41,.95,.72,.15);const d=box(2.72,1.3,.42,assise,X+s*1.41,1.33,-.12,.18);d.rotation.x=-.16}
 for(const[x,c,a]of[[-2,'teal',.12],[2.05,'white',-.1]]){const o=box(1.15,1,.36,m[c],X+x,1.45,.42,.17);o.rotation.set(-.28,0,a)}
 for(const s of[-1,1])cyl(.06,.035,.58,m.trunk,X+s*2.9,0,1.5);
 cyl(3.6,3.6,.06,m.teal,-1.6,0,1.9).scale.z=.55;plante(5.2,0,.1,1.25)};
if(K=='floor'){salon();
 cyl(.75,.8,.14,m.dark,2.6,0,.2);cyl(.06,.06,4.2,m.dark,2.6,.1,.2);abat(.72,1.15,1.35,2.6,3.75,.2);bulb=[2.6,4.45,.2]}
if(K=='rattan'){salon();const X=2.1,Z=.1,Y=3.55,H=2.15;
 // haute cloche en paille claire : bandes serrées et bandes ajourées, d'après la photo de FVA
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
 // guéridon
 cyl(.85,.85,.07,m.wood,X+.1,1.5,-.1);for(let i=0;i<3;i++){const a=i*2.094+.5,g=cyl(.035,.03,1.52,m.trunk,X+.1+Math.cos(a)*.5,0,-.1+Math.sin(a)*.5);g.rotation.set(-Math.sin(a)*.14,0,Math.cos(a)*.14)}
 lathe([[0,0],[.2,.01],[.27,.18],[.24,.36],[.1,.5],[.09,.62],[.07,.62]],m.white,X-.15,1.57,-.1);box(.62,.07,.46,m.red,X+.42,1.57,0,.02);box(.56,.07,.42,m.teal,X+.42,1.64,0,.02).rotation.y=.2;
 bulb=[X,Y+1.1,Z];jit=.3;through=2.6;P=30}
if(K=='pendant'){cy=3;
 // plan de travail
 box(40,1.6,1.5,m.teal,0,-1,-.7,.02);for(let i=0;i<11;i++){box(.04,1.4,.04,m.dark,-10+i*2.1,-1,.06,.01);box(.5,.07,.1,m.brass,-9+i*2.1,.25,.08,.03)}box(40,.22,1.75,m.stone,0,.6,-.65,.05);
 for(let r=0;r<3;r++)for(let i=0;i<24;i++)box(.94,.44,.08,m.white,-11.5+i+(r%2)*.5,.84+r*.5,-1.5,.03);
 // étagère
 box(4.2,.16,.8,m.wood,-3.2,3.1,-1.1,.04);for(const[x,h,c,w]of[[-4.8,.75,'pot',.3],[-4.05,.55,'white',.32],[-3.35,.9,'ocre',.26]])cyl(w,w*.88,h,m[c],x,3.26,-1.1);plante(-2.1,3.26,-1.1,.6);
 // objets
 const p=box(.95,1.35,.1,m.wood,.35,.84,-1.25,.12);p.rotation.x=-.12;
 lathe([[.02,0],[.35,.02],[.75,.35],[.88,.62],[.82,.62],[.65,.32],[.02,.12]],m.white,2.3,.82,-.45);for(const[x,z,c]of[[2,-.45,'red'],[2.5,-.6,'ocre'],[2.4,-.2,'leaf2'],[2.1,-.75,'ocre']])sph(.27,m[c],x,1.42,z);
 cyl(.5,.55,.75,m.red,-3.7,.82,-.6);cyl(.55,.55,.1,m.red,-3.7,1.57,-.6);sph(.1,m.dark,-3.7,1.74,-.6);for(const s of[-1,1])box(.3,.12,.2,m.red,-3.7+s*.62,1.25,-.6,.05);
 cyl(.24,.24,.85,m.g3,4.9,.82,-.7);for(const[x,a]of[[4.8,.18],[5,-.14],[4.93,.03]]){const q=box(.08,1.1,.08,m.wood,x,1.3,-.7,.03);q.rotation.z=a}
 cyl(.025,.025,4,m.dark,2.3,5.05,-.1);cyl(.13,.17,.3,m.brass,2.3,4.85,-.1);
 lathe([[.15,1],[.35,.98],[.8,.72],[1.12,.3],[1.2,0]],M('#eeb04a',{side:T.DoubleSide}),2.3,3.95,-.1);
 sph(.3,lit('#fff6e6',1.1),2.3,4.02,-.1).castShadow=false;bulb=[2.3,3.93,-.1];through=1;P=34}
if(K=='bedside'){sol();cy=2.7;
 // lit
 box(6.6,2.9,.45,m.wood,-4.3,.3,-1.15,.3);box(6.2,1.05,5,m.white,-4.3,.25,1.3,.2);box(6.4,.75,3.6,m.teal,-4.3,.75,2.3,.28);for(const x of[-5.9,-2.8]){const o=box(2.5,1.25,.6,m.white,x,1.35,-.45,.28);o.rotation.x=-.3}const c=box(1.500,.95,.45,m.ocre,-2.9,1.4,.1,.2);c.rotation.x=-.35;
 // chevet
 box(2.7,1.75,1.7,m.wood,2.3,.3,-.3,.1);box(2.35,.65,.08,m.stone,2.3,1.2,.56,.04);box(2.35,.65,.08,m.stone,2.3,.45,.56,.04);for(const y of[1.5,.75])sph(.09,m.brass,2.3,y,.65);for(const x of[1.2,3.4])cyl(.09,.06,.35,m.trunk,x,0,.3);
 lathe([[0,0],[.42,0],[.46,.08],[.3,.22],[.52,.6],[.46,1],[.14,1.28],[.08,1.55]],m.pot,2.2,2.05,-.35);abat(.55,.98,1.1,2.2,3.4,-.35);
 box(.95,.14,.65,m.teal,3.15,2.05,.05,.03);box(.85,.13,.6,m.red,3.12,2.19,.05,.03).rotation.y=.2;
 plante(5.3,0,-.1,1.35);bulb=[2.2,3.95,-.35];P=17}
const W=1300,Hh=700,U=7,V=U*Hh/W,el=.1;const cam=new T.OrthographicCamera(-U,U,V,-V,.1,200);const dir=new T.Vector3(.2,Math.sin(el),Math.cos(el));
cam.position.copy(dir).multiplyScalar(60).add(new T.Vector3(0,cy,0));cam.lookAt(0,cy,0);
const r=new T.WebGLRenderer({antialias:false});r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;r.setSize(W,Hh);r.outputColorSpace=T.LinearSRGBColorSpace;
const rt=new T.WebGLRenderTarget(W,Hh,{type:T.FloatType});
const l=new T.DirectionalLight('#fff',Math.PI);l.castShadow=true;l.shadow.mapSize.set(2048,2048);Object.assign(l.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:1,far:160});l.shadow.normalBias=.04;l.shadow.bias=-.0005;sc.add(l,l.target);
// ampoule : p1 passe par les ouvertures (ombres), p2 traverse l'abat-jour
const p1=new T.PointLight('#fff',P,20,1.6),p2=new T.PointLight('#fff',through,16,1.5);p1.castShadow=true;p1.shadow.mapSize.set(2048,2048);p1.shadow.camera.near=.05;p1.shadow.normalBias=.03;p1.shadow.bias=-.002;p2.position.set(bulb[0],bulb[1],bulb[2]+1.3);
const buf=new Float32Array(W*Hh*4);
const pass=(n,fn)=>{const a=new Float32Array(W*Hh*4);for(let i=0;i<n;i++){fn(i,n);cam.setViewOffset(W,Hh,((i*.7548)%1)-.5,((i*.5698)%1)-.5,W,Hh);r.setRenderTarget(rt);r.clear();r.render(sc,cam);r.readRenderTargetPixels(rt,0,0,W,Hh,buf);for(let k=0;k<a.length;k++)a[k]+=buf[k]/n}return a};
const at=(x,y,z)=>l.position.set(x,y,z).normalize().multiplyScalar(70);
const enc=x=>{x=Math.max(0,x);x=x<.8?x:.8+.2*(1-Math.exp(-(x-.8)/.2));return x<=.0031308?12.92*x:1.055*x**(1/2.4)-.055};
const save=px=>{const c=document.createElement('canvas');c.width=W;c.height=Hh;const x=c.getContext('2d'),d=x.createImageData(W,Hh);for(let y=0;y<Hh;y++)for(let i=0;i<W;i++){const s=((Hh-1-y)*W+i)*4,o=(y*W+i)*4;for(let j=0;j<3;j++)d.data[o+j]=255*px[s+j];d.data[o+3]=255}x.putImageData(d,0,0);return c.toDataURL('image/webp',.86)};
window.go=()=>{
 const sun=pass(24,i=>{const t=i*2.4,q=Math.sqrt((i+.5)/24)*.09;at(-.5+Math.cos(t)*q,.72+Math.sin(t)*q,1.05)});
 const dome=pass(80,(i,n)=>{const u=(i+.5)/n,ph=i*2.39996,s=Math.sqrt(u);at(Math.cos(ph)*s,Math.sqrt(1-u)+.03,Math.sin(ph)*s)});
 l.visible=false;sc.add(p1,p2);glow.forEach(g=>{g.emissive=new T.Color(g.userData.c??'#fff');g.emissiveIntensity=g.userData.k;g.needsUpdate=true});
 const lamp=pass(32,i=>{const t=i*2.4,q=Math.sqrt((i+.5)/32)*jit;p1.position.set(bulb[0]+Math.cos(t)*q,bulb[1]+(i%4-1.5)*jit/4,bulb[2]+Math.sin(t)*q)});
 const mix=(a,b)=>{const o=new Float32Array(sun.length);for(let k=0;k<o.length;k+=4)for(let j=0;j<3;j++)o[k+j]=enc(sun[k+j]*a[j]+dome[k+j]*b[j]);return o};
 const day=mix([.8,.73,.62],[.42,.47,.54]),night=mix([.014,.02,.045],[.05,.072,.165]);
 // lumière blanche seule : posée en mode « screen » sur la nuit, elle redonne la pièce éclairée
 const L=new Float32Array(sun.length);for(let k=0;k<L.length;k+=4)for(let j=0;j<3;j++){const n=night[k+j],on=enc(sun[k+j]*[.014,.02,.045][j]+dome[k+j]*([.05,.072,.165][j]+.1)+lamp[k+j]);L[k+j]=Math.max(0,1-(1-on)/Math.max(.02,1-n))}
 return{day:save(day),night:save(night),light:save(L)}};
