import { mirrorFrame } from './renderer/paneMask.ts'
import { jamb as carvedJamb, returnSetback } from './jamb'
import { bridgeGround } from './ground'
import { detailSet } from './renderer/detail'
import { refine } from './renderer/surfaces'
import { shopField } from './shopField'
import { carving } from './carving'
import { delzaFrame } from './drapery'
import { workshop } from './boutiques'
import * as T from 'three'
import { deck, places, galleryAt, portals } from './model'
import { shopGlass, type Finishes } from './streetMaterials'
import { both } from './kit'

const ivory = 0xfff7ec,
  iron = 0x282626
const cube = new T.BoxGeometry()
const bead = new T.SphereGeometry(1, 8, 6)
const column = new T.CylinderGeometry(1, 1, 1, 12)
const plane = new T.PlaneGeometry()
// Assemble in the local frame of a shop, +z toward the pavement, +x to the viewer's right.
function batch(scene: T.Scene, layer: number, detail: ReturnType<typeof detailSet>, facade = false) {
  const rows = new Map<
    string,
    { shape: T.BufferGeometry; mat: T.Material; matrix: T.Matrix4[]; colors: T.Color[] }
  >()
  const base = new T.Matrix4(),
    obj = new T.Object3D()
  function at(x: number, y: number, z: number, angle: number, widthScale = 1) {
    base.makeRotationY(angle).setPosition(x, y, z)
    if (widthScale !== 1) base.scale(obj.scale.set(widthScale, 1, 1))
  }
  function put(
    geo: T.BufferGeometry,
    m: T.Material,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rx = 0,
    rz = 0,
    ry = 0,
  ) {
    if (facade) geo = refine(geo, w, h, d)
    // Avoid one bounding sphere spanning both ends of a 140 m street.
    const cell =
      geo === smallPanel || geo === bead || geo === column || geo === scroll || geo === coffer
        ? Math.floor(base.elements[14] / 18)
        : 0
    const key = geo.id + ':' + m.id + ':' + cell
    if (!rows.has(key)) rows.set(key, { shape: geo, mat: m, matrix: [], colors: [] })
    const row = rows.get(key)!
    obj.position.set(x, y, z)
    obj.rotation.set(rx, ry, rz)
    obj.scale.set(w, h, d)
    obj.updateMatrix()
    row.matrix.push(new T.Matrix4().multiplyMatrices(base, obj.matrix))
    row.colors.push(new T.Color(c))
  }
  function flush() {
    for (const { shape, mat, matrix, colors } of rows.values()) {
      const lit = facade && !mat.transparent
      const mesh = new T.InstancedMesh(lit ? shape.clone() : shape, mat, matrix.length)
      if (lit) mesh.name = shopField.name
      matrix.forEach((m, i) => {
        mesh.setMatrixAt(i, m)
        mesh.setColorAt(i, colors[i])
      })
      mesh.layers.set(mat.transparent ? 3 : layer)
      mesh.receiveShadow = true
      mesh.castShadow = !mat.transparent && shape !== bead
      scene.add(mesh)
      if (!mat.transparent) detail.register(mesh, layer, shape === bead)
    }
  }
  // Each panel retains its own projected-error decision and placement
  // in the render list, even when its immutable grid is shared.
  function panelAt(shape: T.PlaneGeometry, mat: T.Material, c: number, x: number, y: number, z: number) {
    const matrix = new T.Matrix4().makeTranslation(x, y, z).premultiply(base)
    rows.set('piece:' + rows.size, { shape, mat, matrix: [matrix], colors: [new T.Color(c)] })
  }
  return { at, put, panelAt, flush }
}

// A section through a curved cornice or lintel, with the same profile on both sides.
function casting(top: T.Vector2[], bottom: T.Vector2[]) {
  const shape = new T.Shape([...top, ...bottom.slice().reverse()])
  const geo = new T.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false })
  geo.translate(0, 0, -0.5)
  return geo
}
const line = (w: number, y: number) => [new T.Vector2(-w, y), new T.Vector2(w, y)]
function arc(w: number, y: number, rise: number) {
  return Array.from(
    { length: 33 },
    (_, i) => new T.Vector2(w * (i / 16 - 1), y + rise * (i / 16 - 1) ** 2),
  )
}
const cap = casting(arc(0.5, 0, 0.28), arc(0.5, -0.4, 0.24))
const crest = casting(arc(0.5, 0, 0.08), arc(0.5, -0.5, 0.06))
const panel = carving(),
  scroll = carving('scroll'),
  coffer = carving('coffer')
