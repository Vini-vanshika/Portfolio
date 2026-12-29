// Everything alive in the scene: fish, two dolphins, and at sunset fireflies and the glow around lamps.
// Places are written as [right, away] from the middle of the scene, like the islands in lake-models.js.
window.LakeLife = window.THREE && ((world, { layout, coarse, ripple }) => {
  const { Soup, rgb, shade, mix, random, smooth } = LakeModels, R2 = Math.SQRT1_2, tau = Math.PI * 2;

  // Loops: middle, size, and which way round. All stay in open water, clear of shores and bridges.
  const LOOPS = {
    wide: {
      dolphins: [{ at: [0.2, -5.6], size: [4.7, 2.7], way: 1, start: 0.6 }, { at: [0.6, -5.4], size: [3.7, 1.9], way: 1, start: 3.5 }],
      fish: [{ at: [-12.4, 8.7], size: [3.3, 1.7], way: 1 }, { at: [12.3, 8.6], size: [3.4, 1.8], way: -1 }, { at: [-1.4, -10.2], size: [3.4, 1.0], way: -1 }, { at: [4.9, -2.7], size: [1.0, 0.7], way: 1 }],
      school: 6, long: 0.62,
    },
    tall: {
      dolphins: [{ at: [7.7, -15.4], size: [1.8, 4.4], way: 1, start: 1.2 }, { at: [7.6, 16.4], size: [1.7, 4.2], way: -1, start: 4.4 }],
      fish: [{ at: [-7.1, 3.2], size: [1.2, 2.6], way: 1 }, { at: [6.6, 13.4], size: [1.2, 1.6], way: 1 }, { at: [-7.2, -6.6], size: [1.0, 1.3], way: -1 }, { at: [6.5, -20.6], size: [1.3, 1.5], way: 1 }],
      school: 4, long: 0.74,
    },
  }[layout];

  /* ------------------------------------------------------------ Underwater
     The lake is a solid plane, so nothing shows through it. Things below the surface are drawn a
     second time, slid along the line of sight up onto the surface, fading with depth.           */

  const SURFACE = `
    float deep = max(0., -w.y);
    w.xyz += (deep + .012) * vec3(1.);
    float ripple = sin(time * 1.7 + w.x * 3.1 + w.z * 2.3) * .03;
    w.x += ripple; w.z -= ripple;`;
  const under = (uniforms, vertexShader, strength, side) => new THREE.ShaderMaterial({
    uniforms: { night: { value: 0 }, time: { value: 0 }, ...uniforms }, vertexShader, transparent: true, depthWrite: false, side,
    fragmentShader: `
      uniform float night; varying vec3 tint; varying float depth;
      void main(){
        if (depth <= .001) discard;
        vec3 water = mix(vec3(.36, .56, .64), vec3(.13, .16, .36), night);
        gl_FragColor = vec4(mix(mix(tint, tint * vec3(.45, .50, .85), night), water, clamp(depth * .55, 0., .75)), ${strength.toFixed(2)} * exp(-depth * .95));
      }`,
  });

  /* ------------------------------------------------------------------ Fish */

  const FISH = ['#E08A55', '#F0DEC6', '#D9774E', '#6F8FA0', '#E9B36C'].map(rgb).map((c) => c.map((v) => Math.pow(v, 1 / 2.2)));
  const fish = (() => {
    const p = [], c = [], loop = [], swim = [], rnd = random(8);
    // Seen mostly from above: a slim body, side fins and a tail. x is sideways, z is forwards.
    const shape = [[0, 0.5], [0.13, 0.18], [0.1, -0.08], [0.03, -0.3], [0.13, -0.52], [0, -0.44]];
    const tris = [];
    for (const s of [-1, 1]) {
      for (let i = 0; i < shape.length - 1; i++) { const [a, b] = [shape[i], shape[i + 1]]; tris.push([[0, 0.07, a[1]], [s * a[0], 0, a[1]], [s * b[0], 0, b[1]]], [[0, 0.07, a[1]], [s * b[0], 0, b[1]], [0, i > 2 ? 0 : 0.07, b[1]]]); }
      tris.push([[s * 0.1, 0, 0.16], [s * 0.25, -0.03, -0.02], [s * 0.1, 0, 0.0]]);
    }
    for (const { at, size, way } of LOOPS.fish) for (let i = 0, turn = rnd() * tau; i < LOOPS.school; i++) {
      const colour = FISH[Math.floor(rnd() * FISH.length)], spread = 0.72 + rnd() * 0.5, length = Math.PI * (size[0] + size[1]);
      const l = [at[0] + (rnd() - 0.5) * 0.5, at[1] + (rnd() - 0.5) * 0.5, size[0] * spread, size[1] * spread];
      const s = [turn + (i + rnd() * 0.6) * 0.62 / Math.sqrt(size[0] * size[1]) , way * 0.42 / length * tau, LOOPS.long * (0.75 + rnd() * 0.5), 0.12 + rnd() * 0.3];
      for (const t of tris) for (const q of t) { p.push(...q); c.push(...shade(colour, q[1] > 0.03 ? 1.06 : 0.86)); loop.push(...l); swim.push(...s); }
    }
    const g = new THREE.BufferGeometry();
    for (const [name, list, n] of [['position', p, 3], ['hue', c, 3], ['loop', loop, 4], ['swim', swim, 4]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
    // The graphics card swims them round their loops, so they cost the page nothing.
    const m = new THREE.Mesh(g, under({}, `
      attribute vec3 hue; attribute vec4 loop, swim; uniform float time; varying vec3 tint; varying float depth;
      void main(){
        float a = swim.x + time * swim.y, flick = sin(time * 4.5 + swim.x * 11. + position.z * 5.) * (.5 - position.z) * .09;
        vec2 ahead = normalize(loop.zw * vec2(-sin(a), cos(a))) * sign(swim.y), side = vec2(ahead.y, -ahead.x);
        vec2 uv = loop.xy + loop.zw * vec2(cos(a), sin(a)) + (ahead * position.z + side * (position.x + flick)) * swim.z;
        vec4 w = vec4((uv.x - uv.y) * .70711, position.y * swim.z - swim.w, (-uv.x - uv.y) * .70711, 1.);
        ${SURFACE}
        tint = hue; depth = deep; gl_Position = projectionMatrix * viewMatrix * w;
      }`, 0.92, 2));
    m.frustumCulled = false; m.renderOrder = 1;
    return m;
  })();

  /* -------------------------------------------------------------- Dolphins */

  const BACK = rgb('#5E7C91'), FLANK = rgb('#93ABB8'), BELLY = rgb('#E6E2DA');
  function dolphinShape() { // nose towards +z, about two long
    const s = new Soup(), sides = 10;
    //            z      half width, height, middle
    const rings = [[0.96, 0.026, 0.02, -0.035], [0.9, 0.052, 0.036, -0.035], [0.8, 0.068, 0.052, -0.03], [0.74, 0.1, 0.1, 0.0], [0.62, 0.148, 0.155, 0.012], [0.42, 0.188, 0.2, 0.008], [0.14, 0.205, 0.225, 0], [-0.16, 0.18, 0.2, 0.004], [-0.46, 0.115, 0.14, 0.016], [-0.74, 0.052, 0.078, 0.022], [-0.94, 0.026, 0.036, 0.022]];
    const at = ([z, w, h, y], i) => { const a = i / sides * tau; return [Math.sin(a) * w, y + Math.cos(a) * h, z]; };
    const skin = (i) => { const up = Math.cos((i + 0.5) / sides * tau); return up > 0.35 ? shade(BACK, 0.94 + up * 0.1) : up > -0.35 ? FLANK : BELLY; };
    for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < sides; i++) s.quad(at(rings[r], i), at(rings[r + 1], i), at(rings[r + 1], i + 1), at(rings[r], i + 1), skin(i));
    const fin = (a, b, c, d, t, axis, tone) => { // a thin swept blade
      const n = [a, b, c, d], f = (k) => n.map((q) => q.map((v, i) => v + axis[i] * k * t)), [p, q] = [f(1), f(-1)];
      s.quad(p[0], p[1], p[2], p[3], tone); s.quad(q[3], q[2], q[1], q[0], tone);
      for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; s.quad(p[j], p[i], q[i], q[j], tone); }
    };
    fin([0, 0.17, 0.16], [0, 0.4, -0.13], [0, 0.4, -0.17], [0, 0.17, -0.16], 0.018, [1, 0, 0], shade(BACK, 0.86));
    for (const k of [-1, 1]) {
      const side = (list) => k > 0 ? list : [...list].reverse();
      fin(...side([[k * 0.15, -0.09, 0.42], [k * 0.4, -0.22, 0.14], [k * 0.37, -0.22, 0.09], [k * 0.15, -0.1, 0.22]]), 0.014, [0, 1, 0], shade(BACK, 0.94));
      fin(...side([[0, 0.022, -0.86], [k * 0.29, 0.022, -1.13], [k * 0.27, 0.022, -1.18], [0, 0.022, -1.04]]), 0.016, [0, 1, 0], shade(BACK, 0.9));
      s.box(k * 0.128 - 0.014, 0.03, 0.655, k * 0.128 + 0.014, 0.062, 0.69, [0.02, 0.03, 0.04]);
    }
    return s;
  }
  // Bends the body: x is how much it arches, y is the beat of the tail.
  const BEND = 'p.y += -bend.x * p.z * p.z + bend.y * smoothstep(.1, -1.1, p.z);';
  const shape = dolphinShape();
  const pod = LOOPS.dolphins.map((loop, i) => {
    const bend = { value: new THREE.Vector2() }, matte = new THREE.MeshLambertMaterial({ vertexColors: true });
    matte.onBeforeCompile = (s) => {
      s.uniforms.bend = bend;
      s.vertexShader = 'uniform vec2 bend;\n' + s.vertexShader.replace('#include <begin_vertex>', `vec3 p = position; ${BEND} vec3 transformed = p;`);
    };
    const body = shape.mesh(matte);
    const below = new THREE.Mesh(body.geometry, under({ bend }, `
      uniform vec2 bend; uniform float time; varying vec3 tint; varying float depth; attribute vec3 color;
      void main(){
        vec3 p = position; ${BEND}
        vec4 w = modelMatrix * vec4(p, 1.);
        ${SURFACE}
        tint = pow(color, vec3(.4545)) * (.86 + .14 * normal.y); depth = deep; gl_Position = projectionMatrix * viewMatrix * w;
      }`, 0.8, 0));
    for (const m of [body, below]) { m.matrixAutoUpdate = true; m.rotation.order = 'YXZ'; m.scale.setScalar(layout === 'wide' ? 1 : 1.1); m.frustumCulled = false; }
    below.renderOrder = 1;
    return { loop, body, below, bend, angle: loop.start, jump: -1, wait: 5 + i * 9, y: -0.3, pitch: 0 };
  });

  const JUMP = 1.75;
  function swim(d, dt, clock) {
    const { at, size, way } = d.loop, rnd = Math.random;
    if (d.jump < 0 && (d.wait -= dt) < 0) d.jump = 0;
    const leaping = d.jump >= 0, j = leaping ? d.jump : 0, w = leaping ? smooth(0, 0.16, j) * (1 - smooth(0.86, 1, j)) : 0;
    const other = pod.find((o) => o !== d && o.loop.way === way && o.loop.at[1] - at[1] < 1 && at[1] - o.loop.at[1] < 1);
    const lead = other ? ((other.angle - d.angle) * way % tau + tau) % tau / Math.PI - 1 : 0; // keeps two on one loop on opposite sides
    const speed = (0.95 + 1.35 * w) * (1 + 0.45 * lead);
    const du = -Math.sin(d.angle) * size[0] * way, dv = Math.cos(d.angle) * size[1] * way, l = Math.hypot(du, dv);
    d.angle += way * speed * dt / l;
    const u = at[0] + Math.cos(d.angle) * size[0], v = at[1] + Math.sin(d.angle) * size[1];
    const cruise = -0.32 + 0.2 * Math.sin(clock * 0.95 + d.loop.start * 2), arc = -0.75 + 8.6 * j * (1 - j);
    const y = cruise + (arc - cruise) * w, climb = dt > 0 ? (y - d.y) / dt : 0;
    const x = (u - v) * R2, z = (-u - v) * R2;
    if (leaping) {
      const nose = Math.sign(climb) * 0.45;
      if (d.y < 0 !== y < 0) { ripple(x + (du - dv) / l * R2 * nose, z + (-du - dv) / l * R2 * nose, 1.35); spray(x, z, (du - dv) / l * R2, (-du - dv) / l * R2, clock); }
      if ((d.jump += dt / JUMP) >= 1) { d.jump = -1; d.wait = 15 + rnd() * 9; }
    } else if (d.y < -0.2 && y >= -0.2) ripple(x, z, 0.5); // its back breaks the surface
    d.y = y;
    d.pitch += (Math.atan2(climb, speed * 1.5) - d.pitch) * Math.min(1, dt * 9);
    d.bend.value.set(0.05 * Math.sin(clock * 2.6 + d.loop.start) * (1 - w) + 0.2 * w, 0.1 * Math.sin(clock * 3.1 + d.loop.start) * (1 - w * 0.6));
    for (const m of [d.body, d.below]) { m.position.set(x, y, z); m.rotation.set(-d.pitch, Math.atan2(du - dv, -du - dv), 0); }
    d.below.visible = y < 1.1;
    return leaping;
  }

  /* ----------------------------------------------- Spray, fireflies, glow */

  const DROPS = 34;
  const points = (list, uniforms, vertexShader, fragmentShader, blending) => {
    const g = new THREE.BufferGeometry();
    for (const [name, n, data] of list) g.setAttribute(name, new THREE.Float32BufferAttribute(data, n));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { time: { value: 0 }, scale: { value: 1 }, ...uniforms }, vertexShader, fragmentShader, transparent: true, depthWrite: false, blending }));
    m.frustumCulled = false; m.renderOrder = 2; m.visible = false;
    return m;
  };
  const drops = (() => {
    const rnd = random(4), p = [], go = [];
    for (let i = 0; i < DROPS; i++) { const a = rnd() * tau, r = 0.25 + rnd() * 0.85; p.push(Math.cos(a) * 0.16, 0, Math.sin(a) * 0.16); go.push(Math.cos(a) * r, 1.5 + rnd() * 1.9, Math.sin(a) * r, 0.022 + rnd() * 0.034); }
    return points([['position', 3, p], ['go', 4, go]], { from: { value: new THREE.Vector4(0, 0, 0, -9) }, ahead: { value: new THREE.Vector2() }, night: { value: 0 } }, `
      attribute vec4 go; uniform float time, scale; uniform vec4 from; uniform vec2 ahead; varying float fade;
      void main(){
        float t = time - from.w; vec3 w = position + vec3(from.x, 0., from.z) + go.xyz * t + vec3(ahead.x, 0., ahead.y) * t * .7; w.y -= 2.9 * t * t;
        fade = step(0., w.y) * smoothstep(1.2, .5, t);
        gl_PointSize = go.w * scale * 2.; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
      }`, 'uniform float night; varying float fade; void main(){ float r = length(gl_PointCoord - .5); gl_FragColor = vec4(mix(vec3(1.), vec3(.68, .74, 1.), night), smoothstep(.5, .3, r) * fade * .8); }', 1);
  })();
  function spray(x, z, dx, dz, clock) { drops.material.uniforms.from.value.set(x, 0, z, clock); drops.material.uniforms.ahead.value.set(dx, dz); }

  const glows = (() => {
    const rnd = random(21), p = [], how = [];
    for (const isle of world.isles) {
      p.push(...isle.pane.map((v) => v + 0.5)); how.push(6.4, 0, 0);                       // each window
      for (const [x, y, z] of isle.lamps) { p.push(x + 0.1, y + 0.1, z + 0.1); how.push(1.7, 0, 0); } // each lantern
      for (let i = 0; i < (coarse ? 13 : 22); i++) {                                        // fireflies
        const a = rnd() * tau, r = isle.r * (0.45 + Math.sqrt(rnd()) * 0.72);
        p.push(isle.x + Math.cos(a) * r, 0.5 + rnd() * 2.3, isle.z + Math.sin(a) * r); how.push(0.30 + rnd() * 0.16, 1, rnd() * 60);
      }
    }
    return points([['position', 3, p], ['how', 3, how]], { night: { value: 0 } }, `
      attribute vec3 how; uniform float time, scale, night; varying vec4 light;
      void main(){
        vec3 w = position; float s = how.z, blink = 1.;
        if (how.y > .5) {
          w += vec3(sin(time * .31 + s) + .4 * sin(time * .83 + s * 2.), .55 * sin(time * .47 + s * 1.7), cos(time * .27 + s * 1.3) + .4 * cos(time * .71 + s)) * .7;
          blink = .12 + .88 * smoothstep(.1, .9, .5 + .5 * sin(time * (.8 + fract(s) * .7) + s * 6.));
        }
        light = how.y > .5 ? vec4(1., .86, .42, blink) : vec4(1., .56, .22, how.x > 3. ? .30 : .42);
        light.a *= night; gl_PointSize = how.x * scale; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.);
      }`, `
      varying vec4 light;
      void main(){ float r = length(gl_PointCoord - .5) * 2.; float a = exp(-r * r * 5.5) * smoothstep(1., .7, r) + (light.g > .8 ? smoothstep(.26, .10, r) : 0.); gl_FragColor = vec4(light.rgb, a * light.a); }`, 2);
  })();

  const all = [fish, ...pod.flatMap((d) => [d.body, d.below]), drops, glows];
  const group = new THREE.Group(); group.add(...all); // added to the scene by lake.js
  for (const d of pod) swim(d, 0, 0);

  return {
    group,
    // Moves everything on by dt seconds. Says whether a dolphin is in the air.
    update(dt, clock, night, scale) {
      let leaping = false;
      if (dt) for (const d of pod) leaping = swim(d, dt, clock) || leaping;
      for (const m of all) { const u = m.material.uniforms; if (u) { u.time.value = clock; if (u.night) u.night.value = night; if (u.scale) u.scale.value = scale; } }
      glows.visible = night > 0.02;
      drops.visible = clock - drops.material.uniforms.from.value.w < 1.2;
      return leaping;
    },
    leap(i = 0) { if (pod[i].jump < 0) pod[i].wait = 0; }, // for trying it out in the console
    LOOPS, pod,
  };
});
