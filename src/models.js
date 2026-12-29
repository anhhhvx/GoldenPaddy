import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createWorld } from './world.js';

// ============================================================================
// Exact original materials, primitives, and lighting palettes from main.js & world.js
// ============================================================================
const mat = (color, roughness = 1) =>
  new THREE.MeshStandardMaterial({ color, roughness, flatShading: true });

const M = {
  earth: mat(0x9d7750),
  grass: mat(0x8bab67),
  bank: mat(0xc3ad7e),
  path: mat(0xd9bd90),
  soil: mat(0x9b8158),
  greenSoil: mat(0x829a55),
  goldSoil: mat(0xc7ad53),
  trunk: mat(0x78563e),
  leaf: mat(0x4e783f),
  leaf2: mat(0x88a84c),
  roof: mat(0xb65e3d),
  wall: mat(0xf0d8a1),
  wood: mat(0x936749),
  dark: mat(0x34382d),
  white: mat(0xfff5dd),
  buffalo: mat(0x737875),
  horn: mat(0xd5c5a6),
  beak: mat(0xf2ad48),
  water: mat(0x72b8bd, 0.28),
};

const geom = {
  cube: new THREE.BoxGeometry(1, 1, 1),
  ball: new THREE.IcosahedronGeometry(1, 1),
  cone: new THREE.ConeGeometry(1, 1, 8),
  cylinder: new THREE.CylinderGeometry(1, 1, 1, 8),
};

const palette = {
  morning: { sky: 0xeec9ad, light: 0xffc78b, hemi: 1.6, power: 2.7, pos: [-27, 13, -15], water: 0x79b7ad },
  day:     { sky: 0xb8ded8, light: 0xfff1d3, hemi: 2.15, power: 2.9, pos: [-18, 30, 13], water: 0x72b8bd },
  sunset:  { sky: 0xf0ad88, light: 0xffae68, hemi: 1.3, power: 2.6, pos: [-32, 9, 12], water: 0xb5a9a4 },
  night:   { sky: 0x23354d, light: 0xa0c6ff, hemi: 0.55, power: 0.72, pos: [-14, 25, -12], water: 0x345a79 },
};
const modes = ['morning', 'day', 'sunset', 'night'];

function mesh(parent, g, m, x, y, z, sx = 1, sy = 1, sz = 1, shadow = true) {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.scale.set(sx, sy, sz);
  o.castShadow = shadow;
  o.receiveShadow = true;
  parent.add(o);
  return o;
}
const box = (p, m, x, y, z, w, h, d, shadow = true) => mesh(p, geom.cube, m, x, y, z, w, h, d, shadow);
const ball = (p, m, x, y, z, w, h, d) => mesh(p, geom.ball, m, x, y, z, w, h, d);
const cyl = (p, m, x, y, z, r, h) => mesh(p, geom.cylinder, m, x, y, z, r, h, r);
function group(parent, x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

function swatch(hex) {
  return `<span class="swatch" style="background:${hex}"></span><code>${hex}</code>`;
}

function riceGeometry(grain) {
  const arr = [];
  if (!grain) {
    arr.push(new THREE.CylinderGeometry(0.022, 0.033, 0.88, 4).translate(0, 0.44, 0));
    for (let j = 0; j < 5; j++) {
      const angle = j * 2.399, h = 0.18 + j * 0.102, r = 0.20 + j * 0.013;
      const c = Math.cos(angle), s = Math.sin(angle);
      const v = new Float32Array([
        0, h, 0, c * r * 0.5 - s * 0.035, h + 0.22, s * r * 0.5 + c * 0.035, c * r, h + 0.36, s * r,
        0, h, 0, c * r, h + 0.36, s * r, c * r * 0.5 + s * 0.035, h + 0.22, s * r * 0.5 - c * 0.035,
      ]);
      const leaf = new THREE.BufferGeometry();
      leaf.setAttribute('position', new THREE.BufferAttribute(v, 3));
      leaf.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(12), 2));
      leaf.computeVertexNormals();
      arr.push(leaf);
    }
  } else {
    for (let i = 0; i < 6; i++) {
      const a = i * 2.3, r = 0.052 + i * 0.012;
      arr.push(
        new THREE.IcosahedronGeometry(0.071, 0)
          .scale(0.77, 1.40, 0.77)
          .translate(Math.cos(a) * r, 0.84 + i * 0.043, Math.sin(a) * r)
      );
    }
  }
  return mergeGeometries(arr.map((g) => (g.index ? g.toNonIndexed() : g)));
}

function buildRicePlot(parent, gold, seed) {
  const w = 8.1, d = 7.1;
  box(parent, gold ? M.goldSoil : M.greenSoil, 0, 0.10, 0, w, 0.20, d, false);
  const coords = [];
  for (let i = 0; i < 16; i++) {
    for (let j = 0; j < 14; j++) {
      const h = Math.sin((i * 174 + j * 43 + seed) * 0.123) * 0.5 + 0.5;
      coords.push({
        x: -w / 2 + 0.35 + i * 0.49 + (h - 0.5) * 0.14,
        z: -d / 2 + 0.37 + j * 0.49,
        scale: 0.77 + h * 0.32,
        rot: h * 6.28,
      });
    }
  }
  const leafMat = mat(gold ? 0xb3a449 : 0x779d3b);
  leafMat.side = THREE.DoubleSide;
  const grainMat = mat(gold ? 0xf0cf64 : 0x9fb958);
  const leaves = new THREE.InstancedMesh(riceGeometry(false), leafMat, coords.length);
  const heads = new THREE.InstancedMesh(riceGeometry(true), grainMat, coords.length);
  for (const m of [leaves, heads]) {
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.receiveShadow = true;
    m.castShadow = true;
    m.frustumCulled = false;
    parent.add(m);
  }
  const dummy = new THREE.Object3D();
  return {
    update(t, wind) {
      for (let i = 0; i < coords.length; i++) {
        const v = coords[i];
        const a = Math.sin(t * 2.1 + v.x * 0.68 + v.z * 0.38) * 0.14 * wind;
        dummy.position.set(v.x, 0.20, v.z);
        dummy.scale.setScalar(v.scale);
        dummy.rotation.set(a * 0.45, v.rot, a);
        dummy.updateMatrix();
        leaves.setMatrixAt(i, dummy.matrix);
        heads.setMatrixAt(i, dummy.matrix);
      }
      leaves.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true;
    },
  };
}

