// The marble of the Jardin des Nymphéas: red-brown stone laced with crisp pale
// veins that run level. A45501S shows one arch square on, so its veins are the
// real ones, traced by tools/sevres_marble.py. The same tool lays a sheet of like
// veins for every other face: broad flat shells with a bright skin and a grey middle. The arches and the low wall are
// two thin slabs with a dark sunk channel between them (A45492, A45583S).
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { scanGLSL } from '../../renderer/scans.ts'
import { basin } from './sevresSites.ts'

// Two panels of 1760 by 1200 pixels at 2 mm: the traced face over a sheet of
// the same stone that repeats.
const wide = 3.52,
  high = 4.8,
  panel = 2.48
// A45501S comes out 2 % smaller than the mean of the five arches that three
// photographs show, so everything read there grows by that much.
const size = 1.02
// Half width and top of each step.
const steps: [number, number][] = (
  [
    [1.64, 0.77],
    [1.555, 1.07],
    [1.47, 1.385],
    [1.34, 1.675],
    [1.16, 1.94],
    [0.93, 2.17],
    [0.67, 2.325],
    [0.41, 2.43],
  ] as const
).map(([w, y]) => [w * size, y * size])
export const archTop = steps[7][1]
const { open, ring } = basin
const spring = archTop - 0.13 * size - open
// The kerb hides it from the road. Inside, the marble goes down to the garden's floor.
const foot = basin.floor
// Thickness of a slab, and how far the channel lies below its edge.
const slab = 0.045,
  sunk = 0.045
const wall = { top: 0.44, thick: 0.24 }
// Slabs of the low wall, counted in A45492 and A45583S.
const pitch = 0.264

// What each corner carries: what it is, then metres across and up.
const marble = 0,
  honed = 1,
  glaze = 2,
  bead = 3,
  coursed = 4,
  cast = 5,
  rim = 6,
  float = 7
type P = [number, number, number]
class Cut {
  at: number[] = []
  facing: number[] = []
  chart: number[] = []
  cut: number[] = []
  index: number[] = []
  add(p: P, n: P, uv: [number, number], kind: number, x: number, y: number) {
    this.at.push(...p)
    this.facing.push(...n)
    this.chart.push(...uv)
    this.cut.push(kind, x, y)
    return this.at.length / 3 - 1
  }
  // A band between two rows of corners, wound to face along its normals.
  band(a: number, b: number, count: number) {
    for (let i = 0; i + 1 < count; i++) this.quad(a + i, a + i + 1, b + i + 1, b + i)
  }
  quad(a: number, b: number, c: number, d: number) {
    this.tri(a, b, c)
    this.tri(a, c, d)
  }
  tri(a: number, b: number, c: number) {
    const p = (i: number) => new T.Vector3().fromArray(this.at, 3 * i)
    const n = p(b)
      .sub(p(a))
      .cross(p(c).sub(p(a)))
    if (n.lengthSq() < 1e-14) return
    const way = new T.Vector3()
    for (const i of [a, b, c]) way.add(new T.Vector3().fromArray(this.facing, 3 * i))
    if (n.dot(way) < 0) this.index.push(a, c, b)
    else this.index.push(a, b, c)
  }
  done() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.at, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(this.facing, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(this.chart, 2))
    g.setAttribute('cut', new T.Float32BufferAttribute(this.cut, 3))
    g.setIndex(this.index)
    g.name = 'Sèvres marble'
    return g
  }
}
// The stepped outline from the right foot over the top to the left foot, drawn
// in by `inset`. The outer corners are rounded, the inner ones square.
function outline(inset: number, round: number) {
  const right: { p: [number, number]; n: [number, number]; s: number }[] = []
  const put = (x: number, y: number, a: number, b: number) => {
    const last = right.at(-1)?.p ?? [x, y]
    const s = (right.at(-1)?.s ?? 0) + Math.hypot(x - last[0], y - last[1])
    right.push({ p: [x, y], n: [a, b], s })
  }
  put(steps[0][0] - inset, foot, 1, 0)
  steps.forEach(([half, top], i) => {
    const x = half - inset - round,
      y = top - inset - round
    for (let k = 0; k <= 6; k++) {
      const a = (k / 6) * (Math.PI / 2)
      put(x + round * Math.cos(a), y + round * Math.sin(a), Math.cos(a), Math.sin(a))
    }
    const next = steps[i + 1]
    if (!next) return
    put(next[0] - inset, top - inset, 0, 1)
    put(next[0] - inset, top - inset, 1, 0)
  })
  const end = right.at(-1)!
  const left = [...right].reverse().map(({ p: [x, y], n: [a, b], s }) => ({
    p: [-x, y] as [number, number],
    n: [-a, b] as [number, number],
    s: 2 * end.s + 2 * end.p[0] - s,
  }))
  return [...right, ...left]
}
// The opening from the left foot over the crown to the right foot.
function opening(r: number, sides = 56) {
  const line: { p: [number, number]; n: [number, number]; s: number }[] = []
  line.push({ p: [-r, foot], n: [1, 0], s: 0 })
  for (let k = 0; k <= sides; k++) {
    const a = Math.PI * (1 - k / sides)
    line.push({
      p: [r * Math.cos(a), spring + r * Math.sin(a)],
      n: [-Math.cos(a), -Math.sin(a)],
      s: spring - foot + (Math.PI - a) * r,
    })
  }
  line.push({ p: [r, foot], n: [-1, 0], s: 2 * (spring - foot) + Math.PI * r })
  return line
}

