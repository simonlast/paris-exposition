import * as T from 'three'
import { box, closeCity, oval, reflectedCity } from './kit.ts'
import { lampShadow } from './bridgeLights.ts'
import { atlasUV, type PlantTextures, type Sprig } from './plantAtlas.ts'
import { leafMaterial } from './treeMaterial.ts'

// Beds, clipped hedges and lawns. Constructors call these while they lay out
// a garden, then plantGardens draws everything. World metres, no rotation.
//
// A47957S: scarlet geraniums behind a low clipped edging and a strip of turf.
// A45514 and A47096S: mown lawns, marguerites and dark clipped cones.
// Species follow the photographs where they can be read. Positions of single
// plants are invented.
type Sprout = { x: number; y: number; z: number; w: number; h: number; turn: number; tilt?: T.Vector3; colour?: number }
type Kind = 'geranium' | 'daisy' | 'box' | 'yew' | 'shrub' | 'ivy' | 'grass'
const beds: { kind: Kind; sprouts: Sprout[] }[] = []

export const planted = (): readonly { kind: Kind; sprouts: readonly Sprout[] }[] => beds

// Local seeds leave the shared layout sequence in kit.ts untouched.
function dice(x: number, z: number) {
  let a = Math.imul(Math.round(x * 100) ^ 0x5bd1e995, 0x9e3779b1) ^ Math.imul(Math.round(z * 100), 0x85ebca6b)
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Turf cut into tiles, so that blades are drawn only around the visitor.
const turfs: { x: number; z: number; w: number; d: number; y: number }[] = []
export function lawn(x: number, z: number, w: number, d: number, y = 0.06) {
  turfs.push({ x, z, w, d, y })
  const nx = Math.max(1, Math.round(w / 4)),
    nz = Math.max(1, Math.round(d / 4))
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const cx = x - w / 2 + ((i + 0.5) * w) / nx,
        cz = z - d / 2 + ((j + 0.5) * d) / nz
      const r = dice(cx, cz)
      const sprouts: Sprout[] = []
      const n = Math.round(((w * d) / (nx * nz)) * 105)
      for (let k = 0; k < n; k++) {
        const h = 0.2 + 0.2 * r()
        sprouts.push({
          x: cx + ((r() - 0.5) * (w - 0.08)) / nx,
          y: y - 0.004,
          z: cz + ((r() - 0.5) * (d - 0.08)) / nz,
          w: 0.8 + 0.4 * r(),
          h,
          turn: r() * 6.3,
        })
      }
      beds.push({ kind: 'grass', sprouts })
    }
}

// A dark woody core under a skin of small shoots.
export function hedge(x: number, z: number, w: number, d: number, h: number, y = 0) {
  const r = dice(x, z)
  const inset = 0.05
  box(x, y, z, w - 2 * inset, h - inset, d - 2 * inset, 0x141a0c)
  const sprouts: Sprout[] = []
  const face = (area: number, place: (u: number, v: number) => [number, number, number], normal: T.Vector3) => {
    for (let i = 0; i < area * 120; i++) {
      const [px, py, pz] = place(r() - 0.5, r())
      const tilt = normal
        .clone()
        .multiplyScalar(0.55 + 0.5 * r())
        .add(new T.Vector3(r() - 0.5, 0.35 + 0.5 * r(), r() - 0.5))
        .normalize()
      const s = 0.72 + 0.4 * r()
      // Seat the shoot so that its tips reach the clipped plane.
      sprouts.push({ x: px, y: py, z: pz, w: s, h: s, turn: r() * 6.3, tilt })
    }
  }
  const cut = 0.12
  for (const s of [-1, 1]) {
    face(d * h, (u, v) => [x + s * (w / 2 - cut), y + v * (h - 0.06), z + u * (d - 0.1)], new T.Vector3(s, 0, 0))
    face(w * h, (u, v) => [x + u * (w - 0.1), y + v * (h - 0.06), z + s * (d / 2 - cut)], new T.Vector3(0, 0, s))
  }
  face(w * d, (u, v) => [x + u * (w - 0.1), y + h - cut, z + (v - 0.5) * (d - 0.1)], new T.Vector3(0, 1, 0))
  beds.push({ kind: 'box', sprouts })
}

