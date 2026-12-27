import { BufferAttribute, BufferGeometry, Vector3, type Vector3Tuple } from 'three'
import { ironGate } from './invalidesGate.ts'
import { Finish, type Mass } from './mass.ts'

// The court before the Hôtel des Invalides: its moat, the bridge to the gate,
// the lawns behind low rails, and the captured guns of 1925. IGN's laser survey
// gives the levels and walls, carried to the frame of the fair (frame.ts).
// 101069, from the roof of the palace, shows what stood here in 1925. Half of
// it is written down, and the other half mirrors it about `axis`. Laid
// flat with its solved camera, it gives every row of setts and each gun.
const stone = 0x97907f,
  pale = 0xb3ac9b,
  white = 0xc9c5b8,
  iron = 0x25282a,
  gun = 0x545b50,
  bronze = 0x6c6c55,
  yew = 0x26301d

const axis = -1.8,
  // The gate stands a little east of the moat's own middle.
  gate = { x: -1.44, y: 0.33, z: 618 },
  bed = -1.85
const west = -104.3,
  east = 2 * axis - west,
  head = 745.5
type Point = readonly [number, number]

// West half of the lawns painted by tools/parisCity.py.
const lawns: Point[][] = [
  [
    [-92, 647],
    [-31.3, 637.2],
    [-29, 642.4],
    [-92, 714],
  ],
  [
    [-20, 647],
    [-55.6, 718],
    [-86, 718],
  ],
  [
    [-9.8, 650],
    [-9.8, 718],
    [-50.6, 718],
  ],
]

// The battery lies a metre above the street and the court climbs from it to the
// palace. Towards the gate the ground dips to the level of the bridge.
export function court(x: number, z: number) {
  const off = Math.min(1, Math.max(0, (z - 616) / 8)) * 0.35 + 0.95 + Math.max(0, z - 647) * 0.0213
  const dip = Math.max(0.05, 0.75 - Math.max(0, z - 629) * 0.0058)
  return off - dip * Math.exp(-(((x - gate.x) / 22) ** 2))
}
// Where the court ends at the moat.
function edge(x: number) {
  const d = Math.abs(x - axis) - 41.7
  return d <= 0 ? 617.4 : 623 + (d * 10) / 60.8
}
// Middle line of the parapets on the bridge: distance from the axis, and z.
const bridge: Point[] = [
  [8.6, 607.3],
  [7.3, 608.3],
  [6.1, 609.7],
  [5.1, 611.3],
  [4.3, 613],
  [3.65, 614.6],
  [3.15, 616.2],
  [2.95, 617.9],
]
const span = (z: number) => {
  let i = 1
  while (i < bridge.length - 1 && bridge[i][1] < z) i++
  const [[a, b], [c, d]] = [bridge[i - 1], bridge[i]]
  return a + (c - a) * Math.min(1, Math.max(0, z - b) / (d - b))
}