// `which` is the corner of the garden. The first is the arch of A45501S.
export function marbleArch(which: number) {
  const c = new Cut()
  const half = basin.thick / 2,
    ease = 0.003
  const edge = outline(0, 0.022),
    face = outline(ease, 0.019),
    bed = outline(sunk, 0.03)
  const mouth = opening(open),
    lip = opening(open + ease)
  for (const side of [1, -1]) {
    // The face, then its eased edge, the edge itself and the cheek inside.
    const traced = which === 0 && side > 0
    const uv = (x: number, y: number): [number, number] => {
      if (traced) return [x / size / wide + 0.5, 1 - (panel - y / size) / high]
      // Three other cuts of the sheet, turned so that no two faces agree.
      const flip = which % 2 ? -1 : 1
      return [(flip * side * x) / wide + 0.37 * which + (side > 0 ? 0.05 : 0.55), (y - 0.1) / high]
    }
    const ringOf = [...face.map((e) => e.p), ...lip.map((e) => e.p)].filter(
      (p, i, all) => !i || Math.hypot(p[0] - all[i - 1][0], p[1] - all[i - 1][1]) > 1e-6,
    )
    const base = ringOf.map(([x, y]) => c.add([x, y, side * half], [0, 0, side], uv(x, y), marble, x, y))
    for (const [i, j, k] of T.ShapeUtils.triangulateShape(
      ringOf.map(([x, y]) => new T.Vector2(x, y)),
      [],
    ))
      c.tri(base[i], base[j], base[k])
    for (const [near, far, lean] of [
      [face, edge, 0.7],
      [lip, mouth, 0.7],
    ] as const) {
      const row = (of: typeof near, z: number) =>
        of.map(({ p: [x, y], n: [a, b], s }) =>
          c.add([x, y, z], [a * lean, b * lean, side * lean], [s / wide, 0.2 + z / high], honed, s, z),
        )[0]
      c.band(row(near, side * half), row(far, side * (half - ease)), near.length)
    }
    const strip = (of: typeof edge, z: number, n: P | undefined, kind: number) =>
      of.map(({ p: [x, y], n: [a, b], s }) =>
        c.add(
          [x, y, z],
          n ?? [a, b, 0],
          [s / wide + 0.29 * which, 0.3 + (n ? 0.012 : 0) + z / high],
          kind,
          20,
          1,
        ),
      )[0]
    const inner = side * (half - slab)
    c.band(
      strip(edge, side * (half - ease), undefined, coursed),
      strip(edge, inner, undefined, coursed),
      edge.length,
    )
    c.band(
      strip(edge, inner, [0, 0, -side], coursed),
      strip(bed, inner, [0, 0, -side], coursed),
      edge.length,
    )
  }
  const across = (of: typeof edge, z: number, kind: number) =>
    of.map(({ p: [x, y], n: [a, b], s }) =>
      c.add([x, y, z], [a, b, 0], [s / wide, 0.3 + z / high], kind, s, z),
    )[0]
  const channel = half - slab,
    reveal = half - ease
  c.band(across(bed, channel, glaze), across(bed, -channel, glaze), bed.length)
  c.band(across(mouth, reveal, honed), across(mouth, -reveal, honed), mouth.length)
  // Strings of glass beads hang over every step in three loops, one within
  // the other. A45492, right arch.
  const drop = (x: number, y: number, z: number, n: P) => {
    const up = new T.Vector3(...n),
      a = new T.Vector3(0, 0, 1),
      b = up.clone().cross(a),
      r = 0.0068
    const tip = c.add([x + r * n[0], y + r * n[1], z], n, [0, 0], bead, 0, 0)
    const rim = [0, 1, 2, 3, 4, 5].map((k) => {
      const t = (k * Math.PI) / 3
      const w = a.clone().multiplyScalar(Math.cos(t)).addScaledVector(b, Math.sin(t))
      const m = w.clone().multiplyScalar(0.85).addScaledVector(up, 0.5)
      return c.add([x + r * w.x, y + r * w.y, z + r * w.z], [m.x, m.y, m.z], [0, 0], bead, 0, 0)
    })
    rim.forEach((k, i) => c.tri(tip, k, rim[(i + 1) % 6]))
  }
  steps.forEach(([w, top], i) => {
    const low = i ? steps[i - 1][1] : 0.2,
      fall = top - low
    const tread = w - (steps[i + 1]?.[0] ?? 0.24)
    for (const s of [1, -1])
      [
        [0.096, 0.88],
        [0.062, 0.66],
        [0.028, 0.42],
      ].forEach(([reach, deep], loop) => {
        const straight = Math.max(0.02, fall * deep - reach)
        const run = straight + (Math.PI / 2) * reach
        const gap = 0.0265
        for (let d = gap * (0.4 + 0.2 * loop); d < run; d += gap)
          for (const m of [1, -1]) {
            const bend = Math.max(0, d - straight) / reach
            const z = m * reach * Math.cos(bend),
              y = top - sunk - 0.03 - Math.min(d, straight) - reach * Math.sin(bend)
            if (y > low - sunk + 0.012) drop(s * (w - sunk), y, z, [s, 0, 0])
          }
        // The strings start further back, on the tread.
        for (let d = 0.02 + 0.007 * loop; d < tread - 0.012; d += gap)
          for (const m of [1, -1]) drop(s * (w - sunk - 0.03 - d), top - sunk, m * reach, [0, 1, 0])
      })
  })
  return c.done()
}