// Lazily build and reuse the exact full world from src/world.js (instant switching, zero disposal issues)
let cachedFullWorld = null;
function getFullWorld() {
  if (!cachedFullWorld) {
    const holder = new THREE.Group();
    const api = createWorld(holder);
    cachedFullWorld = { holder, api };
  }
  return cachedFullWorld;
}

// ============================================================================
// Interactive 3D Presentation Slides (14 Streamlined Slides — 2 Members)
// ============================================================================
const SLIDES = [
  // --- 01. INTRODUCTION ---
  {
    id: 'intro',
    group: 'Overview',
    badge: 'INTRODUCTION',
    kicker: 'HUST · Computer Graphics (ET4730E)',
    title: 'Golden Paddy — Hương lúa',
    subtitle: 'Interactive 3D Vietnamese Countryside Diorama in Three.js',
    bullets: [
      'A stylized low-poly Vietnamese countryside diorama built entirely in <strong>Three.js (WebGL)</strong> with zero external 3D models.',
      'Combines procedural primitives, custom <code>BufferGeometry</code>, <strong>896 instanced rice tufts</strong>, real-time shadows, and trigonometric animations.',
      'Designed as an interactive 3D walkthrough: inspect each model individually and experience the full rural landscape live.',
    ],
    specs: [
      { k: 'Member 1 · Vũ Đức Minh (20233868)', v: 'Scene/Camera/Shadow Setup · Diorama Terrain & Paths · 3 Village Houses · 10 Shade Trees · Wooden Fence · 4 Rice Fields (<code>896</code> tufts, <code>InstancedMesh</code> + Wind) · Scarecrow' },
      { k: 'Member 2 · Vũ Xuân Anh (20233832)', v: 'Irrigation Canal & <code>24</code> Ripples · Wooden Bridge · Stylized Buffalo · Flock of <code>3</code> White Storks · <code>3</code> Drifting Clouds · Sky Orb & <code>4</code> Time-of-Day Palettes + UI' },
      { k: 'Stack & Pipeline', v: '<code>Three.js 0.170</code> · <code>OrthographicCamera</code> · <code>ACESFilmicToneMapping</code> (<code>1.13</code>) · <code>PCFSoftShadowMap</code> (<code>2048×2048</code>)' },
    ],
    isFullWorld: true,
    viewHeight: 37,
    camDir: [39, 34, 42],
    target: [0, 1, 0],
    hideShadowPlane: true,
  },

  // --- 02. MEMBER 1: DIORAMA TERRAIN & SETUP ---
  {
    id: 'diorama',
    group: 'Member 1 · Vũ Đức Minh (20233868)',
    badge: 'VŨ ĐỨC MINH (20233868) · 01',
    title: 'Diorama Terrain & Paths',
    subtitle: 'Base World Geometry, Camera & Shadow Pipeline',
    bullets: [
      'A rectangular floating diorama with an exposed earth cross-section, flat grass surface, and 3 intersecting village dirt paths.',
      'Anchors the global <code>OrthographicCamera</code> (<code>39, 35, 42</code>) and 2-light setup: <code>HemisphereLight</code> + shadow-casting <code>DirectionalLight</code>.',
      'Shared <code>MeshStandardMaterial({ flatShading: true })</code> ensures a consistent stylized look across every model.',
    ],
    specs: [
      { k: 'Earth Base', v: `<code>BoxGeometry(36, 1.7, 26)</code> · ${swatch('#9d7750')}` },
      { k: 'Grass Layer', v: `<code>BoxGeometry(36, 0.16, 26)</code> · ${swatch('#8bab67')}` },
      { k: '3 Dirt Paths', v: `<code>26×1.8</code>, <code>1.3×17</code>, <code>22×1.2</code> (<code>h = 0.10</code>) · ${swatch('#d9bd90')}` },
      { k: 'Shadow Map', v: '<code>2048 × 2048</code> · <code>normalBias: 0.045</code> · <code>bias: -0.00015</code>' },
    ],
    viewHeight: 35,
    camDir: [39, 35, 42],
    target: [0, -0.3, 0],
    shadowY: -1.7,
    build(root) {
      box(root, M.earth, 0, -0.85, 0, 36, 1.7, 26);
      box(root, M.grass, 0, -0.08, 0, 36, 0.16, 26);
      box(root, M.path, -5, 0.055, -6.0, 26, 0.10, 1.8, false);
      box(root, M.path, -6.3, 0.055, 3.2, 1.3, 0.10, 17, false);
      box(root, M.path, -5, 0.055, 3.2, 22, 0.10, 1.2, false);
      return {};
    },
  },

  // --- 03. MEMBER 1: VILLAGE HOUSE ---
  {
    id: 'house',
    group: 'Member 1 · Vũ Đức Minh (20233868)',
    badge: 'VŨ ĐỨC MINH (20233868) · 02',
    title: 'Village House',
    subtitle: 'ExtrudeGeometry Gable Roof & Emissive Night Windows',
    bullets: [
      'Traditional red-tile rural house positioned along the northern village road (3 instances in the full scene, scales <code>0.86–1.02</code>).',
      'The triangular gable roof is generated procedurally via <code>THREE.Shape</code> + <code>ExtrudeGeometry</code> (no bevel).',
      'Switch to <strong>Night</strong> mode above to see both front windows glow warm amber (<code>emissiveIntensity: 1.2</code>).',
    ],
    specs: [
      { k: 'Foundation & Walls', v: `<code>Box(3.95×0.35×3)</code> ${swatch('#9d7750')} · <code>Box(3.5×1.8×2.6)</code> ${swatch('#f0d8a1')}` },
      { k: 'Gable Roof', v: `<code>Shape(w:4.04, h:1.15)</code> + <code>Extrude(depth:3.05)</code> · ${swatch('#b65e3d')}` },
      { k: 'Door & Doorstep', v: `<code>Box(0.68×1.25×0.05)</code> & <code>Box(1.2×0.16×0.45)</code> · ${swatch('#936749')}` },
      { k: 'Windows ×2', v: `${swatch('#425b5b')} + emissive ${swatch('#ffb456')} (<code>0 → 1.2</code> at Night)` },
    ],
    viewHeight: 5.8,
    camDir: [10, 7.8, 12],
    target: [0, 1.4, 0],
    shadowY: 0,
    build(root) {
      const windows = [];
      const g = group(root, 0, 0, 0);
      box(g, M.earth, 0, 0.18, 0, 3.95, 0.35, 3);
      box(g, M.wall, 0, 1.16, 0, 3.5, 1.8, 2.6);
      const shape = new THREE.Shape();
      shape.moveTo(-2.02, 0);
      shape.lineTo(0, 1.15);
      shape.lineTo(2.02, 0);
      shape.closePath();
      const roof = new THREE.ExtrudeGeometry(shape, { depth: 3.05, bevelEnabled: false });
      mesh(g, roof, M.roof, 0, 2.06, -1.525);
      box(g, M.wood, 0, 0.82, 1.31, 0.68, 1.25, 0.05);
      for (const x of [-1.12, 1.12]) {
        box(g, M.wood, x, 1.45, 1.32, 0.76, 0.65, 0.06);
        const win = new THREE.MeshStandardMaterial({ color: 0x425b5b, emissive: 0xffb456, emissiveIntensity: 0 });
        box(g, win, x, 1.45, 1.36, 0.58, 0.47, 0.03);
        windows.push(win);
      }
      box(g, M.wood, 0, 0.22, 1.6, 1.2, 0.16, 0.45);
      return {
        setTime(mode) {
          windows.forEach((m) => (m.emissiveIntensity = mode === 'night' ? 1.2 : 0));
        },
      };
    },
  },

  // --- 04. MEMBER 1: SHADE TREE ---
  {
    id: 'tree',
    group: 'Member 1 · Vũ Đức Minh (20233868)',
    badge: 'VŨ ĐỨC MINH (20233868) · 03',
    title: 'Shade Tree',
    subtitle: 'Low-Poly Cylinder Trunk & 3-Cluster Icosahedron Canopy',
    bullets: [
      'Stylized tropical village tree scattered around the houses, canal banks, and pasture (<strong>10 instances</strong>, scales <code>0.86–1.4</code>).',
      'Assembled from one 8-sided cylinder trunk and 3 offset, non-uniformly scaled icosahedron foliage clusters.',
      'Alternating two shades of flat-shaded green adds natural depth and crisp soft shadows.',
    ],
    specs: [
      { k: 'Trunk', v: `<code>CylinderGeometry(r: 0.21, h: 2.3, 8 seg)</code> · ${swatch('#78563e')}` },
      { k: 'Canopy Cluster 1', v: `<code>Icosahedron(1, 1)</code> scale <code>(1.15, 1.15, 1.12)</code> · ${swatch('#4e783f')}` },
      { k: 'Canopy Cluster 2–3', v: `<code>(0.70, 0.75, 0.72)</code> ${swatch('#88a84c')} & <code>(0.82, 0.80, 0.75)</code>` },
      { k: 'Scene Usage', v: '<code>10</code> trees around village & eastern meadow (<code>castShadow: true</code>)' },
    ],
    viewHeight: 5.2,
    camDir: [9, 6.5, 10],
    target: [0, 1.8, 0],
    shadowY: 0,
    build(root) {
      const g = group(root, 0, 0, 0);
      cyl(g, M.trunk, 0, 1.15, 0, 0.21, 2.3);
      ball(g, M.leaf, 0, 2.6, 0, 1.15, 1.15, 1.12);
      ball(g, M.leaf2, -0.63, 2.25, 0.12, 0.7, 0.75, 0.72);
      ball(g, M.leaf, 0.55, 2.35, -0.2, 0.82, 0.8, 0.75);
      return {};
    },
  },

  // --- 05. MEMBER 1: WOODEN FENCE ---
  {
    id: 'fence',
    group: 'Member 1 · Vũ Đức Minh (20233868)',
    badge: 'VŨ ĐỨC MINH (20233868) · 04',
    title: 'Wooden Fence',
    subtitle: 'Procedural Modular Posts & Rails',
    bullets: [
      'Borders the eastern grazing pasture next to the irrigation canal (<code>z = 1.15</code>).',
      'Generated procedurally in a single loop of <strong>7 vertical posts</strong> and <strong>6 horizontal rails</strong> reusing one shared unit <code>BoxGeometry</code>.',
      'Minimal geometry overhead while providing strong spatial framing and rhythmic ground shadows.',
    ],
    specs: [
      { k: 'Vertical Posts ×7', v: '<code>BoxGeometry(0.10, 0.70, 0.10)</code>, step <code>0.76</code>' },
      { k: 'Horizontal Rails ×6', v: '<code>BoxGeometry(0.76, 0.11, 0.10)</code> at <code>y = 0.49</code>' },
      { k: 'Material', v: `Wood ${swatch('#936749')} · <code>roughness: 1.0</code> · <code>flatShading: true</code>` },
      { k: 'World Span', v: '<code>x = 12.4 → 16.96</code> (total length <code>4.56</code> units)' },
    ],
    viewHeight: 4.0,
    camDir: [8, 4.8, 10],
    target: [0, 0.35, 0],
    shadowY: 0,
    build(root) {
      for (let i = 0; i < 7; i++) {
        box(root, M.wood, (i - 3) * 0.76, 0.35, 0, 0.10, 0.7, 0.10);
        if (i < 6) box(root, M.wood, (i - 2.5) * 0.76, 0.49, 0, 0.76, 0.11, 0.10);
      }
      return {};
    },
  },

  // --- 06. MEMBER 1: SINGLE RICE TUFT ---
  {
    id: 'rice-tuft',
    group: 'Member 1 · Vũ Đức Minh (20233868)',
    badge: 'VŨ ĐỨC MINH (20233868) · 05',
    title: 'Single Rice Tuft',
    subtitle: 'Custom BufferGeometry Leaves & Merged Grain Panicles',
    bullets: [
      'Shown side-by-side: <strong>Young Green</strong> (left) and <strong>Golden Ripe</strong> (right), both sharing the exact same procedural geometry.',
      '<strong>5 arched leaves</strong> are hand-built with raw <code>Float32Array</code> vertices (2 triangles/leaf), spiraled by the <strong>golden angle (<code>2.399 rad</code>)</strong>.',
      'All stem/leaf meshes and 6 grain icosahedrons are merged via <code>mergeGeometries</code> into 2 reusable geometries.',
    ],
    specs: [
      { k: 'Stem Geometry', v: '<code>CylinderGeometry(0.022, 0.033, 0.88, 4 seg)</code>' },
      { k: 'Custom Leaves ×5', v: '2-triangle <code>BufferGeometry</code>, <code>angle = j * 2.399</code>, <code>DoubleSide</code>' },
      { k: 'Grain Head ×6', v: '<code>Icosahedron(0.071, 0)</code> scale <code>(0.77, 1.40, 0.77)</code> spiraled at top' },
      { k: 'Palettes', v: `Green ${swatch('#779d3b')}${swatch('#9fb958')} · Gold ${swatch('#b3a449')}${swatch('#f0cf64')}` },
    ],
    viewHeight: 2.1,
    camDir: [3.2, 2.2, 4.0],
    target: [0, 0.56, 0],
    shadowY: 0,
    build(root) {
      const tufts = [];
      const variants = [
        { x: -0.45, leaf: 0x779d3b, grain: 0x9fb958 },
        { x: 0.45, leaf: 0xb3a449, grain: 0xf0cf64 },
      ];
      for (const v of variants) {
        const g = group(root, v.x, 0, 0);
        const leafMat = mat(v.leaf);
        leafMat.side = THREE.DoubleSide;
        const grainMat = mat(v.grain);
        const leaves = new THREE.Mesh(riceGeometry(false), leafMat);
        const heads = new THREE.Mesh(riceGeometry(true), grainMat);
        leaves.castShadow = heads.castShadow = true;
        leaves.receiveShadow = heads.receiveShadow = true;
        g.add(leaves, heads);
        tufts.push(g);
      }
      return {
        update(t, wind) {
          tufts.forEach((g, idx) => {
            const a = Math.sin(t * 2.1 + idx * 0.7) * 0.14 * wind;
            g.rotation.set(a * 0.45, 0, a);
          });
        },
      };
    },
  },

  // --- 07. MEMBER 1: RICE PADDY FIELD (INSTANCEDMESH) ---
  {
    id: 'rice-field',
    group: 'Member 1 · Vũ Đức Minh (20233868)',
    badge: 'VŨ ĐỨC MINH (20233868) · 06',
    title: 'Rice Paddy Field (InstancedMesh)',
    subtitle: '224 Tufts/Plot (896 Total) & Phase-Shifted Wind Wave',
    bullets: [
      'Each paddy plot arranges <strong>16 × 14 = 224 tufts</strong> with deterministic jitter, scale (<code>0.77–1.09</code>), and Y-rotation; 4 plots total <strong>896 tufts</strong>.',
      'Uses <code>THREE.InstancedMesh</code> (<code>DynamicDrawUsage</code>) — rendering 224 plants in just <strong>2 draw calls</strong> (stems/leaves + grains).',
      'Drag the <strong>Wind slider</strong> above (<code>0.0×–2.0×</code>) to control the real-time sine-wave amplitude across the field.',
    ],
    specs: [
      { k: 'Soil Bed', v: `<code>BoxGeometry(8.1, 0.20, 7.1)</code> · Gold ${swatch('#c7ad53')} / Green ${swatch('#829a55')}` },
      { k: 'Instancing', v: '<code>2 × InstancedMesh</code> per plot · <code>224</code>/plot → <strong>896 total</strong>' },
      { k: 'Wind Wave', v: '<code>a = sin(t*2.1 + x*0.68 + z*0.38) * 0.14 * wind</code>' },
      { k: 'Matrix Update', v: '<code>rotation.set(a * 0.45, rotY, a)</code> updated per frame on CPU' },
    ],
    viewHeight: 11.2,
    camDir: [16, 13, 17],
    target: [0, 0.55, 0],
    shadowY: 0,
    build(root, extrasEl) {
      let plotHolder = group(root);
      let plotApi = buildRicePlot(plotHolder, true, 2);
      let isGold = true;

      const btnGold = document.createElement('button');
      btnGold.className = 'pill-btn active';
      btnGold.textContent = 'Golden Ripe Plot';
      const btnGreen = document.createElement('button');
      btnGreen.className = 'pill-btn';
      btnGreen.textContent = 'Young Green Plot';

      function swap(gold) {
        if (gold === isGold) return;
        isGold = gold;
        root.remove(plotHolder);
        disposeObject(plotHolder);
        plotHolder = group(root);
        plotApi = buildRicePlot(plotHolder, isGold, isGold ? 2 : 1);
        plotApi.update(time, wind);
        btnGold.classList.toggle('active', isGold);
        btnGreen.classList.toggle('active', !isGold);
      }
      btnGold.addEventListener('click', () => swap(true));
      btnGreen.addEventListener('click', () => swap(false));
      extrasEl.append(btnGold, btnGreen);

      return {
        update(t, w) {
          plotApi.update(t, w);
        },
      };
    },
  },

  // --- 08. MEMBER 1: SCARECROW ---
  {
    id: 'scarecrow',
    group: 'Member 1 · Vũ Đức Minh (20233868)',
    badge: 'VŨ ĐỨC MINH (20233868) · 07',
    title: 'Scarecrow',
    subtitle: 'Composite Primitives with Vietnamese Conical Hat (Nón lá)',
    bullets: [
      'Stands watch at the far southeast corner of the rice paddies (<code>3.8, 0.15, 9.8</code>).',
      'Built from 5 clean primitives: wooden pole, crossbar, teal shirt, rounded head, and a traditional conical straw hat (<em>nón lá</em>).',
      'Demonstrates expressive low-poly character storytelling using minimal geometry.',
    ],
    specs: [
      { k: 'Wooden Frame', v: `Pole <code>Cyl(0.06, 1.9)</code> + Crossbar <code>Box(1.25×0.07×0.07)</code> · ${swatch('#936749')}` },
      { k: 'Shirt Torso', v: `<code>BoxGeometry(0.51, 0.65, 0.25)</code> · ${swatch('#648f96')}` },
      { k: 'Head', v: `<code>Icosahedron</code> scale <code>(0.20, 0.22, 0.20)</code> · ${swatch('#f0d8a1')}` },
      { k: 'Conical Hat', v: `<code>ConeGeometry(r: 0.48, h: 0.26, 8 seg)</code> · ${swatch('#d9bd90')}` },
    ],
    viewHeight: 3.1,
    camDir: [5, 3.6, 6],
    target: [0, 1.12, 0],
    shadowY: 0,
    build(root) {
      const sc = group(root, 0, 0, 0);
      cyl(sc, M.wood, 0, 0.95, 0, 0.06, 1.9);
      box(sc, M.wood, 0, 1.35, 0, 1.25, 0.07, 0.07);
      box(sc, mat(0x648f96), 0, 1.25, 0, 0.51, 0.65, 0.25);
      ball(sc, M.wall, 0, 1.86, 0, 0.2, 0.22, 0.20);
      mesh(sc, geom.cone, M.path, 0, 2.08, 0, 0.48, 0.26, 0.48);
      return {};
    },
  },

  // --- 09. MEMBER 2: IRRIGATION CANAL & RIPPLES ---
  {
    id: 'canal',
    group: 'Member 2 · Vũ Xuân Anh (20233832)',
    badge: 'VŨ XUÂN ANH (20233832) · 08',
    title: 'Irrigation Canal & Ripples',
    subtitle: 'Dynamic Water Surface & 24 Flowing Translucent Streaks',
    bullets: [
      'A North–South irrigation canal (<code>x = 9.4</code>) flanked by sandy-earth embankments running the full depth of the diorama.',
      'Uses a semi-smooth water material (<code>roughness: 0.28</code>) whose color updates dynamically across Morning, Day, Sunset, and Night.',
      '<strong>24 translucent ripple streaks</strong> wrap continuously along the Z-axis while pulsing in width to convey gentle flowing water.',
    ],
    specs: [
      { k: 'Embankment', v: `<code>BoxGeometry(5.0, 0.10, 25.8)</code> · ${swatch('#c3ad7e')}` },
      { k: 'Water Surface', v: `<code>BoxGeometry(3.65, 0.09, 25.8)</code> · <code>roughness: 0.28</code> · ${swatch('#72b8bd')}` },
      { k: 'Ripples ×24', v: `<code>Box(0.76×0.014×0.045)</code> · ${swatch('#d2e8de')} (<code>opacity: 0.40</code>)` },
      { k: 'Flow Formula', v: '<code>z = -12 + ((i*1.03 + t*0.7) % 24.5)</code> · <code>sx = 0.62 + 0.25*sin(t*1.6+i)</code>' },
    ],
    viewHeight: 21,
    camDir: [20, 18, 22],
    target: [0, 0.1, 0],
    shadowY: 0,
    build(root) {
      box(root, M.bank, 0, 0.045, 0, 5, 0.10, 25.8, false);
      box(root, M.water, 0, 0.10, 0, 3.65, 0.09, 25.8, false);
      const rippleMat = new THREE.MeshBasicMaterial({ color: 0xd2e8de, transparent: true, opacity: 0.40 });
      const ripples = [];
      for (let i = 0; i < 24; i++) {
        const r = box(root, rippleMat, -1.1 + (i % 3) * 1.05, 0.163, -12 + i * 1.03, 0.76, 0.014, 0.045, false);
        ripples.push(r);
      }
      return {
        update(t) {
          ripples.forEach((r, i) => {
            r.position.z = -12 + ((i * 1.03 + t * 0.7) % 24.5);
            r.scale.x = 0.62 + 0.25 * Math.sin(t * 1.6 + i);
          });
        },
        setTime(_mode, waterColor) {
          M.water.color.setHex(waterColor);
        },
      };
    },
  },

  // --- 10. MEMBER 2: WOODEN BRIDGE ---
  {
    id: 'bridge',
    group: 'Member 2 · Vũ Xuân Anh (20233832)',
    badge: 'VŨ XUÂN ANH (20233832) · 09',
    title: 'Wooden Bridge',
    subtitle: 'Timber Footbridge with 13 Planks & Side Handrails',
    bullets: [
      'Spans the irrigation canal at <code>(9.4, 0.32, -5.95)</code>, linking the northern village road to the eastern meadow.',
      'Layered with a solid wooden under-deck, <strong>13 individual timber planks</strong>, 2 railings, and 6 vertical support posts.',
      'Elevated above the water strip to cast clean architectural shadows onto the canal below.',
    ],
    specs: [
      { k: 'Main Deck Beam', v: `<code>BoxGeometry(5.1, 0.24, 1.65)</code> · ${swatch('#936749')}` },
      { k: 'Deck Planks ×13', v: `<code>Box(0.33×0.09×1.74)</code>, spacing <code>0.36</code> · ${swatch('#9d7750')}` },
      { k: 'Handrails ×2', v: '<code>BoxGeometry(5.1, 0.12, 0.12)</code> at <code>y = 0.91</code>' },
      { k: 'Support Posts ×6', v: '<code>BoxGeometry(0.13, 0.72, 0.13)</code> at <code>x = -2.4, 0, +2.4</code>' },
    ],
    viewHeight: 5.2,
    camDir: [8.5, 6.2, 9.5],
    target: [0, 0.52, 0],
    shadowY: 0.2,
    build(root) {
      box(root, M.wood, 0, 0.32, 0, 5.1, 0.24, 1.65);
      for (let i = 0; i < 13; i++) {
        box(root, M.earth, -2.26 + i * 0.36, 0.47, 0, 0.33, 0.09, 1.74);
      }
      for (const z of [-0.82, 0.81]) {
        box(root, M.wood, 0, 0.91, z, 5.1, 0.12, 0.12);
        for (const x of [-2.4, 0, 2.4]) {
          box(root, M.wood, x, 0.70, z, 0.13, 0.72, 0.13);
        }
      }
      return {};
    },
  },

  // --- 11. MEMBER 2: STYLIZED BUFFALO ---
  {
    id: 'buffalo',
    group: 'Member 2 · Vũ Xuân Anh (20233832)',
    badge: 'VŨ XUÂN ANH (20233832) · 10',
    title: 'Stylized Buffalo',
    subtitle: 'Primitive Animal Sculpture & Gentle Idle Sway',
    bullets: [
      'Vietnamese water buffalo grazing on the eastern grass pasture (<code>16.1, 0.18, 8.0</code>).',
      'Sculpted entirely from scaled icosahedrons (torso, head, dark muzzle, eyes), 4 cylinder legs, tilted cone horns, and a box tail.',
      'Animated with a calm sinusoidal yaw sway (<code>sin(t * 0.46)</code>) for subtle living presence.',
    ],
    specs: [
      { k: 'Body & Head', v: `<code>Icosahedron</code> <code>(1.22×0.61×0.61)</code> & <code>(0.53×0.49×0.4)</code> · ${swatch('#737875')}` },
      { k: 'Legs ×4 & Tail', v: '<code>Cyl(0.105×0.75)</code> & <code>Box(0.08×0.6×0.08)</code> (<code>rotZ: -0.55</code>)' },
      { k: 'Horns ×2', v: `<code>Cone(0.15×0.51×0.15)</code> tilted <code>rotX = ±0.75 rad</code> · ${swatch('#d5c5a6')}` },
      { k: 'Idle Motion', v: '<code>rotation.y = -0.65 + Math.sin(t * 0.46) * 0.06</code>' },
    ],
    viewHeight: 3.2,
    camDir: [5.5, 3.6, 6.2],
    target: [0.1, 0.88, 0],
    shadowY: 0,
    build(root) {
      const g = group(root, 0, 0, 0);
      g.rotation.y = -0.7;
      ball(g, M.buffalo, 0, 0.96, 0, 1.22, 0.61, 0.61);
      ball(g, M.buffalo, 1.02, 1.13, 0, 0.53, 0.49, 0.4);
      for (const xx of [-0.72, 0.72]) {
        for (const zz of [-0.35, 0.35]) {
          cyl(g, M.buffalo, xx, 0.38, zz, 0.105, 0.75);
        }
      }
      ball(g, M.dark, 1.35, 1.02, 0, 0.27, 0.22, 0.33);
      for (const s of [-1, 1]) {
        const horn = mesh(g, geom.cone, M.horn, 1.03, 1.58, s * 0.43, 0.15, 0.51, 0.15);
        horn.rotation.x = s * 0.75;
        ball(g, M.dark, 1.23, 1.27, s * 0.35, 0.055, 0.055, 0.055);
      }
      const tail = box(g, M.buffalo, -1.25, 0.84, 0, 0.08, 0.6, 0.08);
      tail.rotation.z = -0.55;
      return {
        update(t) {
          g.rotation.y = -0.65 + Math.sin(t * 0.46) * 0.06;
        },
      };
    },
  },

  // --- 12. MEMBER 2: WHITE STORK ---
  {
    id: 'stork',
    group: 'Member 2 · Vũ Xuân Anh (20233832)',
    badge: 'VŨ XUÂN ANH (20233832) · 11',
    title: 'White Stork',
    subtitle: 'Hierarchical Group Wing Hinges & Elliptical Flight',
    bullets: [
      'A flock of <strong>3 white storks</strong> circles above the paddy fields along an elliptical path (<code>rx = 11, rz = 8</code>) with staggered phases.',
      'Uses <strong>hierarchical <code>THREE.Group</code> pivots</strong>: each wing is parented to a shoulder hinge at <code>x = ±0.16</code> for realistic flapping.',
      'In the full scene, flight heading aligns dynamically along the curve tangent via <code>Math.atan2</code>.',
    ],
    specs: [
      { k: 'Body & Head', v: `<code>Icosahedron</code> <code>(0.28×0.12×0.40)</code> & <code>(0.1×0.1×0.1)</code> · ${swatch('#fff5dd')}` },
      { k: 'Beak', v: `<code>Cone(0.055×0.24×0.055)</code> rotated <code>π/2</code> · ${swatch('#f2ad48')}` },
      { k: 'Wing Hinges ×2', v: '<code>Group(±0.16, 0, 0)</code> · flap <code>±sin(t * 8 + phase) * 0.65</code>' },
      { k: 'Scene Orbit', v: '<code>(cos(a)*11, 6.2 + bob, sin(a)*8)</code> · <code>a = t*0.22 + i*1.07</code>' },
    ],
    viewHeight: 2.2,
    camDir: [4.2, 2.8, 4.6],
    target: [0, 0.8, 0],
    shadowY: 0,
    build(root) {
      const g = group(root, 0, 0.8, 0);
      ball(g, M.white, 0, 0, 0, 0.28, 0.12, 0.40);
      ball(g, M.white, 0, 0.09, 0.36, 0.1, 0.1, 0.1);
      const beak = mesh(g, geom.cone, M.beak, 0, 0.06, 0.52, 0.055, 0.24, 0.055);
      beak.rotation.x = Math.PI / 2;
      const wings = [];
      for (const s of [-1, 1]) {
        const hinge = group(g, s * 0.16, 0, 0);
        ball(hinge, M.white, s * 0.33, 0, -0.03, 0.43, 0.045, 0.18);
        wings.push(hinge);
      }
      return {
        update(t) {
          g.position.y = 0.8 + Math.sin(t * 0.9) * 0.1;
          wings[0].rotation.z = Math.sin(t * 8) * 0.65;
          wings[1].rotation.z = -Math.sin(t * 8) * 0.65;
        },
      };
    },
  },

  // --- 13. MEMBER 2: CLOUDS, SKY ORB & 4 TIME-OF-DAY SYSTEM ---
  {
    id: 'sky',
    group: 'Member 2 · Vũ Xuân Anh (20233832)',
    badge: 'VŨ XUÂN ANH (20233832) · 12',
    title: 'Clouds, Sky Orb & Time-of-Day',
    subtitle: '4 Dynamic Lighting Palettes (Morning · Day · Sunset · Night)',
    bullets: [
      '<strong>3 clouds</strong> (each built from 3 overlapping icosahedron puffs) drift horizontally across the sky (<code>% 36</code> wrap) and darken at Night.',
      'The <strong>Sky Orb</strong> (<code>SphereGeometry(1, 20, 12)</code>) changes elevation and hue to become the Sun or Moon.',
      'Click <strong>Morning / Day / Sunset / Night</strong> above to preview all 4 original lighting palettes live!',
    ],
    specs: [
      { k: 'Morning', v: `Sky ${swatch('#eec9ad')} · Sun ${swatch('#ffc78b')} (<code>2.7</code>) · Orb <code>y = 6.4</code>` },
      { k: 'Daytime', v: `Sky ${swatch('#b8ded8')} · Sun ${swatch('#fff1d3')} (<code>2.9</code>) · Orb <code>y = 8.6</code>` },
      { k: 'Sunset', v: `Sky ${swatch('#f0ad88')} · Sun ${swatch('#ffae68')} (<code>2.6</code>) · Orb ${swatch('#ffaa5b')}` },
      { k: 'Night', v: `Sky ${swatch('#23354d')} · Moon ${swatch('#a0c6ff')} (<code>0.72</code>) · Cloud ${swatch('#75849d')}` },
    ],
    viewHeight: 6.2,
    camDir: [8, 4.2, 10],
    target: [0, 1.4, 0],
    shadowY: 0,
    build(root) {
      const cloudMat = new THREE.MeshStandardMaterial({ color: 0xfff9e8, roughness: 1 });
      const c = group(root, -1.2, 1.1, 0.3);
      ball(c, cloudMat, 0, 0, 0, 1.8, 0.55, 0.8);
      ball(c, cloudMat, -1, 0.2, 0, 0.95, 0.66, 0.8);
      ball(c, cloudMat, 0.8, 0.15, 0, 1.08, 0.65, 0.8);

      const orbMat = new THREE.MeshBasicMaterial({ color: 0xffe6ac });
      const orb = mesh(root, new THREE.SphereGeometry(1, 20, 12), orbMat, 2.2, 2.2, -0.8, 1, 1, 1, false);
      return {
        update(t) {
          c.position.x = -1.2 + Math.sin(t * 0.55) * 0.35;
        },
        setTime(mode) {
          cloudMat.color.setHex(mode === 'night' ? 0x75849d : 0xfff9e8);
          orbMat.color.setHex(mode === 'night' ? 0xe6edff : mode === 'sunset' ? 0xffaa5b : 0xffe6ac);
          orb.position.y = mode === 'day' ? 2.5 : mode === 'night' ? 2.3 : 1.5;
        },
      };
    },
  },

  // --- 14. FULL SCENE DEMO & THANK YOU ---
  {
    id: 'demo',
    group: 'Full Demo',
    badge: 'FULL INTEGRATION · THANK YOU',
    kicker: 'Golden Paddy — Hương lúa · Live Demo',
    title: 'Full Scene & Interactive Demo',
    subtitle: 'Thank you for listening! Explore the complete 3D world live.',
    bullets: [
      'Integrates all <strong>12 procedural object groups</strong> into a single cohesive WebGL scene running smoothly in the browser.',
      'Try <strong>Auto Day–Night Cycle</strong> below, adjust <strong>Wind</strong> (<code>0.0×–2.0×</code>), or press <strong>H</strong> to hide slides for a full-screen 3D tour.',
      '<strong>Thank you for listening!</strong> We are happy to answer any questions.',
    ],
    specs: [
      { k: 'Vũ Đức Minh (20233868)', v: 'Diorama · <code>3</code> Houses · <code>10</code> Trees · Fence · <code>896</code> Rice Tufts · Scarecrow' },
      { k: 'Vũ Xuân Anh (20233832)', v: 'Canal & <code>24</code> Ripples · Bridge · Buffalo · <code>3</code> Storks · <code>3</code> Clouds · Sky & <code>4</code> Palettes' },
      { k: 'Interactive Features', v: '4 Time Presets · Auto Cycle (<code>8s</code>) · Wind Slider · Pause/Reset · <code>OrbitControls</code>' },
    ],
    isFullWorld: true,
    viewHeight: 37,
    camDir: [39, 34, 42],
    target: [0, 1, 0],
    hideShadowPlane: true,
    setupExtras(extrasEl) {
      const btnAuto = document.createElement('button');
      btnAuto.className = 'pill-btn' + (autoCycle ? ' active' : '');
      btnAuto.textContent = autoCycle ? 'Auto Day–Night: ON (8s)' : 'Auto Day–Night Cycle (8s)';
      btnAuto.addEventListener('click', () => {
        autoCycle = !autoCycle;
        nextAutoSwitch = time + 8;
        btnAuto.classList.toggle('active', autoCycle);
        btnAuto.textContent = autoCycle ? 'Auto Day–Night: ON (8s)' : 'Auto Day–Night Cycle (8s)';
      });

      const linkMain = document.createElement('a');
      linkMain.href = '/';
      linkMain.className = 'pill-btn';
      linkMain.style.textDecoration = 'none';
      linkMain.textContent = 'Open Standalone App ↗';
      extrasEl.append(btnAuto, linkMain);
    },
  },
];

