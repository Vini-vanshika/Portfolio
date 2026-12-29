// Vanshika, once on each front deck: in virtual reality, with a wallet, and with shopping bags.
// All three are one mesh, drawn in a single call. Each has a small skeleton of joints that the
// graphics card applies, so moving them costs next to nothing.
window.LakePeople = window.THREE && ((world, { layout }) => {
  const { rgb, shade, mix, smooth } = LakeModels, { Clay, egg, limb, chain, hook, drum, slab, blend, carve, within, hypot } = LakeClay, tau = Math.PI * 2;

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

  const FIXED = 0, TORSO = 1, HEAD = 2, EYES = 3, LEFT = 4, LEFT_FORE = 5, RIGHT = 6, RIGHT_FORE = 7, PROP = 8, ELBOW = 11, JOINTS = 13; // PROP: three, ELBOW: left and right
  const V = (p) => new THREE.Vector3(...p), ONE = new THREE.Vector3(1, 1, 1);
  const joints = Array.from({ length: JOINTS * world.isles.length }, () => new THREE.Matrix4());

  // Turns points about `pivot` by [x, y, z] angles, then moves them.
  const tilt = (pivot, angles, move = [0, 0, 0]) => {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...angles)), o = V(pivot), m = V(move), v = new THREE.Vector3();
    return (p, direction) => (direction ? v.set(...p).applyQuaternion(q) : v.set(...p).sub(o).applyQuaternion(q).add(o).add(m)).toArray();
  };

  /* ----------------------------------------------------------- Shape of her */

  const NECK = [0, 1.02, 0], CENTRE = 1.27; // height of the middle of her head
  const SKIN = { gloss: 0.12 }, HAIR = { gloss: 0.17 }, CLOTH = { gloss: 0.05 };
  const bump = (x, y, w, h) => Math.exp(-((x / w) ** 2) - (y / h) ** 2);

  const FACE = blend(0.08, egg(0, CENTRE - 0.01, 0, 0.236, 0.25, 0.222), egg(0, CENTRE - 0.105, 0.012, 0.202, 0.152, 0.196));
  function faceAt(x, y) { // how far forward her face is at that spot
    let a = 0, b = 0.4;
    for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (FACE(x, y, m) < 0) a = m; else b = m; }
    return a;
  }
  const on = (x, y, out = 0) => [x, y + CENTRE, faceAt(x, y + CENTRE) + out];

  // Her hair as if it covered her whole head, in soft locks that fall from the parting
  const HULL = blend(0.1, egg(0, CENTRE + 0.02, -0.006, 0.274, 0.275, 0.27), limb([0, CENTRE - 0.02, -0.006], [0, CENTRE - 0.2, -0.012], 0.27, 0.258));
  const bob = (press = 0) => { // `press` flattens the front, for the headset
    const locks = (x, y, z) => { const a = Math.atan2(x - 0.05, z + 0.02), r = hypot(x - 0.05, z + 0.02); return (0.5 + 0.5 * Math.cos(a * 9 + 1.4 * Math.sin(a))) ** 2 * smooth(0.06, 0.25, r); };
    const f = (x, y, z) => { const p = press && press * smooth(0, 0.12, z) * smooth(CENTRE + 0.22, CENTRE + 0.12, y) * smooth(CENTRE - 0.2, CENTRE - 0.1, y); return HULL(x, y, z) + 0.01 * locks(x, y, z) * (1 - p) + 0.012 * p; }; f.box = HULL.box;
    return within(0.1, f, (x, y, z) => CENTRE - 0.345 + 0.018 * locks(x, y, z) - y);
  };
  const VISOR = CENTRE + 0.002;
  const SHELL_SHAPE = (() => { // the headset, bulging a little, up and down as well as sideways
    const block = slab([0, VISOR, 0.25], [0.2, 0.102, 0.066], 0.064), f = (x, y, z) => block(x, y, z + 1.4 * x * x + 2.6 * (y - VISOR) ** 2) * 0.82;
    f.box = [[-0.2, VISOR - 0.102, 0.1], [0.2, VISOR + 0.102, 0.316]];
    return carve(0.035, f, egg(0, VISOR - 0.128, 0.26, 0.05, 0.05, 0.14));
  })();

  // ... and cut away in front of her face, leaving a side-swept fringe
  const haircut = (hair, low, part) => carve(0.055, hair, (x, y, z) => {
    const fringe = CENTRE + low + part * Math.exp(-(((x - 0.062) / 0.042) ** 2)) + 0.006 * Math.cos((x - 0.062) * 48) - 1.3 * Math.min(0, x + 0.04) ** 2 - 1.8 * Math.max(0, x - 0.1) ** 2;
    const side = Math.abs(x) - 0.17 - 0.035 * smooth(CENTRE - 0.08, CENTRE - 0.33, y), up = (y - fringe) * 0.8, front = 0.05 - 0.17 * smooth(CENTRE - 0.14, CENTRE - 0.26, y) - z;
    return Math.min(Math.max(side, up, front), 0) + hypot(Math.max(side, 0), Math.max(up, 0), Math.max(front, 0));
  });

  // A white visor, rounded all over and curved around her face, with one dark glass front and a cloth strap
  const SHELL = rgb('#F4F2EF'), GLASS = rgb('#0E1118'), STRAP = rgb('#BDB8BB');
  const HAIR_DOWN = haircut(bob(), 0.106, 0.03), HAIR_BACK = haircut(bob(1), 0.04, 0);
  const WORN = (x, y, z) => Math.min(HAIR_BACK(x, y, z), SHELL_SHAPE(x, y, z)), BEHIND = (x, y, z) => Math.min(FACE(x, y, z), SHELL_SHAPE(x, y, z));
  function visor(s) {
    s.add(SHELL_SHAPE, SHELL, { cell: 0.0155, gloss: 0.35, under: FACE });
    const glass = (t) => { // a wide rounded shape with room for her nose
      const a = t * tau, c = Math.cos(a), k = Math.sin(a), p = 0.55, x = Math.sign(c) * Math.abs(c) ** p * 0.177, y = Math.sign(k) * Math.abs(k) ** p * 0.077;
      return [x, y + (k < 0 ? 0.021 * bump(x, 0, 0.045, 1) : 0)];
    };
    s.pad(SHELL_SHAPE, [0, VISOR + 0.001], glass, 0.006, GLASS, { count: 72, round: 0.008, gloss: 1 });
    const band = Array.from({ length: 24 }, (_, i) => { // from one side of the visor round the back of her hair to the other
      const a = 0.62 + i / 23 * (tau - 1.24), u = Math.sin(a), w = Math.cos(a), y = VISOR - 0.004; let lo = 0.1, hi = 0.4;
      for (let n = 0; n < 16; n++) { const m = (lo + hi) / 2; if (HULL(u * m, y, w * m) < 0) lo = m; else hi = m; }
      return [u * lo, y, w * lo];
    });
    s.cord(band, 0.0125, STRAP, { up: [0, 1, 0], wide: 0.037, sides: 14, steps: 3, gloss: 0.02 });
  }

  function head(s, mood, headset) {
    s.joint = HEAD;
    s.add(limb([0, 0.92, 0], [0, 1.06, 0], 0.072), shade(LOOK.skin, 0.82), { ...SKIN, under: FACE });
    const cheeks = ([x, y, z]) => mix(LOOK.skin, LOOK.blush, z > 0 ? 0.55 * bump(Math.abs(x) - 0.145, y - CENTRE + 0.09, 0.045, 0.035) : 0);
    s.add(FACE, cheeks, { ...SKIN, under: headset ? WORN : HAIR_DOWN });
    s.add(headset ? HAIR_BACK : HAIR_DOWN, LOOK.hair, { cell: 0.0185, ...HAIR, under: headset ? BEHIND : FACE });
    s.pad(FACE, [0, CENTRE - 0.064], (t) => [Math.cos(t * tau) * 0.0175, Math.sin(t * tau) * 0.0145], 0.011, shade(LOOK.skin, 1.03), { round: 0.0125, count: 20, ...SKIN }); // nose
    if (headset) visor(s);
    else for (const k of [-1, 1]) {
      const oval = (rx, ry) => (t) => [Math.cos(t * tau) * rx, Math.sin(t * tau) * ry], above = (d) => (x, y, z) => FACE(x, y, z) - d, at = [k * 0.092, CENTRE - 0.018];
      s.pad(FACE, at, oval(0.041, 0.05), 0.0045, LOOK.whites, { count: 40, gloss: 0.25 });
      s.joint = EYES; // these move when she looks around
      s.pad(above(0.003), at, oval(0.0245, 0.035), 0.005, LOOK.eyes, { count: 32, gloss: 0.3 });
      s.pad(above(0.0075), [at[0] + 0.008, at[1] + 0.014], oval(0.0078, 0.0098), 0.003, [1, 1, 1], { count: 16, gloss: 0 });
      s.joint = HEAD;
      s.cord([[0.045, 0.012], [0.062, 0.031], [0.092, 0.037], [0.12, 0.022], [0.139, -0.009]].map(([x, y]) => on(k * x, y, 0.008)), 0.0065, LOOK.hair, { sides: 6, steps: 3 });
      s.cord([[0.056, 0.081], [0.08, 0.094], [0.108, 0.088], [0.133, 0.062]].map(([x, y]) => on(k * x, y, 0.003)), 0.0062, LOOK.hair, { sides: 6, steps: 4 }); // seen from above, the outer ends look higher
    }
    if (mood === 'laugh') { // an open smile, pressed onto her face
      const grin = (t) => { const a = t * tau, k = Math.sin(a); return [Math.cos(a) * 0.05, k > 0 ? 0.006 * k : 0.04 * k]; };
      s.pad(FACE, [0, CENTRE - 0.123], grin, 0.004, LOOK.lips, { count: 32, gloss: 0.1 });
    } else s.cord([[-0.05, -0.114], [-0.026, -0.132], [0, -0.138], [0.026, -0.132], [0.05, -0.114]].map(([x, y]) => on(x, y, 0.002)), 0.0068, LOOK.lips, { sides: 6, steps: 3 });
  }

  // From elbow to hand and beyond: 0 at the elbow, 1 at the hand. Whatever she holds is fixed to `fist`.
  const down = ({ E, H }, t) => E.map((v, i) => v + (H[i] - v) * t), fist = (arm) => down(arm, 1.08);

  // Hoodie and sleeves in one piece. The sleeves bend softly at the shoulder and the elbow.
  const flat = (f, k) => { const g = (x, y, z) => f(x, y, z / k) * k; g.box = f.box.map(([x, y, z]) => [x, y, z * k]); return g; };
  const TRUNK = blend(0.07, flat(limb([0, 0.64, 0], [0, 0.84, 0], 0.205, 0.18), 0.77), egg(0, 0.9, -0.005, 0.185, 0.095, 0.115));
  function hoodie(s, pose) {
    s.joint = TORSO;
    const sleeves = [[pose.left, LEFT], [pose.right, RIGHT]].map(([arm, joint]) => {
      const { S, E, H } = arm, wrist = down(arm, 0.74), u = V(E).sub(V(S)).normalize(), f = V(H).sub(V(E)).normalize(), half = u.clone().add(f).normalize().toArray();
      return { arm, joint, wrist, f: f.toArray(), solid: blend(0.012, limb(S, E, 0.08, 0.07), limb(E, wrist, 0.07, 0.063)), high: ([x, y, z]) => ((x - S[0]) * u.x + (y - S[1]) * u.y + (z - S[2]) * u.z) / V(E).distanceTo(V(S)), past: ([x, y, z]) => (x - E[0]) * half[0] + (y - E[1]) * half[1] + (z - E[2]) * half[2] };
    });
    const body = within(0.025, TRUNK, (x, y) => 0.475 - y);
    const bends = (p) => { // which joints carry this point
      const { joint, solid, past, high } = sleeves[p[0] > 0 ? 0 : 1], arm = Math.max(smooth(-0.03, 0.055, body(...p) - solid(...p)), solid(...p) < 0.01 ? smooth(0.3, 0.65, high(p)) : 0), bend = 2 * smooth(-0.075, 0.075, past(p)), elbow = ELBOW + (joint === LEFT ? 0 : 1);
      return arm < 0.99 || !bend ? [TORSO, joint, arm] : bend < 1 ? [joint, elbow, bend] : [elbow, joint + 1, bend - 1];
    };
    s.add(blend(0.035, body, ...sleeves.map((a) => a.solid)), LOOK.hoodie, { cell: 0.0245, joint: bends, ...CLOTH });
    s.cord(Array.from({ length: 16 }, (_, i) => [Math.sin(i / 16 * tau) * 0.184, 0.5, Math.cos(i / 16 * tau) * 0.141]), 0.023, LOOK.cuffs, { closed: true, up: [0, 1, 0], wide: 0.034, sides: 14, steps: 3, ...CLOTH }); // hem
    const collar = Array.from({ length: 11 }, (_, i) => { const a = i / 10 * tau; return [Math.sin(a) * 0.112, 0.962 - 0.026 * Math.cos(a), Math.cos(a) * 0.082 - 0.012]; });
    s.add(blend(0.05, egg(0, 0.965, -0.125, 0.15, 0.085, 0.085), chain(collar, 0.036)), shade(LOOK.hoodie, 0.93), { ...CLOTH, under: body }); // hood
    const front = (x, y) => { let a = 0, b = 0.3; for (let i = 0; i < 16; i++) { const m = (a + b) / 2; if (body(x, y, m) < 0) a = m; else b = m; } return a; };
    const corners = [[0.125, -0.075], [0.125, -0.01], [0.082, 0.072], [-0.082, 0.072], [-0.125, -0.01], [-0.125, -0.075]];
    const pocket = (t) => { // the corners, rounded
      const n = corners.length, k = t * n, i = Math.floor(k), f = k - i, [a, b, c] = [corners[i], corners[(i + 1) % n], corners[(i + 2) % n]], u = f < 0.5 ? 0 : 1, q = 0.36;
      const mix2 = (p, r, v) => [p[0] + (r[0] - p[0]) * v, p[1] + (r[1] - p[1]) * v], from = mix2(b, a, q), to = mix2(b, c, q);
      if (f > 0.6) return mix2(to, mix2(c, b, q), (f - 0.6) / 0.4); const w = f / 0.6; return mix2(mix2(from, b, w), mix2(b, to, w), w);
    };
    s.pad(body, [0, 0.632], pocket, 0.011, shade(LOOK.hoodie, 0.9), { count: 60, ...CLOTH }); // front pocket
    for (const k of [-1, 1]) s.cord([[0.042, 0.94], [0.047, 0.89], [0.05, 0.82]].map(([x, y]) => [k * x, y, front(x, y) + 0.006]), 0.0075, LOOK.cord, { sides: 6, steps: 3, ...CLOTH });
    for (const { arm, joint, wrist } of sleeves) { s.joint = joint + 1; s.drum(down(arm, 0.65), down(arm, 0.83), 0.07, 0.024, LOOK.cuffs, CLOTH); }
  }

  /* ----------------------------------------------------------------- Hands */

  // Places around a hand: `f` along the forearm, `a` along whatever it grips (thumb side up), `p` out of the palm.
  function palm(arm, grip, inward) {
    const F = V(arm.H).sub(V(arm.E)).normalize(), P = V(inward), A = V(grip).addScaledVector(F, -V(grip).dot(F)).normalize();
    P.crossVectors(A, F); if (P.dot(V(inward)) < 0) P.negate();
    const C = fist(arm); return (f, a, p) => C.map((v, i) => v + F.getComponent(i) * f + A.getComponent(i) * a + P.getComponent(i) * p);
  }
  const FINGERS = [0.037, 0.0125, -0.0125, -0.037], HAND = { cell: 0.0115, ...SKIN };
  // A hand closed around something that runs along `a` through (0.012, a, 0.004)
  function grasp(s, at) {
    const mitt = blend(0.03, limb(at(-0.075, 0, -0.012), at(-0.03, 0, -0.012), 0.036, 0.04), limb(at(-0.022, 0.02, -0.018), at(0.014, 0.022, -0.026), 0.032, 0.026), limb(at(-0.022, -0.02, -0.018), at(0.014, -0.022, -0.026), 0.032, 0.026));
    const unit = (to) => to.map((v, i) => v - at(0, 0, 0)[i]), F = unit(at(1, 0, 0)), P = unit(at(0, 0, 1));
    const fingers = FINGERS.map((a, i) => hook(at(0.014, a, 0.004), F, P, 0.037, i === 3 ? 0.0165 : 0.0185, -1.9, 2.1)); // curled round it
    const thumb = chain([at(-0.035, 0.03, 0.006), at(-0.006, 0.054, 0.03), at(0.03, 0.05, 0.036)], 0.0195);
    s.add(blend(0.008, mitt, ...fingers, thumb), LOOK.skin, HAND);
  }
  // An open hand in line with the arm, thumb towards her middle
  function open(s, at) {
    const reach = [0.09, 0.104, 0.1, 0.08];
    s.add(blend(0.009, limb(at(-0.075, 0, 0), at(-0.02, 0, 0), 0.036, 0.04), limb(at(-0.01, 0.018, 0), at(0.034, 0.022, 0), 0.032, 0.028), limb(at(-0.01, -0.018, 0), at(0.034, -0.022, 0), 0.032, 0.028),
      ...FINGERS.map((a, i) => chain([at(0.036, a * 0.95, 0), at(0.036 + reach[i] * 0.55, a * 1.16, 0.001), at(0.036 + reach[i], a * 1.32, 0.008)], 0.0182)), chain([at(-0.02, 0.03, 0.008), at(0.02, 0.07, 0.012), at(0.055, 0.092, 0.014)], 0.018)), LOOK.skin, HAND);
  }

  const JEANS = blend(0.06, ...[-1, 1].map((k) => blend(0.01, limb([k * 0.088, 0.44, 0], [k * 0.103, 0.3, 0.008], 0.098, 0.086), limb([k * 0.103, 0.3, 0.008], [k * 0.111, 0.14, 0], 0.086, 0.077))));
  const SHOES = [-1, 1].map((k) => {
    const x = k * 0.112, toe = [x + k * 0.012, 0.05, 0.112], sole = limb([x, 0.018, -0.022], [toe[0], 0.018, toe[2]], 0.071, 0.069), low = (a, b, c) => sole(a, 0.018, c);
    low.box = [[sole.box[0][0], 0, sole.box[0][2]], [sole.box[1][0], 0.036, sole.box[1][2]]];
    return [x, within(0.02, blend(0.06, limb([x, 0.062, -0.022], toe, 0.066, 0.063), egg(x, 0.09, -0.008, 0.062, 0.05, 0.066)), (a, b) => 0.02 - b), within(0.016, low, (a, b) => Math.abs(b - 0.018) - 0.018)];
  });
  function legs(s) {
    s.joint = FIXED;
    s.add(JEANS, LOOK.jeans, { cell: 0.028, ...CLOTH });
    for (const [x, shoe, sole] of SHOES) { s.drum([x, 0.07, 0], [x, 0.132, 0], 0.086, 0.024, LOOK.turnups, CLOTH); s.add(shoe, LOOK.shoes, { cell: 0.019, gloss: 0.1 }); s.add(sole, shade(LOOK.shoes, 0.8), { cell: 0.0165, gloss: 0.05 }); }
  }

  /* --------------------------------------------------- What she is holding */

  // A slim handle through the hand. Its top flattens into a plate that carries a thin tracking ring.
  function controller(s, joint, at) {
    s.joint = joint;
    const o = at(0, 0, 0), way = (f, a) => at(f, a, 0).map((v, i) => v - o[i]), up = way(0.42, 0.9), out = way(0.9, -0.42), middle = at(0.036, 0.128, 0.004), R = 0.076, move = (p, d, t) => p.map((v, i) => v + d[i] * t);
    const plate = within(0.03, drum(move(middle, out, -0.012), move(middle, out, 0.012), R, 0.0115), (x, y, z) => (x - middle[0]) * up[0] + (y - middle[1]) * up[1] + (z - middle[2]) * up[2] + 0.026);
    s.add(blend(0.035, limb(at(0, -0.128, 0.004), at(0.014, -0.03, 0.004), 0.0205), limb(at(0.014, -0.03, 0.004), at(0.016, 0.075, 0.004), 0.0205, 0.0225), plate), SHELL, { cell: 0.0115, gloss: 0.3 });
    const side = at(0, 0, 1).map((v, i) => v - o[i]);
    s.cord(Array.from({ length: 12 }, (_, i) => { const t = i / 12 * tau; return move(move(middle, up, Math.cos(t) * R), side, Math.sin(t) * R); }), 0.0068, SHELL, { closed: true, steps: 3, sides: 6, gloss: 0.3 });
  }

  const COINS = [[0.42, 0.98, 0.32], [0.56, 1.23, 0.22], [0.43, 1.5, 0.18]];
  function wallet(s, arm) {
    const at = [0.13, 0.87, 0.33], lean = tilt(at, [-0.3, 0.1, 0.08]), [x, y, z] = at, leather = rgb('#7B4A2D');
    s.joint = LEFT_FORE; s.warp = lean;
    const card = (l, r, b, t, c, thick, colour) => s.add(slab([x + (l + r) / 2, y + (b + t) / 2, z + c], [(r - l) / 2, (t - b) / 2, thick], 0.0055), colour, { cell: 0.018, gloss: 0.05 });
    card(-0.13, 0.1, -0.04, 0.135, -0.007, 0.0065, rgb('#8FB98A')); card(-0.06, 0.12, -0.04, 0.112, 0.01, 0.0065, rgb('#F3E3C8')); // a note and a card
    s.add(slab([x, y - 0.012, z - 0.022], [0.152, 0.09, 0.0125], 0.0115), shade(leather, 0.85), { cell: 0.019, gloss: 0.2 });
    s.add(blend(0.012, slab([x, y - 0.02, z + 0.026], [0.152, 0.082, 0.014], 0.013), slab([x, y - 0.094, z + 0.002], [0.15, 0.014, 0.036], 0.0135)), leather, { cell: 0.018, gloss: 0.2 });
    s.add(slab([x + 0.108, y - 0.018, z + 0.04], [0.048, 0.03, 0.0095], 0.009), shade(leather, 1.35), { cell: 0.014, gloss: 0.2 });
    s.add(egg(x + 0.082, y - 0.018, z + 0.049, 0.014, 0.014, 0.007), rgb('#F2C14B'), { cell: 0.006, gloss: 0.6 });
    s.warp = null;
    // Fingers behind the wallet, thumb in front of it
    const back = (u, v) => lean([x + u, y + v, z - 0.052]), front = (u, v) => lean([x + u, y + v, z + 0.052]), root = down(arm, 0.8), heel = lean([x + 0.168, y - 0.075, z - 0.028]);
    s.add(blend(0.014, limb(root, heel, 0.037, 0.04), limb(heel, back(0.11, -0.03), 0.038, 0.026), ...[0.04, 0.006, -0.028, -0.062].map((v) => chain([back(0.12, v * 0.8 - 0.02), back(0.03, v)], 0.0175)),
      chain([heel, lean([x + 0.178, y - 0.058, z + 0.03]), front(0.142, -0.036)], 0.0205)), LOOK.skin, HAND);
    COINS.forEach(([cx, cy, cz], n) => {
      s.joint = PROP + n; s.warp = tilt([cx, cy, cz], [-0.35, 0.35 - n * 0.35, 0]);
      s.drum([cx, cy, cz - 0.0135], [cx, cy, cz + 0.0135], 0.104, 0.004, [0.72, 0.32, 0.0], { gloss: 0.5 });
      s.cord(Array.from({ length: 14 }, (_, i) => [cx + Math.cos(i / 14 * tau) * 0.103, cy + Math.sin(i / 14 * tau) * 0.103, cz]), 0.02, [0.42, 0.14, 0.0], { closed: true, steps: 3, sides: 10, gloss: 0.5 });
      s.warp = null;
    });
  }

  // A shopping bag. Its handles meet in the fist at `grip`; the bag itself hangs `across` and `forward` of it.
  function bag(s, joint, grip, across, forward, w, h, d, colour, label) {
    s.joint = joint;
    const x = grip[0] + across, z = grip[2] + forward, top = grip[1] - 0.15, a = w / 2, b = d / 2, mid = top - h / 2;
    const taper = (f) => { const g = (p, q, r) => { const k = 0.93 + 0.14 * (q - mid) / h; return f(x + (p - x) / k, q, z + (r - z) / k) * 0.86; }; g.box = f.box.map(([p, q, r], i) => [p + (i ? 0.02 : -0.02), q, r + (i ? 0.01 : -0.01)]); return g; };
    const sides = within(0.01, slab([x, mid + 0.03, z], [a, h / 2 + 0.03, b], 0.024), (p, q) => q - top);
    s.add(taper(carve(0.008, sides, slab([x, top + 0.03, z], [a - 0.019, 0.06, b - 0.019], 0.014))), colour, { cell: 0.0165 });
    s.add(slab([x, top - h * 0.51, z + b * 0.935], [a * 0.5, h * 0.19, 0.011], 0.0095), label, { cell: 0.017 });
    s.add(blend(0.025, egg(x - a * 0.34, top - 0.008, z, a * 0.42, 0.045, b * 0.62), egg(x + a * 0.32, top - 0.004, z + b * 0.1, a * 0.44, 0.05, b * 0.6), egg(x, top + 0.008, z - b * 0.1, a * 0.4, 0.045, b * 0.55)), rgb('#FFF6EA'), { gloss: 0 }); // tissue paper
    for (const f of [-1, 1]) {
      const y = grip[1], strap = [[x - a * 0.5, top - 0.02, z + f * b * 0.8], [x - a * 0.46, top + 0.045, z + f * b * 0.66]], other = strap.map(([p, q, r]) => [2 * x - p, q, r]).reverse(), g = grip[2] + f * 0.006;
      s.cord([...strap, [grip[0] - 0.034, y - 0.016, g], [grip[0], y - 0.002, g], [grip[0] + 0.034, y - 0.016, g], ...other], 0.0085, shade(colour, 0.7), { sides: 7, steps: 4 });
    }
  }

  /* ------------------------------------------------------------------ Poses */

  // Each arm at rest: shoulder, elbow, hand. `loop` says where the hands go from there, `f` running once round
  // (0 to 2 pi) every loop. `gaze` is how far she may turn towards the cursor: head sideways, head up and down, eyes.
  const { sin, cos } = Math;
  const POSES = {
    vr: {
      mood: 'laugh', headset: true, nod: -0.2, gaze: [0.36, 0.16, 0],
      left: { S: [0.2, 0.9, 0], E: [0.345, 0.72, 0.09], H: [0.25, 0.83, 0.29] }, right: { S: [-0.2, 0.9, 0], E: [-0.36, 0.76, 0.09], H: [-0.32, 0.95, 0.27] },
      hold(s) { for (const [arm, joint, side] of [[this.left, LEFT_FORE, 1], [this.right, RIGHT_FORE, -1]]) { const at = palm(arm, [-0.16 * side, 1, 0], [-side, 0, 0]); controller(s, joint, at); grasp(s, at); } },
      loop: (f) => ({ left: [0.045 * cos(f), -0.05 * sin(f + 1.1), -0.075 * sin(f)], right: [-0.05 * cos(f), 0.06 * sin(f + 1.1), 0.075 * sin(f)], turn: 0.13 * sin(f - 0.5) }),
      wave: [[-0.85, 0.3, 0.42], [-0.42, 1, 0.3], 0.3], // a little further out, so the controller clears her hair
    },
    wallet: {
      mood: 'smile', nod: -0.12, gaze: [0.13, 0.07, 1],
      left: { S: [0.2, 0.9, 0], E: [0.33, 0.71, 0.08], H: [0.24, 0.79, 0.29] }, right: { S: [-0.2, 0.9, 0], E: [-0.31, 0.7, -0.02], H: [-0.29, 0.49, 0.05] },
      hold(s) { wallet(s, this.left); s.joint = RIGHT_FORE; open(s, palm(this.right, [1, 0, 0], [0, 0, -1])); }, thumb: [1, 0, 0.15],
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
        for (const [arm, joint, side] of [[this.left, LEFT_FORE, 1], [this.right, RIGHT_FORE, -1]]) { s.joint = joint; grasp(s, palm(arm, [-side, 0, 0], [0, 0, -1])); }
      },
      loop: (f) => ({ left: [0.02 * sin(f), 0.012 * (1 - cos(2 * f)), 0.085 * sin(f)], right: [0.02 * sin(f), 0.012 * (1 - cos(2 * f)), -0.085 * sin(f)], turn: -0.03 * sin(f) }),
      wave: [[-0.7, 0.35, 0.55], [-0.35, 1, 0.3], 0.16], // slower and smaller, with a bag in that hand
    },
  };

  const body = new Clay(phone ? 1.3 : 1), jobs = []; // see `build`
  const people = world.isles.map((isle, n) => {
    const place = PLACES[isle.id], pose = POSES[place.pose];
    const [x, y, z] = isle.deck(...place.at), yaw = isle.home.yaw + (Math.PI / 4 - isle.home.yaw) * place.turn;
    const part = (make, lean = null) => jobs.push(() => { body.place(x, y, z, yaw, SIZE); body.base = n * JOINTS; body.warp = lean; make(body); });
    part(legs); part((s) => hoodie(s, pose)); part((s) => pose.hold(s)); part((s) => head(s, pose.mood, pose.headset), tilt(NECK, [pose.nod, 0, 0]));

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
  const sky = { value: new THREE.Color() }, SUNRISE = new THREE.Color(0.95, 0.93, 0.9), SUNSET = new THREE.Color(0.8, 0.5, 0.36); // what shiny things reflect
  const matte = new THREE.MeshLambertMaterial({ vertexColors: true });
  matte.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { joints: { value: joints }, fill, sky });
    s.fragmentShader = 'uniform vec3 fill, sky; varying float vGloss;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `
      vec3 away = reflect(vec3(0., 0., -1.), normal); away.y = mix(away.y, 1., smoothstep(.55, .75, normal.y)); // straight up is sky too
      float rim = .1 + .9 * pow(1. - clamp(normal.z, 0., 1.), 3.), lamp = pow(max(dot(away, normalize(vec3(-.42, .72, .55))), 0.), mix(5., 26., vGloss));
      float glass = smoothstep(.93, 1., vGloss) * pow(smoothstep(-.35, 1.05, away.y - .3 * away.x), 1.6) * .42; // the sky in the visor
      totalEmissiveRadiance += diffuseColor.rgb * fill + sky * vGloss * (rim * smoothstep(-.3, .9, away.y) * .55 + lamp * .32 + glass);`);
    s.vertexShader = `attribute vec4 joint; uniform mat4 joints[${joints.length}]; varying float vGloss;\n` + s.vertexShader
      .replace('#include <beginnormal_vertex>', 'vGloss = joint.w; mat4 J = joints[int(joint.x + .5)] * (1. - joint.z) + joints[int(joint.y + .5)] * joint.z; vec3 objectNormal = normalize(mat3(J) * normal);')
      .replace('#include <begin_vertex>', 'vec3 transformed = (J * vec4(position, 1.)).xyz;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n#ifdef USE_SHADOWMAP\nworldPosition.xyz += objectNormal * .035;\n#endif'); // no speckles from her own shadow
  };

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
  const group = new THREE.Group(); group.add(feet);

  // Shaping the clay takes a moment, so it happens in small steps once the lake is on screen.
  async function build() {
    let since = performance.now();
    for (const job of jobs.splice(0)) { job(); if (performance.now() - since > 40) { await new Promise((next) => setTimeout(next)); since = performance.now(); } }
    const mesh = body.mesh(matte);
    mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; // her shadow is drawn once, at rest
    group.add(mesh);
  }

  /* ----------------------------------------------------------------- Moving */

  const q = new THREE.Quaternion(), e = new THREE.Euler(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3();
  const ORIGIN = new THREE.Vector3(), EYE_CENTRE = new THREE.Vector3(0, CENTRE, 0), NECK_AT = V(NECK), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion();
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

  // The forearm follows the upper arm, bends to its own direction `to`, and rolls about itself by `roll`.
  function turnFore(out, arm, upper, to, roll) {
    out.setFromUnitVectors(d.copy(arm.rest[1]).applyQuaternion(upper), to).multiply(upper);
    return roll ? out.premultiply(q.setFromAxisAngle(to, roll)) : out;
  }
  for (const p of people) { // how far the waving forearm rolls: an open palm faces the viewer, a closed hand keeps what it holds upright
    const arm = p.right, [up, fore] = p.raised, thumb = p.pose.thumb, side = V(thumb || [0, 1, 0]);
    if (!thumb) side.addScaledVector(arm.rest[1], -side.dot(arm.rest[1])).applyQuaternion(q.setFromUnitVectors(arm.rest[1], fore));
    const now = V(thumb ? [1, 0, 0] : [0, 1, 0]); now.addScaledVector(arm.rest[1], -now.dot(arm.rest[1])).applyQuaternion(turnFore(q3, arm, q2.setFromUnitVectors(arm.rest[0], up), fore, 0));
    side.addScaledVector(fore, -side.dot(fore)); arm.roll = Math.atan2(c.crossVectors(now, side).dot(fore), now.dot(side)); p.left.roll = 0;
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
    pivot(J(EYES), J(HEAD), spin(-0.066 * eyeY, 0.082 * eyeX, 0), EYE_CENTRE); // sliding along the curve of her face

    p.flag.copy(p.raised[1]); p.flag.x += kind.wave[2] * sin(p.beat) * live;
    for (const [arm, step, wave] of [[p.left, now.left, 0], [p.right, now.right, w]]) {
      reach(arm, arm.step.set(...step).multiplyScalar(live).add(arm.H), [p.raised[0], p.flag], wave);
      q2.setFromUnitVectors(arm.rest[0], arm.upper); turnFore(q3, arm, q2, arm.fore, arm.roll * wave);
      pivot(J(arm.joint), trunk, q2, arm.S); pivot(J(arm.joint + 1), trunk, q3, arm.E, arm.elbow);
      pivot(J(ELBOW + (arm === p.left ? 0 : 1)), trunk, q.slerpQuaternions(q2, q3, 0.5), arm.E, arm.elbow); // halfway, so the sleeve bends without a pinch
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
    group, people, build, update, joints, LOOP,
    setNight(n) { fill.value.lerpColors(DAY, DUSK, n); sky.value.lerpColors(SUNRISE, SUNSET, n); },
    // She waves for about two seconds, after `wait` seconds.
    wave(id, wait = 0) { const p = find(id); if (!wait || p.wavesFor <= 0) { p.wavesFor = 2; p.wait = wait; } },
    rest(id) { find(id).wavesFor = 0; },
    // Under the cursor: she waves for as long as it stays, and at least once.
    hover(id) { for (const p of people) { const on = p.isle.id === id; if (on && !p.hovered && !still) { p.wavesFor = 1.5; p.wait = 0; } p.hovered = on; } },
    // Only she looks towards a point: `x` to the right and `y` above her eyes, in the size of the scene. No id: nobody does.
    look(id, x, y) { for (const p of people) { p.watching = p.isle.id === id; if (p.watching) p.aim = [x, y]; } },
  };
});
