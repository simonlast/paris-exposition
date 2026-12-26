import * as T from 'three'
import { groundPars } from './tiling.ts'
import type { GroundTextures } from './textures.ts'
import { kerbWidth, verge } from './layout.ts'
import { groundPicture } from '../places/city/groundPicture.ts'
import { inGardens } from '../plants/meadow.ts'
import { moserFloor } from '../places/outer/moserPlan.ts'
import { court } from '../places/south/gardenSites.ts'
import { clichyFloorGLSL } from './clichyFloor.ts'
import { gravelBank } from './porch.ts'
import { axis, frames, yard } from '../places/south/courtSites.ts'
import { corner, leg } from '../places/south/guevrekianPlan.ts'
import { nearVille, origin, villeFrame, villeGravel } from '../places/outer/villePlan.ts'
import { worn, wornGLSL } from '../renderer/worn.ts'
import { lilies } from '../places/south/sevresSites.ts'

// Loose stones and fallen leaves as real geometry. Each instance owns a fixed
// place in a square tile of ground that repeats across both banks. The vertex
// shader slides the tile with the visitor in whole steps, so nothing moves
// underfoot and one small buffer covers the entire site.
function random(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}

// The seats of a tile, sorted into parts by parts fields.
function scatter(shape: T.BufferGeometry, count: number, seed: number, parts: number) {
  const next = random(seed)
  const fields: number[][] = Array.from({ length: parts * parts }, () => [])
  for (let i = 0; i < count; i++) {
    const seat = Array.from({ length: 4 }, () => Math.floor(next() * 65535))
    const [x, z] = seat.map((v) => Math.min(parts - 1, Math.floor((v / 65535) * parts)))
    fields[z * parts + x].push(...seat)
  }
  return fields.map((seats) => {
    const g = new T.InstancedBufferGeometry()
    g.setIndex(shape.index)
    for (const name of ['position', 'normal']) g.setAttribute(name, shape.getAttribute(name))
    g.setAttribute('seat', new T.InstancedBufferAttribute(new Uint16Array(seats), 4, true))
    g.instanceCount = seats.length / 4
    return g
  })
}

const common = `
attribute vec4 seat; varying vec3 looseColour;
${groundPars}
${clichyFloorGLSL}
float hash1(float n){return fract(sin(n)*43758.5453);}
float vergeY(float d){
  if(d<=0.)return 0.;
  if(d<${kerbWidth.toFixed(2)})return .116;
  float t=clamp((d-${kerbWidth.toFixed(2)})/${(verge - kerbWidth).toFixed(2)},0.,1.);
  return .112*(1.-t*t*(3.-2.*t));
}
// The deck and the river lie between the two banks.
// Vacherot's sunken garden and the lily garden are swept, and their floors lie below this
// ground. So does the water in the court of the metalworkers and in Guévrékian's garden.
bool onBank(vec2 p){
  vec2 sunk=abs(p-vec2(${court.x.toFixed(2)},${court.z.toFixed(2)}));
  vec2 pool=abs(p-vec2(${axis.toFixed(2)},${frames.yard.z.toFixed(2)}));
  if(max(pool.x,pool.y)<${yard.well.toFixed(2)}) return false;
  if(length(p-vec2(${lilies.x.toFixed(2)},${lilies.z.toFixed(2)}))<8.1) return false;
  vec2 corner=p-vec2(${corner.x.toFixed(2)},${corner.z.toFixed(2)});
  if(min(corner.x,corner.y)>0.&&corner.x+corner.y<${leg.toFixed(2)}) return false;
  return abs(p.y+.1*p.x)>(abs(p.x)<24.?71.:79.)&&max(sunk.x,sunk.y)>${(court.half + 0.3).toFixed(2)};
}
`

const stonePlace = `
      float grade=fract(seat.w*31.);
      float metres=mix(.0026,.0085,grade*grade*grade);
      // Swept clear by wheels. A few stones carry onto the road edge.
      float keep=zone.x>.31?mix(1.,.5,smoothstep(1.,4.,min(zone.x,zone.z))):
        zone.x>-.02?0.:.3*smoothstep(-1.1,-.1,zone.x)+.012;
      // Footways are swept.
      keep*=1.-.9*footway(at,zone.x,.5);
      if(pick<keep) size=metres*vec3(1.,.62,.78+.4*pick);
      float tone=.28+.3*fract(seat.w*57.);
      looseColour=tone*mix(vec3(1.,.93,.81),vec3(.93,.96,1.),fract(seat.w*91.)*.6);`