// Clipped cones of yew beside the doors and along the avenue.
export function cone(x: number, z: number, radius: number, h: number, y = 0) {
  const r = dice(x, z)
  const sprouts: Sprout[] = []
  const n = Math.round(radius * h * 260)
  for (let i = 0; i < n; i++) {
    const t = 1 - Math.sqrt(1 - (i + 0.5) / n)
    const a = i * 2.39996
    const reach = radius * Math.pow(1 - t, 0.86) * (0.62 + 0.12 * r())
    const s = 0.42 + 0.26 * r() * (1 - 0.5 * t)
    sprouts.push({
      x: x + Math.cos(a) * reach,
      y: y + t * (h - 0.16) + 0.02,
      z: z + Math.sin(a) * reach,
      w: s,
      h: s * 1.1,
      turn: r() * 6.3,
      tilt: new T.Vector3(Math.cos(a) * (0.75 - 0.4 * t), 0.75 + t, Math.sin(a) * (0.75 - 0.4 * t)).normalize(),
    })
  }
  beds.push({ kind: 'yew', sprouts })
}

// The clipped head of a standard bay: a short upright skirt below a dome.
// Coordinates follow the envelope measured for Britain and Pomone.
export function globe(x: number, z: number, w: number, h: number, y: number) {
  const r = dice(x, z)
  const skirt = 0.365
  oval(x, y + h * 0.1, z, w * 0.78, h * 0.78, w * 0.78, 0x10150a)
  const sprouts: Sprout[] = []
  const n = Math.round(w * h * 420)
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n
    const a = i * 2.39996
    const level = 0.045 + 0.955 * t
    const dome = Math.max(0, (level - skirt) / (1 - skirt))
    const reach = 0.5 * w * Math.sqrt(Math.max(0, 1 - dome * dome)) * (level < 0.12 ? 0.55 + 0.45 * r() : 1)
    const s = (0.5 + 0.26 * r()) * Math.min(1.25, 0.55 + 0.4 * w)
    const out = new T.Vector3(Math.cos(a) * Math.sqrt(1 - dome * dome), dome, Math.sin(a) * Math.sqrt(1 - dome * dome))
    const tilt = out.clone().add(new T.Vector3(r() - 0.5, 0.25 + 0.5 * r(), r() - 0.5).multiplyScalar(0.9)).normalize()
    const depth = 0.17 * s
    sprouts.push({
      x: x + Math.cos(a) * reach - tilt.x * depth,
      y: y + level * h - tilt.y * depth,
      z: z + Math.sin(a) * reach - tilt.z * depth,
      w: s,
      h: s,
      turn: r() * 6.3,
      tilt,
    })
  }
  beds.push({ kind: 'box', sprouts })
}
// A loose shrub of many shoots, taller than it is wide. A47096S.
export function bush(x: number, z: number, radius: number, h: number, y = 0) {
  const r = dice(x, z)
  const sprouts: Sprout[] = []
  const n = Math.round(9 + radius * h * 26)
  for (let i = 0; i < n; i++) {
    const t = (i + 0.4) / n
    const a = i * 2.39996 + r()
    const reach = radius * (0.35 + 0.6 * Math.sin(Math.PI * Math.min(1, 0.25 + 0.75 * t))) * (0.5 + 0.5 * r())
    const s = 0.75 + 0.4 * r()
    sprouts.push({
      x: x + Math.cos(a) * reach * 0.8,
      y: y + Math.max(0, t * h - 0.45) * (0.9 + 0.1 * r()),
      z: z + Math.sin(a) * reach * 0.8,
      w: s,
      h: s,
      turn: r() * 6.3,
      tilt: new T.Vector3(Math.cos(a) * (0.7 - 0.4 * t), 1, Math.sin(a) * (0.7 - 0.4 * t)).normalize(),
    })
  }
  beds.push({ kind: 'shrub', sprouts })
}
// Single plants placed by a garden's own survey.
export function sow(kind: 'geranium' | 'daisy', at: [x: number, y: number, z: number, size: number, colour?: number][]) {
  beds.push({
    kind,
    sprouts: at.map(([x, y, z, s, colour], i) => ({ x, y, z, w: s, h: s, turn: i * 2.4 + x, colour })),
  })
}

