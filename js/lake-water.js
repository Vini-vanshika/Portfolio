// The lake and the sky behind it: one flat plane whose shader paints water up to the horizon and
// sky beyond it. `night` runs from 0 (sunrise) to 1 (sunset), so everything can fade.
window.LakeWater = window.THREE && ((world, { layout, coarse, sunFrom }) => {
  const { smooth, random } = LakeModels;
  const EXTENT = 66, RINGS = coarse ? 5 : 12;
  const away = (i) => -(i.x + i.z) * Math.SQRT1_2;
  const horizon = Math.max(...world.isles.map((i) => away(i) + i.r)) + 2.6; // just behind the farthest shore

  const uniforms = {
    time: { value: 0 }, night: { value: 0 }, noise: { value: noiseMap() }, shore: { value: shoreMap() },
    mirrorDay: { value: null }, mirrorNight: { value: null }, mirrorAt: { value: new THREE.Matrix4() },
    sun: { value: new THREE.Vector2(sunFrom.x, sunFrom.z).normalize() },
    orbs: { value: new THREE.Vector4() },                                     // sun right, sun up, moon right, moon up
    rings: { value: Array.from({ length: RINGS }, () => new THREE.Vector4(0, 0, -99, 0)) }, ringing: { value: 0 }, // x, z, born, strength
  };
  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: 'varying vec3 at; void main(){ at = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
    fragmentShader: `
      varying vec3 at;
      uniform float time, night; uniform sampler2D noise, shore, mirrorDay, mirrorNight; uniform mat4 mirrorAt;
      uniform vec2 sun; uniform vec4 orbs; uniform vec4 rings[${RINGS}]; uniform int ringing;
      const float HORIZON = ${horizon.toFixed(3)};
      #define FADE(a, b) mix(a, b, night)

      float toShore(vec2 p){ return texture2D(shore, p / ${EXTENT.toFixed(1)} + .5).r * 10. - 2.; }
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float stars(vec2 p, float px){
        vec2 cell = floor(p), o = (vec2(hash(cell + 7.3), hash(cell + 3.1)) - .5) * .7; float h = hash(cell);
        float bright = .35 + .65 * fract(h * 37.), size = max(.05 + .04 * bright, px * 1.3);
        return step(.45, h) * smoothstep(size, size * .15, length(fract(p) - .5 - o)) * bright * (.7 + .3 * sin(time * (.5 + h) + h * 40.));
      }

      // In both, u is to the right and h is height above the horizon.
      vec3 LOW(){ return FADE(vec3(1., .835, .715), vec3(.690, .400, .560)); }
      vec3 air(float h){
        vec3 mid = FADE(vec3(.965, .880, .840), vec3(.340, .240, .500)), top = FADE(vec3(.675, .805, .900), vec3(.092, .105, .275));
        return mix(mix(LOW(), mid, smoothstep(0., 2.4, h)), top, smoothstep(1.3, 6., h));
      }
      vec3 hills(vec3 c, float u, float h, float px){ // two soft lines of far hills
        if (h < 2.3) {
          float far = .30 + 1.9 * texture2D(noise, vec2(u * .013 + .13, .31)).r, near = -.35 + 1.75 * texture2D(noise, vec2(u * .027 + .57, .73)).r;
          c = mix(c, FADE(vec3(.760, .780, .850), vec3(.300, .230, .450)), smoothstep(px, -px, h - far) * .85);
          c = mix(c, FADE(vec3(.620, .705, .760), vec3(.190, .165, .370)), smoothstep(px, -px, h - near) * .85);
        }
        return mix(c, LOW(), smoothstep(.8, 0., h) * .55);
      }
      vec3 sky(float u, float h, float px){
        vec3 c = air(h);
        float cloud = texture2D(noise, vec2(u * .016 + time * .0005, h * .10 + .3)).r * .6 + texture2D(noise, vec2(u * .045 - time * .0004, h * .22)).r * .4;
        c = mix(c, FADE(vec3(1., .950, .910), vec3(.420, .270, .520)), smoothstep(.50, .74, cloud) * FADE(.6, .45) * smoothstep(.5, 2., h));

        float day = 1. - night, r = length(vec2(u, h) - orbs.xy);
        c = mix(c, vec3(1., .900, .690), exp(-r * r * .035) * .6 * day);
        c = mix(c, vec3(1., .965, .850), smoothstep(1.02, .94, r) * smoothstep(0., .4, day));

        if (night > 0.) {
          vec2 m = vec2(u, h) - orbs.zw; r = length(m);
          c += stars(vec2(u, h) * .95, px * .95) * night * smoothstep(.6, 2.6, h) * smoothstep(.9, 1.5, r);
          c += vec3(.30, .30, .44) * (exp(-r * .75) * .75) * night;
          if (r < 1.) c = mix(c, vec3(.985, .960, .905) - smoothstep(.48, .66, texture2D(noise, m * .16 + .21).r) * vec3(.10, .10, .07), smoothstep(.96, .90, r) * smoothstep(.0, .5, night));
        }
        return hills(c, u, h, px);
      }

      void main(){
        float u = (at.x - at.z) * .7071, v = -(at.x + at.z) * .7071, px = fwidth(u);
        if (v > HORIZON) { gl_FragColor = vec4(sky(u, (v - HORIZON) * .57735, px), 1.); return; }

        vec2 q = vec2(u * .030, v * .085);
        float a = texture2D(noise, q + time * vec2(.0035, .0060)).r;
        float b = texture2D(noise, q * 2.7 + vec2(.37, .11) - time * vec2(.0050, .0090)).r;
        float wave = a + b - 1., gone = HORIZON - v;

        // Rings from the cursor, taps and dolphins
        float ring = 0.; vec2 push = vec2(0.);
        for (int i = 0; i < ${RINGS}; i++) {
          if (i >= ringing) break;
          vec4 s = rings[i]; float age = time - s.z;
          if (age > 3.) continue;
          vec2 to = at.xz - s.xy; float d = length(to), x = d - age * 1.1;
          float w = cos(x * 8.) * exp(-x * x * 7.) * s.w * pow(1. - age / 3., 2.) * smoothstep(0., .5, age) / (1. + d * .5);
          ring += w; push += vec2(to.x - to.y, -to.x - to.y) / max(d, .05) * w;
        }

        // Open water: deeper close by, taking on the colour of the sky far away
        vec3 near = FADE(vec3(.400, .600, .680), vec3(.068, .085, .235)), mid = FADE(vec3(.610, .765, .800), vec3(.140, .140, .335)), far = FADE(vec3(.985, .850, .755), vec3(.360, .245, .470));
        float light = v * .75 - u * FADE(.55, -.35) + wave * 3.5;
        vec3 c = mix(mix(near, mid, smoothstep(-26., 0., light)), far, smoothstep(0., 27., light));
        c += wave * FADE(.040, .022);
        if (gone < 16.) { // the sky mirrored; the sun and moon are added below as glints
          float h = gone * .57735 + wave * .35; c = mix(c, hills(air(h), u + wave * .5 + push.x, h, px), .72 * exp(-gone * .17) * smoothstep(16., 12., gone));
        }
        if (night > 0.) c += stars(vec2(u + push.x, v * .57735) * 1.1, px) * night * .22;

        // Shallows, and the shade each island throws away from the light
        float d = toShore(at.xz);
        c = mix(c, FADE(vec3(.700, .850, .800), vec3(.170, .200, .400)), (1. - smoothstep(-.2, 1.7, d + wave * .5)) * .6);
        if (d < 3.5) c *= 1. - FADE(.11, .12) * (1. - smoothstep(-.6, .8, toShore(at.xz + sun * 1.5)));

        // Mirrored islands
        vec2 m = (mirrorAt * vec4(at, 1.)).xy + vec2(wave * .0035, wave * .0110) + push * vec2(.006, .004);
        vec4 r = vec4(0.);
        bool close = d < 7.4; // reflections reach no further
        if (close && night < 1.) r += texture2D(mirrorDay, m) * (1. - night);
        if (close && night > 0.) r += texture2D(mirrorNight, m) * night;
        if (r.a > 0.) {
          vec3 seen = sRGBTransferOETF(vec4(toneMapping(r.rgb / max(r.a, .001)), 1.)).rgb;
          c = mix(c, mix(seen, c, .25) * vec3(.93, .96, .97), r.a * (.74 + wave * .25));
        }

        // A thin bright waterline, light catching the ripples, and the path of the sun or moon
        c += FADE(vec3(.95, .90, .80), vec3(.50, .50, .75)) * .12 * smoothstep(.13, .01, d - wave * .06);
        vec2 lane = (u + wave * .8 - orbs.xz) / (1.0 + gone * .16); lane = exp(-lane * lane) * vec2(1. - night, night) * exp(-gone * .075);
        float open = 1. - r.a, sparkle = smoothstep(-6., 26., light) * FADE(.26, .10);
        if (sparkle + lane.x + lane.y > .01) {
          float g = texture2D(noise, vec2(u * .20, v * .95) + time * vec2(.004, -.012)).r * texture2D(noise, vec2(u * .13 + .3, v * .62) - time * vec2(.007, .004)).r;
          c += FADE(vec3(1., .88, .68), vec3(.55, .56, .85)) * smoothstep(.43, .60, g) * sparkle * open;
          c += (vec3(1., .86, .58) * lane.x * .45 + vec3(.95, .92, .86) * lane.y * .8) * smoothstep(.27, .46, g + push.y * .25) * smoothstep(0., .6, gone) * open;
        }

        ring = ring > 0. ? ring / (1. + ring * .8) : ring * .4;                    // crests catch the light, troughs barely darken
        c += ring * FADE(vec3(.30, .26, .22), vec3(.30, .32, .50)) * (1. - r.a * .4);
        gl_FragColor = vec4(c, 1.);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);
  mesh.geometry.setAttribute('position', new THREE.Float32BufferAttribute([-300, 0, 300, 300, 0, 300, 300, 0, -300, -300, 0, 300, 300, 0, -300, -300, 0, -300], 3));
  mesh.frustumCulled = false;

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

  let next = 0;
  function ripple(x, z, strength = 1) {
    uniforms.rings.value[next].set(x, z, uniforms.time.value, strength);
    next = (next + 1) % RINGS;
    uniforms.ringing.value = Math.min(RINGS, uniforms.ringing.value + 1);
  }

  // Where the sun and moon stand: [right, height above the horizon]. One sets as the other rises.
  const SUN = layout === 'wide' ? [-13.5, 0.55] : [-7.4, 1.1], MOON = layout === 'wide' ? [13.4, 2.7] : [6.4, 2.5];
  function setNight(n) {
    uniforms.night.value = n;
    uniforms.orbs.value.set(SUN[0], SUN[1] - 3.4 * smooth(0, 0.7, n), MOON[0], MOON[1] - 4.6 * (1 - smooth(0.3, 1, n)));
  }
  return { mesh, uniforms, ripple, setNight, horizon };
});
