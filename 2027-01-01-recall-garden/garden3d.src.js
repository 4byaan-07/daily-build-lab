/* Recall Garden 3D scene — original procedural models (Three.js, MIT).
   10 varied flower species, instanced grass, textured soil/hills, sun + rays.
   Uncapped rAF (60/90/120Hz+ displays), delta-time animation, adaptive
   resolution, cached materials/geometry, frozen static matrices, shadow
   map refreshed at most 60x/s; pauses when hidden; static frame for
   reduced-motion / Motion toggle off. No external requests. */
import * as THREE from 'three';

const canvas = document.getElementById('garden3d');
const SPECIES = ['sunflower','tulip','daisy','rose','lavender','hibiscus','marigold','bluebell','poppy','lily'];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let motionOn = !reduced && !document.body.classList.contains('no-motion');
const shotMode = new URLSearchParams(location.search).has('shot');

const renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:true, stencil:false,
  powerPreference:'high-performance' /* no desynchronized: it can tear/flicker on Android compositors */});
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
/* Shadows only move with the slow sway/bloom, so refreshing the shadow map
   at most 60x/s is visually identical while halving shadow cost at 120Hz. */
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xfff2d8, 18, 34);
const camera = new THREE.PerspectiveCamera(42, 1, .1, 60);
camera.position.set(0, 1.1, 14.5);
camera.lookAt(0, .4, 0);

scene.add(new THREE.HemisphereLight(0xfff6e0, 0x5d8a4a, 1.05));
const sunLight = new THREE.DirectionalLight(0xffe3a3, 2.6);
sunLight.position.set(7, 8, 6);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.camera.left = -11; sunLight.shadow.camera.right = 11;
sunLight.shadow.camera.top = 8; sunLight.shadow.camera.bottom = -5;
sunLight.shadow.bias = -0.0004;
scene.add(sunLight);
const fill = new THREE.DirectionalLight(0xbfe0ff, .55);
fill.position.set(-8, 4, 7); scene.add(fill);

/* ---------- procedural high-res textures (canvas, no files) ---------- */
function makeTex(size, draw, repeat){
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  if (repeat){ t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); }
  return t;
}
let seed = 7; const rnd = () => (seed = (seed*16807) % 2147483647) / 2147483647;

const soilTex = makeTex(1024, (g,s)=>{
  const grad = g.createLinearGradient(0,0,0,s);
  grad.addColorStop(0,'#7d5636'); grad.addColorStop(1,'#4e3319');
  g.fillStyle = grad; g.fillRect(0,0,s,s);
  for (let i=0;i<26000;i++){ /* grain */
    const x=rnd()*s, y=rnd()*s, r=.6+rnd()*2.2, l=rnd();
    g.fillStyle = l>.6 ? 'rgba(196,150,96,.5)' : l>.3 ? 'rgba(90,58,32,.55)' : 'rgba(46,29,14,.6)';
    g.beginPath(); g.arc(x,y,r,0,7); g.fill();
  }
  for (let i=0;i<340;i++){ /* pebbles with highlight */
    const x=rnd()*s, y=rnd()*s, r=2.5+rnd()*6;
    g.fillStyle = ['#9b8a76','#7c6a55','#b3a189','#6b5138'][i%4];
    g.beginPath(); g.ellipse(x,y,r,r*.72,rnd()*3,0,7); g.fill();
    g.fillStyle = 'rgba(255,240,210,.35)';
    g.beginPath(); g.ellipse(x-r*.3,y-r*.3,r*.42,r*.26,0,0,7); g.fill();
  }
  g.strokeStyle = 'rgba(40,24,10,.35)'; g.lineWidth = 1.4;
  for (let i=0;i<90;i++){ /* cracks / root fibres */
    let x=rnd()*s, y=rnd()*s; g.beginPath(); g.moveTo(x,y);
    for (let k=0;k<5;k++){ x+=(rnd()-.5)*46; y+=(rnd()-.5)*46; g.lineTo(x,y); }
    g.stroke();
  }
}, 5);
const grassTex = makeTex(1024, (g,s)=>{
  const grad = g.createLinearGradient(0,0,0,s);
  grad.addColorStop(0,'#69b45e'); grad.addColorStop(1,'#2f7a40');
  g.fillStyle = grad; g.fillRect(0,0,s,s);
  for (let i=0;i<15000;i++){ /* blade strokes */
    const x=rnd()*s, y=rnd()*s, h=7+rnd()*20, lean=(rnd()-.5)*8;
    g.strokeStyle = ['rgba(46,122,60,.75)','rgba(110,190,95,.8)','rgba(160,220,120,.65)','rgba(32,96,48,.8)'][i%4];
    g.lineWidth = 1+rnd()*1.6;
    g.beginPath(); g.moveTo(x,y); g.quadraticCurveTo(x+lean*.4,y-h*.6,x+lean,y-h); g.stroke();
  }
  for (let i=0;i<130;i++){ /* tiny wildflower dots */
    g.fillStyle = ['#fff6c9','#ffd6e7','#ffffff'][i%3];
    g.beginPath(); g.arc(rnd()*s, rnd()*s, 1.6+rnd()*2, 0, 7); g.fill();
  }
}, 6);
const petalTex = makeTex(512, (g,s)=>{
  const grad = g.createLinearGradient(0,s,0,0);
  grad.addColorStop(0,'#c9c9c9'); grad.addColorStop(.45,'#f2f2f2'); grad.addColorStop(1,'#ffffff');
  g.fillStyle = grad; g.fillRect(0,0,s,s);
  g.strokeStyle = 'rgba(120,120,120,.30)';
  for (let i=-7;i<=7;i++){ /* veins fanning from base */
    g.lineWidth = i===0 ? 5 : 2.2;
    g.beginPath(); g.moveTo(s/2, s);
    g.quadraticCurveTo(s/2 + i*s*.045, s*.5, s/2 + i*s*.085, s*.03); g.stroke();
  }
  for (let i=0;i<2600;i++){ g.fillStyle='rgba(255,255,255,.16)';
    g.fillRect(rnd()*s, rnd()*s, 2, 2); }
});
const leafTex = makeTex(512, (g,s)=>{
  const grad = g.createLinearGradient(0,s,0,0);
  grad.addColorStop(0,'#2c7a3e'); grad.addColorStop(1,'#57b368');
  g.fillStyle = grad; g.fillRect(0,0,s,s);
  g.strokeStyle = 'rgba(220,255,205,.55)'; g.lineWidth = 7;
  g.beginPath(); g.moveTo(s/2,s); g.lineTo(s/2,0); g.stroke();
  g.lineWidth = 3;
  for (let i=1;i<10;i++){ const y=s-i*s/10;
    g.beginPath(); g.moveTo(s/2,y); g.quadraticCurveTo(s*.72,y-s*.05,s*.96,y-s*.13); g.stroke();
    g.beginPath(); g.moveTo(s/2,y); g.quadraticCurveTo(s*.28,y-s*.05,s*.04,y-s*.13); g.stroke(); }
});
const glowTex = makeTex(256, (g,s)=>{
  const grad = g.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);
  grad.addColorStop(0,'rgba(255,244,190,1)'); grad.addColorStop(.35,'rgba(255,209,102,.55)');
  grad.addColorStop(1,'rgba(255,183,3,0)');
  g.fillStyle = grad; g.fillRect(0,0,s,s);
});

