// Spec 8.8 (v1.7): the 3D coffee cart. Plain three.js, built from code (no model file).
// Loaded with a dynamic import() so three.js stays out of the main bundle (AC-37).
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { FruitLevels } from "../../lib/cart";
import logoUrl from "../../assets/logo-007.webp";

export type Zone = "tongquan" | "kho" | "tien";
export type CartScene = { setZone(z: Zone | null): void; setFruit(l: FruitLevels): void; dispose(): void };
type Opts = {
  /** A tap on an object (zone) or on empty space (null). */
  onPick: (z: Zone | null) => void;
  /** Label buttons placed next to their object every frame. */
  tags: () => Partial<Record<Zone, HTMLElement | null>>;
  /** Height in px of the sheet covering the bottom of the scene. */
  sheetOffset: () => number;
  reducedMotion: boolean;
};

// v1.8 (spec 8.9): black and gold, the colours of the shop's logo.
const BLACK = "#141210";
const GOLD = "#D4AF37";
const GOLD_SOFT = "#E8C468";

export function mountCartScene(canvas: HTMLCanvasElement, opts: Opts): CartScene {
  const RM = opts.reducedMotion;
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  R.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  R.shadowMap.enabled = true;
  R.shadowMap.type = THREE.PCFSoftShadowMap;
  R.outputColorSpace = THREE.SRGBColorSpace;
  R.toneMapping = THREE.ACESFilmicToneMapping;
  R.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(R);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x262626, 0.55));
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.4);
  sun.position.set(3.5, 6, 4.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 });
  sun.shadow.bias = -0.0005;
  scene.add(sun);
  const glow = new THREE.PointLight(0xffc870, 2.2, 5, 1.6);
  glow.position.set(0.4, 2.3, 1.3);
  scene.add(glow);

  // ---------- helpers ----------
  const disposables: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(x: T) => (disposables.push(x), x);
  const M = (c: string, o: THREE.MeshStandardMaterialParameters = {}) => keep(new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o }));
  const add = (p: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(keep(g), m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    p.add(o);
    return o;
  };
  const RB = (w: number, h: number, d: number, r = 0.04) => new RoundedBoxGeometry(w, h, d, 3, r);
  const tex = (w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d")!, w, h);
    const t = keep(new THREE.CanvasTexture(c));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  // The shop logo (spec 8.9) arrives asynchronously; every user of it redraws when it lands.
  const logoReady: ((img: HTMLImageElement) => void)[] = [];
  const logoImg = new Image();
  logoImg.onload = () => {
    logoReady.forEach((f) => f(logoImg));
    dirty = true;
  };
  logoImg.src = logoUrl;
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const FONT = '"Be Vietnam Pro", system-ui, sans-serif';

  const black = M(BLACK, { roughness: 0.3, metalness: 0.25 });
  const gold = M(GOLD, { roughness: 0.28, metalness: 1 });
  const goldStripe = M(GOLD_SOFT, { roughness: 0.38, metalness: 0.55 });
  const wood = M("#1B1B1B", { roughness: 0.4, metalness: 0.2 });
  const dark = M("#1C1A18", { roughness: 0.4, metalness: 0.5 });
  const chrome = gold;
  const brass = gold;
  const rubber = M("#1A1A1A", { roughness: 0.9 });
  const postM = gold;

  // ---------- ground ----------
  const ground = add(scene, new THREE.CylinderGeometry(3.4, 3.5, 0.08, 64), M("#151515", { roughness: 0.85 }), 0, -0.04, 0.2);
  ground.castShadow = false;
  const tileM = M(GOLD, { roughness: 0.4, metalness: 0.8, emissive: "#3a2a08", emissiveIntensity: 0.4 });
  for (let i = 0; i < 6; i++) {
    const r = add(scene, new THREE.TorusGeometry(0.9 + i * 0.45, 0.006, 4, 96), tileM, 0, 0.002, 0.2);
    r.rotation.x = Math.PI / 2;
    r.castShadow = false;
  }

  // ---------- cart body ----------
  const cart = new THREE.Group();
  scene.add(cart);
  add(cart, RB(2.2, 0.95, 1.05, 0.06), black, 0, 1.0, 0);
  add(cart, RB(2.36, 0.07, 1.18, 0.03), wood, 0, 1.51, 0);
  add(cart, RB(2.38, 0.02, 1.2, 0.01), gold, 0, 1.47, 0);
  add(cart, RB(2.24, 0.06, 1.09, 0.02), gold, 0, 0.5, 0);
  const drawPanel = (g: CanvasRenderingContext2D, w: number, h: number, logo?: HTMLImageElement) => {
    g.fillStyle = BLACK;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = GOLD;
    g.lineWidth = 8;
    g.strokeRect(12, 12, w - 24, h - 24);
    g.lineWidth = 2;
    g.strokeRect(26, 26, w - 52, h - 52);
    const lx = logo ? 290 : 0;
    if (logo) g.drawImage(logo, 40, 18, 220, 220);
    const cx = lx + (w - lx) / 2;
    g.textAlign = "center";
    g.fillStyle = GOLD_SOFT;
    g.font = `700 78px ${FONT}`;
    g.fillText("CAFÉ LA PAVONI 007", cx, 120);
    g.font = `500 40px ${FONT}`;
    g.fillStyle = "#CDB37A";
    g.fillText("cà phê  ·  nước cam  ·  bánh bao", cx, 190);
  };
  const panelC = document.createElement("canvas");
  panelC.width = 1280;
  panelC.height = 256;
  drawPanel(panelC.getContext("2d")!, 1280, 256);
  const panelT = keep(new THREE.CanvasTexture(panelC));
  panelT.colorSpace = THREE.SRGBColorSpace;
  panelT.anisotropy = 8;
  logoReady.push((img) => {
    drawPanel(panelC.getContext("2d")!, 1280, 256, img);
    panelT.needsUpdate = true;
  });
  add(cart, new THREE.PlaneGeometry(1.9, 0.38), M("#ffffff", { map: panelT, roughness: 0.4 }), 0, 1.19, 0.527).castShadow = false;
  for (const x of [-0.5, 0.5]) {
    add(cart, RB(0.8, 0.26, 0.02, 0.02), gold, x, 0.74, 0.527);
    add(cart, RB(0.75, 0.21, 0.03, 0.02), black, x, 0.74, 0.535);
  }

  // ---------- counter: machine, cups, juice ----------
  add(cart, RB(0.52, 0.44, 0.42, 0.04), dark, -0.55, 1.77, -0.12);
  add(cart, RB(0.54, 0.05, 0.44, 0.02), chrome, -0.55, 2.0, -0.12);
  for (const x of [-0.67, -0.43]) add(cart, new THREE.CylinderGeometry(0.045, 0.05, 0.08, 20), chrome, x, 1.66, 0.12);
  const cupM = M("#FFFFFF", { roughness: 0.3 });
  const cfM = M("#4A2511", { roughness: 0.2 });
  for (const [x, z] of [[-0.08, 0.32], [0.06, 0.38], [-0.02, 0.18]]) {
    add(cart, new THREE.CylinderGeometry(0.06, 0.045, 0.12, 24), cupM, x, 1.605, z);
    add(cart, new THREE.CylinderGeometry(0.055, 0.055, 0.005, 24), cfM, x, 1.665, z);
  }
  add(cart, new THREE.CylinderGeometry(0.07, 0.05, 0.2, 24), M("#F4E1C4"), 0.66, 1.645, 0.22);
  add(cart, new THREE.CylinderGeometry(0.075, 0.075, 0.03, 24), black, 0.66, 1.76, 0.22);
  const juiceGlass = keep(new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 0.9, roughness: 0.05, thickness: 0.1, transparent: true, opacity: 0.5 }));
  add(cart, new THREE.CylinderGeometry(0.15, 0.15, 0.34, 32), juiceGlass, 0.82, 1.72, -0.15);
  add(cart, new THREE.CylinderGeometry(0.135, 0.135, 0.22, 32), M("#F59E0B", { roughness: 0.3, emissive: "#7a3a00", emissiveIntensity: 0.15 }), 0.82, 1.665, -0.15);
  const steamG = keep(new THREE.SphereGeometry(0.045, 12, 10));
  const steam = Array.from({ length: 6 }, (_, i) => {
    const s = new THREE.Mesh(steamG, keep(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false })));
    s.userData.p = i / 6;
    s.visible = !RM;
    cart.add(s);
    return s;
  });

  // ---------- money jar ----------
  const jar = new THREE.Group();
  jar.position.set(0.3, 1.545, 0.28);
  jar.scale.setScalar(1.3);
  cart.add(jar);
  const glass = keep(new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 0.92, roughness: 0.04, thickness: 0.08, transparent: true, opacity: 0.38, depthWrite: false }));
  add(jar, new THREE.CylinderGeometry(0.15, 0.14, 0.3, 40, 1, true), glass, 0, 0.15, 0).castShadow = false;
  add(jar, new THREE.CylinderGeometry(0.14, 0.14, 0.01, 40), glass, 0, 0.005, 0).castShadow = false;
  add(jar, new THREE.TorusGeometry(0.15, 0.012, 10, 40), glass, 0, 0.3, 0).rotation.x = Math.PI / 2;
  const bills = new THREE.Group();
  jar.add(bills);
  const rolls: THREE.Mesh[] = [];
  ["#E8C468", "#F4EBD0", "#C9A227", "#FFFFFF", "#D4AF37", "#F4EBD0", "#2A2A2A", "#E8C468"].forEach((c, i) => {
    const a = (i / 8) * Math.PI * 2;
    const r = i % 2 ? 0.07 : 0.035;
    const b = add(bills, new THREE.CylinderGeometry(0.022, 0.022, 0.17, 14), M(c, { roughness: 0.8 }), Math.cos(a) * r, 0.1 + (i % 3) * 0.02, Math.sin(a) * r);
    b.rotation.set(Math.sin(i * 2.1) * 0.25, 0, Math.cos(i * 1.7) * 0.25);
    b.userData.y = b.position.y;
    rolls.push(b);
  });
  for (let i = 0; i < 7; i++) add(bills, new THREE.CylinderGeometry(0.028, 0.028, 0.008, 18), i % 2 ? brass : chrome, Math.sin(i * 2.4) * 0.08, 0.015 + i * 0.004, Math.cos(i * 2.4) * 0.08).rotation.x = Math.sin(i) * 0.4;
  const lid = new THREE.Group();
  lid.position.y = 0.31;
  jar.add(lid);
  add(lid, new THREE.CylinderGeometry(0.16, 0.16, 0.045, 40), M("#C9A227", { roughness: 0.35, metalness: 0.7 }), 0, 0.02, 0);
  add(lid, new THREE.BoxGeometry(0.11, 0.012, 0.02), M("#2A2421"), 0, 0.046, 0);
  const jarT = tex(256, 128, (g, w, h) => {
    g.fillStyle = BLACK;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = GOLD;
    g.lineWidth = 6;
    g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = GOLD_SOFT;
    g.textAlign = "center";
    g.font = `700 64px ${FONT}`;
    g.fillText("Tiền", w / 2, 88);
  });
  add(jar, new THREE.CylinderGeometry(0.152, 0.152, 0.11, 40, 1, true, -0.55, 1.1), M("#ffffff", { map: jarT, roughness: 0.8 }), 0, 0.15, 0).castShadow = false;

  // ---------- posts, striped awning, bulbs, sign ----------
  for (const x of [-1.06, 1.06]) for (const z of [-0.5, 0.5]) add(cart, new THREE.CylinderGeometry(0.025, 0.025, 0.95, 12), postM, x, 2.02, z);
  const awn = new THREE.Group();
  awn.position.set(0, 2.52, 0.05);
  awn.rotation.x = 0.12;
  cart.add(awn);
  const N = 8;
  const sw = 2.56 / N;
  for (let i = 0; i < N; i++) {
    const m = i % 2 ? goldStripe : black;
    const x = -1.28 + sw * (i + 0.5);
    add(awn, new THREE.BoxGeometry(sw, 0.035, 1.36), m, x, 0, 0);
    add(awn, new THREE.CircleGeometry(sw / 2, 20, Math.PI, Math.PI), M(`#${m.color.getHexString()}`, { roughness: m.roughness, metalness: m.metalness, side: THREE.DoubleSide }), x, -0.015, 0.68).castShadow = false;
  }
  const bulbM = M("#FFE7B0", { emissive: "#FFB347", emissiveIntensity: 1.4 });
  const bulbs = Array.from({ length: 9 }, (_, i) => add(awn, new THREE.SphereGeometry(0.03, 12, 10), bulbM, -1.12 + i * 0.28, -0.16 - Math.sin((i / 8) * Math.PI) * 0.04, 0.66));
  // Round badge with the shop logo on the roof (spec 8.9).
  const sign = new THREE.Group();
  sign.position.set(0, 3.02, 0.12);
  cart.add(sign);
  add(sign, new THREE.CylinderGeometry(0.47, 0.47, 0.05, 64), black).rotation.x = Math.PI / 2;
  add(sign, new THREE.TorusGeometry(0.47, 0.022, 12, 72), gold);
  const badgeM = M("#ffffff", { transparent: true, roughness: 0.35, metalness: 0.2, color: "#ffffff" });
  badgeM.visible = false;
  const face = add(sign, new THREE.CircleGeometry(0.455, 64), badgeM, 0, 0, 0.027);
  face.castShadow = false;
  logoReady.push((img) => {
    const t = keep(new THREE.Texture(img));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.needsUpdate = true;
    badgeM.map = t;
    badgeM.visible = true;
    badgeM.needsUpdate = true;
  });
  for (const x of [-0.32, 0.32]) add(sign, new THREE.CylinderGeometry(0.015, 0.015, 0.36, 8), gold, x, -0.5, -0.02);

  // ---------- wheels, legs, handle ----------
  for (const z of [0.6, -0.6]) {
    const g = new THREE.Group();
    g.position.set(-0.55, 0.42, z);
    cart.add(g);
    add(g, new THREE.TorusGeometry(0.39, 0.035, 12, 48), rubber);
    add(g, new THREE.TorusGeometry(0.355, 0.012, 8, 48), chrome);
    add(g, new THREE.CylinderGeometry(0.06, 0.06, 0.08, 16), chrome).rotation.x = Math.PI / 2;
    for (let i = 0; i < 10; i++) add(g, new THREE.CylinderGeometry(0.006, 0.006, 0.7, 6), chrome).rotation.z = (i / 10) * Math.PI;
  }
  for (const z of [-0.42, 0.42]) {
    add(cart, new THREE.CylinderGeometry(0.03, 0.03, 0.42, 10), postM, 0.85, 0.31, z);
    add(cart, new THREE.SphereGeometry(0.06, 14, 10), rubber, 0.85, 0.07, z);
  }
  for (const z of [-0.38, 0.38]) add(cart, new THREE.CylinderGeometry(0.02, 0.02, 0.4, 10), chrome, 1.25, 1.12, z).rotation.z = Math.PI / 2;
  add(cart, new THREE.CylinderGeometry(0.03, 0.03, 0.9, 14), M("#3A2A20"), 1.45, 1.12, 0).rotation.x = Math.PI / 2;

  // ---------- fruit crates ----------
  const crates = new THREE.Group();
  crates.position.set(-1.05, 0, 1.2);
  crates.rotation.y = 0.35;
  scene.add(crates);
  const woodTex = (base: string) =>
    tex(256, 64, (g, w, h) => {
      g.fillStyle = base;
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 22; i++) {
        g.strokeStyle = `rgba(90,50,15,${0.06 + rnd() * 0.16})`;
        g.lineWidth = 0.6 + rnd() * 1.8;
        g.beginPath();
        const y = rnd() * h;
        const ph = rnd() * 6;
        g.moveTo(0, y);
        for (let x = 0; x <= w; x += 8) g.lineTo(x, y + Math.sin(x / 38 + ph) * 2.5);
        g.stroke();
      }
      for (let i = 0; i < 2; i++) {
        const x = rnd() * w;
        const y = rnd() * h;
        g.fillStyle = "rgba(95,52,18,.35)";
        g.beginPath();
        g.ellipse(x, y, 7, 3.5, 0, 0, 7);
        g.fill();
      }
    });
  const pine = M("#ffffff", { map: woodTex("#DDB57E"), roughness: 0.88 });
  const pine2 = M("#ffffff", { map: woodTex("#CFA26A"), roughness: 0.9 });
  const peel = (base: string, spots: string[], n: number, blob?: string) =>
    tex(256, 128, (g, w, h) => {
      g.fillStyle = base;
      g.fillRect(0, 0, w, h);
      if (blob)
        for (let i = 0; i < 14; i++) {
          const gr = g.createRadialGradient(0, 0, 0, 0, 0, 30 + rnd() * 30);
          gr.addColorStop(0, blob);
          gr.addColorStop(1, "rgba(0,0,0,0)");
          g.save();
          g.translate(rnd() * w, rnd() * h);
          g.fillStyle = gr;
          g.fillRect(-60, -60, 120, 120);
          g.restore();
        }
      for (let i = 0; i < n; i++) {
        g.fillStyle = spots[i % spots.length]!;
        g.beginPath();
        g.arc(rnd() * w, rnd() * h, 0.5 + rnd() * 1.4, 0, 7);
        g.fill();
      }
    });
  const fruitMat = (t: THREE.Texture, bump: number, rough: number) => M("#ffffff", { map: t, bumpMap: t, bumpScale: bump, roughness: rough });
  const kinds = {
    cam: { s: 0.062, sy: 0.93, mat: fruitMat(peel("#E4862B", ["rgba(120,60,10,.35)", "rgba(255,220,150,.35)"], 1400, "rgba(150,170,60,.75)"), 1.2, 0.55), stem: "#5C6B2A" },
    chanhDay: { s: 0.052, sy: 1.05, mat: fruitMat(peel("#4B1E36", ["rgba(230,200,220,.5)", "rgba(30,10,20,.5)"], 900, "rgba(110,40,70,.6)"), 0.6, 0.45), stem: "#6B5B2A" },
    chanh: { s: 0.042, sy: 1, mat: fruitMat(peel("#6FA22E", ["rgba(40,70,10,.4)", "rgba(220,240,140,.4)"], 1200, "rgba(170,200,60,.6)"), 1, 0.4), stem: "#4B5B1F" },
  };
  const fruitG = keep(new THREE.SphereGeometry(1, 22, 16));
  const stemG = keep(new THREE.CylinderGeometry(0.08, 0.12, 0.25, 6));
  const crate = (x: number, y: number, z: number, ry: number, kind: keyof typeof kinds) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = ry;
    crates.add(g);
    const w = 0.6;
    const h = 0.3;
    const d = 0.42;
    const fk = kinds[kind];
    for (const bx of [-0.2, 0, 0.2]) add(g, new THREE.BoxGeometry(0.17, 0.015, d - 0.02), pine2, bx, 0.012, 0);
    for (const sy of [0.07, 0.2]) for (const sz of [-1, 1]) add(g, new THREE.BoxGeometry(w, 0.085, 0.014), sy > 0.1 ? pine : pine2, 0, sy, sz * (d / 2 - 0.007));
    for (const sy of [0.07, 0.2]) for (const sx of [-1, 1]) add(g, new THREE.BoxGeometry(0.014, 0.085, d), sy > 0.1 ? pine2 : pine, sx * (w / 2 - 0.007), sy, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(g, new THREE.BoxGeometry(0.035, h, 0.035), pine2, sx * (w / 2 - 0.018), h / 2, sz * (d / 2 - 0.018));
    for (const sx of [-1, 1]) add(g, new THREE.BoxGeometry(0.016, 0.05, 0.12), pine, sx * (w / 2 + 0.004), 0.25, 0);
    const stemM = M(fk.stem, { roughness: 0.8 });
    const fr: THREE.Object3D[] = [];
    const s = fk.s;
    const sp = s * 2.05;
    const yb = 0.03 + s * fk.sy;
    ([[5, 3], [4, 2], [3, 1]] as const).forEach(([nx, nz], li) => {
      for (let iz = 0; iz < nz; iz++)
        for (let ix = 0; ix < nx; ix++) {
          const sc = 0.9 + rnd() * 0.2;
          const o = new THREE.Group();
          o.position.set((ix - (nx - 1) / 2) * sp + (rnd() - 0.5) * 0.012, yb + li * s * 1.55 + (rnd() - 0.5) * 0.01, (iz - (nz - 1) / 2) * sp + (rnd() - 0.5) * 0.012);
          o.rotation.set(rnd() * 0.6 - 0.3, rnd() * 6.3, rnd() * 0.6 - 0.3);
          g.add(o);
          add(o, fruitG, fk.mat).scale.set(s * sc, s * sc * fk.sy, s * sc);
          add(o, stemG, stemM, 0, s * sc * fk.sy, 0).scale.setScalar(s * sc);
          fr.push(o);
        }
    });
    return fr;
  };
  const fruit = {
    cam: crate(0, 0, 0, 0, "cam"),
    chanhDay: crate(0.08, 0.3, -0.02, -0.25, "chanhDay"),
    chanh: crate(0.7, 0, 0.12, 0.4, "chanh"),
    dua: [] as THREE.Object3D[],
  };

  // ---------- coconut bunch ----------
  const dua = new THREE.Group();
  dua.position.set(1.32, 0, 0.42);
  dua.rotation.y = -0.5;
  crates.add(dua);
  const huskT = tex(256, 128, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#86B23A");
    gr.addColorStop(0.55, "#6E9A2C");
    gr.addColorStop(1, "#B9A35A");
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      g.strokeStyle = `rgba(${rnd() < 0.5 ? "40,70,10" : "200,220,120"},${0.08 + rnd() * 0.12})`;
      g.lineWidth = 1 + rnd() * 2;
      const x = rnd() * w;
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x + (rnd() - 0.5) * 8, h);
      g.stroke();
    }
  });
  const huskM = M("#ffffff", { map: huskT, bumpMap: huskT, bumpScale: 0.8, roughness: 0.5 });
  const nutG = keep(new THREE.SphereGeometry(1, 26, 20));
  const calyxM = M("#8A6A3A", { roughness: 0.9 });
  const stalkM = M("#7A5A33", { roughness: 0.85 });
  const nutPos: [number, number, number][] = [[0, 0, 0], [0.2, 0, 0.05], [0.1, 0, 0.19], [-0.12, 0, 0.16], [-0.17, 0, -0.06], [0.05, 0, -0.18], [0.06, 0.17, 0.04], [-0.07, 0.16, 0.07], [0.12, 0.15, -0.06]];
  nutPos.forEach(([x, y, z], i) => {
    const o = new THREE.Group();
    o.position.set(x, 0.11 + y, z);
    o.rotation.set((rnd() - 0.5) * 0.9, rnd() * 6, (rnd() - 0.5) * 0.9);
    dua.add(o);
    add(o, nutG, huskM).scale.set(0.1, 0.115, 0.1);
    add(o, new THREE.ConeGeometry(0.035, 0.035, 5), calyxM, 0, 0.112, 0).rotation.y = i;
    fruit.dua.push(o);
  });
  const stalk = new THREE.CatmullRomCurve3([new THREE.Vector3(0.02, 0.3, 0.03), new THREE.Vector3(0, 0.42, 0), new THREE.Vector3(-0.12, 0.5, -0.1), new THREE.Vector3(-0.3, 0.46, -0.22)]);
  add(dua, new THREE.TubeGeometry(stalk, 20, 0.022, 8), stalkM);
  for (let i = 0; i < 5; i++) {
    const pt = stalk.getPoint(0.15 + i * 0.08);
    const twig = new THREE.CatmullRomCurve3([pt, pt.clone().add(new THREE.Vector3(Math.sin(i * 1.9) * 0.08, -0.08, Math.cos(i * 1.9) * 0.08)), new THREE.Vector3(nutPos[i + 4]![0] * 0.7, 0.24, nutPos[i + 4]![2] * 0.7)]);
    add(dua, new THREE.TubeGeometry(twig, 10, 0.009, 6), stalkM);
  }

  // ---------- tap zones (invisible, bigger than the objects) ----------
  const hitM = keep(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }));
  const hits: THREE.Mesh[] = [];
  const hit = (p: THREE.Object3D, zone: Zone, w: number, h: number, d: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(keep(new THREE.BoxGeometry(w, h, d)), hitM);
    m.position.set(x, y, z);
    m.userData.zone = zone;
    p.add(m);
    hits.push(m);
  };
  hit(cart, "tongquan", 2.6, 2.9, 1.3, 0.1, 1.5, 0);
  hit(jar, "tien", 0.48, 0.6, 0.48, 0, 0.2, 0.04);
  hit(crates, "kho", 1.5, 0.85, 1.0, 0.3, 0.38, 0.05);
  hit(dua, "kho", 0.75, 0.7, 0.75, -0.05, 0.3, 0);

  // ---------- camera ----------
  type Shot = { t: THREE.Vector3; d: number; e: number };
  const base: Shot = { t: new THREE.Vector3(-0.15, 1.45, 0.45), d: 7.6, e: 0.32 };
  const focus: Record<Zone, Shot> = {
    tongquan: { t: new THREE.Vector3(0, 1.75, 0.2), d: 7.4, e: 0.38 },
    kho: { t: new THREE.Vector3(), d: 5.0, e: 0.55 },
    tien: { t: new THREE.Vector3(), d: 3.0, e: 0.5 },
  };
  const anchors: Record<Zone, THREE.Vector3> = { tongquan: new THREE.Vector3(0, 3.62, 0.2), kho: new THREE.Vector3(), tien: new THREE.Vector3() };
  const curT = base.t.clone();
  let curD = base.d;
  let curE = base.e;
  let viewOff = 0;
  let zone: Zone | null = null;
  // With reduced motion nothing moves by itself, so draw only after a change (saves battery, keeps headless CI fast).
  let dirty = true;
  let yaw = 0;
  let jarOpen = 0;
  const hop = { kho: 0, cart: 0 };
  const dir = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0);

  // ---------- input ----------
  const ray = new THREE.Raycaster();
  const pt = new THREE.Vector2();
  let drag: { x: number; y: number; y0: number; moved: boolean } | null = null;
  const onDown = (e: PointerEvent) => {
    drag = { x: e.clientX, y: e.clientY, y0: yaw, moved: false };
    canvas.setPointerCapture?.(e.pointerId);
  };
  const onMove = (e: PointerEvent) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) > 8 || Math.abs(e.clientY - drag.y) > 8) drag.moved = true;
    if (drag.moved) {
      yaw = Math.max(-0.55, Math.min(0.55, drag.y0 + dx * 0.005));
      dirty = true;
    }
  };
  const onUp = (e: PointerEvent) => {
    const d = drag;
    drag = null;
    if (!d || d.moved) return;
    const r = canvas.getBoundingClientRect();
    pt.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(pt, cam);
    // The jar sits inside the cart's tap box: a smaller object under the finger wins over the cart.
    const hs = ray.intersectObjects(hits, false);
    const h = hs.find((x) => x.object.userData.zone !== "tongquan") ?? hs[0];
    opts.onPick(h ? (h.object.userData.zone as Zone) : null);
  };
  const onCancel = () => (drag = null);
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onCancel);

  // ---------- size ----------
  let W = 1;
  let H = 1;
  const size = () => {
    W = canvas.clientWidth || 1;
    H = canvas.clientHeight || 1;
    R.setSize(W, H, false);
    cam.aspect = W / H;
    cam.updateProjectionMatrix();
    dirty = true;
  };
  const ro = new ResizeObserver(size);
  ro.observe(canvas);
  size();

  // ---------- loop ----------
  const clock = new THREE.Clock();
  const tv = new THREE.Vector3();
  let raf = 0;
  const frame = () => {
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    const k = RM ? 1 : 1 - Math.pow(0.0025, dt);
    anchors.kho.set(0.55, 0.95, 0.15);
    crates.localToWorld(anchors.kho);
    jar.getWorldPosition(anchors.tien);
    anchors.tien.y += 0.72;
    focus.kho.t.set(0.7, 0.4, 0.25);
    crates.localToWorld(focus.kho.t);
    jar.getWorldPosition(focus.tien.t);
    focus.tien.t.y += 0.25;

    const f = zone ? focus[zone] : base;
    const asp = cam.aspect;
    const fit = zone ? Math.max(1, 0.75 / (asp + 0.1)) : Math.max(1, 1.16 / (asp + 0.22));
    curT.lerp(f.t, k);
    curD += (f.d * fit - curD) * k;
    curE += (f.e - curE) * k;
    if (!drag) yaw *= RM ? 0 : Math.pow(0.12, dt);
    dir.set(0.5, curE, 0.8).normalize().applyAxisAngle(UP, yaw);
    cam.position.copy(tmp.copy(dir).multiplyScalar(curD).add(curT));
    cam.lookAt(curT);
    const prevOff = viewOff;
    viewOff += ((zone ? opts.sheetOffset() * 0.5 : 0) - viewOff) * k;
    if (!RM || Math.abs(viewOff - prevOff) > 0.5) dirty = true;
    cam.setViewOffset(W, H, 0, viewOff, W, H);

    jarOpen += ((zone === "tien" ? 1 : 0) - jarOpen) * k;
    lid.position.set(-jarOpen * 0.12, 0.31 + jarOpen * 0.2, 0);
    lid.rotation.z = jarOpen * 0.55;
    rolls.forEach((b, i) => (b.position.y = (b.userData.y as number) + jarOpen * (0.06 + (i % 3) * 0.03)));

    hop.kho = Math.max(0, hop.kho - dt * 1.3);
    hop.cart = Math.max(0, hop.cart - dt * 1.3);
    const bounce = (v: number) => Math.abs(Math.sin(v * Math.PI * 3)) * v * 0.12;
    crates.position.y = RM ? 0 : bounce(hop.kho);
    cart.position.y = RM ? 0 : Math.sin(t * 1.6) * 0.006 + bounce(hop.cart) * 0.5;
    if (!RM) {
      awn.rotation.z = Math.sin(t * 0.9) * 0.006;
      steam.forEach((s) => {
        const p = ((s.userData.p as number) + t * 0.22) % 1;
        s.position.set(0.66 + Math.sin(p * 9 + (s.userData.p as number) * 6) * 0.04, 1.8 + p * 0.55, 0.22);
        s.scale.setScalar(0.6 + p * 1.6);
        (s.material as THREE.MeshBasicMaterial).opacity = 0.32 * (1 - p) * Math.min(1, p * 6);
      });
      bulbs.forEach((b, i) => b.scale.setScalar(1 + Math.sin(t * 3 + i) * 0.06));
    }
    if (!dirty) {
      raf = requestAnimationFrame(frame);
      return;
    }
    dirty = false;
    R.render(scene, cam);

    const tags = opts.tags();
    for (const z of Object.keys(anchors) as Zone[]) {
      const el = tags[z];
      if (!el) continue;
      tv.copy(anchors[z]).project(cam);
      el.style.transform = `translate(${((tv.x + 1) / 2) * W}px, ${((1 - tv.y) / 2) * H}px) translate(-50%, -50%)`;
    }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);

  return {
    setZone(z) {
      zone = z;
      dirty = true;
      if (z === "kho") hop.kho = 1;
      if (z === "tongquan") hop.cart = 1;
    },
    setFruit(l) {
      dirty = true;
      for (const key of Object.keys(fruit) as (keyof typeof fruit)[]) {
        const list = fruit[key];
        const n = Math.max(2, Math.round(l[key] * list.length));
        list.forEach((o, i) => (o.visible = i < n));
      }
    },
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onCancel);
      disposables.forEach((d) => d.dispose());
      scene.environment?.dispose();
      pm.dispose();
      R.dispose();
    },
  };
}
