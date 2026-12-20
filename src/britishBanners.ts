import * as T from 'three'
import { mastSite } from './britainGarden.ts'
import { britishFrame, tintedCasting } from './britishMetal.ts'
import { Mold, layer } from './geometry/mold.ts'

// Shared vertices keep neighbouring strips smooth across the fold.
// The three occupied side masts in A45534. A45536 shows the narrow,
// twisting pendant below the white one. The far blue cloth turns almost
// edge on in the front view. See its full breadth in A45525.
function drape(fabric: Mold, at: (u: number, t: number) => T.Vector3, n: number, m: number) {
  for (let j = 0; j <= m; j++) {
    for (let i = 0; i <= n; i++) {
      const k = fabric.vertex(at(i / n, j / m))
      if (i && j) fabric.indices.push(k - n - 2, k - 1, k, k - n - 2, k, k - n - 1)
    }
  }
}

export function britishBanners(scene: T.Scene, banner?: T.Texture) {
  const fields = new Map<Mold, { slot: number; height: number }>()
  const columns = 32,
    rows = 36
  const hems: T.Vector3[] = []
  const parts = new Map<number, Mold>()
  const rod = layer(parts, 0x765e46)
  function hang(
    x: number,
    z: number,
    top: number,
    w: number,
    h: number,
    angle: number,
    tint: number,
    cant = 0,
    slip = 0,
  ) {
    hems.push(new T.Vector3(x, top - h, z))
    const c = Math.cos(angle),
      s = Math.sin(angle)
    const point = (a: number, b: number, d: number) =>
      new T.Vector3(x + c * a + s * d, top - b + cant * a, z - s * a + c * d)
    // The hitches lie astride the pole. A45534 pins the slight cant of
    // both spars and a sideways slide along the first, under tension.
    const bar = w * 0.51 + Math.abs(slip)
    rod.cord([point(-bar, 0, 0.126), point(bar, 0, 0.126)], 0.021, 8)
    for (const u of [-0.39, 0.39])
      rod.cord([point(u * w, 0.0, 0.126), point(0, -0.245, 0.028)], 0.009, 5)
    const cloth = layer(parts, tint)
    fields.set(cloth, { slot: fields.size, height: h })
    // Rigid at the crossbar. Folds gather towards the weighted end.
    function at(u: number, t: number) {
      const gather = (1 - Math.exp(-5 * t)) * (1 - 0.15 * t * t * t)
      const wave = Math.sin(t * 6.4 + z)
      const a = slip * (1 - t) + w * ((u - 0.5) * (1 - 0.74 * gather) + 0.12 * t * wave)
      const ripple = Math.sin(15 * u + t * 4) + 0.37 * Math.sin(28 * u - 2 * t)
      const d = 0.126 + gather * (0.187 + 0.068 * ripple + 0.084 * t * wave)
      // The lower folds turn outwards around the mast, clearing the coping
      // and the wall below. The top metre still follows the crossbar.
      const twist = T.MathUtils.smoothstep(h * t, 1, 4.1)
      const theta = T.MathUtils.lerp(angle, Math.sign(x) * 1.44, twist)
      return new T.Vector3(
        x + Math.cos(theta) * a + Math.sin(theta) * d,
        top - h * t - 0.031 * t * ripple + cant * a,
        z - Math.sin(theta) * a + Math.cos(theta) * d,
      )
    }
    drape(cloth, at, columns, rows)
    for (const u of [0, 1])
      cloth.cord(
        Array.from({ length: rows + 1 }, (_, i) => at(u, i / rows)),
        0.006,
        5,
      )
    rod.cord([at(0.5, 1), at(0.5, 1).add(new T.Vector3(0, -0.127, 0))], 0.027, 7)
  }
  hang(-7.83, -4.3, 15.32, 1.18, 5.6, 0.11, 0xe8e2d2, 0.076, 0.074)
  hang(-7.83, -9.7, 15.45, 1.54, 5.07, 0.96, 0x683526, 0.27)
  hang(7.83, -9.7, 15.81, 1.06, 6.65, -1.25, 0x2f3759)
  // Inferred from the changing outline of the shadow in A45534–35.
  // The hem and the crossbar cast separate shadows on the curved wall.
  const sheet = layer(parts, 0xebe8d8)
  const v = (x: number, y: number, z = 0) => new T.Vector3(mastSite.x + x, y, mastSite.z + z)
  rod.cord([v(-2.91, 16.38), v(0.56, 16.38)], 0.044, 9)
  function field(u: number, t: number) {
    const wind = 0.5 * (1 - Math.cos(t * Math.PI))
    const offset = wind * (0.074 * Math.sin(24 * u + t) + 0.038 * Math.cos(45 * u + 2 * t))
    return v(
      -2.49 + 1.94 * u + t * (1.58 - 1.58 * u),
      15.94 - 4.27 * t + offset,
      0.21 + offset + 0.36 * wind - u * t * 0.16,
    )
  }
  drape(sheet, field, 40, 36)
  for (const u of [0, 0.25, 0.5, 0.75, 1]) {
    rod.cord([v(-2.49 + 1.94 * u, 16.38), field(u, 0)], 0.012, 5)
  }
  hems.push(field(0.5, 1))
  const geometry = tintedCasting(parts)
  // Map the first 1.4 m of each pennant by developed cloth coordinates,
  // keeping the insignia continuous through the pleats. Hardware samples
  // the white margin. Below the insignia the ground colour continues.
  const colours = geometry.attributes.color
  const uv = new T.BufferAttribute(new Uint16Array(colours.count * 2), 2, true)
  let first = 0
  for (const part of parts.values()) {
    const field = fields.get(part)
    for (let i = 0; i < part.p.length / 3; i++) {
      if (field && i < (columns + 1) * (rows + 1)) {
        const u = (i % (columns + 1)) / columns
        const fall = (Math.floor(i / (columns + 1)) * field.height) / rows
        uv.setXY(
          first + i,
          (field.slot * 256 + 8 + 240 * u) / 832,
          1 - (16 + 205 * Math.min(fall, 1.4)) / 320,
        )
        colours.setXYZ(first + i, 1, 1, 1)
      } else uv.setXY(first + i, 800 / 832, 0.5)
    }
    first += part.p.length / 3
  }
  geometry.setAttribute('uv', uv)
  const mesh = new T.Mesh(
    geometry,
    new T.MeshStandardMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 0.93,
      map: banner ?? null,
    }),
  )
  mesh.name = 'British banners'
  mesh.applyMatrix4(britishFrame())
  mesh.castShadow = mesh.receiveShadow = true
  // Hold the depth caster at rest, as for trees. A moving cast shape
  // would jump when the cached sun map advances to the next block.
  geometry.computeBoundingSphere()
  geometry.boundingSphere!.radius += 0.19
  const breeze = bannerWind(hems.map((h) => h.applyMatrix4(mesh.matrix)))
  mesh.material.onBeforeCompile = (shader) => {
    shader.uniforms.bannerBend = { value: breeze.bends }
    shader.vertexShader =
      'uniform vec4 bannerBend[4];\n' +
      shader.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          `#include <beginnormal_vertex>
          int mast = position.z>0. ? 3 : position.x>0. ? 2 : position.z> -6. ? 0 : 1;
          vec4 swing = bannerBend[mast];
          // Stiff top and cords. All attached trim follows the same
          // continuous cubic bend. Shear normals by its exact derivative.
          float d = max(0.,15.18-position.y) * .15625;
          vec2 shift = swing.xy + swing.zw*(1.-d);
          objectNormal.y += .15625*d*dot(objectNormal.xz,2.*shift-d*swing.zw);`,
        )
        .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.xz += d*d*shift;')
  }
  scene.add(mesh)
  return breeze
}

// Same wave direction and gust envelope as the nearby canopy. Two phases
// let the lower edge trail the gather without moving the stitched hoist.
function bannerWind(hems: T.Vector3[]) {
  const bends = hems.map(() => new T.Vector4(0, 0, 0, 0))
  function advance(seconds: number) {
    const start = T.MathUtils.smoothstep(seconds, 0, 0.7)
    for (let i = 0; i < hems.length; i++) {
      const { x, z } = hems[i]
      const phase = x * 0.18 - z * 0.07 + 0.79 * seconds
      const crest = Math.sin(phase) + 0.52 * Math.sin(phase * 1.43 + z * 0.08)
      const gust = start * (0.14 + 0.86 * T.MathUtils.smoothstep(crest, 0.42, 1.42))
      const wave = phase * 3.2 + i
      const bow = Math.sin(wave + 0.7 * Math.sin(phase * 2))
      bends[i].set(
        gust * (i === 2 ? 0.044 : -0.044) * (1 + bow),
        gust * (0.036 * Math.cos(wave) - 0.057),
        gust * 0.102 * Math.cos(wave + 0.7),
        gust * 0.091 * Math.sin(wave + 0.7),
      )
    }
  }
  return Object.assign(advance, { bends })
}
