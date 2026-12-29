// Vanshika, once on each front deck: in virtual reality, with a wallet, and with shopping bags.
// All three are one mesh, drawn in a single call. Each has a small skeleton of joints that the
// graphics card applies, so moving them costs next to nothing.
window.LakePeople = window.THREE && ((world, { layout }) => {
  const { Soup, rgb, shade, mix, random, smooth } = LakeModels, tau = Math.PI * 2;

  // How she looks. Change a colour here and it changes on all three.
  const LOOK = Object.fromEntries(Object.entries({
    hair: '#131114', shine: '#2C282E', skin: '#BD7F50', blush: '#CC6A50', lips: '#7E3029', eyes: '#2A1A16', whites: '#FBF7F2',
    hoodie: '#D9557B', cuffs: '#B8406A', cord: '#F6E9DC', jeans: '#3F66A6', turnups: '#7F9CC6', shoes: '#F4EFE8',
  }).map(([name, hex]) => [name, rgb(hex)]));

  // Where she is on each deck: sideways and forwards from the middle of the cottage, and how far she
  // turns from the cottage's front (0) towards the viewer (1). On phones the name tag of the next
  // cottage comes close, so she takes the side of the deck away from it.
  const phone = layout === 'tall';
  const PLACES = {
    gaming: { at: [phone ? -0.62 : 0.5, 3.05], turn: 0.55, pose: 'vr' },
    fintech: { at: [phone ? 0.62 : -0.72, 3.05], turn: 0.9, pose: 'wallet' },
    ecommerce: { at: [-0.26, 3.08], turn: 0.75, pose: 'shop' },
  };
  const SIZE = 1.12;
  const LOOP = 3.6; // seconds. Each starts a third of a loop after the one before, so they never move in step.

  /* ----------------------------------------------------------------- Joints */

  const FIXED = 0, TORSO = 1, HEAD = 2, EYES = 3, LEFT = 4, LEFT_FORE = 5, RIGHT = 6, RIGHT_FORE = 7, PROP = 8, JOINTS = 11;
  const V = (p) => new THREE.Vector3(...p), ONE = new THREE.Vector3(1, 1, 1);
  const joints = Array.from({ length: JOINTS * world.isles.length }, () => new THREE.Matrix4());

  // Like Soup, but every corner also remembers its joint, and parts can be tilted while being built.
  class Body extends Soup {
    constructor() { super(); this.joint = FIXED; this.which = []; this.warp = null; }
    point(p, c) { super.point(this.warp ? this.warp(p) : p, c); this.which.push(this.base + this.joint); }
  }
  // Turns points about `pivot` by [x, y, z] angles, then moves them.
  const tilt = (pivot, angles, move = [0, 0, 0]) => {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...angles)), o = V(pivot), m = V(move), v = new THREE.Vector3();
    return (p) => v.set(...p).sub(o).applyQuaternion(q).add(o).add(m).toArray();
  };

  /* ----------------------------------------------------------- Shape of her */

  const even = () => 0.54; // no unevenness in a clump
  const power = (v, k) => Math.sign(v) * Math.abs(v) ** k;
  // Stacked rings [height, half width, half depth, forwards], joined into a rounded shape.
  const corner = ([y, rx, rz, z = 0], a) => [power(Math.sin(a), 0.84) * rx, y, z + power(Math.cos(a), 0.84) * rz];
  function lathe(s, rings, sides, paint) {
    const at = (r, i) => corner(r, (i + 0.5) / sides * tau);
    for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < sides; i++) s.quad(at(rings[r], i), at(rings[r], i + 1), at(rings[r + 1], i + 1), at(rings[r + 1], i), paint(r, i));
  }

  const NECK = [0, 1.02, 0], CENTRE = 1.27; // height of the middle of her head
  const SKULL = [[-0.262, 0.03, 0.03, 0.03], [-0.25, 0.1, 0.09, 0.025], [-0.2, 0.17, 0.165, 0.015], [-0.1, 0.222, 0.21], [0.03, 0.236, 0.222], [0.14, 0.222, 0.21], [0.22, 0.15, 0.15], [0.25, 0.03, 0.03]].map(([y, ...r]) => [y + CENTRE, ...r]);
  function faceAt(x, y) { // how far forward her face is at that spot
    const r = SKULL.findIndex((ring) => ring[0] > y), [a, b] = [SKULL[r - 1], SKULL[r]], t = (y - a[0]) / (b[0] - a[0]);
    const ring = a.map((v, i) => i ? (v || 0) + ((b[i] || 0) - (v || 0)) * t : y), [p, q] = [1, 3].map((i) => corner(ring, i / 24 * tau));
    const k = Math.abs(x) <= p[0] ? 0 : Math.min(1, (Math.abs(x) - p[0]) / (q[0] - p[0]));
    return p[2] + (q[2] - p[2]) * k;
  }

  // The hair's outline from crown to shoulders: [how far out, height from the middle of her head]
  const HAIR = [[0, 0.292], [0.13, 0.284], [0.215, 0.225], [0.258, 0.12], [0.272, 0], [0.276, -0.12], [0.27, -0.24], [0.246, -0.335]];

  // A slim virtual reality headset with a strap around and over her hair
  const SHELL = rgb('#F3F1EE'), GLASS = rgb('#20242D'), LIGHT = rgb('#3FD8F0');
  function visor(s) {
    const y = CENTRE, ring = (z, x, lo, hi) => [[-x, y + lo, z], [x, y + lo, z], [x, y + hi, z], [-x, y + hi, z]];
    const wrap = (a, b, c) => { for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; s.quad(a[i], a[j], b[j], b[i], c); } };
    const [foam, back, front, glass] = [ring(0.12, 0.175, -0.088, 0.084), ring(0.215, 0.19, -0.092, 0.09), ring(0.29, 0.162, -0.056, 0.07), ring(0.295, 0.14, -0.042, 0.056)];
    wrap(foam, back, shade(GLASS, 1.3)); wrap(back, front, SHELL); wrap(front, glass, shade(SHELL, 0.7)); s.quad(...glass, GLASS);
    for (const x of [-0.08, 0.08]) s.clump(x, y + 0.007, 0.296, 0.017, 0.022, 0.006, shade(GLASS, 3.2), even);
    s.box(-0.022, y + 0.001, 0.294, 0.022, y + 0.014, 0.3, LIGHT);
    const strap = (a, h) => { const back = smooth(1.4, 2.6, Math.abs(a > Math.PI ? a - tau : a)) * 0.02; return corner([y + h, 0.29, 0.282, 0.004 - back], a); };
    const turns = Array.from({ length: 15 }, (_, i) => 1.0 + i / 14 * (tau - 2));
    for (let i = 0; i < 14; i++) s.quad(strap(turns[i], -0.036), strap(turns[i + 1], -0.036), strap(turns[i + 1], 0.026), strap(turns[i], 0.026), shade(SHELL, 0.86));
    for (const k of [-1, 1]) { const a = strap(k > 0 ? 1.0 : tau - 1.0, -0.036), b = strap(k > 0 ? 1.0 : tau - 1.0, 0.026); s.quad([k * 0.172, y - 0.036, 0.2], a, b, [k * 0.172, y + 0.026, 0.2], shade(SHELL, 0.86)); }
    const over = [[0.08, 0.235], [0.14, 0.278], [0.24, 0.238], [0.301, 0.14], [0.312, 0], [0.3, -0.15], [0.238, -0.246], [0.12, -0.294], [0.02, -0.312]];
    for (let i = 0; i < over.length - 1; i++) { const [h, z] = over[i], [n, m] = over[i + 1]; s.quad([-0.026, y + h, z], [0.026, y + h, z], [0.026, y + n, m], [-0.026, y + n, m], shade(SHELL, 0.92)); }
  }

  function head(s, mood, headset) {
    s.joint = HEAD;
    lathe(s, [[0.95, 0.075, 0.07], [1.06, 0.07, 0.066]], 8, () => shade(LOOK.skin, 0.82));
    lathe(s, SKULL, 12, (r, i) => r > 4 || (i > 1 && i < 9) ? LOOK.hair : shade(LOOK.skin, 0.94 + r * 0.02)); // dark where her hair covers it
    const on = (x, y, out = 0) => [x, y + CENTRE, faceAt(x, y + CENTRE) + out];
    if (headset) visor(s);
    else for (const k of [-1, 1]) {
      const eye = (y, out) => on(k * 0.092, y, out);
      s.clump(...eye(-0.018, -0.003), 0.043, 0.05, 0.013, LOOK.whites, even);
      s.joint = EYES; // these move when she looks around
      s.clump(...eye(-0.018, 0.0075), 0.0245, 0.035, 0.011, LOOK.eyes, even);
      s.clump(...eye(-0.004, 0.0185).map((v, i) => i ? v : v + 0.008), 0.008, 0.01, 0.005, [1, 1, 1], even);
      s.joint = HEAD;
      const lash = [[0.047, 0.019], [0.073, 0.036], [0.108, 0.028], [0.137, -0.009]].map(([x, y]) => on(k * x, y, 0.009));
      for (let i = 0; i < 3; i++) s.beam(lash[i], lash[i + 1], 0.009, 0.016, LOOK.hair, [0, 0, 1]);
      const brow = [[0.064, 0.09], [0.097, 0.089], [0.13, 0.052]].map(([x, y]) => on(k * x, y, 0.006)); // seen from above, the outer ends look higher
      for (let i = 0; i < 2; i++) s.beam(brow[i], brow[i + 1], 0.01, 0.01, LOOK.hair, [0, 0, 1]);
    }
    for (const k of [-1, 1]) s.clump(...on(k * 0.138, -0.092, -0.004), 0.034, 0.02, 0.01, mix(LOOK.skin, LOOK.blush, 0.6), even);
    s.clump(...on(0, -0.062, 0.004), 0.017, 0.015, 0.018, shade(LOOK.skin, 1.04), even);
    const smile = [[-0.05, -0.112], [-0.026, -0.132], [0, -0.138], [0.026, -0.132], [0.05, -0.112]].map(([x, y]) => on(x, y, mood === 'laugh' ? 0.024 : 0.012));
    if (mood === 'laugh') for (let i = 1; i < 4; i++) s.tri(smile[0], ...[smile[i], smile[i + 1]].map(([x, y, z]) => [x * 1.1, y - 0.034, z]), LOOK.lips);
    else for (let i = 0; i < 4; i++) s.beam(smile[i], smile[i + 1], 0.012, 0.01, LOOK.lips, [0, 0, 1]);

    // Hair: one sheet from the crown down to the shoulders, cut short over the forehead with a side parting.
    const COLUMNS = 22, ROWS = 8, fall = HAIR;
    const strand = (i, j) => {
      const a = (i + 0.5) / COLUMNS * tau, turn = Math.abs(a > Math.PI ? a - tau : a), side = a > Math.PI ? -1 : 1;
      const fringe = side < 0 ? 0.44 - 0.07 * smooth(0.25, 0.9, turn) : 0.36 + 0.1 * smooth(0, 0.35, turn) * (1 - smooth(0.4, 0.95, turn));
      const length = fringe + (1 - fringe) * smooth(0.78, 1.02, turn) - (i % 2 ? 0.022 : 0) * smooth(1, 1.2, turn);
      const t = j / (ROWS - 1) * length * (fall.length - 1), n = Math.min(fall.length - 2, Math.floor(t)), f = t - n;
      const r = fall[n][0] + (fall[n + 1][0] - fall[n][0]) * f, y = fall[n][1] + (fall[n + 1][1] - fall[n][1]) * f;
      const back = smooth(1.4, 2.6, turn) * 0.02;
      return corner([CENTRE + y, r, r * 0.97, 0.004 - back], a);
    };
    for (let i = 0; i < COLUMNS; i++) for (let j = 0; j < ROWS - 1; j++) {
      const gloss = j === 2 ? 0.75 : j === 1 || j === 3 ? 0.35 : 0, tone = shade(mix(LOOK.hair, LOOK.shine, gloss), 0.9 + (i * 7 % 5) * 0.05);
      s.quad(strand(i, j + 1), strand(i + 1, j + 1), strand(i + 1, j), strand(i, j), tone);
    }
  }

  function torso(s) {
    s.joint = TORSO;
    lathe(s, [[0.47, 0.11, 0.09], [0.475, 0.19, 0.145], [0.535, 0.2, 0.15], [0.54, 0.212, 0.16], [0.7, 0.208, 0.16], [0.86, 0.196, 0.146], [0.95, 0.155, 0.12], [1.0, 0.085, 0.08]], 12, (r) => r < 2 ? LOOK.cuffs : shade(LOOK.hoodie, 0.95 + r * 0.015));
    s.hexa([[-0.12, 0.56, 0.172], [0.12, 0.56, 0.172], [0.12, 0.56, 0.1], [-0.12, 0.56, 0.1], [-0.075, 0.7, 0.172], [0.075, 0.7, 0.172], [0.075, 0.7, 0.1], [-0.075, 0.7, 0.1]], shade(LOOK.hoodie, 0.86)); // front pocket
    s.clump(0, 0.985, -0.1, 0.19, 0.085, 0.12, shade(LOOK.hoodie, 0.9), even);                                       // hood
    for (const k of [-1, 1]) s.beam([k * 0.045, 0.955, 0.118], [k * 0.05, 0.82, 0.16], 0.014, 0.014, LOOK.cord, [0, 0, 1]);
  }

  // An arm from shoulder to elbow to hand. Whatever it holds is fixed to the fist.
  const fist = ({ E, H }) => E.map((v, i) => v + (H[i] - v) * 1.08);
  function arm(s, { S, E, H }, upper, fore, closed) {
    const along = (t) => E.map((v, i) => v + (H[i] - v) * t);
    s.joint = upper;
    s.clump(...S, 0.084, 0.08, 0.084, LOOK.hoodie, even);
    s.limb(S, E, 0.08, 0.068, LOOK.hoodie, 7);
    s.joint = fore;
    s.clump(...E, 0.07, 0.07, 0.07, LOOK.hoodie, even);
    s.limb(E, along(0.7), 0.068, 0.06, LOOK.hoodie, 7);
    s.limb(along(0.66), along(0.82), 0.066, 0.064, LOOK.cuffs, 7);
    s.limb(along(0.8), along(1), 0.042, 0.05, LOOK.skin, 6);
    if (closed) { s.clump(...fist({ E, H }), 0.058, 0.056, 0.056, LOOK.skin, even); return; }
    // An open hand in line with the arm, thumb towards her middle
    const tip = along(1.42), thumb = [Math.sign(-H[0]) * 0.055, 0.02, 0.012], palm = along(1.08);
    s.limb(along(1), palm, 0.05, 0.056, LOOK.skin, 7); s.limb(palm, tip, 0.056, 0.038, LOOK.skin, 7); s.clump(...tip, 0.038, 0.038, 0.034, LOOK.skin, even);
    s.limb(palm, palm.map((v, i) => v + thumb[i] * 1.5), 0.024, 0.017, LOOK.skin, 5);
  }

  function legs(s) {
    s.joint = FIXED;
    for (const k of [-1, 1]) {
      const hip = [k * 0.098, 0.52, 0], knee = [k * 0.105, 0.3, 0.012], [x, y, z] = [k * 0.112, 0.075, 0], low = [k * 0.111, 0.107, 0.002], w = 0.068;
      s.limb(hip, knee, 0.098, 0.084, LOOK.jeans, 7); s.limb(knee, low, 0.084, 0.072, LOOK.jeans, 7); s.limb(low, [x, y, z], 0.08, 0.08, LOOK.turnups, 7);
      s.hexa([[x - w, 0, z + 0.17], [x + w, 0, z + 0.17], [x + w, 0, z - 0.08], [x - w, 0, z - 0.08], [x - w * 0.7, y - 0.035, z + 0.15], [x + w * 0.7, y - 0.035, z + 0.15], [x + w * 0.8, y + 0.02, z - 0.07], [x - w * 0.8, y + 0.02, z - 0.07]], LOOK.shoes);
    }
  }

  /* --------------------------------------------------- What she is holding */

  function controller(s, joint, [x, y, z], side) { // grip, buttons and a tracking ring
    s.joint = joint;
    s.limb([x, y - 0.075, z - 0.02], [x, y + 0.055, z + 0.022], 0.026, 0.028, GLASS, 6);
    s.clump(x, y + 0.075, z + 0.035, 0.042, 0.028, 0.046, SHELL, even);
    s.box(x - 0.012, y + 0.098, z + 0.025, x + 0.012, y + 0.108, z + 0.05, side > 0 ? LIGHT : rgb('#F2644B'));
    const ring = (i) => { const a = i / 10 * tau; return [x + Math.cos(a) * 0.078, y + 0.085 + Math.sin(a) * 0.045, z + 0.075 + Math.sin(a) * -0.062]; };
    for (let i = 0; i < 10; i++) s.beam(ring(i), ring(i + 1), 0.022, 0.022, SHELL, [0, 0.8, 0.6]);
  }

  const COINS = [[0.42, 0.98, 0.32], [0.56, 1.23, 0.22], [0.43, 1.5, 0.18]];
  function wallet(s) {
    const at = [0.13, 0.87, 0.33], lean = tilt(at, [-0.3, 0.1, 0.08]), [x, y, z] = at;
    const leather = rgb('#7B4A2D');
    s.joint = LEFT_FORE; s.warp = lean;
    s.box(x - 0.13, y - 0.02, z - 0.012, x + 0.1, y + 0.135, z + 0.0, rgb('#8FB98A'));                      // a note
    s.box(x - 0.06, y, z + 0.004, x + 0.12, y + 0.112, z + 0.014, rgb('#F3E3C8'));                        // a card
    s.box(x - 0.15, y - 0.1, z - 0.032, x + 0.15, y + 0.075, z - 0.014, shade(leather, 0.8));             // back
    s.box(x - 0.15, y - 0.1, z + 0.016, x + 0.15, y + 0.06, z + 0.036, leather);                          // front
    s.box(x + 0.05, y - 0.045, z + 0.036, x + 0.15, y + 0.01, z + 0.046, shade(leather, 1.35)); s.box(x + 0.068, y - 0.03, z + 0.046, x + 0.095, y - 0.004, z + 0.053, rgb('#F2C14B'));
    COINS.forEach(([cx, cy, cz], n) => {
      s.joint = PROP + n;
      const r = 0.12, t = 0.02, gold = [0.72, 0.32, 0.0], rim = (k, d, f) => { const a = k / 10 * tau; return [cx + Math.cos(a) * r * f, cy + Math.sin(a) * r * f, cz + d]; };
      const edge = [0.34, 0.1, 0.0], face = tilt([cx, cy, cz], [-0.35, 0.35 - n * 0.35, 0]);
      s.warp = face;
      for (let k = 0; k < 10; k++) {
        s.quad(rim(k, -t, 1), rim(k + 1, -t, 1), rim(k + 1, t, 1), rim(k, t, 1), edge);
        for (const d of [-1, 1]) { s.quad(...(d > 0 ? [0, 1, 2, 3] : [3, 2, 1, 0]).map((q) => [rim(k, d * t, 0.74), rim(k, d * t, 1), rim(k + 1, d * t, 1), rim(k + 1, d * t, 0.74)][q]), edge); s.tri(...(d > 0 ? [0, 1, 2] : [0, 2, 1]).map((q) => [[cx, cy, cz + d * t], rim(k, d * t, 0.74), rim(k + 1, d * t, 0.74)][q]), gold); }
      }
      s.warp = null;
    });
  }

  // A shopping bag. Its handles meet in the fist at `grip`; the bag itself hangs `across` and `forward` of it.
  function bag(s, joint, grip, across, forward, w, h, d, colour, label) {
    s.joint = joint;
    const x = grip[0] + across, z = grip[2] + forward, top = grip[1] - 0.15, foot = top - h, a = w / 2, b = d / 2, n = 0.86;
    s.hexa([[x - a * n, foot, z + b * n], [x + a * n, foot, z + b * n], [x + a * n, foot, z - b * n], [x - a * n, foot, z - b * n], [x - a, top, z + b], [x + a, top, z + b], [x + a, top, z - b], [x - a, top, z - b]], colour, shade(colour, 0.6));
    s.quad([x - a * 0.5, foot + h * 0.3, z + b + 0.004], [x + a * 0.5, foot + h * 0.3, z + b + 0.004], [x + a * 0.5, foot + h * 0.68, z + b + 0.004], [x - a * 0.5, foot + h * 0.68, z + b + 0.004], label);
    s.clump(x, top, z, a * 0.62, 0.045, b * 0.62, rgb('#FFF6EA'), even);
    for (const f of [-1, 1]) for (const k of [-1, 1]) s.beam([x + k * a * 0.55, top, z + f * b * 0.85], [grip[0] + k * 0.022, grip[1] + 0.005, grip[2] + f * 0.012], 0.015, 0.015, shade(colour, 0.7), [0, 0, 1]);
  }

  /* ------------------------------------------------------------------ Poses */

  // Each arm at rest: shoulder, elbow, hand. `loop` says where the hands go from there, `f` running once round
  // (0 to 2 pi) every loop. `gaze` is how far she may turn towards the cursor: head sideways, head up and down, eyes.
  const { sin, cos } = Math;
  const POSES = {
    vr: {
      mood: 'laugh', headset: true, nod: -0.2, gaze: [0.36, 0.16, 0],
      left: { S: [0.2, 0.9, 0], E: [0.345, 0.72, 0.09], H: [0.25, 0.83, 0.29] }, right: { S: [-0.2, 0.9, 0], E: [-0.36, 0.76, 0.09], H: [-0.32, 0.95, 0.27] },
      hold(s) { controller(s, LEFT_FORE, fist(this.left), 1); controller(s, RIGHT_FORE, fist(this.right), -1); },
      loop: (f) => ({ left: [0.045 * cos(f), -0.05 * sin(f + 1.1), -0.075 * sin(f)], right: [-0.05 * cos(f), 0.06 * sin(f + 1.1), 0.075 * sin(f)], turn: 0.13 * sin(f - 0.5) }),
      wave: [[-0.8, 0.42, 0.36], [-0.2, 1, 0.2], 0.42],
    },
    wallet: {
      mood: 'smile', nod: -0.12, gaze: [0.13, 0.07, 1],
      left: { S: [0.2, 0.9, 0], E: [0.33, 0.71, 0.08], H: [0.24, 0.79, 0.29] }, right: { S: [-0.2, 0.9, 0], E: [-0.31, 0.7, -0.02], H: [-0.29, 0.49, 0.05] }, open: true,
      hold: wallet,
      loop: (f) => { const lift = (1 - cos(f)) / 2; return { left: [0, 0.09 * lift, 0.012 * lift], right: [0, 0, 0.012 * sin(f)], turn: 0.03 * sin(f) }; },
      wave: [[-0.8, 0.42, 0.36], [-0.2, 1, 0.2], 0.42],
    },
    shop: {
      mood: 'smile', nod: -0.12, gaze: [0.13, 0.07, 1],
      left: { S: [0.2, 0.9, 0], E: [0.305, 0.7, -0.01], H: [0.345, 0.5, 0.06] }, right: { S: [-0.2, 0.9, 0], E: [-0.305, 0.7, -0.01], H: [-0.345, 0.5, 0.06] },
      hold(s) {
        bag(s, PROP, fist(this.left), -0.035, 0.085, 0.27, 0.25, 0.13, rgb('#2F9C95'), rgb('#F6E9DC'));
        bag(s, PROP + 1, fist(this.left), 0.085, -0.07, 0.21, 0.2, 0.11, rgb('#F2A71F'), rgb('#FFF6EA'));
        bag(s, PROP + 2, fist(this.right), -0.03, 0.02, 0.24, 0.24, 0.13, rgb('#FBF0E2'), rgb('#D9557B'));
      },
      loop: (f) => ({ left: [0.02 * sin(f), 0.012 * (1 - cos(2 * f)), 0.085 * sin(f)], right: [0.02 * sin(f), 0.012 * (1 - cos(2 * f)), -0.085 * sin(f)], turn: -0.03 * sin(f) }),
      wave: [[-0.7, 0.35, 0.55], [-0.35, 1, 0.3], 0.16], // slower and smaller, with a bag in that hand
    },
  };

  const body = new Body();
  const people = world.isles.map((isle, n) => {
    const place = PLACES[isle.id], pose = POSES[place.pose];
    const [x, y, z] = isle.deck(...place.at), yaw = isle.home.yaw + (Math.PI / 4 - isle.home.yaw) * place.turn;
    body.place(x, y, z, yaw, SIZE); body.base = n * JOINTS;
    body.warp = null; legs(body); torso(body);
    arm(body, pose.left, LEFT, LEFT_FORE, true); arm(body, pose.right, RIGHT, RIGHT_FORE, !pose.open); pose.hold(body);
    body.warp = tilt(NECK, [pose.nod, 0, 0]); head(body, pose.mood, pose.headset);

    const root = new THREE.Matrix4().compose(V([x, y, z]), new THREE.Quaternion().setFromAxisAngle(V([0, 1, 0]), yaw), V([SIZE, SIZE, SIZE]));
    const limb = ({ S, E, H }, joint) => {
      const [s, e, h] = [S, E, H].map(V), u = e.clone().sub(s), f = h.clone().sub(e);
      return { joint, S: s, E: e, H: h, long: [u.length(), f.length()], rest: [u.clone().normalize(), f.clone().normalize()], out: u, upper: new THREE.Vector3(), fore: new THREE.Vector3(), elbow: new THREE.Vector3(), fist: new THREE.Vector3(), step: new THREE.Vector3(), grip: V(fist({ E, H })) };
    };
    return {
      isle, pose, root, back: root.clone().invert(), at: [x, y, z], tall: 1.58 * SIZE, wide: 0.5 * SIZE, eyes: CENTRE * SIZE, base: n * JOINTS, start: n * LOOP / 3,
      left: limb(pose.left, LEFT), right: limb(pose.right, RIGHT), raised: pose.wave.slice(0, 2).map((p) => V(p).normalize()), flag: new THREE.Vector3(),
      facing: Math.PI / 4 - yaw, wave: 0, beat: 0, wait: 0, wavesFor: 0, hovered: false,
      watching: false, aim: [0, 0], gaze: [0, 0, 0, 0, 0], pace: [0, 0, 0, 0, 0], // see `follow` below
    };
  });

  // Light thrown back up by the deck, so her face and clothes keep their colours when the lamps are behind her.
  const fill = { value: new THREE.Color() }, DAY = new THREE.Color(0.14, 0.11, 0.09), DUSK = new THREE.Color(0.66, 0.46, 0.36);
  const matte = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  matte.onBeforeCompile = (s) => {
    s.uniforms.joints = { value: joints }; s.uniforms.fill = fill;
    s.fragmentShader = 'uniform vec3 fill;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * fill;');
    s.vertexShader = `attribute float joint; uniform mat4 joints[${joints.length}];\n` + s.vertexShader
      .replace('#include <beginnormal_vertex>', 'mat4 J = joints[int(joint + .5)]; vec3 objectNormal = normalize(mat3(J) * normal);')
      .replace('#include <begin_vertex>', 'vec3 transformed = (J * vec4(position, 1.)).xyz;');
  };
  const mesh = body.mesh(matte);
  mesh.geometry.setAttribute('joint', new THREE.Float32BufferAttribute(body.which, 1));
  mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; // her shadow is drawn once, at rest

  // A soft dark patch where she touches the deck or the ground
  const patch = { p: [], c: [] };
  const blot = (x, y, z, rx, rz, yaw, dark) => {
    for (let i = 0; i < 14; i++) for (const [k, r] of [[0, 0], [i, 1], [i + 1, 1]]) {
      const t = k / 14 * tau, m = Math.sin(t) * rx * r, n = Math.cos(t) * rz * r;
      patch.p.push(x + m * Math.cos(yaw) + n * Math.sin(yaw), y, z - m * Math.sin(yaw) + n * Math.cos(yaw)); patch.c.push(0.07, 0.038, 0.024, r ? 0 : dark);
    }
  };
  for (const { at: [x, y, z], isle } of people) blot(x, y + 0.012, z, 0.42, 0.32, isle.home.yaw, 0.72);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(patch.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(patch.c, 4));
  const feet = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }));
  const group = new THREE.Group(); group.add(mesh, feet);

  /* ----------------------------------------------------------------- Moving */

  const q = new THREE.Quaternion(), e = new THREE.Euler(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3();
  const ORIGIN = new THREE.Vector3(), NECK_AT = V(NECK);
  // A joint that turns about `from` and ends up at `to`.
  function pivot(out, parent, turn, from, to = from) {
    c.copy(from).applyQuaternion(turn).negate().add(to);
    out.compose(c, turn, ONE);
    if (parent) out.premultiply(parent);
    return out;
  }
  const spin = (x, y, z) => q.setFromEuler(e.set(x, y, z));

  // Bends the elbow so that the hand reaches `to`, then lets a wave take over by `w`.
  function reach(arm, to, wave, w) {
    const { S, long: [m, n], out, upper, fore, elbow } = arm, line = a.copy(to).sub(S), full = line.length();
    const far = Math.min(Math.max(full, Math.abs(m - n) + 0.01), m + n - 0.002), along = (m * m - n * n + far * far) / (2 * far);
    line.divideScalar(full);
    const bend = b.copy(out).addScaledVector(line, -out.dot(line)).normalize();
    elbow.copy(S).addScaledVector(line, along).addScaledVector(bend, Math.sqrt(Math.max(0, m * m - along * along)));
    upper.copy(elbow).sub(S).normalize(); fore.copy(S).addScaledVector(line, far).sub(elbow).normalize();
    if (w) { upper.lerp(wave[0], w).normalize(); fore.lerp(wave[1], w).normalize(); }
    elbow.copy(S).addScaledVector(upper, m);
    arm.fist.copy(elbow).addScaledVector(fore, n * 1.08);
  }

  // Looking towards the cursor. Eyes lead, the head follows, and both ease in and out like a soft spring.
  // The limits in `gaze` hold however far away the cursor is.
  const EAGER = [4.2, 4.2, 4.2, 9, 9]; // how quickly: turning up to it, head sideways, head up, eyes sideways, eyes up
  const soft = (v) => v / Math.sqrt(1 + v * v);
  function follow(p, dt) {
    const [side, up, eyes] = p.pose.gaze, [x, y] = p.aim, on = p.watching ? 1 : 0;
    const goal = [on, on * side * soft(x / 2.4), on * up * soft(y / 2), on * eyes * soft(x / 1.1), on * eyes * soft(y / 0.9)];
    let moving = false;
    for (let i = 0; i < 5; i++) {
      for (let n = 0; n < 2; n++) { p.pace[i] += ((goal[i] - p.gaze[i]) * EAGER[i] ** 2 - 2 * EAGER[i] * p.pace[i]) * dt / 2; p.gaze[i] += p.pace[i] * dt / 2; }
      if (Math.abs(goal[i] - p.gaze[i]) + Math.abs(p.pace[i]) > 0.002) moving = true; else { p.gaze[i] = goal[i]; p.pace[i] = 0; }
    }
    return moving;
  }

  // `live` is 0 when motion is reduced: she keeps still, and a wave is simply a raised hand.
  function move(p, t, live) {
    const J = (i) => joints[p.base + i], w = p.wave, kind = p.pose, f = ((t + p.start) % LOOP) / LOOP * tau, now = kind.loop(f), [on, side, up, eyeX, eyeY] = p.gaze;
    for (let i = 0; i < JOINTS; i++) J(i).identity(); // start afresh: some joints, like her legs, are never set below
    const trunk = pivot(J(TORSO), null, spin(0, 0.02 * live * sin(f), 0), ORIGIN, a.set(0, 0.004 * live * sin(f), 0)); // the body only breathes
    const front = p.facing * Math.max(0.85 * on, 0.7 * w); // turned from her own way towards the viewer
    pivot(J(HEAD), trunk, spin(-up - 0.05 * w, now.turn * live * (1 - 0.7 * on) + front + side, 0.02 * live * sin(f + 1) + 0.07 * w), NECK_AT);
    J(EYES).makeTranslation(0.0175 * eyeX, 0.0145 * eyeY, 0).premultiply(J(HEAD));

    p.flag.copy(p.raised[1]); p.flag.x += kind.wave[2] * sin(p.beat) * live;
    for (const [arm, step, wave] of [[p.left, now.left, 0], [p.right, now.right, w]]) {
      reach(arm, arm.step.set(...step).multiplyScalar(live).add(arm.H), [p.raised[0], p.flag], wave);
      pivot(J(arm.joint), trunk, q.setFromUnitVectors(arm.rest[0], arm.upper), arm.S);
      pivot(J(arm.joint + 1), trunk, q.setFromUnitVectors(arm.rest[1], arm.fore), arm.E, arm.elbow);
    }
    if (kind === POSES.shop) { // the bags hang from her fists and swing a little behind them
      for (const [i, arm, late, more] of [[0, p.left, 0.8, 1], [1, p.left, 1.2, 1.25], [2, p.right, 0.9, -1]])
        pivot(J(PROP + i), trunk, spin(-0.15 * more * live * sin(f - late), 0, live * (0.05 * sin(f - late) + (i > 1 ? 0.12 * w * sin(p.beat - 1) : 0))), arm.grip, arm.fist);
    } else if (kind === POSES.wallet) COINS.forEach((at, i) => pivot(J(PROP + i), null, spin(0, 0.5 * live * sin(f + i * 1.9), 0), a.set(...at), b.set(at[0] + 0.012 * live * sin(f + i), at[1] + live * (0.03 - 0.045 * cos(f - 0.5 - i * 0.7)), at[2])));
    for (let i = 0; i < JOINTS; i++) J(i).premultiply(p.root).multiply(p.back);
  }

  const find = (id) => people.find((p) => p.isle.id === id);
  let still = false;
  function update(dt, clock, reduced) { // says whether anyone is waving or looking around
    let busy = false; still = reduced;
    for (const p of people) {
      if (p.wait > 0) p.wait -= dt; else if (p.wavesFor > 0) p.wavesFor -= dt;
      const goal = p.hovered || (p.wavesFor > 0 && p.wait <= 0) ? 1 : 0;
      if (still) { p.wave = goal; p.gaze.fill(0); p.pace.fill(0); } else { p.wave += (goal - p.wave) * (1 - Math.exp(-dt * 7)); busy = follow(p, dt) || busy; }
      if (p.wave < 0.002) { p.wave = 0; p.beat = 0; } else { p.beat += dt * 9.5; busy = true; }
      move(p, clock, still ? 0 : 1);
    }
    return busy;
  }
  update(0, 0, false);

  return {
    group, people, update, joints, LOOP,
    setNight(n) { fill.value.lerpColors(DAY, DUSK, n); },
    // She waves for about two seconds, after `wait` seconds.
    wave(id, wait = 0) { const p = find(id); if (!wait || p.wavesFor <= 0) { p.wavesFor = 2; p.wait = wait; } },
    rest(id) { find(id).wavesFor = 0; },
    // Under the cursor: she waves for as long as it stays, and at least once.
    hover(id) { for (const p of people) { const on = p.isle.id === id; if (on && !p.hovered && !still) { p.wavesFor = 1.5; p.wait = 0; } p.hovered = on; } },
    // Only she looks towards a point: `x` to the right and `y` above her eyes, in the size of the scene. No id: nobody does.
    look(id, x, y) { for (const p of people) { p.watching = p.isle.id === id; if (p.watching) p.aim = [x, y]; } },
  };
});
