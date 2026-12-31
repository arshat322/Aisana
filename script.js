import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
const mount=document.querySelector('#flower'), scene=new THREE.Scene();
scene.background=new THREE.Color(0x000000);
const camera=new THREE.PerspectiveCamera(32,1,.1,100);
camera.position.set(0,3.55,11.8); camera.lookAt(0,3.05,0);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5)); renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.15; mount.appendChild(renderer.domElement);
scene.add(new THREE.AmbientLight(0xffd2df,1.55));
const key=new THREE.DirectionalLight(0xffb6ca,2.2); key.position.set(-3,7,6); scene.add(key);
const rim=new THREE.DirectionalLight(0xffe5ed,1.25); rim.position.set(4,4,-5); scene.add(rim);
const fill=new THREE.PointLight(0x8d244a,20,12); fill.position.set(0,3,4); scene.add(fill);

function texture(colors,ink,size=38){
 const c=document.createElement('canvas'); c.width=c.height=1024; const x=c.getContext('2d');
 const g=x.createLinearGradient(0,0,1024,1024); colors.forEach((v,i)=>g.addColorStop(i/2,v));
 x.fillStyle=g; x.fillRect(0,0,1024,1024); x.font=`600 ${size}px Georgia,serif`;
 x.textAlign='center'; x.textBaseline='middle'; x.fillStyle=ink; x.shadowColor='rgba(255,245,248,.55)'; x.shadowBlur=3;
 for(let y=34;y<1040;y+=76) for(let a=-100;a<1150;a+=250) x.fillText('I love you',a,y);
 const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping;
 t.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),8); return t;
}
const pink=texture(['#f5a0b8','#dc5479','#a82b50'],'#fff1f5',40);
const green=texture(['#8ca56a','#466a3b','#263f2a'],'#f0f3d4',34);
const rose=new THREE.Group(); scene.add(rose);
const head=new THREE.Group(); head.position.y=5; rose.add(head);

