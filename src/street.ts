import * as T from 'three'
import { deck, places } from './model'
import { shopGlass, type Finishes } from './streetMaterials'
import { both } from './kit'

const ivory = 0xfff7ec,
  chalk = 0xfff8ed,
  brass = 0xe5af56,
  iron = 0x282626
const cube = new T.BoxGeometry()
const bead = new T.SphereGeometry(1, 8, 6)
const column = new T.CylinderGeometry(1, 1, 1, 12)
const plane = new T.PlaneGeometry()
const medallion = new T.CylinderGeometry(1, 1, 1, 64)

function panel(col: number, row: number, nx: number, ny: number) {
  const g = new T.PlaneGeometry()
  const uv = g.attributes.uv
  for (let i = 0; i < 4; i++)
    uv.setXY(i, (col + 0.008 + 0.984 * uv.getX(i)) / nx, 1 - (row + 0.992 - 0.984 * uv.getY(i)) / ny)
  return g
}
const windows = Array.from({ length: 4 }, (_, i) => panel(i % 2, Math.floor(i / 2), 2, 2))
const signs = Array.from({ length: 16 }, (_, i) => panel(i % 2, Math.floor(i / 2), 2, 8))
const friezes = Array.from({ length: 3 }, (_, i) => panel(0, i, 1, 3))

// Assemble in the local frame of a shop, +z toward the pavement, +x to the viewer's right.
function batch(scene: T.Scene, layer: number) {
  const rows = new Map<
    string,
    { shape: T.BufferGeometry; mat: T.Material; matrix: T.Matrix4[]; colors: T.Color[] }
  >()
  const base = new T.Matrix4(),
    obj = new T.Object3D()
  function at(x: number, y: number, z: number, angle: number) {
    base.makeRotationY(angle).setPosition(x, y, z)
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
  ) {
    const key = geo.id + ':' + m.id
    if (!rows.has(key)) rows.set(key, { shape: geo, mat: m, matrix: [], colors: [] })
    const row = rows.get(key)!
    obj.position.set(x, y, z)
    obj.rotation.set(rx, 0, rz)
    obj.scale.set(w, h, d)
    obj.updateMatrix()
    row.matrix.push(new T.Matrix4().multiplyMatrices(base, obj.matrix))
    row.colors.push(new T.Color(c))
  }
  function flush() {
    for (const { shape, mat, matrix, colors } of rows.values()) {
      const mesh = new T.InstancedMesh(shape, mat, matrix.length)
      matrix.forEach((m, i) => {
        mesh.setMatrixAt(i, m)
        mesh.setColorAt(i, colors[i])
      })
      mesh.layers.set(mat.transparent ? 3 : layer)
      mesh.receiveShadow = true
      mesh.castShadow = !mat.transparent && shape !== bead
      scene.add(mesh)
    }
  }
  return { at, put, flush }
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
  return Array.from({ length: 25 }, (_, i) => {
    const t = (i - 12) / 12
    return new T.Vector2(w * t, y + rise * t * t)
  })
}
const fascia = casting(arc(2.25, 6.22, 0.65), line(2.25, 3.75))
const cornice = casting(arc(2.26, 6.39, 0.65), arc(2.26, 6.17, 0.65))
const moulding = casting(arc(2.26, 6.115, 0.65), arc(2.26, 6.044, 0.65))
const crest = casting(arc(0.49, 0, 0.16), arc(0.49, -0.43, 0.15))

