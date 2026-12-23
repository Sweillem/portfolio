// The marble run: one path from the name blocks to the hat, with a project at each stop.
// Everything is a function of how far the ball has rolled, so scrolling back rewinds it.
import * as THREE from "three";
import { RoomEnvironment } from "./vendor/RoomEnvironment.js";
import { RoundedBoxGeometry } from "./vendor/RoundedBoxGeometry.js";

const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const C = { ground: "#ffc93c", ink: "#14213b", clay: "#8e3a1c", red: "#e63322", cream: "#fff3d6", teal: "#12857c", gold: "#e0a21b" };
const R = 0.27; // ball
const DROP = 6.2; // height from one stop to the next

export function createRun(canvas) {
  const calm = matchMedia("(prefers-reduced-motion:reduce)");
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = THREE.PCFShadowMap;
  gl.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(gl);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 120);
  const sun = new THREE.DirectionalLight("#fff4dc", 2.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 40 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 5;
  scene.add(sun, sun.target, new THREE.HemisphereLight("#ffffff", "#ffb85c", 0.7));

  // ---- Small helpers
  const mat = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.55, ...o });
  const M = {
    clay: mat(C.clay, { roughness: 0.28, clearcoat: 0.8, clearcoatRoughness: 0.2, side: THREE.DoubleSide }),
    ink: mat(C.ink), red: mat(C.red), cream: mat(C.cream), teal: mat(C.teal), gold: mat(C.gold, { roughness: 0.35 }),
    steel: mat("#c9d2dc", { metalness: 0.9, roughness: 0.25 }), black: mat("#11141b", { roughness: 0.4 }),
  };
  const add = (geo, material, pos, parent = scene) => {
    const m = new THREE.Mesh(geo, material);
    if (pos) m.position.copy(pos);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const box = (w, h, d, r = 0.08) => new RoundedBoxGeometry(w, h, d, 4, r);
  const group = (x, y, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g); return g; };
  /** A flat picture drawn with 2D canvas. */
  const drawn = (w, h, paint) => {
    const c = Object.assign(document.createElement("canvas"), { width: w, height: h });
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    const draw = (...a) => { const x = c.getContext("2d"); x.clearRect(0, 0, w, h); paint(x, w, h, ...a); t.needsUpdate = true; };
    return { t, draw };
  };
  const face = (tex, w, h, pos, parent) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
    m.position.copy(pos);
    parent.add(m);
    return m;
  };
  const texLoader = new THREE.TextureLoader();
  /** A screenshot on a framed panel. */
  const screen = (g, src, w, pos) => {
    const h = (w * 9) / 16;
    add(box(w + 0.22, h + 0.22, 0.16, 0.07), M.ink, pos, g);
    const t = texLoader.load(src, () => api.wake());
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    face(t, w, h, pos.clone().add(V(0, 0, 0.085)), g);
  };

  // ---- The path. Each stop runs across, then a spiral takes the ball down to the next one.
  // Points are [along, height, depth, what carries the ball on the way to the next point].
  const G = "gutter", P = "pipe";
  const runs = [
    [[-2.7, R + 0.02, 0], [-1.3, R], [0, R], [1.3, R], [2.35, R], [2.85, -0.15, 0], [3.2, -1.15, 0, G]], // over the name blocks
    [[-2.3, -0.3, 0, G], [-1.35, -0.5, 0, P], [0.2, -0.75, 0, P], [1.9, -1.05, 0, G]],
    [[-2.3, -0.25, 0, G], [-0.6, -0.6, 0, G], [0.75, -0.85, 0, G], [1.15, -0.8], [1.6, -0.35], [2.25, -0.55 + 0.14], [2.75, -0.35], [3.15, -1.3, 0, G]],
    [[-2.3, -0.3, 0, G], [-0.8, -0.6, 0, G], [0.8, -0.95, 0, G], [2.3, -1.25, 0, G]],
    [[-2.6, -0.35, 0, G], [-2, -0.45], [-0.6, -0.45], [0.8, -0.45], [1.75, -0.45], [2.15, -0.75], [2.35, -1.3, 0, G], [2.8, -1.4, 0, G]],
    [[-2.6, -0.02, 0, G], [-2.25, 0], [-1.6, -0.1], [-0.85, 0.4], [-0.05, -0.55], [0.7, -0.05], [1.5, -1.0], [2.2, -0.65], [2.9, -1.4, 0, G]],
    [[-2.6, -0.02, 0, G], [-2.2, 0], [-1.5, -0.3], [-0.65, 0.75], [0.15, -0.45], [1, 0.65], [1.85, -0.75], [2.4, -0.55], [2.95, -1.45, 0, G]],
    [[-2.4, -0.25, 0, G], [-1, -0.5, 0, G], [-0.3, -0.45, 0], [0.35, 0.25], [1.0, 0.5], [1.55, -0.05], [1.65, -1.55]],
  ];
  const stops = []; // {x sign, y, mid: index of the point the camera settles on}
  const pts = [], kind = [];
  const push = (p, k) => { pts.push(p); kind.push(k || ""); };
  runs.forEach((run, i) => {
    const d = i % 2 ? 1 : -1, y = -i * DROP;
    const mid = [1, 2, 2, 2, 3, 4, 4, 4][i];
    if (i) push(V(-3.0 * d, y + run[0][1] + 0.12, -1.35), G); // ease out of the spiral, toward the front
    run.forEach(([a, h, z = 0, k], j) => { if (j === mid) stops.push({ d, y, at: pts.length }); push(V(a * d, y + h, z), k); });
    if (i === runs.length - 1) return;
    // One and a half turns behind the wall side, radius 1.05.
    const n = 13, r = 1.05, y0 = y - 1.6, fall = DROP - 1.6;
    for (let q = 0; q < n; q++) {
      const a = (q / (n - 1)) * Math.PI * 3;
      push(V((3.5 + r * Math.sin(a)) * d, y0 - (q / (n - 1)) * (fall - 0.3), -r + r * Math.cos(a)), G);
    }
  });
  const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
  const SUB = 26, N = (pts.length - 1) * SUB;
  const pos = [], len = [0];
  for (let i = 0; i <= N; i++) {
    pos.push(curve.getPoint(i / N));
    if (i) len.push(len[i - 1] + pos[i].distanceTo(pos[i - 1]));
  }
  const UP = V(0, 1, 0);
  const frame = (i) => {
    const T = pos[Math.min(N, i + 1)].clone().sub(pos[Math.max(0, i - 1)]).normalize();
    const side = T.clone().cross(UP).normalize();
    return { T, side, up: side.clone().cross(T) };
  };
  /** The distance rolled when the ball is nearest a point along a stop. */
  const lengthAt = (stop, a) => {
    const from = stops[stop].at - 5 > 0 ? (stops[stop].at - 5) * SUB : 0, to = Math.min(N, (stops[stop].at + 7) * SUB);
    let best = from, gap = 1e9;
    for (let i = from; i <= to; i++) {
      const q = Math.abs(pos[i].x * stops[stop].d - a) + (Math.abs(pos[i].y - stops[stop].y) > 2 || pos[i].z < -0.6 ? 9 : 0);
      if (q < gap) { gap = q; best = i; }
    }
    return len[best];
  };

  /** Sweeps an arc of pipe wall along part of the path. Angles: 0 is the side, 90° is up. */
  function sweep(i0, i1, radius, a0, a1, material, thick = 0.06) {
    const prof = [], K = 14;
    for (let k = 0; k <= K; k++) prof.push([radius + thick, a0 + ((a1 - a0) * k) / K]);
    const inner = prof.map(([, a]) => [radius, a]).reverse();
    const ring = [...prof, prof[K], inner[0], ...inner, inner[K], prof[0]]; // repeated corners stay sharp
    const v = [], idx = [], W = ring.length, step = 2;
    let rows = 0;
    for (let i = i0; ; i = Math.min(i1, i + step)) {
      const f = frame(i), c = pos[i].clone().addScaledVector(f.up, radius - R);
      for (const [r, a] of ring) {
        const p = c.clone().addScaledVector(f.side, r * Math.cos(a)).addScaledVector(f.up, r * Math.sin(a));
        v.push(p.x, p.y, p.z);
      }
      rows++;
      if (i === i1) break;
    }
    for (let q = 0; q < rows - 1; q++) for (let w = 0; w < W - 1; w++) {
      const a = q * W + w, b = a + W;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
    for (const q of [0, rows - 1]) for (let k = 0; k < K; k++) { // end caps
      const o = q * W + k, n = q * W + (W - 3 - k);
      idx.push(o, o + 1, n, o + 1, n - 1, n);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return add(g, material);
  }
  const rad = Math.PI / 180;
  for (let i = 0; i < pts.length - 1; ) {
    let j = i;
    while (j < pts.length - 1 && kind[j] === kind[i]) j++;
    if (kind[i] === G) {
      sweep(i * SUB, j * SUB, 0.36, 190 * rad, 350 * rad, M.clay);
      // Pegs that hold the track to the wall.
      for (let q = i * SUB + 14; q < j * SUB; q += 58) {
        const p = pos[q], l = p.z + 3.1;
        const peg = add(new THREE.CylinderGeometry(0.07, 0.07, l, 12), M.ink, V(p.x, p.y - R - 0.12, p.z - l / 2));
        peg.rotation.x = Math.PI / 2;
      }
    }
    if (kind[i] === P) {
      const a = i * SUB, b = j * SUB;
      sweep(a + 14, b, 0.62, 95 * rad, 335 * rad, M.clay, 0.1);
      sweep(a, a + 18, 0.75, 95 * rad, 335 * rad, M.clay, 0.12);
    }
    i = j;
  }

  // The wall: only its shadows are drawn, over the page's own colour.
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.ShadowMaterial({ color: "#7a4300", opacity: 0.26 }));
  wall.position.set(0, -22, -3.1);
  wall.receiveShadow = true;
  scene.add(wall);

  const ball = add(new THREE.SphereGeometry(R, 40, 28), mat(C.red, { roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 }));
  { // two white stripes, so its rolling shows
    const ringM = mat("#ffffff", { roughness: 0.2 });
    for (const z of [0, Math.PI / 2]) add(new THREE.TorusGeometry(R * 0.985, 0.022, 10, 48), ringM, V(0, 0, 0), ball).rotation.y = z;
  }

  // ---- What stands at each stop. React functions get the distance rolled.
  const react = [];
  /** A springy knock: 0 before the ball arrives, then a wobble that dies away with distance. */
  const knock = (s, s0, w = 9, fade = 2.2) => (s < s0 ? 0 : Math.exp(-(s - s0) * fade) * Math.cos((s - s0) * w));
  const at = (i, a, y, z = 0) => V(a * stops[i].d, stops[i].y + y, z);

  { // 0: name blocks
    const word = "AHMED", tint = [M.red, M.teal, M.ink, M.clay, M.red];
    [...word].forEach((ch, k) => {
      const a = (k - 2) * 1.18, g = group(a, 0 - 0.56 + stops[0].y, 0);
      add(box(1.1, 1.1, 1.1, 0.12), tint[k], null, g);
      const { t, draw } = drawn(256, 256, (x) => { x.fillStyle = C.cream; x.font = "900 200px Rubik, Arial, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(ch, 128, 140); });
      draw();
      document.fonts?.load("900 200px Rubik").then(() => { draw(); api.wake(); }).catch(() => {});
      face(t, 0.95, 0.95, V(0, 0, 0.56), g);
      const s0 = lengthAt(0, a * stops[0].d);
      react.push((s) => { g.position.y = stops[0].y - 0.56 - 0.1 * Math.max(0, 1 - Math.abs(s - s0) / 0.7); });
    });
    add(box(6.2, 0.18, 1.5), M.cream, V(0, stops[0].y - 1.24, 0));
    for (const x of [-2.4, 2.4]) { const p = add(new THREE.CylinderGeometry(0.09, 0.09, 2.4, 12), M.ink, V(x, stops[0].y - 1.24, -1.9)); p.rotation.x = Math.PI / 2; }
  }
  { // 1: SWEILLEM
    const g = group(0, stops[1].y);
    screen(g, "assets/sweillem.jpg", 3.9, V(0.1, 1.45, -1.5));
    // Three pipes, standing like the ones on the site.
    const wallOf = [[0.42, 0], [0.42, 1.5], [0.62, 1.68], [0.62, 2.1], [0.52, 2.1], [0.52, 1.68], [0.33, 1.5], [0.33, 0]].map(([x, y]) => new THREE.Vector2(x, y));
    const geo = new THREE.LatheGeometry(wallOf, 48);
    [[-1.5, 0.85], [2.0, 0.7]].forEach(([x, k]) => add(geo, M.clay, V(x, -2.75, 0.2), g).scale.setScalar(k));
    add(box(5.0, 0.16, 1.6), M.cream, V(0.2, -2.83, 0.1), g);
  }
  { // 2: M3akOrder. The ball bounces off a burger.
    const d = stops[2].d, g = group(0, stops[2].y);
    screen(g, "assets/m3akorder.jpg", 3.9, V(0.55, 1.35, -1.5));
    const b = new THREE.Group(); b.position.set(2.25 * d, -2.3, 0); g.add(b);
    const disc = (r, h, y, m) => add(new THREE.CylinderGeometry(r, r, h, 48), m, V(0, y, 0), b);
    const bun = mat("#d98a35", { roughness: 0.45 });
    disc(0.95, 0.34, 0.17, bun);
    disc(1.02, 0.22, 0.46, mat("#5a2c16", { roughness: 0.8 }));
    const cheese = add(box(1.65, 0.07, 1.65, 0.03), mat("#ffb000"), V(0, 0.61, 0), b); cheese.rotation.y = 0.5;
    const leaf = add(new THREE.TorusGeometry(0.9, 0.12, 10, 60), mat("#5da130"), V(0, 0.7, 0), b); leaf.rotation.x = Math.PI / 2;
    disc(0.92, 0.12, 0.76, mat("#d9371e"));
    const top = add(new THREE.SphereGeometry(0.97, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), bun, V(0, 0.82, 0), b);
    top.scale.y = 0.82;
    for (let k = 0; k < 26; k++) { const a = k * 2.4, p = 0.25 + (k / 26) * 0.95, s = add(new THREE.SphereGeometry(0.045, 8, 6), M.cream, V(Math.sin(p) * Math.cos(a) * 0.97, Math.cos(p) * 0.97, Math.sin(p) * Math.sin(a) * 0.97), top); s.scale.y = 0.6; }
    add(box(2.6, 0.14, 2.2), M.ink, V(2.25 * d, -2.38, 0), g);
    const s0 = lengthAt(2, 2.25);
    react.push((s) => { const k = knock(s, s0); b.scale.set(1 + 0.09 * k, 1 - 0.16 * k, 1 + 0.09 * k); });
  }
  { // 3: the CPU. Sixteen lights, one for each bit, come on as the ball passes.
    const d = stops[3].d, g = group(0, stops[3].y);
    add(box(6.1, 3.1, 0.18, 0.1), M.ink, V(0, 1.35, -1.4), g);
    const { t, draw } = drawn(1220, 620, (x, w, h) => {
      x.strokeStyle = C.gold; x.lineWidth = 7; x.lineJoin = "round";
      x.beginPath(); x.moveTo(60, 330); x.lineTo(w - 60, 330); x.stroke(); // the bus
      ["AR", "PC", "DR", "AC", "IR", "TR"].forEach((n, k) => { const X = 145 + k * 186, Y = k % 2 ? 480 : 175; x.beginPath(); x.moveTo(X, 330); x.lineTo(X, Y); x.stroke(); });
      x.fillStyle = C.cream; x.font = "600 34px Rubik, Arial"; x.fillText("16-bit bus", 64, 312 + 60);
    });
    draw();
    face(t, 6.1, 3.1, V(0, 1.35, -1.3), g);
    const chips = ["AR", "PC", "DR", "AC", "IR", "TR"].map((n, k) => {
      const x = -3.05 + (145 + k * 186) / 200, y = 1.35 + (k % 2 ? -0.85 : 0.75);
      const chip = add(box(0.82, 0.62, 0.24, 0.05), mat("#0a0d14", { emissive: C.red, emissiveIntensity: 0 }), V(x, y, -1.2), g);
      const lab = drawn(200, 150, (c) => { c.fillStyle = C.cream; c.font = "700 76px Rubik, Arial"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(n, 100, 80); });
      lab.draw();
      face(lab.t, 0.8, 0.6, V(x, y, -1.07), g);
      for (const e of [-1, 1]) for (let q = 0; q < 4; q++) add(new THREE.BoxGeometry(0.1, 0.06, 0.05), M.gold, V(x + e * 0.45, y - 0.21 + q * 0.14, -1.24), g);
      return { chip, s0: lengthAt(3, x * d) };
    });
    const lamps = Array.from({ length: 16 }, (_, k) => {
      const a = -2.25 + k * 0.3, s0 = lengthAt(3, a), i = len.findIndex((l) => l >= s0);
      const m = mat("#5a1a14", { emissive: C.red, emissiveIntensity: 0, roughness: 0.3 });
      add(new THREE.SphereGeometry(0.085, 20, 14), m, V(a * d, pos[i].y - stops[3].y + 0.02, 0.5), g);
      return { m, s0 };
    });
    react.push((s) => {
      for (const l of lamps) l.m.emissiveIntensity = 2.4 * THREE.MathUtils.smoothstep(s, l.s0 - 0.05, l.s0 + 0.12);
      for (const c of chips) c.chip.material.emissiveIntensity = 0.9 * Math.max(0, 1 - Math.abs(s - c.s0) / 0.55);
    });
  }
  { // 4: the vending machine: its coil, its red display and its tray sensor.
    const d = stops[4].d, g = group(0, stops[4].y);
    const LEN = 3.9, TURNS = 6, pitch = LEN / TURNS, cr = 0.44;
    class Coil extends THREE.Curve { getPoint(t, o = V()) { const a = t * TURNS * Math.PI * 2; return o.set((t - 0.5) * LEN, cr * Math.cos(a), cr * Math.sin(a)); } }
    const coil = add(new THREE.TubeGeometry(new Coil(), 260, 0.042, 10), M.steel, V(-0.15 * d, -0.45 - R + cr + 0.05, 0), g);
    add(box(4.1, 0.12, 1.15, 0.05), M.cream, V(-0.15 * d, -0.45 - R - 0.1, 0), g);
    const seg = drawn(760, 330, (x, w, h, text) => {
      const on = { A: "abcefg", 2: "abged", Y: "fbgcd", E: "afged", S: "afgcd", " ": "", "-": "g" };
      [...text].forEach((ch, k) => {
        const X = 70 + k * 220, Y = 45, W = 150, H = 240, b = 26;
        const S = { a: [X, Y, W, b], g: [X, Y + H / 2 - b / 2, W, b], d: [X, Y + H - b, W, b], f: [X - 4, Y + 8, b, H / 2 - 12], b: [X + W - b + 4, Y + 8, b, H / 2 - 12], e: [X - 4, Y + H / 2 + 4, b, H / 2 - 12], c: [X + W - b + 4, Y + H / 2 + 4, b, H / 2 - 12] };
        for (const s in S) { x.fillStyle = on[ch].includes(s) ? "#ff4b3e" : "#2a1216"; x.beginPath(); x.roundRect(...S[s], 10); x.fill(); }
      });
    });
    add(box(3.5, 1.75, 0.3, 0.1), M.black, V(-0.1, 1.55, -1.3), g);
    face(seg.t, 3.2, 1.39, V(-0.1, 1.55, -1.14), g);
    let shown = "";
    const tray = add(box(1.25, 0.14, 1.2, 0.05), M.ink, V(2.45 * d, -1.95, 0), g);
    const eyes = [-0.62, 0.62].map((z) => add(box(0.2, 0.34, 0.12, 0.04), M.black, V(2.3 * d, -1.05, z), g));
    const beamM = new THREE.MeshBasicMaterial({ color: "#ff3b2f", transparent: true, opacity: 0.85 });
    const beam = add(new THREE.CylinderGeometry(0.022, 0.022, 1.24, 8), beamM, V(2.3 * d, -1.05, 0), g);
    beam.rotation.x = Math.PI / 2; beam.castShadow = false;
    const seen = lengthAt(4, 2.27);
    react.push((s, p) => {
      const along = THREE.MathUtils.clamp((p.x + 0.15 * d) * d, -LEN / 2, LEN / 2); // the coil turns as it pushes the ball
      coil.rotation.x = d * ((along / pitch) * Math.PI * 2);
      beamM.color.set(s > seen ? "#19c27a" : "#ff3b2f");
      const now = s < lengthsA2 ? "-- " : s > seen ? "YES" : "A2 ";
      if (now !== shown) seg.draw((shown = now));
    });
    const lengthsA2 = lengthAt(4, -2.1);
  }
  { // 5: the database: the ball hops down three stacks of discs.
    const d = stops[5].d, g = group(0, stops[5].y);
    screen(g, "assets/delivery-marketplace.jpg", 3.7, V(0.7, 1.95, -1.5));
    [[-1.6, -0.1, M.cream], [-0.05, -0.55, M.red], [1.5, -1.0, M.teal]].forEach(([a, h, m]) => {
      const st = new THREE.Group(); st.position.set(a * d, h - R, 0); g.add(st);
      for (let k = 0; k < 4; k++) {
        add(new THREE.CylinderGeometry(0.66, 0.66, 0.3, 48), k % 2 ? M.ink : m, V(0, -0.15 - k * 0.36, 0), st);
        add(new THREE.CylinderGeometry(0.6, 0.6, 0.06, 40), M.gold, V(0, -0.33 - k * 0.36, 0), st);
      }
      const peg = add(new THREE.CylinderGeometry(0.08, 0.08, 3, 12), M.ink, V(0, -1.1, -1.6), st); peg.rotation.x = Math.PI / 2;
      const s0 = lengthAt(5, a);
      react.push((s) => { st.position.y = h - R - 0.13 * knock(s, s0, 8); });
    });
  }
  { // 6: Kalemny, which is Arabic for "talk to me". The ball bounces between messages.
    const d = stops[6].d, g = group(0, stops[6].y);
    [[-1.5, -0.3, M.teal, "Hey!", 1.45], [0.15, -0.45, M.cream, "كلمني", 1.65], [1.85, -0.75, M.red, "12:41 ✓✓", 1.45]].forEach(([a, h, m, text, w], k) => {
      const b = new THREE.Group(); b.position.set(a * d, h - R, 0); g.add(b);
      add(box(w, 0.92, 0.95, 0.22), m, V(0, -0.46, 0), b);
      const tail = add(new THREE.ConeGeometry(0.24, 0.5, 4), m, V((k % 2 ? 0.4 : -0.4), -1.02, 0.1), b); tail.rotation.set(Math.PI, 0.78, k % 2 ? 0.35 : -0.35);
      const { t, draw } = drawn(420, 230, (x) => { x.fillStyle = k === 1 ? C.ink : "#fff"; x.font = `700 ${k === 2 ? 74 : 112}px Rubik, "Noto Sans Arabic", Tahoma, Arial`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(text, 210, 118); });
      draw();
      face(t, w * 0.92, w * 0.504, V(0, -0.46, 0.485), b);
      const peg = add(new THREE.CylinderGeometry(0.08, 0.08, 2.8, 12), M.ink, V(0, -0.46, -1.7), b); peg.rotation.x = Math.PI / 2;
      const s0 = lengthAt(6, a);
      react.push((s) => { const q = knock(s, s0); b.scale.set(1 + 0.08 * q, 1 - 0.2 * q, 1); });
    });
    screen(g, "assets/kalemny.jpg", 3.4, V(-0.4 * d, 2.35, -1.7));
  }
  { // 7: into the hat.
    const d = stops[7].d, g = group(1.65 * d, stops[7].y - 2.1, 0);
    const felt = mat("#1b1d2a", { roughness: 0.75, side: THREE.DoubleSide }), hat = new THREE.Group(); g.add(hat);
    const v2 = (x, y) => new THREE.Vector2(x, y);
    add(new THREE.LatheGeometry([v2(0, 0), v2(0.86, 0), v2(0.8, 0.7), v2(0.78, 1.5), v2(1.3, 1.62), v2(1.36, 1.56), v2(1.3, 1.52), v2(0.86, 1.4)], 64), felt, null, hat);
    add(new THREE.CylinderGeometry(0.805, 0.825, 0.34, 64, 1, true), mat(C.red, { side: THREE.DoubleSide }), V(0, 1.18, 0), hat);
    add(box(3.2, 0.16, 2.2), M.cream, V(0, -0.1, 0), g);
    const s0 = len[N] - 0.35;
    react.push((s) => { const q = knock(s, s0, 11, 5); hat.scale.set(1 + 0.05 * q, 1 - 0.09 * q, 1 + 0.05 * q); });
  }

  // ---- Rolling and looking
  const marks = [0, ...stops.slice(1).map((s) => len[s.at * SUB]), len[N]]; // distance for each page section, then the end
  let want = 0, s = 0, px = 0, py = 0, tx = 0, ty = 0, raf = 0, last = 0, wide = true, awake = 0;
  const look = V(0, 0, 0), spin = new THREE.Quaternion(), focus = V(), lastP = V();
  let first = true;

  function place(dist) {
    let lo = 0, hi = N;
    while (lo < hi - 1) { const m = (lo + hi) >> 1; if (len[m] <= dist) lo = m; else hi = m; }
    const k = (dist - len[lo]) / Math.max(1e-6, len[hi] - len[lo]);
    const p = pos[lo].clone().lerp(pos[hi], THREE.MathUtils.clamp(k, 0, 1));
    const move = p.clone().sub(lastP);
    if (!first && move.lengthSq() > 1e-9) { // turn as far as it rolled
      spin.setFromAxisAngle(UP.clone().cross(move.clone().normalize()).normalize(), move.length() / R);
      ball.quaternion.premultiply(spin);
    }
    first = false;
    lastP.copy(p);
    ball.position.copy(p);
    return p;
  }
  /** Where the camera looks for a distance: the stops, blended by how far the ball is between them. */
  function aim(dist) {
    let i = 0;
    while (i < stops.length - 2 && dist > marks[i + 1]) i++;
    const k = THREE.MathUtils.smootherstep(dist, marks[i], marks[i + 1]);
    const y = THREE.MathUtils.lerp(stops[i].y, stops[i + 1].y, k);
    const start = i === 0 ? 1 - k : 0;
    return { y: y - 0.1 - 1.5 * start, x: THREE.MathUtils.lerp(stops[i].d, stops[i + 1].d, k), back: 1 + 0.16 * start + 0.12 * Math.sin(k * Math.PI) };
  }
  function draw(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    const e = calm.matches ? 1 : 1 - Math.exp(-7 * dt);
    s += (want - s) * e; px += (tx - px) * e; py += (ty - py) * e;
    if (Math.abs(want - s) < 0.002) s = want;
    const p = place(s), a = aim(s);
    for (const f of react) f(s, p);
    focus.set(p.x * 0.1, a.y * 0.8 + p.y * 0.2 + (a.back > 1.13 ? 0 : 0), 0);
    const W = canvas.clientWidth, H = canvas.clientHeight, tan = Math.tan((camera.fov * rad) / 2);
    // Fit about 10 units across the free part of the screen, and 6.4 up.
    const share = wide ? 0.595 : 1, dist = Math.max(9.8 / share / (2 * tan * (W / H)), (wide ? 6.6 : 12.4) / (2 * tan)) * a.back;
    camera.position.set(focus.x + (a.x * 0.09 + px * 0.05) * dist, focus.y + (0.13 - py * 0.04) * dist, dist);
    look.copy(focus);
    camera.lookAt(look);
    // Slide the picture beside the words (right on a wide screen, up on a phone).
    camera.setViewOffset(W, H, wide ? -W * 0.2 : 0, wide ? 0 : H * 0.23, W, H);
    sun.position.set(focus.x - 5, focus.y + 9, 11);
    sun.target.position.set(focus.x, focus.y - 0.5, -1);
    gl.render(scene, camera);
    if (s !== want || Math.abs(tx - px) + Math.abs(ty - py) > 0.004 || awake-- > 0) api.wake(0);
  }
  const size = new ResizeObserver(() => {
    const W = canvas.clientWidth, H = canvas.clientHeight;
    if (!W || !H) return;
    wide = W > 860;
    gl.setPixelRatio(Math.min(devicePixelRatio, wide ? 2 : 1.75));
    gl.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    api.wake();
  });

  const api = {
    /** at: 0 is the start, 1 the first project, and so on; fractions are in between. */
    roll(at) {
      const n = marks.length - 1, k = THREE.MathUtils.clamp(at, 0, n), i = Math.min(n - 1, Math.floor(k));
      const goal = calm.matches ? Math.round(k) : i + THREE.MathUtils.lerp(k - i, THREE.MathUtils.smoothstep(k - i, 0, 1), 0.55);
      const j = Math.min(n - 1, Math.floor(goal));
      want = THREE.MathUtils.lerp(marks[j], marks[j + 1], goal - j);
      api.wake(0);
    },
    lean(x, y) { if (calm.matches) return; tx = x; ty = y; api.wake(0); },
    wake(n = 2) { awake = Math.max(awake, n); if (!raf && !document.hidden) raf = requestAnimationFrame(draw); },
  };
  document.addEventListener("visibilitychange", () => api.wake());
  size.observe(canvas);
  return api;
}