const smallPanel = new T.PlaneGeometry(1, 1, 96, 60)
for (let i = 0; i < smallPanel.attributes.position.count; i++) {
  const x = i % 97,
    y = Math.floor(i / 97)
  smallPanel.attributes.position.setZ(
    i,
    panel.attributes.position.getZ(Math.round((y * 226) / 60) * 361 + Math.round((x * 360) / 96)),
  )
}
smallPanel.computeVertexNormals()
const crown = (y: number) => arc(2.875, y, 0.708)
const field = casting(crown(6.11), line(2.875, 3.766))
const cornice = casting(crown(6.29), arc(2.875, 5.587, 0.921))
const lip = casting(arc(2.875, 5.605, 0.921), arc(2.875, 5.576, 0.921))
const wave = new T.TubeGeometry(
  new T.CatmullRomCurve3(
    Array.from({ length: 55 }, (_, i) => new T.Vector3(0.042 * Math.sin((i * Math.PI) / 6), i / 54, 0)),
  ),
  82,
  0.009,
  6,
)
export type Put = ReturnType<typeof batch>['put']
// The three openings differ in width, roof pitch and carving envelope.
// One set of grids per opening serves both faces and both shop rows.
// Never cache a DELZA receiver: its lightOffset belongs to one batch.
function portalGrids() {
  const variants = new Map<string, T.PlaneGeometry>()
  return (key: string, build: () => T.PlaneGeometry) => {
    if (!variants.has(key)) variants.set(key, build())
    return variants.get(key)!
  }
}
function block(
  side: number,
  m: Finishes,
  b: ReturnType<typeof batch>,
  glass: T.Material,
  facade: ReturnType<typeof batch>,
  grid: ReturnType<typeof portalGrids>,
) {
  const { put, at } = b
  const { stucco, stone, bronze, light } = m
  const { room, text, acropole, endShop } = workshop(put, m)
  const wall = 0xf1e7d3
  function lights(width: number, y: number, rise: number, n: number) {
    for (let j = -n; j <= n; j++) {
      const x = (width * j) / n,
        h = y + rise * (j / n) ** 2
      put(column, bronze, 0x706050, x, h, 0.13, 0.014, 0.071, 0.014)
      put(bead, light, 0xeee5d6, x, h - 0.05, 0.13, 0.023, 0.032, 0.023)
    }
  }
  function pier() {
    // Wide pier between double bays. The scalloped capital wraps onto both returns.
    put(cube, stucco, wall, 0, 4.36, -0.02, 1.48, 8.8, 1.068)
    put(cube, stucco, wall, 0, 4.02, 0.56, 1.13, 8.08, 0.21)
    for (let k = -2; k <= 2; k++) {
      put(column, stucco, ivory, k * 0.216, 7.62, 0.641, 0.114, 1.49, 0.053)
      put(column, stucco, ivory, k * 0.216, 8.806, 0.41, 0.137, 0.583, 0.175)
    }
    for (const i of both)
      put(cap, stucco, wall, 0.67 * i, 8.43, 0.041, 1.277, 1, 0.402, 0, 0, Math.PI / 2)
    put(cap, stucco, wall, 0, 8.37, 0.041, 1.712, 1, 1.47)
    put(cap, stucco, ivory, 0, 8.54, 0.024, 1.765, 0.78, 1.574)
    put(crest, stucco, wall, 0, 9.045, 0.035, 1.13, 1, 1.03)
    for (let i = -2; i <= 2; i++) put(crest, stucco, wall, i * 0.228, 9.115, 0.501, 0.238, 0.84, 0.297)
    for (const i of both) {
      put(cube, stucco, 0xc6bca7, i * 0.7, 3.745, 0.568, 0.109, 7.53, 0.149)
      put(column, stucco, wall, i * 0.741, 7.59, 0.429, 0.127, 0.346, 0.228)
      put(cube, stucco, wall, i * 0.514, 3.41, 0.684, 0.062, 6.827, 0.087)
    }
    put(scroll, m.relief, ivory, 0, 5.52, 0.668, 0.932, 2.89, 1)
    for (const i of both)
      put(cube, stucco, wall, i * 0.236, 3.863, 0.682, 0.026, 0.69, 0.044, 0, -i * 0.72)
  }
  function bay(z: number, dir: number, index: number, sign: number, width: number) {
    const outer = dir === side
    const featured = side === 1 && !outer && z === -24.125
    const lina = side === -1 && !outer && sign === 1
    const delza = side === 1 && outer && sign === -1
    const gimel = side === -1 && !outer && sign === -1 && index === 1
    at(side * 11.25 + dir * 2.75, deck(0, z), z, (dir * Math.PI) / 2, width / 5.75)
    put(field, stucco, wall, 0, 0, -0.37, 1, 1, 0.74)
    put(cornice, stucco, ivory, 0, 0, -0.355, 1, 1, 0.976)
    put(lip, stucco, 0xd8cbb4, 0, 0, -0.115, 1, 1, 0.307)
    put(cube, stucco, wall, 0, 3.763, -0.24, 4.16, 0.12, 0.462)
    lights(2.74, 5.864, 0.653, 13)
    if (featured) put(panel, m.relief, ivory, 0, 4.936, 0.003, 2.754, 1.73, 0.52)
    else put(smallPanel, stucco, wall, 0, 4.936, 0.003, 2.754, 1.73, 0.44)
    for (const i of both) {
      put(cube, stucco, wall, i * 2.414, 1.877, -0.38, 0.911, 3.788, 0.762)
      put(cube, stucco, 0xd6ccb9, i * 2.414, 0.237, -0.367, 0.914, 0.222, 0.833)
      put(cube, stucco, 0xd5cab8, i * 1.9, 1.98, -0.128, 0.132, 3.5, 0.192)
      put(cube, bronze, iron, i * 1.806, 1.929, -0.037, 0.043, 3.42, 0.115)
    }
    put(cube, stone, 0xbdb2a1, 0, 0.186, -0.058, 3.87, 0.089, 0.595)
    if (featured) {
      acropole()
      return
    }
    room(3.72, 3.72, 0x443d36)
    put(plane, outer ? m.secondaryGlass : glass, 0xffffff, 0, 1.918, 0.01, 3.61, 3.354, 1)
    put(cube, bronze, 0x2e2621, 0, 0.319, -0.038, 3.64, 0.191, 0.099)
    put(cube, bronze, 0x2e2621, 0, 3.599, -0.038, 3.64, 0.101, 0.099)
    if (lina && index === 0) {
      put(cube, bronze, iron, 1.04, 2.481, -0.053, 0.493, 2.225, 0.14)
      ;[...'ECKER'].forEach((ch, j) => text(ch, 1.04, 3.373 - j * 0.31, 0.033, 0.272, 0.271))
      ;[...'FILS'].forEach((ch, j) =>
        text(ch, 1.04, 1.908 - j * 0.14, 0.033, ch === 'I' ? 0.021 : 0.104, 0.124),
      )
    }
    if (lina && index === 1) {
      for (let j = -3; j <= 3; j++)
        put(cube, stone, j % 2 ? 0x958166 : 0xc1b69d, j * 0.52, 1.924, -0.637, 0.52, 3.357, 0.16)
      put(cube, bronze, iron, 0, 2.024, -0.227, 1.08, 1.036, 0.041)
      put(cube, stone, 0xc0ad8a, 0, 2.024, -0.197, 0.971, 0.95, 0.031)
      text('SIEGEL', 0, 3.36, 0.045, 2.74, 0.372)
    }
    if (gimel) {
      put(cube, bronze, 0x34271e, 0, 3.28, -0.054, 3.53, 0.66, 0.102)
      text('GIMEL', 0, 3.29, 0.026, 2.476, 0.427)
    }
    if (
      ((lina || delza) && [2, 4].includes(index)) ||
      (side === -1 && !outer && sign === -1 && index === 0)
    ) {
      put(cube, m.awning, ivory, 0, 3.22, 0.966, 3.646, 0.033, 2.226, 0.49)
      for (const i of both) put(cube, bronze, iron, i * 1.77, 2.423, 0.975, 0.019, 0.019, 2.008, -0.264)
    }
  }
  function end(z: number, dir: number, detail: boolean) {
    const y = deck(0, z),
      delza = detail && side === 1 && dir === 1,
      lina = detail && side === -1 && dir === -1
    const { at, put } = delza ? facade : b
    at(side * 11.25, y, z, dir > 0 ? 0 : Math.PI)
    const plaster = delza ? 0xd0c5b4 : wall
    put(cube, stucco, plaster, 0, 4.615, -0.298, 5.5, 1.039, 0.615)
    put(cube, stucco, delza ? 0xc1b8ac : ivory, 0, 4.183, -0.181, 5.648, 0.132, 0.551)
    const half = delza ? delzaFrame.width / 2 : 1.472
    const jamb = 2.75 - half
    for (const i of both) {
      put(
        cube,
        stucco,
        plaster,
        i * (half + jamb / 2),
        2.029,
        delza || lina ? -0.427 : -0.27,
        jamb,
        4.21,
        0.496,
      )
      const centre = i * (half + jamb / 2)
      if (delza) {
        put(cube, stucco, 0xb1a698, centre, 0.302, -0.224, jamb + 0.065, 0.267, 0.66)
        put(cube, stucco, 0xd8cdbd, centre, 0.442, -0.222, jamb + 0.07, 0.018, 0.674)
        put(cube, stucco, 0x9c9385, centre, 0.145, -0.202, jamb + 0.11, 0.09, 0.74)
      } else if (lina) {
        put(cube, stucco, 0xc4baaa, centre + 0.035 * i, 0.32, -0.145, jamb + 0.053, 0.306, 0.568)
        put(cube, stucco, 0xe1dacc, centre + 0.043 * i, 0.479, -0.144, jamb + 0.081, 0.024, 0.607)
        put(cube, stucco, 0xb8b0a2, centre + 0.04 * i, 0.171, -0.135, jamb + 0.08, 0.075, 0.633)
      } else put(cube, stucco, 0xd8cfbe, centre, 0.303, -0.223, jamb + 0.04, 0.442, 0.669)
      if (lina) {
        // A47154 shares the wave cuts but has a narrower opening.
        const scale = jamb / (2.75 - 1.59)
        put(carvedJamb(i), m.jambStone, plaster, 2.75 * (1 - scale) * i, 0, 0, scale, 1, 1)
      } else if (delza) {
        put(carvedJamb(i), m.jambStone, plaster, 0, 0, 0, 1, 1, 1)
      } else {
        const pitch = jamb / 5
        for (let j = 0; j < 5; j++) {
          const x = i * (half + pitch * (j + 0.5))
          put(column, stucco, plaster, x, 2.291, -0.039, pitch * 0.536, 3.643, 0.088)
          if (j % 2 === 0) put(wave, stone, 0xc2ac83, x, 0.46, 0.055, 1, 3.64, 1)
        }
      }
    }
    if (delza || lina) {
      // Recess the glazing behind the fluted returns. The apparent offset of
      // each sign from the jambs is especially clear at these oblique angles.
      at(side * 11.25, y, delza ? delzaFrame.z : z - dir * 0.075, dir > 0 ? 0 : Math.PI)
      if (delza) workshop(put, m).endShop(true)
      else endShop(false)
    } else {
      room(2.95, 4.18, 0x372d22)
      put(plane, m.secondaryGlass, 0xffffff, 0, 2.15, -0.012, 2.94, 3.88, 1)
    }
  }
  for (const p of places.filter((p) => p.kind === 'shops' && Math.sign(p.x) === side)) {
    const s = Math.sign(p.z),
      long = p.d > 20
    const { edges, piers } = galleryAt(p.z)
    const a = edges[long ? 0 : 2],
      e = edges[long ? 1 : 3]
    // At the short southern block the fluted returns reach the pier.
    // Keep the glass on the north block out of the grooves in the stone.
    const returnLength = !long && s > 0 ? 3 : 2.862
    const y = deck(0, p.z)
    at(p.x, y, p.z, 0)
    put(cube, stucco, wall, 0, 2.734, 0, 1.86, 6.052, p.d - 4.52)
    put(cube, stucco, 0xc1b7a5, 0, 5.558, 0, 4.916, 0.42, p.d - 3.75)
    for (const dir of both) {
      const x = p.x + dir * 2.75
      if (long) {
        for (let j = 0; j < 3; j++) {
          const width = (piers[j + 1] - piers[j]) / 2
          for (let i = 0; i < 2; i++) bay(s * (piers[j] + width * (i + 0.5)), dir, j * 2 + i, s, width)
        }
        for (let j = 0; j <= 3; j++) {
          const z = s * piers[j]
          at(x, deck(0, z), z, (dir * Math.PI) / 2)
          pier()
        }
      } else {
        at(x, y, p.z, (dir * Math.PI) / 2)
        put(cube, stucco, wall, 0, 5.001, -0.44, p.d, 2.46, 0.84)
        const opening = p.d - 2 * returnLength
        if (opening > 1.48) {
          put(cube, bronze, iron, 0, 2.02, -0.353, opening, 3.91, 0.06)
          put(plane, dir === side ? m.secondaryGlass : glass, 0xffffff, 0, 2, -0.024, opening, 3.628, 1)
        }
        pier()
      }
      for (const k of both) {
        const z = s * (k < 0 ? a : e),
          Y = deck(0, z)
        at(x, Y, z, (dir * Math.PI) / 2)
        const step = k * s * dir
        const delzaReturn = side === 1 && z === -6.75
        // Stop the side wall behind the rearmost surface of the carving.
        const linaReturn = side === -1 && z === 6.75 && dir === 1
        const setback = delzaReturn ? returnSetback : 0
        const depth = delzaReturn ? 2.75 - delzaFrame.width / 2 - 0.02 : linaReturn ? 1.09 : 1.226
        put(
          cube,
          stucco,
          wall,
          step * ((returnLength + setback) / 2),
          2.036,
          -depth / 2 - (linaReturn ? 0.16 : 0.015),
          returnLength - setback,
          4.104,
          depth,
        )
        if (linaReturn) {
          // A47154 shows the wave cuts continuing around the street corner.
          const scale = (returnLength - 0.12) / (4 * 0.58)
          put(carvedJamb(step, 4), m.jambStone, wall, step * (0.12 - 1.59 * scale), 0, 0, scale, 1, 1)
        } else
          for (let j = 0; j < 8; j++)
            put(
              column,
              stucco,
              wall,
              step * (0.17 + j * 0.33 + (j === 0 ? setback / 2 : 0)),
              2.21,
              -0.049,
              0.169 - (j === 0 ? setback / 2 : 0),
              3.81,
              0.116,
            )
        put(cube, stucco, 0xe5ddc8, step * 1.348, 0.32, -0.078, 2.714, 0.398, 0.398)
        put(cube, stucco, ivory, step * 1.39, 4.174, -0.037, 2.802, 0.132, 0.32)
      }
    }
    end(s * a, -s, long && a < 10)
    end(s * e, s, false)
  }
  // The portal springs from the fluted return. Its outer moulding
  // follows the inclined soffit, then curves up into the neighbouring pier.
  for (const { center, half, flat, high, crown } of Object.values(portals)) {
    const y = deck(0, center),
      low = 5.112,
      edge = half + 2.67
    const soffit = [
      new T.Vector2(-edge, 4.17),
      new T.Vector2(-half, 4.17),
      new T.Vector2(-half, low),
      ...line(flat, high),
      new T.Vector2(half, low),
      new T.Vector2(half, 4.17),
      new T.Vector2(edge, 4.17),
    ]
    function profile(d: number) {
      const left = [
        new T.Vector2(-edge, 7.38 + d),
        new T.Vector2(-half - 1.7, 6.93 + d),
        new T.Vector2(-half - 0.82, 6.88 + d),
        new T.Vector2(-half, 7.04 + d),
      ]
      return [
        ...left,
        ...arc(crown, high + 1.555 + d, 0.255),
        ...left.reverse().map((p) => new T.Vector2(-p.x, p.y)),
      ]
    }
    at(side * 11.25, y, center, Math.PI / 2)
    put(casting(profile(0), soffit), stucco, wall, 0, 0, 0, 1, 1, 5.5)
    put(casting(profile(0.15), profile(-0.144)), stucco, ivory, 0, 0, 0, 1, 1, 5.776)
    put(casting(profile(-0.17), profile(-0.248)), stucco, ivory, 0, 0, 0, 1, 1, 5.621)
    const points = soffit.slice(2, -2)
    for (let j = 0; j < 3; j++) {
      const a = points[j],
        e = points[j + 1],
        length = e.distanceTo(a),
        ang = Math.atan2(e.y - a.y, e.x - a.x)
      const rows = Math.max(2, Math.round(length / 1.64))
      const board = (
        t: number,
        offset: number,
        z: number,
        w: number,
        h: number,
        d: number,
        c: number,
        mat = stucco,
        geo: T.BufferGeometry = cube,
      ) => {
        put(
          geo,
          mat,
          c,
          a.x + (e.x - a.x) * t + offset * Math.sin(ang),
          a.y + (e.y - a.y) * t - offset * Math.cos(ang),
          z,
          w,
          h,
          d,
          0,
          ang,
        )
      }
      for (let k = -1.5; k <= 1.5; k++) {
        board(0.5, 0.036, k * 1.412, length, 0.112, 0.209, 0xbbb099)
        for (let l = 0; l <= rows; l++)
          board(l / rows, 0.101, k * 1.412, 0.049, 0.04, 0.049, ivory, stone, bead)
      }
      for (let v = -1; v <= 1; v++) {
        for (let l = 0; l < rows; l++) {
          board((l + 0.5) / rows, 0.008, v * 1.412, length / rows - 0.12, 0.034, 1.216, 0x735142, stone)
          board(l / rows, 0.031, v * 1.412, 0.196, 0.098, 1.257, 0xb8a991)
          if ((l + v) % 2 === 0) {
            const t = (l + 0.5) / rows
            // Rotate the carving into the inclined soffit.
            const face = grid('soffit:' + center + ':' + j, () =>
              coffer
                .clone()
                .scale(length / rows - 0.24, 1.12, 0.71)
                .rotateX(Math.PI / 2)
                .rotateZ(ang),
            )
            b.panelAt(
              face,
              m.relief,
              0xeedba6,
              a.x + (e.x - a.x) * t + 0.031 * Math.sin(ang),
              a.y + (e.y - a.y) * t - 0.031 * Math.cos(ang),
              v * 1.412,
            )
          }
        }
      }
    }
    for (const k of both) {
      at(side * 11.25 + k * 2.75, y, center, (k * Math.PI) / 2)
      const rim = profile(-0.31)
      // Keep the plasterwork entirely within the stepped reveal.
      for (let i = 0; i < rim.length - 1; i++) {
        const a = rim[i],
          b = rim[i + 1],
          n = Math.max(1, Math.round(a.distanceTo(b) / 0.255))
        for (let j = 0; j < n; j++)
          put(
            bead,
            light,
            ivory,
            a.x + ((b.x - a.x) * j) / n,
            a.y + ((b.y - a.y) * j) / n,
            0.102,
            0.028,
            0.031,
            0.028,
          )
      }
      for (let j = 0; j < 7; j++) {
        const face = grid('rim:' + center + ':' + j, () => {
          const g = scroll.clone(),
            p = g.attributes.position
          for (let i = 0; i < p.count; i++) {
            const x = ((2 * (p.getX(i) + j + 0.5)) / 7 - 1) * (edge - 0.33)
            const l = rim.findIndex((v) => v.x > x),
              a = rim[l - 1],
              b = rim[l]
            const top = a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x) - 0.1
            const bottom =
              Math.abs(x) > half
                ? 4.27
                : high - ((high - low) * Math.max(0, Math.abs(x) - flat)) / (half - flat) + 0.115
            p.setXYZ(i, x, bottom + (top - bottom) * (p.getY(i) + 0.5), p.getZ(i) * 0.9 + 0.004)
          }
          // The source can already have bounds from the piers. After
          // deformation its cloned unit box and sphere are no longer valid.
          g.boundingBox = g.boundingSphere = null
          g.computeVertexNormals()
          return g
        })
        b.panelAt(face, m.relief, wall, 0, 0, 0)
      }
    }
  }
}
export function street(scene: T.Scene, m: Finishes) {
  bridgeGround(scene, m, deck)
  const detail = detailSet(scene)
  const grid = portalGrids()
  const frame = mirrorFrame(scene)
  const mirrors = both.map((side) => {
    const b = batch(scene, side > 0 ? 1 : 2, detail)
    const glass = shopGlass(side, frame)
    const facade = batch(scene, side > 0 ? 1 : 2, detail, true)
    block(side, m, b, glass.material, facade, grid)
    facade.flush()
    b.flush()
    return glass
  })
  return (renderer: T.WebGLRenderer, camera: T.PerspectiveCamera, frustum: T.Frustum) => {
    detail.select(camera, renderer.domElement.height)
    const visible =
      Math.abs(camera.position.x) < 8.49 && Math.abs(camera.position.z) < 88 && camera.position.y < 14
    for (const mirror of mirrors) {
      mirror.material.visible = visible && frustum.intersectsBox(mirror.panes)
      if (mirror.material.visible) mirror.render(renderer, scene, camera)
    }
  }
}