// Paving of the court as 101069 shows it: a drive of small setts between two rows of
// long stones, rough cobbles beside it and before the lodges, a cobbled way to either
// side between the lawns, and two beds of gravel along the drive. The rest is gravel.
// The photograph is grey, so the colours of the stones are the town's own.
export const courtPaving = `
void courtPaving(vec2 p,vec2 dx,vec2 dy,float px,float grain,inout vec3 colour,inout vec2 tilt){
  if(p.y<617.||vDown>.6) return;
  float u=p.x+1.35, s=abs(u), z=p.y;
  float stray=.22*(grain-.5)+.12*sin(z*5.3+u)*sin(u*4.1);
  // The upper and the lower edge of the way that leaves the drive.
  float upper=4.9+(z-630.2)/1.72-s, lower=3.65+(z-640.)/1.66-s;
  float drive=step(s,3.42), border=step(3.42,s)*step(s,3.71);
  float fan=step(z,634.+stray)*step(s,10.1-.24*(z-628.)+stray)*step(623.6,z);
  float way=step(0.,upper)*step(lower,0.)*step(630.,z);
  float band=step(upper,.29)*step(633.,z)*way;
  float bed=step(4.8,s)*step(.7,lower)*step(645.7,z);
  float beside=step(3.71,s)*step(0.,max(lower,4.8-s))*(1.-bed);
  float paved=max(max(drive,border),max(fan,max(way,beside)));
  vec3 gravel=vec3(.33,.305,.262)*(.84+.32*grain);
  gravel*=.93+.14*noise2(p*.31)+.1*(noise2(p*vec2(7.,6.))-.5)*(1.-smoothstep(.05,.2,px));
  colour=gravel; tilt=vec2(0.);
  #ifdef SCANS
  if(paved<.5) {
    Ground loose=hexGround(p,dx,dy,PEBBLES);
    float near=1.-smoothstep(.02,.09,px);
    colour*=mix(1.,.5+.5*min(dot(loose.colour,vec3(.33))*2.9,2.),near);
    tilt=loose.tilt*near;
    return;
  }
  float drift=texture2D(wearMap,p*.0171+.37).b*.6+texture2D(wearMap,p.yx*.083).b*.4;
  // The way as it runs: along it, then across.
  float side=sign(u);
  mat2 run=mat2(.503*side,.864*side,.864,-.503);
  Ground stones;
  // Two rows of long stones, end to end.
  if(border>.5) stones=settBed(vec2(z,s-3.42),dx.yx,dy.yx,.1+.3*drift,vec3(.46,.004,0.));
  else if(band>.5) stones=settBed(vec2((run*p).x,upper*.864),run*dx,run*dy,.1+.3*drift,vec3(.46,.004,0.));
  else if(drive>.5) stones=settBed(p,dx,dy,.12+.4*drift,vec3(.2,.002,0.));
  else {
    // Rough cobbles of every size, with open joints. Those of the ways lie across them.
    mat2 turn=way>.5&&fan<.5?mat2(run[0].yx,run[1].yx):mat2(1.);
    vec2 q=turn*p+.05*vec2(noise2(p*2.3),noise2(p.yx*2.1+7.));
    stones=settBed(q,turn*dx,turn*dy,.25+.5*drift,vec3(.24,.014,.6));
    // Their joints darken them from afar too, where settBed no longer draws them.
    stones.colour*=(.93+.2*noise2(p*3.1))*(1.-.17*smoothstep(.03,.11,px));
  }
  // Grit lies over the last stones.
  float edge=1.-smoothstep(0.,.35,min(way>.5?upper:9.,fan>.5?10.1-.24*(z-628.)-s:9.)+stray);
  colour=mix(stones.colour,gravel,.55*edge*smoothstep(.35,.7,noise2(p*4.7)));
  tilt=stones.tilt;
  #endif
}`