// One quarter of the low ring between two arches, bent round the pool. `half`
// is half its angle.
export function marbleWall(half: number, which: number) {
  const c = new Cut()
  const ease = 0.003,
    { top, thick } = wall
  const sides = Math.ceil((2 * half) / (Math.PI / 90))
  // Radius, height, outward and upward parts of the normal, and the material.
  const band = (
    r0: number,
    y0: number,
    r1: number,
    y1: number,
    n: [number, number],
    kind: number,
    shift = 0,
  ) => {
    const row = (r: number, y: number) => {
      let first = -1
      for (let i = 0; i <= sides; i++) {
        const a = (2 * i * half) / sides - half
        const s = a * r
        const k = c.add(
          [-r * Math.sin(a), y, r * Math.cos(a)],
          [-n[0] * Math.sin(a), n[1], n[0] * Math.cos(a)],
          [
            s / wide + shift,
            (y - 0.1 + (n[0] ? 0 : r - ring) + 0.42 * ((which + (r > ring ? 2 : 0)) % 4)) / high,
          ],
          kind,
          a * ring + 20,
          y,
        )
        if (first < 0) first = k
      }
      return first
    }
    c.band(row(r0, y0), row(r1, y1), sides + 1)
  }
  for (const side of [1, -1]) {
    const r = ring + (side * thick) / 2,
      q = r - side * slab
    band(r, foot, r, top - ease, [side, 0], coursed, 0.23 * which + (side > 0 ? 0 : 0.5))
    band(r, top - ease, r - side * ease, top, [0.7 * side, 0.7], honed)
    band(r - side * ease, top, q, top, [0, 1], honed)
    band(q, top, q, top - 0.03, [-side, 0], honed)
  }
  band(ring + thick / 2 - slab, top - 0.03, ring - thick / 2 + slab, top - 0.03, [0, 1], glaze)
  return c.done()
}

