// Builds every solid thing in the lake scene: islands, cottages, bridges, paths and planting.
// Everything that never moves goes into one mesh, so phones draw it in a single call.
//
// Directions: the camera looks from +x+z, so on screen "right" is (+x, -z) and "away" is (-x, -z).
// Places are easier to think about that way, so they are written as [right, away].
window.LakeModels = window.THREE && (() => {
  const R2 = Math.SQRT1_2;
  const ground = (right, away) => [(right - away) * R2, (-right - away) * R2];
  const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const random = (seed) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  /* ---------------------------------------------------------------- Palette */

  const rgb = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
  const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
  const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

  const ROOF = rgb('#2C4A3F'), ROOF_SEAM = rgb('#3A5C4F');
  const WOOD = rgb('#B8935F'), WOOD_DARK = rgb('#74603F'), DECK = rgb('#A88C62');
  const FRAME = rgb('#26302B'), STONE = rgb('#9C9D92'), SLAB = rgb('#BDB9A8');
  const GRASS = rgb('#8B9468'), GRASS_DEEP = rgb('#6C7D57'), EARTH = rgb('#AB9C74'), BANK = rgb('#98917A');
  const PINES = ['#4F6B50', '#456350', '#5C7355', '#517060'].map(rgb), BARK = rgb('#665640');
  const REED = rgb('#A79C62');

  /* --------------------------------------------------------- Triangle soup */

  class Soup {
    constructor() { this.p = []; this.c = []; this.place(0, 0, 0); }
    // Everything added next is turned by `yaw`, scaled, then moved here.
    place(x, y, z, yaw = 0, sx = 1, sy = sx, sz = sx) {
      this.o = [x, y, z]; this.cos = Math.cos(yaw); this.sin = Math.sin(yaw); this.s = [sx, sy, sz];
      return this;
    }
    point([x, y, z], c) {
      x *= this.s[0]; y *= this.s[1]; z *= this.s[2];
      this.p.push(this.o[0] + x * this.cos + z * this.sin, this.o[1] + y, this.o[2] - x * this.sin + z * this.cos);
      this.c.push(c[0], c[1], c[2]);
    }
    tri(a, b, c, ca, cb = ca, cc = ca) { this.point(a, ca); this.point(b, cb); this.point(c, cc); }
    quad(a, b, c, d, ca, cb = ca, cc = ca, cd = ca) { this.tri(a, b, c, ca, cb, cc); this.tri(a, c, d, ca, cc, cd); }
    hexa(v, c, lid = c) { // 8 corners: 0-3 lower ring, 4-7 upper ring, anticlockwise from above
      const f = (i, j, k, l) => this.quad(v[i], v[j], v[k], v[l], c);
      this.quad(v[4], v[5], v[6], v[7], lid); f(3, 2, 1, 0); f(0, 1, 5, 4); f(1, 2, 6, 5); f(2, 3, 7, 6); f(3, 0, 4, 7);
    }
    box(x0, y0, z0, x1, y1, z1, c, lid = c) {
      this.hexa([[x0, y0, z1], [x1, y0, z1], [x1, y0, z0], [x0, y0, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], c, lid);
    }
    // A bar from a to b; `up` picks which way its height points.
    beam(a, b, w, h, c, up = [0, 1, 0]) {
      const d = norm(sub(b, a)); let side = cross(d, up);
      side = norm(Math.hypot(...side) < 1e-4 ? [1, 0, 0] : side);
      const top = cross(side, d), k = (q, i, j) => q.map((v, n) => v + side[n] * i * w / 2 + top[n] * j * h / 2);
      this.hexa([k(a, -1, -1), k(a, 1, -1), k(b, 1, -1), k(b, -1, -1), k(a, -1, 1), k(a, 1, 1), k(b, 1, 1), k(b, -1, 1)], c);
    }
    // Kenney shape. `paint(part, height 0..1)` returns the colour.
    kit(name, paint) {
      const { parts, top } = kit(name);
      for (const [part, p] of parts) for (let i = 0; i < p.length; i += 3) this.point([p[i], p[i + 1], p[i + 2]], paint(part, p[i + 1] / top));
    }
    mesh(material) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
      g.computeVertexNormals(); // corners are not shared, so every facet stays crisp
      const m = new THREE.Mesh(g, material);
      m.matrixAutoUpdate = false;
      return m;
    }
  }
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

  const kits = {};
  const kit = (name) => kits[name] ??= (() => {
    const { step, parts } = KENNEY[name];
    let top = 0;
    const list = Object.entries(parts).map(([part, text]) => {
      const raw = new Int16Array(Uint8Array.from(atob(text), (ch) => ch.charCodeAt(0)).buffer);
      const p = Float32Array.from(raw, (v) => v * step);
      for (let i = 1; i < p.length; i += 3) top = Math.max(top, p[i]);
      return [part, p];
    });
    return { parts: list, top };
  })();

  /* --------------------------------------------------------------- Islands */

  // Shoreline: a circle pushed in and out by a few slow waves.
  const shoreAt = (isle, a) => isle.r * (1 + 0.07 * Math.sin(2 * a + isle.w[0]) + 0.05 * Math.sin(3 * a + isle.w[1]) + 0.025 * Math.sin(5 * a + isle.w[2]));
  const reach = (isle, x, z) => { // 0 at the middle, 1 at the waterline
    const dx = x - isle.x, dz = z - isle.z;
    return Math.hypot(dx, dz) / shoreAt(isle, Math.atan2(dz, dx));
  };
  const heightAt = (isle, x, z) => {
    const d = reach(isle, x, z);
    if (d > 1) return -2.6 * (d - 1) * 4;
    return 0.62 * smooth(1, 0.9, d) + 0.42 * smooth(0.93, 0.62, d) + 0.035 * Math.sin(x * 1.3 + isle.w[0]) * smooth(0.95, 0.7, d);
  };
  const shoreDistance = (isles, x, z) => Math.min(...isles.map((i) => {
    const dx = x - i.x, dz = z - i.z;
    return Math.hypot(dx, dz) - shoreAt(i, Math.atan2(dz, dx));
  }));

  function island(soup, isle, rnd) {
    const rings = [0, 0.16, 0.32, 0.46, 0.59, 0.7, 0.8, 0.88, 0.945, 1.0, 1.1], n = 46, grid = [];
    for (const [k, d] of rings.entries()) {
      const row = [];
      for (let i = 0; i < n; i++) {
        const a = ((i + (k % 2) / 2 + (rnd() - 0.5) * 0.55) / n) * Math.PI * 2;
        const dd = k && k < rings.length - 2 ? d + (rnd() - 0.5) * 0.035 : d;
        const r = shoreAt(isle, a) * dd, x = isle.x + Math.cos(a) * r, z = isle.z + Math.sin(a) * r;
        row.push([x, heightAt(isle, x, z) + (k > 1 && k < 8 && pathDistance(isle, x, z) > 1.1 && Math.hypot(x - isle.home.x, z - isle.home.z) > 3.8 ? (rnd() - 0.5) * 0.09 : 0), z]);
      }
      grid.push(row);
    }
    // Soft contact shade under trees and walls, baked into the corners.
    const shadeAt = ([x, , z]) => {
      let k = 1;
      for (const [tx, tz, tr] of isle.dark) k *= 1 - 0.42 * Math.exp(-((x - tx) ** 2 + (z - tz) ** 2) / (tr * tr));
      return k;
    };
    const face = (a, b, c) => {
      const x = (a[0] + b[0] + c[0]) / 3, z = (a[2] + b[2] + c[2]) / 3, d = reach(isle, x, z);
      let col = mix(GRASS, GRASS_DEEP, smooth(0.25, 0.8, 0.5 + 0.5 * Math.sin(x * 0.9 + isle.w[1]) * Math.cos(z * 0.8 + isle.w[2])) * 0.75);
      col = mix(col, EARTH, 0.6 * smooth(1.15, 0.35, pathDistance(isle, x, z)));
      if (d > 0.9) col = mix(BANK, STONE, rnd() * 0.6);
      else if (d > 0.84) col = mix(col, BANK, 0.45);
      col = shade(col, 0.95 + rnd() * 0.1);
      soup.tri(a, b, c, shade(col, shadeAt(a)), shade(col, shadeAt(b)), shade(col, shadeAt(c)));
    };
    soup.place(0, 0, 0);
    for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, A = grid[k], B = grid[k + 1], odd = k % 2;
      if (odd) { if (k) face(A[i], A[j], B[j]); face(A[i], B[j], B[i]); }
      else { if (k) face(A[i], A[j], B[i]); face(A[j], B[j], B[i]); }
    }
  }

  /* ----------------------------------------------------------------- Paths */

  const curve = (P, step) => { // evenly spaced points along a Catmull-Rom curve
    const q = [P[0], ...P, P[P.length - 1]], fine = [];
    for (let i = 1; i < q.length - 2; i++) for (let k = 0; k < 24; k++) {
      const t = k / 24, f = (n) => 0.5 * (2 * q[i][n] + (q[i + 1][n] - q[i - 1][n]) * t + (2 * q[i - 1][n] - 5 * q[i][n] + 4 * q[i + 1][n] - q[i + 2][n]) * t * t + (3 * q[i][n] - q[i - 1][n] - 3 * q[i + 1][n] + q[i + 2][n]) * t * t * t);
      fine.push([f(0), f(1)]);
    }
    fine.push(P[P.length - 1]);
    const out = [fine[0]]; let since = 0;
    for (let i = 1; i < fine.length; i++) {
      since += Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]);
      if (since >= step) { out.push(fine[i]); since = 0; }
    }
    return out;
  };
  const pathDistance = (isle, x, z) => {
    let d = 99;
    for (const line of isle.paths) for (const [px, pz] of line) d = Math.min(d, Math.hypot(px - x, pz - z));
    return d;
  };
  // From a bridge to the front steps, stepping around the cottage if it is in the way.
  function route(isle, [ax, az]) {
    const c = isle.home, [dx, dz] = c.door, clear = 3.5;
    const angle = (x, z) => Math.atan2(z - c.z, x - c.x);
    const from = angle(ax, az), to = angle(dx, dz);
    let turn = Math.atan2(Math.sin(to - from), Math.cos(to - from));
    const mid = [];
    for (const t of Math.abs(turn) > 1.9 ? [0.25, 0.5, 0.78] : Math.abs(turn) > 1.0 ? [0.5] : []) {
      const a = from + turn * t; mid.push([c.x + Math.cos(a) * clear, c.z + Math.sin(a) * clear]);
    }
    return curve([[ax, az], ...mid, [dx, dz]], 0.2);
  }
  function stones(soup, isle, rnd) {
    for (const line of isle.paths) for (let i = 1; i < line.length - 1; i += 2.7) {
      const [x, z] = line[Math.floor(i)], side = (Math.round(i / 2.7) % 2 ? 1 : -1) * (0.07 + rnd() * 0.07);
      const next = line[Math.min(line.length - 1, Math.floor(i) + 1)], yaw = Math.atan2(next[0] - x, next[1] - z);
      const px = x + Math.cos(yaw) * side, pz = z - Math.sin(yaw) * side, c = shade(SLAB, 0.9 + rnd() * 0.14), s = 1.3 + rnd() * 0.2;
      soup.place(px, heightAt(isle, px, pz) + 0.015, pz, yaw + (rnd() - 0.5) * 0.35, s * 1.25, 0.9, s * 0.95);
      soup.kit(['slabA', 'slabB', 'slabC'][Math.floor(rnd() * 3)], () => c);
    }
  }

  /* -------------------------------------------------------------- Cottages */

  // A cottage is one outline, [x, y] from left foot to right foot, pulled along its length.
  const OUTLINE = {
    aframe: { points: [[-2.0, 0], [-1, 1.93], [0, 3.86], [1, 1.93], [2.0, 0]], bars: [-0.72, 0, 0.72], beamAt: 1.42 },
    arch: { points: [[-1.8, 0], ...Array.from({ length: 15 }, (_, i) => { const a = Math.PI * (1 - i / 14); return [Math.cos(a) * 1.8, 0.62 + Math.sin(a) * 2.18]; }), [1.8, 0]], bars: [-1.0, -0.34, 0.34, 1.0], beamAt: 1.5 },
  };
  const LENGTH = 4.7, PORCH = 0.85;

  const outset = (pts, d) => pts.map((p, i) => { // push the outline outwards by d
    const e = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
    const m = i ? e(pts[i - 1], p) : e(p, pts[1]), n = i < pts.length - 1 ? e(p, pts[i + 1]) : m;
    const k = 1 + m[0] * n[0] + m[1] * n[1];
    return [p[0] + (m[0] + n[0]) / k * d, i && i < pts.length - 1 ? p[1] + (m[1] + n[1]) / k * d : p[1]];
  });
  const widthAt = (pts, y) => { for (let i = 1; i < pts.length; i++) if (pts[i][1] >= y) return Math.abs(lerp(pts[i - 1][0], pts[i][0], (y - pts[i - 1][1]) / (pts[i][1] - pts[i - 1][1]))); return 0; };
  const roofAt = (pts, x) => { for (let i = 1; i < pts.length; i++) if (pts[i][0] >= x && pts[i][0] > pts[i - 1][0]) return lerp(pts[i - 1][1], pts[i][1], (x - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0])); return 0; };

  function cottage(solid, glow, isle, rnd) {
    const { points: inner, bars, beamAt } = OUTLINE[isle.home.shape], { x, y, z, yaw } = isle.home;
    const front = LENGTH / 2, back = -LENGTH / 2, glass = front - PORCH, floor = 0.24, lift = (p, zz) => [p[0], p[1] + floor, zz];
    const wood = outset(inner, 0.09), skin = outset(inner, 0.2), n = inner.length;
    solid.place(x, y, z, yaw); glow.place(x, y, z, yaw);

    for (let i = 0; i < n - 1; i++) {
      const [a, b, c, d, e, f] = [skin[i], skin[i + 1], wood[i], wood[i + 1], inner[i], inner[i + 1]];
      const tone = shade(ROOF, 0.97 + rnd() * 0.06);
      solid.quad(lift(a, front), lift(b, front), lift(b, back), lift(a, back), tone);
      solid.quad(lift(c, front), lift(d, front), lift(b, front), lift(a, front), ROOF_SEAM);      // roof edge
      solid.quad(lift(e, front + 0.02), lift(f, front + 0.02), lift(d, front + 0.02), lift(c, front + 0.02), WOOD); // timber edge
      solid.quad(lift(f, front + 0.02), lift(e, front + 0.02), lift(e, glass), lift(f, glass), shade(WOOD, 1.05)); // porch lining
      solid.quad(lift(b, back), lift([0, 0], back), lift([0, 0], back), lift(a, back), WOOD_DARK);
      solid.tri(lift(b, back), lift(a, back), lift([0, 0], back), WOOD_DARK);
      // standing seams
      const seams = 12;
      for (let s = 0; s <= seams; s++) {
        const zz = lerp(back + 0.05, front - 0.05, s / seams);
        const o = outset(inner, 0.225);
        solid.beam(lift(o[i], zz), lift(o[i + 1], zz), 0.045, 0.05, ROOF_SEAM, [0, 0, 1]);
      }
    }
    if (isle.home.shape === 'aframe') solid.beam([0, skin[2][1] + floor + 0.03, back - 0.03], [0, skin[2][1] + floor + 0.03, front + 0.05], 0.26, 0.09, ROOF_SEAM);

    // Lit room behind the glass. Values above 1 are meant: they read as light, not paint.
    const deep = glass - 2.3, warm = (v, near) => { const k = 0.62 + 0.62 * Math.exp(-((v - 1.0) ** 2) / 1.6) * near; return [0.92 * k, 0.46 * k, 0.13 * k]; };
    for (let i = 0; i < n - 1; i++) {
      const a = inner[i], b = inner[i + 1], ca = warm(a[1], 0.9), cb = warm(b[1], 0.9), da = warm(a[1], 0.6), db = warm(b[1], 0.6);
      glow.quad(lift(b, glass), lift(a, glass), lift(a, deep), lift(b, deep), cb, ca, da, db);
      glow.tri(lift(a, deep), lift([0, 0], deep), lift(b, deep), warm(a[1], 1.05), warm(1, 1.05), warm(b[1], 1.05));
    }
    const w = inner[n - 1][0];
    glow.quad([-w, floor + 0.01, glass], [w, floor + 0.01, glass], [w, floor + 0.01, deep], [-w, floor + 0.01, deep], [0.36, 0.16, 0.05], [0.36, 0.16, 0.05], [0.56, 0.27, 0.085], [0.56, 0.27, 0.085]);
    const inside = (x0, y0, z0, x1, y1, z1, c) => glow.box(x0, floor + y0, glass - z1, x1, floor + y1, glass - z0, c, shade(c, 1.7));
    inside(-1.0, 0, 0.75, 0.2, 0.3, 1.3, [0.42, 0.28, 0.15]); inside(-1.0, 0.3, 1.16, 0.2, 0.62, 1.34, [0.46, 0.31, 0.17]); // sofa
    inside(0.6, 0, 0.85, 0.96, 0.4, 1.2, [0.2, 0.1, 0.04]); inside(0.68, 0.4, 0.93, 0.88, 0.72, 1.12, [1, 0.84, 0.5]);  // lamp
    inside(-0.02, 1.95, 0.95, 0.02, 2.6, 0.99, [0.2, 0.1, 0.04]); inside(-0.13, 1.72, 0.84, 0.13, 1.95, 1.1, [1, 0.84, 0.5]); // pendant

    // Glazing bars
    const bar = 0.085;
    for (let i = 0; i < n - 1; i++) { const o = outset(inner, -0.04); solid.beam(lift(o[i], glass + 0.03), lift(o[i + 1], glass + 0.03), bar, 0.1, FRAME, [0, 0, 1]); }
    for (const bx of bars) { const top = roofAt(inner, bx); solid.box(bx - bar / 2, floor, glass, bx + bar / 2, floor + top - 0.02, glass + 0.08, FRAME); }
    const bw = widthAt(inner, beamAt); solid.box(-bw, floor + beamAt, glass, bw, floor + beamAt + 0.11, glass + 0.09, FRAME);
    solid.box(-w, floor, glass, w, floor + 0.07, glass + 0.08, FRAME);

    // Deck, steps, two chairs, flue
    const edge = front + 1.35;
    solid.box(-2.2, -0.4, back - 0.1, 2.2, floor - 0.07, edge - 0.08, shade(WOOD_DARK, 0.85));
    for (let i = 0; i < 9; i++) { const z0 = lerp(glass, edge, i / 9), z1 = lerp(glass, edge, (i + 1) / 9) - 0.025; solid.box(-2.3, floor - 0.07, z0, 2.3, floor, z1, shade(DECK, 0.9 + rnd() * 0.2)); }
    solid.box(-0.6, -0.3, edge, 0.6, floor - 0.13, edge + 0.32, shade(DECK, 0.92));
    for (const [cx, turn] of [[-1.45, 0.35], [1.4, -0.3]]) {
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cz = front + 0.42;
      solid.place(x + cx * cy + cz * sy, y + floor, z - cx * sy + cz * cy, yaw + turn, 1.05);
      solid.box(-0.24, 0.17, -0.2, 0.24, 0.21, 0.26, WOOD);
      solid.hexa([[-0.24, 0.18, -0.14], [0.24, 0.18, -0.14], [0.24, 0.18, -0.19], [-0.24, 0.18, -0.19], [-0.2, 0.68, -0.34], [0.2, 0.68, -0.34], [0.2, 0.68, -0.39], [-0.2, 0.68, -0.39]], WOOD);
      for (const s of [-1, 1]) { solid.box(s * 0.27 - 0.045, 0.32, -0.26, s * 0.27 + 0.045, 0.36, 0.28, shade(WOOD, 0.92)); solid.box(s * 0.27 - 0.025, 0, 0.2, s * 0.27 + 0.025, 0.32, 0.26, WOOD_DARK); solid.box(s * 0.25 - 0.025, 0, -0.22, s * 0.25 + 0.025, 0.32, -0.16, WOOD_DARK); }
    }
    solid.place(x, y, z, yaw);
    const fx = isle.home.shape === 'aframe' ? 0.62 : 0.85, fy = roofAt(inner, fx) + floor;
    solid.box(fx - 0.09, fy - 0.1, -1.1, fx + 0.09, fy + 1.15, -0.92, FRAME); solid.box(fx - 0.14, fy + 1.15, -1.15, fx + 0.14, fy + 1.21, -0.87, FRAME);
  }

  /* --------------------------------------------------------------- Bridges */

  function bridge(soup, from, to, rnd) {
    const [a, b] = [from.landing.get(to), to.landing.get(from)], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const ya = heightAt(from, ...a) + 0.05, yb = heightAt(to, ...b) + 0.05, rise = 0.35 + len * 0.035;
    const d = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], s = [-d[1], d[0]], half = 0.62;
    const at = (t, off, up = 0) => [a[0] + d[0] * len * t + s[0] * off, lerp(ya, yb, t) + rise * Math.sin(Math.PI * t) + up, a[1] + d[1] * len * t + s[1] * off];
    soup.place(0, 0, 0);
    const boards = Math.round(len / 0.24);
    for (let i = 0; i < boards; i++) {
      const t = (i + 0.5) / boards, w = half + (rnd() - 0.5) * 0.05;
      soup.beam(at(t, -w), at(t, w), len / boards * 0.88, 0.07, shade(DECK, 0.86 + rnd() * 0.24));
    }
    const spans = Math.max(4, Math.round(len / 1.25));
    for (const off of [-half + 0.04, half - 0.04]) for (let i = 0; i <= spans; i++) {
      const t = i / spans, foot = at(t, off);
      soup.beam([foot[0], i % 2 || !i || i === spans ? foot[1] - 0.12 : -0.4, foot[2]], at(t, off, 0.62), 0.09, 0.09, WOOD_DARK, [d[0], 0, d[1]]);
      if (i < spans) {
        const u = (i + 1) / spans;
        soup.beam(at(t, off, -0.09), at(u, off, -0.09), 0.09, 0.13, WOOD_DARK);
        soup.beam(at(t, off, 0.62), at(u, off, 0.62), 0.1, 0.06, WOOD);
        soup.beam(at(t, off, 0.33), at(u, off, 0.33), 0.045, 0.045, WOOD);
      }
    }
  }

  /* -------------------------------------------------------------- Planting */

  function planTrees(isle, rnd, count) {
    const trees = [], c = isle.home;
    for (let tries = 0; tries < 1400 && trees.length < count; tries++) {
      const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * 0.88, r = shoreAt(isle, a) * d;
      const x = isle.x + Math.cos(a) * r, z = isle.z + Math.sin(a) * r;
      const right = (x - c.x - (z - c.z)) * R2, toward = (x - c.x + z - c.z) * R2;
      if (Math.hypot(x - c.x, z - c.z) < 3.0 || pathDistance(isle, x, z) < 1.0) continue;
      if (toward > -0.8 && Math.abs(right) < 3.3) continue;             // never in front of a cottage
      const low = toward > 0.4;                                        // keep the near bank open
      if (low && rnd() < 0.62) continue;
      if (trees.some((t) => Math.hypot(t.x - x, t.z - z) < (low ? 1.5 : 1.02))) continue;
      const tall = low ? 0.55 + rnd() * 0.3 : 0.82 + rnd() * 0.5;
      trees.push({ x, z, tall, kind: tall > 1.05 && rnd() < 0.4 ? 'pineTall' : ['pineA', 'pineB', 'pineC', 'pineD'][Math.floor(rnd() * 4)] });
    }
    return trees;
  }
  function plant(soup, isle, rnd) {
    for (const t of isle.trees) {
      const leaf = shade(PINES[Math.floor(rnd() * PINES.length)], 0.92 + rnd() * 0.2), y = heightAt(isle, t.x, t.z) - 0.06;
      const h = 4.1 * t.tall / kit(t.kind).top, w = 3.1 * Math.sqrt(t.tall) * (t.kind === 'pineTall' ? 1.1 : 1);
      soup.place(t.x, y, t.z, rnd() * 6.28, w, h, w);
      soup.kit(t.kind, (part, v) => part === 'wood' ? BARK : shade(leaf, 0.72 + 0.5 * v)); // darker towards the ground
    }
    // Boulders sit in small groups along the waterline
    for (let g = 0; g < 9; g++) {
      const a0 = (g + rnd() * 0.7) / 9 * Math.PI * 2;
      for (let k = 0, m = 2 + Math.floor(rnd() * 3); k < m; k++) {
        const a = a0 + (rnd() - 0.5) * 0.28, r = shoreAt(isle, a) * (0.93 + rnd() * 0.09), x = isle.x + Math.cos(a) * r, z = isle.z + Math.sin(a) * r;
        if (pathDistance(isle, x, z) < 1.1) continue;
        const s = k ? 0.55 + rnd() * 0.6 : 1.1 + rnd() * 0.9, c = shade(STONE, 0.8 + rnd() * 0.25);
        soup.place(x, Math.max(-0.08, heightAt(isle, x, z) - 0.12), z, rnd() * 6.28, s, s * (0.9 + rnd() * 0.5), s);
        soup.kit(['stoneA', 'stoneB', 'stoneC', 'stoneD', 'stoneE'][Math.floor(rnd() * 5)], (_, v) => shade(c, 0.8 + 0.25 * v));
      }
    }
    for (let i = 0; i < 11; i++) {
      const a = rnd() * 6.28, r = shoreAt(isle, a) * (0.8 + rnd() * 0.17), x = isle.x + Math.cos(a) * r, z = isle.z + Math.sin(a) * r;
      if (pathDistance(isle, x, z) < 0.9) continue;
      const s = 1.5 + rnd() * 1.1, c = shade(mix(REED, GRASS, rnd() * 0.7), 0.85 + rnd() * 0.25);
      soup.place(x, heightAt(isle, x, z) - 0.03, z, rnd() * 6.28, s, s * 1.15, s).kit('grass', (_, v) => shade(c, 0.6 + 0.5 * v));
    }
  }
  function lanterns(solid, glow, isle) {
    for (const line of isle.paths) for (let i = 4; i < line.length - 3; i += 11) {
      const [x, z] = line[i], [nx, nz] = line[i + 1], l = Math.hypot(nx - x, nz - z), side = i % 2 ? 0.62 : -0.62;
      const px = x - (nz - z) / l * side, pz = z + (nx - x) / l * side, y = heightAt(isle, px, pz);
      if (Math.hypot(px - isle.home.x, pz - isle.home.z) < 4.4) continue;
      solid.place(px, y, pz); solid.box(-0.055, -0.1, -0.055, 0.055, 0.5, 0.055, FRAME); solid.box(-0.075, 0.68, -0.075, 0.075, 0.72, 0.075, FRAME);
      glow.place(px, y, pz); glow.box(-0.05, 0.5, -0.05, 0.05, 0.68, 0.05, [1, 0.66, 0.26]);
    }
  }

  /* ----------------------------------------------------------- Whole scene */

  const PLACES = {
    wide: { gaming: [-12.6, -2.2], fintech: [0.2, 6.6], ecommerce: [13, -3.2] },
    tall: { gaming: [-2.3, 16.6], fintech: [2.4, 0], ecommerce: [-2.3, -16.8] },
  };
  const COTTAGES = {
    gaming: { shape: 'aframe', r: 6.1, w: [0.4, 2.1, 4.0], facing: 24, seed: 11 },
    fintech: { shape: 'arch', r: 6.5, w: [2.6, 0.7, 1.3], facing: 34, seed: 23 },
    ecommerce: { shape: 'aframe', r: 6.3, w: [4.4, 3.6, 0.2], facing: 12, seed: 37 },
  };

  function build(layout) {
    const solid = new Soup(), lights = new Soup(), isles = [];
    for (const [id, spec] of Object.entries(COTTAGES)) {
      const [x, z] = ground(...PLACES[layout][id]), a = spec.facing * Math.PI / 180, dir = [Math.cos(a), Math.sin(a)];
      const isle = { id, x, z, r: spec.r, w: spec.w, landing: new Map(), paths: [], dark: [], rnd: random(spec.seed), glow: new Soup() };
      const hx = x - dir[0] * 0.95, hz = z - dir[1] * 0.95, out = LENGTH / 2 + 2.25;
      isle.home = { shape: spec.shape, x: hx, z: hz, y: heightAt(isle, hx, hz) + 0.14, yaw: Math.PI / 2 - a, dir, door: [hx + dir[0] * out, hz + dir[1] * out] };
      isle.top = isle.home.y + OUTLINE[spec.shape].points.reduce((m, p) => Math.max(m, p[1]), 0) + 0.45;
      isles.push(isle);
    }
    const links = [[isles[0], isles[1]], [isles[1], isles[2]]];
    for (const [a, b] of links) for (const [p, q] of [[a, b], [b, a]]) {
      const ang = Math.atan2(q.z - p.z, q.x - p.x), r = shoreAt(p, ang) * 0.86, at = [p.x + Math.cos(ang) * r, p.z + Math.sin(ang) * r];
      p.landing.set(q, at); p.paths.push(route(p, at));
    }
    for (const isle of isles) {
      const { rnd, home } = isle;
      isle.trees = planTrees(isle, rnd, 24);
      isle.dark = [...isle.trees.map((t) => [t.x, t.z, 0.85 * Math.sqrt(t.tall)]), ...[-1.4, 0, 1.4].map((k) => [home.x + home.dir[0] * k, home.z + home.dir[1] * k, 2.3])];
      island(solid, isle, rnd); stones(solid, isle, rnd); cottage(solid, isle.glow, isle, rnd); plant(solid, isle, rnd); lanterns(solid, lights, isle);
    }
    for (const [a, b] of links) bridge(solid, a, b, random(5));

    // A canoe tied up by the first island
    const g = isles[0], [cr, ca] = [3.4, -6.5], [ox, oz] = ground(cr, ca);
    solid.place(g.x + ox, -0.07, g.z + oz, 0.35, 2.5).kit('canoe', (part) => part === 'wood' ? WOOD : shade(WOOD_DARK, 0.9));

    return { solid, lights, isles, shoreDistance: (x, z) => shoreDistance(isles, x, z), triangles: solid.p.length / 9 };
  }

  return { build, smooth, random };
})();