/* ---------- shared geometry / materials ---------- */
function petalGeo(len, wid, bend){
  const geo = new THREE.SphereGeometry(1, 14, 11);
  const pos = geo.attributes.position, v = new THREE.Vector3();
  for (let i=0;i<pos.count;i++){
    v.fromBufferAttribute(pos, i);
    const t = (v.y + 1) / 2;                       /* 0 base → 1 tip */
    const width = Math.pow(Math.sin(Math.PI * Math.min(1, .12 + t*.92)), .72);
    pos.setXYZ(i, v.x * wid * width, t * len, v.z * .09 * len + bend * t * t * len);
  }
  geo.computeVertexNormals();
  return geo;
}
const petalGeoCache = {};
function getPetal(len, wid, bend){
  const k = len+'_'+wid+'_'+bend;
  return petalGeoCache[k] || (petalGeoCache[k] = petalGeo(len, wid, bend));
}
const matCache = {};
function petalMat(colour, rough){
  const k = colour+'_'+(rough??.52);
  return matCache[k] || (matCache[k] = new THREE.MeshStandardMaterial({color:colour, map:petalTex,
    roughness:rough??.52, metalness:0, side:THREE.DoubleSide}));
}
function plainMat(colour, rough){
  const k = 'p'+colour+'_'+(rough??.8);
  return matCache[k] || (matCache[k] = new THREE.MeshStandardMaterial({color:colour, roughness:rough??.8}));
}
const geoCache = {};
function sphereGeo(r, w, h){
  const k = r+'_'+w+'_'+h;
  return geoCache[k] || (geoCache[k] = new THREE.SphereGeometry(r, w, h));
}
const leafMat = new THREE.MeshStandardMaterial({map:leafTex, roughness:.62, side:THREE.DoubleSide});
const stemMat = new THREE.MeshStandardMaterial({color:0x2e8b57, roughness:.7});
const soilMat = new THREE.MeshStandardMaterial({map:soilTex, bumpMap:soilTex, bumpScale:.6, roughness:1});

/* One InstancedMesh per repeated part group instead of one Mesh per petal:
   identical geometry/material/transforms (pixel-identical), far fewer draw
   calls, which is what makes 120fps reachable on phones. */