const scarlet = [0x96201c, 0x86181a, 0xa52a22, 0x7c141a]
const mixed = [0xc98a90, 0xe0d2c8, 0xa8404a, 0xc87462]
// Turf margin, clipped edging, then bedding plants in loose drifts.
export function flowerBed(x: number, z: number, w: number, d: number, { flowers = 'scarlet' }: { flowers?: 'scarlet' | 'mixed' | 'daisies' } = {}) {
  const r = dice(x, z)
  const verge = Math.min(0.55, w * 0.16)
  // A dressed stone curb keeps the soil off the gravel.
  for (const s of [-1, 1]) {
    box(x + s * (w / 2 - 0.05), -0.05, z, 0.1, 0.13, d, 0xb9ad98)
    box(x, -0.05, z + s * (d / 2 - 0.05), w - 0.2, 0.13, 0.1, 0xb9ad98)
  }
  box(x, -0.05, z, w - 0.2, 0.11, d - 0.2, 0x453a26)
  const iw = w - 2 * verge,
    id = d - 2 * verge
  for (const s of [-1, 1]) {
    lawn(x + s * (w / 2 - 0.1 - (verge - 0.1) / 2), z, verge - 0.1, d - 0.2, 0.075)
    lawn(x, z + s * (d / 2 - 0.1 - (verge - 0.1) / 2), iw, verge - 0.1, 0.075)
    hedge(x + s * (iw / 2 - 0.13), z, 0.26, id, 0.27, 0.05)
    hedge(x, z + s * (id / 2 - 0.13), iw - 0.52, 0.26, 0.27, 0.05)
  }
  const W = iw - 0.62,
    D = id - 0.62
  box(x, 0, z, W + 0.2, 0.1, D + 0.2, 0x33291c)
  const sprouts: Sprout[] = [],
    white: Sprout[] = []
  const pitch = 0.3
  const nx = Math.ceil(W / pitch),
    nz = Math.ceil(D / pitch)
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const px = x - W / 2 + ((i + 0.5 + 0.7 * (r() - 0.5)) * W) / nx,
        pz = z - D / 2 + ((j + 0.5 + 0.7 * (r() - 0.5)) * D) / nz
      // Fill the outer rows with marguerites in places. Drifts, not stripes.
      const drift = Math.sin(px * 1.7 + x) + Math.sin(pz * 1.1 + z) + (r() - 0.5)
      const daisy = flowers === 'daisies' || (flowers === 'mixed' && drift > 0.6)
      const palette = flowers === 'scarlet' ? scarlet : mixed
      // Mounded towards the middle, as bedding was planted.
      const rise = 1 - Math.pow(Math.abs(px - x) / (W / 2 + 0.01), 3)
      const s = 0.8 + 0.32 * r()
      const sprout = {
        x: px,
        y: 0.085,
        z: pz,
        w: s * 1.12,
        h: s * (0.82 + 0.34 * rise),
        turn: r() * 6.3,
        colour: palette[Math.floor(r() * palette.length)],
      }
      ;(daisy ? white : sprouts).push(sprout)
    }
  if (sprouts.length) beds.push({ kind: 'geranium', sprouts })
  if (white.length) beds.push({ kind: 'daisy', sprouts: white })
}

