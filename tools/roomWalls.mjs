// Does a wall in the street take the light of a room behind it?
//
//   node tools/roomWalls.mjs                 every room, worst first
//   node tools/roomWalls.mjs Austria Nancy   only rooms with these words in their name
//
// Each room of src/baked/bounceGrid.json is a box, and what stands in it reads the probes of the
// room. A box that also holds the outer face of a wall turns that wall black or brown in
// daylight: the bridge fronts in release 35, the Austrian pavilion in 36.
// So this shoots level rays at every box from open air, and rays from above. The shader itself
// then says what light it gives where they land. Exits with 1 when an outer face takes a room's.
import { chromium } from 'playwright'
import { createServer } from 'vite'

const words = process.argv.slice(2)
const server = await createServer({
  server: { host: '127.0.0.1', hmr: false, watch: null },
  optimizeDeps: { exclude: ['three'] },
  logLevel: 'error',
})
await server.listen()
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
try {
  const page = await browser.newPage({ viewport: { width: 320, height: 200 } })
  page.setDefaultTimeout(900000)
  await page.route('**/rooms.html', (r) => r.fulfill({ contentType: 'text/html', body: '<p>Rooms</p>' }))
  await page.goto(server.resolvedUrls.local[0] + 'rooms.html')
  const sides = await page.evaluate(async (words) => {
    const T = await import('/node_modules/three/build/three.module.js')
    const bounce = await import('/src/renderer/bounce.ts')
    const { massesOf } = await import('/tools/light/masses.ts')
    const grid = (await import('/src/baked/bounceGrid.json')).default
    // The finished fair before its shapes are joined and sent away to the card.
    const load = (file) => import('/src/' + file + '.ts')
    await (await load('places/architectureForms')).loadForms()
    const maker = new T.WebGLRenderer(),
      scene = new T.Scene()
    ;(await load('places/district')).district(
      scene,
      await (await load('kit/streetMaterials')).streetMaterials(),
      await (await load('plants/foliage')).foliageTexture(maker),
      await (await load('kit/gilding')).loadGilding(),
      (await load('places/bridge/bridgeIron')).castIron(),
    )
    scene.updateMatrixWorld(true)
    const step = 0.5, // metres between two rays
      away = 2.5, // where a level ray starts, outside the box
      deep = 1.2, // how far into the box an outer face is looked for
      cell = 0.5
    const rooms = grid.rooms
      .filter((r) => !words.length || words.some((w) => r.name.includes(w)))
      .map((r) => {
        const a = (r.turn * Math.PI) / 180
        return {
          ...r,
          c: Math.cos(a),
          s: Math.sin(a),
          far: Math.hypot(r.size[0], r.size[2]) / 2 + 4,
          tris: [],
        }
      })
    // World to the frame of a room, as the shader does it.
    const into = (r, x, y, z) => {
      const [dx, dz] = [x - r.at[0], z - r.at[2]]
      return [r.c * dx - r.s * dz, y - r.at[1], r.s * dx + r.c * dz]
    }
    const outOf = (r, x, y, z) => [
      r.c * x + r.s * z + r.at[0],
      y + r.at[1],
      -r.s * x + r.c * z + r.at[2],
    ]
    const turned = (r, x, y, z) => [r.c * x + r.s * z, y, -r.s * x + r.c * z]
    const m = new T.Matrix4(),
      one = new T.Matrix4(),
      v = [0, 1, 2].map(() => new T.Vector3()),
      ball = new T.Sphere()
    scene.traverse((o) => {
      const p = o.isMesh && o.visible && massesOf(o)?.attributes.position
      if (!p) return
      const g = massesOf(o),
        n = g.index?.count ?? p.count,
        many = !!o.getMatrixAt
      // Leaves and blades of grass.
      if (many && (o.count > 3000 || n > 30000)) return
      if (o.userData.tooThin || o.name.startsWith('Shade of ')) return
      const finish = Array.isArray(o.material) ? o.material[0] : o.material
      if (finish?.colorWrite === false) return
      const clear = !!finish?.transparent,
        both = finish?.side === T.DoubleSide
      g.computeBoundingSphere()
      for (let k = 0; k < (many ? o.count : 1); k++) {
        m.copy(o.matrixWorld)
        if (many) {
          o.getMatrixAt(k, one)
          m.multiply(one)
        }
        ball.copy(g.boundingSphere).applyMatrix4(m)
        const flip = m.determinant() < 0
        const near = rooms.filter(
          (r) => Math.hypot(ball.center.x - r.at[0], ball.center.z - r.at[2]) < ball.radius + r.far,
        )
        if (!near.length) continue
        for (let i = 0; i < n; i += 3) {
          for (let j = 0; j < 3; j++)
            v[j].fromBufferAttribute(p, g.index ? g.index.getX(i + j) : i + j).applyMatrix4(m)
          for (const r of near) {
            const q = v.map((w) => into(r, w.x, w.y, w.z))
            const [hx, hz] = [r.size[0] / 2 + 3, r.size[2] / 2 + 3]
            if (q.every((w) => w[0] > hx) || q.every((w) => w[0] < -hx)) continue
            if (q.every((w) => w[2] > hz) || q.every((w) => w[2] < -hz)) continue
            if (q.every((w) => w[1] < -1)) continue
            r.tris.push({
              q: flip ? [q[0], q[2], q[1]] : q,
              clear,
              both,
              name: o.name || o.parent?.name || '',
            })
          }
        }
      }
    })
    // First face along an axis of the room, for rays laid out on the other two.
    const caster = (r, axis) => {
      const [u, w] = [0, 1, 2].filter((k) => k !== axis)
      const cells = new Map()
      for (const t of r.tris) {
        const span = (k) =>
          [Math.min(...t.q.map((e) => e[k])), Math.max(...t.q.map((e) => e[k]))].map((e) =>
            Math.floor(e / cell),
          )
        const [[a, b], [c, d]] = [span(u), span(w)]
        for (let i = Math.max(a, -400); i <= Math.min(b, 400); i++)
          for (let j = Math.max(c, -400); j <= Math.min(d, 400); j++) {
            const key = i * 1000 + j
            cells.has(key) ? cells.get(key).push(t) : cells.set(key, [t])
          }
      }
      return (from, way) => {
        let best
        for (const t of cells.get(Math.floor(from[u] / cell) * 1000 + Math.floor(from[w] / cell)) ??
          []) {
          const [a, b, c] = t.q
          const area = (b[u] - a[u]) * (c[w] - a[w]) - (b[w] - a[w]) * (c[u] - a[u])
          if (Math.abs(area) < 1e-9) continue
          const s = ((from[u] - a[u]) * (c[w] - a[w]) - (from[w] - a[w]) * (c[u] - a[u])) / area,
            e = ((b[u] - a[u]) * (from[w] - a[w]) - (b[w] - a[w]) * (from[u] - a[u])) / area
          if (s < 0 || e < 0 || s + e > 1) continue
          const at = a[axis] + s * (b[axis] - a[axis]) + e * (c[axis] - a[axis])
          const far = (at - from[axis]) * way
          if (far < 0.01 || (best && far >= best.far)) continue
          const [p, q] = [0, 1, 2]
            .map((k) => [b[k] - a[k], c[k] - a[k]])
            .reduce(
              (l, d) => [
                [...l[0], d[0]],
                [...l[1], d[1]],
              ],
              [[], []],
            )
          const normal = [
            p[1] * q[2] - p[2] * q[1],
            p[2] * q[0] - p[0] * q[2],
            p[0] * q[1] - p[1] * q[0],
          ]
          const back = normal[axis] * way > 0
          if (back && !t.both) continue
          const l = Math.hypot(...normal) * (back ? -1 : 1)
          best = { far, at, normal: normal.map((x) => x / l), clear: t.clear, name: t.name }
        }
        return best
      }
    }
    const hits = []
    for (const r of rooms) {
      const [cx, cy, cz] = [0, 1, 2].map((axis) => caster(r, axis))
      const half = [r.size[0] / 2, r.size[2] / 2]
      const open = (x, y, z) => !cy([x, y, z], 1)
      const land = (side, from, axis, way, hit) => {
        if (!hit || hit.clear) return
        const at = [...from]
        at[axis] = hit.at
        hits.push({
          room: r.name,
          side,
          name: hit.name,
          deep: axis === 1 ? r.size[1] - hit.at : hit.far - away,
          at: outOf(r, ...at),
          normal: turned(r, ...hit.normal),
        })
      }
      for (const [axis, cast, across] of [
        [0, cx, half[1]],
        [2, cz, half[0]],
      ])
        for (const way of [-1, 1])
          for (let u = -across + step / 2; u < across; u += step)
            for (let y = 0.4; y < r.size[1]; y += step) {
              const reach = axis ? half[1] : half[0]
              const from = axis ? [u, y, -way * (reach + away)] : [-way * (reach + away), y, u]
              const hit = cast(from, way)
              if (!hit || hit.far < away || hit.far > away + deep || !open(...from)) continue
              land((way > 0 ? '-' : '+') + 'x z'[axis], from, axis, way, hit)
            }
      for (let x = -half[0] + step / 2; x < half[0]; x += step)
        for (let z = -half[1] + step / 2; z < half[1]; z += step) {
          const from = [x, 60, z]
          const hit = cy(from, -1)
          if (hit && hit.at < r.size[1]) land('above', from, 1, -1, hit)
        }
    }
    // Let the shader answer for every landing point.
    const wide = 256,
      high = Math.max(1, Math.ceil(hits.length / wide))
    const plate = (key) => {
      const data = new Float32Array(wide * high * 4)
      hits.forEach((h, i) => data.set(h[key], i * 4))
      const t = new T.DataTexture(data, wide, high, T.RGBAFormat, T.FloatType)
      t.needsUpdate = true
      return t
    }
    const renderer = new T.WebGLRenderer()
    const volume = await bounce.loadBounce({ url: '/src/baked/bounce.bin' })
    const target = new T.WebGLRenderTarget(wide, high, { type: T.FloatType })
    // Once as the scene does it, and once as if there were no rooms.
    const ask = (light) => {
      const pass = new T.RawShaderMaterial({
        glslVersion: T.GLSL3,
        depthTest: false,
        uniforms: {
          places: { value: plate('at') },
          normals: { value: plate('normal') },
          bounceVolume: { value: volume },
          indirectScale: { value: new T.Vector4(1, 1, 0, 1) },
          bounceTint: { value: new T.Vector3(1, 1, 1) },
        },
        vertexShader: 'in vec3 position;void main(){gl_Position=vec4(position,1.);}',
        fragmentShader: `precision highp float;precision highp sampler3D;
        uniform sampler2D places,normals;out vec4 told;float roomAir=0.,roomSky=0.;
        ${bounce.bounceUniforms}${light}
        void main(){
          vec3 p=texelFetch(places,ivec2(gl_FragCoord.xy),0).xyz,n=texelFetch(normals,ivec2(gl_FragCoord.xy),0).xyz,m;
          float edge;
          vec4 l=indirectLight(p,n,n,n,1.,edge,m);
          told=vec4(roomAir,dot(l.rgb+l.a*${bounce.openSky},vec3(.2126,.7152,.0722)),0.,1.);
        }`,
      })
      const sheet = new T.Scene()
      sheet.add(new T.Mesh(new T.PlaneGeometry(2, 2), pass))
      sheet.children[0].frustumCulled = false
      renderer.setRenderTarget(target)
      renderer.render(sheet, new T.Camera())
      const told = new Float32Array(wide * high * 4)
      renderer.readRenderTargetPixels(target, 0, 0, wide, high, told)
      return told
    }
    const told = ask(bounce.bounceLight),
      plain = ask(bounce.bounceLight.replaceAll('if(inside&&', 'if(false&&inside&&'))
    const sides = new Map()
    hits.forEach((h, i) => {
      const key = h.room + ', ' + h.side
      const s = sides.get(key) ?? {
        key,
        all: 0,
        room: 0,
        light: 0,
        street: 0,
        deep: 0,
        names: {},
        spots: [],
      }
      s.all++
      if (told[i * 4] > 0.5) {
        s.room++
        s.light += told[i * 4 + 1]
        s.street += plain[i * 4 + 1]
        s.deep = Math.max(s.deep, h.deep)
        s.names[h.name] = (s.names[h.name] ?? 0) + 1
        s.spots.push(h.at)
      }
      sides.set(key, s)
    })
    return [...sides.values()]
  }, words)
  const area = 0.25
  // A share of the light the street would give there. A little off is not seen.
  for (const s of sides) s.share = s.light / s.street
  const bad = sides
    .filter((s) => s.room * area >= 2 && (s.share < 0.6 || s.share > 1.7))
    .sort((a, b) => b.room * Math.abs(Math.log(b.share)) - a.room * Math.abs(Math.log(a.share)))
  for (const s of bad) {
    const spot = s.spots[s.spots.length >> 1].map((v) => v.toFixed(1)).join(' ')
    const names = Object.entries(s.names)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .map(([n]) => n || 'unnamed')
    console.log(
      `${s.key}: ${(s.room * area).toFixed(0)} m² with ${s.share.toFixed(2)} of the street's light, up to ${s.deep.toFixed(2)} m inside the box · ${names.join(', ')} · at ${spot}`,
    )
  }
  console.log(`${sides.length} sides looked at, ${bad.length} take another light from a room`)
  if (bad.length) process.exitCode = 1
} finally {
  await browser.close()
  await server.close()
}