// The ground itself, for the finish of the streets.
export function courtGround() {
  const p: number[] = [],
    index: number[] = []
  const grid = (columns: Vector3Tuple[][]) => {
    const first = p.length / 3,
      n = columns[0].length
    for (const c of columns) for (const v of c) p.push(...v)
    for (let i = 1; i < columns.length; i++)
      for (let k = 1; k < n; k++) {
        const a = first + (i - 1) * n + k - 1
        index.push(a, a + 1, a + n, a + 1, a + n + 1, a + n)
      }
  }
  const xs = [west]
  for (let x = west + 2.5; x < east; x += 2.5) xs.push(x)
  xs.push(axis - 41.7 - 0.01, axis - 41.7, axis + 41.7, axis + 41.7 + 0.01, east)
  xs.sort((a, b) => a - b)
  // Grass on the floor of the moat. It runs on out of sight below the court.
  grid([-112.8, 109.2].map((x) => [606.9, 742].map((z): Vector3Tuple => [x, bed, z])))
  grid(
    xs.map((x) => {
      const near = edge(x)
      return Array.from({ length: 41 }, (_, k): Vector3Tuple => {
        const z = near + (head - near) * (k / 40) ** 1.35
        return [x, court(x, z), z]
      })
    }),
  )
  grid(
    Array.from({ length: 9 }, (_, i) =>
      Array.from({ length: 17 }, (_, k): Vector3Tuple => {
        const z = 606.6 + (11 * k) / 16,
          t = k / 16
        return [
          gate.x + span(z) * (i / 4 - 1),
          0.05 + (court(gate.x, 617.4) - 0.05) * t * t * (3 - 2 * t),
          z,
        ]
      }),
    ),
  )
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

// A wall along a line in plan, its top following a height at each corner,
// under a coping. The corners are mitred.
function wall(m: Mass, line: Point[], tops: number[], thick: number, ledge = false) {
  const normals = line.map((q, i): Point => {
    const unit = (a: Point, b: Point): Point => {
      const long = Math.hypot(b[0] - a[0], b[1] - a[1])
      return [-(b[1] - a[1]) / long, (b[0] - a[0]) / long]
    }
    const n = i ? unit(line[i - 1], q) : unit(q, line[1]),
      k = i < line.length - 1 ? unit(q, line[i + 1]) : n,
      s = 1 + n[0] * k[0] + n[1] * k[1]
    return [(n[0] + k[0]) / s, (n[1] + k[1]) / s]
  })
  for (const [w, foot, head, color] of [
    [thick / 2, undefined, -0.24, stone],
    [thick / 2 + 0.07, -0.24, 0, pale],
    ...(ledge ? [[thick / 2 + 0.1, -1.2, -1.02, pale] as const] : []),
  ] as const) {
    const at = (i: number, s: number, up: boolean): Vector3Tuple => [
      line[i][0] + normals[i][0] * s * w,
      up ? tops[i] + head : foot === undefined ? bed : tops[i] + foot,
      line[i][1] + normals[i][1] * s * w,
    ]
    let run = 0
    for (let i = 1; i < line.length; i++) {
      for (const s of [1, -1]) {
        const [p, q] = s > 0 ? [i - 1, i] : [i, i - 1]
        m.quad(
          at(p, s, false),
          at(q, s, false),
          at(q, s, true),
          at(p, s, true),
          color,
          Finish.stone,
          run,
          at(p, s, false)[1],
        )
      }
      m.quad(at(i - 1, 1, true), at(i, 1, true), at(i, -1, true), at(i - 1, -1, true), color)
      run += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1])
    }
    for (const [i, s] of [
      [0, -1],
      [line.length - 1, 1],
    ])
      m.quad(at(i, s, false), at(i, -s, false), at(i, -s, true), at(i, s, true), color)
  }
}

// A round tube along a line, thicker or thinner on the way: [how far, radius].
function tube(m: Mass, a: Vector3Tuple, b: Vector3Tuple, profile: Point[], color = gun, sides = 12) {
  const from = new Vector3(...a),
    along = new Vector3(...b).sub(from),
    long = along.length()
  along.normalize()
  const u = new Vector3(0, 1, 0).cross(along).normalize(),
    v = along.clone().cross(u)
  const rows = profile.map(([t, r]) =>
    Array.from({ length: sides + 1 }, (_, k) => {
      const w = (k / sides) * 2 * Math.PI
      const n = u.clone().multiplyScalar(Math.cos(w)).addScaledVector(v, Math.sin(w))
      const q = from
        .clone()
        .addScaledVector(along, t * long)
        .addScaledVector(n, r)
      return m.vertex(q.x, q.y, q.z, n.x, n.y, n.z, 0.26, 0.26, color, Finish.iron)
    }),
  )
  for (let j = 1; j < rows.length; j++)
    for (let k = 0; k < sides; k++)
      m.face(rows[j - 1][k], rows[j - 1][k + 1], rows[j][k + 1], rows[j][k])
}
// A wheel across z at the origin, with an iron tyre.
function wheel(m: Mass, r: number, wide: number, spokes: number) {
  const n = 28
  const at = (k: number, q: number, z: number): Vector3Tuple => {
    const t = (k / n) * 2 * Math.PI
    return [Math.cos(t) * q, Math.sin(t) * q, z]
  }
  for (let k = 0; k < n; k++) {
    const h = wide / 2,
      i = r * 0.86
    m.quad(at(k, r, h), at(k, r, -h), at(k + 1, r, -h), at(k + 1, r, h), gun, Finish.iron)
    m.quad(at(k, i, -h), at(k, i, h), at(k + 1, i, h), at(k + 1, i, -h), gun, Finish.iron)
    m.quad(at(k, i, h), at(k, r, h), at(k + 1, r, h), at(k + 1, i, h), gun, Finish.iron)
    m.quad(at(k, r, -h), at(k, i, -h), at(k + 1, i, -h), at(k + 1, r, -h), gun, Finish.iron)
  }
  for (let k = 0; k < spokes; k++) m.beam([0, 0, 0], at((k * n) / spokes, r * 0.9, 0), wide * 0.45, gun)
  tube(
    m,
    [0, 0, -wide * 0.8],
    [0, 0, wide * 0.8],
    [
      [0, 0.001],
      [0, r * 0.17],
      [1, r * 0.17],
      [1, 0.001],
    ],
  )
}

