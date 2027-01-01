import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { backedPane, both, box, closeCity, finish, group } from '../../kit/kit.ts'
import traced from './bars.json' with { type: 'json' }
import tones from './tones.json' with { type: 'json' }
import { picture } from '../../kit/paintings.ts'
import {
  arm,
  eyeInVitrail,
  isDoor,
  levels,
  middle,
  panels,
  ring,
  site,
  works,
  type Panel,
  type Work,
} from './plan.ts'
import { siteOf } from '../../renderer/site.ts'
import { standsIn, type Room } from '../../renderer/rooms.ts'

// The Pavillon du Vitrail: a dark hall on posts over the low quay, with
// windows of coloured glass in its folded walls. The outside follows the two
// air photographs. The hall keeps its own light, traced by tools/vitrail.py.
const { sill, head, clerestory, crown, roof, ceiling, bridge } = levels
const render = 0xcfc8ba,
  frame = 0xc2baa9,
  plank = [0xb3aa9a, 0xa9a090, 0xbdb5a6, 0x9f978a, 0xb7afa1],
  timber = 0x8d8474,
  night = 0x14171a
const thick = 0.26
const span = ({ a, b }: Panel) => Math.hypot(b[0] - a[0], b[1] - a[1])
const bearing = ({ a, b }: Panel) => (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI

// One wall seen from outside, local x along it and z outward.
function outside(p: Panel) {
  const w = span(p)
  if (!p.light) {
    box(0, -0.3, 0, w + thick, roof + 0.3, thick, render)
    return
  }
  const open = w - 0.4
  box(0, -0.3, 0, w, sill + 0.3, thick, render)
  box(0, sill, 0.05, open + 0.06, 0.07, thick + 0.1, frame)
  box(0, crown, 0, w, roof - crown, thick, render)
  for (const s of both) box((s * (w - 0.2)) / 2, 0, 0, 0.24, roof, thick + 0.06, render)
  box(0, head, 0.03, open, clerestory - head, thick + 0.08, frame)
  // Two rows of five small panes, A-144_0025.
  backedPane(0, clerestory, -0.03, open, crown - clerestory, 0.05, night)
  box(0, (clerestory + crown) / 2 - 0.05, 0.02, open, 0.1, 0.14, frame)
  for (let i = 1; i < 5; i++)
    box((i / 5 - 0.5) * open, clerestory, 0.02, 0.09, crown - clerestory, 0.14, frame)
  // Coloured glass is nearly black from outside by day.
  backedPane(0, sill, -0.05, open, head - sill, 0.05, night)
  for (const s of [-1, 0, 1]) box((s * open) / 4, sill, -0.01, 0.035, head - sill, 0.04, 0x2a2b2a)
  for (let i = 1; i < 6; i++) box(0, sill + (i / 6) * (head - sill), -0.01, open, 0.03, 0.035, 0x2a2b2a)
}

// Where a line across the plan enters and leaves the roof.
function cut(at: number, along: 0 | 1, from: number, to: number) {
  const hits: number[] = []
  for (const { a, b } of panels) {
    const p = a[along],
      q = b[along]
    if (p > at === q > at) continue
    const t = a[1 - along] + ((at - p) / (q - p)) * (b[1 - along] - a[1 - along])
    if (t > from && t < to) hits.push(t)
  }
  return hits.sort((m, n) => m - n)
}

export function vitrail() {
  group(0, 0, -4.8, 0, () => {
    for (const p of panels) {
      if (isDoor(p)) continue
      const x = (p.a[0] + p.b[0]) / 2,
        z = (p.a[1] + p.b[1]) / 2
      group(x, 0, z, bearing(p), () => outside(p))
      // Coping, a hand wider than the wall.
      group(x, 0, z, bearing(p), () => box(0, roof, 0, span(p) + 0.36, 0.11, 0.42, frame))
    }
    finish('timber', () => {
      // Rough boards on the roof: across the arms, and out to the river on the hall.
      let n = 0
      for (const s of both)
        for (let z = -2.9; z < arm.door + 1.3; z += 0.42)
          box(
            s * middle,
            roof - 0.05 + 0.02 * (n % 3),
            z,
            arm.outer - arm.inner + 0.1,
            0.05,
            0.4,
            plank[(n++ * 7) % 5],
          )
      for (let x = -18.5; x < 18.6; x += 0.42) {
        if (Math.abs(x) > arm.inner + 0.15 && Math.abs(x) < arm.outer - 0.15) continue
        const [a, b] = cut(x, 0, -6, 5.5)
        if (b - a > 0.2)
          box(x, roof - 0.06 + 0.02 * (n % 3), (a + b) / 2, 0.4, 0.05, b - a, plank[(n++ * 7) % 5])
      }
      // Bearers and posts down to the low quay.
      for (const z of [-2.4, 0, 2.4]) box(0, -0.72, z, 37, 0.36, 0.24, timber)
      for (const x of [-18, -15.5, -11.5, -5.5, 0, 5.5, 11.5, 15.5, 18])
        for (const z of Math.abs(x) === 5.5 ? [-4.7, 0, 4.7] : [-2.3, 2.3]) {
          if (Math.abs(x) === 18 && z > 0) continue
          box(x, -6, Math.abs(x) === 18 ? 0 : z, 0.34, 5.3, 0.34, timber)
        }
      for (const s of both)
        for (const e of both) {
          const x = s * middle + e * 1.85
          box(x, -0.72, 9.5, 0.24, 0.36, 22, timber)
          for (const z of [6.4, 10.6, 14.8, 18.6]) box(x, -6, z, 0.34, 5.3, 0.34, timber)
        }
      // The footbridges.
      for (const s of both) {
        for (let z = arm.door - 0.42, i = 0; z < bridge; z += 0.21, i++)
          box(s * middle, -0.05, z + 0.1, arm.outer - arm.inner, 0.05, 0.2, plank[(i * 3) % 5])
      }
    })
    for (const s of both) {
      for (const e of both) {
        const x = s * middle + (e * (arm.outer - arm.inner)) / 2
        const run = bridge - arm.end
        box(x, -0.3, arm.end + run / 2, 0.2, 1.28, run, render)
        box(x, 0.98, arm.end + run / 2, 0.32, 0.08, run, frame)
        // The side walls run on past the doorway to its outer jambs.
        box(x, -0.3, (arm.door + arm.end) / 2, thick, roof + 0.3, arm.end - arm.door + 0.1, render)
        // Four steps narrow the jambs towards the door.
        for (let i = 0; i < 4; i++) {
          const w = 0.26 * (i + 1)
          const u = s * middle + e * ((arm.outer - arm.inner) / 2 - w / 2)
          box(u, 0, arm.end - 0.22 - i * 0.36, w, 3.5, 0.37, i % 2 ? render : frame)
        }
      }
      box(s * middle, 3.5, (arm.door + arm.end) / 2, arm.outer - arm.inner, roof - 3.5, 1.4, render)
      box(s * middle, 3.3, arm.end + 0.02, arm.outer - arm.inner - 0.4, 0.24, 0.2, frame)
      box(s * middle, roof, (arm.door + arm.end) / 2, arm.outer - arm.inner + 0.3, 0.11, 1.6, frame)
    }
    box(0, -0.36, 0, 36, 0.31, 4.6, timber)
  })
}

// The hall seen from within. Light and colour come with the picture, so the
// walls outside keep the daylight out and no lamp has to be drawn.
const lit = { wide: 136, high: ceiling },
  // The lining stands off the wall on battens. The glass sits back in it.
  lining = 0.24,
  recess = 0.075,
  // One tile of the lining holds 8 by 5 blackened panes of 12.7 by 20.6 cm.
  pane = { wide: 1.016, high: 1.03 }

// Corners of the lining, mitred at every fold.
const corner = panels.map((p, i) => {
  const [m, n] = [panels[(i + panels.length - 1) % panels.length], p].map((q) => [
    (q.b[1] - q.a[1]) / span(q),
    (q.a[0] - q.b[0]) / span(q),
  ])
  const k = lining / (1 + m[0] * n[0] + m[1] * n[1])
  return [p.a[0] + k * (m[0] + n[0]), p.a[1] + k * (m[1] + n[1])]
})
const door = { high: 3.5 }
function shell() {
  const wall: number[] = [],
    wallMap: number[] = [],
    wallLight: number[] = [],
    index: number[] = []
  // Whether the room is hollow at this corner, so that a longer wall is hidden.
  const tuck = (i: number) => {
    const p = panels[(i + panels.length - 1) % panels.length],
      q = panels[i % panels.length]
    const bend = (p.b[0] - p.a[0]) * (q.b[1] - q.a[1]) - (p.b[1] - p.a[1]) * (q.b[0] - q.a[0])
    return bend < 0 ? 0.01 : 0
  }
  let run = 0
  panels.forEach((p, i) => {
    const w = span(p),
      d = [(p.b[0] - p.a[0]) / w, (p.b[1] - p.a[1]) / w],
      [a, b] = [corner[i], corner[(i + 1) % panels.length]]
    // Metres along the wall from its first corner in the plan.
    const along = (c: number[]) => (c[0] - p.a[0]) * d[0] + (c[1] - p.a[1]) * d[1]
    const [start, end] = [along(a) - tuck(i), along(b) + tuck(i + 1)]
    const quad = (from: number, to: number, low: number, high: number) => {
      const n = wall.length / 3
      for (const [t, y] of [
        [from, low],
        [to, low],
        [to, high],
        [from, high],
      ]) {
        wall.push(a[0] + d[0] * (t - along(a)), y, a[1] + d[1] * (t - along(a)))
        wallMap.push((run + t) / pane.wide, (y - 0.042) / pane.high)
        // Held off the ends, so that no light of the next wall shows here.
        wallLight.push((run + Math.min(Math.max(t, 0.06), w - 0.06)) / lit.wide, y / lit.high)
      }
      index.push(n, n + 2, n + 1, n, n + 3, n + 2)
    }
    // Walls run 1 cm on behind each other in the hollow corners.
    const work = works.find((q) => q.wall === i)
    const [l, r, foot, head] = isDoor(p)
      ? [(w - arm.width) / 2, (w + arm.width) / 2, 0, door.high]
      : work
        ? [(w - work.w) / 2, (w + work.w) / 2, work.foot, work.foot + work.h]
        : [end, end, 0, 0]
    quad(start, l, 0, ceiling)
    if (l < r) {
      quad(r, end, 0, ceiling)
      // A little wide, or daylight glints through the joints.
      quad(l - 0.004, r + 0.004, head, ceiling)
      if (foot) quad(l - 0.004, r + 0.004, 0, foot)
    }
    run += w
  })
  const walls = new T.BufferGeometry()
  walls.setAttribute('position', new T.Float32BufferAttribute(wall, 3))
  walls.setAttribute('uv', new T.Float32BufferAttribute(wallMap, 2))
  walls.setAttribute('uv1', new T.Float32BufferAttribute(wallLight, 2))
  walls.setIndex(index)
  walls.computeVertexNormals()
  const flat = (y: number, up: boolean) => {
    const g = new T.ShapeGeometry(new T.Shape(ring.map(([x, z]) => new T.Vector2(x, -z))))
    g.rotateX(-Math.PI / 2).translate(0, y, 0)
    if (!up) g.index!.array.reverse()
    g.computeVertexNormals()
    const p = g.attributes.position,
      map = new Float32Array(p.count * 2),
      light = new Float32Array(p.count * 2)
    for (let i = 0; i < p.count; i++) {
      map.set([p.getX(i) / 1.6, p.getZ(i) / 1.6], i * 2)
      light.set([p.getX(i) / 38 + 0.5, 1 - (p.getZ(i) + 5.1) / 18.4], i * 2)
    }
    g.setAttribute('uv', new T.BufferAttribute(map, 2))
    g.setAttribute('uv1', new T.BufferAttribute(light, 2))
    return g
  }
  return { walls, floor: flat(0.012, true), ceiling: flat(ceiling, false) }
}

function tile(name: string, tone: number) {
  const map = picture(name, tone)
  map.wrapS = map.wrapT = T.RepeatWrapping
  return map
}
const lamp = (name: string) => {
  const map = picture(name, 0x202020)
  map.channel = 1
  return map
}

// The scene is exposed for daylight, 2.5 times above these plates. At this
// strength each tone comes out as it stands on the plate.
const strength = 0.245
const dim = new T.Color(strength, strength, strength)

// What a dull shine shows of the windows: each as a patch of its mean tone, wider
// with distance, and only where no fold of the wall stands between.
const vector = (v: number[]) => `vec${v.length}(${v.map((x) => x.toFixed(4)).join(',')})`
const windows = works.map((work) => {
  const p = panels[work.wall],
    w = span(p),
    into = [(p.b[1] - p.a[1]) / w, -(p.b[0] - p.a[0]) / w]
  return {
    at: [(p.a[0] + p.b[0]) / 2 + into[0] * 0.2, (p.a[1] + p.b[1]) / 2 + into[1] * 0.2, ...into],
    size: [work.w / 2, work.foot, work.foot + work.h],
    tone: (tones as Record<string, number[]>)[work.glass ?? work.name].map((v) => v * strength),
  }
})
const list = (type: string, name: string, rows: number[][]) =>
  `const ${type} ${name}[${rows.length}]=${type}[](${rows.map(vector).join(',')});\n`
const mirror = `
varying vec3 vRoom,vSeen;
${list(
  'vec4',
  'windowAt',
  windows.map((w) => w.at),
)}${list(
  'vec3',
  'windowSize',
  windows.map((w) => w.size),
)}${list(
  'vec3',
  'windowTone',
  windows.map((w) => w.tone),
)}${list(
  'vec4',
  'folds',
  panels.map(({ a, b }) => [...a, b[0] - a[0], b[1] - a[1]]),
)}
vec3 windowsIn(vec3 p,vec3 n,float dull){
  vec3 d=normalize(vSeen),r=reflect(d,n),sum=vec3(0.);
  for(int i=0;i<${windows.length};i++){
    vec4 at=windowAt[i];
    float into=dot(r.xz,at.zw);
    if(into>-.02) continue;
    float t=dot(at.xy-p.xz,at.zw)/into;
    if(t<.02) continue;
    vec3 hit=p+r*t,size=windowSize[i];
    // A flat ray draws a rough patch out in height, as on any polished floor.
    float wide=.03+t*dull,tall=wide*2.5;
    float u=abs(dot(hit.xz-at.xy,vec2(at.w,-at.z)));
    float seen=smoothstep(wide,-wide,u-size.x)*smoothstep(-tall,tall,hit.y-size.y)*smoothstep(tall,-tall,hit.y-size.z);
    if(seen<.004) continue;
    vec2 go=hit.xz-p.xz;
    for(int k=0;k<${panels.length};k++){
      vec2 w=folds[k].xy-p.xz,e=folds[k].zw;
      float c=go.x*e.y-go.y*e.x;
      float s=(w.x*e.y-w.y*e.x)/c,q=(w.x*go.y-w.y*go.x)/c;
      if(s>.004&&s<.985&&q>0.&&q<1.){seen=0.;break;}
    }
    sum+=seen*windowTone[i];
  }
  float grazing=1.-max(0.,-dot(d,n));
  return sum*(.03+.72*pow(grazing,5.));
}`
// Boards rubbed with wax, and the blackened glass of the walls.
function shines(material: T.MeshBasicMaterial, name: string, normal: string, dull: number) {
  const before = material.onBeforeCompile
  material.customProgramCacheKey = () => 'vitrail-' + name
  material.onBeforeCompile = (s, renderer) => {
    before.call(material, s, renderer)
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRoom,vSeen;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vRoom=position;vSeen=position-(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;`,
      )
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\n' + mirror)
      .replace(
        '#include <opaque_fragment>',
        `outgoingLight+=(.55+1.6*diffuseColor.rgb)*windowsIn(vRoom,${normal},${dull.toFixed(3)});\n#include <opaque_fragment>`,
      )
  }
  return material
}

// Coloured glass with the day behind it. The plate shows it from one place, and
// from there the copy stays as it is. From elsewhere each piece, a little
// askew in its lead, picks up another bit of sky, trees or shaded quay.
function glazing(work: Work, facing: T.Vector3, middle: T.Vector3) {
  const key = work.glass ?? work.name
  const lean = picture('vitrail-' + key + '-lean', 0x808080)
  lean.colorSpace = T.NoColorSpace
  // La Mer is the palest, and would burn out for an eye used to the dark.
  const color = dim.clone().multiplyScalar(key === 'mer' ? 0.85 : 1)
  const material = new T.MeshBasicMaterial({ map: shared('vitrail-' + key, 0x4a4638), color })
  const stood = middle.clone().addScaledVector(facing, 5.4).setY(1.6)
  material.customProgramCacheKey = () => 'vitrail-glass'
  material.onBeforeCompile = (s) => {
    s.uniforms.lean = { value: lean }
    s.uniforms.stood = { value: stood }
    s.uniforms.facing = { value: facing }
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 place;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>${siteOf('place')}`)
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 place;uniform vec3 stood,facing;uniform sampler2D lean;
// What stands behind the glass in this direction: quay, trees, sky.
float behind(vec3 from,vec2 askew){
  vec3 d=normalize(place-from);
  float side=dot(d,normalize(vec3(facing.z,0.,-facing.x)))+askew.x;
  float up=d.y+askew.y;
  return mix(.5,1.2,smoothstep(-.3,.42,up))*(1.+.13*sin(side*8.+1.)+.09*sin(side*21.+up*9.));
}`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
  vec2 askew=(texture2D(lean,vMapUv).rg-.502)*.34;
  diffuseColor.rgb*=clamp(behind(cameraPosition,askew)/behind(stood,askew),.6,1.3);`,
      )
  }
  return material
}
const kept = new Map<string, T.Texture>()
function shared(name: string, tone: number) {
  if (!kept.has(name)) kept.set(name, picture(name, tone))
  return kept.get(name)!
}

// Left, right and foot of each card on the cloth, in metres from the lower left
// corner of the glass, as `cards` and `cut` have them in tools/vitrail.py.
const cards: Record<string, number[][]> = {
  peche: [
    [-0.23, 0.192, -0.356],
    [0.824, 1.14, -0.558],
    [1.188, 1.794, -0.416],
    [1.848, 2.25, -0.342],
  ],
  assomption: [
    [0.664, 1.116, -0.392],
    [1.184, 1.636, -0.42],
    [1.692, 2.144, -0.392],
  ],
}

// A rolled iron bar along a traced line, black against the day. Its rounded
// sides catch a trace of the glass beside it.
function bar(points: T.Vector3[], outward: T.Vector3, day = true) {
  const g = new T.TubeGeometry(
    new T.CatmullRomCurve3(points),
    points.length * 2,
    day ? 0.0065 : 0.004,
    8,
  )
  const n = g.attributes.normal,
    shade = new Float32Array(n.count * 3)
  for (let i = 0; i < n.count; i++) {
    const side = !day
      ? 0
      : 1 - Math.abs(n.getX(i) * outward.x + n.getY(i) * outward.y + n.getZ(i) * outward.z)
    const dark = day ? 0.0025 : 0.0032
    shade.set([dark + 0.01 * side, 0.9 * dark + 0.0075 * side, 0.75 * dark + 0.005 * side], i * 3)
  }
  g.setAttribute('color', new T.BufferAttribute(shade, 3))
  return g
}

// Outside walls seen exactly along an edge come out too near by some
// centimetres, as bright hairlines through the lining. For an eye in the
// hall, everything in it counts as a little nearer: 5 mm at 2 m, 50 cm at 20.
// Call this once, when the material has its own onBeforeCompile.
function nearerWithin(material: T.Material) {
  const compile = material.onBeforeCompile,
    key = material.customProgramCacheKey.bind(material)
  material.onBeforeCompile = function (shader, renderer) {
    compile.call(material, shader, renderer)
    shader.vertexShader =
      eyeInVitrail +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        if(eyeInVitrail())gl_Position.z+=projectionMatrix[3][2]*.00125*gl_Position.w;`,
      )
  }
  material.customProgramCacheKey = () => `${key()}|nearer within`
}