function block(side: number, m: Finishes, b: ReturnType<typeof batch>, glass: T.Material) {
  const { put, at } = b
  const { stucco, stone, gold, bronze, light } = m

  function shop(id: number, outer: boolean, piza = false) {
    const index = id % 16,
      which = piza ? 3 : index % 8
    const paint = [0x33443b, 0x4d231f, 0x242222, 0x203537][index % 4]
    const stoneColor = [ivory, 0xfff6ed, 0xfff6eb, ivory][id % 4]
    put(fascia, stucco, stoneColor, 0, 0, -0.35, 1, 1, 0.7)
    put(cornice, stucco, chalk, 0, 0, -0.31, 1, 1, 0.88)
    put(moulding, gold, brass, 0, 0, 0.022, 1, 1, 0.055)
    put(friezes[id % 3], m.relief, ivory, 0, 5.01, 0.022, 3.79, 1.87, 1)
    for (const k of both) {
      put(cube, stone, 0xd2ac77, 0, 5.01 + k * 0.96, 0.038, 3.85, 0.055, 0.072)
      put(cube, stone, 0xd2ac77, k * 1.925, 5.01, 0.038, 0.052, 1.97, 0.07)
    }
    for (let j = -9; j <= 9; j++) {
      const x = j * 0.215,
        y = 6.016 + 0.65 * (x / 2.25) ** 2
      put(bead, light, 0xffe2ab, x, y, 0.084, 0.042, 0.053, 0.042)
    }
    // The recessed showcase is a shallow stage, with the image behind its trim and glass.
    put(cube, stone, paint, 0, 1.89, -0.57, 4.51, 4.05, 0.22)
    put(windows[which % 4], m.displays[Math.floor(which / 4)], 0xffffff, 0, 1.905, -0.449, 4.1, 2.895, 1)
    put(plane, outer ? m.secondaryGlass : glass, 0xffffff, 0, 1.91, 0.01, 4.04, 2.84, 1)
    // Recessed returns, sill and head conceal the edges of the scene at grazing angles.
    put(cube, bronze, paint, 0, 0.283, -0.19, 4.33, 0.55, 0.58)
    put(cube, gold, brass, 0, 0.529, -0.213, 3.97, 0.012, 0.47)
    put(cube, bronze, iron, 0, 3.218, -0.221, 3.97, 0.09, 0.487)
    put(cube, stone, 0x8b7464, 0, 0.084, -0.07, 4.38, 0.164, 0.61)
    put(cube, gold, brass, 0, 0.51, 0.12, 4.11, 0.028, 0.07)
    put(cube, bronze, iron, 0, 0.187, 0.12, 4.16, 0.096, 0.094)
    for (const y of [0.261, 0.429]) put(cube, gold, brass, 0, y, 0.11, 3.932, 0.011, 0.033)
    for (let j = -4; j <= 4; j++)
      put(cube, gold, brass, j * 0.467, 0.345, 0.114, 0.034, 0.034, 0.022, 0, Math.PI / 4)
    put(cube, bronze, iron, 0, 3.58, -0.16, 4.22, 0.75, 0.46)
    if (piza) {
      // The circular nameplate spans the transom at the arch in Léon's June view.
      put(medallion, gold, brass, 0, 3.53, 0.182, 0.88, 0.102, 0.88, Math.PI / 2)
      put(medallion, stone, 0xd6c8ad, 0, 3.53, 0.241, 0.843, 0.044, 0.843, Math.PI / 2)
      put(signs[9], m.inscriptions, 0xffffff, 0, 3.53, 0.271, 1.28, 0.68, 1)
      for (const i of both) {
        put(cube, gold, brass, i * 0.51, 4.14, 0.164, 0.048, 0.49, 0.053)
        for (let j = -6; j <= 6; j++) {
          const t = j / 6
          put(bead, gold, brass, i * (1.3 + 0.59 * t), 3.64 + 0.26 * t * t, 0.142, 0.056, 0.063, 0.043)
        }
      }
    } else put(signs[index], m.inscriptions, 0xffffff, 0, 3.56, 0.085, 3.974, 0.586, 1)
    for (const jy of [0.55, 3.22, 3.904]) put(cube, gold, brass, 0, jy, 0.098, 4.12, 0.044, 0.07)
    for (const i of both) {
      put(cube, bronze, paint, i * 2.056, 1.94, -0.14, 0.198, 3.94, 0.65)
      put(cube, bronze, paint, i * 1.967, 1.92, -0.247, 0.031, 2.81, 0.5)
      for (let j = 1; j < 5; j++)
        put(column, gold, brass, i * 1.946, 1.91, -j * 0.098, 0.008, 2.79, 0.008)
      put(cube, gold, brass, i * 1.985, 1.92, 0.138, 0.047, 3.49, 0.095)
      put(cube, bronze, iron, i * 0.877, 1.92, 0.046, 0.058, 2.79, 0.088)
      put(cube, gold, brass, i * 0.877, 1.92, 0.095, 0.015, 2.79, 0.017)
      put(cube, gold, brass, i * 1.427, 0.325, 0.14, 0.97, 0.017, 0.027)
      put(cube, bronze, iron, i * 1.43, 2.83, 0.045, 1.042, 0.04, 0.061)
      if (id % 3 !== 0) {
        for (let j = -2; j <= 2; j++)
          put(cube, gold, brass, i * 1.43 + j * 0.19, 3.014, 0.081, 0.012, 0.402, 0.025, 0, 0.4 * i)
      }
    }
    if (!outer && id % 2 === 1) {
      // Glazed door on one side with a bar pull and a brass kick plate.
      const edge = id % 4 === 1 ? -1 : 1
      put(cube, bronze, paint, edge * 1.424, 0.417, 0.164, 1.026, 0.491, 0.05)
      put(cube, gold, brass, edge * 1.424, 0.339, 0.197, 0.964, 0.197, 0.019)
      put(cube, bronze, iron, edge * 1.424, 0.339, 0.21, 0.871, 0.154, 0.01)
      for (const i of both)
        put(bead, gold, brass, edge * 1.424 + i * 0.391, 0.339, 0.22, 0.017, 0.017, 0.014)
      for (const y of [0.669, 2.611]) put(cube, gold, brass, edge * 1.424, y, 0.133, 1.059, 0.036, 0.049)
      for (const y of [1.048, 1.734]) {
        put(bead, gold, brass, edge * 0.977, y, 0.136, 0.061, 0.061, 0.047)
        put(cube, gold, brass, edge * 0.977, y, 0.197, 0.025, 0.025, 0.125)
      }
      put(column, gold, brass, edge * 0.977, 1.389, 0.25, 0.027, 0.819, 0.027)
      put(cube, stone, 0x99806d, edge * 1.427, 0.181, 0.233, 1.127, 0.089, 0.408)
    }
    // Scalloped valance, rolled edge, striped woven canvas and brass stays.
    if ((id % 4 === 0 || id % 7 === 2) && !outer) {
      const stripe = index % 8 === 0 ? 0xa15d48 : 0x487166
      for (let j = -8; j <= 8; j++) {
        const x = j * 0.232,
          c = j % 2 ? stripe : ivory
        put(cube, m.awning, c, x, 3.5, 0.97, 0.233, 0.035, 2.074, 0.497)
        put(cube, m.awning, c, x, 2.901, 1.876, 0.233, 0.217, 0.043)
        put(bead, m.awning, c, x, 2.803, 1.875, 0.119, 0.082, 0.022)
      }
      for (const i of both) {
        put(cube, bronze, iron, i * 1.87, 2.716, 0.94, 0.035, 0.046, 1.93, -0.31)
        put(bead, gold, brass, i * 1.87, 3.017, 1.88, 0.063, 0.063, 0.064)
      }
    }
  }
  function pier(x: number, h: number, width: number) {
    const level = h - 0.06
    put(cube, stucco, ivory, x, level / 2, -0.14, width, level, 0.63)
    for (let j = -2; j <= 2; j++) {
      put(
        column,
        stucco,
        j % 2 ? 0xf0e5d2 : ivory,
        x + width * j * 0.172,
        level * 0.495,
        0.156,
        width * 0.085,
        level - 0.49,
        0.125,
      )
    }
    for (const [y, w, d, c] of [
      [0.11, 1.24, 0.23, 0xa48c72],
      [0.26, 1.16, 0.085, ivory],
      [0.335, 1.09, 0.052, ivory],
      [level - 0.25, 1.14, 0.175, ivory],
    ]) {
      put(cube, stucco, c, x, y, 0.056, width * w, d, 0.628)
    }
    put(crest, stucco, chalk, x, level, 0.006, width * 1.25, 1, 0.85)
    put(crest, gold, brass, x, level - 0.39, 0.172, width * 1.17, 0.115, 0.563)
    for (const i of both)
      put(cube, gold, brass, x + i * width * 0.334, level * 0.572, 0.27, 0.016, level * 0.6, 0.017)
    for (let j = -1; j <= 1; j++)
      put(
        cube,
        gold,
        brass,
        x + j * width * 0.198,
        h - 1.48 - Math.abs(j) * 0.19,
        0.292,
        0.09,
        0.54,
        0.042,
        0,
        0.05,
      )
  }
  const shops = places.filter((p) => p.kind === 'shops' && Math.sign(p.x) === side)
  let count = 0
  for (const p of shops) {
    const n = p.d / 4.5
    for (let j = 0; j < n; j++) {
      const z = p.z + (j - (n - 1) / 2) * 4.5
      const y = deck(p.x, z)
      const id = (count + (side > 0 ? 0 : 6)) % 16
      at(p.x, y, z, 0)
      put(cube, stucco, 0xd9c8ae, 0, 2.94, 0, 4.12, 6.26, 3.49)
      put(cube, stucco, 0xc5b49c, 0, 5.94, 0, 4.25, 0.31, 4.5)
      for (const dir of both) {
        at(side * 11.25 + dir * 2.75, y, z, (dir * Math.PI) / 2)
        const front = dir === side ? id + 4 : id
        shop(front % 16 === 9 ? 1 : front, dir === side)
        if (j > 0 || z < -58) pier(dir * 2.25, j % 2 === 0 ? 7.35 : 8.32, j % 2 === 0 ? 0.44 : 0.57)
        if (j === n - 1 && z > 58) pier(-dir * 2.25, 8.87, 0.68)
      }
      count++
    }
    for (const end of both) {
      const z = p.z + end * p.d * 0.5,
        y = deck(p.x, z)
      at(p.x, y, z, end === 1 ? 0 : Math.PI)
      const piza = side > 0 && z === -6.75
      shop(piza ? 9 : end === 1 ? 3 : 5, true, piza)
      for (const i of both) pier(2.32 * i, 7.3, 0.77)
    }
  }
  for (const [center, half] of [
    [0, 6.75],
    [-49.875, 2.625],
    [49.875, 2.625],
  ]) {
    const y = deck(0, center),
      low = half > 4 ? 5.41 : 4.52,
      high = half > 4 ? 9.33 : 7.09
    const inner = half * 0.42
    const opening = [new T.Vector2(-half, low), ...line(inner, high), new T.Vector2(half, low)]
    at(side * 11.25, y, center, Math.PI / 2)
    const crown = (a: number) => arc(half, (half > 4 ? 10.24 : 7.86) + a, 0.72)
    put(casting(crown(0), opening), stucco, ivory, 0, 0, 0, 1, 1, 5.68)
    put(casting(crown(0.19), crown(-0.12)), stucco, chalk, 0, 0, 0, 1, 1, 6.03)
    put(casting(crown(-0.13), crown(-0.208)), gold, brass, 0, 0, 0, 1, 1, 5.891)
    const coffers = Math.round((inner * 2) / 1.25)
    for (let j = 0; j < 3; j++) {
      const a = opening[j],
        e = opening[j + 1],
        l = e.distanceTo(a),
        ang = Math.atan2(e.y - a.y, e.x - a.x)
      for (const k of both) {
        put(
          cube,
          stone,
          0xc3a475,
          (a.x + e.x) / 2,
          (a.y + e.y) / 2,
          k * 2.846,
          l + 0.14,
          0.147,
          0.139,
          0,
          ang,
        )
        put(
          cube,
          gold,
          brass,
          (a.x + e.x) / 2,
          (a.y + e.y) / 2 + 0.171,
          k * 2.86,
          l + 0.094,
          0.039,
          0.082,
          0,
          ang,
        )
      }
      const nr = j === 1 ? coffers : Math.ceil(l / 1.12)
      for (let u = 0; u < nr; u++) {
        const t = (u + 0.5) / nr,
          x = T.MathUtils.lerp(a.x, e.x, t),
          h = T.MathUtils.lerp(a.y, e.y, t)
        for (let v = -2; v <= 2; v++) {
          put(cube, bronze, iron, x, h - 0.024, v * 1.06, l / nr - 0.051, 0.057, 1.031, 0, ang)
          put(cube, gold, brass, x, h - 0.065, v * 1.06, l / nr - 0.165, 0.036, 0.92, 0, ang)
          put(cube, stone, 0x724c34, x, h - 0.103, v * 1.06, l / nr - 0.216, 0.037, 0.85, 0, ang)
          put(bead, gold, brass, x, h - 0.133, v * 1.06, 0.141, 0.072, 0.147)
        }
      }
    }
    for (const k of both) {
      at(side * 11.25 + k * 2.862, y, center, (k * Math.PI) / 2)
      put(friezes[1], m.relief, ivory, 0, high + 0.48, 0.001, inner * 1.91, 0.6, 1)
      for (let j = -18; j <= 18; j++) {
        const t = j / 18
        put(
          bead,
          light,
          0xffe4ad,
          t * half,
          (half > 4 ? 10 : 7.62) + 0.72 * t * t,
          0.11,
          0.047,
          0.055,
          0.047,
        )
      }
      for (const i of both) pier(i * (half + 0.04), high + 1.86, 0.751)
    }
  }
}