// ============================================================================
// Scene, Renderer, Camera & Presentation Engine
// ============================================================================
const viewportEl = document.querySelector('#viewport');
const scene = new THREE.Scene();

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  preserveDrawingBuffer: true,
});
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.13;
viewportEl.append(renderer.domElement);

const camera = new THREE.OrthographicCamera(-25, 25, 20, -20, 0.1, 220);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.minZoom = 0.45;
controls.maxZoom = 4.2;

const hemi = new THREE.HemisphereLight(0xfff4d2, 0x65774e, 2.25);
scene.add(hemi);

const sun = new THREE.DirectionalLight(0xffe8b7, 3.2);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -28, right: 28, top: 28, bottom: -28, near: 1, far: 95 });
sun.shadow.normalBias = 0.045;
sun.shadow.bias = -0.00015;
scene.add(sun, sun.target);

const shadowPlane = new THREE.Mesh(
  new THREE.PlaneGeometry(80, 80),
  new THREE.ShadowMaterial({ opacity: 0.22 })
);
shadowPlane.rotation.x = -Math.PI / 2;
shadowPlane.receiveShadow = true;
scene.add(shadowPlane);

const stage = new THREE.Group();
scene.add(stage);

let currentIndex = 0;
let currentSlide = SLIDES[0];
let activeHooks = {};
let currentMode = 'day';
let wind = 1;
let paused = false;
let autoCycle = false;
let nextAutoSwitch = 0;
let time = 0;

