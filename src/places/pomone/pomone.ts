import { bedStone } from './pomoneSeats.ts'
import { salonBorder, terraceRow } from '../../plants/flowerBeds.ts'
import { diningField } from '../quays/diningField.ts'
import { skyRadiance } from '../../renderer/sky.ts'
import { outwardGLSL } from '../../renderer/outward.ts'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { atelier, doorName, pomoneNames } from './pomoneNames.ts'
import * as T from 'three'
import { block, spread } from '../../kit/signs/block.ts'
import { solid } from '../../kit/signs/solid.ts'
import type { Form } from '../../kit/signs/pen.ts'
import { within, closeCity } from '../../kit/kit.ts'
import { places, pomoneFront, rad } from '../../world/model.ts'
import { staticBatches } from '../../renderer/staticBatches.ts'
import { houseWindow } from '../../renderer/houseGlass.ts'
import type { Finishes } from '../../kit/streetMaterials.ts'
import gate1925 from './pomoneGate.json' with { type: 'json' }
import { cutGlass } from './pomoneLights.ts'
import { pomoneHall } from './pomoneHall.ts'
import { cloud, mix } from '../south/plumet.ts'

// Roux-Spitz, Bâtiments et jardins, figs. 26–27. Coordinates are relative
// to the central hall, +z toward the entrance stair. Heights from A47152S
// and A45587S. The 45 degree turn toward the bridge is an interpretation.
const wall = 0xefe9dc,
  lip = 0xf0e6d2,
  base = 0x3c3533,
  casing = 0x574a36,
  coping = 0x8a806a,
  steel = 0xe4dacf,
  facing = 0xbdb29b,
  pane = 0x5d5e5c,
  // Bars and pale lined panes of the salon windows, from A45587S.
  sash = 0xa38a5c,
  curtain = 0xd2cdbf,
  frame = 0x736850,
  // The painted metal of the doors, greyer than the bars between them.
  grille = 0x98928a
