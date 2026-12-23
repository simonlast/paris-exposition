// Shapes for a baked shop display. A stock collects smooth parts, each printed
// from one region of the shop's atlas, then packs them with their own shade.
import { readFileSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { Vector3, Matrix3, Matrix4, Euler, Quaternion } from 'three'
import { V } from './cloth.mjs'

export const pose = (x, y, z, rx = 0, ry = 0, rz = 0) =>
  new Matrix4().compose(
    V(x, y, z),
    new Quaternion().setFromEuler(new Euler(rx, ry, rz, 'YXZ')),
    V(1, 1, 1),
  )
export const on = (m, ...p) => m.clone().multiply(pose(...p))
export function stock(atlas) {
  const uvs = JSON.parse(readFileSync(atlas))
  const parts = []
  let seed = 1925
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
  const pong = (t) => {
    t = Math.abs(t) % 2
    return t > 1 ? 2 - t : t
  }
  // One smooth part: vertices, its own normals and one region of the print atlas.
  function part(finish, region, { both = false, tint = 1, fill = 0, frame } = {}) {
    const r = uvs[region]
    if (!r) throw Error('No print ' + region)
    const turned = frame && new Matrix3().getNormalMatrix(frame)
    const g = { p: [], uv: [], index: [], shade: [], both, tint, fill, finish }
    return {
      g,
      // shade darkens one point, as in the hollow of a fold.
      // n is its own normal, for a shape thinned out from a finer one.
      v(x, y, z, s, t, shade = 1, n) {
        const p = V(x, y, z)
        if (frame) p.applyMatrix4(frame)
        g.p.push(p)
        if (n) (g.n ??= [])[g.p.length - 1] = frame ? n.clone().applyNormalMatrix(turned) : n
        g.shade.push(shade)
        // Skin repeats without a seam, so it keeps clear of its neighbours in the small pictures.
        const m = (region === 'wax' ? 5 : 0.5) / 2048
        g.uv.push(r[0] + m + pong(s) * (r[2] - 2 * m), r[1] + m + pong(t) * (r[3] - 2 * m))
        return g.p.length - 1
      },
      f(...ids) {
        for (let i = 1; i < ids.length - 1; i++) g.index.push(ids[0], ids[i], ids[i + 1])
      },
      done() {
        parts.push(g)
        return g
      },
    }
  }
  // u to the right, v downward, seen from +z.
  function grid(o, nx, ny, at, uv = (u, v) => [u, v]) {
    const rows = []
    for (let j = 0; j <= ny; j++) {
      rows.push([])
      for (let i = 0; i <= nx; i++) {
        const [x, y, z, , , shade] = at(i / nx, j / ny)
        rows[j].push(o.v(x, y, z, ...uv(i / nx, j / ny), shade))
      }
    }
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) o.f(rows[j][i], rows[j + 1][i], rows[j + 1][i + 1], rows[j][i + 1])
  }
  // A box whose worn arrises catch the light. Base at y = 0, front at +z.
  function box(frame, w, h, d, side, face = side, bevel = 0.003, finish = 'goods', tint = 1, print) {
    // print is the size of the region in metres. Long faces then get a row of
    // points at each repeat, where the mirrored print turns back.
    const b = Math.min(bevel, w / 3, h / 3, d / 3)
    for (const [n, sw, sh, sd] of [
      [0, w, h, d],
      [Math.PI / 2, d, h, w],
      [Math.PI, w, h, d],
      [-Math.PI / 2, d, h, w],
    ]) {
      const m = frame.clone().multiply(new Matrix4().makeRotationY(n))
      const o = part(finish, n ? side : face, { frame: m, tint })
      const k = 0.12
      const [across, along] = print ? [Math.ceil(sw / print[0]), Math.ceil(sh / print[1])] : [1, 1]
      const [ku, kv] = print
        ? [across > 1 ? across : sw / print[0], along > 1 ? along : sh / print[1]]
        : [sw / k, sh / k]
      const from = print && across === 1 ? random() * (1 - ku) : 0
      grid(
        o,
        across,
        along,
        (u, v) => [(u - 0.5) * (sw - 2 * b), b + (1 - v) * (sh - 2 * b), sd / 2],
        (u, v) => (n || face === side ? [from + u * ku, v * kv] : [u, v]),
      )
      o.done()
      const e = part(finish, side, { frame: m, tint: tint * 1.18 })
      grid(e, 1, 1, (u, v) => [sw / 2 - b + u * b, b + (1 - v) * (sh - 2 * b), sd / 2 - u * b])
      e.done()
    }
    for (const s of [1, -1]) {
      const o = part(finish, side, { frame, tint: s > 0 ? tint : tint * 0.6 })
      const y = s > 0 ? h : 0
      const outer = [],
        inner = []
      for (const [x, z] of [
        [-1, 1],
        [1, 1],
        [1, -1],
        [-1, -1],
      ]) {
        outer.push([x * (w / 2 - b), y - s * b, (z * d) / 2, x * (w / 2), y - s * b, z * (d / 2 - b)])
        inner.push(o.v(x * (w / 2 - b), y, z * (d / 2 - b), x + 1, z + 1))
      }
      s > 0 ? o.f(...inner) : o.f(...inner.reverse())
      if (s < 0) inner.reverse()
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4,
          z = i % 2 === 0
        const a = o.v(...(z ? outer[i].slice(0, 3) : outer[i].slice(3)), 0, 0),
          c = o.v(...(z ? outer[j].slice(0, 3) : outer[j].slice(3)), 1, 0)
        s > 0 ? o.f(a, c, inner[j], inner[i]) : o.f(c, a, inner[i], inner[j])
      }
      o.done()
    }
  }
  function tube(
    points,
    radius,
    region,
    { finish = 'goods', sides = 7, tint = 1, frame, rough = 0 } = {},
  ) {
    const o = part(finish, region, { tint, frame })
    const r = typeof radius === 'function' ? radius : () => radius
    let u = V(0, 0, 1)
    const rings = []
    points.forEach((p, i) => {
      const t = V(0, 0, 0)
        .subVectors(points[Math.min(points.length - 1, i + 1)], points[Math.max(0, i - 1)])
        .normalize()
      if (Math.abs(t.dot(u)) > 0.95) u = V(1, 0, 0)
      const b = t.clone().cross(u).normalize()
      u = b.clone().cross(t).normalize()
      const ring = []
      for (let k = 0; k <= sides; k++) {
        const a = (2 * Math.PI * k) / sides,
          s = r(i / (points.length - 1), a) * (1 + rough * (random() - 0.5))
        const q = p
          .clone()
          .addScaledVector(u, Math.cos(a) * s)
          .addScaledVector(b, Math.sin(a) * s)
        ring.push(o.v(q.x, q.y, q.z, k / sides, i / 4))
      }
      rings.push(ring)
    })
    for (let i = 1; i < rings.length; i++)
      for (let k = 0; k < sides; k++)
        o.f(rings[i - 1][k], rings[i][k], rings[i][k + 1], rings[i - 1][k + 1])
    for (const [ring, flip] of [
      [rings[0], 0],
      [rings.at(-1), 1],
    ]) {
      const ids = ring.slice(0, sides)
      o.f(...(flip ? ids.reverse() : ids))
    }
    return o.done()
  }
  function lathe(frame, profile, region, sides = 18, finish = 'goods', tint = 1) {
    const o = part(finish, region, { frame, tint })
    const rows = profile.map(([r, y], j) =>
      Array.from({ length: sides + 1 }, (_, i) => {
        const a = (2 * Math.PI * i) / sides
        return o.v(r * Math.cos(a), y, r * Math.sin(a), (2 * i) / sides, j / profile.length)
      }),
    )
    for (let j = 1; j < rows.length; j++)
      for (let i = 0; i < sides; i++) o.f(rows[j - 1][i], rows[j][i], rows[j][i + 1], rows[j - 1][i + 1])
    return o.done()
  }
  // One face per sheet. The cloth finish is drawn from both sides.
  function emit(sim, region, uv, { finish = 'cloth', tint = 1, fill = 0 } = {}) {
    const { p, nx, ny, w, id, closed } = sim
    const n = p.map(() => V(0, 0, 0)),
      a = V(0, 0, 0),
      b = V(0, 0, 0)
    const each = (f) => {
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) f(id(i, j), id(i, j + 1), id(i + 1, j + 1), id(i + 1, j), i, j)
    }
    each((k, l, m, o) => {
      a.subVectors(p[m], p[k])
      b.subVectors(p[o], p[l])
      const c = a.clone().cross(b)
      for (const x of [k, l, m, o]) n[x].add(c)
    })
    n.forEach((v) => v.normalize())
    {
      const o = part(finish, region, { tint, fill })
      const ids = []
      for (let j = 0; j <= ny; j++)
        for (let i = 0; i <= nx; i++) {
          const k = id(closed && i === nx ? 0 : i, j)
          ids.push(o.v(...p[k], ...uv(i / nx, j / ny)))
        }
      const at = (i, j) => ids[j * (nx + 1) + i]
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) {
          const q = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)]
          o.f(...q)
        }
      o.done()
    }
    return n
  }

  // Rays march through a coarse grid of every part to find how open each point
  // is to the light. "below" says where the display floor shuts it out.
  // "relief" can shade a finish by the way its surface turns.
  function bake(
    file,
    {
      finishes = ['cloth', 'goods', 'gloss'],
      cell = 0.022,
      low,
      dims,
      below,
      relief = () => 1,
      scale = 6,
    },
  ) {
    const grid3 = new Uint8Array(dims[0] * dims[1] * dims[2])
    const key = (p) => {
      const i = Math.floor((p.x - low.x) / cell),
        j = Math.floor((p.y - low.y) / cell),
        k = Math.floor((p.z - low.z) / cell)
      return i < 0 || j < 0 || k < 0 || i >= dims[0] || j >= dims[1] || k >= dims[2]
        ? -1
        : i + dims[0] * (j + dims[1] * k)
    }
    const q = V(0, 0, 0)
    for (const g of parts)
      for (let i = 0; i < g.index.length; i += 3) {
        const [a, b, c] = [0, 1, 2].map((k) => g.p[g.index[i + k]])
        const n = Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / cell) + 1
        for (let s = 0; s <= n; s++)
          for (let t = 0; t <= n - s; t++) {
            q.copy(a)
              .multiplyScalar(1 - (s + t) / n)
              .addScaledVector(b, s / n)
              .addScaledVector(c, t / n)
            const k = key(q)
            if (k >= 0) grid3[k] = 1
          }
      }
    const rays = Array.from({ length: 40 }, (_, i) => {
      const a = i * 2.39996,
        r = Math.sqrt((i + 0.5) / 40)
      return [r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - r * r)]
    })
    function open(p, n) {
      const u = (Math.abs(n.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0)).cross(n).normalize(),
        w = n.clone().cross(u)
      let sum = 0
      for (const [a, b, c] of rays) {
        let t = cell * 1.9,
          clear = 1
        for (; t < 0.85; t += cell * 0.8) {
          q.copy(p)
            .addScaledVector(u, a * t)
            .addScaledVector(w, b * t)
            .addScaledVector(n, c * t)
          if (below(q, p)) {
            clear = Math.min(1, t / 0.5)
            break
          }
          const k = key(q)
          if (k >= 0 && grid3[k]) {
            clear = Math.min(1, t / 0.75) ** 1.3
            break
          }
        }
        sum += clear
      }
      return sum / rays.length
    }

    // Positions are packed as fractions of `scale`, the number the shop is drawn at.
    for (const g of parts)
      for (const p of g.p)
        if (Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)) > scale)
          throw Error('Outside the stock')
    const packs = {}
    for (const finish of finishes) {
      const list = parts.filter((g) => g.finish === finish)
      const count = list.reduce((n, g) => n + g.p.length, 0),
        tris = list.reduce((n, g) => n + g.index.length, 0)
      const position = new Int16Array(count * 4),
        normal = new Int8Array(count * 4),
        uv = new Uint16Array(count * 2),
        // A finish with more corners than 16 bits can name gets a wider index.
        index = new (count > 65535 ? Uint32Array : Uint16Array)(tris)
      let v = 0,
        f = 0
      for (const g of list) {
        const n = g.p.map(() => V(0, 0, 0)),
          a = V(0, 0, 0),
          b = V(0, 0, 0)
        for (let i = 0; i < g.index.length; i += 3) {
          const [r, s, t] = [0, 1, 2].map((k) => g.index[i + k])
          a.subVectors(g.p[s], g.p[r])
          b.subVectors(g.p[t], g.p[r])
          a.cross(b)
          for (const k of [r, s, t]) n[k].add(a)
        }
        // Close the seam where a ring or tube meets itself.
        const seam = new Map()
        g.p.forEach((p, i) => {
          const k = p
            .toArray()
            .map((x) => Math.round(x * 2e4))
            .join()
          if (!seam.has(k)) seam.set(k, n[i].clone())
          else seam.get(k).add(n[i])
        })
        g.p.forEach((p, i) => {
          const m = (
            g.n?.[i] ??
            seam.get(
              p
                .toArray()
                .map((x) => Math.round(x * 2e4))
                .join(),
            )
          )
            .clone()
            .normalize()
          const k = v + i
          position.set(
            [p.x, p.y, p.z].map((x) => Math.round((x / scale) * 32767)),
            k * 4,
          )
          normal.set(
            [m.x, m.y, m.z].map((x) => Math.round(x * 127)),
            k * 4,
          )
          const light = Math.min(
            1,
            (0.16 + 0.98 * (g.fill + (1 - g.fill) * open(p, m))) *
              g.tint *
              g.shade[i] *
              relief(m, g.finish) *
              0.84,
          )
          normal[k * 4 + 3] = Math.round(light * 127)
          uv.set([Math.round(g.uv[2 * i] * 65535), Math.round((1 - g.uv[2 * i + 1]) * 65535)], k * 2)
        })
        for (const i of g.index) index[f++] = v + i
        v += g.p.length
      }
      packs[finish] = { count, tris, position, normal, uv, index }
    }
    const header = new Uint32Array(1 + 2 * finishes.length)
    header[0] = 0x31544c53
    Object.values(packs).forEach((p, i) => {
      header[1 + 2 * i] = p.count
      header[2 + 2 * i] = p.tris
    })
    const chunks = [Buffer.from(header.buffer)]
    for (const p of Object.values(packs)) {
      for (const a of [p.position, p.normal, p.uv, p.index]) chunks.push(Buffer.from(a.buffer))
      if (p.index.byteLength % 4) chunks.push(Buffer.alloc(2))
    }
    const raw = Buffer.concat(chunks)
    writeFileSync(file, gzipSync(raw, { level: 9 }))
    console.log(
      Object.entries(packs)
        .map(([k, p]) => `${k} ${p.count} vertices ${p.tris / 3} triangles`)
        .join(', '),
      raw.length,
      'bytes',
    )
  }
  return { parts, part, grid, box, tube, lathe, emit, random, bake }
}