// A long gun on two wheels with a box trail, pointing along x.
function longGun(m: Mass) {
  for (const z of [-0.98, 0.98]) m.at(0, 0.82, z, 0, () => wheel(m, 0.82, 0.2, 10))
  m.box(0, 0.7, 0, 0.26, 0.24, 1.9, gun, Finish.iron)
  for (const z of [-0.3, 0.3]) {
    m.beam([0.35, 1.22, z], [-2.6, 0.72, z], 0.3, gun)
    m.beam([-2.6, 0.72, z], [-4.9, 0.24, z * 0.75], 0.24, gun)
    m.beam([0.1, 0.85, z], [0.15, 1.62, z], 0.3, gun)
  }
  for (const x of [-1.2, -2.6, -3.8])
    m.box(x, 0.5 + (x + 3.8) * 0.17, 0, 0.12, 0.2, 0.62, gun, Finish.iron)
  m.box(-4.9, 0.02, 0, 0.5, 0.42, 0.9, gun, Finish.iron)
  tube(
    m,
    [-1.35, 1.38, 0],
    [3.95, 2.12, 0],
    [
      [0, 0.001],
      [0, 0.25],
      [0.12, 0.26],
      [0.13, 0.22],
      [0.42, 0.19],
      [0.43, 0.15],
      [0.94, 0.105],
      [0.95, 0.14],
      [1, 0.13],
      [1, 0.07],
      [0.97, 0.001],
    ],
  )
  tube(
    m,
    [-0.7, 1.2, 0],
    [2.15, 1.6, 0],
    [
      [0, 0.001],
      [0, 0.17],
      [1, 0.15],
      [1, 0.001],
    ],
  )
}
// The heavier piece behind it: a short thick barrel high in its cradle, over a
// long girder that comes down to a spade.
function howitzer(m: Mass) {
  for (const z of [-1.05, 1.05]) m.at(0, 0.9, z, 0, () => wheel(m, 0.9, 0.28, 12))
  m.box(0, 0.75, 0, 0.3, 0.3, 2.05, gun, Finish.iron)
  for (const z of [-0.42, 0.42]) {
    m.beam([0.7, 1.35, z], [-3, 1.05, z], 0.42, gun)
    m.beam([-3, 1.05, z], [-6.3, 0.3, z * 0.6], 0.34, gun)
    m.beam([-0.55, 1.35, z], [-0.25, 2.3, z], 0.4, gun)
    m.beam([0.45, 1.35, z], [-0.1, 2.3, z], 0.26, gun)
  }
  for (const x of [-1.4, -2.6, -3.8, -5])
    m.box(x, x > -3 ? 0.9 : 1.05 + (x + 3) * 0.23 - 0.15, 0, 0.14, 0.26, 0.84, gun, Finish.iron)
  m.box(-6.3, 0.02, 0, 0.6, 0.52, 1.2, gun, Finish.iron)
  tube(
    m,
    [-1.55, 2.32, 0],
    [2.6, 2.62, 0],
    [
      [0, 0.001],
      [0, 0.33],
      [0.2, 0.34],
      [0.21, 0.28],
      [0.6, 0.25],
      [0.61, 0.21],
      [0.96, 0.18],
      [0.97, 0.22],
      [1, 0.21],
      [1, 0.13],
      [0.95, 0.001],
    ],
  )
  tube(
    m,
    [-1.5, 2.72, 0],
    [1.05, 2.9, 0],
    [
      [0, 0.001],
      [0, 0.2],
      [1, 0.18],
      [1, 0.001],
    ],
  )
  tube(
    m,
    [-1.5, 1.98, 0],
    [1.05, 2.16, 0],
    [
      [0, 0.001],
      [0, 0.2],
      [1, 0.18],
      [1, 0.001],
    ],
  )
  for (const z of [-0.62, 0.62]) m.box(-0.35, 1.5, z, 0.5, 0.45, 0.16, gun, Finish.iron)
}
// An old bronze barrel on the ground, its breech with the knob at the origin, the muzzle
// towards the river.
function barrel(m: Mass, long: number, thick: number, y: number) {
  const r = thick / 2
  tube(
    m,
    [0, y, 0.3],
    [0, y + long * 0.07, -long],
    [
      [0, 0.001],
      [0.012, r * 0.3],
      [0.04, r * 0.34],
      [0.06, r * 0.2],
      [0.085, r * 0.3],
      [0.1, r * 1.02],
      [0.125, r * 1.04],
      [0.13, r * 0.93],
      [0.3, r * 0.88],
      [0.305, r * 0.96],
      [0.325, r * 0.96],
      [0.33, r * 0.82],
      [0.56, r * 0.74],
      [0.565, r * 0.82],
      [0.585, r * 0.82],
      [0.59, r * 0.7],
      [0.92, r * 0.56],
      [0.97, r * 0.74],
      [1, r * 0.7],
      [1, r * 0.4],
      [0.97, 0.001],
    ],
    bronze,
    16,
  )
  // Trunnions, and the two handles over them.
  const at = -long * 0.42,
    up = y + long * 0.03
  const pin: Point[] = [
    [0, 0.001],
    [0, r * 0.3],
    [1, r * 0.3],
    [1, 0.001],
  ]
  tube(m, [-r * 1.5, up, at], [r * 1.5, up, at], pin, bronze, 8)
  for (const q of [-1, 1]) {
    const x = q * r * 0.34,
      top = up + r * 1.12
    m.beam([x, up + r * 0.6, at + 0.16], [x, top, at + 0.09], 0.05, bronze)
    m.beam([x, top, at + 0.09], [x, top, at - 0.09], 0.05, bronze)
    m.beam([x, top, at - 0.09], [x, up + r * 0.6, at - 0.16], 0.05, bronze)
  }
}
// One of four heavy round discs that stand behind each other beside the west lodge.
function disc(m: Mass) {
  const r = 0.82
  tube(
    m,
    [0, r, -0.1],
    [0, r, 0.1],
    [
      [0, 0.001],
      [0, r],
      [1, r],
      [1, r * 0.92],
      [0.86, r * 0.9],
      [0.86, r * 0.87],
      [0.86, r * 0.22],
      [0.86, r * 0.2],
      [1.25, r * 0.17],
      [1.25, r * 0.07],
      [1, 0.001],
    ],
    0x8d8778,
    40,
  )
  const holes = (n: number, far: number, wide: number) => {
    for (let k = 0; k < n; k++) {
      const t = (k / n) * 2 * Math.PI,
        [x, y] = [Math.cos(t) * r * far, r + Math.sin(t) * r * far]
      const plug: Point[] = [
        [0, wide / 2],
        [1, wide / 2],
        [1, 0.001],
      ]
      tube(m, [x, y, 0.06], [x, y, 0.076], plug, 0x24231f, 8)
    }
  }
  holes(24, 0.8, 0.045)
  holes(6, 0.45, 0.1)
}
// The old barrels in a row on two white rails, behind them a low kerb with a railing.
function battery(m: Mass, s: number) {
  const west = s < 0
  const pieces = Array.from({ length: 8 }, (_, k) => [
    west ? -21.7 + k * 0.737 : 13.3 + k * 0.77,
    3,
    0.52,
  ])
  // Two short mortars at the end of the row.
  if (west) pieces.push([-15.75, 1.5, 0.4], [-15.1, 1.5, 0.4])
  else pieces.push([19.55, 2, 0.7], [20.4, 2, 0.66])
  const z = 628.4,
    from = pieces[0][0] - 0.5,
    to = pieces[9][0] + 0.5,
    mean = (from + to) / 2,
    ground = court(mean, z - 1)
  for (const back of [0.5, 1.45]) m.box(mean, ground - 0.05, z - back, to - from, 0.21, 0.18, white)
  for (const [x, long, thick] of pieces)
    m.at(x, ground, z, 0, () => barrel(m, long, thick, 0.16 + thick / 2))
  if (west)
    for (let k = 0; k < 4; k++) {
      const x = -13.85 + k * 0.25,
        q = z - 0.1 - k * 0.55
      m.at(x, court(x, q), q, 0, () => disc(m))
    }
  const [a, b] = west ? [-20.6, -13.4] : [10.6, 17.2],
    line = 619.6,
    foot = court((a + b) / 2, line)
  m.box((a + b) / 2, foot - 0.1, line, b - a, 0.36, 0.4, pale)
  for (let x = a + 0.1; x < b; x += 0.21)
    m.box(x, foot + 0.2, line, 0.022, 0.72, 0.022, iron, Finish.iron)
  for (const y of [0.34, 0.86])
    m.box((a + b) / 2, foot + y, line, b - a, 0.035, 0.035, iron, Finish.iron)
}
// Small gun high on a trestle with four little wheels, on its white slab.
function trestleGun(m: Mass) {
  for (const z of [-0.36, 0.36]) {
    for (const x of [-0.55, 0.5]) m.at(x, 0.17, z * 1.2, 0, () => wheel(m, 0.17, 0.09, 4))
    m.box(0, 0.24, z, 1.4, 0.14, 0.12, gun, Finish.iron)
    m.beam([-0.5, 0.3, z], [-0.32, 1.12, z * 0.9], 0.1, gun)
    m.beam([0.45, 0.3, z], [0.22, 1.42, z * 0.9], 0.1, gun)
    m.beam([-0.42, 1.06, z * 0.9], [0.32, 1.42, z * 0.9], 0.11, gun)
  }
  for (const x of [-0.5, 0.45]) m.box(x, 0.26, 0, 0.1, 0.1, 0.84, gun, Finish.iron)
  tube(
    m,
    [-0.78, 1, 0],
    [1.15, 2.02, 0],
    [
      [0, 0.001],
      [0.02, 0.06],
      [0.05, 0.06],
      [0.07, 0.17],
      [0.12, 0.2],
      [0.34, 0.18],
      [0.36, 0.2],
      [0.39, 0.16],
      [0.93, 0.115],
      [0.96, 0.15],
      [1, 0.14],
      [1, 0.08],
      [0.95, 0.001],
    ],
    bronze,
    14,
  )
}
// A white garden bench, its back to the lawn.
function bench(m: Mass) {
  for (const x of [-0.8, 0.8]) {
    m.box(x, 0, 0, 0.07, 0.42, 0.42, white)
    m.beam([x, 0.4, 0.2], [x, 0.86, 0.3], 0.06, white)
  }
  for (const z of [-0.13, 0, 0.13]) m.box(0, 0.42, z, 1.9, 0.04, 0.11, white)
  for (const y of [0.56, 0.72]) m.box(0, y, 0.25 + (y - 0.5) * 0.2, 1.9, 0.1, 0.035, white)
}