const _dummy = new THREE.Object3D(), _dummy2 = new THREE.Object3D(), _m4 = new THREE.Matrix4();
function instanced(geo, mat, matrices, castShadow){
  const inst = new THREE.InstancedMesh(geo, mat, matrices.length);
  matrices.forEach((m,i)=>inst.setMatrixAt(i,m));
  inst.instanceMatrix.needsUpdate = true;
  inst.castShadow = !!castShadow;
  inst.frustumCulled = false;
  return inst;
}
function addPetalRing(head, count, len, wid, bend, colour, tilt, zOff, phase){
  const mats = [];
  for (let i=0;i<count;i++){
    _dummy.position.set(0,0,0); _dummy.rotation.set(0,0,(i/count)*Math.PI*2 + (phase||0)); _dummy.scale.set(1,1,1);
    _dummy.updateMatrix();
    _dummy2.position.set(0,0,zOff||0); _dummy2.rotation.set(tilt,0,0); _dummy2.scale.set(1,1,1);
    _dummy2.updateMatrix();
    mats.push(new THREE.Matrix4().multiplyMatrices(_dummy.matrix, _dummy2.matrix));
  }
  head.add(instanced(getPetal(len, wid, bend), petalMat(colour), mats, true));
}
function centreDisk(head, r, colour, bumpColour, bumps){
  const disk = new THREE.Mesh(sphereGeo(r, 20, 14), plainMat(colour, .85));
  disk.scale.z = .45; disk.position.z = .05; disk.castShadow = true; head.add(disk);
  if (bumps){
    const bg = sphereGeo(r*.14, 7, 6);
    const bm = plainMat(bumpColour, .9);
    const inst = new THREE.InstancedMesh(bg, bm, bumps);
    const m = new THREE.Matrix4();
    for (let i=0;i<bumps;i++){
      const a = i*2.39996, rr = r*.88*Math.sqrt(i/bumps);   /* phyllotaxis seeds */
      m.setPosition(Math.cos(a)*rr, Math.sin(a)*rr, .05 + r*.42*Math.cos(rr/r*1.2));
      inst.setMatrixAt(i, m);
    }
    head.add(inst);
  }
}
function stamens(head, count, len, colour, tipColour){
  const sm = plainMat(colour, .6), tm = plainMat(tipColour, .7);
  const stGeo = geoCache['st'+len] || (geoCache['st'+len] = new THREE.CylinderGeometry(.014,.014,len,5));
  const tipGeo = sphereGeo(.045, 8, 7);
  const stMats = [], tipMats = [];
  for (let i=0;i<count;i++){
    const a = i/count*Math.PI*2;
    _dummy.position.set(Math.cos(a)*.07, Math.sin(a)*.07, len/2);
    _dummy.rotation.set(Math.PI/2 - .28, 0, a); _dummy.scale.set(1,1,1);
    _dummy.updateMatrix(); stMats.push(_dummy.matrix.clone());
    _dummy.position.set(Math.cos(a)*.13, Math.sin(a)*.13, len*.96);
    _dummy.rotation.set(0,0,0); _dummy.scale.set(1.5,.7,.7);
    _dummy.updateMatrix(); tipMats.push(_dummy.matrix.clone());
  }
  head.add(instanced(stGeo, sm, stMats, false), instanced(tipGeo, tm, tipMats, false));
}