function petalGeo(length,width,edge,cup,wave=.04){
 const rows=28,cols=22,p=[],uv=[],idx=[];
 for(let i=0;i<=rows;i++){const t=i/rows,w=width*Math.pow(Math.sin(Math.PI*(t*.88+.08)),.62)*(.72+.28*t);
  for(let j=0;j<=cols;j++){const u=j/cols*2-1;
   p.push(u*w,t*length,cup*t+edge*u*u*Math.sin(Math.PI*t)+.075*t*t+wave*Math.pow(Math.abs(u),5)*Math.sin(t*Math.PI*3));
   uv.push(j/cols,t);
  }}
 for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){const a=i*(cols+1)+j,b=a+cols+1;idx.push(a,a+1,b,a+1,b+1,b);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
 g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
}
const petalMat=new THREE.MeshStandardMaterial({map:pink,roughness:.62,side:THREE.DoubleSide,emissive:0x300712,emissiveIntensity:.13});
const rings=[
 {n:9,len:1.52,w:.62,cup:.24,edge:.46,closed:.30,open:1.12,tc:.72,to:.04},
 {n:8,len:1.18,w:.49,cup:.31,edge:.38,closed:.23,open:.82,tc:.92,to:.25},
 {n:7,len:.83,w:.36,cup:.37,edge:.31,closed:.16,open:.55,tc:1.08,to:.52},
 {n:6,len:.53,w:.25,cup:.42,edge:.24,closed:.10,open:.34,tc:1.20,to:.78}
];
const petals=[];
rings.forEach((r,k)=>{for(let i=0;i<r.n;i++){
 const pivot=new THREE.Group(); pivot.rotation.z=i/r.n*Math.PI*2+k*.39;
 pivot.position.z=.10+k*.035;
 const mesh=new THREE.Mesh(petalGeo(r.len,r.w,r.edge,r.cup),petalMat);mesh.rotation.z=(i/r.n-.5)*.12;
 pivot.add(mesh);head.add(pivot);petals.push({pivot,mesh,r,i,k});
}});
for(let i=0;i<5;i++){
 const pivot=new THREE.Group();pivot.rotation.z=i*Math.PI*2/5+.2;pivot.position.z=.18;
 const mesh=new THREE.Mesh(petalGeo(.39,.17,.2,.42),petalMat);mesh.rotation.z=.02;pivot.add(mesh);head.add(pivot);
 petals.push({pivot,mesh,r:{closed:.08,open:.25,tc:1.2,to:.88},i,k:4});
}
const stemMat=new THREE.MeshStandardMaterial({map:green,color:0xa5bd79,roughness:.88});
const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(0,0,0),new THREE.Vector3(.035,1.1,0),new THREE.Vector3(-.025,2.4,0),new THREE.Vector3(.015,3.6,0),new THREE.Vector3(0,5.02,0)]);
rose.add(new THREE.Mesh(new THREE.TubeGeometry(curve,48,.052,10,false),stemMat));
function leafGeo(len,wid){
 const rows=24,cols=16,p=[],uv=[],idx=[];
 for(let i=0;i<=rows;i++){const t=i/rows,w=wid*Math.pow(Math.sin(Math.PI*t),.82);
  for(let j=0;j<=cols;j++){const u=j/cols*2-1;p.push(u*w,t*len,.12*(1-u*u)*Math.sin(Math.PI*t));uv.push(j/cols,t);}}
 for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){const a=i*(cols+1)+j,b=a+cols+1;idx.push(a,b,a+1,a+1,b,b+1);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
}
const leafMat=new THREE.MeshStandardMaterial({map:green,color:0xc0d39a,roughness:.85,side:THREE.DoubleSide});
[{y:1.25,a:-1.05,z:-.2,l:1.55,w:.37},{y:2.15,a:1.15,z:.18,l:1.48,w:.35},{y:3,a:2.65,z:-.15,l:1.1,w:.29},{y:3.65,a:-2.45,z:.16,l:.92,w:.25}].forEach(o=>{
 const group=new THREE.Group();group.position.y=o.y;group.rotation.z=o.a;group.rotation.y=o.z;
 group.add(new THREE.Mesh(leafGeo(o.l,o.w),leafMat));rose.add(group);
});
const bud=new THREE.Group();bud.position.set(-.48,2.65,.03);bud.rotation.z=-.22;rose.add(bud);
for(let i=0;i<6;i++){const q=new THREE.Group();q.rotation.z=i*Math.PI/3;
 const m=new THREE.Mesh(petalGeo(.53,.14,.12,.18),new THREE.MeshStandardMaterial({map:green,color:0x91a96b,side:THREE.DoubleSide}));
 m.rotation.z=.04;q.add(m);bud.add(q);}
function smooth(t){return t*t*(3-2*t);}
function resize(){const w=mount.clientWidth,h=mount.clientHeight;camera.aspect=w/h;camera.position.z=w<650?12.9:11.8;
 camera.position.y=w<650?3.6:3.55;camera.lookAt(0,3.05,0);camera.updateProjectionMatrix();renderer.setSize(w,h,false);}
addEventListener('resize',resize,{passive:true});resize();
const start=performance.now();
function animate(now){requestAnimationFrame(animate);const s=(now-start)/1000,phase=(s%14)/14,raw=phase<.5?phase*2:2-phase*2,b=smooth(raw);
 petals.forEach(({pivot,mesh,r,i})=>{mesh.rotation.z=(i/Math.max(1,(r.n??5))-.5)*.12;
  pivot.scale.y=THREE.MathUtils.lerp(r.closed??.08,r.open??.3,b)/.8;pivot.rotation.z=Math.sin(s*.55+i*.7)*.009;});
 rose.rotation.y=s*.18;rose.rotation.x=Math.sin(s*.28)*.018;renderer.render(scene,camera);}
requestAnimationFrame(animate);