// Clipped yew: a cone with a rounded foot, rough with shoots.
function cone(m: Mass, x: number, y: number, z: number, seed: number) {
  const sides = 13,
    rows = 9
  const h = 1.45 + 0.2 * Math.sin(seed * 5.3)
  const ring = Array.from({ length: rows }, (_, j) => {
    const t = j / (rows - 1),
      r = 0.56 * (1 - t) ** 0.8 * Math.min(1, 0.72 + t * 3.4)
    return Array.from({ length: sides }, (_, k) => {
      const a = (k / sides) * 2 * Math.PI,
        rough = 1 + 0.13 * Math.sin(k * 5.1 + j * 7.7 + seed * 3) + 0.07 * Math.sin(k * 11 + j * 3.1)
      return m.vertex(
        x + Math.sin(a) * r * rough,
        y + 0.05 + t * h,
        z + Math.cos(a) * r * rough,
        Math.sin(a),
        0.45,
        Math.cos(a),
        0.26,
        0.26,
        (j + k) % 3 ? yew : 0x303c24,
        Finish.iron,
      )
    })
  })
  for (let j = 1; j < rows; j++)
    for (let k = 0; k < sides; k++)
      m.face(ring[j - 1][k], ring[j - 1][(k + 1) % sides], ring[j][(k + 1) % sides], ring[j][k])
}