export function vitrailHall(scene: T.Scene) {
  const room = new T.Group()
  room.position.set(site.x, 0, site.z)
  room.rotation.y = (-site.bearing * Math.PI) / 180
  room.updateMatrix()
  const { walls, floor, ceiling: top } = shell()
  // From outside it shows only through its two doors.
  const hall: Room = {
    box: new T.Box3()
      .setFromBufferAttribute(walls.attributes.position as T.BufferAttribute)
      .applyMatrix4(room.matrix)
      .expandByScalar(0.3),
    doors: panels.filter(isDoor).map(({ a, b }) => {
      const x = (a[0] + b[0]) / 2,
        wide = arm.width / 2
      return {
        corners: [
          [x - wide, 0],
          [x + wide, 0],
          [x + wide, door.high],
          [x - wide, door.high],
        ].map(([x, y]) => new T.Vector3(x, y, arm.door).applyMatrix4(room.matrix)),
        out: new T.Vector3(0, 0, 1).transformDirection(room.matrix),
      }
    }),
  }
  const add = (g: T.BufferGeometry, material: T.Material, name: string) => {
    const mesh = new T.Mesh(g, material)
    mesh.name = g.name = 'Vitrail · ' + name
    mesh.userData.customFinish = mesh.userData.lining = true
    material.userData.indoors = true
    nearerWithin(material)
    mesh.layers.set(closeCity)
    standsIn(mesh, hall)
    room.add(mesh)
    return mesh
  }
  // As dark beside the glass as on the plates: the light is traced in the tones
  // of the plate, up to twice its white, and comes from the openings alone.
  const surface = (map: T.Texture, light: string) =>
    new T.MeshBasicMaterial({ map, lightMap: lamp(light), lightMapIntensity: Math.PI * 2 * strength })
  const panes = tile('vitrail-lining', 0x5a5852)
  const wall = surface(panes, 'vitrail-walls-light')
  // Blackened glass has a dull shine. Each pane sits its own way in its lead,
  // so it takes a little more or less light as you pass.
  wall.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 place;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>${siteOf('place')}`)
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 place;')
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
  vec2 count=vMapUv*vec2(8.,5.),one=floor(count);
  vec3 lot=fract(sin(vec3(dot(one,vec2(12.99,78.23)),dot(one,vec2(39.35,11.14)),dot(one,vec2(73.16,52.24))))*4375.5)*2.-1.;
  vec3 look=normalize(place-cameraPosition);
  float shine=smoothstep(.45,1.,sin(dot(look,lot)*5.+lot.x*6.+dot(count-one,lot.yz)*.5));
  float far=clamp(1.5-2.*max(fwidth(count.x),fwidth(count.y)),0.,1.);
  diffuseColor.rgb*=1.+far*(.15*shine-.04);`,
      )
  }
  const facet = 'normalize(cross(dFdx(vRoom),dFdy(vRoom)))*(gl_FrontFacing?1.:-1.)'
  add(walls, shines(wall, 'lining', facet, 0.16), 'walls')
  // Each board lies a little askew.
  const board = 'normalize(vec3(0.,1.,.022*(fract(sin(floor(vRoom.z/.1333)*12.99)*4375.5)-.5)))'
  add(
    floor,
    shines(surface(tile('vitrail-floor', 0x57493a), 'vitrail-floor-light'), 'boards', board, 0.1),
    'floor',
  )
  add(top, surface(tile('vitrail-ceiling', 0x54524c), 'vitrail-ceiling-light'), 'ceiling')
  const bars: T.BufferGeometry[] = []
  for (const work of works) {
    const p = panels[work.wall],
      w = span(p),
      dx = (p.b[0] - p.a[0]) / w,
      dz = (p.b[1] - p.a[1]) / w,
      mid = [(p.a[0] + p.b[0]) / 2, (p.a[1] + p.b[1]) / 2],
      outward = new T.Vector3(dz, 0, -dx)
    // The two ends of the lining in local x.
    const [left, right] = [corner[(work.wall + 1) % panels.length], corner[work.wall]].map(
      ([x, z]) => -((x - mid[0]) * dx + (z - mid[1]) * dz),
    )
    // Local x runs to the right for someone inside, z towards them, from the
    // foot of the glass.
    const frame = new T.Matrix4()
      .makeBasis(new T.Vector3(-dx, 0, -dz), new T.Vector3(0, 1, 0), outward)
      .setPosition(mid[0], work.foot, mid[1])
    const at = (g: T.BufferGeometry, out: number) => g.translate(0, 0, out).applyMatrix4(frame)
    const point = (x: number, y: number, out: number) => new T.Vector3(x, y, out).applyMatrix4(frame)
    const back = lining - recess
    const middle = point(0, work.h / 2, back).applyMatrix4(room.matrix),
      facing = outward.clone().transformDirection(room.matrix)
    add(
      at(new T.PlaneGeometry(work.w, work.h).translate(0, work.h / 2, 0), back),
      glazing(work, facing, middle),
      work.name,
    )
    // The sides of the opening are painted dark and take a faint glow from
    // the glass beside them.
    const sides: number[] = [],
      image: number[] = [],
      shine: number[] = []
    const reach = recess * 1.6
    for (const [x0, y0, x1, y1] of [
      [0, 0, 0, 1],
      [1, 1, 1, 0],
      [0, 1, 1, 1],
      [1, 0, 0, 0],
    ]) {
      const [u, v] = [(y1 - y0) * (reach / work.w), (x0 - x1) * (reach / work.h)]
      const q = [
        [x0, y0, 0],
        [x1, y1, 0],
        [x1, y1, 1],
        [x0, y0, 1],
      ]
      for (const k of [0, 2, 1, 0, 3, 2]) {
        const [x, y, near] = q[k]
        sides.push((x - 0.5) * work.w, y * work.h, near * recess)
        image.push(x + u * (0.15 + near), y + v * (0.15 + near))
        shine.push(...Array(3).fill(near ? 0.05 : 0.2))
      }
    }
    const reveal = new T.BufferGeometry()
    reveal.setAttribute('position', new T.Float32BufferAttribute(sides, 3))
    reveal.setAttribute('uv', new T.Float32BufferAttribute(image, 2))
    reveal.setAttribute('color', new T.Float32BufferAttribute(shine, 3))
    const paint = new T.MeshBasicMaterial({
      map: shared('vitrail-' + (work.glass ?? work.name), 0x4a4638),
      color: dim,
      vertexColors: true,
      side: T.DoubleSide,
    })
    // Matt paint takes the colour of the glass but shows no picture of it.
    paint.customProgramCacheKey = () => 'vitrail-reveal'
    paint.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <map_fragment>',
        'diffuseColor.rgb*=textureLod(map,vMapUv,7.).rgb;',
      )
    }
    add(at(reveal, back), paint, 'reveal')
    // Thin cloth fills the foot of the wall, with cards pinned on it.
    if (work.cloth) {
      const g = new T.PlaneGeometry(right - left, 0.86).translate((left + right) / 2, -0.43 - 0.012, 0)
      const uv = g.attributes.uv,
        x = g.attributes.position
      for (let i = 0; i < uv.count; i++) uv.setX(i, x.getX(i) / 5.2 + 0.5)
      const map = picture('vitrail-' + work.name + '-cloth', 0x4a4030)
      const material = new T.MeshBasicMaterial({ map, color: dim, vertexColors: true })
      const sheets = [g.toNonIndexed()]
      for (const [l, r, foot] of cards[work.name]) {
        const sheet = new T.BoxGeometry(r - l, -0.012 - foot, 0.005).toNonIndexed()
        sheet.translate((l + r - work.w) / 2, (foot - 0.012) / 2, 0.0065)
        const at = sheet.attributes.position,
          uv = sheet.attributes.uv
        for (let i = 0; i < uv.count; i++)
          uv.setXY(i, at.getX(i) / 5.2 + 0.5, 1 + (at.getY(i) + 0.012) / 0.86)
        sheets.push(sheet)
      }
      for (const q of sheets) {
        // Edges of the board are paler above and at the sides, dark below.
        const n = q.attributes.normal
        const tone = Array.from({ length: n.count }, (_, i) =>
          n.getZ(i) > 0.5 ? 1 : n.getY(i) < -0.5 ? 0.25 : 1.35,
        )
        q.setAttribute(
          'color',
          new T.Float32BufferAttribute(
            tone.flatMap((t) => [t, t, t]),
            3,
          ),
        )
      }
      add(at(mergeGeometries(sheets), lining + 0.006), material, 'cloth')
    }
    // Names in white paint on the lining. That of La
    // Pêche stands on panes painted darker.
    for (const [note, [l, r, low, high]] of Object.entries(work.notes ?? {})) {
      const g = new T.PlaneGeometry(r - l, high - low)
      g.translate((l + r - work.w) / 2, (low + high) / 2, 0)
      if (note === 'label')
        add(
          at(
            new T.PlaneGeometry(r - l, high - low).translate((l + r - work.w) / 2, (low + high) / 2, 0),
            lining + 0.003,
          ),
          new T.MeshBasicMaterial({ color: 0x040403, transparent: true, opacity: 0.6 }),
          'board',
        )
      const alphaMap = picture('vitrail-' + work.name + '-' + note, 0x000000)
      alphaMap.colorSpace = T.NoColorSpace
      const color = new T.Color(0.2, 0.196, 0.18)
      add(at(g, lining + 0.004), new T.MeshBasicMaterial({ alphaMap, color, transparent: true }), note)
    }
    const lines = (traced as Record<string, { x: number[][]; y: number[][] }>)[work.name]
    const out = back + 0.006
    for (const [k, share] of work.bars.x.entries()) {
      const line = lines?.x[k] ?? Array(5).fill(share * work.w)
      bars.push(
        bar(
          line.map((x, i) => point(x - work.w / 2, work.h * (1 - i / 4), out)),
          outward,
        ),
      )
    }
    // Those of La Pêche carry on across the lining, as its brightened plate shows.
    for (const [k, share] of work.bars.y.entries()) {
      const line = lines?.y[k] ?? Array(5).fill(share * work.h)
      bars.push(
        bar(
          line.map((y, i) => point((i / 4 - 0.5) * work.w, y, out)),
          outward,
        ),
      )
      if (work.name !== 'peche') continue
      for (const [from, to, y] of [
        [left + 0.004, -work.w / 2, line[0]],
        [work.w / 2, right - 0.004, line[4]],
      ])
        bars.push(bar([point(from, y, lining + 0.002), point(to, y, lining + 0.002)], outward, false))
    }
  }
  add(mergeGeometries(bars), new T.MeshBasicMaterial({ vertexColors: true }), 'bars')
  scene.add(room)
}