/* ---------- flower heads: 10 distinct species ---------- */
function buildHead(species){
  const head = new THREE.Group();
  switch(species){
    case 'sunflower':
      addPetalRing(head, 21, .78, .17, -.16, 0xf7b801, -.32, -.04, 0);
      addPetalRing(head, 16, .62, .15, -.1, 0xffcf3f, -.18, .0, .2);
      centreDisk(head, .34, 0x6b4423, 0x3d2712, 90); break;
    case 'daisy':
      addPetalRing(head, 18, .58, .16, -.2, 0xffffff, -.3, -.03, 0);
      addPetalRing(head, 13, .46, .14, -.12, 0xfff6e9, -.15, .01, .24);
      centreDisk(head, .22, 0xf2a81d, 0xd98a06, 55); break;
    case 'marigold':
      addPetalRing(head, 16, .5, .24, -.45, 0xe4572e, -.75, -.08, 0);
      addPetalRing(head, 13, .44, .23, -.4, 0xf28c28, -.5, -.02, .24);
      addPetalRing(head, 10, .36, .21, -.32, 0xffb703, -.28, .04, .1);
      centreDisk(head, .17, 0xd96c06, 0xb3540a, 40); break;
    case 'hibiscus':
      addPetalRing(head, 5, .85, .52, -.34, 0xe56399, -.42, -.02, .3);
      centreDisk(head, .15, 0xc2185b, 0x8e0e42, 0);
      stamens(head, 7, .62, 0xffe08a, 0xf2a81d); break;
    case 'poppy':
      addPetalRing(head, 4, .8, .58, -.5, 0xd6455b, -.62, -.02, .4);
      addPetalRing(head, 4, .66, .5, -.42, 0xe4572e, -.4, .03, .4+Math.PI/4);
      centreDisk(head, .17, 0x2b2b3a, 0x11111c, 26);
      stamens(head, 12, .3, 0x3a3a4a, 0x1c1c28); break;
    case 'lily':
      addPetalRing(head, 6, .95, .3, -.52, 0xf6e8ff, -.55, -.02, 0);
      addPetalRing(head, 6, .8, .26, -.4, 0xe9d5ff, -.35, .02, Math.PI/6);
      stamens(head, 6, .55, 0xd9c7f2, 0xb97a08); break;
    case 'tulip': { /* upright cup of overlapping petals */
      const cols = [0xe56399, 0xd6457b, 0xf28bb4];
      for (let ring=0; ring<3; ring++){
        const n = 6-ring, mats = [];
        for (let i=0;i<n;i++){
          _dummy.position.set(0,0,0); _dummy.rotation.set(0, i/n*Math.PI*2 + ring*.5, 0); _dummy.scale.set(1,1,1);
          _dummy.updateMatrix();
          _dummy2.position.set(0, -.1, .2-ring*.055); _dummy2.rotation.set(-.34 + ring*.13, 0, 0); _dummy2.scale.set(1,1,1);
          _dummy2.updateMatrix();
          mats.push(new THREE.Matrix4().multiplyMatrices(_dummy.matrix, _dummy2.matrix));
        }
        head.add(instanced(getPetal(.85-ring*.12, .34-ring*.04, -.3), petalMat(cols[ring]), mats, true));
      }
      head.rotation.x = -.22; break; }
    case 'rose': { /* layered spiral petals */
      const cols = [0xb3123f, 0xd6455b, 0xe5637f, 0xf28ba0];
      for (let ring=0; ring<4; ring++){
        const n = 8-ring, mats = [];
        for (let i=0;i<n;i++){
          _dummy.position.set(0,0,0); _dummy.rotation.set(0,0, i/n*Math.PI*2 + ring*.62); _dummy.scale.set(1,1,1);
          _dummy.updateMatrix();
          _dummy2.position.set(0,0,ring*.045); _dummy2.rotation.set(-.95 + ring*.24, 0, 0); _dummy2.scale.set(1,1,1);
          _dummy2.updateMatrix();
          mats.push(new THREE.Matrix4().multiplyMatrices(_dummy.matrix, _dummy2.matrix));
        }
        head.add(instanced(getPetal(.62-ring*.11, .4-ring*.06, -.72), petalMat(cols[ring], .45), mats, true));
      }
      const bud = new THREE.Mesh(sphereGeo(.15,14,11), petalMat(0xc21847,.45));
      bud.scale.set(1,1,.75); bud.position.z = .14; head.add(bud);
      head.rotation.x = -.3; break; }
    case 'lavender': { /* bud spike */
      const budGeo = sphereGeo(.085, 9, 8);
      const cols = [0x7c4dbd, 0x9b6dd6, 0x6a3fb5], budMats = [[],[],[]];
      for (let i=0;i<34;i++){
        const t = i/34, a = i*2.4, rr = .16*(1-t*.75);
        _dummy.position.set(Math.cos(a)*rr, t*1.05, Math.sin(a)*rr);
        _dummy.rotation.set(0,0,0); _dummy.scale.set(.85, 1.45, .85);
        _dummy.updateMatrix(); budMats[i%3].push(_dummy.matrix.clone());
      }
      budMats.forEach((mats,ci)=>head.add(instanced(budGeo, petalMat(cols[ci], .6), mats, true)));
      head.position.y = -.15; break; }
    case 'bluebell': { /* hanging bells on an arch */
      const bellMat = petalMat(0x4d7dd6, .5), rimMat = petalMat(0x8fb2ec, .5);
      const cupGeo = geoCache.bluebellCup ||
        (geoCache.bluebellCup = new THREE.CylinderGeometry(.07,.19,.34,12,1,true));
      const lipMats = [];
      for (let i=0;i<6;i++){
        const t = i/5, bx = (t-.18)*.85, by = .42 - t*t*.72;
        const bell = new THREE.Group(); bell.position.set(bx, by, 0);
        const cup = new THREE.Mesh(cupGeo, bellMat);
        cup.position.y = -.17; cup.castShadow = true; bell.add(cup);
        bell.rotation.z = .5 - t*.5; head.add(bell);
        _dummy.position.set(bx, by, 0); _dummy.rotation.set(0,0,.5 - t*.5); _dummy.scale.set(1,1,1);
        _dummy.updateMatrix();
        for (let k=0;k<6;k++){
          _dummy2.position.set(0,0,0); _dummy2.rotation.set(0, k/6*Math.PI*2, 0); _dummy2.scale.set(1,1,1);
          _dummy2.updateMatrix();
          const lipM = new THREE.Matrix4().multiplyMatrices(_dummy.matrix, _dummy2.matrix);
          _dummy2.position.set(0,-.34,.17); _dummy2.rotation.set(2.5,0,0); _dummy2.updateMatrix();
          lipMats.push(lipM.multiply(_dummy2.matrix));
        }
      }
      head.add(instanced(getPetal(.16,.07,.5), rimMat, lipMats, false));
      break; }
  }
  return head;
}