function updateProjection(centerForCapture = false) {
  const aspect = innerWidth / innerHeight;
  const baseVH = currentSlide.viewHeight;
  const vh = currentSlide.isFullWorld ? Math.max(baseVH, 50 / aspect) : baseVH;
  const fullW = vh * aspect;

  // Offset orthographic frustum so the 3D model sits centered in the open right area beside the presentation card
  const uiVisible = !centerForCapture && !document.body.classList.contains('hide-ui') && innerWidth > 900;
  const cardWidth = uiVisible ? Math.min(392, innerWidth - 40) + 20 : 0;
  const deltaU = cardWidth / (2 * innerWidth);
  const shiftX = -deltaU * fullW;

  camera.left = -fullW / 2 + shiftX;
  camera.right = fullW / 2 + shiftX;
  camera.top = vh / 2;
  camera.bottom = -vh / 2;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
}

function resetCamera() {
  const [dx, dy, dz] = currentSlide.camDir;
  const [tx, ty, tz] = currentSlide.target;
  camera.position.set(tx + dx, ty + dy, tz + dz);
  camera.zoom = 1;
  controls.target.set(tx, ty, tz);
  controls.maxPolarAngle = currentSlide.isFullWorld ? Math.PI * 0.49 : Math.PI * 0.62;
  updateProjection();
  controls.update();
}

