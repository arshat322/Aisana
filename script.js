import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const mount = document.querySelector('#flower');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);

const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
camera.position.set(0, 3.1, 10.8);
camera.lookAt(0, 2.45, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.25;
mount.appendChild(renderer.domElement);

scene.add(new THREE.AmbientLight(0xffc5d7, 1.25));
const key = new THREE.PointLight(0xff9fbe, 85, 18);
key.position.set(-3, 6, 5);
scene.add(key);
const rim = new THREE.PointLight(0xffd7e5, 55, 15);
rim.position.set(4, 4, -4);
scene.add(rim);
const fill = new THREE.PointLight(0x8c244d, 28, 12);
fill.position.set(1, 1, 4);
scene.add(fill);

function textTexture({base = '#d94c78', ink = '#fff0f5', size = 46, repeatX = 2, repeatY = 7} = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = 768; canvas.height = 768;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 768, 768);
  grad.addColorStop(0, '#f7a0b9'); grad.addColorStop(.48, base); grad.addColorStop(1, '#8f244b');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 768, 768);
  ctx.font = `bold ${size}px Georgia, serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.shadowColor = '#fff0f5'; ctx.shadowBlur = 7;
  ctx.fillStyle = ink;
  for (let y = 42; y < 790; y += 93) {
    for (let x = -100; x < 870; x += 210) {
      ctx.fillText('I love you', x, y);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
  return tex;
}

const petalTexture = textTexture();
const leafTexture = textTexture({base:'#456d39', ink:'#eff8d9', size:39});
const stemTexture = textTexture({base:'#426b36', ink:'#e6f2d0', size:40});

function makePetalGeometry(width, length, curl = 0.22) {
  const positions = [], uvs = [], indices = [];
  const rows = 24, cols = 16;
  for (let i = 0; i <= rows; i++) {
    const v = i / rows;
    const half = width * Math.pow(Math.sin(Math.PI * (v * .88 + .08)), .72) * (0.72 + .28 * v);
    for (let j = 0; j <= cols; j++) {
      const u = j / cols * 2 - 1;
      const x = u * half;
      const z = v * length;
      const y = curl * v * v + 0.12 * u * u * Math.sin(Math.PI * v) + 0.055 * Math.cos(u * Math.PI) * v;
      positions.push(x, y, z);
      uvs.push(j / cols, 1 - v);
    }
  }
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const a = i * (cols + 1) + j, b = a + cols + 1;
    indices.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(indices); g.computeVertexNormals();
  return g;
}

const flower = new THREE.Group();
scene.add(flower);
const head = new THREE.Group();
head.position.y = 4.25;
flower.add(head);

const petalGroups = [];
const layers = [
  { count: 9, length: 1.55, width: .57, y: -.04, open: 1.06, tilt: .16 },
  { count: 8, length: 1.18, width: .43, y: .05, open: .88, tilt: .40 },
  { count: 7, length: .82, width: .32, y: .13, open: .68, tilt: .68 }
];

layers.forEach((layer, layerIndex) => {
  for (let i = 0; i < layer.count; i++) {
    const pivot = new THREE.Group();
    const angle = (i / layer.count) * Math.PI * 2 + layerIndex * .31;
    pivot.rotation.y = angle;
    pivot.position.y = layer.y;
    const mesh = new THREE.Mesh(
      makePetalGeometry(layer.width, layer.length, .22 + layerIndex * .04),
      new THREE.MeshStandardMaterial({ map: petalTexture, color: 0xffffff, roughness: .48, metalness: .03, side: THREE.DoubleSide, emissive: 0x4a0d25, emissiveIntensity: .20 })
    );
    mesh.rotation.x = layer.tilt;
    pivot.add(mesh);
    head.add(pivot);
    petalGroups.push({ pivot, mesh, layer, i, layerIndex });
  }
});

// Inner rose spiral: smaller cupped petals.
for (let i = 0; i < 5; i++) {
  const p = new THREE.Group();
  p.rotation.y = i * Math.PI * 2 / 5;
  p.position.y = .22;
  const m = new THREE.Mesh(
    makePetalGeometry(.19, .48, .16),
    new THREE.MeshStandardMaterial({ map: petalTexture, roughness: .42, side: THREE.DoubleSide, emissive: 0x5b102b, emissiveIntensity: .25 })
  );
  m.rotation.x = .82;
  p.add(m); head.add(p);
  petalGroups.push({ pivot: p, mesh: m, layer: {open:.38, tilt:.82}, i, layerIndex: 3 });
}

// Stem
const stem = new THREE.Mesh(
  new THREE.CylinderGeometry(.075, .105, 4.35, 16),
  new THREE.MeshStandardMaterial({ map: stemTexture, color: 0x9bb66d, roughness: .8 })
);
stem.position.y = 2.05;
flower.add(stem);

function makeLeaf(length, width) {
  const g = new THREE.BufferGeometry();
  const pos = [], uv = [], idx = [];
  const rows = 18, cols = 12;
  for (let i=0;i<=rows;i++) {
    const v=i/rows, half=width*Math.sin(Math.PI*v)**.8;
    for(let j=0;j<=cols;j++){
      const u=j/cols*2-1;
      pos.push(u*half, .12*Math.sin(Math.PI*v)*(1-u*u), v*length);
      uv.push(j/cols, 1-v);
    }
  }
  for(let i=0;i<rows;i++) for(let j=0;j<cols;j++){
    const a=i*(cols+1)+j,b=a+cols+1; idx.push(a,b,a+1,b,b+1,a+1);
  }
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}
const leafMat = new THREE.MeshStandardMaterial({map:leafTexture, side:THREE.DoubleSide, roughness:.8, color:0xd0e2a0});
[
  {y:1.25, x:-.10, rz:-.82, ry:-.8, l:1.65, w:.43},
  {y:2.0, x:.08, rz:.88, ry:1.0, l:1.5, w:.40},
  {y:2.75, x:-.03, rz:-.72, ry:2.2, l:1.25, w:.34},
  {y:3.25, x:.02, rz:.85, ry:-1.9, l:1.05, w:.29}
].forEach(o=>{
  const group=new THREE.Group(); group.position.set(o.x,o.y,0); group.rotation.set(0,o.ry,o.rz);
  const leaf=new THREE.Mesh(makeLeaf(o.l,o.w),leafMat); group.add(leaf); flower.add(group);
});

// Small side bud, built from text-covered tapered petals.
const bud = new THREE.Group();
bud.position.set(-.55, 2.55, .05);
bud.rotation.z = -.22;
flower.add(bud);
for(let i=0;i<6;i++){
  const p=new THREE.Group(); p.rotation.y=i*Math.PI/3;
  const m=new THREE.Mesh(makePetalGeometry(.17,.62,.1),new THREE.MeshStandardMaterial({map:leafTexture,color:0x9cb56b,side:THREE.DoubleSide,roughness:.8}));
  m.rotation.x=.5; p.add(m); bud.add(p);
}

function ease(t) { return t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t+2,3)/2; }
let start = performance.now();
function resize() {
  const w = mount.clientWidth, h = mount.clientHeight;
  camera.aspect = w / h; camera.position.z = w < 600 ? 12.2 : 10.8;
  camera.position.y = w < 600 ? 3.0 : 3.15;
  camera.lookAt(0, 2.45, 0);
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
}
window.addEventListener('resize', resize, {passive:true});
resize();

function animate(now) {
  requestAnimationFrame(animate);
  const elapsed = (now - start) / 1000;
  const cycle = (elapsed % 12) / 12;
  const bloom = cycle < .5 ? ease(cycle * 2) : 1 - ease((cycle - .5) * 2);
  petalGroups.forEach(({pivot, mesh, layer, i, layerIndex}) => {
    const open = layer.open ?? .5;
    const closedX = .95 + layerIndex * .12;
    const openX = layer.tilt ?? .25;
    mesh.rotation.x = THREE.MathUtils.lerp(closedX, openX, bloom);
    const spread = THREE.MathUtils.lerp(.43, 1, bloom);
    mesh.scale.setScalar(1);
    pivot.scale.set(1, 1, spread);
    pivot.position.y = (layer.y ?? .2) - (1-bloom)*.12;
    pivot.rotation.z = THREE.MathUtils.lerp(-.12, .05, bloom) + Math.sin(elapsed*1.1+i)*.012;
  });
  flower.rotation.y = elapsed * .23;
  flower.rotation.x = Math.sin(elapsed * .32) * .035;
  head.rotation.z = Math.sin(elapsed * .55) * .025;
  renderer.render(scene, camera);
}
requestAnimationFrame(animate);
