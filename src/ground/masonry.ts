import * as T from 'three'
import { groundPars, hexTiling, layer } from './tiling.ts'
import type { GroundTextures } from './textures.ts'

// The ground scans, handed over once they have arrived.
export const scans: { maps?: GroundTextures } = {}

// Dressed stone underfoot: slabs, kerbstones and moulded edgings. Every stone
// is a separate piece, so the joints are real gaps. The shader reads the
// distance to the edges of its own stone and wears it there.
// `course` holds metres along the stone from its middle, its length and a
// number of its own. A plain slab leaves the length at zero and is measured
// from its instance.
export function flagstones() {
  const mat = new T.MeshStandardMaterial({ roughness: 0.86 })
  mat.name = 'Flagstones'
  // What the shader leaves of the paint, for the light bake.
  mat.userData.shade = 0.75
  mat.customProgramCacheKey = () => 'flagstones'
  mat.onBeforeCompile = (s) => {
    for (const [name, value] of Object.entries(scans.maps!)) s.uniforms[name] = { value }
    s.vertexShader =
      'attribute vec3 course; varying vec3 vStone, vHalf, vPaving, vStoneWay; varying float vWhich;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `vPaving=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
        vec3 span=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
        vStoneWay=normalize(mat3(instanceMatrix)*(normal/(span*span)));
        bool swept=course.y>0.;
        // A swept stone has no edge of its own across the profile.
        vStone=swept?vec3(course.x,0.,0.):position*span;
        vHalf=swept?vec3(course.y*.5,9.,9.):span*.5;
        vWhich=swept?course.z:fract(sin(dot(instanceMatrix[3].xz,vec2(12.99,78.23)))*437.58);
        #include <project_vertex>`,
      )
    s.fragmentShader =
      'varying vec3 vStone, vHalf, vPaving, vStoneWay; varying float vWhich;\n' +
      groundPars +
      hexTiling +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          float foot=max(length(fwidth(vPaving)),.0005);
          bool level=vStoneWay.y>.6;
          float along=abs(vStoneWay.x)>.7?vPaving.z:vPaving.x;
          vec2 st=level?vPaving.xz:vec2(along,vPaving.y);
          // The nearest edge, not counting the face itself. A swept stone only
          // has its two ends.
          vec3 room=vHalf-abs(vStone);
          bool swept=vHalf.y>8.;
          float edge=swept?room.x:max(min(room.x,room.y),min(max(room.x,room.y),room.z));
          // Each block came from its own bed of the quarry, so move the scan.
          Ground g=hexGround(st+vWhich*7.,dFdx(st),dFdy(st),${layer('granite')});
          vec4 slow=texture2D(wearMap,vPaving.xz*.083+vWhich), quick=texture2D(wearMap,st*.61+vWhich*3.);
          vec4 fine=texture2D(wearMap,st*2.7);
          vec3 rock=diffuseColor.rgb*(swept?.89+.12*vWhich:.76+.34*vWhich)*mix(vec3(1.),vec3(1.05,.99,.9),fract(vWhich*7.));
          rock*=mix(vec3(1.),g.colour/vec3(.45,.436,.402),.5);
          rock*=.7+.34*slow.b+.3*quick.b;
          // Worn arrises, with chips broken out of them.
          float ragged=edge-.012*smoothstep(.6,.85,quick.g)*fine.b-.003*fine.g;
          float chip=(1.-smoothstep(0.,.007+foot,ragged))*min(1.,.016/foot);
          // The joints of a moulding are hairlines (A47096S).
          if(swept) chip*=.55;
          rock*=1.-.55*chip;
          // Dirt creeps in from the joints.
          rock*=1.-(swept?.1:.3)*(1.-smoothstep(0.,.12,edge+.12*(quick.b-.5)));
          // One stone in four is cracked across. The crack wanders slowly and jumps a little:
          // read at full sharpness, the noise crossed itself and looked like scribbling.
          float crack=0.;
          if(level&&fract(vWhich*13.)>.66){
            vec2 q=vStone.xz; if(vHalf.z>vHalf.x) q=q.yx;
            float way=fract(vWhich*29.)-.5;
            float line=q.x-way*max(vHalf.x,vHalf.z)-way*1.6*q.y-.4*(textureLod(wearMap,vec2(q.y*.35,vWhich),5.).b-.5)-.035*(textureLod(wearMap,vec2(q.y*.35,vWhich),2.5).b-.5)-.004*(quick.g-.5);
            crack=(1.-smoothstep(.0015,.004+foot,abs(line)))*min(1.,.007/foot);
            rock*=1.-.6*crack;
          }
          if(level){
            // Old dry stains, with no shine.
            rock*=1.-.13*smoothstep(.62,.8,quick.r)-.1*smoothstep(.55,.8,slow.g*.62+quick.g*.38);
          } else {
            // Dirt splashed at the foot and lime runs on the faces.
            float run=texture2D(wearMap,vec2(along*.7,vPaving.y*.25)).b;
            rock*=mix(.6,1.,smoothstep(-.02,.13,vPaving.y+.06*(quick.b-.5)))*(.8+.34*run);
          }
          diffuseColor.rgb=rock;`,
        )
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=.88;')
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
          {
            vec3 grain=level?vec3(g.tilt.x,0.,g.tilt.y):vec3(g.tilt.x,g.tilt.y,g.tilt.x)*.7;
            normal=normalize(normal+(viewMatrix*vec4(grain,0.)).xyz*.55);
            float rise=(-.007*chip-.007*(1.-smoothstep(0.,.018,edge)))*(1.-smoothstep(.006,.03,foot));
            vec3 dpx=dFdx(-vViewPosition), dpy=dFdy(-vViewPosition);
            vec3 r1=cross(dpy,normal), r2=cross(normal,dpx);
            float area=dot(dpx,r1);
            // A step within one pixel would turn it black or white.
            vec2 slope=clamp(vec2(dFdx(rise),dFdy(rise)),-.6*foot,.6*foot);
            vec3 grad=sign(area)*(slope.x*r1+slope.y*r2);
            normal=normalize(abs(area)*normal-grad*.8);
          }`,
        )
  }
  return mat
}