function setTime(mode) {
  currentMode = mode;
  const p = palette[mode];
  scene.background = new THREE.Color(p.sky);
  hemi.intensity = p.hemi;
  sun.color.setHex(p.light);
  sun.intensity = p.power;
  sun.position.set(...p.pos);

  if (activeHooks.setTime) activeHooks.setTime(mode, p.water);
  document.body.classList.toggle('night', mode === 'night');
  document.querySelectorAll('[data-time]').forEach((b) =>
    b.classList.toggle('active', b.dataset.time === mode)
  );
}

function disposeObject(obj) {
  obj.traverse((child) => {
    if (child.isMesh) {
      if (child.geometry && !Object.values(geom).includes(child.geometry)) {
        child.geometry.dispose();
      }
      if (child.material && !Object.values(M).includes(child.material)) {
        child.material.dispose();
      }
    }
  });
}

function clearStage() {
  while (stage.children.length) {
    const child = stage.children[0];
    stage.remove(child);
    if (!cachedFullWorld || child !== cachedFullWorld.holder) {
      disposeObject(child);
    }
  }
}

function renderSlideUI(slide, index) {
  const num = String(index + 1).padStart(2, '0');
  const total = String(SLIDES.length).padStart(2, '0');
  document.querySelector('#member-badge').textContent = slide.badge;
  document.querySelector('#slide-counter').textContent = `${num} / ${total}`;
  document.querySelector('#course-kicker').textContent =
    slide.kicker || 'Golden Paddy — Hương lúa · Model Walkthrough';
  document.querySelector('#slide-title').textContent = slide.title;
  document.querySelector('#slide-subtitle').textContent = slide.subtitle;

  const bulletsEl = document.querySelector('#slide-bullets');
  bulletsEl.innerHTML = slide.bullets.map((b) => `<li>${b}</li>`).join('');

  const specsEl = document.querySelector('#slide-specs');
  specsEl.innerHTML = slide.specs
    .map((s) => `<div class="spec-row"><span class="spec-k">${s.k}</span><span class="spec-v">${s.v}</span></div>`)
    .join('');

  document.querySelector('#progress-fill').style.width = `${((index + 1) / SLIDES.length) * 100}%`;
  document.querySelector('#slide-select').value = String(index);
  document.querySelector('#prev-slide').disabled = index === 0;
  document.querySelector('#next-slide').disabled = index === SLIDES.length - 1;
}