/* ---------- plants ---------- */
const plants = [];
function buildPlant(i){
  const species = SPECIES[i % SPECIES.length];
  const group = new THREE.Group();
  const mound = new THREE.Mesh(sphereGeo(.33, 18, 12), soilMat);
  mound.scale.set(1.3,.3,1); mound.position.y = .02;
  mound.receiveShadow = true; group.add(mound);
  const pebble = new THREE.Mesh(sphereGeo(.09,9,7), plainMat(0xa08b74, .95));
  pebble.scale.set(1.3,.6,1); pebble.position.set(.34,.05,.22); group.add(pebble);

  const stemGroup = new THREE.Group(); group.add(stemGroup);
  const bend = ((i*37)%5-2)*.09;
  let H = 1.72 + (i%5)*.34; /* staggered heights */
  if (species==='lavender') H *= .6; /* bud spike adds its own height */
  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0,0,0), new THREE.Vector3(bend*2,H*.55,0), new THREE.Vector3(bend,H,0));
  const stem = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, .045, 7), stemMat);
  stem.castShadow = true; stemGroup.add(stem);
  const leafCount = 3 + (i%3), leafMats = [];
  for (let l=0;l<leafCount;l++){
    const t = .22 + l*.2, p = curve.getPoint(t), side = l%2 ? 1 : -1;
    _dummy.position.copy(p); _dummy.rotation.set(0, side*.7 + (i%3)*.3, 0); _dummy.scale.set(1,1,1);
    _dummy.updateMatrix();
    _dummy2.position.set(0,0,0); _dummy2.rotation.set(-.25, 0, side*1.12); _dummy2.scale.set(1,1,1);
    _dummy2.updateMatrix();
    leafMats.push(new THREE.Matrix4().multiplyMatrices(_dummy.matrix, _dummy2.matrix));
  }
  stemGroup.add(instanced(getPetal(.54,.23,-.42), leafMat, leafMats, true));
  const head = buildHead(species);
  head.position.set(bend, H+.12, 0);
  if (species !== 'tulip' && species !== 'lavender' && species !== 'bluebell') head.rotation.x = -.34;
  stemGroup.add(head);
  /* sprout leaves shown at low growth */
  const sprout = new THREE.Group();
  sprout.add(instanced(getPetal(.42,.2,-.3), leafMat, [-1,1].map(side=>{
    _dummy.position.set(0,.06,0); _dummy.rotation.set(0,0,side*.85); _dummy.scale.set(1,1,1);
    _dummy.updateMatrix(); return _dummy.matrix.clone();
  }), false));
  group.add(sprout);
  scene.add(group);
  const plant = {group, stemGroup, head, sprout, species, growth:.5, target:.5, pop:0,
                 phase:i*1.37, baseScale:1};
  plants.push(plant);
  return plant;
}
for (let i=0;i<10;i++) buildPlant(i);

/* decorative background flowers (smaller, softer) */
const bgFlowers = [];
for (let i=0;i<16;i++){
  const p = buildPlant(i+3);
  p.decor = true; bgFlowers.push(p);
}
plants.splice(10, 16); /* main 10 stay in `plants`; decor tracked separately */
const allPlants = plants.concat(bgFlowers);
/* Everything inside a plant except group/stemGroup/head/sprout never moves
   relative to its parent, so freeze those matrices: the renderer then skips
   recomputing hundreds of local matrices every frame. Same pixels. */
function freezeStatic(root, keep){
  root.traverse(o=>{
    if (o !== root && !(keep && keep.has(o))){
      o.matrixAutoUpdate = false; o.updateMatrix();
    }
  });
}
allPlants.forEach(p=>{
  freezeStatic(p.stemGroup, new Set([p.head]));
  freezeStatic(p.sprout, null);
});

/* ---------- hills, soil, grass ---------- */
function hill(rx, ry, x, y, z, colour){
  const h = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 28),
    new THREE.MeshStandardMaterial({map:grassTex, color:colour, roughness:.95}));
  h.scale.set(rx, ry, 3.2); h.position.set(x, y, z);
  h.receiveShadow = true; scene.add(h); return h;
}
const hills=[hill(15, 4.6, -4.5, -4.4, -6.5, 0xd8eed2), hill(16, 5.2, 5.5, -5.1, -4.2, 0xc4e6c8)];

const soil = new THREE.Mesh(new THREE.PlaneGeometry(34, 7, 1, 1), soilMat);
soil.rotation.x = -Math.PI/2.55; soil.position.set(0, -3.35, 1.6);
soil.receiveShadow = true; scene.add(soil);
const grassBank = new THREE.Mesh(new THREE.PlaneGeometry(34, 3.4),
  new THREE.MeshStandardMaterial({map:grassTex, roughness:.95}));
grassBank.rotation.x = -Math.PI/2.7; grassBank.position.set(0, -2.62, -1.1);
grassBank.receiveShadow = true; scene.add(grassBank);