// The paths along the two long galleries were loose gravel, coarse and close (A45557S,
// A45594S). Its stones lie thinner where feet have worn it, and gather against the kerb.
export const gravelPaths = { from: 300, to: 490, east: [29, 38.68], west: [-41.17, -29] } as const
const onGravel = (x: number, z: number, wide = 8) =>
  z > gravelPaths.from - wide &&
  z < gravelPaths.to + wide &&
  [gravelPaths.east, gravelPaths.west].some(([a, b]) => x > a - wide && x < b + wide)
const between = ([a, b]: readonly [number, number]) => `(at.x>${a.toFixed(2)}&&at.x<${b.toFixed(2)})`
const gravelPlace = `
      bool path_=at.y>${gravelPaths.from.toFixed(1)}&&at.y<${gravelPaths.to.toFixed(1)}&&zone.x>.4&&(${between(gravelPaths.east)}||${between(gravelPaths.west)});
      float lies_=textureLod(wearMap,mat2(.8,.6,-.6,.8)*at*.287+.13,0.).b;
      float grade=fract(seat.w*31.);
      float metres=mix(.003,.0095,grade*grade*grade);
      // Feet and brooms push some of it up against the kerb, more here and less there.
      float kerb_=1.-smoothstep(.03,.3,min(abs(at.x-${gravelPaths.east[1].toFixed(2)}),abs(at.x-(${gravelPaths.west[0].toFixed(2)}))));
      if(path_&&pick<.3+1.1*smoothstep(.25,.7,lies_)+.8*kerb_*smoothstep(.3,.6,textureLod(wearMap,at.yy*vec2(.21,.13),0.).b)) size=metres*vec3(1.,.4+.3*fract(seat.w*23.),.6+.6*fract(seat.w*17.));
      // The gravel rises to the kerb.
      float bank_=max(0.,1.-min(abs(at.x-${gravelPaths.east[1].toFixed(2)}),abs(at.x-(${gravelPaths.west[0].toFixed(2)})))/${gravelBank.width.toFixed(2)});
      if(path_) raised=${gravelBank.height.toFixed(3)}*bank_*bank_;
      float tone=.34+.3*fract(seat.w*57.);
      // The garden of the birds (A45409S): crushed stone of many tones, pale and nearly black
      // side by side. A second, coarser layer reaches on where the first one ends.
      vec2 ville=${villeFrame}*(at-vec2(${origin.x},${origin.z}));
      bool ville_=WORN>0.&&(${villeGravel});
      if(ville_&&pick<(.62+.6*smoothstep(.2,.65,lies_))*min(1.,.45+.55*WORN)){
        size=(kind==4?mix(.0065,.0165,grade*grade):metres)*vec3(1.,.5+.4*fract(seat.w*23.),.6+.6*fract(seat.w*17.));
        float shade_=fract(seat.w*57.);
        tone=shade_<.3?mix(.13,.27,shade_*3.3):shade_<.7?mix(.31,.38,(shade_-.3)*2.5):mix(.42,.50,(shade_-.7)*3.3);
      }
      // The underside sits in its own shade.
      looseColour=tone*mix(vec3(1.,.955,.88),vec3(.95,.98,1.),fract(seat.w*91.)*.7)*mix(.8,1.06,smoothstep(-.7,.3,position.y));`
const leafPlace = `
      float cover=textureLod(litterMap,(at+512.)/1024.,0.).r;
      // Leaves lodge in the gutter and against walls.
      float lodged=max(1.-smoothstep(.02,.35,abs(zone.x+.16)),1.-smoothstep(.2,.9,zone.z));
      float keep=cover*(.34+.66*lodged);
      keep*=.35+.65*smoothstep(.35,.7,textureLod(wearMap,at*.09,0.).b);
      float metres=mix(.02,.044,fract(seat.w*31.));
      if(pick<keep && (zone.x<0.||zone.x>.05)) size=metres*vec3(1.,.55+.7*fract(seat.w*13.),1.15);
      float dry=fract(seat.w*57.);
      looseColour=mix(vec3(.16,.105,.045),vec3(.33,.235,.095),dry);
      if(dry>.8) looseColour=vec3(.105,.14,.045);`