function surface(
  scene: T.Scene,
  x: number,
  width: number,
  height: number,
  tile: number,
  m: T.MeshStandardMaterial,
) {
  const geo = new T.PlaneGeometry(width, 140, 64, 140)
  geo.rotateX(-Math.PI / 2)
  const { position, uv } = geo.attributes
  const colours = []
  for (let i = 0; i < position.count; i++) {
    const u = x + position.getX(i),
      z = position.getZ(i)
    position.setXYZ(i, u, deck(u, z) + height, z)
    uv.setXY(i, u / tile, -z / tile)
    // Approximate contact shadows around projecting plinths, including the returns in each passage.
    const ax = Math.abs(u),
      az = Math.abs(z)
    const edge = Math.hypot(
      Math.max(8.24 - ax, ax - 14.26, 0),
      Math.max(6.36 - az, 2.26 - Math.abs(az - 49.875), az - 61.9, 0),
    )
    const ao =
      (0.22 + 0.78 * Math.min(Math.sqrt(edge * 1.42), 1)) *
      (0.55 + 0.45 * Math.min(Math.abs(ax - 6.31) * 4, 1)) *
      (0.94 + 0.04 * Math.sin(0.8 * z + u) + 0.04 * Math.cos(2.6 * u - z))
    colours.push(ao, ao, ao)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  geo.computeVertexNormals()
  m.vertexColors = true
  const obj = new T.Mesh(geo, m)
  obj.receiveShadow = true
  scene.add(obj)
}
export function street(scene: T.Scene, m: Finishes) {
  surface(scene, 0, 12.8, 0.044, 2.98, m.setts)
  const mirrors = both.map((side) => {
    const b = batch(scene, side > 0 ? 1 : 2)
    const glass = shopGlass(side)
    surface(scene, side * 13.13, 13.48, 0.174, 7.84, m.paving)
    block(side, m, b, glass.material)
    for (let j = -69.5; j <= 69.5; j++) {
      b.at(6.431 * side, deck(0, j), j, 0)
      b.put(cube, m.stucco, 0xcbc4ad, 0, 0.095, 0, 0.248, 0.184, 0.99, j * 0.000563)
      if ((j + 0.5) % 14 === 0) {
        b.put(cube, m.bronze, iron, -side * 0.316, 0.044, 0, 0.371, 0.015, 0.593, j * 0.000563)
        for (let i = -4; i <= 4; i++)
          b.put(
            cube,
            m.bronze,
            0x817057,
            -side * 0.316,
            0.055,
            i * 0.061,
            0.335,
            0.012,
            0.025,
            j * 0.000563,
          )
      }
    }
    b.flush()
    return glass
  })
  return (renderer: T.WebGLRenderer, camera: T.PerspectiveCamera, frustum: T.Frustum) => {
    const visible =
      Math.abs(camera.position.x) < 8.49 && Math.abs(camera.position.z) < 88 && camera.position.y < 14
    for (const mirror of mirrors) {
      mirror.material.visible = visible && frustum.intersectsBox(mirror.panes)
      if (mirror.material.visible) mirror.render(renderer, scene, camera)
    }
  }
}