/* instanced grass blades with wind sway */
const GRASS_N = innerWidth < 700 ? 1500 : 3200;
const bladeGeo = (()=>{ /* tapered 3-segment blade, origin at base */
  const g = new THREE.PlaneGeometry(.045, 1, 1, 3); g.translate(0,.5,0);
  const pos = g.attributes.position;
  for (let i=0;i<pos.count;i++){
    const y = pos.getY(i);
    pos.setX(i, pos.getX(i) * (1-y*.92));
    pos.setZ(i, y*y*.16);
  }
  g.computeVertexNormals(); return g;
})();
const grassUniforms = { uTime:{value:0} };
const grassMat = new THREE.MeshStandardMaterial({color:0xffffff, roughness:.85, side:THREE.DoubleSide});
grassMat.onBeforeCompile = (sh)=>{
  sh.uniforms.uTime = grassUniforms.uTime;
  sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>',
    `#include <begin_vertex>
     float swayAmt = position.y * position.y;
     transformed.x += sin(uTime*1.7 + float(gl_InstanceID)*1.37) * .09 * swayAmt;
     transformed.z += cos(uTime*1.3 + float(gl_InstanceID)*2.11) * .05 * swayAmt;`);
  sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>',
    `#include <color_vertex>
     vColor *= mix(.55, 1.25, position.y);`);
};
grassMat.vertexColors = false;
const grass = new THREE.InstancedMesh(bladeGeo, grassMat, GRASS_N);
{
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(),
        s = new THREE.Vector3(), col = new THREE.Color();
  for (let i=0;i<GRASS_N;i++){
    const x = (rnd()*2-1)*11.5, z = -3.4 + rnd()*5.6;
    const y = -2.95 + (z+3.4)*.16 + rnd()*.14 - Math.abs(x)*.012;
    e.set((rnd()-.5)*.35, rnd()*Math.PI, (rnd()-.5)*.35); q.setFromEuler(e);
    const h = .15 + rnd()*.34;
    s.set(1, h, 1);
    m.compose(new THREE.Vector3(x,y,z), q, s);
    grass.setMatrixAt(i, m);
    col.setHSL(.29 + rnd()*.06, .58, .22 + rnd()*.16);
    grass.setColorAt(i, col);
  }
  grass.instanceMatrix.needsUpdate = true;
  if (grass.instanceColor) grass.instanceColor.needsUpdate = true;
}
grass.frustumCulled = false;
scene.add(grass);

/* ---------- sun with rays ---------- */
const sunGroup = new THREE.Group();
const sunCore = new THREE.Mesh(new THREE.SphereGeometry(.78, 36, 26),
  new THREE.MeshBasicMaterial({color:0xffd166}));
sunGroup.add(sunCore);
const sunFace = new THREE.Mesh(new THREE.SphereGeometry(.8, 36, 26),
  new THREE.MeshBasicMaterial({map:makeTex(512,(g,s)=>{
    const grad = g.createRadialGradient(s*.38,s*.36,10,s/2,s/2,s/2);
    grad.addColorStop(0,'#fff7d6'); grad.addColorStop(.55,'#ffd166'); grad.addColorStop(1,'#ff9e2c');
    g.fillStyle = grad; g.fillRect(0,0,s,s);
    for (let i=0;i<900;i++){ g.fillStyle='rgba(255,140,40,.18)';
      g.beginPath(); g.arc(rnd()*s,rnd()*s,1+rnd()*3.4,0,7); g.fill(); }
  })}));
sunGroup.add(sunFace);
const glow = new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex, transparent:true,
  depthWrite:false, opacity:.95}));
glow.scale.set(6.4,6.4,1); sunGroup.add(glow);
const rays = new THREE.Group();
{
  const rayMat = new THREE.MeshBasicMaterial({color:0xffc94d, transparent:true, opacity:.3,
    side:THREE.DoubleSide, depthWrite:false});
  [1.25, .8].forEach((len, parity)=>{
    const rayGeo = new THREE.ConeGeometry(.21, len, 4);
    rayGeo.translate(0, len/2 + .95, 0); rayGeo.scale(1,1,.24);
    const mats = [];
    for (let i=parity;i<12;i+=2){
      _dummy.position.set(0,0,0); _dummy.rotation.set(0,0,i/12*Math.PI*2); _dummy.scale.set(1,1,1);
      _dummy.updateMatrix(); mats.push(_dummy.matrix.clone());
    }
    rays.add(instanced(rayGeo, rayMat, mats, false));
  });
}
sunGroup.add(rays);
freezeStatic(rays, null);
sunCore.matrixAutoUpdate = false; sunCore.updateMatrix();
sunFace.matrixAutoUpdate = false; sunFace.updateMatrix();
scene.add(sunGroup);

/* drifting pollen sparkles */
const POLLEN = 90;
const pollenGeo = new THREE.BufferGeometry();
{
  const arr = new Float32Array(POLLEN*3);
  for (let i=0;i<POLLEN;i++){
    arr[i*3] = (rnd()*2-1)*10; arr[i*3+1] = -2 + rnd()*5.5; arr[i*3+2] = -2 + rnd()*4;
  }
  pollenGeo.setAttribute('position', new THREE.BufferAttribute(arr,3));
}
const pollen = new THREE.Points(pollenGeo, new THREE.PointsMaterial({color:0xffe08a,
  size:.075, map:glowTex, transparent:true, opacity:.8, depthWrite:false}));
pollen.frustumCulled = false;
scene.add(pollen);