function goToSlide(index) {
  const clamped = Math.max(0, Math.min(SLIDES.length - 1, index));
  currentIndex = clamped;
  currentSlide = SLIDES[clamped];

  if (!currentSlide.isFullWorld) autoCycle = false;

  clearStage();
  const extrasEl = document.querySelector('#slide-extras');
  extrasEl.innerHTML = '';

  if (currentSlide.isFullWorld) {
    const fw = getFullWorld();
    stage.add(fw.holder);
    activeHooks = fw.api;
    if (currentSlide.setupExtras) currentSlide.setupExtras(extrasEl);
  } else {
    activeHooks = currentSlide.build(stage, extrasEl) || {};
  }

  shadowPlane.visible = !currentSlide.hideShadowPlane;
  shadowPlane.position.y = currentSlide.shadowY ?? 0;

  const halfExtent = currentSlide.isFullWorld ? 28 : Math.max(4, Math.min(28, currentSlide.viewHeight * 0.9));
  Object.assign(sun.shadow.camera, {
    left: -halfExtent,
    right: halfExtent,
    top: halfExtent,
    bottom: -halfExtent,
  });
  sun.shadow.camera.updateProjectionMatrix();

  renderSlideUI(currentSlide, currentIndex);
  setTime(currentMode);
  if (activeHooks.update) activeHooks.update(time, wind);
  resetCamera();
}

