// The 3D lake. If anything here cannot run, the page keeps showing the plain project list.
(() => {
  const root = document.documentElement, list = document.querySelector('[data-view="list"]'), lakeAgain = document.querySelector('[data-view="lake"]');
  if (!window.canLake) return; // set in <head> when WebGL 2 is available
  const giveUp = (why) => { console.warn('Showing the project list instead of the 3D lake:', why); root.classList.remove('lake', 'ready', 'can-lake'); };
  const remember = (view) => { try { sessionStorage.setItem('view', view); } catch { /* private mode */ } };
  let resume = null; // set once the lake is running
  const open = () => { root.classList.add('lake'); try { resume ? resume() : start(); } catch (error) { giveUp(error); } };

  root.classList.add('can-lake');
  list.addEventListener('click', () => { root.classList.remove('lake'); remember('list'); document.querySelector('.projects a').focus(); });
  lakeAgain.addEventListener('click', () => { remember('lake'); open(); list.focus(); });
  if (root.classList.contains('lake')) open();

  function start() {
    const stage = document.querySelector('.stage'), canvas = stage.querySelector('canvas');
    const visit = document.querySelector('.visit'), title = visit.querySelector('h2'), enter = visit.querySelector('.enter'), leave = visit.querySelector('.leave');
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    const coarse = matchMedia('(pointer: coarse)').matches;
    const { build, frame: hangFrame, smooth } = LakeModels;
    const stacked = matchMedia('(max-width: 640px), (max-width: 860px) and (orientation: portrait)'); // same rule as in lake.css
    const header = document.querySelector('.top');

    /* -------------------------------------------------------------- Scene */

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    renderer.toneMapping = THREE.AgXToneMapping;
    renderer.toneMappingExposure = 1.5;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false; // nothing solid moves, so shadows are drawn once

    const scene = new THREE.Scene();
    const layout = innerWidth / innerHeight > 1.05 ? 'wide' : 'tall';
    const world = build(layout);
    const lamplight = () => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); // keeps its amber
    const matte = new THREE.MeshLambertMaterial({ vertexColors: true });
    const solid = world.solid.mesh(matte);
    solid.castShadow = solid.receiveShadow = true;
    const lights = world.lights.mesh(lamplight());
    scene.add(solid, lights);

    // Sunrise: a low sun from the left under a soft blue sky. Sunset: moonlight from the right,
    // and the lamps take over. One lamp in the sky plays both, crossing over while it is dark.
    const SUN = { from: new THREE.Vector3(-0.62, 0.62, 1).normalize(), colour: '#FFD2A4', strength: 4.3 };
    const MOON = { from: new THREE.Vector3(1.05, 0.95, -0.42).normalize(), colour: '#AEB9F4', strength: 1.9 };
    const AIR = { sky: ['#CBDAEE', '#7C86D2'].map((c) => new THREE.Color(c)), ground: ['#A3917A', '#5B4A70'].map((c) => new THREE.Color(c)), strength: [2.05, 1.75] };
    const sun = new THREE.DirectionalLight(), air = new THREE.HemisphereLight();
    sun.castShadow = true;
    Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 10, far: 130 });
    sun.shadow.mapSize.setScalar(Math.min(coarse ? 2048 : 4096, renderer.capabilities.maxTextureSize));
    sun.shadow.radius = 4;
    sun.shadow.normalBias = 0.05;
    sun.shadow.bias = -0.0006;
    scene.add(sun, air);

    let hour = 0, up = null; // 0 is sunrise, 1 is sunset
    function setHour(n) {
      hour = n;
      const now = n < 0.5 ? SUN : MOON;
      if (up !== now) { up = now; sun.position.copy(now.from).multiplyScalar(70); sun.color.set(now.colour); renderer.shadowMap.needsUpdate = true; }
      sun.intensity = now.strength * smooth(0, 0.5, Math.abs(n - 0.5));
      air.color.lerpColors(...AIR.sky, n); air.groundColor.lerpColors(...AIR.ground, n);
      air.intensity = AIR.strength[0] + (AIR.strength[1] - AIR.strength[0]) * n;
      water.setNight(n); crew.setNight(n);
      lights.material.color.setScalar(0.85 + 0.4 * n);
      for (const isle of world.isles) glow(isle);
    }
    function glow(isle) {
      const k = isle.shine * (0.9 + 0.3 * hour);
      isle.window.material.color.setRGB(k, k * 0.98, k);
      isle.lamp.intensity = (6 + 17 * hour) * isle.shine ** 2;
    }

    for (const isle of world.isles) {
      isle.shine = 1; isle.shineGoal = 1;
      isle.window = isle.glow.mesh(lamplight());
      isle.lamp = new THREE.PointLight('#FFAE5C', 1, 9, 1.6);
      const { x, y, z, dir } = isle.home;
      isle.lamp.position.set(x + dir[0] * 2.9, y + 1.25, z + dir[1] * 2.9);
      scene.add(isle.window, isle.lamp);
    }

    /* ------------------------------------------------------------- Camera
       True isometric: the angle never changes. `view` is where it looks on the
       water and how many screen pixels one unit takes up.                    */

    const SIN = Math.sqrt(1 / 3), COS = Math.sqrt(2 / 3), R2 = Math.SQRT1_2;
    const across = (x, z) => (x - z) * R2, along = (x, z) => -(x + z) * R2;
    const back = new THREE.Vector3(1, 1, 1).normalize();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 260);
    const view = { u: 0, v: 0, k: 30 };          // u right, v away (both on the water), k pixels per unit
    let width = 1, height = 1, home = { ...view }, drawnAt = '';

    const spot = (x, y, z) => ({ // world place to screen pixels
      left: width / 2 + (across(x, z) - view.u) * view.k,
      top: height / 2 - ((along(x, z) - view.v) * SIN + y * COS) * view.k,
    });
    function aimCamera() {
      const x = (view.u - view.v) * R2, z = (-view.u - view.v) * R2;
      camera.position.set(x, 0, z).addScaledVector(back, 110);
      camera.lookAt(x, 0, z);
      camera.left = -width / 2 / view.k; camera.right = -camera.left;
      camera.top = height / 2 / view.k; camera.bottom = -camera.top;
      camera.updateProjectionMatrix();
    }

    // Everything worth seeing, in screen directions, for framing and for limits.
    const bounds = world.isles.reduce((b, i) => {
      const u = across(i.x, i.z), v = along(i.x, i.z), r = i.r * 1.04;
      return { l: Math.min(b.l, u - r), r: Math.max(b.r, u + r), b: Math.min(b.b, v * SIN - r * SIN - 0.4), t: Math.max(b.t, v * SIN + r * SIN + 4.4) };
    }, { l: 99, r: -99, b: 99, t: -99 });

    function frameAll() {
      const small = stacked.matches, short = height < 480, under = short ? 66 : small ? header.offsetHeight + 4 : 92, bottom = short ? 26 : small ? 62 : 48, side = width < 700 ? 8 : 36;
      const fit = (top) => Math.min((width - side * 2) / (bounds.r - bounds.l), (height - top - bottom) / (bounds.t - bounds.b));
      const top = under + (small ? Math.max(0, 80 - 3.2 * fit(under + 40)) : 0), k = fit(top); // room for the first name tag on tiny screens
      return { u: (bounds.l + bounds.r) / 2, v: ((bounds.b + bounds.t) / 2 + (top - bottom) / 2 / k) / SIN, k };
    }
    function frameIsle(isle) {
      const { x, y, z, dir } = isle.home, small = width < 700, beside = height < 480 && width > 640; // same rule as in lake.css
      const top = beside ? 54 : stacked.matches ? header.offsetHeight + 4 : 84, panel = beside ? 48 : width < 700 ? 200 : 222;
      const k = Math.min(width / (small ? 7.6 : 13), (height - top - panel) / 7.2); // fits between menu and panel
      return { u: across(x + dir[0] * 0.8, z + dir[1] * 0.8) + (beside ? 150 / k : 0), v: along(x, z) + (y * COS + 1.55 - (panel - top) / 2 / k) / SIN, k };
    }
    const limit = (v) => {
      v.k = Math.min(Math.max(v.k, home.k * 0.8), Math.max(110, home.k * 3.2));
      v.u = Math.min(Math.max(v.u, bounds.l), bounds.r);
      v.v = Math.min(Math.max(v.v, bounds.b / SIN), bounds.t / SIN);
      return v;
    };

    let glide = null;
    function glideTo(goal, instant) {
      if (instant || calm.matches) { Object.assign(view, goal); glide = null; wake(); return; }
      const far = Math.hypot(goal.u - view.u, goal.v - view.v) + 14 * Math.abs(Math.log(goal.k / view.k));
      glide = { from: { ...view }, goal, start: 0, time: Math.min(1900, 900 + far * 28) };
      wake();
    }
    function moveGlide(now) {
      glide.start ||= now;
      const t = Math.min(1, (now - glide.start) / glide.time), e = t < 0.5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2;
      const { from, goal } = glide, k = from.k * (goal.k / from.k) ** e;
      // Pan in step with the zoom, so the cottage drifts to the middle in one smooth line.
      const m = Math.abs(goal.k - from.k) < 0.01 ? e : (1 / from.k - 1 / k) / (1 / from.k - 1 / goal.k);
      view.u = from.u + (goal.u - from.u) * m; view.v = from.v + (goal.v - from.v) * m; view.k = k;
      if (t === 1) { Object.assign(view, goal); glide = null; }
    }

    /* --------------------------------------------------------------- Water
       The view direction is fixed, so what the lake mirrors at each point never
       changes. The reflection is therefore painted once into a texture (one for
       each time of day) and only rippled after that.                         */

    const water = LakeWater(world, { layout, coarse, sunFrom: SUN.from });
    const life = LakeLife(world, { layout, coarse, ripple: water.ripple });
    const crew = LakePeople(world, { layout }); // the character on each deck
    scene.add(water.mesh);

    const mirrors = {};
    function paintMirror(night) {
      const name = night ? 'mirrorNight' : 'mirrorDay', now = hour;
      if (mirrors[name]) return;
      const wide = bounds.r - bounds.l + 6, tall = bounds.t - bounds.b + 14, size = Math.min(coarse ? 1024 : 2048, renderer.capabilities.maxTextureSize);
      const w = wide > tall ? size : Math.round(size * wide / tall), h = wide > tall ? Math.round(size * tall / wide) : size;
      const mirror = mirrors[name] = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: coarse ? 2 : 4 });
      const u = (bounds.l + bounds.r) / 2, v = (bounds.b + bounds.t) / 2 / SIN - 4, x = (u - v) * R2, z = (-u - v) * R2;
      const eye = new THREE.OrthographicCamera(-wide / 2, wide / 2, tall / 2, -tall / 2, 1, 260);
      eye.position.set(x + back.x * 110, -back.y * 110, z + back.z * 110); // the camera, seen in the mirror
      eye.lookAt(x, 0, z);
      eye.updateMatrixWorld();
      water.mesh.visible = life.group.visible = crew.group.visible = false;
      setHour(night ? 1 : 0);
      renderer.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.02)];
      renderer.setRenderTarget(mirror); renderer.setClearColor(0, 0); renderer.clear();
      renderer.render(scene, eye);
      renderer.setRenderTarget(null); renderer.clippingPlanes = [];
      water.mesh.visible = life.group.visible = crew.group.visible = true;
      setHour(now);
      const { uniforms } = water;
      uniforms[name].value = mirror.texture;
      uniforms.mirrorDay.value ||= mirror.texture; uniforms.mirrorNight.value ||= mirror.texture;
      uniforms.mirrorAt.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 1, 0, 0, 0, 0, 1).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
    }

    /* --------------------------------------------------------- Paintings
       Each lies under the canvas and shows through a clear opening in its frame.
       The view never turns, so a flat CSS transform lines up with it exactly. */

    const rack = stage.querySelector('.paintings'), clear = new THREE.MeshBasicMaterial({ color: 0, opacity: 0, blending: THREE.NoBlending });
    const hung = [];
    for (const isle of world.isles) {
      const box = document.createElement('div');
      Paintings.hang(box, isle.id).then((ratio) => {
        const { frame, opening, corners } = hangFrame(isle, ratio);
        rack.append(box);
        scene.add(frame.mesh(isle.window.material), opening.mesh(clear));
        hung.push({ box, corners, w: 240, h: 240 / ratio });
        drawnAt = ''; wake();
      });
    }
    function placePaintings() {
      for (const { box, corners, w, h } of hung) {
        const [a, b, c] = corners.map((p) => spot(...p));
        box.style.transform = `matrix(${[(b.left - a.left) / w, (b.top - a.top) / w, (c.left - a.left) / h, (c.top - a.top) / h, a.left, a.top].map((n) => n.toFixed(5))})`;
      }
    }

    /* ------------------------------------------------------- Time of day */

    let dusk = null; // the fade in progress
    addEventListener('modechange', () => {
      const to = root.dataset.mode === 'sunset' ? 1 : 0;
      paintMirror(to === 1);
      if (calm.matches || !watching()) { dusk = null; setHour(to); } else dusk = { from: hour, to, start: 0 };
      wake();
    });
    function moveDusk(now) {
      dusk.start ||= now;
      const t = Math.min(1, (now - dusk.start) / 1900);
      setHour(dusk.from + (dusk.to - dusk.from) * smooth(0, 1, t));
      if (t === 1) dusk = null;
    }

    /* ------------------------------------------------------------ Labels */

    const tags = new Map(world.isles.map((isle) => {
      const tag = stage.querySelector(`[data-isle="${isle.id}"]`);
      tag.addEventListener('click', () => choose(isle, true));
      for (const [on, off] of [['pointerenter', 'pointerleave'], ['focus', 'blur']]) {
        tag.addEventListener(on, () => light(isle)); tag.addEventListener(off, () => light(null));
      }
      return [isle, tag];
    }));
    function placeTags() {
      for (const [isle, tag] of tags) {
        const p = spot(isle.home.x, isle.top, isle.home.z);
        tag.style.transform = `translate(${p.left.toFixed(1)}px, ${p.top.toFixed(1)}px)`;
      }
    }

    /* ---------------------------------------------------------- Choosing */

    let chosen = null, lit = null;
    function light(isle) { lit = isle; for (const i of world.isles) i.shineGoal = i === lit || i === chosen ? 1.3 : 1; wake(); }

    function choose(isle, fromTag, instant) {
      chosen = isle; light(isle);
      title.textContent = tags.get(isle).textContent.trim();
      enter.href = `pages/${isle.id}.html`;
      visit.hidden = false; visit.dataset.isle = isle.id;
      root.classList.add('visiting');
      glideTo(frameIsle(isle), instant);
      if (fromTag) enter.focus({ preventScroll: true });
      if (!calm.matches) crew.wave(isle.id, instant ? 0.6 : 0.9); // hello, as the cottage comes closer
    }
    function release(goHome) {
      if (!chosen) return;
      const tag = tags.get(chosen), hadFocus = visit.contains(document.activeElement);
      chosen = null; light(null);
      visit.hidden = true;
      root.classList.remove('visiting');
      if (goHome) glideTo(home);
      if (hadFocus) tag.focus({ preventScroll: true });
    }
    leave.addEventListener('click', () => release(true));
    addEventListener('keydown', (e) => { if (e.key === 'Escape') release(true); });

    const under = (left, top) => world.isles.find((isle) => { // generous: roof to front steps, and some air
      const { x, y, z, dir } = isle.home, foot = spot(x + dir[0] * 1.2, y, z + dir[1] * 1.2), k = view.k, slack = coarse ? 14 : 6;
      return Math.abs(left - foot.left) < 2.9 * k + slack && top < foot.top + 1.9 * k + slack && top > foot.top - 4.3 * k - slack;
    });

    const personAt = (left, top) => crew.people.find(({ at: [x, y, z], tall, wide }) => {
      const foot = spot(x, y, z), k = view.k, slack = coarse ? 12 : 5;
      return Math.abs(left - foot.left) < wide * k + slack && top < foot.top + 0.4 * k + slack && top > foot.top - tall * COS * k - slack;
    })?.isle;
    // Up close, she looks towards the cursor, or towards the last tap. A few seconds without either, or
    // leaving the cottage, and she goes back to what she was doing.
    const LOOKS_FOR = 3000;
    let seen = null; // where and when
    const near = () => chosen && !glide;
    addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') seen = { left: e.clientX, top: e.clientY, when: performance.now() }; });
    addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch' && near()) seen = { left: e.clientX, top: e.clientY, when: performance.now() }; });
    document.documentElement.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') seen = null; });
    function lookAround() {
      if (!near() || !seen || calm.matches || performance.now() - seen.when > LOOKS_FOR) return crew.look(null);
      const { at: [x, y, z], eyes } = crew.people.find((p) => p.isle === chosen), face = spot(x, y + eyes, z);
      crew.look(chosen.id, (seen.left - face.left) / view.k, (face.top - seen.top) / view.k);
    }

    let lower;
    function greet(isle) { // a tap on her
      crew.wave(isle.id); wake();
      clearTimeout(lower);
      if (calm.matches) lower = setTimeout(() => { for (const i of world.isles) crew.rest(i.id); wake(); }, 2000); // no motion: a raised hand, then down
    }

    /* ------------------------------------------------------- Drag and zoom */

    const touches = new Map();
    let moved = 0, pinch = 0, met = null, settled = false;
    function meet(isle = null) { if (isle !== met) { met = isle; crew.hover(isle?.id); wake(); } }
    const at = (e) => { const r = canvas.getBoundingClientRect(); return { left: e.clientX - r.left, top: e.clientY - r.top }; };
    const takeOver = () => { glide = null; if (chosen) release(false); };
    function zoomAt(p, factor) {
      const before = { u: view.u + (p.left - width / 2) / view.k, v: view.v - (p.top - height / 2) / view.k / SIN };
      view.k *= factor; limit(view);
      view.u = before.u - (p.left - width / 2) / view.k; view.v = before.v + (p.top - height / 2) / view.k / SIN;
      limit(view); wake();
    }
    // Listening on the stage means a drag may also start on a name tag.
    const isleOf = (e, p) => { const tag = e.target.closest('[data-isle]'); return tag?.matches('button') ? world.isles.find((i) => i.id === tag.dataset.isle) : personAt(p.left, p.top) || under(p.left, p.top); };
    // Ripples: every so often along the cursor's way across open water, and wherever a finger lands.
    const lakeAt = (p) => { const u = view.u + (p.left - width / 2) / view.k, v = view.v - (p.top - height / 2) / view.k / SIN; return v < water.horizon && { x: (u - v) * R2, z: (-u - v) * R2 }; };
    let wet = { x: 1e3, z: 0, when: 0 };
    function ripple(p, strength, apart) {
      if (calm.matches) return;
      const w = lakeAt(p), now = performance.now();
      if (!w || now - wet.when < 90 || Math.hypot(w.x - wet.x, w.z - wet.z) < apart || world.shoreDistance(w.x, w.z) < 0.15) return;
      water.ripple(w.x, w.z, strength); wet = { ...w, when: now }; wake();
    }
    stage.addEventListener('pointerdown', (e) => {
      if ((e.pointerType === 'mouse' && e.button) || e.target.closest('.visit, .foot button')) return;
      if (!touches.size) moved = 0;
      touches.set(e.pointerId, at(e)); pinch = 0;
      if (touches.size === 1 && !e.target.closest('button')) ripple(at(e), 1.3, 0);
    });
    stage.addEventListener('pointermove', (e) => {
      const last = touches.get(e.pointerId), p = at(e);
      if (!last) {
        if (e.pointerType !== 'mouse') return;
        const isle = (!e.target.closest('.visit, .foot button') && isleOf(e, p)) || null;
        if (isle !== lit) light(isle);
        meet(e.target === canvas ? personAt(p.left, p.top) : null);
        canvas.style.cursor = isle ? 'pointer' : '';
        if (e.target === canvas) ripple(p, 0.55, Math.max(0.9, 34 / view.k));
        return;
      }
      const dx = p.left - last.left, dy = p.top - last.top;
      moved += Math.hypot(dx, dy);
      touches.set(e.pointerId, p);
      if (moved < 7) return; // still a tap
      if (!stage.hasPointerCapture(e.pointerId)) stage.setPointerCapture(e.pointerId); // also cancels the tag's click
      takeOver(); meet();
      const share = 1 / touches.size;
      view.u -= dx * share / view.k; view.v += dy * share / view.k / SIN;
      if (touches.size === 2) {
        const [a, b] = [...touches.values()], gap = Math.hypot(a.left - b.left, a.top - b.top);
        if (pinch) zoomAt({ left: (a.left + b.left) / 2, top: (a.top + b.top) / 2 }, gap / pinch);
        pinch = gap;
      }
      stage.classList.add('dragging');
      limit(view); wake();
    });
    const lift = (e) => {
      if (!touches.delete(e.pointerId)) return;
      pinch = 0; stage.classList.remove('dragging');
      if (e.type !== 'pointerup' || touches.size || moved >= 7) return;
      const p = at(e), who = personAt(p.left, p.top), tag = e.target.closest('button');
      if (tag) { // tags have their own click, but a phone also gives them taps that landed near them, on her
        const r = tag.querySelector('span')?.getBoundingClientRect();
        if (!who || !r || (e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom)) return;
      }
      settled = true;
      const isle = who || under(p.left, p.top);
      if (isle && isle !== chosen) choose(isle); else if (!isle) release(true);
      if (who) greet(who);
    };
    stage.addEventListener('pointerup', lift);
    // A tap dealt with above ends there. Otherwise it would go on to press whatever part of the panel has just opened under the finger.
    stage.addEventListener('touchend', (e) => { if (settled && e.cancelable) e.preventDefault(); settled = false; }, { passive: false });
    stage.addEventListener('pointercancel', lift);
    stage.addEventListener('pointerleave', () => { if (!touches.size) { light(null); meet(); } });
    stage.addEventListener('wheel', (e) => {
      e.preventDefault(); takeOver();
      const px = e.deltaY * (e.deltaMode ? 30 : 1);
      zoomAt(at(e), Math.exp(-Math.max(-160, Math.min(160, px)) * (e.ctrlKey ? 0.01 : 0.0016)));
    }, { passive: false });

    /* ------------------------------------------------------------ Drawing */

    let frame = 0, last = 0, clock = 0, awake = 0, sharp = Math.min(devicePixelRatio || 1, 2), slow = [];
    const wake = () => { awake = 12; frame ||= requestAnimationFrame(draw); };
    const watching = () => root.classList.contains('lake') && !document.hidden;

    function draw(now) {
      frame = 0;
      if (!watching()) { last = 0; return; }
      const busy = glide || awake-- > 0;
      const gap = last ? now - last : 16;
      if (!calm.matches || busy) frame = requestAnimationFrame(draw);
      if (!busy && gap < 30) return; // still water needs only 30 frames a second
      last = now;
      const dt = calm.matches ? 0 : Math.min(gap, 60) / 1000;
      clock += dt;
      if (dusk) { moveDusk(now); awake = 12; }
      if (glide) { moveGlide(now); awake = 12; }
      for (const isle of world.isles) {
        const step = (isle.shineGoal - isle.shine) * (calm.matches ? 1 : 0.12);
        if (!step) continue;
        if (Math.abs(step) > 0.002) { isle.shine += step; awake = Math.max(awake, 2); } else isle.shine = isle.shineGoal;
        glow(isle);
      }
      water.uniforms.time.value = clock;
      if (life.update(dt, clock, hour, view.k * renderer.getPixelRatio())) awake = Math.max(awake, 2); // a leap deserves every frame
      lookAround();
      if (crew.update(dt, clock, calm.matches)) awake = Math.max(awake, 2);
      const key = `${view.u},${view.v},${view.k},${width},${height}`;
      if (key !== drawnAt) { drawnAt = key; aimCamera(); placeTags(); placePaintings(); root.classList.toggle('near', view.k > home.k * 1.08 || view.v - home.v > 0.6 || Math.abs(view.u - home.u) > 3); }
      renderer.render(scene, camera);
      if (busy) easeOff(gap);
    }
    function easeOff(gap) { // drop resolution on devices that cannot keep up
      if (gap > 250 || slow.push(gap) < 24) return;
      const typical = slow.sort((a, b) => a - b)[12]; slow = [];
      if (typical > 30 && sharp > 1) { sharp = Math.max(1, sharp * 0.75); resize(); }
    }

    function resize() {
      const wasHome = Math.abs(view.k - home.k) < 0.01 && view.u === home.u && view.v === home.v;
      width = stage.clientWidth; height = stage.clientHeight;
      if (!width || !height) return;
      renderer.setPixelRatio(sharp); renderer.setSize(width, height, false);
      home = frameAll();
      if (chosen) { if (!glide) Object.assign(view, frameIsle(chosen)); } else if (wasHome) Object.assign(view, home);
      wake();
    }

    Object.assign(view, home); resize(); Object.assign(view, home);
    setHour(root.dataset.mode === 'sunset' ? 1 : 0);
    paintMirror(hour === 1);
    const arrived = world.isles.find((i) => `#${i.id}` === location.hash);
    if (arrived) choose(arrived, true, true); // coming back from that cottage's page
    new ResizeObserver(resize).observe(stage);
    document.addEventListener('visibilitychange', wake);
    calm.addEventListener('change', wake);
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); giveUp('the graphics context was lost'); });

    resume = () => { resize(); wake(); };
    draw(performance.now());
    root.classList.add('ready');
    // The fish, dolphins and fireflies join as soon as the graphics card has their shaders ready, and then she does.
    const join = (group) => renderer.compileAsync(group, camera, scene).then(() => { scene.add(group); renderer.shadowMap.needsUpdate = true; wake(); });
    join(life.group).then(crew.build).then(() => join(crew.group));
    window.lake = { // handy in the console
      view, info: renderer.info, world, spot, layout, life, crew, water, hour(n) { setHour(n); wake(); },
      skip(seconds) { for (let t = 0; t < seconds; t += 1 / 30) { clock += 1 / 30; water.uniforms.time.value = clock; life.update(1 / 30, clock, hour, view.k * renderer.getPixelRatio()); crew.update(1 / 30, clock, false); } wake(); },
    };
  }
})();