const both = [-1, 1]
// The shell is built of solid blocks. The space of the rooms is cut out of
// them as they are drawn. pomoneHall.ts brings its own walls.
export function insidePomone({ x, y, z }: { x: number; y: number; z: number }) {
  x = Math.abs(x)
  const long = Math.max(x, Math.abs(z)),
    side = Math.min(x, Math.abs(z))
  if (y < 1.46) return false
  if (y > 9.44) return y < 12.15 && long < 4.93 && long + side < 7.6
  if (long < 6.97 || (y < 5.78 && long < 9.76 && side < 4.12 && z < 6.97)) return true
  // The stairs in the two front towers, clear of their cut corners.
  return y < 6 && x > 3.13 && x < 6.2 && z > 0 && z < 9.6 && x + z < 15.6 && z - x < 6.3
}
const insideGLSL = `
bool insidePomone(vec3 p){
  float x=abs(p.x),deep=max(x,abs(p.z)),side=min(x,abs(p.z));
  if(p.y<1.46) return false;
  if(p.y>9.44) return p.y<12.15&&deep<4.93&&deep+side<7.6;
  if(deep<6.97||(p.y<5.78&&deep<9.76&&side<4.12&&p.z<6.97)) return true;
  return p.y<6.&&x>3.13&&x<6.2&&p.z>0.&&p.z<9.6&&x+p.z<15.6&&p.z-x<6.3;
}
`
type Surfaces = Pick<Finishes, 'stucco' | 'bronze' | 'pomonePaint' | 'sky' | 'diningField'> & {
  glass: Pick<Finishes['glass'], 'pomone'>
  // The shape tests build the shell alone.
  pomoneCloth?: Finishes['pomoneCloth']
}
// Roux-Spitz figs. 26–27, A47152S and A47153S. The plan resolves
// concentric octagons. The photograph supplies the profile on the three
// faces nearest the viewer; completing the two rings is an interpretation.
const { caseX, caseZ, caseBack, hip } = pomoneFront
const flat = 0.506
function caseCrests() {
  const vertices: number[] = [],
    colors: number[] = []
  const col = new T.Color()
  function face(a: number[], b: number[], c: number[], pigment: number) {
    vertices.push(...a, ...b, ...c)
    col.setHex(pigment)
    for (let k = 0; k < 3; k++)
      colors.push(Math.round(col.r * 255), Math.round(col.g * 255), Math.round(col.b * 255))
  }
  for (const side of both) {
    const x = side * caseX
    // The pale sloping foot in October narrows to the octagon on top.
    // Its concealed rear face butts against the existing stair foundation.
    const half = 0.55
    const cut = half * Math.tan(Math.PI / 8)
    const rear = half + cut - (caseZ - caseBack)
    const skirt = [
      [x - hip, 1.3, caseZ + hip],
      [x + hip, 1.3, caseZ + hip],
      [x + hip, 1.3, caseBack],
      [x - hip, 1.3, caseBack],
    ]
    const seat = [
      [x - cut, 1.42, caseZ + half],
      [x + cut, 1.42, caseZ + half],
      [x + half, 1.42, caseZ + cut],
      [x + half, 1.42, caseZ - cut],
      [x + rear, 1.42, caseBack],
      [x - rear, 1.42, caseBack],
      [x - half, 1.42, caseZ - cut],
      [x - half, 1.42, caseZ + cut],
    ]
    for (let j = 0; j < 4; j++) {
      const k = (j + 1) % 4
      face(skirt[j], skirt[k], seat[2 * j], casing)
      face(seat[2 * j], skirt[k], seat[2 * j + 1], casing)
      face(skirt[k], seat[2 * k], seat[2 * j + 1], casing)
    }
    for (let j = 1; j < 3; j++) face(skirt[0], skirt[j + 1], skirt[j], casing)
    for (let j = 1; j < 7; j++) face(seat[0], seat[j], seat[j + 1], casing)
    const ring = (y: number) =>
      Array.from({ length: 8 }, (_, j) => {
        const t = ((j - 0.5) * Math.PI) / 4
        return [
          x + (flat * Math.sin(t)) / Math.cos(Math.PI / 8),
          y,
          caseZ + (flat * Math.cos(t)) / Math.cos(Math.PI / 8),
        ]
      })
    // Glass etched with fine lines that fall in towards the middle, and a
    // shorter fan rising from the foot. A47152S.
    const etched = (a: number[], b: number[], c: number[], d: number[]) => {
      const out = [(a[2] - b[2]) / 0.419, (b[0] - a[0]) / 0.419]
      const at = (u: number, v: number) => {
        const p = a.map((q, i) => (q + (b[i] - q) * u) * (1 - v) + (c[i] + (d[i] - c[i]) * u) * v)
        return [p[0] + out[0] * 0.0015, p[1], p[2] + out[1] * 0.0015]
      }
      const etch = (u: number, v: number, U: number, V: number, paint: number) => {
        const w = 0.0075
        for (const m of [0, 1]) {
          const f = (q: number) => (m ? 1 - q : q)
          const p = [at(f(u) - w, v), at(f(u) + w, v), at(f(U) + w, V), at(f(U) - w, V)]
          if (V < v) p.reverse()
          face(p[0], p[1], p[2], paint)
          face(p[0], p[2], p[3], paint)
        }
      }
      for (let k = 0; k < 9; k++) {
        const paint = k % 2 ? 0x99a39f : 0x68726f
        etch(0.07 + k * 0.044, 0.97, 0.2 + k * 0.033, 0.36 - k * 0.012, paint)
        if (k < 7) etch(0.07 + k * 0.03, 0.03, 0.2 + k * 0.04, 0.2 + k * 0.012, paint)
      }
    }
    const base = ring(1.42),
      cap = ring(2.388)
    for (let j = 0; j < 8; j++) {
      const k = (j + 1) % 8
      face(base[j], base[k], cap[j], 0x828b88)
      face(cap[j], base[k], cap[k], 0x828b88)
      etched(base[j], base[k], cap[j], cap[k])
      if (j > 0 && j < 7) {
        face(base[0], base[k], base[j], 0x968b79)
        face(cap[0], cap[j], cap[k], 0x968b79)
      }
      const angle = (j * Math.PI) / 4,
        s = Math.sin(angle),
        c = Math.cos(angle)
      function fold(r: number, h: number, w: number, paint: number) {
        const pos = (u: number, y: number, d: number) => [
          x + u * c + d * s,
          2.369 + y * h,
          caseZ - u * s + d * c,
        ]
        // The narrow turned edges diverge from a common foot.
        const skin = (back: number) => {
          const row: number[][] = []
          for (const top of [false, true])
            for (const u of [-1, -0.83, 0, 0.83, 1]) {
              const a = Math.abs(u)
              const y = top ? (a === 0 ? 1 : a === 1 ? 0.761 : 0.718) : 0
              const ridge = a === 0 ? (top ? 0.047 : 0.021) : a === 1 ? 0.019 : 0
              row.push(pos(u * w * (top ? 0.5 : 0.31), y, r + ridge + (top ? 0.04 : 0) - back))
            }
          return row
        }
        const front = skin(0),
          back = skin(0.018)
        for (let i = 0; i < 4; i++) {
          face(front[i], front[i + 1], front[i + 5], paint)
          face(front[i + 5], front[i + 1], front[i + 6], paint)
          face(back[i + 5], back[i + 1], back[i], paint)
          face(back[i + 6], back[i + 1], back[i + 5], paint)
        }
        const edge = [0, 1, 2, 3, 4, 9, 8, 7, 6, 5]
        for (let i = 0; i < edge.length; i++) {
          const a = edge[i],
            b = edge[(i + 1) % edge.length]
          face(front[a], back[a], back[b], paint)
          face(front[a], back[b], front[b], paint)
        }
      }
      fold(0.424, 0.43, 0.352, 0x88928f)
      fold(0.284, 0.658, 0.239, 0x969f9b)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setAttribute('color', new T.Uint8BufferAttribute(colors, 3, true))
  g.setIndex(Array.from({ length: vertices.length / 3 }, (_, i) => i))
  g.computeVertexNormals()
  return g
}
// Model only exposed soffits. Back-face shadow maps see through the
// top and sample the buried underside of a closed box as a dark stripe.
function stairCaps() {
  const { foot, tread, landing, widths } = pomoneFront
  const rise = landing / widths.length
  const vertices: number[] = [],
    indices: number[] = []
  function face(points: number[][]) {
    const i = vertices.length / 3
    for (const p of points) vertices.push(...p)
    for (let j = 2; j < points.length; j++) indices.push(i, i + j - 1, i + j)
  }
  for (const [k, w] of widths.entries()) {
    const z = foot - k * tread
    const y = k * rise + 0.129,
      top = (k + 1) * rise
    const lip = k === widths.length - 1 ? 0 : 0.0125
    const x = w / 2 + lip
    // Both October plates show the light, continuous front. A shallow
    // eased edge within that profile is an estimate, visible from above.
    const section = [
      [y, z - 0.302],
      [top, z - 0.302],
      [top, z - 0.012],
      [top - 0.003, z],
      [y, z],
    ]
    face(section.map((p) => [x, ...p]))
    face(section.map((p) => [-x, ...p]).reverse())
    function span(a: number[], b: number[], l = -x, r = x) {
      face([
        [l, ...a],
        [l, ...b],
        [r, ...b],
        [r, ...a],
      ])
    }
    for (let j = 1; j < section.length; j++) span(section[j - 1], section[j])
    const bearing = [y, z - 0.018]
    span(section[4], bearing)
    if (lip) {
      span(bearing, section[0], -x, -w / 2)
      span(bearing, section[0], w / 2, x)
    }
  }
  const caps = new T.BufferGeometry()
  caps.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  caps.setIndex(indices)
  caps.computeVertexNormals()
  const color = new T.Color(0xb6aa96)
  const tones = new T.Uint8BufferAttribute(caps.attributes.position.count * 3, 3, true)
  for (let i = 0; i < tones.count; i++) tones.setXYZ(i, color.r, color.g, color.b)
  caps.setAttribute('color', tones)
  return caps
}

export function pomone(scene: T.Scene, finishes: Surfaces, foliage: T.Texture) {
  const site = places.find((p) => p.kind === 'pomone')!
  const hall = new T.Group()
  hall.position.set(site.x, 0, site.z)
  hall.rotation.y = -135 * rad
  hall.name = 'Pomone'
  hall.updateMatrix()
  const cube = new T.BoxGeometry()
  const tileShape = new T.BoxGeometry()
  // A47152S and A45587S show longer principal faces, shorter corner cuts.
  // Scale the same flat-sided prism for the backing, coping and parapet.
  const reach = 5.3,
    half = 2.95
  const drumShape = octagonalPrism(half / reach)
  const plane = reach - 0.12
  const corner = (reach + half) / Math.SQRT2 - 0.12
  const core = plane - 0.2
  const head = 11.53,
    sill = 10.15,
    eave = 12.2
  const cutInside = (core * (reach + half)) / (Math.SQRT2 * reach)
  const cutHalf = 0.76
  const broadHalf = 2.21
  const muntin = 0.725,
    muntinWidth = 0.045,
    muntinDepth = 0.069
  // Projecting the two bright runs onto the near chamfer in A47152S
  // and A47153S gives 9.11 to 9.14 m. Its depth is an assumption.
  const soffit = 9.12
  const topLanding = 7.28
  function octagonalPrism(a: number) {
    const prism = new T.BufferGeometry()
    const corners = [
      [-a, 1],
      [a, 1],
      [1, a],
      [1, -a],
      [a, -1],
      [-a, -1],
      [-1, -a],
      [-1, a],
    ]
    const points: number[] = [],
      texels: number[] = [],
      faces: number[] = []
    for (let i = 0; i < 8; i++) {
      const [x, z] = corners[i],
        [u, v] = corners[(i + 1) % 8],
        k = 4 * i
      points.push(x, -0.5, z, u, -0.5, v, u, 0.5, v, x, 0.5, z)
      texels.push(0, 0, 1, 0, 1, 1, 0, 1)
      faces.push(k, k + 1, k + 2, k, k + 2, k + 3)
    }
    for (const side of both) {
      const k = points.length / 3
      for (const [x, z] of corners) {
        points.push(x, side * 0.5, z)
        texels.push(0.5 + x * 0.5, 0.5 + z * 0.5)
      }
      for (let i = 1; i < 7; i++) faces.push(k, k + i + (side < 0 ? 1 : 0), k + i + (side > 0 ? 1 : 0))
    }
    prism.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    prism.setAttribute('uv', new T.Float32BufferAttribute(texels, 2))
    prism.setIndex(faces)
    prism.computeVertexNormals()
    return prism
  }
  const door = finishes.glass.pomone.material
  // Share the door's street capture with the glazed relief and the
  // two stair towers, excluding the capture itself from its receivers.
  const probe = { value: null as T.CubeTexture | null }
  const enable = { value: false }
  function bindGallery(renderer: T.WebGLRenderer) {
    enable.value = door.visible && renderer.getRenderTarget() !== finishes.glass.pomone.target
    probe.value = enable.value ? door.uniforms.env.value : null
  }
  function galleryUniforms(shader: { uniforms: Record<string, T.IUniform> }) {
    shader.uniforms.localGallery = probe
    shader.uniforms.useGallery = enable
    shader.uniforms.localCentre = door.uniforms.centre
  }
  const glass = new T.MeshStandardMaterial({ roughness: 0.147, metalness: 0.06 })
  // Clear glass before the drawn linings of the salons. It mirrors the trees and the sky.
  const lined = houseWindow(new T.MeshStandardMaterial({ roughness: 0.08 }), 'house glass')
  // A47152S and A47153S resolve sixteen repeats across the long head,
  // but no reliable continuation below the first row or on the chamfers.
  const openings = new Map<T.Matrix4, { repeats: number; reveal: number[] }>()
  // Use the corner of the long wall, set back from the rounded porch.
  // Off its corner the reflected skyline is dominated by Primavera.
  const nearHall = places.find((p) => p.ref === '46')!
  const farHall = places.find((p) => p.kind === 'primavera')!
  const edgeX = nearHall.x + nearHall.w / 2
  const edgeZ = nearHall.z - nearHall.d / 2
  const dx = diningField.centre[0] - edgeX,
    dz = edgeZ - diningField.centre[2]
  const nearRate = 1 / Math.hypot(dx, dz)
  const farRate = 1 / Math.hypot(farHall.x - diningField.centre[0], farHall.z - diningField.centre[2])
  const apertures = 'varying vec4 vRevealRay; varying vec4 vEdges; varying vec2 vHead;\n'
  const drumLight = `
    // Signed angular clearance at both ends of an upper hall light.
    vec2 drumMargin(vec2 t,vec2 offset,float halfWidth,float y,float slope){
      vec2 rise=y+t*slope;
      vec2 sides=(halfWidth-abs(offset))/t;
      vec2 ends=min(rise-${sill},${head - 0.02}-rise)/t;
      return min(vec2(sides.x,ends.x),vec2(sides.y,ends.y));
    }
    // An angular half-width of about a third of a degree through
    // two sheets is an estimate. Filter the jambs and head separately.
    const float passageBlur=.006;
    float filteredOpening(vec2 gap,float extent){
      vec2 blur=vec2(extent)+.6*fwidth(gap);
      vec2 light=smoothstep(-blur,blur,gap);
      return light.x*light.y;
    }
    float drumOpening(vec2 gap){return filteredOpening(gap,passageBlur);}
    float reliefOpening(vec2 gap){return filteredOpening(gap,.0023);}
    vec2 rearMargin(vec3 p,vec3 d,out float blocked){
      vec2 rearT=(vec2(${core},${plane + 0.057})+p.z)/max(.02,-d.z);
      vec2 mainGap=drumMargin(rearT,p.x+rearT*d.x,${broadHalf - 0.001},p.y,d.y);
      float barT=(${core + 0.054}+p.z)/max(.02,-d.z);
      float radius=(${muntinWidth / 2}+${muntinDepth / 2}*abs(d.x)/max(.02,-d.z))/barT;
      float bar=(abs(p.x+barT*d.x)-${muntin})/barT;
      float blur=passageBlur+.6*fwidth(bar);
      blocked=smoothstep(-blur,blur,bar+radius)-smoothstep(-blur,blur,bar-radius);
      return mainGap;
    }
    `
  glass.onBeforeRender = bindGallery
  glass.onBeforeCompile = (s) => {
    galleryUniforms(s)
    Object.assign(s.uniforms, finishes.sky)
    s.uniforms.diningEnvironment = { value: finishes.diningField }
    s.vertexShader =
      'attribute float repeats; attribute vec4 reveal;\n' +
      apertures +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    vHead=vec2((position.x+.5)*repeats,
      normal.z>.5 && repeats>0. ? (.5-position.y)*length(instanceMatrix[1].xyz) : 1.);
    `,
      )
    s.vertexShader = s.vertexShader.replace(
      '#include <project_vertex>',
      `
    #include <project_vertex>
    // Reflect in local +z. Interpolate the unnormalized direction so
    // perspective remains exact, including when an eye passes a jamb.
    vRevealRay=vec4(0.,0.,1.,0.);
    vEdges=vec4(1.,1.,1.,0.);
    if(reveal.x>0. && normal.z>.5){
      mat3 m=mat3(modelViewMatrix)*mat3(instanceMatrix);
      vec3 eye=isOrthographic ? vec3(0.,0.,1.) : -mvPosition.xyz;
      vec3 localEye=eye*mat3(normalize(m[0]),normalize(m[1]),normalize(m[2]));
      vRevealRay=vec4(-localEye.xy,localEye.z,reveal.z);
      // Stair lights have no head repeat. Carry the pane point in hall
      // metres for the line of sight across the upper hall.
      if(reveal.w<0.){
        vec3 pane=(instanceMatrix*vec4(position,1.)).xyz;
        vHead=pane.xy;
        vRevealRay.w=pane.z;
      }
      float dx=length(m[0])*position.x;
      // In a stair light the signed head depth distinguishes one
      // aperture spanning multiple panes. Z is the pane-centre offset.
      if(reveal.w<0.) dx+=reveal.z;
      vEdges=vec4(reveal.x+dx,reveal.x-dx,(.5-position.y)*length(m[1])-reveal.y,reveal.w);
    }
    `,
    )
    s.fragmentShader =
      apertures +
      skyRadiance +
      outwardGLSL +
      drumLight +
      'uniform sampler2D diningEnvironment;\n' +
      `
    uniform samplerCube localGallery;uniform vec3 localCentre;uniform bool useGallery;
    ` +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
    #include <color_fragment>
    // The pale pairs sit beneath the common specular reflection. Filter
    // the continuous coordinates before folding across the repeat.
    vec2 spread=fwidth(vHead);
    if(vHead.y<.21){
      float aa=clamp(.5*(.277*spread.x+.46*spread.y),.001,.026);
      float span=.277*abs(fract(vHead.x+.5)-.5);
      vec2 lines=abs(vec2(span)-vec2(.015,.056)-vHead.y*vec2(.26,.45));
      float mark=1.-smoothstep(.013-aa,.013+aa,min(lines.x,lines.y));
      float row=(1.-smoothstep(.18-aa,.18+aa,vHead.y))*(1.-smoothstep(.022,.073,aa*2.8));
      diffuseColor.rgb*=mix(1.,mix(.74,1.69,mark),row);
    }
    `,
      )

    s.fragmentShader = s.fragmentShader.replace(
      '#include <lights_fragment_end>',
      `
    #include <lights_fragment_end>
    // Estimated double surface reflection and the open portion of the sky seen
    // over the opposite gallery, which the distant daylight probe lacks.
    vec3 ray=transformDirectionByInverseViewMatrix(reflect(-geometryViewDir,normal),viewMatrix);
    // Assume the high lights clear the opposite arcade. Preserve the lower
    // windows' calibrated response and use the same transition width.
    float sky=vEdges.w>0. ? smoothstep(0.,.395,ray.y) : smoothstep(.128,.523,ray.y);
    // Signed angular clearance of the left, right and upper edges. The
    // lobe and pixel footprint soften the returned image of the reveal.
    bool stair=vEdges.w<0.;
    bool dining=vEdges.w==0. && vRevealRay.w>0.;
    // The stiles project 23.5 mm ahead of the nominal glass face.
    vec3 lipDepth=stair ? vec3(.0235,.0235,-vEdges.w) : vec3(vRevealRay.ww,vEdges.w);
    if(dining) lipDepth=vec3(.073,.073,vRevealRay.w);
    vec3 r=normalize(vRevealRay.xyz);
    vec3 gap=vEdges.xyz;
    vec3 clearance=(gap*r.z+lipDepth*vec3(r.x,-r.x,-r.y))*inversesqrt(gap*gap+lipDepth*lipDepth);
    vec3 skyBlur=vec3(.15)+.5*fwidth(clearance);
    vec3 openSky=smoothstep(-skyBlur,skyBlur,clearance);
    if(vEdges.w>0.){
      // Looking in from below, estimate the patch on the hall ceiling
      // and its diffuse coupling to this aperture. Ceiling at 12.20 m,
      // .69 above the trim and 1.36 above mid-window. Use the midpoint
      // and lateral second moment of the opening (width squared / 12).
      // .597 is 1.38 * 1.36 / pi. The glazing and bounce gains are estimates.
      float w=gap.x+gap.y;
      float rise=max(.69+gap.z,0.);
      vec2 hit=r.xz*(rise/max(.01,r.y));
      hit.x+=.5*(gap.x-gap.y);
      float d2=dot(hit,hit)+1.36*1.36+w*w/12.;
      float coupling=.597*w*hit.y/(d2*d2);
      float visible=openSky.x*openSky.y*openSky.z;
      reflectedLight.indirectDiffuse+=(.5*coupling*sky)*(irradiance+iblIrradiance);
      sky*=.70*visible;
    }
    if(stair) sky*=openSky.x*openSky.y*openSky.z;
    if(dining){
      // A reflected ray can meet the reverse of a glazing bar. Measure
      // the gap to the nearest edge in the direction of travel.
      vec3 p=cameraPosition-vViewPosition*mat3(viewMatrix);
      float x=mod(.5*(gap.x-gap.y),.775);
      float stile=(r.x<0.?x:.775-x)-.017;
      float rail=r.y>=0.
        ? (p.y<2.138?2.09:p.y<3.012?2.99:p.y<3.523?3.485:4.24)-p.y
        : p.y-(p.y>3.485?3.523:p.y>2.99?3.012:p.y>2.09?2.138:1.735);
      vec2 edge=vec2(stile,rail);
      vec2 depth=vec2(.054,.030);
      vec2 clearanceBars=(r.z*edge-depth*abs(r.xy))*inversesqrt(edge*edge+depth*depth);
      vec2 bars=smoothstep(vec2(-.10),vec2(.10),clearanceBars);
      float aperture=bars.x*bars.y*openSky.x*openSky.y*openSky.z;
      // Blend reciprocal depths around the coping. Adjacent rays on either
      // side of the silhouette must not jump to a different reprojection.
      float rate=min(-ray.x/${dx},ray.z/${dz});
      float blend=smoothstep(${farRate},${nearRate},rate);
      float range=1./mix(${farRate},${nearRate},blend);
      // Recover some of the daylight range lost in the LDR cloud plate.
      vec3 skyReturn=(1.+1.8*pow(1.-cloudCover,4.))*skyRadiance(ray,2.5);
      vec3 outside=outwardLight(diningEnvironment,vec3(${diningField.centre}),
        vec3(${diningField.normal}),${diningField.scale},p,ray,range,skyReturn);
      float reflection=sheetReflectance(dot(normal,geometryViewDir));
      reflectedLight.directDiffuse*=1.-reflection;
      reflectedLight.indirectDiffuse*=1.-reflection;
      reflectedLight.indirectSpecular=reflection*mix(vec3(.14,.108,.072),outside,aperture);
    } else {
      const float scatter = .044;
      reflectedLight.indirectSpecular*=mix(.81,7.23,sky);
      reflectedLight.indirectSpecular+=sky*scatter*vec3(1.,1.027,1.07);
    }
    reflectedLight.directSpecular=reflectedLight.directSpecular/(1.+reflectedLight.directSpecular*.68);
    `,
    )
    s.fragmentShader = s.fragmentShader.replace(
      '#include <aomap_fragment>',
      `
    #include <aomap_fragment>
    if(stair && useGallery){
      vec3 offset = cameraPosition-localCentre-transformDirectionByInverseViewMatrix(geometryViewDir,viewMatrix)*length(vViewPosition);
      float d = min(14.,(offset.y+1.74)/max(.0001,-ray.y));
      vec3 local = textureLod(localGallery,offset+d*ray,2.5).rgb;
      float f=.04+.96*pow(1.-saturate(dot(normal,geometryViewDir)),5.);
      float fade = 1.-smoothstep(26.,31.,distance(cameraPosition,localCentre));
      float aperture = openSky.x*openSky.y*openSky.z;
      // Front reflection and the rear return of a parallel sheet.
      // Estimated two-way transmission through uneven glazing.
      float second = .55*(1.-f)/(1.+f);
      reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular,
        local*f*(1.+second)*aperture,fade);
    }
    if(stair && vHead.y>=${topLanding}){
      // A47152S/53S. Approximate the two-ended passage behind the
      // stair skin. Reflect X for the opposite stair. Front divisions
      // stay opaque and the exterior reflection is independent.
      vec3 p=vec3(abs(vHead.x),vHead.y,vRevealRay.w);
      vec3 d=vec3(sign(vHead.x)*r.x,r.y,-r.z);
      const float k=.70710678;
      vec2 origin=vec2(p.x+p.z,p.x-p.z)*k;
      vec2 travel=vec2(-d.x-d.z,d.x-d.z)*k;
      // From the underside of the stair roof to the near chamfer.
      // The latter's soffit is inferred from the fall to the right.
      float roof=(p.z-6.93)/max(.02,-d.z);
      float inner=(origin.x-${cutInside})/max(.02,travel.x);
      float ceiling=min((8.25-p.y)/roof-d.y,(${soffit}-p.y)/inner-d.y);
      float throat=p.x+roof*d.x;
      float sides=min(throat-3.115,6.345-throat)/roof;
      sides=min(sides,(${Math.SQRT2 * plane - corner}-abs(origin.y+travel.y*inner))/inner);
      vec2 sharedGap=vec2(sides,ceiling);
      vec2 cornerT=(vec2(${cutInside},${corner + 0.057})-origin.y)/max(.02,travel.y);
      vec2 cutGap=drumMargin(cornerT,origin.x-cornerT*travel.x,${cutHalf - 0.001},p.y,d.y);
      // Along the promenade, rays leave through the broad rear light.
      // Filter both edges of the finite bar, even when narrower than
      // the scattering lobe. The bars span the full height of the light.
      float blocked;
      vec2 mainGap=rearMargin(p,d,blocked);
      float cutLight=drumOpening(min(sharedGap,cutGap));
      float wideLight=drumOpening(min(sharedGap,mainGap))*(1.-blocked);
      float passage=min(1.,cutLight+wideLight);
      // Absorption and light scattered out of the lobe are estimated at
      // about 32 percent per sheet. Retain both surface reflections.
      float front=1.-sheetReflectance(-d.z);
      float transmission=.46*front*(cutLight*(1.-sheetReflectance(travel.y))+wideLight*front);
      vec3 outward=transformDirectionByInverseViewMatrix(-geometryViewDir,viewMatrix);
      vec3 daylight=skyRadiance(outward,2.5);
      reflectedLight.indirectDiffuse=reflectedLight.indirectDiffuse*(1.-passage)+daylight*transmission;
      reflectedLight.directDiffuse*=1.-passage;
    }
    `,
    )
  }
  // Reuse one finish for the framing metal and the cast lead strips.
  // The archive resolves relative tints more clearly than polish.
  const lead = new T.MeshStandardMaterial({ roughness: 0.519, metalness: 0.467 })
  const leaf = new T.MeshStandardMaterial({
    alphaTest: 0.38,
    map: foliage,
    side: T.DoubleSide,
    roughness: 0.84,
  })
  const frond = new T.PlaneGeometry()
  const uv = frond.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.013 + 0.471 * uv.getX(i), 0.514 + 0.469 * uv.getY(i))

  // Use the same plaster batch for the facing and the plain reveals. The chart
  // belongs to each box. Leave the roof cap, planting beds and inside faces bare.
  const charts = new Map<T.Matrix4, number[]>()
  const gardenCharts = new Map<T.Matrix4, number[]>()
  // Solid backs that stand for daylit windows. The light bake leaves them out.
  const windows = new Set<T.Matrix4>()
  const stone = finishes.stucco.clone()
  // A pale plaster enclosure. Roughly half of an opposite wall sees
  // open light at a square return, with nominal linear reflectance .63.
  stone.defines = { ...stone.defines, DIFFUSE_RETURN: 0.315 }
  const plaster = finishes.stucco.onBeforeCompile.bind(finishes.stucco)
  stone.onBeforeCompile = (shader, renderer) => {
    plaster(shader, renderer)
    // Cast sheets have no coats that dry in clouds (A45588S).
    shader.fragmentShader = shader.fragmentShader.replace('.035*broad+.03*far_', '.01*broad+.01*far_')
    shader.uniforms.paintedTile = { value: finishes.pomonePaint }
    shader.vertexShader =
      'attribute vec4 cladding, gardenChart; varying vec4 vPanel; varying float vUpper, vStairFace; varying vec2 vGarden; varying float vReturn; varying vec3 vShell;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vec3 loc=(instanceMatrix*vec4(position,1.)).xyz;
      vShell=loc;
      vec3 outward=normalize(mat3(instanceMatrix)*normal);
      float u=dot(loc.xz,vec2(outward.z,-outward.x));
      float axis=dot(normal.xz,cladding.zw);
      // A pitch over one metre replaces the mask axes with pitch and
      // datum. Only the upper surrounds have a positive datum.
      bool upper=cladding.z>1. && cladding.w>0.;
      vUpper=upper?1.:0.;
      bool face=abs(normal.y)<.01 && axis>=0.;
      vPanel=vec4(u,loc.y,cladding.x,face?cladding.y:0.);
      // 0 ordinary panel, 2 west diagonal, cut or return, 3 upper west, 4 salon or outer stair, 5 garden, 6 garden return, 7 dining room, 8 east cheek, 9 upper front, 10 signed stair bevel, 11 painted drum head, -1 east bevel, -2 breast.
      vStairFace=0.;
      if(cladding.z== -7. || cladding.z== -8.) {
        // All three short bevels face local +X. Only that plane changes.
        vPanel.w=abs(normal.y)<.01?.45:0.;
        if(normal.x>.5) {
          vStairFace=10.;
          vec2 texel=vec2(cladding.w,cladding.z== -8.?532.:76.)+vec2(100.,116.)*(.5-position.zy);
          vPanel=vec4(texel*vec2(1.,-1.)*(2.94/768.),0.,cladding.y);
        }
      } else if(cladding.z== -6.) {
        // Outer west stair cheek. The return and hidden faces keep the
        // neighbouring phase. Its visible fold occupies a strip of G.
        vPanel.w=abs(normal.y)<.01?cladding.y:0.;
        if(normal.z>.5) {
          vStairFace=4.;
          vec2 texel=vec2(208.,236.)+vec2(94.,186.)*vec2(.5+position.x,.5-position.y);
          vPanel=vec4(texel*vec2(1.,-1.)*(2.94/768.),0.,cladding.w);
        }
      } else if(cladding.z== -5.) {
        // Only the exposed +X side of the top west bevel. The other
        // faces keep their ordinary phase, strength and cap exclusion.
        vPanel.w=abs(normal.y)<.01?cladding.y:0.;
        if(normal.x>.5) {
          vStairFace=3.;
          vec2 markTexel=vec2(48.,244.)+vec2(144.,168.)*(.5-position.zy);
          vPanel=vec4(markTexel*vec2(1.,-1.)*(2.94/768.),0.,cladding.w);
        }
      } else if(cladding.z== -4.) {
        vPanel.w=abs(normal.y)<.01?cladding.y:0.;
        if(normal.z>.5) {
          vStairFace=-2.;
          vPanel.z=cladding.w;
          vPanel.y+=cladding.x;
        } else vPanel.z=-.39;
      } else if(cladding.z< -1.) {
        // One west stroke wraps from local +X across the narrow exposed
        // cut (-Z), then continues on the +X face of the return.
        bool west=cladding.z== -2.;
        bool cut=west && normal.z<-.5 && cladding.w<0.;
        bool useSidePhase=west && normal.x<.5 && cladding.w>0.;
        // Unwrap the exposed 26.6 mm to the return's station.
        if(cut) vPanel.z=cladding.w-2.*2.94;
        if(useSidePhase) vPanel.z=-cladding.w;
        vPanel.w=abs(normal.y)<.01?cladding.y:0.;
        if(west && normal.x>.5 && cladding.w<0.) {
          // The full-height diagonal uses the first 270 columns of A.
          // Cover y=1.4 to 6.4 m once, including the lower rake.
          vStairFace=2.;
          vPanel.z-=2.94*22.5/320.;
          vPanel.y=(loc.y-6.4)*(2.94/5.);
        } else if(west && (normal.x>.5 || cut)) {
          // The first cut sample falls 0.67 texel left of the
          // return at column 548. Both faces use the same heights.
          float along=(u+vPanel.z+10.53152)/2.45;
          vPanel.xyz=vec3((548.+210.*along)/768.,(loc.y-1.66)/4.48,0.)*2.94;
          vStairFace=2.;
        } else if(!west && normal.z>.5) {
          vStairFace=-1.;
          vPanel.xy=vPanel.xy*(2.94/cladding.w)+vec2(0.,.052);
        }
      } else if(cladding.y<0.) {
        // A negative count is a row of round studs on the outward fascia.
        float along=dot(position.xz,vec2(normal.z,-normal.x));
        vPanel=vec4((along+.5)*-cladding.y,loc.y-instanceMatrix[3].y,
                    cladding.x,normal.z>.5?-cladding.w:0.);
      } else if(cladding.z>1.) {
        // The lower salons also turn onto the side returns. Leave
        // the inner wall and horizontal cuts unpainted.
        bool painted=normal.z>.5 || (!upper && abs(normal.x)>.5);
        vPanel=vec4(vec2(u+cladding.x,loc.y-cladding.w)*(2.94/cladding.z),
                    0.,painted?cladding.y:0.);
        if(cladding.w>=512. && normal.z>.99) {
          // An upper lintel may supply an atlas row instead of a height.
          // Differentiate the continuous chart before wrapping at 128.
          vStairFace=11.;
          vec2 texel=vec2(128.*(u+cladding.x)/cladding.z,68.*(position.y-.5)-cladding.w);
          vPanel=vec4(texel*(2.94/768.),0.,cladding.y);
        } else if(!upper && normal.x>.5 && outward.x>.5 && outward.z>.5) {
          // Only the eastern stair has a fitted diagonal facing +X,+Z.
          // Map its exposed side once, down the long axis of the strip.
          vStairFace=4.;
          vec2 texel=vec2(318.,240.)+vec2(258.,178.)*(.5-position.yz);
          vPanel=vec4(texel*vec2(1.,-1.)*(2.94/768.),0.,cladding.y);
        } else if(!upper && normal.x<-.5 && outward.z>.99) {
          // Stair-facing end of the east salon. A second transverse
          // drawing in A uses the same finish as the lower entrance.
          vStairFace=2.;
          vec2 texel=vec2(290.,428.)+vec2(236.,146.)*vec2(.5-position.y,.5+position.z);
          vPanel=vec4(texel*vec2(1.,-1.)*(2.94/768.),0.,.84);
        } else if(!upper && normal.x>.5 && outward.z>.99) {
          // Two strings on the exposed end of the western salon.
          vStairFace=4.;
          vec2 texel=vec2(590.,234.)+vec2(160.,184.)*(.5-position.zy);
          // The two dotted trails are darker than the neighbouring repeat.
          vPanel=vec4(texel*vec2(1.,-1.)*(2.94/768.),0.,.86);
        }
      }
      // Negative chart scale tags the gate recess. W selects the
      // inward stair face (±X) or the short rear return (0 for +Z).
      float gateFacing=gardenChart.w==0. ? normal.z : normal.x*gardenChart.w;
      vReturn=gardenChart.z<0. && gateFacing>.5 ?
        mix(gardenChart.x,gardenChart.y,.5+position.y) : 1.;
      vGarden=vec2(0.);
      if(normal.z>.99 && outward.z>.99 && cladding.y>0. &&
          (abs(cladding.z)==1. || (cladding.z==0. && cladding.w==1.))) {
        // Keep the frieze on the continuous hall chart. Only the last
        // 1.15 m of the east return is exposed below the stair head.
        vStairFace=cladding.z==1.?8.:9.;
        vGarden=(vec2(204.,-12.)+vec2(66.*(loc.x-5.85)/1.15,744.*(position.y-.5)))/768.;
      } else if(gardenChart.z>0. && outward.x>.99) {
        // The dining room projects to 9.92 m. Preserve the unfolded
        // wall coordinates for the interruption over its opening.
        vStairFace=loc.x>9.9?7.:5.;
        if(vStairFace>6.5) vPanel.xy=vec2(u,loc.y);
        vGarden=(vec2(u,loc.y)*gardenChart.zw+gardenChart.xy)/vec2(2.49,6.34);
      } else if(gardenChart.z>0. && outward.z<-.99) {
        // In both June scans the paired shells at the corner and
        // projecting salon turn dark. The joints stay dark too.
        bool turn=normal.x>.99 && cladding.z>1. && loc.z< -4.;
        if(turn || (normal.z<-.99 && cladding.w<-.99)) {
          vec2 edge=turn?vec2(-9.92,5.82):vec2(-7.,9.46);
          vec2 phase=turn?vec2(.62,-2.06):vec2(.29,.015);
          vStairFace=6.;
          vGarden=((vec2(u,loc.y)-edge)*vec2(1.073,1.)+phase)/vec2(2.49,6.34);
        }
      }
    `,
      )

    shader.fragmentShader =
      'varying vec4 vPanel; varying float vUpper, vStairFace; varying vec2 vGarden; varying float vReturn; varying vec3 vShell; uniform sampler2D paintedTile;\n' +
      insideGLSL +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
      #include <color_fragment>
      if(insidePomone(vShell)) discard;
      // The chart can only change the pigment. Keep it out of scope
      // when computing the raised cornice beads and surface normals.
      float e=max(fwidth(vPanel.y)*.6,.001);
      {
        float station=vPanel.x+vPanel.z;
        // The window breast wraps through row 0 in G. The individual
        // stair and salon designs occupy the middle rows.
        bool breast=vStairFace< -1.5;
        vec2 sheet=vec2(1.+station,min(vPanel.y-4.284,0.)-2.3)*.25;
        // The eastern foot shares A with the high dots. Compress only
        // the final course below the wrap, continuously to the base.
        float row=vPanel.y;
        if(vStairFace<-.5 && !breast) row+=.30*max(0.,2.94-row);
        // The garden repeat straddles B's horizontal wrap. Use the
        // uninterrupted chart to select mip levels across its seam.
        bool garden=vStairFace>4.5 && vStairFace<7.5;
        vec2 uv=garden?vGarden*vec2(1./3.,1.):(breast?sheet:vec2(station,row)/2.94);
        bool cheek=vStairFace>7.5 && vStairFace<8.5;
        if(cheek) uv=max(vGarden,vec2(204./768.,-1.));
        bool high=vStairFace>7.5 && vPanel.y>8.18;
        // Differentiate each chart before crossing the atlas cut.
        // Keep the signed band within its neutral guard rows.
        vec2 bandUv=vec2(.5+vPanel.x/14.,(-193.+(vPanel.y-9.46)*21.)/768.);
        vec2 dx=dFdx(uv),dy=dFdy(uv);
        vec2 bx=dFdx(bandUv),by=dFdy(bandUv);
        if(high) {
          uv=bandUv;
          uv.y=clamp(uv.y,-218./768.,-194./768.);
          dx=bx;
          dy=by;
        }
        if(vStairFace>10.5) uv.x=(448.+mod(768.*uv.x,128.))/768.;
        if(garden) uv.x=(fract(vGarden.x)-.5)/3.;
        vec4 paint=textureGrad(paintedTile,uv,dx,dy);
        // R ordinary panel, G upper marks, salon, stair or breast, B stair field. A stores
        // the signed west diagonal, its return and the east entrance.
        float pigment=(191.-paint.a*255.)/64.;
        float field=paint.r;
        // The sill panels reserve G=128 for bare stone. The short
        // pale returns below it use the same finish as the dark strokes.
        if(breast) field=(paint.g*255.-128.)*(.60/127.);
        else if(garden) {
          // The mould itself, lifted from A45588S by tools/pomone_garden.py: sheets, half
          // suns, leaves and dots. Held at the plate's own size, the walk's tones flatten it to
          // little more than half, so it is laid on stronger.
          field=(paint.b*255.-128.)/127.;
          // Where the sun lies full on the wall the sheets are nearly one white, and all
          // that is drawn on them stands dark, the pale strokes too.
          if(vStairFace>5.5 && vStairFace<6.5)
          {
            // What stands out from the sheet round it, about 16 cm across.
            float sheetTone=(textureLod(paintedTile,uv,4.).b*255.-128.)/127.;
            float drawn=field-sheetTone;
            field=mix(.8*sheetTone,.8,smoothstep(.06,.2,max(.8*drawn,-drawn)));
          } else field*=1.3;
          // Keep the sheets through the lettering, stop only the pale accents.
          if(vStairFace>6.5 && abs(vPanel.x)<1.70 && abs(vPanel.y-4.42)<.20)
            field=max(-.3,field);
        }
        else if(vStairFace>9.5) field=(paint.b*255.-128.)/127.;
        else if(vStairFace>7.5) field=high?0.:(cheek?.74*paint.b:paint.r);
        else if(vStairFace>3.5) field=paint.g;
        else if(vStairFace>2.5) field=-paint.g;
        else if(vStairFace>1.5) field=pigment;
        else if(vStairFace!=0.) {
          // Restrict the east dots to the upper tier.
          bool useAccent=vPanel.y>4.29 && vPanel.y<4.87;
          // The lower eastern course has its own hatch under the stepped
          // line, with no repeat of the four dots above.
          bool lowerEast=vPanel.y<3.5;
          // Retain the saw omission (rows 280–398) in B and read the
          // matching R elsewhere, clear of rows 60–207 and 516–663.
          bool sawBand=vPanel.y>=4.1 && vPanel.y<=5.;
          float repeatField=sawBand?paint.b:paint.r;
          field=lowerEast?pigment:max(repeatField,useAccent?pigment:0.);
        }
        // In both October exposures the strokes on the stair towers
        // vary less than the first ink drawing. Retain the faint diagonals
        // and compress the contrast of the darkest edges on the bevels.
        if(abs(vStairFace+1.)<.5 || abs(vStairFace-2.)<.5) field*=1.23-.43*abs(field);
        // A47152S. Twelve waves to a wall, with a low point at each corner. The
        // field above the lower line is painted buff. The upper line swings half
        // as far and meets the lower one at the peaks.
        float t=2.*abs(fract(vPanel.x*12./14.+.5)-.5);
        float rise=vPanel.y-(9.082+.2*t);
        float d=min(abs(rise)*.945-.0085,abs(rise-.096*(1.-t))*.98-.0065);
        float buff=smoothstep(-e,e,rise)*smoothstep(8.89,9.02,vPanel.y)*step(.01,vPanel.w);
        // The chart repeats, so its strength drifts along the wall. A47152S,
        // in even light, shows the lines crisp. A45587S pales them in full sun.
        if(!garden) field*=.84+.2*sin(vPanel.x*.83+1.7*sin(vPanel.y*.61))*sin(vPanel.y*.97+vPanel.x*.31);
        // The whole shell is cast in tilted sheets that seem to lie over one another,
        // a little paler or darker, some with a thin ochre edge. A45588S, and
        // CNAM-II-4 for the west and the entrance. The chart of the garden holds them.
        if(vPanel.w>0. && !garden) {
          vec2 at=vec2(vPanel.x+vPanel.z,vPanel.y);
          float soft=max(length(fwidth(at)),.003),tone=0.,line=0.;
          for(int i=0;i<4;i++) {
            float n=float(i);
            float turn=i==2?-.30:.38+.05*n;
            vec2 size=vec2(1.02,.78)-.09*n;
            vec2 q=mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*at/size+n*vec2(.37,.61);
            // Rows are shifted like bricks, so no long joint runs through.
            q.x+=.43*floor(q.y);
            vec2 k=floor(q);
            vec4 h=fract(sin(vec4(dot(k,vec2(127.1,311.7)),dot(k,vec2(269.5,183.3)),dot(k,vec2(113.5,271.9)),dot(k,vec2(246.1,124.6)))+n*17.3)*43758.5453);
            if(i>0 && h.w<.38) continue;
            vec2 half_=(.34+.16*h.xy)*size;
            vec2 away=abs((fract(q)-.5)*size)-half_;
            float d=max(away.x,away.y);
            float inside=1.-smoothstep(-soft,soft,d);
            tone=mix(tone,h.z*2.-1.,inside);
            line=max(line*(1.-inside),step(.45,h.x)*(1.-smoothstep(.003,.003+soft,abs(d)))*min(1.,.007/soft));
          }
          diffuseColor.rgb*=1.+.085*tone;
          diffuseColor.rgb*=mix(vec3(1.),vec3(.78,.72,.60),.55*line);
        }
        float coverage=mix(field*(garden?step(.01,vPanel.w):max(0.,vPanel.w)),1.-smoothstep(-e,e,d),smoothstep(8.89,9.02,vPanel.y)*step(.01,vPanel.w));
        if(high) {
          float fade=1.-smoothstep(5.,14.,768.*max(length(bx),length(by)));
          coverage+=.84*fade*(paint.g*255.-128.)/127.;
        }
        // The marks above the upper panes read pale against the surround in both seasons.
        // Thin warm surface marks below, with uncertain pigment and lustre.
        vec3 enamel=mix(vec3(.425,.353,.244),vec3(1.44,1.41,1.14),vUpper);
        // L’Architecte, June 1925, p. 63. Decorated fibrous plaster.
        // Signed pigment is albedo only, including the pale garden marks.
        if(garden) {
          enamel=coverage<0.?vec3(1.47,1.46,1.38):vec3(.575,.565,.55);
          coverage=abs(coverage);
        }
        diffuseColor.rgb*=mix(vec3(1.),vec3(1.05,.99,.86),buff);
        diffuseColor.rgb*=mix(vec3(1.),enamel,coverage);
      }
      vec2 beadSlope=vec2(0.);
      float footprint=max(fwidth(vPanel.x)*vPanel.z,e/.6);
      if(vPanel.w<0.) {
        // Filter before wrapping. Keep the mean colour once the pitch is unresolved.
        vec2 delta=vec2((fract(vPanel.x)-.5)*vPanel.z,vPanel.y);
        float aa=clamp(footprint*.55,.0005,.025);
        float edge=1.-smoothstep(.026-aa,.026+aa,length(delta));
        float resolved=(1.-smoothstep(.022,.078,footprint))*(-vPanel.w);
        diffuseColor.rgb*=mix(.47,.97,mix(.30,edge,resolved));
        beadSlope=delta*(26.*edge*resolved);
      }
    `,
        )
        .replace(
          '#include <aomap_fragment>',
          `
      #include <aomap_fragment>
      // The shelter volume misses the narrow slots between the ribs
      // and stair walls. Local diffuse transfer from the assembled
      // entrance, preserving sun, specular and all other faces.
      reflectedLight.indirectDiffuse*=vReturn;
      #if NUM_DIR_LIGHTS == 1 && NUM_POINT_LIGHTS == 0 && NUM_SPOT_LIGHTS == 0 && NUM_RECT_AREA_LIGHTS == 0
        // The projecting coping is only a texel high in the sun's image.
        // Test the sun ray at its underside against both sets of faces.
        // Keep the scene shadow for ribs and all other blockers.
        if(vUpper>.5) {
          vec3 sunRay=directionalLights[0].direction*mat3(viewMatrix);
          vec3 offset=cameraPosition-vViewPosition*mat3(viewMatrix)
            -vec3(${site.x},${eave},${site.z});
          float travel=-offset.y/max(.001,sunRay.y);
          // The fixed -135 degree hall bearing exchanges diagonal
          // and axial planes in world space. Test both plane pairs.
          vec2 q=abs(offset.xz+sunRay.xz*travel);
          float edge=max((q.x+q.y)*.70710678-${reach},
            max(q.x,q.y)-${(reach + half) / Math.SQRT2});
          float spread=max(.0001,.5*fwidth(edge)+.00465*travel/max(.001,sunRay.y));
          float light=smoothstep(-spread,spread,edge);
          reflectedLight.directDiffuse*=light;
          reflectedLight.directSpecular*=light;
        }
      #endif
    `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
      #include <normal_fragment_maps>
      if(vPanel.w<0.) {
        vec3 up=viewMatrix[1].xyz;
        normal=normalize(normal+cross(up,nonPerturbedNormal)*beadSlope.x+up*beadSlope.y);
      }`,
        )
  }
  const bins = new Map<T.Material, Map<T.BufferGeometry, { m: T.Matrix4[]; c: number[] }>>()
  const p = new T.Object3D()
  let local = new T.Matrix4()
  function group(x: number, y: number, z: number, bearing: number, fn: () => void) {
    const prev = local
    local = prev.clone().multiply(new T.Matrix4().makeRotationY(-bearing * rad).setPosition(x, y, z))
    fn()
    local = prev
  }
  function place(
    g: T.BufferGeometry,
    mat: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    ry = 0,
    rx = 0,
    rz = 0,
  ) {
    p.position.set(x, y, z)
    p.scale.set(w, h, d)
    p.rotation.set(rx, ry, rz, 'YXZ')
    p.updateMatrix()
    if (!bins.has(mat)) bins.set(mat, new Map())
    const batch = bins.get(mat)!
    if (!batch.has(g)) batch.set(g, { m: [], c: [] })
    const b = batch.get(g)!
    const transform = new T.Matrix4().multiplyMatrices(local, p.matrix)
    b.m.push(transform)
    b.c.push(c)
    return transform
  }
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    ry = 0,
    rx = 0,
    rz = 0,
  ) {
    const mat =
      c === wall || c === lip || c === base
        ? stone
        : c === curtain
          ? lined
          : c === pane || c === 0x544f4c
            ? glass
            : lead
    return place(cube, mat, x, y + h / 2, z, w, h, d, c, -ry * rad, rx, rz)
  }
  // A47152S and A47153S. Phase is measured to the right on each face,
  // in metres. Positive mask axes exclude the opposite interior lining.
  // Negative Z outside the normal range selects a stair mask. On the
  // west W holds the negative cut phase or the magnitude of the side phase.
  // On the inner east bevel W is the pitch. Below the window X and W
  // hold the vertical and horizontal offsets of the same painted motif.
  const westTurn = -2,
    eastTurn = -3,
    breast = -4,
    westDots = -5,
    westOuter = -6,
    middleBevel = -7,
    upperEast = -8
  function tile(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    phase: number,
    strength: number,
    ax = 0,
    az = 0,
    bearing = 0,
    garden?: number[],
  ) {
    const matrix = place(cube, stone, x, y + h / 2, z, w, h, d, wall, -bearing * rad)
    charts.set(matrix, [phase, strength, ax, az])
    if (garden) gardenCharts.set(matrix, garden)
    return matrix
  }
  // A45587S and A45588S show about thirty repeats on the 2.94 m returns.
  // End each course with a half pitch so a stud never wraps around a corner.
  function beadCourse(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    bearing = 0,
    tint = lip,
    contrast = y > 9 ? 0.68 : 0.93,
  ) {
    const n = Math.round(w / 0.099)
    const matrix = place(cube, stone, x, y + h / 2, z, w, h, d, tint, -bearing * rad)
    charts.set(matrix, [w / n, -n, 0, contrast])
  }
  // A flat sheet over the convex outline of the given points.
  const sheets: T.BufferGeometry[] = []
  function roofSheet(points: number[][], y: number, top: number) {
    const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1])
    const side = (list: number[][]) => {
      const run: number[][] = []
      for (const q of list) {
        for (;;) {
          const [a, b] = run.slice(-2)
          if (!b || (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) > 1e-9) break
          run.pop()
        }
        run.push(q)
      }
      return run.slice(0, -1)
    }
    const ring = [...side(sorted), ...side(sorted.reverse())]
    const shape = new T.Shape(ring.map(([x, z]) => new T.Vector2(x, -z)))
    const sheet = new T.ExtrudeGeometry(shape, { depth: top - y, bevelEnabled: false })
    sheet.setIndex([...Array(sheet.attributes.position.count).keys()])
    sheets.push(sheet.rotateX(-Math.PI / 2).translate(0, y, 0))
  }
  function drum(y: number, r: number, h: number, c: number) {
    place(drumShape, finishes.stucco, 0, y + h / 2, 0, r, h, r, c)
  }
  function beam(
    x: number,
    y: number,
    z: number,
    X: number,
    Y: number,
    Z: number,
    w: number,
    d: number,
    c: number,
  ) {
    const dx = X - x,
      dy = Y - y,
      dz = Z - z
    // The lead strips lie in the plane of a single light.
    place(
      cube,
      c === lip ? stone : lead,
      (x + X) / 2,
      (y + Y) / 2,
      (z + Z) / 2,
      w,
      Math.hypot(dx, dy, dz) + 0.0025,
      d,
      c,
      0,
      0,
      -Math.atan2(dx, dy),
    )
  }
  const signs: T.BufferGeometry[] = []
  // Slim flat letters of one even strip. They stand free, so no wall takes
  // their shadow. Edges of the two door names are read from A47152S.
  function letters(
    text: string,
    y: number,
    width: number,
    height: number,
    depth: number,
    thickness = 0.017,
    finish = steel,
  ) {
    // The signs on the walls keep one even pitch, which A45587S confirms for
    // the last letters. The names in the glass are spaced by eye.
    const pitch = width / text.length
    const forms =
      finish === steel
        ? spread(text, 0, 0, width, height, height * 0.1)
        : [...text].flatMap((c, i) => {
            const x = pitch * (i + 0.12) - width / 2
            return c === ' ' ? [] : block(c, x, x + pitch * 0.76, 0, height, { s: height * 0.125 })
          })
    cast(forms, y, depth, thickness, finish)
  }
  function cast(forms: Form[], y: number, depth: number, thickness: number, finish: number) {
    const g = solid(forms, depth - thickness / 2, depth + thickness / 2)
    g.translate(0, y, 0).applyMatrix4(local)
    // All of them share one draw and the metal of the names in the glass.
    const c = new T.Color(finish)
    const count = g.attributes.position.count
    const paint = new Uint8Array(count * 3)
    for (let i = 0; i < count; i++) paint.set([c.r * 255, c.g * 255, c.b * 255], i * 3)
    g.setAttribute('color', new T.BufferAttribute(paint, 3, true))
    signs.push(g)
  }
  function glasswork() {
    // The glass field, slender second set of cames and heavy main arcs
    // all sit at different depths. Inferred variations in the cut glass.
    windows.add(box(0, 4.2, 7.015, 5.34, 4.35, 0.03, pane))
    // All pieces reflect the same sky probe, oriented by the sun in the
    // archive and the live view.
    const pos: number[] = [],
      normal: number[] = [],
      index: number[] = [],
      colors: number[] = []
    const kind: number[] = []
    cutGlass(pos, normal, colors, index, kind)
    const g = new T.BufferGeometry()
    g.setIndex(index)
    g.setAttribute('cutKind', new T.Uint8BufferAttribute(kind, 1))
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setAttribute(
      'normal',
      new T.Int16BufferAttribute(
        normal.map((x) => Math.round(x * 32767)),
        3,
        true,
      ),
    )
    g.setAttribute(
      'color',
      new T.Uint8BufferAttribute(
        colors.map((x) => Math.round(x * 255)),
        3,
        true,
      ),
    )
    const lightsMaterial = new T.MeshStandardMaterial({ roughness: 0.073 })
    lightsMaterial.defines = { POMONE_MOSAIC: 1 }
    lightsMaterial.vertexColors = true
    lightsMaterial.onBeforeRender = bindGallery
    lightsMaterial.onBeforeCompile = (s) => {
      galleryUniforms(s)
      Object.assign(s.uniforms, finishes.sky)
      const varying = `
        centroid varying vec4 section;
        centroid varying float paleChip;
        centroid varying vec3 panelPoint, panelAxis;
      `
      s.vertexShader =
        'attribute float cutKind;\n' +
        varying +
        s.vertexShader.replace(
          '#include <project_vertex>',
          `
        #include <project_vertex>
        // In metres from the nominal plane of the rolled sheet. Retain
        // negative heights at buried rims until fragment interpolation.
        // The uncut sheet tilts a little, and the dark cames have
        // their own depth. Neither contributes to the relief.
        float height = cutKind > 0. ? position.z - 7.034 : 0.;
        paleChip = step(2.,cutKind);
        // Right and outward axes of the unit-scale panel, in view space.
        panelPoint=position;
        panelAxis=normalize(normalMatrix*instanceMatrix[0].xyz);
        section = vec4(normalize(normalMatrix*instanceMatrix[2].xyz), height);
        `,
        )
      s.fragmentShader =
        skyRadiance +
        outwardGLSL +
        drumLight +
        varying +
        'uniform samplerCube localGallery;uniform vec3 localCentre;uniform bool useGallery;\n' +
        s.fragmentShader
          .replace(
            '#include <normal_fragment_maps>',
            `
          #include <normal_fragment_maps>
          float thickness = max(0., section.w);
          vec3 faceNormal = normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
          normal = normalize(mix(normal,faceNormal,0.37*smoothstep(0.,.003,thickness)));
          vec3 glassRay = refract(-normalize(vViewPosition),normal,1./1.5);
          // Approximate the path through the milky relief to the dark sheet.
          // Limit the slant path near grazes where a ray exits an adjacent
          // facet. The common scattering length is uncertain.
          float path = thickness/max(.45,-dot(glassRay,section.xyz));
          float unscattered = exp(-60.0*path);
          vec3 outgoing = transformDirectionByInverseViewMatrix(reflect(-normalize(vViewPosition),normal),viewMatrix);
          // Retain the estimated opening above the opposite gallery.
          // Shade the dark backing through this aperture. Pale chips
          // use a separate body colour and scatter over their full area.
          float opening = smoothstep(.144,.289,outgoing.y);
          float substrate = unscattered*(1.-paleChip);
          float backing = mix(1.,mix(0.44,1.,opening*unscattered),substrate);
          diffuseColor.rgb = mix(vec3(.80,.785,.751),diffuseColor.rgb,unscattered);
          `,
          )
          .replace(
            '#include <lights_fragment_end>',
            `
          #include <lights_fragment_end>
          reflectedLight.directDiffuse *= 0.59;
          reflectedLight.indirectDiffuse *= backing;
          float f = .04+.96*pow(1.-saturate(dot(normal,geometryViewDir)),5.);
          // Fresnel return of the rear face relative to the front
          // for a parallel sheet. The cut scatters on both passes.
          float second = opening*((1.-f)/(1.+f))*unscattered*unscattered;
          reflectedLight.indirectSpecular *= 1. + second;
          `,
          )
          .replace(
            '#include <aomap_fragment>',
            `
          #include <aomap_fragment>
          // The local cube already contains shadows. Avoid a second
          // reduction from coarse hemispherical shelter.
          if(useGallery){
            vec3 offset = cameraPosition-localCentre-transformDirectionByInverseViewMatrix(geometryViewDir,viewMatrix)*length(vViewPosition);
            // Same pavement height and 14 m return as the door below.
            // Fade to the distant environment before the 32 m cull.
            float d = min(14.,(offset.y+1.74)/max(.0001,-outgoing.y));
            // The relief normal contains derivatives of view position.
            // Use the smooth sheet ray for the footprint so the sampler
            // does not take a second derivative of the relief. A factor
            // of two on the gradients retains a one-level blur bias.
            vec3 unclipped = transformDirectionByInverseViewMatrix(reflect(-geometryViewDir,nonPerturbedNormal),viewMatrix);
            float span = min(14.,(offset.y+1.74)/max(.0001,-unclipped.y));
            vec3 footprint = offset+span*unclipped;
            vec3 local = textureGrad(localGallery,offset+d*outgoing,2.*dFdx(footprint),2.*dFdy(footprint)).rgb;
            float fade = 1.-smoothstep(26.,31.,distance(cameraPosition,localCentre));
            reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular,
                local*f*(1.+second), fade);
            // Project through a sloping cut to the nominal rear plane,
            // then out again. Refract returns zero under total internal
            // reflection. In that case retain the diffuse return above.
            vec3 rear = reflect(glassRay,section.xyz);
            vec3 exitRay = refract(rear,-normal,1.5);
            float valid = smoothstep(.0,.25,dot(exitRay,normal));
            vec3 outward = transformDirectionByInverseViewMatrix(mix(section.xyz,exitRay,step(.5,dot(exitRay,exitRay))),viewMatrix);
            float d2 = min(14.,(offset.y+1.74)/max(.0001,-outward.y));
            vec3 incident = textureLod(localGallery,offset+d2*outward,3.0).rgb;
            reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse,
              diffuseColor.rgb*incident*(1.-f)*backing, fade*valid*0.84);
          }
          // A47152S/53S. The bright lower edge on the broad return
          // projects 11 cm above the structural sill at the inner face.
          // Model the estimated bottom frame only on the interior path.
          // Trace the two interfaces of the pressed sheet. Aperture filters
          // differentiate this ray, so use the interpolated normal here,
          // never the derivative-based highlight normal.
          mat3 localAxes=mat3(panelAxis,cross(section.xyz,panelAxis),section.xyz);
          // Rolled flat portions have parallel surfaces. Only the actual
          // height of a pressed ornament drives differential refraction.
          vec3 frontPlane=normalize(mix(section.xyz,nonPerturbedNormal,smoothstep(0.,.002,section.w)));
          vec3 internal=refract(-geometryViewDir,frontPlane,1./1.5);
          vec3 escaped=refract(internal,section.xyz,1.5);
          float passes=smoothstep(.0,.15,-dot(escaped,section.xyz));
          // Finite inputs to the angular filter even under total internal
          // reflection. A trapped ray contributes no transmitted energy.
          vec3 viewRay=mix(-geometryViewDir,escaped,passes)*localAxes;
          vec3 p=vec3(panelPoint.x*(viewRay.x<0.?-1.:1.),panelPoint.yz);
          vec3 d=vec3(abs(viewRay.x),viewRay.yz);
          float blocked;
          vec2 wide=rearMargin(p,d,blocked);
          float rearT=(${core}+p.z)/max(.02,-d.z);
          wide.x=min(wide.x,d.y+(p.y-${sill + 0.11})/rearT);
          // Direct and scattered lobes through the pressed surface.
          // Keep the broader lobe bounded by both sides of each light.
          // About 2 degrees RMS scatter is an estimate, as is the tint.
          const float spread=.072;
          vec2 haze=smoothstep(vec2(-spread),vec2(spread),wide);
          // For diffuse light average the projected width of both bars.
          float projected=${muntinWidth}+${muntinDepth}*abs(d.x)/max(.02,-d.z);
          float clear=max(0.,1.-projected/${broadHalf});
          float broad=mix(reliefOpening(wide)*(1.-blocked),clear*haze.x*haze.y,.33);
          // On either side only the chamfer toward which the ray
          // travels can be reached from within the entrance frame.
          const float k=.70710678;
          float toward=(d.x-d.z)*k;
          vec2 t=(vec2(${cutInside},${corner + 0.057})-(p.x-p.z)*k)/max(.02,toward);
          vec2 u=(p.x+p.z+t*(d.x+d.z))*k;
          vec2 gap=drumMargin(t,u,${cutHalf - 0.001},p.y,d.y);
          haze=smoothstep(vec2(-spread),vec2(spread),gap);
          float corner=mix(reliefOpening(gap),haze.x*haze.y,.33);
          float light=min(1.,broad+corner)*passes;
          if(light>0.){
            // Use the estimated whole-pane tints as a proxy. Assume
            // more heavily tinted and deeper cuts transmit less daylight.
            float flux=substrate*clamp(vColor.g/.18,0.,1.);
            float front=1.-sheetReflectance(-d.z);
            float through=front*(broad*front+corner*(1.-sheetReflectance(toward)));
            vec3 daylight=skyRadiance(transformDirectionByInverseViewMatrix(escaped,viewMatrix),2.5);
            reflectedLight.indirectDiffuse=reflectedLight.indirectDiffuse*(1.-flux*light)
              +.51*flux*passes*through*daylight;
            reflectedLight.directDiffuse*=1.-flux*light;
          }
          `,
          )
    }
    place(g, lightsMaterial, 0, 0, 0, 1, 1, 1, 0xffffff)
    box(0, 4.3, 7.109, 0.018, 0.33, 0.019, steel)
    cast(atelier(), 4.722, 7.116, 0.017, steel)
  }
  // Roux-Spitz figs. 26–27. The enclosing shell and stepped reveals. The hall
  // and rooms inside stand in pomoneHall.ts.
  function envelope() {
    function inner(x: number, y: number, z: number, w: number, h: number, d: number, c: number) {
      place(cube, stone, x, y + h / 2, z, w, h, d, c)
    }
    // Preserve the plan's central void with a pair of chamfered returns.
    // A45587S & 88S. One plane crosses the box join. The upper
    // chevron remains on its original unscaled chart at 9.082 m.
    const garden = [-4.2, -9.46, 1, 1]
    tile(0, 1.42, -5.835, 14, 8.04, 2.33, 0.51, 0.57, 0, -1, 0, garden)
    const returnHead = 4.171
    const over = tile(0, returnHead, 6.886, 8.862, 9.46 - returnHead, 0.228, 0.51, 0.65, 0, 1)
    windows.add(over)
    for (const sign of both) {
      tile(
        sign * 5.712,
        1.42,
        1.165,
        2.576,
        8.04,
        11.67,
        0.51,
        0.7,
        sign,
        0,
        0,
        sign > 0 ? garden : undefined,
      )
      // Meet the upper tile without overlapping its painted face.
      // The measured diffuse correction reaches unity at that joint.
      tile(
        sign * 3.542,
        1.42,
        6.886,
        1.764,
        returnHead - 1.42,
        0.228,
        0.51,
        0.85,
        0,
        1,
        0,
        [0.57, 1, -1, 0],
      )
      inner(sign * 3.54, 1.42, 6.712, 1.777, 2.8, 0.123, 0x312e28)
      inner(sign * 2.62, 1.42, 6.858, 0.098, 2.75, 0.272, 0x534c40)
      box(sign * 2.688, 1.42, 7.014, 0.034, 7.172, 0.054, casing)
      box(sign * 2.729, 1.42, 7.009, 0.029, 7.172, 0.039, lip)
    }
    box(0, 8.551, 7.021, 5.48, 0.041, 0.057, casing)
  }
  const gateBars: T.Matrix4[] = []
  function stile(x: number, y: number, u: number, v: number) {
    const m = new T.Matrix4().makeRotationZ(-Math.atan2(u - x, v - y))
    const length = Math.hypot(u - x, v - y)
    m.scale(new T.Vector3(0.063 / 2, length, 0.07 / 2)).setPosition((x + u) / 2, (y + v) / 2, 0)
    gateBars.push(m.premultiply(local))
  }
  function screens() {
    const section = octagonalPrism(0.68)
    const p = section.attributes.position
    const count = p.count * gateBars.length
    const position = new T.BufferAttribute(new Float32Array(3 * count), 3)
    const color = new T.BufferAttribute(new Uint8Array(3 * count), 3, true)
    const tint = new T.Color(steel)
    const indices: number[] = []
    const point = new T.Vector3()
    for (const [i, m] of gateBars.entries()) {
      const start = i * p.count
      for (let j = 0; j < p.count; j++) {
        point.fromBufferAttribute(p, j).applyMatrix4(m)
        position.setXYZ(start + j, point.x, point.y, point.z)
        color.setXYZ(start + j, tint.r, tint.g, tint.b)
      }
      for (const v of section.index!.array) indices.push(start + v)
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', position)
    g.setAttribute('color', color)
    g.setIndex(indices)
    g.computeVertexNormals()
    return g
  }
  function gate(s: number) {
    // In the two October scans the bright free stiles lie near x838 and x1490.
    // Keep the estimated leaf length. The east screen is almost edge-on.
    const bearing = s < 0 ? 84 : 85
    const { hinge, landing, jamb, leaf: length } = pomoneFront
    group(s * hinge, landing, jamb, s * bearing, () => {
      const h = 2.61
      box(s * 1.1, h - 0.045, 0, 2.24, 0.045, 0.06, casing)
      box(s * 1.1, 0, 0, 2.24, 0.063, 0.07, 0xbab2a3)
      for (const x of [s * length, 0]) stile(x, 0, x, h)
      // A47152S and A47153S show a dark return beside the bright free
      // stile. Its depth is estimated from the narrow east separation.
      box(s * length, 0.004, -0.044, 0.036, h - 0.008, 0.024, casing)
      box(s * 1.1, 0.048, 0, 2.16, 0.153, 0.05, 0xbab2a3)

      // The thin sheet is beaten from behind. A plain dark skin closes its back.
      const face = -s * Math.sign(local.elements[8])
      box(s * 1.1, 0.2, -face * 0.012, 2.18, h - 0.262, 0.01, 0x4a3c22)
      reliefs.push(gilded(s, length, face).applyMatrix4(local))
    })
  }
  // The kneeling figure on the leaf, raised from two plates by
  // tools/pomone_gate.py. A47152S shows the east leaf edge-on: that it mirrors
  // the west one is inferred, as is the height of the relief.
  const reliefs: T.BufferGeometry[] = []
  function gilded(s: number, length: number, face: number) {
    const { wide, high, zero } = gate1925
    const bytes = atob(gate1925.height)
    const at = (i: number, j: number) =>
      bytes.charCodeAt(Math.max(0, Math.min(high - 1, j)) * wide + Math.max(0, Math.min(wide - 1, i))) -
      zero
    // One byte is a fifth of a millimetre. Soften the steps between them.
    const raise = (i: number, j: number) =>
      (0.0002 *
        (4 * at(i, j) +
          2 * (at(i - 1, j) + at(i + 1, j) + at(i, j - 1) + at(i, j + 1)) +
          at(i - 1, j - 1) +
          at(i + 1, j - 1) +
          at(i - 1, j + 1) +
          at(i + 1, j + 1))) /
      16
    const heights = new Float32Array(wide * high)
    for (let j = 0; j < high; j++) for (let i = 0; i < wide; i++) heights[j * wide + i] = raise(i, j)
    const h = (i: number, j: number) =>
      heights[Math.max(0, Math.min(high - 1, j)) * wide + Math.max(0, Math.min(wide - 1, i))]
    const dx = (length - 0.05) / (wide - 1),
      dy = 2.36 / (high - 1)
    const position = new Float32Array(wide * high * 3),
      normal = new Float32Array(wide * high * 3),
      color = new Uint8Array(wide * high * 3)
    const index: number[] = []
    const n = new T.Vector3(),
      c = new T.Color()
    for (let j = 0; j < high; j++)
      for (let i = 0; i < wide; i++) {
        const k = 3 * (j * wide + i)
        const v = h(i, j)
        position.set([s * (length - 0.025 - i * dx), 2.57 - j * dy, face * (0.0225 + v)], k)
        n.set(
          (s * (h(i + 1, j) - h(i - 1, j))) / (2 * dx),
          (h(i, j + 1) - h(i, j - 1)) / (2 * dy),
          1,
        ).normalize()
        normal.set([n.x, n.y, face * n.z], k)
        // Gold rubbed bright on the crests, brown where the hand did not reach.
        const around = (h(i - 5, j) + h(i + 5, j) + h(i, j - 5) + h(i, j + 5)) / 4
        const proud = Math.max(0, Math.min(1, 0.5 + 45 * (v - around) + 9 * v))
        const stain = cloud(i * 0.11 + s, j * 0.045) - 0.5
        c.setHex(mix(0x2b2311, 0xa39464, Math.max(0, Math.min(1, proud * 0.95 + 0.02 + 0.3 * stain))))
        color.set([c.r * 255, c.g * 255, c.b * 255], k)
        if (!i || !j) continue
        const [p, q, r, t] = [j * wide + i, j * wide + i - 1, (j - 1) * wide + i, (j - 1) * wide + i - 1]
        if (s * face < 0) index.push(p, r, q, q, r, t)
        else index.push(p, q, r, q, t, r)
      }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.BufferAttribute(position, 3))
    g.setAttribute('normal', new T.BufferAttribute(normal, 3))
    g.setAttribute('color', new T.BufferAttribute(color, 3, true))
    g.setIndex(index)
    return g
  }
  function entrance() {
    glasswork()
    for (const s of both)
      group(s < 0 ? -1.56 : 1.62, 0, 0, 0, () => {
        cast(doorName(s < 0), 3.965, 7.1, 0.02, steel)
        // Each name stands between two plain uprights.
        for (const a of both) box(a * (s < 0 ? 0.287 : 0.307), 3.94, 7.1, 0.016, 0.178, 0.017, steel)
      })

    for (const side of both) gate(side)
    // One opaque metal draw for the names, cases, nosings and screens.
    const names = pomoneNames(beam)
    const batch = mergeGeometries([names, caseCrests(), stairCaps(), ...reliefs, screens()])
    batch.name = names.name
    const metal = lead.clone()
    metal.vertexColors = true
    place(batch, metal, 0, 0, 0, 1, 1, 1, 0xffffff)
    const lettering = mergeGeometries(signs)
    lettering.name = 'Pomone signs'
    place(lettering, metal, 0, 0, 0, 1, 1, 1, 0xffffff)
    // A narrow mortise at each stop, and the deep threshold of the
    // dark exit. Recess the material behind the return of the metal.
    box(-1.54, 1.42, 6.893, 1.052, 0.034, 0.424, frame)
    box(0, 1.42, 7.016, 0.83, 2.78, 0.036, 0x3b3632)
    for (const s of both) {
      for (const x of [1.067, 2.013]) {
        box(s * x, 1.42, 6.98, 0.054, 2.21, 0.187, casing)
        box(s * x, 1.42, 7.08, 0.022, 2.21, 0.041, frame)
      }
      box(s * 1.54, 3.553, 7.004, 0.981, 0.061, 0.17, casing)
      box(s * 1.54, 3.662, 7.016, 0.978, 0.485, 0.034, 0x292825)
      box(s * 1.54, 3.918, 7.066, 0.846, 0.182, 0.016, 0x191718)
    }
    box(1.54, 1.42, 7.035, 0.98, 2.18, 0.027, 0x212022)
    // A reflective surface slightly in front of each solid glazing unit.
    // Keep it in closeCity to exclude it from its own local sky capture.
    place(frond, door, 1.54, 2.51, 7.051, 0.98, 2.18, 0.002, 0xffffff)
    for (const s of both)
      for (const x of [0.721, 2.349])
        place(frond, door, s * x, 2.81, 7.059, 0.536, 2.73, 0.002, 0xffffff)
    box(1.54, 1.42, 7.06, 0.989, 0.191, 0.058, grille)
    // ENTREE is shut. A fine dark joint runs round its leaf.
    for (const x of [1.095, 1.985]) box(x, 1.44, 7.075, 0.085, 2.13, 0.046, grille)
    box(1.54, 3.49, 7.075, 0.975, 0.08, 0.046, grille)
    // The central brass panel has a darker bevel just inside each bar.
    for (let j = -2; j <= 2; j++) box(j * 0.19 + 0.041, 1.42, 7.047, 0.033, 2.737, 0.041, casing)
    // The door lights catch different reflections in A47152S. Keep the
    // dark left aperture and set the neighbouring glazing in the metal frame.
    for (const side of both) {
      for (const x of [0.721, 2.349]) {
        place(
          cube,
          glass,
          x * side,
          2.81,
          7.038,
          0.548,
          2.734,
          0.017,
          x > 2 ? 0x2c2b29 : 0x22211f,
          0.017 * side,
        )
        box(x * side, 3.614, 7.054, 0.548, 0.022, 0.036, grille)
      }
      box(side * 1.544, 3.71, 7.045, 0.942, 0.362, 0.037, pane)
    }
    box(0, 1.42, 7.06, 0.845, 0.202, 0.08, steel)
    for (const s of both) box(s * 0.446, 1.42, 7.046, 0.06, 2.78, 0.03, grille)
    // Slim metal stops and reflective side lights. The depth of
    // these mouldings is inferred from the edge highlights.
    for (const s of both) {
      for (const x of [0.476, 0.961, 2.124, 2.563]) {
        box(s * x, 1.579, 7.053, 0.019, 2.498, 0.053, casing)
        box(s * x + 0.014, 1.584, 7.069, 0.009, 2.488, 0.035, steel)
      }
      for (const x of [0.721, 2.349]) {
        box(s * x, 1.42, 7.056, 0.516, 0.173, 0.054, grille)
        box(s * x, 1.583, 7.084, 0.524, 0.012, 0.025, frame)
      }
      box(s * 2.665, 4.236, 7.062, 0.017, 4.298, 0.077, steel)
      box(s * 1.544, 3.575, 7.085, 1.0, 0.13, 0.05, grille)
      box(s * 1.54, 4.078, 7.083, 0.927, 0.021, 0.042, casing)
    }
    // Both October plates show a short rising stroke beside SORTIE
    // and a long falling one on ENTREE. No matching bar in the east
    // sidelight. Seat both on the existing stops. Relief is estimated.
    beam(-0.961, 1.725, 7.0735, -0.476, 2.22, 7.0735, 0.023, 0.024, steel)
    beam(1.06, 2.79, 7.08, 2.04, 1.825, 7.08, 0.031, 0.034, steel)
    box(0, 4.145, 7.069, 5.34, 0.059, 0.087, steel)
    for (let k = -2; k <= 2; k++) box(k * 0.19, 1.42, 7.055, 0.065, 2.78, 0.075, steel)
    // October views and fig. 26. The head of the flight is about 0.63
    // of the first nosing. Use one 45-degree splay through all three
    // courses, ending at the straight pier behind each octagonal case.
    const { inner, throat, halfHead, foot, tread, landing, widths } = pomoneFront
    const splay = caseBack - throat,
      rise = landing / widths.length
    // Leaf on the uprights, laid in sheets a hand high and rubbed. Both October
    // plates show the seams, pale scuffs and dark brown between. The front skin
    // carries it as vertex paint.
    const leaves: T.BufferGeometry[] = []
    function gilt(x: number, y: number, z: number, w: number, h: number) {
      const nx = Math.max(2, Math.round(w / 0.011)),
        ny = Math.max(2, Math.round(h / 0.017))
      const g = new T.PlaneGeometry(w, h, nx, ny).translate(x, y + h / 2, z + 0.0012)
      const at = g.attributes.position
      const seed = x * 7.3 + z * 3.1
      const paint = new Uint8Array(at.count * 3)
      const c = new T.Color()
      for (let i = 0; i < at.count; i++) {
        const [u, v] = [at.getX(i) + seed, at.getY(i)]
        const course = (v + 0.012 * cloud(u * 9, v)) / 0.118
        const sheet = Math.floor(course)
        const worn = cloud(u * 7 + sheet * 5.7, v * 4.3 + seed)
        let t = 0.12 + 0.3 * worn + 0.22 * cloud(sheet * 13.1, seed * 5)
        // Scuffs run mostly upright. A seam is a thin broken pale line.
        const scuff = cloud(u * 62, v * 34) * 0.6 + cloud(u * 24 + 9, v * 6) * 0.4
        if (scuff > 0.6) t += (scuff - 0.6) * 2.6 * worn
        if (course - sheet < 0.13 && cloud(u * 31, sheet * 3.3) > 0.5) t += 0.13
        c.setHex(mix(0x352c1f, 0xb3a98c, Math.min(1, t)))
        paint.set([c.r * 255, c.g * 255, c.b * 255], i * 3)
      }
      g.setAttribute('color', new T.BufferAttribute(paint, 3, true))
      leaves.push(g.applyMatrix4(local))
    }
    for (const s of both) {
      box(s * 1.54, 3.6, 7.06, 1.04, 0.063, 0.08, grille)
      for (const x of [1.005, 2.075]) box(x * s, 1.42, 7.064, 0.105, 2.78, 0.074, grille)
      box(s * 2.65, 1.42, 7.064, 0.05, 2.78, 0.07, casing)

      // Both October plates show the dark base continuing above the landing
      // to the gate jamb.
      const band = 0.24
      // The facing projects 12 mm. Its two butt joints and depth are inferred.
      // It ends behind the stair tower. CNAM-II-4, in June and from the corner, has
      // the wall down to one line along the hall and both salon faces.
      box(s * 4.6, 1.42, 7, 3.72, band, 0.024, base)

      // Clipped corners of the two staircase enclosures. Their successive
      // setbacks are visible in the section as well as the exterior view.
      for (const [z, foot, top] of [
        [9.45, 1.42, 6.14],
        [8.65, 6.14, topLanding],
        [7.88, topLanding, 8.4],
      ]) {
        const x = 4.66,
          post = 0.885,
          r = 1.545,
          wider = 0.14,
          middle = s * (x + wider / 2),
          span = 2 * r + wider
        const lower = foot === 1.42
        const y = lower ? foot + band : foot
        // One sheet closes the roof of each tier. The parts below all ended at
        // one height, where they fought for the same depth.
        const outline: number[][] = []
        if (lower) {
          box(middle, foot, (z + 7) / 2, span, band, z - 7, base)
          box(s * x, foot, z + 0.34, 2 * post, band, 0.69, base)
        }
        // Keep arc length continuous across the three inner west faces. The
        // bevel tip projects 18.82 mm beyond the return, leaving 26.62 mm
        // of the back of the diamond exposed. Phases wrap modulo 2.94 m.
        const west = lower && s < 0
        tile(
          middle,
          y,
          (z + 7) / 2,
          span,
          top - y,
          z - 7,
          west ? -1.08152 : 0.51,
          lower ? 0.88 : 0.45,
          west ? westTurn : 0,
          west ? 0.868 : 0,
          0,
          // Local overcast transfer relative to the district shelter.
          // Only the normal facing the gate receives the correction.
          lower ? [0.61, 1, -1, -s] : undefined,
        )
        // Fitting the same head and angle to both sill faces gives
        // a 3.23 m pitch and about 13 mm of vertical registration error.
        // The west drawing is packed 312 texels further across the same
        // 4 m sheet. Its upturn is heavier in both October exposures.
        const offset = (s < 0 ? 3 * 3.232 + 1.625 : 0) - 3.77
        const datum = s < 0 ? 0.013 : 0
        tile(
          s * x,
          y,
          z + 0.34,
          2 * post,
          top - y,
          0.69,
          lower ? datum : -0.39,
          0.49,
          lower ? breast : 0,
          lower ? offset : 0,
        )
        // The straight return continues the top of the clipped cap.
        // Keep the inner 80 mm overhang and the narrower 55 mm outer lip.
        box(middle - s * 0.0125, top - 0.15, (z + 7) / 2, span + 0.135, 0.125, z - 6.86, coping)
        for (const e of both)
          for (const at of [6.93, z]) outline.push([middle - s * 0.0125 + (e * (span + 0.135)) / 2, at])
        // The dark head crosses the entire pale face on both upper tiers.
        // Match its outer edge to the post so the last 35 mm are covered.
        const capWidth = 2 * post + (lower ? 0.08 : 0.15)
        // Both October exposures show a single intermediate value
        // over the dark underside. Hue and surface finish are estimates.
        const fascia = 0x857a63
        box(s * x, top - 0.15, z + 0.48, capWidth, 0.125, 0.59, fascia)
        for (const e of both) outline.push([s * x + (e * capWidth) / 2, z + 0.775])
        // A47152S and A47153S resolve two lower sills and five pitches.
        // The lower lights move towards the door within the existing posts.
        // The two short tiers share the pitch and have a continuous seat.
        const sill = lower ? 4.24 : y
        const centre = s * 4.645
        const pitch = 0.278
        const half = 2.5 * pitch
        const glassFace = z + 0.712
        const high = top - sill - 0.14
        // A single flat backing joins the five short pitches without
        // exposing slivers of white wall at neighbouring pane edges.
        const lastPane = lower ? 2 : 0
        for (let j = -lastPane; j <= lastPane; j++) {
          const glazing = place(
            cube,
            glass,
            centre + j * pitch,
            sill + (high + 0.01) / 2,
            z + 0.698,
            lower ? pitch : 2 * half,
            high + 0.01,
            0.016,
            lower ? 0x5d5b56 : 0x5a5955,
            lower ? 0.018 * Math.sin(j * 1.093 + s * 2.7 + foot * 2.4) : 0,
            lower ? 0.002 * Math.cos(j + 2 * foot) : 0,
          )

          // The common frame overlaps both ends by 5.5 mm. The
          // soffit covers the top 20 mm and projects 69 mm forward.
          openings.set(glazing, { repeats: 0, reveal: [half - 0.0055, 0.02, j * pitch, -0.069] })
        }
        // The lower metal reads darker than the glass on both exposures.
        // The central returns at the sill are visible but their height is uncertain.
        // Heights in fractions of the opening, widths in fractions of a pitch.
        // A47152S has short turns directly under each upper head and a second,
        // steeper set near y716 and y830. The toes behind the ledge are inferred.
        const folds = lower
          ? [
              [1, 0.82, 0.5],
              [0.89, 0.72, 0.5],
              [0.81, 0.63, 0.5],
              [0.72, 0.42, 0.5],
              [0.57, 0.21, 0.5],
              [0.51, 0, 0.41],
            ]
          : [
              [1, 0.8, 0.5],
              [1, 0.83, 0.24],
              [0.91, 0.7, 0.5],
              // A47152S and 53S, upper east opening. The three folds
              // land at different levels. The innermost pair is heavier
              // and continues under the sill, its hidden tips inferred.
              [0.77, 0.445, 0.5],
              [0.67, 0.25, 0.5],
              [0.595, 0, 0.41],
            ]
        // Finer lines lie halfway between the heavy ones, as in the west window.
        const fine = folds.slice(1).map((q, k) => q.map((v, i) => (v + folds[k][i]) / 2))
        for (let j = -2; j <= 2; j++) {
          const cx = centre + j * pitch
          for (const sign of both)
            for (const [peak, valley, width] of fine)
              beam(
                cx + sign * pitch * width,
                sill + valley * high,
                glassFace - 0.003,
                cx,
                sill + peak * high,
                glassFace - 0.003,
                0.008,
                0.022,
                0x67625a,
              )
          if (lower) beam(cx, sill, glassFace, cx, sill + high * 0.31, glassFace, 0.017, 0.026, 0x706b63)
          for (const sign of both)
            for (const [peak, valley, width] of folds)
              beam(
                cx + sign * pitch * width,
                sill + valley * high,
                glassFace,
                cx,
                sill + peak * high,
                glassFace,
                lower ? 0.016 : valley === 0 ? 0.02 : 0.014,
                0.026,
                lower ? 0x706b63 : 0x736d65,
              )
        }
        // In both exposures the outer face changes value partway up
        // each short tier. The four readings put the break about 55 cm
        // below the head. The inner faces stay pale. Finish inferred.
        function jamb(
          at: number,
          face: number,
          width: number,
          depth: number,
          end: number,
          outer: boolean,
        ) {
          const split = top - 0.55
          if (outer && !lower) {
            box(at, y, face, width, split - y, depth, coping)
            box(at, split, face, width, end - split, depth, facing)
          } else {
            box(at, y, face, width, end - y, depth, lower ? casing : facing)
          }
          if (lower || outer) gilt(at, y, face + depth / 2, width, (lower ? end : split) - y)
        }
        for (const side of both) {
          box(centre + side * (half + 0.0145), sill, glassFace - 0.008, 0.04, high, 0.051, frame)
          // The narrow jamb meets the projecting post on both sides.
          const edge = centre + side * (half + 0.0315)
          const trim = (x * s + side * (post - 0.073) - edge) * side
          // Continue the trim to the base even where the case hides the foot.
          jamb(edge + side * trim * 0.5, glassFace - 0.016, trim, 0.038, sill + high, side === s)
        }
        box(
          centre,
          sill - (lower ? 0.046 : 0.026),
          glassFace - 0.013,
          half * 2 + 0.102,
          lower ? 0.056 : 0.052,
          0.075,
          frame,
        )
        for (const side of both) {
          const a = side * s * post
          // A47152S/53S. Keep the inner square, the width of the opening,
          // and the depth of each step. On the other edge rotate a rectangle
          // about the same front arris so its outer corner meets the wider
          // return. The two diagonals cut off on either side are similar.
          const tip = 0.96 / Math.SQRT2,
            run = side > 0 ? tip + wider : tip,
            inset = (tip * tip) / run,
            pivot = s * x + a + (s * (run - inset)) / 2,
            tilt = Math.atan2(run, tip) / rad,
            angle = s > 0 ? tilt : 90 - tilt,
            length = Math.hypot(run, tip),
            stub = (length * tip) / run,
            w = s > 0 ? stub : length,
            d = s > 0 ? length : stub,
            // Preserve pigment station at the junction with the jamb.
            edge = x + post,
            adjust =
              side < 0
                ? 0
                : s * ((edge - z - tip) / Math.SQRT2 - (edge * run - (z + tip) * tip) / length)
          if (lower) {
            box(pivot, foot, z, w, band, d, base, angle)
            box(x * s + a, foot, z + 0.706, 0.15, band, 0.091, base)
          }
          // A47152S/53S show a pale vertical above both landings and a
          // dark return. Split the same 91 mm section for the face finish.
          if (lower) {
            box(x * s + a, y, z + 0.706, 0.15, top - y, 0.091, casing)
            gilt(x * s + a, y, z + 0.7515, 0.15, top - 0.15 - y)
          } else {
            box(x * s + a, y, z + 0.699, 0.15, top - 0.15 - y, 0.077, casing)
            jamb(x * s + a, z + 0.7445, 0.15, 0.014, top - 0.15, side > 0)
          }
          // Preserve the fitted tile pitch on the returns. The two
          // exposed outer diagonals have individual paintings.
          if (lower && s > 0 && side > 0) {
            tile(pivot, y, z, w, top - y, d, -0.07 + adjust, 0.79, 3.114, -0.173, angle)
          } else if (lower && s < 0 && side > 0) {
            tile(pivot, y, z, w, top - y, d, 0.51 + adjust, 0.59, westOuter, 0.82, angle)
          } else if (top === topLanding && side === s) {
            // Inner west and outer east, keeping their different bevel lengths.
            const phase = s < 0 ? 1.27216 : 0.68 + adjust
            tile(
              pivot,
              y,
              z,
              w,
              top - y,
              d,
              phase,
              s < 0 ? 0.54 : 0.5,
              middleBevel,
              s < 0 ? 316 : 460,
              angle,
            )
          } else if (foot === topLanding && s > 0 && side > 0) {
            tile(pivot, y, z, w, top - y, d, 0.68 + adjust, 0.45, upperEast, 316, angle)
          } else if (foot === topLanding && s < 0 && side < 0) {
            // A47152S/53S. The pale diagonal belongs to this face alone.
            tile(x * s + a, y, z, 0.96, top - y, 0.96, 1.27216, 0.45, westDots, 0.94, 45)
          } else {
            const turn = west && side < 0
            const inner = lower && s > 0 ? 1.2699 : 0.51
            const phase = side < 0 ? (s > 0 ? inner : 1.27216) : s > 0 ? 0.68 : 0.51
            tile(
              pivot,
              y,
              z,
              w,
              top - y,
              d,
              phase + adjust,
              lower ? (s < 0 ? 0.59 : 1) : 0.45,
              turn ? westTurn : lower && side < 0 ? eastTurn : 0,
              turn ? -0.16648 : lower && side < 0 ? 3.018 : 0,
              angle,
            )
          }
          // A47152S/53S show a dark reveal and close pale repeats on the
          // clipped faces, below a lighter coping. Centre the row on the
          // actual diagonal so that its pitch survives the unequal runs.
          const cap = lower ? 0.082 : 0.068
          box(pivot, top - cap, z, w + 0.07, cap - 0.025, d + 0.07, coping, angle)
          const [c, n] = [Math.cos(angle * rad), Math.sin(angle * rad)]
          for (const e of both)
            for (const f of both) {
              const [u, v] = [(e * (w + 0.07)) / 2, (f * (d + 0.07)) / 2]
              outline.push([pivot + u * c - v * n, z + u * n + v * c])
            }
          const depth = 0.03
          beadCourse(
            s * x + a + side * s * (run / 2 + (depth * tip) / (2 * length)),
            top - cap - 0.071,
            z + tip / 2 + (depth * run) / (2 * length),
            length,
            0.071,
            depth,
            -s * side * (90 - tilt),
            0xa59888,
            0.56,
          )
        }
        roofSheet(outline, top - 0.025, top + 0.012)
        box(s * x, top - 0.12, z + 0.76, 2 * post + 0.04, 0.046, 0.045, fascia)
      }
      box(
        (s * (6.485 + halfHead)) / 2,
        0,
        (6.995 + throat) / 2,
        6.485 - halfHead,
        1.42,
        throat - 6.995,
        base,
      )
      // The lit outer bevel continues unbroken through landing height in
      // both October plates. End the straight bearing at its front arris.
      const outer = 5.75,
        side = splay * Math.SQRT2
      box((s * (inner + outer)) / 2, 0, (throat + caseBack) / 2, outer - inner, 1.42, splay, base)
      box(s * inner, 0, throat, side, 1.42, side, base, 45)
      box(s * outer, 0, 10, 0.965, 1.58, 0.965, base, 45)
      const centre = s * caseX
      const front = caseZ + 0.645
      box(centre, 0, (caseBack + front) / 2, 1.29, 1.3, front - caseBack, base)
      const edge = flat / Math.cos(Math.PI / 8)
      for (let j = 0; j < 8; j++) {
        group(centre, 0, caseZ, -45 * j - 22.5, () => {
          box(0, 1.42, edge + 0.005, 0.049, 0.977, 0.04, casing)
          for (const side of both) box(side * 0.026, 1.427, edge + 0.022, 0.012, 0.957, 0.02, 0xc0b7a8)
        })
        group(centre, 0, caseZ, -45 * j, () => {
          for (const side of both)
            beam(
              0,
              1.454,
              flat + 0.004,
              side * (flat * Math.tan(Math.PI / 8) - 0.05),
              1.582,
              flat + 0.004,
              0.009,
              0.01,
              0x6f7470,
            )
        })
      }
    }
    // The platform butts against the ninth cap. Their former 132 mm
    // overlap placed two different finishes on the same horizontal plane.
    const back = throat - 0.302,
      head = 2 * halfHead
    // It starts at the hall, whose plinth is as high.
    box(0, 0, (back + 7) / 2, head, 1.42, back - 7, base)
    const skins = mergeGeometries(leaves)
    skins.name = 'Pomone gilded uprights'
    place(skins, metal, 0, 0, 0, 1, 1, 1, 0xffffff)
    // The running inlay has its own two returns, vertical face and
    // angled band across the tread, all in one repeated profile. The
    // edge of the nosing separates each riser from the tread.
    tileShape.name = 'Pomone stair inlay'
    // Cap the whole perimeter. The underside sits in the nosing and the
    // upright has its own two buried returns. Each edge keeps a hard normal.
    const indices = tileShape.index!.array
    const face = [...indices.slice(0, 12), ...indices.slice(24, 30)]
    const cap = [...indices.slice(0, 18), ...indices.slice(24)]
    for (const [key, attr] of Object.entries(tileShape.attributes)) {
      const n = attr.itemSize
      // Duplicate the X faces and the outward Z face for the riser.
      const values = new Float32Array(36 * n)
      values.set(attr.array)
      values.set(attr.array.slice(0, 8 * n), 24 * n)
      values.set(attr.array.slice(16 * n, 20 * n), 32 * n)
      tileShape.setAttribute(key, new T.BufferAttribute(values, n))
    }
    // Set the tread strips 13.12 mm back, just behind the eased edge.
    // Keep the vertical strips in the original riser plane. Stop at
    // 301.696 mm so the back is also seated where the flight flares.
    const frontStop = 0.01,
      backStop = 0.992
    const vertices = tileShape.attributes.position
    for (let i = 0; i < vertices.count; i++) {
      const front = vertices.getZ(i) > 0
      if (i < 24) {
        vertices.setY(i, vertices.getY(i) > 0 ? (rise + 0.002 - 0.0645) / 0.129 : 0.5)
        vertices.setZ(i, front ? frontStop : -backStop)
      } else vertices.setZ(i, front ? 0 : -0.05)
    }
    tileShape.setIndex([...cap, ...face.map((i) => (i < 8 ? i + 24 : i + 16))])
    tileShape.clearGroups()
    // Shearing the top keeps each strip flush across the whole width
    // of a riser. The buried returns slope only at the back.
    function strip(
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      dx: number,
      c: number,
    ) {
      const m = place(tileShape, finishes.bronze, x, y, z, w, h, d, c)
      m.elements[8] = -dx
    }
    // The plan (fig. 26) shows nested chevrons across the platform.
    // Their number, density and depth are less legible than the pitch.
    const span = backStop + frontStop
    for (const z of [7.17, 7.65, 8.38]) {
      for (let i = -7; i < 7; i++) {
        const dx = i % 2 ? 0.4 : -0.4
        strip(
          (i + 0.5) * 0.4 - ((backStop - frontStop) * dx) / (2 * span),
          // 4 mm proud of the platform, or the two would flicker.
          1.41037,
          z + (0.76 * backStop) / span,
          0.046,
          0.0189,
          0.76 / span,
          dx / span,
          0x999285,
        )
      }
    }
    // Two flared courses, four parallel ones and the three splayed
    // courses at the throat. The cap projects 18 mm ahead of the riser.
    for (const [k, w] of widths.entries()) {
      const z = foot - 0.02 - tread * k,
        y = k * rise
      box(0, 0, z - 0.14, w, y + 0.129, 0.284, 0x8b8476)
      // The pier tops are level with the final nosing. Stop flush on both sides.
      // Seven repeats in each of A47152S and A47153S. Front-to-back
      // offsets in centimetres. A faint gap between pale strips does not
      // necessarily indicate another dark strip. Continue only the bands
      // identified on both plates. Tread interpolation remains estimated.
      const [dark, pale] = [
        [[-16, -17.5, 8, 13.5], []],
        [[-17.5, -20, 13.5, 18.5], []],
        [
          [-20, -22, 18.5, 24],
          [-6, -9, 0, -3.5, 6.5, 7],
        ],
        [
          [-22, -24.5, 24, 31],
          [-3.5, -7.5, 7, 14],
        ],
        [
          [-24.5, -25.5, 31, 38],
          [-7.5, -12, 14, 23],
        ],
        [
          [-25.5, -27.5, 6.5, 1.5, 38, 43.5],
          [-12, -17, 23, 32],
        ],
        [
          [-36.5, -41.5, -27.5, -30.5, 1.5, -5.5, 14.5, 24.5],
          [-17, -22.5, 32, 32],
        ],
        [
          [-30.5, -36, -5.5, -12, 24.5, 33.5],
          [-37.5, -41.3, -22.5, -28, 4.5, -2, 14.5, 24.5],
        ],
        [
          [-12, -19.5, 33.5, 40],
          [-28, -34, -2, 0, 24.5, 30],
        ],
      ][k]
      for (let i = -6; i <= 6; i++) {
        function tiles(row: number[], width: number, c: number) {
          for (let j = 0; j < row.length; j += 2) {
            const offset = row[j]
            const x = i * 0.8 + offset * 0.01
            if (Math.abs(x) + width * 0.5 > w * 0.5) continue
            const lean = 0.01 * (row[j + 1] - offset) * (0.288 / 0.28)
            strip(
              x,
              y + 0.0645,
              z + 0.004,
              width,
              0.129,
              0.288,
              T.MathUtils.clamp(x + lean, -(w - width) / 2, (w - width) / 2) - x,
              c,
            )
          }
        }
        tiles(dark, 0.043, 0x4d4a46)
        tiles(pale, k === 2 ? 0.023 : 0.044, k === 2 ? 0xaba69d : 0xd6d0c5)
      }
    }
  }
  // An even border behind the coping, higher on the roof than on the salons.
  // A45587S/88S and A47152S/53S.
  const planted = (sow: () => void) => within(new T.Matrix4().multiplyMatrices(hall.matrix, local), sow)
  const hedge = (y: number, z: number, w: number, roof = false) =>
    planted(() => terraceRow(0, y, z, w, { depth: 0.42, rise: roof ? 0.8 : 0.72 }))
  // A45587S/88S show the right jamb at x154 and an upright at x89.
  // A47096S confirms the shorter title and common head above them.
  // Roux-Spitz fig. 26 gives one four-part opening in the dining room.
  function gardenOpening() {
    windows.add(place(cube, stone, 0, 2.83, 8.4, 3.14, 2.82, 2.84, wall))
    // The wall runs on under the window as a low sill, before a dark flower box
    // (CNAM-II-4). A45587S has the top of the box at y1379.
    tile(0, 1.42, 9.45, 3.14, 0.1, 0.94, 1.0245, 0.69, 3.1605, -0.193)
    box(0, 1.52, 9.86, 3.14, 0.215, 0.09, base)
    // The last light is much closer in value to the plaster than its
    // muntins in both June exposures. Assume pale backing behind glass.
    const railFinish = 0x8a775d
    const glazing = place(cube, glass, 0, 1.735 + 2.505 / 2, 9.832, 3.12, 2.505, 0.026, 0xa3a19a)
    // The glass reaches the lintel here. The reveal is 75 mm deep.
    openings.set(glazing, { repeats: 0, reveal: [1.528, 0, 0.075, 0] })
    for (const s of both) box(s * 1.55, 1.735, 9.868, 0.044, 2.505, 0.1, railFinish)
    for (const x of [-0.775, 0, 0.775]) box(x, 1.735, 9.868, 0.034, 2.505, 0.062, railFinish)
    for (const [y, h] of [
      [2.09, 0.048],
      [2.99, 0.022],
      [3.485, 0.038],
    ])
      box(0, y, 9.857, 3.08, h, 0.036, railFinish)
    letters('AU BON MARCHE', 4.31, 3.27, 0.2, 9.928, 0.02, 0xb2ab9e)
  }
  function wing(side: number) {
    // The rear salon return and the two recessed garden fronts
    // show the same scallops, staggered dots and small stepped edge.
    const garden =
      side === 180
        ? [0.795 - 6.98, -5.82 - 0.445, 1, 1]
        : side === 270
          ? [0.29, -5.82 - 0.49, 0.966, 1]
          : undefined
    const inset = side === 270 ? [2.8 * 0.953 + 0.73, -8.24 * 0.953 - 2.9, 0.953, 0.953] : undefined
    // Preserve the full-height outer corners and the paint phase across cuts.
    for (const [r, y, h, c] of [
      [10, 0, 1.42, base],
      [9.92, 1.42, 4.4, wall],
      [10, 5.82, 0.18, lip],
    ]) {
      const w = 8.4
      // A47152S, rising steps at (2088,1106) and (2089,1436).
      // Fit one square repeat on the east salon and assume it on the others.
      if (c === wall && side === 270) {
        for (const s of both)
          tile(s * 2.885, y, 8.45, 2.63, h, 2.94, 1.0245, 0.69, 3.1605, -0.193, 0, garden)
        tile(0, 4.24, 8.45, 3.14, 1.58, 2.94, 1.0245, 0.69, 3.1605, -0.193, 0, garden)
        gardenOpening()
      } else if (c === wall) {
        // Cut round the three lights, which stand 14 cm back in the wall.
        const cut = (x: number, from: number, width: number, height: number) =>
          tile(x, from, (r + 6.98) / 2, width, height, r - 6.98, 1.0245, 0.69, 3.1605, -0.193, 0, garden)
        for (const s of both) {
          cut(s * 3.4575, y, 1.485, h)
          cut(s * 1.08, y, 1.05, 3.05)
        }
        cut(0, y + 3.05, 5.43, h - 3.05)
      } else box(0, y, (r + 6.98) / 2, w, h, r - 6.98, c)
    }
    // A45587S and A45588S. The upper room steps in on both sides.
    // Return the coping to the width below along the pavilion wall.
    if (inset) {
      // Two nested edges above the hedge. Model a stepped blind recess.
      // The glazing, if any, and the lower edge are not resolved.
      tile(-1.745, 6, 7.55, 2.11, 2.24, 1.14, 0.51, 0.69, 0, 1, 0, inset)
      tile(1.535, 6, 7.55, 2.53, 2.24, 1.14, 0.51, 0.69, 0, 1, 0, inset)
      tile(-0.21, 7.55, 8.02, 0.96, 0.69, 0.2, 0.51, 0.69, 0, 1, 0, inset)
      box(-0.21, 6, 7.45, 0.96, 2.24, 0.94, wall)
      for (const s of both) box(-0.21 + s * 0.415, 6, 7.975, 0.13, 1.55, 0.11, wall)
      box(-0.21, 7.39, 7.975, 0.7, 0.16, 0.11, wall)
    } else {
      // A45587S/88S. The 1.14 m return above the hedge shows the
      // descending saw and broken ledge at the left inset's pitch.
      const turn = side === 180 ? [2.33 - 6.98 * 0.953, -8.24 * 0.953 - 1.29, 0.953, 0.953] : undefined
      tile(0, 6, 7.55, 5.6, 2.24, 1.14, 0.51, 0.69, 0, 1, 0, turn)
    }
    box(0, 8.24, 7.59, 5.74, 0.16, 1.22, lip)
    hedge(6, 9.38, 7.64)
    for (const s of both) group(s * 3.69, 0, 8.72, 90, () => hedge(6, 0, 1.52))
    // A47152S/53S. Continue the planting to the inner corner on the
    // front-facing return of the dining salon, above the existing coping.
    if (side === 270) group(-3.65, 0, 7.64, 90, () => hedge(6, 0, 0.82))
    if (side !== 270)
      for (const x of [-2.16, 0, 2.16]) {
        const z = 9.78
        windows.add(box(x, 1.42, z, 1.12, 3.05, 0.027, curtain))
        box(x, 1.42, z + 0.03, 0.034, 3.05, 0.034, sash)
        for (const y of [2.18, 2.94, 3.7]) box(x, y, z + 0.03, 1.1, 0.036, 0.034, sash)
        for (const a of both) box(x + 0.537 * a, 1.42, z + 0.03, 0.036, 3.05, 0.045, sash)
        for (const y of [1.42, 4.434]) box(x, y, z + 0.03, 1.1, 0.036, 0.045, sash)
      }
    // Butt the front strip against the inner edges of the side returns.
    beadCourse(0, 5.752, 9.946, 2 * (4.223 - 0.052 / 2), 0.073, 0.07)
    // A45587S. The same row runs under the whole of the upper coping.
    beadCourse(0, 8.185, 8.142, 2 * (2.83 - 0.075 / 2), 0.055, 0.05)
    for (const side of both) {
      beadCourse(side * 4.223, 5.752, 8.476, 2.94, 0.073, 0.052, -90 * side)
      box(side * 3.53, 8.244, 7.018, 1.34, 0.152, 0.076, lip)
      beadCourse(side * 3.5275, 8.189, 7.012, 1.32, 0.055, 0.05)
      beadCourse(side * 2.83, 8.185, 7.598, 1.188, 0.055, 0.075, -90 * side)
    }
    if (side === 180) letters('AU BON MARCHE', 4.815, 4.72, 0.225, 9.94, 0.024, 0xc9bfac)
  }
  box(0, 0, 0, 14, 1.42, 14, base)
  envelope()

  // The roof round the open lantern.
  const roof = new T.Shape(
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([x, y]) => new T.Vector2(7.135 * x, 7.135 * y)),
  )
  const [long, short] = [5.05, (5.05 * half) / reach]
  roof.holes.push(
    new T.Path(
      [
        [short, long],
        [long, short],
        [long, -short],
        [short, -long],
        [-short, -long],
        [-long, -short],
        [-long, short],
        [-short, long],
      ].map(([x, y]) => new T.Vector2(x, y)),
    ),
  )
  const lid = new T.ExtrudeGeometry(roof, { depth: 0.196, bevelEnabled: false }).rotateX(-Math.PI / 2)
  lid.setIndex([...Array(lid.attributes.position.count).keys()])
  place(lid, stone, 0, 9.454, 0, 1, 1, 1, lip)
  for (const side of both) {
    beadCourse(0, 9.382, side * 7.024, 14.1, 0.072, 0.052, side > 0 ? 0 : 180)
    beadCourse(side * 7.024, 9.382, 0, 2 * (7.024 - 0.052 / 2), 0.072, 0.052, -90 * side)
  }
  // Short planters flanking the steps and returning along the rear
  // corner. Keep the salon windows and the terrace approach clear.
  for (const s of both) {
    box(s * 6.55, 0, 8.7, 1.88, 0.34, 4.95, bedStone)
    group(s * 6.55, 0, 0, 0, () => {
      // Low before the taller row along the wall. A47152S.
      for (let j = 0; j < 6; j++)
        planted(() => terraceRow(0, 0.34, 8.95 + j * 0.4, 1.7, { depth: 0.34, rise: 0.66 }))
    })
  }
  group(7.48, 0, -7.48, -135, () => {
    box(0, 0, 0, 8.34, 0.29, 2.81, wall)
    planted(() => salonBorder(8.02, 2.78, 0.28))
  })
  for (const side of [90, 180, 270]) group(0, 0, 0, side, () => wing(side))
  for (const side of [0, 90, 180, 270])
    group(0, 0, 0, side, () => {
      hedge(9.65, 6.48, 12.6, true)
    })
  // The coping projects 120 mm over each face. The glass sits back from
  // its surround, just in front of the continuous inner octagon.
  // The projecting edge reads close to the cap in both October views.
  // Shade the soffit through its orientation rather than a dark fascia.
  drum(eave, reach, 0.105, facing)
  drum(eave + 0.105, reach - 0.014, 0.046, lip)
  drum(eave + 0.151, reach - 0.24, 12.84 - eave - 0.151, wall)
  for (let j = 0; j < 8; j++)
    group(0, 0, 0, 45 * j, () => {
      const cut = j % 2 === 1
      const face = cut ? corner : plane
      const w = cut ? Math.SQRT2 * plane - corner : Math.SQRT2 * corner - plane
      const glassEdge = cut ? cutHalf : broadHalf
      const inside = cut ? cutInside : core
      const d = face - inside + 0.008
      // The regular field continues on the jambs and unseen heads.
      const chart =
        j === 6
          ? [-0.172, 0.76, 2.661, 12.75]
          : j === 5
            ? [1.083, 0.76, 2.425, 11.561]
            : [0.128, 0.76, 2.425, 11.446]
      function panel(x: number, y: number, width: number, height: number) {
        const m = place(cube, stone, x, y + height / 2, face - d / 2, width, height, d, wall)
        // Three heads can be read in the paired plates. From the garden
        // the diagonal repeats the front curl. The long face has a saw.
        if (y === head && j === 0) charts.set(m, [-0.125, 0.76, 2.425, 532])
        else if (y === head && j === 5) charts.set(m, [0.965, 0.76, 2.425, 533])
        else if (y === head && j === 6) charts.set(m, [-0.172, 0.76, 2.661, 644])
        else charts.set(m, chart)
      }
      const open = head - sill
      const glazing = place(
        cube,
        glass,
        0,
        sill + open / 2,
        inside + 0.012,
        2 * glassEdge + 0.016,
        open,
        0.031,
        pane,
      )
      // Half-clear width, head drop, then distances from glass to the
      // outer edges of the jamb and head. The latter differ by 40 mm.
      const recess = face - (inside + 0.012 + 0.031 / 2)
      openings.set(glazing, {
        repeats: cut ? 0 : 16,
        reveal: [glassEdge - 0.001, 0.02, recess + 0.057, recess + 0.017],
      })
      box(0, 9.65, face - d / 2, 2 * w, sill - 9.65, d, wall)
      panel(0, head, 2 * w, eave - head)
      // One pale arris between neighbouring pairs. The exposed width
      // follows the light interval in A45588S. Bury its back in both faces.
      box(w, 9.65, face, 0.132, eave - 9.65, 0.18, lip, -22.5)
      box(0, head - 0.02, face - 0.032, 2 * glassEdge + 0.018, 0.024, 0.098, casing)
      for (const s of both) {
        panel((s * (w + glassEdge)) / 2, sill, w - glassEdge, open)
        box(s * (glassEdge + 0.035), sill, face + 0.016, 0.072, open, 0.082, lip)
        if (!cut) box(s * muntin, sill, inside + 0.054, muntinWidth, open, muntinDepth, steel)
        // A47152S/53S and A45587S/88S show two pale ribs with three
        // darker intervals. Approximate the unmeasured return in plaster.
        const centre = w - 0.17
        place(
          cube,
          stone,
          s * centre,
          (9.65 + eave) / 2,
          face + 0.02,
          0.256,
          eave - 9.65,
          0.064,
          0xaaa092,
        )
        for (const offset of [-0.0535, 0.0535])
          box(s * (centre + offset), 9.65, face + 0.068, 0.065, eave - 9.65, 0.06, lip)
      }
    })
  entrance()
  place(mergeGeometries(sheets), lead, 0, 0, 0, 1, 1, 1, coping)
  // Whether a wall in the way of the rooms belongs to one of the shell's
  // blocks. Walls that hide things from the eye must not count these.
  const at = new T.Vector3()
  const hollow = (m: T.Matrix4) =>
    [
      [0, 0],
      [0.5, 0],
      [-0.5, 0],
      [0, 0.5],
      [0, -0.5],
    ].some(([x, z]) => insidePomone(at.set(x, 0, z).applyMatrix4(m)))
  const bounds = staticBatches()
  const color = new T.Color()
  for (const [mat, list] of bins)
    for (const [g, b] of list) {
      const mesh = new T.InstancedMesh(mat === stone || mat === glass ? g.clone() : g, mat, b.m.length)
      if (mat === glass) {
        const counts = new T.InstancedBufferAttribute(new Float32Array(b.m.length), 1)
        const reveal = new T.InstancedBufferAttribute(new Float32Array(b.m.length * 4), 4)
        b.m.forEach((matrix, i) => {
          const row = openings.get(matrix)
          if (row) {
            counts.setX(i, row.repeats)
            reveal.set(row.reveal, 4 * i)
          }
        })
        mesh.geometry.setAttribute('repeats', counts)
        mesh.geometry.setAttribute('reveal', reveal)
      }
      if (mat === stone) {
        const chart = new T.InstancedBufferAttribute(new Float32Array(4 * b.m.length), 4)
        b.m.forEach((matrix, i) => {
          const entry = charts.get(matrix)
          if (entry) chart.set(entry, i * 4)
        })
        mesh.geometry.setAttribute('cladding', chart)
        const garden = new T.InstancedBufferAttribute(new Float32Array(4 * b.m.length), 4)
        b.m.forEach((matrix, i) => {
          const entry = gardenCharts.get(matrix)
          if (entry) garden.set(entry, 4 * i)
        })
        mesh.geometry.setAttribute('gardenChart', garden)
      }
      mesh.userData.customFinish = true
      // Of other shapes any may be cut.
      mesh.userData.hollow = b.m.map((m) => g !== cube || hollow(m))
      mesh.userData.open = b.m.map((m) => mat === glass || windows.has(m))
      if (mat === door) mesh.layers.set(closeCity)
      for (let i = 0; i < b.m.length; i++) {
        mesh.setMatrixAt(i, b.m[i])
        mesh.setColorAt(i, color.setHex(b.c[i]))
      }
      // The embedded strips rise only 2 mm above the tread. Their deep
      // returns should receive shadow without darkening neighbouring tiles.
      mesh.receiveShadow = true
      mesh.castShadow = g !== tileShape
      bounds(mesh)
      hall.add(mesh)
    }
  scene.add(hall)
  if (finishes.pomoneCloth) pomoneHall(scene, hall.matrix, finishes.pomoneCloth)
}
