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
    const { build, smooth, random } = LakeModels;

    /* -------------------------------------------------------------- Scene */

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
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
    scene.add(solid, world.lights.mesh(lamplight()));

    // Low sun from the left, cool sky from above, a little warmth bounced off the ground.
    const sunFrom = new THREE.Vector3(-0.62, 0.62, 1).normalize();
    const sun = new THREE.DirectionalLight('#FFCB8E', 4.6);
    sun.position.copy(sunFrom).multiplyScalar(70);
    sun.castShadow = true;
    Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 10, far: 130 });
    sun.shadow.mapSize.setScalar(Math.min(coarse ? 2048 : 4096, renderer.capabilities.maxTextureSize));
    sun.shadow.radius = 4;
    sun.shadow.normalBias = 0.05;
    sun.shadow.bias = -0.0006;
    scene.add(sun, new THREE.HemisphereLight('#C3CBD8', '#93805F', 1.9));

    for (const isle of world.isles) {
      isle.shine = 1; isle.shineGoal = 1;
      isle.window = isle.glow.mesh(lamplight());
      isle.lamp = new THREE.PointLight('#FFAE5C', 1, 7.5, 1.6);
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
      const small = width < 700, short = height < 480, top = short ? 72 : small ? 118 : 84, bottom = short ? 26 : small ? 64 : 50, side = small ? 8 : 36;
      const k = Math.min((width - side * 2) / (bounds.r - bounds.l), (height - top - bottom) / (bounds.t - bounds.b));
      return { u: (bounds.l + bounds.r) / 2, v: ((bounds.b + bounds.t) / 2 + (top - bottom) / 2 / k) / SIN, k };
    }
    function frameIsle(isle) {
      const { x, y, z, dir } = isle.home, small = width < 700, beside = height < 480 && width > 600; // same rule as in lake.css
      const top = beside ? 62 : small ? 128 : 84, panel = beside ? 12 : 200;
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
       changes. The reflection is therefore painted once into a texture and only
       rippled after that: a mirror lake for the price of a flat plane.       */

    const EXTENT = 66;
    const water = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0 }, noise: { value: noiseMap() }, shore: { value: shoreMap() },
        mirror: { value: null }, mirrorAt: { value: new THREE.Matrix4() }, sun: { value: new THREE.Vector2(sunFrom.x, sunFrom.z).normalize() },
      },
      vertexShader: 'varying vec3 at; void main(){ at = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
      fragmentShader: `
        varying vec3 at;
        uniform float time; uniform sampler2D noise, shore, mirror; uniform mat4 mirrorAt; uniform vec2 sun;
        float toShore(vec2 p){ return texture2D(shore, p / ${EXTENT.toFixed(1)} + .5).r * 10. - 2.; }
        void main(){
          float u = (at.x - at.z) * .7071, v = -(at.x + at.z) * .7071;
          vec2 q = vec2(u * .030, v * .085);
          float a = texture2D(noise, q + time * vec2(.0035, .0060)).r;
          float b = texture2D(noise, q * 2.7 + vec2(.37, .11) - time * vec2(.0050, .0090)).r;
          float wave = a + b - 1.;

          // Open water: deep green-blue close by, warming towards the light
          vec3 near = vec3(.345, .463, .447), mid = vec3(.565, .635, .592), far = vec3(.890, .800, .663);
          float light = v * .75 - u * .55 + wave * 3.5;
          vec3 c = mix(near, mid, smoothstep(-26., 0., light));
          c = mix(c, far, smoothstep(-2., 27., light));
          c += wave * .035;

          // Shallows, and the shade each island throws away from the sun
          float d = toShore(at.xz);
          c = mix(c, vec3(.640, .640, .505), (1. - smoothstep(-.2, 1.9, d + wave * .5)) * .55);
          float dim = 1. - smoothstep(-.6, .8, toShore(at.xz + sun * 1.5));
          c *= 1. - .16 * dim;

          // Mirrored islands
          vec2 m = (mirrorAt * vec4(at, 1.)).xy + vec2(wave * .0035, wave * .0110);
          vec4 r = texture2D(mirror, m);
          vec3 seen = sRGBTransferOETF(vec4(toneMapping(r.rgb / max(r.a, .001)), 1.)).rgb;
          c = mix(c, mix(seen, c, .25) * vec3(.93, .97, .95), r.a * (.74 + wave * .25));

          // A thin bright waterline, and sun catching the ripples
          c += vec3(.95, .88, .74) * .12 * smoothstep(.13, .01, d - wave * .06);
          float g = texture2D(noise, vec2(u * .20, v * .95) + time * vec2(.004, -.012)).r * texture2D(noise, vec2(u * .13 + .3, v * .62) - time * vec2(.007, .004)).r;
          c += vec3(1., .84, .58) * smoothstep(.43, .60, g) * smoothstep(-4., 26., light) * .30 * (1. - r.a);
          gl_FragColor = vec4(c, 1.);
        }`,
    }));
    water.geometry.setAttribute('position', new THREE.Float32BufferAttribute([-300, 0, 300, 300, 0, 300, 300, 0, -300, -300, 0, 300, 300, 0, -300, -300, 0, -300], 3));
    water.frustumCulled = false;
    scene.add(water);

    function noiseMap() { // soft repeating noise
      const n = 128, out = new Uint8Array(n * n), r = random(3);
      const grids = [8, 16, 32].map((g) => ({ g, v: Float32Array.from({ length: g * g }, r) }));
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        let sum = 0;
        for (const [i, { g, v }] of grids.entries()) {
          const fx = x / n * g, fy = y / n * g, x0 = Math.floor(fx), y0 = Math.floor(fy), sx = smooth(0, 1, fx - x0), sy = smooth(0, 1, fy - y0);
          const p = (a, b) => v[(b % g) * g + (a % g)];
          sum += ((p(x0, y0) * (1 - sx) + p(x0 + 1, y0) * sx) * (1 - sy) + (p(x0, y0 + 1) * (1 - sx) + p(x0 + 1, y0 + 1) * sx) * sy) * [0.55, 0.3, 0.15][i];
        }
        out[y * n + x] = Math.min(255, Math.max(0, ((sum - 0.5) * 1.5 + 0.5) * 255));
      }
      const t = new THREE.DataTexture(out, n, n, THREE.RedFormat);
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
      return t;
    }
    function shoreMap() { // distance to the nearest shore
      const n = 320, out = new Uint8Array(n * n);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const d = world.shoreDistance(((x + 0.5) / n - 0.5) * EXTENT, ((y + 0.5) / n - 0.5) * EXTENT);
        out[y * n + x] = Math.min(255, Math.max(0, (d + 2) / 10 * 255));
      }
      const t = new THREE.DataTexture(out, n, n, THREE.RedFormat);
      t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
      return t;
    }

    let mirror = null;
    function paintOnce() { // shadows and reflection
      renderer.shadowMap.needsUpdate = true;
      const wide = bounds.r - bounds.l + 6, tall = bounds.t - bounds.b + 14, size = Math.min(2048, renderer.capabilities.maxTextureSize);
      const w = wide > tall ? size : Math.round(size * wide / tall), h = wide > tall ? Math.round(size * tall / wide) : size;
      mirror?.dispose();
      mirror = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 });
      const u = (bounds.l + bounds.r) / 2, v = (bounds.b + bounds.t) / 2 / SIN - 4, x = (u - v) * R2, z = (-u - v) * R2;
      const eye = new THREE.OrthographicCamera(-wide / 2, wide / 2, tall / 2, -tall / 2, 1, 260);
      eye.position.set(x + back.x * 110, -back.y * 110, z + back.z * 110); // the camera, seen in the mirror
      eye.lookAt(x, 0, z);
      eye.updateMatrixWorld();
      water.visible = false;
      renderer.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.02)];
      renderer.setRenderTarget(mirror); renderer.setClearColor(0, 0); renderer.clear();
      renderer.render(scene, eye);
      renderer.setRenderTarget(null); renderer.clippingPlanes = [];
      water.visible = true;
      water.material.uniforms.mirror.value = mirror.texture;
      water.material.uniforms.mirrorAt.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 1, 0, 0, 0, 0, 1).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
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

    /* ------------------------------------------------------- Drag and zoom */

    const touches = new Map();
    let moved = 0, pinch = 0;
    const at = (e) => { const r = canvas.getBoundingClientRect(); return { left: e.clientX - r.left, top: e.clientY - r.top }; };
    const takeOver = () => { glide = null; if (chosen) release(false); };
    function zoomAt(p, factor) {
      const before = { u: view.u + (p.left - width / 2) / view.k, v: view.v - (p.top - height / 2) / view.k / SIN };
      view.k *= factor; limit(view);
      view.u = before.u - (p.left - width / 2) / view.k; view.v = before.v + (p.top - height / 2) / view.k / SIN;
      limit(view); wake();
    }
    // Listening on the stage means a drag may also start on a name tag.
    const isleOf = (e, p) => { const tag = e.target.closest('[data-isle]'); return tag?.matches('button') ? world.isles.find((i) => i.id === tag.dataset.isle) : under(p.left, p.top); };
    stage.addEventListener('pointerdown', (e) => {
      if ((e.pointerType === 'mouse' && e.button) || e.target.closest('.visit, .foot button')) return;
      if (!touches.size) moved = 0;
      touches.set(e.pointerId, at(e)); pinch = 0;
    });
    stage.addEventListener('pointermove', (e) => {
      const last = touches.get(e.pointerId), p = at(e);
      if (!last) {
        if (e.pointerType !== 'mouse') return;
        const isle = (!e.target.closest('.visit, .foot button') && isleOf(e, p)) || null;
        if (isle !== lit) light(isle);
        canvas.style.cursor = isle ? 'pointer' : '';
        return;
      }
      const dx = p.left - last.left, dy = p.top - last.top;
      moved += Math.hypot(dx, dy);
      touches.set(e.pointerId, p);
      if (moved < 7) return; // still a tap
      if (!stage.hasPointerCapture(e.pointerId)) stage.setPointerCapture(e.pointerId); // also cancels the tag's click
      takeOver();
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
      if (e.type !== 'pointerup' || touches.size || moved >= 7 || e.target.closest('button')) return; // tags have their own click
      const p = at(e), isle = under(p.left, p.top);
      if (isle) choose(isle); else release(true);
    };
    stage.addEventListener('pointerup', lift);
    stage.addEventListener('pointercancel', lift);
    stage.addEventListener('pointerleave', () => { if (!touches.size) light(null); });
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
      if (!calm.matches) clock += Math.min(gap, 60) / 1000;
      if (glide) { moveGlide(now); awake = 12; }
      for (const isle of world.isles) {
        const step = (isle.shineGoal - isle.shine) * (calm.matches ? 1 : 0.12);
        if (Math.abs(step) > 0.002) { isle.shine += step; awake = Math.max(awake, 2); } else isle.shine = isle.shineGoal;
        isle.window.material.color.setRGB(isle.shine, isle.shine * 0.98, isle.shine);
        isle.lamp.intensity = 11 * isle.shine ** 2;
      }
      water.material.uniforms.time.value = clock;
      const key = `${view.u},${view.v},${view.k},${width},${height}`;
      if (key !== drawnAt) { drawnAt = key; aimCamera(); placeTags(); }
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
    paintOnce();
    const arrived = world.isles.find((i) => `#${i.id}` === location.hash);
    if (arrived) choose(arrived, true, true); // coming back from that cottage's page
    new ResizeObserver(resize).observe(stage);
    document.addEventListener('visibilitychange', wake);
    calm.addEventListener('change', wake);
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); giveUp('the graphics context was lost'); });

    resume = () => { resize(); wake(); };
    draw(performance.now());
    root.classList.add('ready');
    window.lake = { view, info: renderer.info, world, spot, layout }; // handy in the console
  }
})();