function lawnEdge(m: Mass, lawn: Point[], put: (x: number) => number) {
  const middle = [0, 1].map((i) => lawn.reduce((t, c) => t + c[i], 0) / lawn.length)
  // Corners of the rail, which runs 0.3 m outside the grass.
  const rail = lawn.map(([x, z], i): Point => {
    const n = lawn.length,
      [a, b] = [lawn[(i + n - 1) % n], lawn[(i + 1) % n]]
    const out = ([p, q]: Point, [r, s]: Point): Point => {
      const long = Math.hypot(r - p, s - q),
        [u, v] = [(s - q) / long, -(r - p) / long],
        way = Math.sign((p - middle[0]) * u + (q - middle[1]) * v)
      return [u * way, v * way]
    }
    const [e, f] = [out(a, [x, z]), out([x, z], b)],
      k = 0.3 / (1 + e[0] * f[0] + e[1] * f[1])
    return [x + (e[0] + f[0]) * k, z + (e[1] + f[1]) * k]
  })
  lawn.forEach(([x, z], i) => {
    const [p, q] = lawn[(i + 1) % lawn.length],
      long = Math.hypot(p - x, q - z),
      nx = -(q - z) / long,
      nz = (p - x) / long,
      way = Math.sign((middle[0] - x) * nx + (middle[1] - z) * nz)
    const spot = (d: number, inwards: number): [number, number] => [
      put(x + ((p - x) * d) / long + nx * way * inwards),
      z + ((q - z) * d) / long + nz * way * inwards,
    ]
    const posts = Math.round(long / 2.4)
    for (let k = 0; k < posts; k++) {
      const [a, b] = [k, k + 1].map((j): [number, number] => {
        const [c, d] = [rail[i], rail[(i + 1) % rail.length]]
        return [put(c[0] + ((d[0] - c[0]) * j) / posts), c[1] + ((d[1] - c[1]) * j) / posts]
      })
      const [ya, yb] = [court(...a), court(...b)]
      m.box(a[0], ya - 0.05, a[1], 0.045, 1, 0.045, iron, Finish.iron)
      for (const y of [0.5, 0.92]) m.beam([a[0], ya + y, a[1]], [b[0], yb + y, b[1]], 0.036, iron)
    }
    for (let d = 4; d < long - 2; d += 8.5) {
      const s = spot(d, 1.1)
      cone(m, s[0], court(...s), s[1], d + i * 3 + (s[0] > axis ? 1.7 : 0))
    }
  })
}

