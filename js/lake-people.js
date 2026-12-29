// Vanshika, once on each front deck: gaming, with a wallet, and with shopping bags.
// All three are one mesh, drawn in a single call. Each has a small skeleton of nine joints that the
// graphics card applies, so moving them costs next to nothing.
window.LakePeople = window.THREE && ((world, { layout }) => {
  const { Soup, rgb, shade, mix, random, smooth } = LakeModels, tau = Math.PI * 2;

  // How she looks. Change a colour here and it changes on all three.
  const LOOK = Object.fromEntries(Object.entries({
    hair: '#131114', shine: '#2C282E', skin: '#BD7F50', blush: '#CC6A50', lips: '#7E3029', eyes: '#1E1719',
    hoodie: '#D9557B', cuffs: '#B8406A', cord: '#F6E9DC', jeans: '#3F66A6', turnups: '#7F9CC6', shoes: '#F4EFE8',
  }).map(([name, hex]) => [name, rgb(hex)]));

  // Where she is on each deck: sideways and forwards from the middle of the cottage, and how far she
  // turns from the cottage's front (0) towards the viewer (1). On phones the name tag of the next
  // cottage comes close, so she takes the side of the deck away from it.
  const phone = layout === 'tall';
  const PLACES = {
    gaming: { at: [phone ? -1.05 : 0.98, 3.5], turn: 0.15, pose: 'play' },
    fintech: { at: [phone ? 0.62 : -0.72, 3.05], turn: 0.9, pose: 'wallet' },
    ecommerce: { at: [-0.62, 3.05], turn: 0.75, pose: 'shop' },
  };
  const SIZE = 1.12, SIT = -0.47; // SIT: how much lower everything above the hips is when seated

  /* ----------------------------------------------------------------- Joints */

  const FIXED = 0, TORSO = 1, HEAD = 2, LEFT = 3, UPPER = 4, FORE = 5, PROP = 6, JOINTS = 9;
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

  function head(s, mood) {
    s.joint = HEAD;
    lathe(s, [[0.95, 0.075, 0.07], [1.06, 0.07, 0.066]], 8, () => shade(LOOK.skin, 0.82));
    lathe(s, SKULL, 12, (r, i) => r > 4 || (i > 1 && i < 9) ? LOOK.hair : shade(LOOK.skin, 0.94 + r * 0.02)); // dark where her hair covers it
    const on = (x, y, out = 0) => [x, y + CENTRE, faceAt(x, y + CENTRE) + out];
    for (const k of [-1, 1]) {
      s.clump(...on(k * 0.093, -0.02), 0.026, 0.042, 0.014, LOOK.eyes, even);
      s.clump(...on(k * 0.093 + 0.009, 0.0, 0.013), 0.009, 0.011, 0.006, [1, 1, 1], even);
      const brow = [[0.06, 0.064], [0.095, 0.064], [0.13, 0.022]].map(([x, y]) => on(k * x, y, 0.006)); // seen from above, the outer ends look higher
      for (let i = 0; i < 2; i++) s.beam(brow[i], brow[i + 1], 0.012, 0.01, LOOK.hair, [0, 0, 1]);
      s.clump(...on(k * 0.138, -0.092, -0.004), 0.034, 0.02, 0.01, mix(LOOK.skin, LOOK.blush, 0.6), even);
    }
    s.clump(...on(0, -0.062, 0.004), 0.017, 0.015, 0.018, shade(LOOK.skin, 1.04), even);
    const smile = [[-0.05, -0.112], [-0.026, -0.132], [0, -0.138], [0.026, -0.132], [0.05, -0.112]].map(([x, y]) => on(x, y, mood === 'laugh' ? 0.024 : 0.012));
    if (mood === 'laugh') for (let i = 1; i < 4; i++) s.tri(smile[0], ...[smile[i], smile[i + 1]].map(([x, y, z]) => [x * 1.1, y - 0.034, z]), LOOK.lips);
    else for (let i = 0; i < 4; i++) s.beam(smile[i], smile[i + 1], 0.012, 0.01, LOOK.lips, [0, 0, 1]);

    // Hair: one sheet from the crown down to the shoulders, cut short over the forehead with a side parting.
    const COLUMNS = 22, ROWS = 8, fall = [[0, 0.292], [0.13, 0.284], [0.215, 0.225], [0.258, 0.12], [0.272, 0], [0.276, -0.12], [0.27, -0.24], [0.246, -0.335]];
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

  // An arm from shoulder to elbow to hand, on two joints (or one twice).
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
    if (closed) { s.clump(...along(1.08), 0.058, 0.056, 0.056, LOOK.skin, even); return; }
    // An open hand in line with the arm, thumb towards her middle
    const tip = along(1.42), thumb = [Math.sign(-H[0]) * 0.055, 0.02, 0.012], palm = along(1.08);
    s.limb(along(1), palm, 0.05, 0.056, LOOK.skin, 7); s.limb(palm, tip, 0.056, 0.038, LOOK.skin, 7); s.clump(...tip, 0.038, 0.038, 0.034, LOOK.skin, even);
    s.limb(palm, palm.map((v, i) => v + thumb[i] * 1.5), 0.024, 0.017, LOOK.skin, 5);
  }

  function leg(s, hip, knee, foot, toe) {
    s.joint = FIXED;
    const low = knee.map((v, i) => v + (foot[i] - v) * 0.86);
    s.limb(hip, knee, 0.098, 0.084, LOOK.jeans, 7); if (knee[2] > 0.2) s.clump(...knee, 0.088, 0.088, 0.088, LOOK.jeans, even);
    s.limb(knee, low, 0.084, 0.072, LOOK.jeans, 7); s.limb(low, foot, 0.08, 0.08, LOOK.turnups, 7);
    const [x, y, z] = foot, w = 0.068, sole = y - 0.075;
    s.hexa([[x - w, sole, z + 0.17], [x + w, sole, z + 0.17], [x + w, sole, z - 0.08], [x - w, sole, z - 0.08], [x - w * 0.7, y + 0.0 - toe, z + 0.15], [x + w * 0.7, y - toe, z + 0.15], [x + w * 0.8, y + 0.02, z - 0.07], [x - w * 0.8, y + 0.02, z - 0.07]], LOOK.shoes);
  }
  const stand = (s) => { for (const k of [-1, 1]) leg(s, [k * 0.098, 0.52, 0], [k * 0.105, 0.3, 0.012], [k * 0.112, 0.075, 0], 0.035); };
  const sit = (s) => { for (const k of [-1, 1]) leg(s, [k * 0.1, 0.09, 0], [k * 0.135, 0.095, 0.36], [k * 0.125, -0.24, 0.4], 0.035); };

  /* --------------------------------------------------- What she is holding */

  function handheld(s) { // a games console, screen up towards her
    const at = [0, 0.75, 0.37], old = s.warp, lean = tilt(at, [0.26, 0, 0]);
    s.joint = TORSO; s.warp = (p) => old(lean(p));
    const [x, y, z] = at, slab = (x0, x1, z0, z1, h, c, lid = c) => s.box(x + x0, y - 0.02, z + z0, x + x1, y + h, z + z1, c, lid);
    slab(-0.125, 0.125, -0.1, 0.1, 0.02, rgb('#2A3038'));
    slab(-0.108, 0.108, -0.08, 0.08, 0.024, rgb('#2A3038'), [0.35, 1.0, 1.05]);
    slab(-0.055, 0.02, -0.03, 0.03, 0.027, [1, 0.72, 0.2]);
    slab(-0.215, -0.125, -0.1, 0.1, 0.024, rgb('#F2644B')); slab(0.125, 0.215, -0.1, 0.1, 0.024, rgb('#2FA7C9'));
    for (const [k, c] of [[-1, '#FFF3E4'], [1, '#FFF3E4']]) s.box(x + k * 0.17 - 0.018, y + 0.024, z - 0.055, x + k * 0.17 + 0.018, y + 0.045, z - 0.02, rgb(c));
    s.warp = old;
  }

  const COINS = [[0.42, 0.98, 0.32], [0.56, 1.23, 0.22], [0.43, 1.5, 0.18]];
  function wallet(s) {
    const at = [0.13, 0.87, 0.33], old = s.warp, lean = tilt(at, [-0.3, 0.1, 0.08]), [x, y, z] = at;
    const leather = rgb('#7B4A2D');
    s.joint = TORSO; s.warp = (p) => old(lean(p));
    s.box(x - 0.13, y - 0.02, z - 0.012, x + 0.1, y + 0.135, z + 0.0, rgb('#8FB98A'));                      // a note
    s.box(x - 0.06, y, z + 0.004, x + 0.12, y + 0.112, z + 0.014, rgb('#F3E3C8'));                        // a card
    s.box(x - 0.15, y - 0.1, z - 0.032, x + 0.15, y + 0.075, z - 0.014, shade(leather, 0.8));             // back
    s.box(x - 0.15, y - 0.1, z + 0.016, x + 0.15, y + 0.06, z + 0.036, leather);                          // front
    s.box(x + 0.05, y - 0.045, z + 0.036, x + 0.15, y + 0.01, z + 0.046, shade(leather, 1.35)); s.box(x + 0.068, y - 0.03, z + 0.046, x + 0.095, y - 0.004, z + 0.053, rgb('#F2C14B'));
    s.warp = old;
    COINS.forEach(([cx, cy, cz], n) => {
      s.joint = PROP + n;
      const r = 0.12, t = 0.02, gold = [0.72, 0.32, 0.0], rim = (k, d, f) => { const a = k / 10 * tau; return [cx + Math.cos(a) * r * f, cy + Math.sin(a) * r * f, cz + d]; };
      const edge = [0.34, 0.1, 0.0], face = tilt([cx, cy, cz], [-0.35, 0.35 - n * 0.35, 0]), keep = s.warp; s.warp = (p) => keep(face(p));
      for (let k = 0; k < 10; k++) {
        s.quad(rim(k, -t, 1), rim(k + 1, -t, 1), rim(k + 1, t, 1), rim(k, t, 1), edge);
        for (const d of [-1, 1]) { s.quad(...(d > 0 ? [0, 1, 2, 3] : [3, 2, 1, 0]).map((q) => [rim(k, d * t, 0.74), rim(k, d * t, 1), rim(k + 1, d * t, 1), rim(k + 1, d * t, 0.74)][q]), edge); s.tri(...(d > 0 ? [0, 1, 2] : [0, 2, 1]).map((q) => [[cx, cy, cz + d * t], rim(k, d * t, 0.74), rim(k + 1, d * t, 0.74)][q]), gold); }
      }
      s.warp = keep;
    });
  }

  function bag(s, joint, [x, y, z], w, h, d, colour, label) { // hangs from its handles at x, y, z
    s.joint = joint;
    const top = y - 0.13, foot = top - h, a = w / 2, b = d / 2, n = 0.86;
    s.hexa([[x - a * n, foot, z + b * n], [x + a * n, foot, z + b * n], [x + a * n, foot, z - b * n], [x - a * n, foot, z - b * n], [x - a, top, z + b], [x + a, top, z + b], [x + a, top, z - b], [x - a, top, z - b]], colour, shade(colour, 0.6));
    s.quad([x - a * 0.5, foot + h * 0.3, z + b + 0.004], [x + a * 0.5, foot + h * 0.3, z + b + 0.004], [x + a * 0.5, foot + h * 0.68, z + b + 0.004], [x - a * 0.5, foot + h * 0.68, z + b + 0.004], label);
    s.clump(x, top, z, a * 0.62, 0.045, b * 0.62, rgb('#FFF6EA'), even);
    for (const k of [-1, 1]) for (const [p, q] of [[[-0.5, top], [-0.28, y]], [[-0.28, y], [0.28, y]], [[0.28, y], [0.5, top]]]) s.beam([x + p[0] * a, p[1], z + k * b * 0.8 * (p[1] === y ? 0.25 : 1)], [x + q[0] * a, q[1], z + k * b * 0.8 * (q[1] === y ? 0.25 : 1)], 0.014, 0.014, shade(colour, 0.7), [0, 0, 1]);
  }

  /* ------------------------------------------------------------------ Poses */

  const arms = (S, E, H) => ({ S, E, H });
  const POSES = {
    play: { seated: true, mood: 'laugh', nod: -0.03, glance: 0.75, left: arms([0.2, 0.9, 0], [0.31, 0.7, 0.1], [0.2, 0.735, 0.35]), right: arms([-0.2, 0.9, 0], [-0.31, 0.7, 0.1], [-0.2, 0.735, 0.35]), hold: handheld },
    wallet: { mood: 'smile', nod: -0.12, left: arms([0.2, 0.9, 0], [0.33, 0.71, 0.08], [0.24, 0.79, 0.29]), right: arms([-0.2, 0.9, 0], [-0.31, 0.7, -0.02], [-0.29, 0.49, 0.05]), hold: wallet },
    shop: {
      mood: 'smile', nod: -0.12, left: arms([0.2, 0.9, 0], [0.3, 0.69, 0], [0.34, 0.48, 0.05]), right: arms([-0.2, 0.9, 0], [-0.32, 0.72, 0.03], [-0.26, 0.76, 0.27]),
      hold(s) {
        bag(s, PROP, [0.33, 0.44, 0.07], 0.27, 0.27, 0.14, rgb('#2F9C95'), rgb('#F6E9DC'));
        bag(s, PROP + 1, [0.5, 0.45, -0.02], 0.21, 0.21, 0.11, rgb('#F2A71F'), rgb('#FFF6EA'));
        bag(s, PROP + 2, [-0.31, 0.66, 0.13], 0.23, 0.24, 0.13, rgb('#FBF0E2'), rgb('#D9557B'));
      },
    },
  };

  const body = new Body();
  const people = world.isles.map((isle, n) => {
    const place = PLACES[isle.id], pose = POSES[place.pose], Y = pose.seated ? SIT : 0;
    const [x, y, z] = isle.deck(...place.at), yaw = isle.home.yaw + (Math.PI / 4 - isle.home.yaw) * place.turn;
    body.place(x, y, z, yaw, SIZE); body.base = n * JOINTS;
    const lift = (p) => [p[0], p[1] + Y, p[2]], up = (p) => V(lift(p));
    body.warp = null; (pose.seated ? sit : stand)(body);
    body.warp = lift; torso(body); arm(body, pose.left, LEFT, LEFT, !pose.seated); arm(body, pose.right, UPPER, FORE); pose.hold(body);
    const nod = tilt(NECK, [pose.nod, (Math.PI / 4 - yaw) * (pose.glance || 0), 0]); body.warp = (p) => lift(nod(p)); head(body, pose.mood);

    const root = new THREE.Matrix4().compose(V([x, y, z]), new THREE.Quaternion().setFromAxisAngle(V([0, 1, 0]), yaw), V([SIZE, SIZE, SIZE]));
    const { S, E, H } = pose.right;
    return {
      isle, pose, root, back: root.clone().invert(), at: [x, y, z], tall: (1.58 + Y) * SIZE, wide: 0.5 * SIZE, base: n * JOINTS, seed: n * 2.1,
      neck: up(NECK), hips: up([0, 0.5, 0]), S: up(S), E: up(E), H: up(H), hand: up(pose.left.H), shoulder: up(pose.left.S), rest: [V(E).sub(V(S)).normalize(), V(H).sub(V(E)).normalize()], reach: V(E).distanceTo(V(S)),
      facing: Math.PI / 4 - yaw, wave: 0, beat: 0, wait: 0, left: 0, hovered: false,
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
  for (const { at: [x, y, z], pose, isle } of people) blot(x, y + 0.012, z, 0.42, pose.seated ? 0.36 : 0.32, isle.home.yaw, 0.72);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(patch.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(patch.c, 4));
  const feet = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }));
  const group = new THREE.Group(); group.add(mesh, feet);

  /* ----------------------------------------------------------------- Moving */

  const q = new THREE.Quaternion(), e = new THREE.Euler(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3();
  // A joint that turns about `from` and ends up at `to`.
  function pivot(out, parent, turn, from, to = from) {
    c.copy(from).applyQuaternion(turn).negate().add(to);
    out.compose(c, turn, ONE);
    if (parent) out.premultiply(parent);
    return out;
  }
  const spin = (x, y, z) => q.setFromEuler(e.set(x, y, z));

  // `live` is 0 when motion is reduced: she keeps still, and a wave is simply a raised hand.
  function move(p, t, live) {
    const J = (i) => joints[p.base + i], w = p.wave, s = p.seed, kind = p.pose, sin = Math.sin;
    let hop = 0, sway = 0, lean = 0, nod = 0, tip = 0;
    if (kind === POSES.play) { // three quick little bounces, then a rest
      const beat = t % 5.4, on = smooth(0, 0.15, beat) * (1 - smooth(1.2, 1.65, beat));
      hop = Math.abs(sin(beat * Math.PI / 0.55)) * 0.055 * on; lean = 0.03 * sin(t * 0.8); nod = 0.05 * on * sin(beat * 11); tip = 0.05 * sin(t * 0.7);
    } else if (kind === POSES.wallet) { hop = 0.006 * sin(t * 1.5); tip = 0.05 * sin(t * 0.6); nod = 0.03 * sin(t * 0.9); }
    else { sway = 0.035 * sin(t * 1.25); tip = -0.03 * sin(t * 1.25); }
    [hop, sway, lean, nod, tip] = [hop, sway, lean, nod, tip].map((v) => v * live);

    const trunk = pivot(J(TORSO), null, spin(lean, 0, sway), p.hips, a.copy(p.hips).setY(p.hips.y + hop));
    pivot(J(HEAD), trunk, spin(nod - 0.1 * w * (kind.seated ? 1.6 : 0.4), p.facing * (0.8 - (kind.glance || 0)) * w, tip + 0.07 * w), p.neck);

    // The waving arm goes from its resting line to raised, and the hand swings from side to side.
    const upper = a.set(-0.8, 0.42, 0.36), swing = 0.42 * sin(p.beat) * live, fore = b.set(-0.2 + swing, 1, 0.2);
    upper.lerpVectors(p.rest[0], upper, w).normalize(); fore.lerpVectors(p.rest[1], fore, w).normalize();
    const elbow = d.copy(p.S).addScaledVector(upper, p.reach);
    pivot(J(UPPER), trunk, q.setFromUnitVectors(p.rest[0], upper), p.S);
    pivot(J(FORE), trunk, q.setFromUnitVectors(p.rest[1], fore), p.E, elbow);

    if (kind === POSES.shop) {
      const t2 = t * 1.25, arm = pivot(J(LEFT), trunk, spin(0.09 * live * sin(t2 - 0.4), 0, 0.04 * live * sin(t2 - 0.4)), p.shoulder);
      pivot(J(PROP), arm, spin(0.13 * live * sin(t2 - 1.1), 0, -sway + 0.09 * live * sin(t2 - 1)), p.hand);
      pivot(J(PROP + 1), arm, spin(0.17 * live * sin(t2 - 1.5), 0, -sway + 0.11 * live * sin(t2 - 1.3)), p.hand);
      elbow.addScaledVector(fore, 0.1 * w); // the third bag slides into the crook of her elbow
      pivot(J(PROP + 2), trunk, spin(0.1 * live * sin(t2 - 0.8), 0, -sway + live * (0.08 * sin(t2 - 1) + 0.1 * w * sin(p.beat - 1))), a.copy(p.E).addScaledVector(p.rest[1], 0.1), elbow);
    } else {
      J(LEFT).copy(trunk);
      if (kind === POSES.wallet) COINS.forEach((at, i) => pivot(J(PROP + i), null, spin(0, live * (0.5 * sin(t * 0.7 + i * 1.9)), 0), a.set(...at), b.set(at[0] + live * 0.012 * sin(t * 0.8 + i), at[1] + live * 0.045 * sin(t * 1.15 + i * 2.1), at[2])));
    }
    for (let i = 0; i < JOINTS; i++) J(i).premultiply(p.root).multiply(p.back);
  }

  const find = (id) => people.find((p) => p.isle.id === id);
  let still = false;
  function update(dt, clock, reduced) {
    let waving = false; still = reduced;
    for (const p of people) {
      if (p.wait > 0) p.wait -= dt; else if (p.left > 0) p.left -= dt;
      const goal = p.hovered || (p.left > 0 && p.wait <= 0) ? 1 : 0;
      if (still) p.wave = goal; else p.wave += (goal - p.wave) * (1 - Math.exp(-dt * 7));
      if (p.wave < 0.002) { p.wave = 0; p.beat = 0; } else { p.beat += dt * 9.5; waving = true; }
      move(p, clock + p.seed, still ? 0 : 1);
    }
    return waving;
  }
  update(0, 0, false);

  return {
    group, people, update,
    setNight(n) { fill.value.lerpColors(DAY, DUSK, n); },
    // She waves for about two seconds, after `wait` seconds.
    wave(id, wait = 0) { const p = find(id); if (!wait || p.left <= 0) { p.left = 2; p.wait = wait; } },
    rest(id) { find(id).left = 0; },
    // Under the cursor: she waves for as long as it stays, and at least once.
    hover(id) { for (const p of people) { const on = p.isle.id === id; if (on && !p.hovered && !still) { p.left = 1.5; p.wait = 0; } p.hovered = on; } },
  };
});