// Dry leaves lie on the earth and in the grass below the trees of the palace
// gardens, in drifts (A47191S).
const gardenPlace = `
      vec2 plate=textureLod(cityPlan,(at+vec2(1950.,1650.))/vec2(3900.,3000.),0.).rg;
      float drift=smoothstep(.3,.6,textureLod(wearMap,at*.071,0.).b);
      // Those in the grass rest on the blades.
      lying=plate.g;
      float keep=(1.-smoothstep(.5,.9,plate.r))*(.2+.8*drift)*mix(1.,.6,smoothstep(.4,.7,plate.g));
      float metres=mix(.03,.075,pow(fract(seat.w*31.),1.6));
      if(pick<keep) size=metres*vec3(1.,.55+.7*fract(seat.w*13.),1.15);
      float dry=fract(seat.w*57.);
      looseColour=mix(vec3(.17,.115,.055),vec3(.36,.25,.115),dry)*mix(.5,1.,plate.r);
      if(dry>.86) looseColour=vec3(.12,.15,.055)*mix(.5,1.,plate.r);`

// Stones and leaves share one program, so both show their backs. Stones are
// closed and hide them.
function finish(maps: GroundTextures, litter: T.Texture, kind: 0 | 1 | 2 | 3 | 4) {
  const mat = new T.MeshStandardMaterial({ roughness: 0.9, side: T.DoubleSide })
  mat.name = ['loose-gravel', 'loose-leaves', 'loose-garden', 'loose-path', 'loose-court'][kind]
  mat.customProgramCacheKey = () => 'loose'
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      kind: { value: kind },
      cityPlan: { value: groundPicture.value ?? litter },
      // Metres a side.
      tile: { value: sides[kind] },
      litterMap: { value: litter },
      wearMap: { value: maps.wearMap },
      zoneMap: { value: maps.zoneMap },
      groundColour: { value: maps.groundColour },
      groundRelief: { value: maps.groundRelief },
    })
    s.vertexShader =
      common +
      moserFloor +
      '\n' +
      wornGLSL +
      'uniform int kind; uniform sampler2D cityPlan; uniform float tile; uniform sampler2D litterMap;\n' +
      s.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          `
        vec2 home=seat.xy*tile;
        vec2 at=cameraPosition.xz+mod(home-cameraPosition.xz+tile*.5,tile)-tile*.5;
        // Vary the choice between repeats of the tile.
        vec2 repeat=floor((at-home)/tile+.5);
        float pick=fract(seat.z+hash1(dot(repeat,vec2(12.99,78.23))));
        float away=distance(at,cameraPosition.xz)/(tile*.5);
        vec3 zone=zoneAt(at);
        float turn=6.2831853*fract(seat.w*7.+pick*3.);
        mat2 spin=mat2(cos(turn),sin(turn),-sin(turn),cos(turn));
        vec3 size=vec3(0.);
        float raised=0.;
        float lying=0.;
        looseColour=vec3(0.);
        if(kind>=3){
${gravelPlace}
        } else if(kind==2){
${gardenPlace}
        } else if(kind==1){
${leafPlace}
        } else {
${stonePlace}
        }
        // Path stones thin out one by one, so no line shows where they end.
        float last=kind>=3?mix(.3,.76,fract(pick*37.+seat.w*11.)):.72;
        size*=1.-smoothstep(last,last+(kind>=3?.22:.26),away);
        if(kind!=2&&(!onBank(at)||zone.z<.12)) size=vec3(0.);
        // Moser's garden is sunk, and brings its own floor. At the height of the ground round it,
        // stones hung over its basin.
        if(moserFloor(at)) size=vec3(0.);
        vec3 objectNormal=normal/max(size,vec3(.0005));
        objectNormal.xz=spin*objectNormal.xz;
        objectNormal=normalize(objectNormal);
        // Pale ground all round lights the shaded side of so small a stone.
        if(kind>=3) objectNormal=normalize(mix(objectNormal,vec3(0.,1.,0.),.5));`,
        )
        .replace(
          '#include <begin_vertex>',
          `
        vec3 transformed=position*size;
        transformed.xz=spin*transformed.xz+at;
        transformed.y+=(kind!=2?vergeY(zone.x)+clichyFloor(at):.034+.028*step(.55,lying))+raised+size.y*.35;`,
        )
    s.fragmentShader =
      'varying vec3 looseColour;\n' +
      s.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.rgb=looseColour;')
  }
  return mat
}