// Heights of the level joints, in metres.
const levels = steps.slice(1, -1).map(([, y]) => y.toFixed(4))
export function sevresMarble(veins: T.Texture, scans: T.Texture) {
  veins.colorSpace = T.NoColorSpace
  veins.wrapS = T.RepeatWrapping
  veins.anisotropy = 8
  const m = new T.MeshStandardMaterial({ roughness: 0.42 })
  m.name = 'Sèvres marble'
  // The mean of the red stone and its veins, for the light bake.
  m.userData.albedo = [0.3, 0.23, 0.19]
  m.customProgramCacheKey = () => 'sevres-marble'
  m.onBeforeCompile = (s) => {
    s.uniforms.marbleVeins = { value: veins }
    s.uniforms.stoneScans = { value: scans }
    s.vertexShader =
      'attribute vec3 cut;\nvarying vec3 vCut;\nvarying vec2 vChart;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vCut=cut; vChart=uv;`,
      )
    s.fragmentShader =
      `varying vec3 vCut;
      varying vec2 vChart;
      uniform sampler2D marbleVeins,stoneScans;
      ${scanGLSL}
      float marbleDice(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
      float marbleNoise(vec2 p){
        vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(marbleDice(i),marbleDice(i+vec2(1,0)),f.x),mix(marbleDice(i+vec2(0,1)),marbleDice(i+1.),f.x),f.y);
      }
      // A line of a given width at zero, thinning to its share of a pixel.
      float marbleLine(float d,float w,float px){return clamp((.5*(w+px)-abs(d))/px,0.,1.)*min(1.,w/px);}
      ` +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          float marbleRough=.42,marbleDent=0.;
          {
            vec2 q=vChart*vec2(${wide},${high.toFixed(1)});
            float px=max(length(fwidth(q))*.7,1e-5);
            vec2 traced=vChart;
            if(vCut.x<.5){
              // The tracing stops a few centimetres inside each edge. Stretch
              // it a little there, so that the veins run off the sawn edge.
              float x_=abs(vCut.y),side=${steps[steps.length - 1][0].toFixed(4)},head=${steps[0][1].toFixed(4)};
              ${[...steps]
                .reverse()
                .map(([w, y]) => `if(vCut.z<${y.toFixed(4)}) side=${w.toFixed(4)};`)
                .join(' ')}
              ${steps.map(([w, y]) => `if(x_<${w.toFixed(4)}) head=${y.toFixed(4)};`).join(' ')}
              float bore=(vCut.z<${spring.toFixed(4)}?x_:length(vec2(x_,vCut.z-${spring.toFixed(4)})))-${open.toFixed(4)};
              traced-=vec2(sign(vCut.y)*(.055*exp(-max(0.,side-x_)*9.)-.055*exp(-max(0.,bore)*9.)),.05*exp(-max(0.,head-vCut.z)*9.))/vec2(${wide},${high.toFixed(1)});
            }
            bool low=vCut.x>3.5&&vCut.x<4.5&&vCut.z<.99,red=vCut.x<.5||(vCut.x>3.5&&vCut.x<4.5);
            // Every slab is sawn from another part of the block.
            float own=0.;
            if(vCut.x<.5){ ${levels.map((y) => `own+=step(${y},vCut.z);`).join(' ')} own=2.*own+step(0.,vCut.y)+1.; }
            else if(red) own=17.+floor(vCut.y/${pitch});
            vec2 chance=vec2(marbleDice(vec2(own,3.)),marbleDice(vec2(own,8.)));
            // The sheet fills the lower half of the picture.
            float finer=low?1.25:1.;
            if(low) traced=traced*finer+vec2(chance.x,chance.y*.25/${high.toFixed(1)});
            vec3 t=textureGrad(marbleVeins,traced,dFdx(vChart)*finer,dFdy(vChart)*finer).rgb;
            float close=1.-smoothstep(.0015,.008,px),mid=1.-smoothstep(.006,.05,px);
            // Clouds of the plate over a scan of real red marble, which brings the
            // flecks, threads and shell fragments that no plate can show.
            float cloud=(t.g*255.-128.)/300.;
            float soft=marbleNoise(q*vec2(9.,16.)+4.)-.5,grit=marbleNoise(q*vec2(46.,80.))-.5,dust=marbleNoise(q*vec2(230.,330.)+9.)-.5;
            bool pale=vCut.x>4.5&&vCut.x<5.5;
            vec2 at=pale?q*.72:(own>0.?(q.yx*vec2(1.,-1.)*1.05+chance):q*.9);
            vec4 scan=scanStone(stoneScans,at,dFdx(q)*.9,dFdy(q)*.9)*2.;
            float fleck=smoothstep(1.05,2.6,scan.r);
            // Up close the plate's ground is brown, with clouds of violet grey and
            // rust a hand wide, broken into fragments.
            float ash=marbleNoise(q*vec2(8.,13.)+chance*9.)*.55+marbleNoise(q*vec2(23.,34.)+3.)*.3+marbleNoise(q*vec2(71.,90.)+7.)*.15;
            float rust=marbleNoise(q*vec2(12.,17.)+31.+chance*5.)*.55+marbleNoise(q*vec2(38.,47.)+13.)*.3+marbleNoise(q*vec2(97.,120.))*.15;
            vec3 stone=mix(vec3(.265,.185,.145),vec3(.315,.250,.210),smoothstep(.46,.66,ash+.5*cloud));
            stone=mix(stone,vec3(.345,.215,.145),.55*smoothstep(.50,.68,rust));
            stone*=mix(1.,.25+.75*scan.r,low?.35:.9)*(1.+.8*cloud)*(low?.95+.10*chance.x:.88+.24*chance.x)*(1.+.4*mid*grit);
            stone=mix(stone,vec3(.50,.42,.35),(low?.0:.25)*fleck);
            if(red){
              // Metres to the edge of the nearest traced vein, made ragged.
              float d=(t.r*255.-128.)/12.*(low?.0016:.002)-.0001+mid*.0050*(marbleNoise(q*vec2(60.,85.)+17.)-.5)+close*.0026*(marbleNoise(q*vec2(150.,240.))-.5+.6*dust);
              float edge=max(px*.7,.00025);
              // Too far off for an edge, the picture of the veins takes over.
              // Thin parts let the red through; the middle of a wide one is milky.
              float vein=mix(smoothstep(-edge,edge,d)*(.86+.14*t.b),t.b,smoothstep(.001,.0028,px));
              vec3 calcite=vec3(.98,.88,.72)*(.72+.5*marbleNoise(q*vec2(7.,11.)+chance*20.))*(1.+close*.35*dust+.30*grit+.25*soft)*mix(1.,.6+.4*min(scan.r,1.6),.5);
              // Each vein has a dark outline and a bright cream skin. About half
              // of them are solid, the others have a greyer heart where crystals of spar let the dark through (A45501S).
              float heart=smoothstep(.0028,.0058,d+.007*grit)*smoothstep(.42,.62,marbleNoise(q*vec2(6.,17.)+51.)+.35*grit);
              calcite=mix(calcite,mix(vec3(.54,.47,.37),vec3(.37,.29,.22),marbleNoise(q*vec2(19.,31.)+70.))*(1.+.7*close*dust+.6*grit),(low?.45:.85)*mid*heart);
              stone*=1.-.5*mid*exp(-max(0.,-d)*260.);
              if(low){
                // The low wall is greyer and quieter, and some slabs have hardly a vein (A45492).
                stone=mix(stone,vec3(dot(stone,vec3(.3,.5,.2)))*vec3(1.03,.96,.90),.35);
                calcite=mix(calcite*vec3(.66,.70,.78),stone,.3*smoothstep(.45,.95,chance.y+.5*soft));
              }
              stone=mix(stone,calcite,vein);
              marbleDent=-.0004*vein+close*.00012*(scan.r-1.);
              // Polished once, dulled by a summer outdoors.
              marbleRough=mix(.17,.27,vein)+.16*smoothstep(.8,1.3,marbleNoise(q*vec2(3.,2.))*1.6);
              float joint;
              if(vCut.x>3.5) joint=marbleLine((abs(fract(vCut.y/${pitch})-.5)-.5)*${pitch},.002,px)*step(vCut.z,.99);
              else{
                // The blocks lie on one another, joined level with each step.
                joint=0.;
                ${levels.map((y) => `joint=max(joint,marbleLine(vCut.z-${y},.0025,px));`).join(' ')}
              }
              stone*=1.-(low?.25:.45)*joint; marbleDent-=.0008*joint;
              // Splashes and dust near the paving.
              stone=mix(stone,vec3(.24,.19,.145),.2*(1.-smoothstep(.17,.17+.16*(.6+marbleNoise(q*vec2(14.,6.))),vCut.z)));
              stone*=1.-.35*exp(-max(0.,vCut.z-.2)*70.)*step(.15,vCut.z);
            }else if(vCut.x<1.5){
              // Sawn edges and the smooth lining, paler, with the saw's streaks.
              vec2 r=vCut.yz;
              vec4 sawn=scanStone(stoneScans,r*vec2(.16,.95)+.37,dFdx(r)*vec2(.16,.95),dFdy(r)*vec2(.16,.95))*2.;
              stone=vec3(.63,.53,.41)*mix(1.,sawn.g,.22)*mix(1.,sawn.a,.2)*mix(1.,scan.g,.4)*(1.+.35*soft+.3*mid*grit);
              // Rust in patches a hand wide (A45501S, A45583S).
              stone=mix(stone,vec3(.42,.255,.15),.5*smoothstep(.54,.74,rust));
              marbleDent=mid*.0002*(sawn.b-1.);
              marbleRough=.46;
            }else if(vCut.x<2.5){
              // The channel: dark brown glaze, crazed and uneven.
              stone=vec3(.066,.056,.043)*(1.+.9*soft+.5*grit*mid);
              marbleRough=.24+.16*soft; marbleDent=.0012*soft;
            }else if(vCut.x>6.5){
              // Black float with a grid of glass dots, white on top.
              vec2 g=(fract(vCut.yz/.028)-.5)*.028;
              float dot_=1.-smoothstep(.0078-px,.0078+px,length(g));
              stone=vCut.z>8.?vec3(.62,.58,.50)*(1.+.3*soft):mix(vec3(.022,.020,.022),vec3(.66,.63,.55),dot_);
              marbleRough=.22;
            }else if(vCut.x>5.5){
              float k=floor(vCut.y),f=(fract(vCut.y)-.5)*${((2 * Math.PI * (basin.pool + 0.24)) / 60).toFixed(4)},a=abs(f),v=vCut.z;
              float own=marbleDice(vec2(k,3.));
              stone=vec3(.60,.50,.385)*(.86+.24*own)*(1.+.25*soft+.45*grit*mid+.25*close*dust);
              // Porous beds of the buff stone.
              stone*=1.-.3*mid*smoothstep(.1,.35,marbleNoise(vec2(f*24.+k*7.,v*90.+k))-.5);
              vec2 tile=vec2((a-.066)/.0115,v/.0115);
              float band=smoothstep(.066-px*.5,.066+px*.5,a)*(1.-smoothstep(.1-px*.5,.1+px*.5,a));
              vec3 chip=mix(vec3(.42,.20,.12),vec3(.60,.52,.40),step(.5,fract(.5*(floor(tile.x)+floor(tile.y)))));
              vec2 e=abs(fract(tile)-.5);
              chip*=1.-.5*close*smoothstep(.38,.48,max(e.x,e.y));
              stone=mix(stone,mix(vec3(.50,.36,.26),chip,1.-smoothstep(.002,.006,px)),band);
              // Blue-black marble. One in three is plain.
              vec2 w=vec2(f,v)*vec2(15.,11.)+own*40.; w+=1.5*(vec2(marbleNoise(w*.7),marbleNoise(w*.7+9.))-.5);
              float vein=smoothstep(.055,.0,abs(marbleNoise(w)-.5)*(1.+marbleNoise(w*2.+3.)))+smoothstep(.70,.80,marbleNoise(w*.8+21.));
              vec3 night=mix(vec3(.021,.021,.025)*(1.+1.2*soft),vec3(.60,.59,.56),clamp(vein,0.,1.)*step(.1,own));
              stone=mix(night,stone,smoothstep(.066-px*.5,.066+px*.5,a));
              stone*=1.-.5*max(marbleLine(a-.066,.0025,px),marbleLine(a-.1,.002,px));
              marbleRough=mix(.25,.55,step(.066,a));
            }else if(vCut.x>4.5){
              // Cast stone in pieces of about a metre, after A45583S: scanned grit
              // and pores in a pale paste, a tone for each piece, open joints.
              bool tread=vCut.y>0.;
              float R=abs(vCut.y),far=tread?length(q):R,turn=tread?atan(q.x,q.y):(q.x-40.)/R;
              float n=floor(6.2832*R/.95+.5),piece=turn*n/6.2832;
              float border=tread?smoothstep(-.5*px,.5*px,far-R+.42):1.;
              vec2 id=border>.5?vec2(floor(piece),R*7.):floor(q/.62+.13)+40.;
              float gap=border>.5?abs(fract(piece+.5)-.5)*6.2832/n*far:min(abs(fract(q.x/.62+.63)-.5),abs(fract(q.y/.62+.63)-.5))*.62;
              float ring=tread?abs(far-R+.42):9.;
              float joint=max(marbleLine(gap,mix(.0018,.0055,smoothstep(.4,.7,scan.a+.3*(scan.g-.8)-.3)),px),marbleLine(ring,.004,px));
              float tone=marbleDice(id+2.),tint=marbleDice(id+11.);
              stone=mix(vec3(.60,.55,.465),vec3(.60,.538,.445),tint)*(.92+.11*tone);
              stone*=mix(1.,scan.g,.62)*mix(1.,texture2D(stoneScans,q*.23+.3).a*2.,.75);
              // Chips along the edge, and grime where a riser meets the ground.
              float rim=tread?R-far:0.;
              float up=vCut.z;
              float worn=marbleNoise(vec2(turn*R*11.,3.+R))*.6+marbleNoise(vec2(turn*R*47.,9.))*.4;
              float chip=tread?1.-smoothstep(.0,.004+.022*smoothstep(.55,.85,worn),rim-.006):0.;
              stone*=1.-.22*chip;
              float dirt=tread?0.:exp(-up*(16.+30.*worn))+.35*smoothstep(.45,.8,marbleNoise(vec2(turn*R*4.,up*1.5)))*(.4+.6*up/.2);
              // Soles leave the middle of a step greyer than its rim.
              if(tread) dirt+=.42*smoothstep(R,R*.45,far)*(.35+marbleNoise(q*3.1));
              stone*=mix(vec3(1.),vec3(.47,.44,.40),clamp(dirt,0.,1.));
              stone*=1.-.5*joint;
              marbleRough=.82; marbleDent=mid*.0011*(scan.b-1.)-.0025*joint-.002*chip;
            }else{
              stone=vec3(.74,.66,.47); marbleRough=.12;
            }
            diffuseColor.rgb=stone;
          }`,
        )
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=marbleRough;')
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
          {
            vec3 dpx=dFdx(-vViewPosition),dpy=dFdy(-vViewPosition);
            vec3 r1=cross(dpy,normal),r2=cross(normal,dpx);
            float det=dot(dpx,r1);
            vec3 g=sign(det)*(dFdx(marbleDent)*r1+dFdy(marbleDent)*r2);
            normal=normalize(max(abs(det),1e-12)*normal-g);
          }`,
        )
  }
  return m
}