type Spray = { sprig: Sprig; size: number; turn: number; lean: number; out: number; swing: number; droop?: number; seat?: [number, number, number]; quarter?: number; centred?: boolean }
const plants: Record<Kind, { sprays: Spray[]; light: number; far: number; shade: boolean }> = {
  geranium: {
    sprays: [
      ...[0, 1, 2, 3].map(
        (i): Spray => ({ sprig: 'geranium', size: 0.42, turn: 1.6 * i, lean: 0.35 + 0.35 * (i % 2), out: 0.02, swing: 0.2 }),
      ),
      // Each head is three upright sheets and one seen from above.
      ...[0, 1, 2, 3, 4].flatMap((i): Spray[] => {
        const a = i * 2.4 + 0.5,
          r = 0.05 + 0.028 * i
        const seat: [number, number, number] = [Math.cos(a) * r, 0.3 + 0.035 * Math.sin(i * 4.1), Math.sin(a) * r]
        const head = { sprig: 'umbels' as const, size: 0.15 + 0.015 * Math.sin(i * 7), out: 0, swing: 0.35, droop: 0 }
        return [
          ...[0, 1.05, 2.1].map((t): Spray => ({ ...head, seat, quarter: i % 2, turn: a + t, lean: 0.12 })),
          { ...head, seat: [seat[0], seat[1] + 0.075, seat[2]], quarter: 2 + (i % 2), turn: a, lean: 1.4, centred: true },
        ]
      }),
    ],
    light: 0.6,
    far: 190,
    shade: true,
  },
  daisy: {
    sprays: [0, 1, 2, 3].map((i) => ({ sprig: 'daisies', size: 0.5, turn: 1.57 * i, lean: i % 2 ? 0.5 : 0.2, out: 0.02, swing: 0.5 })),
    light: 0.6,
    far: 190,
    shade: true,
  },
  box: { sprays: [{ sprig: 'box', size: 0.27, turn: 0, lean: 0.1, out: 0, swing: 0, droop: 0.35 }], light: 0.72, far: 170, shade: true },
  yew: {
    sprays: [
      { sprig: 'yew', size: 0.5, turn: 0, lean: 0, out: 0, swing: 0.05, droop: 0.3 },
      { sprig: 'yew', size: 0.46, turn: 1.5, lean: 0.1, out: 0, swing: 0.05, droop: 0.3 },
    ],
    light: 0.66,
    far: 260,
    shade: true,
  },
  shrub: {
    sprays: [0, 1, 2, 3].map((i) => ({ sprig: 'shrub', size: 0.66, turn: 1.57 * i, lean: 0.2 + 0.2 * (i % 2), out: 0.03, swing: 0.4 })),
    light: 0.6,
    far: 220,
    shade: true,
  },
  ivy: { sprays: [{ sprig: 'ivy', size: 0.62, turn: 0, lean: 0.05, out: 0, swing: 0.05, droop: 0.1 }], light: 0.75, far: 120, shade: false },
  grass: {
    sprays: [
      { sprig: 'grass', size: 0.165, turn: 0, lean: 0.25, out: 0, swing: 0.12, droop: 0.4 },
      { sprig: 'grass', size: 0.165, turn: 2.2, lean: 0.35, out: 0, swing: 0.12, droop: 0.5 },
    ],
    light: 0.9,
    far: 16,
    shade: false,
  },
}

// From across a lawn a geranium is a few leaves under spots of colour.
const distant = plants.geranium.sprays.filter((s, i) => (i < 4 ? i % 2 : (i - 4) % 4 === 0 || (i - 4) % 8 === 3))
const swap = 20