// ============================================================================
// Populate Navigation Select & Bind Controls
// ============================================================================
const selectEl = document.querySelector('#slide-select');
const groupsMap = new Map();
SLIDES.forEach((s, idx) => {
  if (!groupsMap.has(s.group)) {
    const og = document.createElement('optgroup');
    og.label = s.group;
    groupsMap.set(s.group, og);
    selectEl.append(og);
  }
  const opt = document.createElement('option');
  opt.value = String(idx);
  opt.textContent = `${String(idx + 1).padStart(2, '0')}. ${s.title}`;
  groupsMap.get(s.group).append(opt);
});
selectEl.addEventListener('change', (e) => goToSlide(Number(e.target.value)));

document.querySelector('#prev-slide').addEventListener('click', () => goToSlide(currentIndex - 1));
document.querySelector('#next-slide').addEventListener('click', () => goToSlide(currentIndex + 1));

document.querySelectorAll('[data-time]').forEach((b) =>
  b.addEventListener('click', () => {
    autoCycle = false;
    setTime(b.dataset.time);
  })
);

const windInput = document.querySelector('#wind');
windInput.addEventListener('input', () => {
  wind = Number(windInput.value);
  document.querySelector('#wind-value').textContent = `${wind.toFixed(1)}×`;
});

const pauseBtn = document.querySelector('#pause');
function togglePause() {
  paused = !paused;
  pauseBtn.textContent = paused ? 'Resume' : 'Pause';
  pauseBtn.classList.toggle('active', paused);
}
pauseBtn.addEventListener('click', togglePause);