// The rim of the pool: buff blocks, dark marble with white veins between them,
// and a narrow band of mosaic at every joint. A45501S.
export function poolRim(pool: number) {
  const c = new Cut()
  const profile: [number, number][] = [
    [pool + 0.24, 0],
    [pool + 0.24, 0.092],
    [pool + 0.232, 0.1],
    [pool - 0.062, 0.1],
    [pool - 0.07, 0.092],
    [pool - 0.07, 0],
  ]
  const sides = 180
  let across = 0
  for (let k = 1; k < profile.length; k++) {
    const [r0, y0] = profile[k - 1],
      [r1, y1] = profile[k]
    const size = Math.hypot(r1 - r0, y1 - y0),
      up = (r0 - r1) / size,
      out = (y1 - y0) / size
    const row = (r: number, y: number, v: number) => {
      const first = c.at.length / 3
      for (let i = 0; i <= sides; i++) {
        const a = (i / sides) * 2 * Math.PI
        c.add(
          [r * Math.sin(a), y, r * Math.cos(a)],
          [out * Math.sin(a), up, out * Math.cos(a)],
          [(a * (pool + 0.24)) / wide, v / high],
          rim,
          (i / sides) * 60,
          v,
        )
      }
      return first
    }
    c.band(row(r0, y0, across), row(r1, y1, across + size), sides + 1)
    across += size
  }
  return c.done()
}