export function slabForm() {
  const g = new T.BoxGeometry()
  g.setAttribute('course', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3))
  return g
}

/** A floor or a step poured in one, however large: it has no joints, so no worn edge either. */
export function inOne(g: T.BufferGeometry) {
  const { count } = g.attributes.position
  g.setAttribute(
    'course',
    new T.BufferAttribute(
      new Float32Array(count * 3).map((_, i) => [0, 1e3, 0.5][i % 3]),
      3,
    ),
  )
  return g
}
/**
 * Whether the stone knows how far its edges are. Without a length of its own it is taken for a block of
 * one metre that its place stretches. A larger shape would be worn and dirty all over.
 */
export function knowsItsEdges({ attributes: { position, course } }: T.BufferGeometry) {
  for (let i = 0; i < position.count; i++)
    if (
      !(course?.getY(i) > 0) &&
      [position.getX(i), position.getY(i), position.getZ(i)].some((v) => Math.abs(v) > 1.001)
    )
      return false
  return true
}

type Point = [x: number, z: number]
export type Section = [out: number, y: number][]

// Sweep a profile round a closed line and cut it into stones about `length`
// metres long. `out` counts to the left of the run. Corners are mitred.
export function moulding(line: Point[], section: Section, length: number, gap = 0.006) {
  const position: number[] = [],
    normal: number[] = [],
    course: number[] = [],
    index: number[] = []
  const n = line.length - 1
  const ways = line.slice(0, n).map((a, i): Point => {
    const b = line[i + 1],
      l = Math.hypot(b[0] - a[0], b[1] - a[1])
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
  })
  let which = 0.37
  for (let i = 0; i < n; i++) {
    const a = line[i],
      [ux, uz] = ways[i]
    const run = Math.hypot(line[i + 1][0] - a[0], line[i + 1][1] - a[1])
    // How far a mitre runs on for each metre out.
    // None where the way turns straight back, as from the end of an open line to its start.
    const mitre = ([px, pz]: Point, [qx, qz]: Point) => {
      const back = 1 + px * qx + pz * qz
      return back < 1e-6 ? 0 : (px * qz - pz * qx) / back
    }
    const start = mitre(ways[(i + n - 1) % n], ways[i]),
      end = mitre(ways[i], ways[(i + 1) % n])
    const stones = Math.max(1, Math.round(run / length))
    for (let k = 0; k < stones; k++) {
      which = (which * 7.31 + 0.217) % 1
      const from = (run * k) / stones + (k ? gap / 2 : 0),
        to = (run * (k + 1)) / stones - (k < stones - 1 ? gap / 2 : 0)
      const size = to - from
      const at = (s: number, out: number): Point => [a[0] + ux * s + uz * out, a[1] + uz * s - ux * out]
      const base = position.length / 3
      for (let j = 1; j < section.length; j++) {
        const [o0, y0] = section[j - 1],
          [o1, y1] = section[j]
        const l = Math.hypot(o1 - o0, y1 - y0)
        const up = (o1 - o0) / l,
          side = -(y1 - y0) / l
        for (const [o, y] of [section[j - 1], section[j]])
          for (const last of [0, 1]) {
            const s = last ? to + (k === stones - 1 ? end * o : 0) : from - (k ? 0 : start * o)
            const [x, z] = at(s, o)
            position.push(x, y, z)
            normal.push(uz * side, up, -ux * side)
            course.push((last ? 0.5 : -0.5) * size, size, which)
          }
        const v = base + 4 * (j - 1)
        index.push(v, v + 1, v + 2, v + 2, v + 1, v + 3)
      }
    }
  }
  // Curved parts of the profile share their normals.
  const total = section.length - 1
  const stones = position.length / 3 / (4 * total)
  for (let s = 0; s < stones; s++)
    for (let j = 1; j < total; j++) {
      const p = 4 * (s * total + j - 1) + 2,
        q = p + 2
      const dot = [0, 1, 2].reduce((t, c) => t + normal[3 * p + c] * normal[3 * q + c], 0)
      if (dot < 0.75) continue
      for (const e of [0, 1]) {
        const m = [0, 1, 2].map((c) => normal[3 * (p + e) + c] + normal[3 * (q + e) + c])
        const l = Math.hypot(...m)
        for (const w of [p + e, q + e]) for (const c of [0, 1, 2]) normal[3 * w + c] = m[c] / l
      }
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  g.setAttribute('course', new T.Float32BufferAttribute(course, 3))
  g.setIndex(index)
  return g
}