document.querySelector('#reset').addEventListener('click', resetCamera);

function toggleUI() {
  document.body.classList.toggle('hide-ui');
  updateProjection();
}
document.querySelector('#hide-ui').addEventListener('click', toggleUI);
document.querySelector('#restore-ui').addEventListener('click', toggleUI);

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.();
  } else {
    document.exitFullscreen?.();
  }
}
document.querySelector('#fullscreen').addEventListener('click', toggleFullscreen);

document.querySelector('#capture').addEventListener('click', () => {
  updateProjection(true);
  renderer.render(scene, camera);
  const link = document.createElement('a');
  link.download = `golden-paddy_${String(currentIndex + 1).padStart(2, '0')}_${currentSlide.id}_${currentMode}.png`;
  link.href = renderer.domElement.toDataURL('image/png');
  link.click();
  updateProjection(false);
});

window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
  if (e.key === 'ArrowRight' || e.key === 'PageDown') {
    e.preventDefault();
    goToSlide(currentIndex + 1);
  } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
    e.preventDefault();
    goToSlide(currentIndex - 1);
  } else if (e.key === ' ') {
    e.preventDefault();
    togglePause();
  } else if (e.key === 'r' || e.key === 'R') {
    resetCamera();
  } else if (e.key === 'h' || e.key === 'H') {
    toggleUI();
  } else if (e.key === 'f' || e.key === 'F') {
    toggleFullscreen();
  }
});

window.addEventListener('resize', () => updateProjection());

// Start at Slide 01 (Introduction)
goToSlide(0);

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  if (!paused) {
    time += dt;
    if (activeHooks.update) activeHooks.update(time, wind);
    if (autoCycle && time >= nextAutoSwitch) {
      setTime(modes[(modes.indexOf(currentMode) + 1) % modes.length]);
      nextAutoSwitch = time + 8;
    }
  }
  controls.update();
  renderer.render(scene, camera);
});