// A dark rounded float set with glass dots.
export function dottedFloat() {
  const g = new RoundedBoxGeometry(0.18, 0.2, 0.18, 3, 0.03)
  const p = g.attributes.position,
    n = g.attributes.normal
  const cut = new Float32Array(p.count * 3)
  for (let i = 0; i < p.count; i++) {
    const side = Math.abs(n.getX(i)) > 0.7 ? p.getZ(i) : p.getX(i)
    cut.set([float, side, Math.abs(n.getY(i)) > 0.7 ? 9 : p.getY(i)], 3 * i)
  }
  g.setAttribute('cut', new T.BufferAttribute(cut, 3))
  // The shader reads metres from the chart.
  const uv = new Float32Array(p.count * 2)
  for (let i = 0; i < p.count; i++) uv.set([cut[3 * i + 1] / wide, p.getY(i) / high], 2 * i)
  g.setAttribute('uv', new T.BufferAttribute(uv, 2))
  if (!g.index) g.setIndex([...Array(p.count).keys()])
  g.clearGroups()
  g.name = 'Sèvres marble'
  return g
}

// The square block that ends a step, of the same stone.
export function castBlock(w: number, h: number, d: number) {
  const g = new RoundedBoxGeometry(w, h, d, 2, 0.008)
  const p = g.attributes.position,
    n = g.attributes.normal,
    cut = new Float32Array(p.count * 3),
    uv = new Float32Array(p.count * 2)
  for (let i = 0; i < p.count; i++) {
    const flat = Math.abs(n.getY(i)) > 0.7,
      up = p.getY(i) + h / 2
    // A radius of two metres keeps every joint off so small a piece.
    cut.set([cast, flat ? 2 : -2, up], 3 * i)
    uv.set(
      flat
        ? [(p.getX(i) + 0.4) / wide, (p.getZ(i) + 0.4) / high]
        : [(40.48 + (Math.abs(n.getX(i)) > 0.7 ? p.getZ(i) : p.getX(i))) / wide, up / high],
      2 * i,
    )
  }
  g.setAttribute('cut', new T.BufferAttribute(cut, 3))
  g.setAttribute('uv', new T.BufferAttribute(uv, 2))
  if (!g.index) g.setIndex([...Array(p.count).keys()])
  g.clearGroups()
  g.name = 'Sèvres marble'
  return g.translate(0, h / 2, 0)
}