// One kind of loose piece. Its tile is cut into `parts` by `parts` fields, and only the
// fields in view are drawn: most stones lie beside the visitor or behind the back.
// Presented as a LOD, so the eye's own selection updates it once a frame.
export class Scatter extends T.LOD {
  side: number
  parts: number
  absent: (x: number, z: number) => boolean
  frustum = new T.Frustum()
  clip = new T.Matrix4()
  ball = new T.Sphere()
  constructor(side: number, parts: number, absent: (x: number, z: number) => boolean) {
    super()
    this.side = side
    this.parts = parts
    this.absent = absent
  }
  update(camera: T.Camera) {
    const [x, y, z] = camera.matrixWorld.elements.slice(12, 15)
    // Nothing to place on the deck or in high flight.
    const none = y > 9 || this.absent(x, z)
    this.clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    this.frustum.setFromProjectionMatrix(this.clip, camera.coordinateSystem, camera.reversedDepth)
    for (const [k, field] of this.children.entries())
      field.visible = !none && fieldPlaces(k, this.parts, this.side, x, z).some((p) => this.shows(p))
  }
  shows([x, z]: readonly [number, number]) {
    this.ball.center.set(x, 0.05, z)
    this.ball.radius = (this.side / this.parts) * Math.SQRT1_2 + 0.15
    return this.frustum.intersectsSphere(this.ball)
  }
}

// Where the middle of field k lies for a visitor at x and z. The tile wraps half a side
// away, so a field on that line lies on both sides of it. The shader has nothing left to
// draw beyond half a side, in any direction.
export function fieldPlaces(k: number, parts: number, side: number, x: number, z: number) {
  const wide = side / parts
  const along = (n: number, eye: number) => {
    const from = (n + 0.5) * wide - eye + side / 2,
      d = from - Math.floor(from / side) * side - side / 2
    return Math.abs(d) > (side - wide) / 2 ? [d, d - Math.sign(d) * side] : [d]
  }
  const short = (d: number) => Math.max(0, Math.abs(d) - wide / 2)
  return along(k % parts, x).flatMap((dx) =>
    along(Math.floor(k / parts), z)
      .filter((dz) => Math.hypot(short(dx), short(dz)) < side / 2)
      .map((dz) => [x + dx, z + dz] as const),
  )
}

// Metres a side of the tile of each kind.
const sides = [13, 30, 26, 15, 30]
function add(
  scene: T.Scene,
  name: string,
  [shape, count, seed]: [shape: T.BufferGeometry, count: number, seed: number],
  mat: T.Material,
  side: number,
  parts: number,
  layer: number,
  absent = (x: number, z: number) => Math.abs(x) < 24 && Math.abs(z) < 58,
) {
  const all = new Scatter(side, parts, absent)
  all.name = name
  all.layers.set(layer)
  for (const g of scatter(shape, count, seed, parts)) {
    const mesh = new T.Mesh(g, mat)
    mesh.name = name
    mesh.frustumCulled = false
    mesh.receiveShadow = true
    mesh.layers.set(layer)
    all.add(mesh)
  }
  scene.add(all)
}

