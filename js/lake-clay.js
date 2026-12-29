// Modelling clay for the characters. A shape is a function that says how far a point is from its
// surface (less than nothing: inside). Shapes melt into each other with `blend`, and `Clay` covers
// them with one smooth skin, so there are no facets and no hard joins.
window.LakeClay = (() => {
  const { min, max, abs, sqrt, ceil } = Math, AXES = [0, 1, 2], hypot = (a, b, c = 0) => sqrt(a * a + b * b + c * c); // Math.hypot is slow
  const shape = (f, box) => { f.box = box; return f; };
  const around = (points, r) => [AXES.map((i) => min(...points.map((p) => p[i])) - r), AXES.map((i) => max(...points.map((p) => p[i])) + r)];

  /* ---------------------------------------------------------------- Shapes */

  const egg = (a, b, c, rx, ry = rx, rz = rx) => shape((x, y, z) => {
    x = (x - a) / rx; y = (y - b) / ry; z = (z - c) / rz;
    const k = sqrt(x * x + y * y + z * z); if (k < 1e-5) return -min(rx, ry, rz);
    x /= rx; y /= ry; z /= rz; return k * (k - 1) / sqrt(x * x + y * y + z * z);
  }, [[a - rx, b - ry, c - rz], [a + rx, b + ry, c + rz]]);
  const between = (a, b) => { const d = AXES.map((i) => b[i] - a[i]), l = d[0] * d[0] + d[1] * d[1] + d[2] * d[2]; return [d, l]; };
  // A round-ended limb from a to b that may grow thinner on the way
  const limb = (a, b, ra, rb = ra) => { const [[u, v, w], l] = between(a, b), [p, q, r] = a; return shape((x, y, z) => {
    x -= p; y -= q; z -= r; const t = max(0, min(1, (x * u + y * v + z * w) / l));
    x -= u * t; y -= v * t; z -= w * t; return sqrt(x * x + y * y + z * z) - ra - (rb - ra) * t;
  }, around([a, b], max(ra, rb))); };
  // Several limbs in a row
  const chain = (points, r, k = 0) => blend(k, ...points.slice(1).map((p, i) => limb(points[i], p, r)));
  // Part of a ring around `c`, from angle t0 to t1, measured from direction u towards direction w (both of length 1)
  const hook = (c, u, w, R, r, t0, t1) => { const [p, q, s] = c, n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], mid = (t0 + t1) / 2, half = (t1 - t0) / 2; return shape((x, y, z) => {
    x -= p; y -= q; z -= s; const a = x * u[0] + y * u[1] + z * u[2], b = x * w[0] + y * w[1] + z * w[2], up = x * n[0] + y * n[1] + z * n[2];
    let t = Math.atan2(b, a) - mid; t -= Math.round(t / 2 / Math.PI) * 2 * Math.PI; t = max(-half, min(half, t)) + mid;
    return hypot(a - R * Math.cos(t), b - R * Math.sin(t), up) - r;
  }, around([c], R + r)); };
  // A flat-ended cylinder from a to b with rounded edges
  const drum = (a, b, r, round) => { const [d, l] = between(a, b), h = sqrt(l) / 2, [u, v, w] = d.map((n) => n / h / 2), [p, q, s] = AXES.map((i) => (a[i] + b[i]) / 2); return shape((x, y, z) => {
    x -= p; y -= q; z -= s; const t = x * u + y * v + z * w, out = sqrt(max(0, x * x + y * y + z * z - t * t)) - r + round, up = abs(t) - h + round;
    return min(max(out, up), 0) + hypot(max(out, 0), max(up, 0)) - round;
  }, around([a, b], r)); };
  // A box with rounded edges: middle, half sizes, rounding
  const slab = ([a, b, c], [p, q, r], round) => shape((x, y, z) => {
    x = abs(x - a) - p + round; y = abs(y - b) - q + round; z = abs(z - c) - r + round;
    return min(max(x, y, z), 0) + hypot(max(x, 0), max(y, 0), max(z, 0)) - round;
  }, [[a - p, b - q, c - r], [a + p, b + q, c + r]]);

  // Melted together, `k` being how softly
  const melt = (a, b, k) => { if (!k) return min(a, b); const h = max(k - abs(a - b), 0); return min(a, b) - h * h / k / 4; };
  const blend = (k, ...f) => shape((x, y, z) => { let d = f[0](x, y, z); for (let i = 1; i < f.length; i++) d = melt(d, f[i](x, y, z), k); return d; },
    [AXES.map((i) => min(...f.map((s) => s.box[0][i]))), AXES.map((i) => max(...f.map((s) => s.box[1][i])))]);
  const carve = (k, f, g) => shape((x, y, z) => -melt(-f(x, y, z), g(x, y, z), k), f.box); // f with g scooped out
  const within = (k, f, g, box = f.box) => shape((x, y, z) => -melt(-f(x, y, z), -g(x, y, z), k), box); // only where both are

  /* ------------------------------------------------------------------ Skin */

  // Covers a shape with small squares about `h` wide: one point in every little cube the surface passes
  // through, moved onto the surface itself. Only cubes near the surface are looked at. Runs in the visitor's
  // browser, so the inner loops avoid making lists.
  const corner = new Float64Array(8);
  function skin(f, h) {
    const B = 4, [x0, y0, z0] = f.box[0].map((v) => v - 1.6 * h), [nx, ny, nz] = AXES.map((i) => ceil((f.box[1][i] + 1.6 * h - [x0, y0, z0][i]) / h / B) * B + B), Y = nx, Z = nx * ny;
    const v = new Float32Array(nx * ny * nz).fill(1), ids = new Int32Array(nx * ny * nz).fill(-1), blocks = [], p = [], normals = [], faces = [], cubes = [];
    for (let c = 0; c < nz; c += B) for (let b = 0; b < ny; b += B) for (let a = 0; a < nx; a += B) {
      const d = f(x0 + (a + 1.5) * h, y0 + (b + 1.5) * h, z0 + (c + 1.5) * h), near = abs(d) < 4.1 * h;
      if (near) blocks.push(a, b, c); else if (d > 0) continue;
      for (let k = c; k < c + B; k++) for (let j = b; j < b + B; j++) for (let i = a, o = a + Y * j + Z * k; i < a + B; i++, o++) v[o] = near ? f(x0 + i * h, y0 + j * h, z0 + k * h) : -1;
    }
    for (let n = 0; n < blocks.length; n += 3) {
      const a = blocks[n], b = blocks[n + 1], c = blocks[n + 2];
      for (let k = c; k < min(c + B, nz - 1); k++) for (let j = b; j < min(b + B, ny - 1); j++) for (let i = a, o = a + Y * j + Z * k; i < min(a + B, nx - 1); i++, o++) {
        const inside = v[o] < 0;
        if (v[o + 1] < 0 === inside && v[o + Y] < 0 === inside && v[o + Y + 1] < 0 === inside && v[o + Z] < 0 === inside && v[o + Z + 1] < 0 === inside && v[o + Z + Y] < 0 === inside && v[o + Z + Y + 1] < 0 === inside) continue;
        for (let q = 0; q < 8; q++) corner[q] = v[o + (q & 1) + (q & 2 ? Y : 0) + (q & 4 ? Z : 0)];
        let x = 0, y = 0, z = 0, count = 0;
        for (let q = 0; q < 7; q++) for (let s = 1; s < 8; s *= 2) if (!(q & s) && corner[q] < 0 !== corner[q | s] < 0) { // where the surface crosses the cube's edges
          const t = corner[q] / (corner[q] - corner[q | s]); x += (q & 1) + (s === 1 ? t : 0); y += (q >> 1 & 1) + (s === 2 ? t : 0); z += (q >> 2) + (s === 4 ? t : 0); count++;
        }
        x = x0 + (i + x / count) * h; y = y0 + (j + y / count) * h; z = z0 + (k + z / count) * h;
        // The slope: first roughly, from the corners, to step onto the surface, then exactly
        let u = 0, r = 0, w = 0; for (let q = 0; q < 8; q++) { const d = corner[q]; u += q & 1 ? d : -d; r += q & 2 ? d : -d; w += q & 4 ? d : -d; }
        let l = hypot(u, r, w) || 1, d = max(-h, min(h, f(x, y, z) * 4 * h / l)); x -= u / l * d; y -= r / l * d; z -= w / l * d;
        const e = h * 0.5; u = f(x + e, y, z) - f(x - e, y, z); r = f(x, y + e, z) - f(x, y - e, z); w = f(x, y, z + e) - f(x, y, z - e); l = hypot(u, r, w) || 1;
        d = max(-h, min(h, f(x, y, z) * 2 * e / l));
        ids[o] = p.length / 3; cubes.push(o); p.push(x - u / l * d, y - r / l * d, z - w / l * d); normals.push(u / l, r / l, w / l);
      }
    }
    const far = (a, b) => (p[3 * a] - p[3 * b]) ** 2 + (p[3 * a + 1] - p[3 * b + 1]) ** 2 + (p[3 * a + 2] - p[3 * b + 2]) ** 2;
    const square = (a, b, c, d) => { if (min(a, b, c, d) < 0) return; if (far(a, c) < far(b, d)) faces.push(a, b, c, a, c, d); else faces.push(b, c, d, b, d, a); };
    for (const o of cubes) for (let q = 0; q < 3; q++) { // the four cubes around each edge the surface crosses
      const step = q === 0 ? 1 : q === 1 ? Y : Z, s = q === 0 ? Y : q === 1 ? Z : 1, t = q === 0 ? Z : q === 1 ? 1 : Y;
      if (v[o + step] < 0 === v[o] < 0) continue;
      if (v[o] < 0) square(ids[o - s - t], ids[o - t], ids[o], ids[o - s]); else square(ids[o - s - t], ids[o - s], ids[o], ids[o - t]);
    }
    return { p, normals, faces };
  }

  /* ----------------------------------------------------------------- Model */

  // Collects shapes into one mesh, `grain` times coarser than asked for. Every point remembers its colour, its gloss, and the one or two joints that move it.
  class Clay {
    constructor(grain = 1) { this.grain = grain; this.p = []; this.n = []; this.c = []; this.j = []; this.faces = []; this.base = 0; this.joint = 0; this.warp = null; this.place(0, 0, 0); }
    place(x, y, z, yaw = 0, size = 1) { this.o = [x, y, z]; this.cos = Math.cos(yaw); this.sin = Math.sin(yaw); this.size = size; }
    // One point: where it is, which way its surface faces (u, v, w), its colour, gloss and joints
    point(x, y, z, u, v, w, colour, gloss, joint) {
      const c = typeof colour === 'function' ? colour([x, y, z]) : colour, j = typeof joint === 'function' ? joint([x, y, z]) : null, { cos, sin, size, o, warp } = this;
      if (warp) { [x, y, z] = warp([x, y, z]); [u, v, w] = warp([u, v, w], true); }
      this.p.push(o[0] + (x * cos + z * sin) * size, o[1] + y * size, o[2] + (z * cos - x * sin) * size);
      this.n.push(u * cos + w * sin, v, w * cos - u * sin); this.c.push(c[0], c[1], c[2]);
      if (j) this.j.push(this.base + j[0], this.base + j[1], j[2], gloss); else this.j.push(this.base + this.joint, this.base + this.joint, 0, gloss);
    }
    // `cell` is how fine the skin is; `joint` may be a function of the point, giving [joint, other joint, share of the other].
    // What lies inside the shape `under` can never be seen, and is left out. A shape used again is not worked out again.
    add(f, colour, { cell = 0.028, gloss = 0.1, joint, under } = {}) {
      cell *= this.grain;
      const known = f.known?.cell === cell && f.known.under === under;
      let { p, normals, faces } = known ? f.known : skin(f, cell);
      if (under && !known) {
        const count = p.length / 3, ids = new Int32Array(count).fill(-1), hidden = new Uint8Array(count), from = { p, normals, faces }; let used = 0; p = []; normals = []; faces = [];
        for (let i = 0; i < count; i++) hidden[i] = under(from.p[3 * i], from.p[3 * i + 1], from.p[3 * i + 2]) < -0.5 * cell ? 1 : 0;
        for (let i = 0; i < from.faces.length; i += 3) if (!(hidden[from.faces[i]] && hidden[from.faces[i + 1]] && hidden[from.faces[i + 2]])) for (let k = i; k < i + 3; k++) {
          const q = from.faces[k]; if (ids[q] < 0) { ids[q] = used++; for (let m = 3 * q; m < 3 * q + 3; m++) { p.push(from.p[m]); normals.push(from.normals[m]); } }
          faces.push(ids[q]);
        }
      }
      f.known = { cell, under, p, normals, faces };
      const first = this.p.length / 3;
      for (let i = 0; i < p.length; i += 3) this.point(p[i], p[i + 1], p[i + 2], normals[i], normals[i + 1], normals[i + 2], colour, gloss, joint);
      for (const i of faces) this.faces.push(first + i);
    }
    // A round cord through some points; without `closed` its ends are rounded off. With `up` it becomes a
    // flat band: `r` thick to each side, and `wide` to each side in that direction.
    cord(points, r, colour, { closed = false, sides = 8, steps = 5, gloss = 0.1, up = null, wide = r } = {}) {
      const m = points.length, V = (p) => new THREE.Vector3(...p), get = (i) => points[closed ? (i + m) % m : max(0, min(m - 1, i))], path = [];
      for (let s = 0; s < (closed ? m : m - 1); s++) for (let q = 0; q < steps; q++) {
        const t = q / steps, [a, b, c, d] = [get(s - 1), get(s), get(s + 1), get(s + 2)];
        path.push(V(AXES.map((i) => 0.5 * (2 * b[i] + (c[i] - a[i]) * t + (2 * a[i] - 5 * b[i] + 4 * c[i] - d[i]) * t * t + (3 * b[i] - a[i] - 3 * c[i] + d[i]) * t * t * t))));
      }
      if (!closed) path.push(V(points[m - 1]));
      const L = path.length, rings = [], along = path.map((p, i) => (closed ? path[(i + 1) % L] : path[min(L - 1, i + 1)]).clone().sub(closed ? path[(i + L - 1) % L] : path[max(0, i - 1)]).normalize());
      const side = up ? V(up) : V(abs(along[0].y) > 0.8 ? [1, 0, 0] : [0, 1, 0]).cross(along[0]).normalize();
      path.forEach((p, i) => {
        if (up) side.set(...up);
        side.addScaledVector(along[i], -side.dot(along[i])).normalize();
        const ends = closed ? [] : i === 0 ? [[-0.96, 0.28], [-0.7, 0.72], [0, 1]] : i === L - 1 ? [[0, 1], [0.7, 0.72], [0.96, 0.28]] : [[0, 1]];
        for (const [f, w] of closed ? [[0, 1]] : ends) rings.push([p.clone().addScaledVector(along[i], f * r), side.clone(), along[i], w, f]);
      });
      this.grid(rings.length, sides, closed, ([q, i]) => {
        const [o, u, d, w, f] = rings[q], a = i / sides * Math.PI * 2, v = d.clone().cross(u), k = Math.cos(a), l = Math.sin(a);
        return [o.clone().addScaledVector(u, wide * w * k).addScaledVector(v, r * w * l), u.clone().multiplyScalar(k * r * w).addScaledVector(v, l * wide * w).normalize().multiplyScalar(w || 1).addScaledVector(d, f).normalize()];
      }, colour, gloss);
    }
    // A flat-ended cylinder from a to b with rounded edges, as if turned on a lathe
    drum(a, b, r, round, colour, { sides = 28, gloss = 0.1 } = {}) {
      const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), long = d.length(); d.divideScalar(long);
      const u = new THREE.Vector3(...(abs(d.y) > 0.8 ? [1, 0, 0] : [0, 1, 0])).cross(d).normalize(), v = d.clone().cross(u), rows = [[0, 0, 0, -1]];
      for (const [end, from] of [[0, -90], [1, 0]]) for (let i = 0; i <= 5; i++) { const t = (from + i * 18) * Math.PI / 180, c = Math.cos(t), s = Math.sin(t); rows.push([r - round + round * c, end ? long - round + round * s : round + round * s, c, s]); }
      rows.push([0, long, 0, 1]);
      this.grid(rows.length, sides, false, ([q, i]) => {
        const [w, h, c, s] = rows[q], t = -i / sides * Math.PI * 2, out = u.clone().multiplyScalar(Math.cos(t)).addScaledVector(v, Math.sin(t));
        return [A.clone().addScaledVector(d, h).addScaledVector(out, w), out.multiplyScalar(c).addScaledVector(d, s)];
      }, colour, gloss, true);
    }
    // A thin pad pressed onto the front (+z) of a shape. `outline(t)` gives its edge as [x, y] around `middle`, t from 0 to 1.
    pad(f, middle, outline, lift, colour, { round = lift, count = 48, gloss = 0.1 } = {}) {
      const front = (x, y) => { let a = -0.05, b = 0.5; for (let i = 0; i < 17; i++) { const m = (a + b) / 2; if (f(x, y, m) < 0) a = m; else b = m; } return a; }, e = 0.004;
      const edge = Array.from({ length: count }, (_, i) => outline(i / count)), rows = [[0, 0], [0.3, 0], [0.55, 0], [0.78, 0], [0.92, 0], ...[0, 22, 45, 68, 90, 90].map((v, i) => [1, v * Math.PI / 180, i === 5])];
      this.grid(rows.length, count, false, ([q, i]) => {
        const [s, bend, sunk] = rows[q], [x1, y1] = edge[i], [p, r] = [edge[(i + 1) % count], edge[(i + count - 1) % count]], l = hypot(p[0] - r[0], p[1] - r[1]), out = [(p[1] - r[1]) / l, (r[0] - p[0]) / l];
        const inset = round * (1 - Math.sin(bend)), x = middle[0] + (x1 - out[0] * inset) * s, y = middle[1] + (y1 - out[1] * inset) * s, z = front(x, y);
        const n = new THREE.Vector3(f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)).normalize(), side = new THREE.Vector3(out[0], out[1], 0); side.addScaledVector(n, -side.dot(n)).normalize();
        return [new THREE.Vector3(x, y, z).addScaledVector(n, sunk ? -0.01 : lift * Math.cos(bend)), n.clone().multiplyScalar(Math.cos(bend)).addScaledVector(side, Math.sin(bend))];
      }, colour, gloss, true);
    }
    // Rows of points, each row going once round
    grid(rows, sides, closed, at, colour, gloss, inwards = false) {
      const first = this.p.length / 3;
      for (let q = 0; q < rows; q++) for (let i = 0; i < sides; i++) { const [p, n] = at([q, i]); this.point(p.x, p.y, p.z, n.x, n.y, n.z, colour, gloss); }
      for (let q = 0; q < (closed ? rows : rows - 1); q++) for (let i = 0; i < sides; i++) {
        const a = first + q * sides + i, b = first + q * sides + (i + 1) % sides, c = first + (q + 1) % rows * sides + (i + 1) % sides, d = first + (q + 1) % rows * sides + i;
        if (inwards) this.faces.push(a, c, b, a, d, c); else this.faces.push(a, b, c, a, c, d);
      }
    }
    mesh(material) {
      const g = new THREE.BufferGeometry(), put = (name, list, size) => g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
      put('position', this.p, 3); put('normal', this.n, 3); put('color', this.c, 3); put('joint', this.j, 4); g.setIndex(this.faces);
      const m = new THREE.Mesh(g, material); m.matrixAutoUpdate = false; return m;
    }
  }

  return { Clay, skin, egg, limb, chain, hook, drum, slab, blend, carve, within, hypot };
})();