// Kerbs and steps of smooth pale cast stone, turned round a centre. Every pair
// of the profile is a radius and a height, from the outer foot inwards.
export function castStep(profile: [number, number][], sides: number, from = 0, arc = 2 * Math.PI) {
  const c = new Cut()
  for (let k = 1; k < profile.length; k++) {
    const [r0, y0] = profile[k - 1],
      [r1, y1] = profile[k]
    const size = Math.hypot(r1 - r0, y1 - y0),
      up = (r0 - r1) / size,
      out = (y1 - y0) / size
    const flat = up > 0.9
    const row = (r: number, y: number) => {
      const first = c.at.length / 3
      for (let i = 0; i <= sides; i++) {
        const a = from + (i / sides) * arc
        const x = r * Math.sin(a),
          z = r * Math.cos(a)
        const [u, v] = flat ? [x, z] : [a * profile[0][0] + 40, y]
        c.add(
          [x, y, z],
          [out * Math.sin(a), up, out * Math.cos(a)],
          [u / wide, v / high],
          cast,
          flat ? profile[0][0] : -profile[0][0],
          y,
        )
      }
      return first
    }
    c.band(row(r0, y0), row(r1, y1), sides + 1)
  }
  return c.done()
}

// One slack chain of small links from jamb to jamb, as in A45501S.
export function thresholdChain() {
  const link = new T.TorusGeometry(0.0115, 0.0024, 5, 10).scale(1.45, 1, 1)
  const y = (t: number) => 0.98 - 0.4 * 4 * t * (1 - t)
  const parts: T.BufferGeometry[] = []
  const span = 2 * open,
    m = new T.Matrix4(),
    turn = new T.Quaternion(),
    unit = new T.Vector3(1, 1, 1)
  for (let t = 0, i = 0; t < 1; i++) {
    const lean = Math.atan2((y(t + 0.001) - y(t - 0.001)) / 0.002, span)
    turn.setFromEuler(new T.Euler(0.5 + (i % 2) * (Math.PI / 2), 0, lean, 'ZYX'))
    parts.push(
      link.clone().applyMatrix4(m.compose(new T.Vector3((t - 0.5) * span, y(t), 0), turn, unit)),
    )
    t += (0.0265 * Math.cos(lean)) / span
  }
  const g = mergeGeometries(parts)
  g.deleteAttribute('uv')
  return g
}