/* ---------- layout (mobile: bigger, tighter flowers) ---------- */
let viewW = 16, viewH = 9, mobile = false;
function layout(w = innerWidth, h = innerHeight){
  mobile = w < 700;
  camera.aspect = w/h;
  camera.position.z = mobile ? 12.6 : 14.5;
  camera.updateProjectionMatrix();
  viewH = 2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*camera.position.z;
  viewW = viewH*camera.aspect;
  allPlants.forEach(p=>{ p._g = -1; }); /* baseScale may change below */
  const groundY = -viewH/2 + viewH*(mobile ? .095 : .055);
  const spread = viewW*.465;
  plants.forEach((p,i)=>{
    if (mobile){ /* two rows: 5 big front flowers + 5 behind, all clearly visible */
      const front = i%2===0, k = Math.floor(i/2);
      p.group.position.set((k/4*2-1)*spread + (front?.34:-.34), groundY + (front?0:.92), front?.7:-1.5);
      p.baseScale = front ? 1.3 : .9;
    } else {
      const t = i/(plants.length-1);
      p.group.position.set((t*2-1)*spread + ((i*29)%17-8)*.03,
                           groundY + (i%2)*.22, (i%3)*.55 - .2);
      p.baseScale = 1.38 * (.92 + (i%4)*.1);
    }
  });
  bgFlowers.forEach((p,i)=>{
    const t = i/(bgFlowers.length-1);
    p.group.position.set((t*2-1)*spread*1.05, groundY + (mobile?1.25:.8) + (i%3)*.28, -2.7 - (i%3)*.7);
    p.baseScale = (mobile ? .7 : .55) * (.8 + (i%4)*.12);
    p.target = .72 + (i%4)*.09; p.growth = p.target;
  });
  hills[0].scale.set(viewW*.85, viewH*.34, 3.2); hills[0].position.set(-viewW*.16, groundY-1.7, -6.5);
  hills[1].scale.set(viewW*.92, viewH*.37, 3.2); hills[1].position.set(viewW*.18, groundY-2.2, -4.2);
  sunGroup.position.set(viewW/2 - (mobile?.42:1.9), viewH/2 - (mobile?.62:1.7), -3.5);
  const ss = mobile ? .46 : 1; sunGroup.scale.set(ss,ss,ss);
  soil.position.y = groundY - .55;
  grassBank.position.y = groundY + .12;
}
layout();

/* ---------- growth + animation ---------- */
function applyGrowth(p, t){
  const g = p.growth;
  if (Math.abs(g - (p._g ?? -1)) > .0004 || p.pop < 1 || p._pop !== p.pop){
    p._g = g; p._pop = p.pop;
    p.stemGroup.scale.set(1, .16 + g*.84, 1);
    p.stemGroup.visible = g > .04;
    const bloom = THREE.MathUtils.smoothstep(g, .5, 1);
    const popScale = 1 + Math.sin(Math.min(p.pop,1)*Math.PI)*.22;
    const hs = Math.max(bloom, .001) * popScale;
    p.head.scale.set(hs, hs, hs);
    p.head.visible = bloom > .01;
    p.sprout.visible = g <= .55;
    const ss = .5 + g*.9; p.sprout.scale.set(ss,ss,ss);
    const s = p.baseScale; p.group.scale.set(s,s,s);
  }
  p.group.rotation.z = motionOn ? Math.sin(t*1.25 + p.phase)*.035 : 0;
  p.head.rotation.z = motionOn ? Math.sin(t*1.6 + p.phase*1.7)*.06 : 0;
}
function setGrowths(growths){
  growths.forEach((g,i)=>{
    const p = plants[i]; if (!p) return;
    if (g > p.target + .12) p.pop = 0;      /* new bloom → pop animation */
    p.target = g;
  });
  if (!running) renderFrame(performance.now());
}

/* Adaptive resolution for 60/90/120Hz+ displays — flicker-safe version.
   rAF is never capped, so a 120Hz phone/PC renders at 120fps. The old
   up/down adaptation oscillated on mobile: every pixel-ratio change
   reallocates (and clears) the drawing buffer, which reads as screen
   flicker, and URL-bar show/hide fired resize constantly. Now:
   - ratio only ever steps DOWN, after sustained misses (hysteresis),
     at most 3 times, >=3s apart, never back up during the session;
   - height-only resizes <=140px (mobile URL bar) are ignored and real
     resizes are debounced, so layout/buffer stay put while scrolling;
   - refresh rate locks after ~2s of samples instead of chasing EMA.
   Graphics/settings themselves never change. */
const modestHW = (navigator.hardwareConcurrency||8) <= 4 || (navigator.deviceMemory||8) <= 4;
const dprCap = Math.min(devicePixelRatio||1, innerWidth<700 ? (modestHW ? 1.25 : 1.5) : 2);
let pixelRatio = dprCap, frameEMA = 16.7, costEMA = 4;
let refreshHz = 60, budgetMs = 1000/60, refreshSamples = 0, refreshLocked = false;
let slowScore = 0, ratioChanges = 0, adaptCooldown = performance.now() + 1200;
let cssW = innerWidth, cssH = innerHeight;
function applySize(){
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(cssW, cssH, false);
  layout(cssW, cssH);
  renderer.shadowMap.needsUpdate = true;
  if (!running) renderFrame(performance.now());
}
function resize(force){
  const w = innerWidth, h = innerHeight;
  if (!force && Math.abs(w-cssW) <= 2 && Math.abs(h-cssH) <= 140) return; /* URL bar */
  if (!force && w === cssW && h === cssH) return;
  cssW = w; cssH = h; applySize();
}
let resizeTimer = 0;
addEventListener('resize', ()=>{
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(()=>resize(false), 180);
});
addEventListener('orientationchange', ()=>{
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(()=>resize(true), 250);
});
resize(true);