// A street lamp of cast iron.
function lamp(m: Mass, x: number, z: number, high: number) {
  const y = court(x, z)
  m.turned(
    x,
    z,
    [
      [0.2, y - 0.05],
      [0.2, y + 0.25],
      [0.11, y + 0.42],
      [0.09, y + 0.9],
      [0.055, y + 1],
      [0.04, y + high - 0.75],
      [0.09, y + high - 0.68],
    ],
    8,
    iron,
    Finish.iron,
  )
  m.turned(
    x,
    z,
    [
      [0.1, y + high - 0.66],
      [0.19, y + high - 0.2],
    ],
    6,
    0x7d8078,
    Finish.iron,
    false,
  )
  m.turned(
    x,
    z,
    [
      [0.23, y + high - 0.2],
      [0.11, y + high - 0.04],
      [0.04, y + high],
      [0.005, y + high + 0.12],
    ],
    6,
    iron,
    Finish.iron,
    false,
  )
}

export function forecourt(m: Mass) {
  m.at(gate.x, gate.y, gate.z, 180, () => ironGate(m))
  for (const s of [-1, 1]) {
    const put = (x: number) => (s < 0 ? x : 2 * axis - x),
      at = ([x, z]: Point): Point => [put(x), z],
      mid = (x: number) => gate.x + s * x
    // Wall of the street, then the parapet that curves in over the bridge.
    const street: Point[] = [
      [-112.5, 742],
      [-112.5, 626.8],
      [-51.7, 616.6],
      [-51.7, 607.3],
    ]
    const line = [...street.map(at), ...bridge.map(([x, z]): Point => [mid(x), z])]
    wall(
      m,
      line,
      line.map((_, i) => (i < 5 ? 0.85 : 0.9)),
      0.62,
      true,
    )
    // Wall of the court, half a metre above the ground behind it.
    const inner: Point[] = [
      [-104.6, 742],
      [-104.6, 720],
      [-104.6, 695],
      [-104.6, 670],
      [-104.6, 647],
      [-104.6, 632.7],
      [-43.8, 622.7],
      [-43.8, 617.1],
      [-14, 617.1],
    ]
    const top = inner.map(([x, z]) => Math.max(1.4, court(put(x), z) + 0.45))
    wall(m, inner.map(at), top, 0.62)
    // Ends of the moat at the palace.
    m.box(put(-108.4), bed, 742.1, 8.4, 5, 0.4, stone)
    for (const [x, z] of [
      [-95, 637],
      [-86.5, 635.6],
      [-78, 634.2],
      [-69, 632.8],
      [-60, 631.3],
      [-51, 629.8],
      [-35, 622.4],
      [-27, 622.4],
    ]) {
      const u = put(x),
        y = court(u, z)
      const [wide, deep] = Math.abs(x) < 40 ? [3.9, 5.2] : [3.2, 3.4]
      m.box(u, y - 0.1, z, wide, 0.2, deep, white)
      m.at(u, y + 0.1, z, -s * 22 - 90, () => trestleGun(m))
    }
    battery(m, s)
    // The long gun nearer the palace, the howitzer close behind it, their trails apart.
    for (const [x, z, turn, draw] of [
      [20.7, 638.6, 32, longGun],
      [22.7, 635, 12, howitzer],
    ] as const) {
      const u = mid(x)
      m.at(u, court(u, z), z, s < 0 ? -turn : 180 + turn, () => draw(m))
    }
    for (const [x, z, turn] of [
      [-50.4, 639, -9],
      [-42.3, 637.7, -9],
      [-34.2, 636.4, -9],
      [-31, 638.6, 66],
      [-29.9, 641.2, 66],
    ])
      m.at(put(x), court(put(x), z), z, s < 0 ? turn : -turn, () => bench(m))
    lamp(m, mid(8.35), 650, 3.7)
    for (const lawn of lawns) lawnEdge(m, lawn, put)
  }
}