function plantGeometry(kind: Kind, sprays = plants[kind].sprays) {
  const { light } = plants[kind]
  const thin = sprays === distant
  const position: number[] = [],
    normal: number[] = [],
    uv: number[] = [],
    pivot: number[] = [],
    leaf: number[] = [],
    index: number[] = []
    const up = new T.Vector3(0, 1, 0)
  for (const [k, { sprig, size, turn, lean, out, swing, droop = 0.25, seat, quarter, centred }] of sprays.entries()) {
    const facing = new T.Vector3(Math.sin(turn), 0, Math.cos(turn))
    const side = new T.Vector3(facing.z, 0, -facing.x)
    const axis = up.clone().multiplyScalar(Math.cos(lean)).addScaledVector(facing, Math.sin(lean))
    const rows = kind === 'grass' || kind === 'box' || seat || thin ? 1 : 2
    const start = position.length / 3
    for (let j = 0; j <= rows; j++)
      for (const u of [-1, 1]) {
        const v = j / rows
        const p = facing.clone().multiplyScalar(out + 0.5 * droop * size * v * v)
        p.addScaledVector(axis, size * v).addScaledVector(side, (u * size) / 2)
        if (centred) p.addScaledVector(axis, -size / 2)
        if (seat) p.add(new T.Vector3(...seat))
        position.push(p.x, p.y, p.z)
        const n = facing.clone().multiplyScalar(-1).addScaledVector(up, 0.4 + droop * v + lean).normalize()
        normal.push(-n.x, n.y, -n.z)
        // Quarters of the head sheet count from the lower left.
        if (quarter === undefined) uv.push(...atlasUV(sprig, u, v))
        else uv.push(...atlasUV(sprig, (quarter % 2 ? 0.5 : -0.5) + 0.49 * u, (quarter > 1 ? 0.5 : 0) + 0.005 + 0.49 * v))
        pivot.push(0, 0, 0)
        // Little sky reaches the stems.
        const open = seat ? 0.9 : kind === 'box' || kind === 'yew' || kind === 'ivy' ? 0.35 + 0.65 * v : 0.12 + 0.88 * v
        leaf.push(255 * light * (0.45 + 0.85 * open) > 255 ? 255 : 255 * light * (0.45 + 0.85 * open), 40 + 30 * k, 255 * swing * v, 128)
      }
    for (let j = 0; j < rows; j++) {
      const a = start + 2 * j
      index.push(a, a + 1, a + 2, a + 2, a + 1, a + 3)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('pivot', new T.Float32BufferAttribute(pivot, 3))
  g.setAttribute('leaf', new T.BufferAttribute(Uint8Array.from(leaf), 4, true))
  g.setIndex(index)
  g.name = 'Garden · ' + kind
  return g
}

export function plantGardens(scene: T.Scene, textures: PlantTextures, clock: { value: number }) {
  const look = { clock, round: 0.35, extinction: 0.4, crown: new T.Vector4(0.14, 0.34, 0.34, 0) }
  const garden = leafMaterial({ ...look, map: textures.garden, slope: textures.gardenSlopes, bloom: true })
  const clipped = leafMaterial({ ...look, map: textures.trees, slope: textures.treeSlopes, extinction: 0, round: 0.55 })
  const blades = leafMaterial({ ...look, map: textures.garden, slope: textures.gardenSlopes, extinction: 0, round: 0.85, near: 15 })
  const shapes = new Map<Kind, T.BufferGeometry>()
  const far: { mesh: T.InstancedMesh; reach: number; light?: T.InstancedMesh }[] = []
  const spots = plantGeometry('geranium', distant)
  const matrix = new T.Matrix4(),
    turn = new T.Quaternion(),
    lean = new T.Quaternion(),
    up = new T.Vector3(0, 1, 0),
    at = new T.Vector3(),
    size = new T.Vector3(),
    colour = new T.Color()
  for (const { kind, sprouts } of beds) {
    if (!sprouts.length) continue
    if (!shapes.has(kind)) shapes.set(kind, plantGeometry(kind))
    const { far: limit, shade } = plants[kind]
    const material = kind === 'grass' ? blades : kind === 'box' || kind === 'shrub' ? clipped : garden
    const mesh = new T.InstancedMesh(shapes.get(kind)!, material, sprouts.length)
    sprouts.forEach((s, i) => {
      turn.setFromAxisAngle(up, s.turn)
      if (s.tilt) turn.premultiply(lean.setFromUnitVectors(up, s.tilt))
      mesh.setMatrixAt(i, matrix.compose(at.set(s.x, s.y, s.z), turn, size.set(s.w, s.h, s.w)))
      if (material === garden) mesh.setColorAt(i, colour.setHex(s.colour ?? 0xffffff))
    })
    mesh.computeBoundingSphere()
    mesh.boundingSphere!.radius += 0.05
    mesh.name = 'Garden · ' + kind
    mesh.layers.set(closeCity)
    if (kind === 'yew' || kind === 'geranium') mesh.layers.enable(reflectedCity)
    if (shade) mesh.layers.enable(lampShadow)
    mesh.castShadow = shade
    mesh.receiveShadow = true
    mesh.renderOrder = kind === 'grass' ? 2 : 1
    mesh.userData.customFinish = true
    scene.add(mesh)
    let light: T.InstancedMesh | undefined
    if (kind === 'geranium') {
      // The sun and the mirrors only ever need the light version.
      light = new T.InstancedMesh(spots, material, sprouts.length)
      light.instanceMatrix = mesh.instanceMatrix
      light.instanceColor = mesh.instanceColor
      light.boundingSphere = mesh.boundingSphere
      light.name = mesh.name + ' · distant'
      light.layers.mask = mesh.layers.mask
      light.castShadow = light.receiveShadow = light.userData.customFinish = true
      light.renderOrder = 1
      mesh.layers.set(closeCity)
      mesh.castShadow = false
      scene.add(light)
    }
    far.push({ mesh, light, reach: limit + mesh.boundingSphere!.radius })
  }
  if (turfs.length) {
    const g = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
    const material = turfMaterial(textures.turf)
    const mesh = new T.InstancedMesh(g, material, turfs.length)
    turfs.forEach(({ x, y, z, w, d }, i) => {
      mesh.setMatrixAt(i, matrix.makeScale(w, 1, d).setPosition(x, y, z))
    })
    mesh.receiveShadow = true
    mesh.userData.customFinish = true
    mesh.name = 'Garden · turf'
    mesh.computeBoundingSphere()
    scene.add(mesh)
  }
  beds.length = turfs.length = 0
  return (eye: T.Vector3) => {
    for (const { mesh, reach, light } of far) {
      const { center, radius } = mesh.boundingSphere!
      const distance = eye.distanceTo(center)
      mesh.visible = distance < (light ? swap + radius : reach)
      if (!light) continue
      light.visible = distance < reach
      if (mesh.visible) light.layers.disable(closeCity)
      else light.layers.enable(closeCity)
    }
  }
}

function turfMaterial(map: T.Texture) {
  const material = new T.MeshStandardMaterial({ map, roughness: 0.95 })
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec2 vTurf;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n vTurf=(instanceMatrix*vec4(position,1.)).xz;',
      )
    shader.fragmentShader =
      'varying vec2 vTurf;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
        // Rotate and blend two scales of the scan, then add broad wear.
        vec2 a=vTurf/1.7, b=mat2(.8,.6,-.6,.8)*vTurf/2.9;
        float blend=smoothstep(.3,.7,.5+.5*sin(vTurf.x*1.3+sin(vTurf.y*.9)*1.7));
        vec3 sod=mix(texture2D(map,a).rgb,texture2D(map,b).rgb,blend);
        float worn=.5+.5*sin(vTurf.x*.47+2.*sin(vTurf.y*.31))*sin(vTurf.y*.53);
        diffuseColor.rgb=sod*mix(vec3(.9,.94,.9),vec3(1.12,1.06,.92),worn);`,
        )
  }
  return material
}