let running = false, raf = 0, lastT = 0, frameNo = 0;
function renderFrame(now){
  const t = now/1000;
  const dt = Math.min(.05, Math.max(.0001, (now-lastT)/1000 || .016)); lastT = now;
  const k = 1 - Math.exp(-dt*3.2);           /* frame-rate independent easing */
  for (let i=0;i<allPlants.length;i++){
    const p = allPlants[i];
    p.growth += (p.target - p.growth) * k;
    if (p.pop < 1) p.pop = Math.min(1, p.pop + dt*1.7);
    applyGrowth(p, t);
  }
  if (motionOn){
    grassUniforms.uTime.value = t;
    rays.rotation.z = t*.07;
    const breathe = 1 + Math.sin(t*1.05)*.035;
    glow.scale.set(6.4*breathe, 6.4*breathe, 1);
    pollen.rotation.y = Math.sin(t*.12)*.05;
    pollen.position.y = Math.sin(t*.5)*.14;
  }
  /* deterministic shadow refresh: every frame at <=90Hz, every 2nd at 120Hz+
     (a wall-clock 16.6ms gate jittered between frames and flickered shadows) */
  if (++frameNo % (refreshHz > 90 ? 3 : refreshHz > 60 ? 2 : 1) === 0) renderer.shadowMap.needsUpdate = true;
  renderer.render(scene, camera);
}
function loop(now){
  if (!running) return;
  raf = requestAnimationFrame(loop);          /* schedule first: uncapped, display-rate */
  const interval = now - (loop.prev || now); loop.prev = now;
  const start = performance.now();
  renderFrame(now);
  const cost = performance.now() - start;
  if (interval > 3 && interval < 50){
    frameEMA = frameEMA*.95 + interval*.05;
    if (!refreshLocked){
      const hz = 1000/Math.max(frameEMA, .1);
      const steps = [30,60,90,120,144,165,240];
      for (const st of steps) if (Math.abs(hz-st)/st < .14){ refreshHz = st; budgetMs = 1000/st; break; }
      if (++refreshSamples >= 120) refreshLocked = true;
    }
    /* hysteresis: only sustained misses count; one good frame decays score */
    slowScore = interval > budgetMs*1.35 ? slowScore + 1 : Math.max(0, slowScore - 2);
  }
  costEMA = costEMA*.95 + cost*.05;
  if (now > adaptCooldown && slowScore >= 40 && ratioChanges < 4 && pixelRatio > .85){
    pixelRatio = Math.max(.85, Math.round((pixelRatio - .2)*100)/100);
    ratioChanges++; slowScore = 0; adaptCooldown = now + 2500;
    applySize(); /* monotonic step-down only: ratio never climbs back */
  }
}
let modalPaused = false;
function start(){ if (!running && motionOn && !document.hidden && !scrollPaused && !modalPaused){ running = true; lastT = performance.now(); loop.prev = 0; raf = requestAnimationFrame(loop); } }
function stop(){ running = false; cancelAnimationFrame(raf); }
document.addEventListener('visibilitychange', ()=>{ document.hidden ? stop() : start(); });
let scrollPaused = false, scrollTimer = 0, scrollCount = 0;
addEventListener('scroll', ()=>{
  if (!motionOn) return;
  scrollCount++;
  if (!scrollPaused){ scrollPaused = true; stop(); }
  clearTimeout(scrollTimer);
  scrollTimer = setTimeout(()=>{ scrollPaused = false; start(); }, 140);
}, {passive:true});

window.RecallGarden3D = {
  ready: true, species: SPECIES.slice(), plantCount: plants.length,
  grassBlades: GRASS_N, setGrowths,
  setMotion(on){ motionOn = !!on && !reduced; on ? start() : (stop(), renderFrame(performance.now())); },
  /* modal/sheet open: stop rendering behind it (same graphics, fewer wasted frames) */
  setPaused(on){ modalPaused = !!on; modalPaused ? stop() : start(); },
  stats(){ return {pixelRatio, refreshHz, fps:Math.round(1000/Math.max(frameEMA,.1)),
    frameMs:Math.round(frameEMA*10)/10, costMs:Math.round(costEMA*10)/10,
    triangles: renderer.info.render.triangles, calls: renderer.info.render.calls,
    ratioChanges, refreshLocked, refreshSamples, slowScore, cssW, cssH, scrollPaused, modalPaused}; }
};
document.body.classList.add('garden3d-on');
/* honour growths requested before the bundle finished loading */
if (window.__pendingGrowths) setGrowths(window.__pendingGrowths);
allPlants.forEach(p=>{ p.growth = p.target; });
renderFrame(performance.now());
if (shotMode){ /* settle a few frames so screenshots show the final scene */
  for (let i=0;i<8;i++) renderFrame(performance.now()+i*90);
} else start();