// 'broken' leaves a crushed stone with uneven sides instead of a water-worn one.
function pebble(broken = 0) {
  const g = new T.IcosahedronGeometry(1, 0)
  // Share the twelve corners for a smooth, water-worn stone.
  const p = g.getAttribute('position')
  const seen = new Map<string, number>()
  const points: number[] = [],
    index: number[] = []
  for (let i = 0; i < p.count; i++) {
    const key = [p.getX(i), p.getY(i), p.getZ(i)].map((n) => n.toFixed(3)).join()
    if (!seen.has(key)) {
      const k = seen.size
      const r = 0.84 + 0.3 * Math.abs(Math.sin(k * 5.3)) + broken * Math.sin(k * 9.1 + 1)
      seen.set(key, k)
      points.push(p.getX(i) * r, p.getY(i) * r, p.getZ(i) * r)
    }
    index.push(seen.get(key)!)
  }
  const out = new T.BufferGeometry()
  out.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  out.setIndex(index)
  out.computeVertexNormals()
  return out
}

// A crushed stone of eight faces, for the coarse grit that is seen from some way off.
function chip() {
  const g = new T.OctahedronGeometry(1, 0)
  const p = g.getAttribute('position')
  g.setIndex(Array.from({ length: p.count }, (_, i) => i))
  for (const name of Object.keys(g.attributes))
    if (name !== 'position' && name !== 'normal') g.deleteAttribute(name)
  return g
}

// A blade folded along the midrib, with a curled tip and a short stalk.
function leaf() {
  const points: number[] = [],
    index: number[] = []
  const rows = [
    [-0.72, 0.02],
    [-0.5, 0.05],
    [-0.3, 0.36],
    [0.02, 0.43],
    [0.33, 0.25],
    [0.6, 0.01],
  ]
  for (const [z, w] of rows) {
    const lift = 0.5 * (z + 0.1) ** 2
    points.push(-w, lift + w * 0.52, z, 0, lift, z, w, lift + w * 0.38, z)
  }
  for (let i = 0; i + 1 < rows.length; i++)
    for (const k of [0, 1]) {
      const a = 3 * i + k
      index.push(a, a + 3, a + 1, a + 1, a + 3, a + 4)
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

type Tree = { x: number; z: number; height: number }
// One texel per two metres. Leaves drift a little beyond the crown.
function litterMap(trees: Tree[]) {
  const size = 512
  const data = new Uint8Array(size * size)
  for (const { x, z, height } of trees) {
    const r = height * 0.42
    for (let j = Math.floor((z - r + 512) / 2); j <= (z + r + 512) / 2; j++)
      for (let i = Math.floor((x - r + 512) / 2); i <= (x + r + 512) / 2; i++) {
        if (i < 0 || j < 0 || i >= size || j >= size) continue
        const d = Math.hypot(i * 2 + 1 - 512 - x, j * 2 + 1 - 512 - z) / r
        const k = j * size + i
        data[k] = Math.min(255, data[k] + 170 * Math.max(0, 1 - d * d))
      }
  }
  const map = new T.DataTexture(data, size, size, T.RedFormat)
  map.minFilter = map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

export function looseGround(scene: T.Scene, maps: GroundTextures, trees: Tree[], layer: number) {
  const litter = litterMap(trees)
  add(scene, 'Loose gravel', [pebble(), 7000, 19250428], finish(maps, litter, 0), sides[0], 3, layer)
  add(
    scene,
    'Path gravel',
    [pebble(0.3), 34000, 19250606],
    finish(maps, litter, 3),
    sides[3],
    6,
    layer,
    (x, z) => !onGravel(x, z) && !(worn && nearVille(x, z, 8)),
  )
  if (worn)
    add(
      scene,
      'Court gravel',
      [chip(), 150000, 19250607],
      finish(maps, litter, 4),
      sides[4],
      8,
      layer,
      (x, z) => !nearVille(x, z, 15),
    )
  if (!trees.length) return
  add(scene, 'Leaf litter', [leaf(), 3600, 19250704], finish(maps, litter, 1), sides[1], 1, layer)
  if (!groundPicture.value) return
  // Beyond the plan of the site the city's ground lies level.
  add(
    scene,
    'Garden litter',
    [leaf(), 3600, 19251012],
    finish(maps, litter, 2),
    sides[2],
    1,
    layer,
    (x, z) => !inGardens(x, z, 20),
  )
}
