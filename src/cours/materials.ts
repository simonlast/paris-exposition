import * as T from 'three'
import { treeSpan, uvSpan, type Finish } from './form.ts'
import { leadedGlass, plateGlass, windowGlass } from './glazing.ts'
import { fetchPicture, standIn } from '../paintings.ts'
import type { Finishes } from '../streetMaterials.ts'
import { made } from '../workshop/made.ts'
import { scanGLSL } from '../renderer/scans.ts'
import { crooked, crookedPars } from '../renderer/worn.ts'
import { siteOf } from '../renderer/site.ts'

// Repeating height fields drawn in code. Red is relative albedo, green the
// height used for shading, blue a slow mark of its own where one is given. Nothing here is traced from a photograph.
type Paint = (u: number, v: number) => [number, number, number?]
function paint(size: number, at: Paint) {
  const data = new Uint8Array(size * size * 4)
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const [tone, height, mark = 0] = at(i / size, j / size)
      const k = 4 * (j * size + i)
      data[k] = 255 * Math.min(1, Math.max(0, tone))
      data[k + 1] = 255 * Math.min(1, Math.max(0, height))
      data[k + 2] = 255 * Math.min(1, Math.max(0, mark))
      data[k + 3] = 255
    }
  return data
}
const field = (size: number, at: Paint) => texture(paint(size, at), size)
// The same for a field that takes long to draw, made by the build.
function slowField(name: string, size: number, at: Paint) {
  const { shapes } = made('field ' + name, () => ({
    shapes: [new T.BufferGeometry().setAttribute('texel', new T.BufferAttribute(paint(size, at), 4))],
  }))
  return texture(shapes[0].attributes.texel.array as Uint8Array<ArrayBuffer>, size)
}
function texture(data: Uint8Array<ArrayBuffer>, size: number) {
  const map = new T.DataTexture(data, size, size)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.anisotropy = 8
  map.needsUpdate = true
  return map
}
// Periodic value noise.
const hash = (x: number, y: number) => {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
function noise(u: number, v: number, nx: number, ny: number, salt = 0) {
  const x = u * nx,
    y = v * ny,
    i = Math.floor(x),
    j = Math.floor(y)
  const s = (t: number) => t * t * (3 - 2 * t)
  const fx = s(x - i),
    fy = s(y - j)
  const g = (a: number, b: number) =>
    hash((((i + a) % nx) + nx) % nx, ((((j + b) % ny) + ny) % ny) + salt * 131)
  return (g(0, 0) * (1 - fx) + g(1, 0) * fx) * (1 - fy) + (g(0, 1) * (1 - fx) + g(1, 1) * fx) * fy
}
// Grain runs along u. One repeat covers 1.6 m by 0.4 m.
const grain = () =>
  field(512, (u, v) => {
    const wander = 0.035 * (noise(u, v, 3, 4, 1) - 0.5)
    const y = (((v + wander) % 1) + 1) % 1
    const ring = 0.5 + 0.5 * Math.sin(2 * Math.PI * (9 * y + 1.6 * noise(u, y, 2, 5, 2)))
    const fibre = noise(u, y, 14, 190, 3)
    const pore = Math.max(0, noise(u, y, 40, 240, 4) - 0.72) * 2.4
    const tone = 0.4 + 0.19 * ring + 0.22 * fibre - 0.3 * pore
    return [tone, 0.5 + 0.25 * fibre + 0.12 * ring - 0.6 * pore]
  })
// Split bamboo in a two-over-two twill. One repeat is four strips each way.
const wicker = () =>
  field(256, (u, v) => {
    const n = 8
    const i = Math.floor(u * n),
      j = Math.floor(v * n)
    const over = (i + j) % 4 < 2
    const across = over ? v * n - j : u * n - i
    const along = over ? u * n : v * n
    const edge = Math.min(1, 7 * Math.min(across, 1 - across))
    const crown = Math.sin(Math.PI * across)
    const fibre = noise(over ? u : v, over ? v : u, 12, 96, 5)
    const tone = (over ? 0.58 : 0.4) + 0.2 * fibre
    return [tone * (0.45 + 0.55 * edge) + 0.03 * Math.sin(along), edge * (0.35 + 0.6 * crown)]
  })
// Twilled wool, thick threads over a coarse warp. One repeat is 24 cm.
// Slow marks run with u, the way people walk on it.
const druggetField = () =>
  field(1024, (u, v) => {
    const n = 96
    const lean = (((u * n + v * n) % 1) + 1) % 1
    const rib = Math.sin(Math.PI * lean)
    const fuzz = noise(u, v, 256, 256, 7)
    const yarn = noise(u, v, 24, 96, 8)
    const mark = 0.6 * noise(u, v, 9, 9, 9) + 0.4 * noise(u, v, 23, 23, 10)
    return [
      0.42 + 0.2 * rib + 0.2 * (fuzz - 0.5) + 0.16 * (yarn - 0.5),
      0.3 + 0.4 * rib + 0.25 * fuzz,
      mark,
    ]
  })
// Lime mortar with gravel in it, thrown at the wall and left. One repeat is 90 cm. Clots
// of three sizes lie over one another, thick in some places and thin in others, and
// their edges are torn. Between them shows the sandy coat below.
const pebbles = () =>
  slowField('pebbles', 512, (u, v) => {
    const tear = 0.016 * (noise(u, v, 61, 61, 6) - 0.5) + 0.007 * (noise(u, v, 149, 149, 5) - 0.5)
    const rip = 0.016 * (noise(u, v, 61, 61, 7) - 0.5) + 0.007 * (noise(u, v, 149, 149, 4) - 0.5)
    const cover = noise(u, v, 7, 7, 11)
    let height = 0,
      tint = 0.5
    for (const [n, share, tall, salt] of clots) {
      const x = (u + tear) * n,
        y = (v + rip) * n
      const [i, j] = [Math.floor(x), Math.floor(y)]
      for (let b = -1; b <= 1; b++)
        for (let a = -1; a <= 1; a++) {
          const p = ((i + a + n) % n) + salt,
            q = (j + b + n) % n
          if (hash(p, q + 300) > share * (0.5 + cover)) continue
          const r = 0.34 + 0.6 * hash(p, q + 700) ** 2
          const turn = 3.14 * hash(p, q + 400),
            [c, s] = [Math.cos(turn), Math.sin(turn)]
          const dx = x - i - a - hash(p, q + 500),
            dy = y - j - b - hash(p, q + 600)
          const d = Math.hypot(dx * c + dy * s, (dy * c - dx * s) * 1.5) / r
          if (d > 1) continue
          const h =
            tall * (1 - d ** 3) * (0.55 + 0.45 * hash(p, q + 800)) * (0.8 + 0.4 * (dx * s + dy * c))
          if (h > height) [height, tint] = [h, hash(p, q + 900)]
        }
    }
    const sand = noise(u, v, 210, 210, 8),
      crust = noise(u, v, 88, 88, 3)
    const relief = 0.14 + 0.6 * height + 0.13 * sand + 0.17 * crust
    return [
      0.27 + 0.22 * height + 0.2 * (tint - 0.5) + 0.16 * sand + 0.14 * crust + 0.14 * (cover - 0.5),
      relief,
    ]
  })
// Cells in one repeat, share of them that are filled, height, and the start of the dice.
const clots = [
  [23, 0.4, 1, 0],
  [47, 0.55, 0.62, 3000],
  [96, 0.6, 0.36, 7000],
] as const
// Mud render laid on by hand in short dabs, dragged sideways and left ragged
// (A45405 shows strokes of 3 to 8 cm). One repeat covers 1.7 m. Mean height
// .245, as the lime scan.
const daub = () =>
  slowField('daub', 1024, (u, v) => {
    const a = u + 0.02 * (noise(u, v, 11, 11, 7) - 0.5) + 0.006 * (noise(u, v, 90, 90, 6) - 0.5),
      b = v + 0.02 * (noise(u, v, 9, 12, 8) - 0.5) + 0.006 * (noise(u, v, 90, 90, 5) - 0.5)
    let height = 0
    for (const [nx, ny, share, tall, salt] of dabs) {
      const x = a * nx,
        y = b * ny,
        i = Math.floor(x),
        j = Math.floor(y)
      for (let q = -1; q <= 1; q++)
        for (let p = -1; p <= 1; p++) {
          const c = ((i + p + nx) % nx) + salt,
            r = (j + q + ny) % ny
          if (hash(c, r + 300) > share) continue
          const lean = 0.7 * (hash(c, r + 400) - 0.5),
            size = 0.55 + 0.4 * hash(c, r + 700)
          const dx = x - i - p - hash(c, r + 500),
            dy = y - j - q - hash(c, r + 600) + lean * dx
          const d = Math.hypot(dx, dy) / size
          if (d < 1)
            height = Math.max(
              height,
              tall * (1 - d ** 2.4) * (0.6 + 0.4 * hash(c, r + 800)) * (0.85 + 0.5 * dy),
            )
        }
    }
    const swell = noise(a + 1, b + 1, 13, 15, 9),
      crust = noise(u, v, 88, 104, 12),
      grit = noise(u, v, 230, 230, 11)
    const h = 0.12 + 0.18 * swell + 0.42 * height + 0.14 * crust + 0.12 * grit
    return [h, 0.245 + 0.85 * (h - 0.53)]
  })
// Cells across and up in one repeat, share that is filled, height, start of the dice.
const dabs = [
  [29, 36, 0.6, 1, 0],
  [55, 66, 0.7, 0.75, 3000],
  [109, 124, 0.65, 0.5, 7000],
] as const
// Smooth lime coat laid on with a steel float: wide shallow swells, the faint
// edges of its strokes, and a few pinholes. One repeat covers 2.6 m.
const floated = () =>
  field(1024, (u, v) => {
    const a = u + 0.04 * (noise(u, v, 5, 5, 21) - 0.5),
      b = v + 0.04 * (noise(u, v, 5, 5, 22) - 0.5)
    const swell = noise(a + 1, b + 1, 7, 8, 23) * 0.6 + noise(a + 1, b + 1, 17, 15, 24) * 0.4
    const edge = (nx: number, ny: number, salt: number) =>
      Math.max(0, 1 - 9 * Math.abs(noise(a + 1, b + 1, nx, ny, salt) - 0.5))
    const stroke = edge(9, 23, 25) * noise(u, v, 11, 11, 26)
    const pit = Math.max(0, noise(u, v, 210, 210, 27) - 0.93) * 6
    const h =
      0.7 * (swell - 0.5) +
      0.09 * stroke +
      0.05 * noise(u, v, 180, 180, 28) +
      0.035 * noise(u, v, 61, 97, 29) -
      0.2 * pit
    return [0.5 + h, 0.245 + 0.2 * h]
  })
// Diamond leading, in blue.
function leading() {
  const size = 256,
    data = new Uint8Array(size * size * 4)
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const u = (i + 0.5) / size,
        v = (j + 0.5) / size
      const d = (t: number) => Math.abs((((t % 1) + 1) % 1) - 0.5) * 2
      const bar = Math.max(d(u + v), d(u - v))
      const lead = Math.min(1, Math.max(0, (bar - 0.8) / 0.06))
      const k = 4 * (j * size + i)
      data[k] = data[k + 1] = 255
      data[k + 2] = 255 * lead
      data[k + 3] = 255
    }
  return texture(data, size)
}

// Restore the compact attributes that Form.geometry writes. Finishes that need
// a program of their own are named after it. The others share one below.
function packed<M extends Record<Finish, T.MeshStandardMaterial>>(materials: M) {
  for (const [name, material] of Object.entries(materials)) {
    const patch = material.onBeforeCompile
    material.name ||= 'cours-' + name
    // The light bake reads the paint without the shader. Tell it that these are roots.
    material.userData.roots = true
    if (material.userData.program !== shared) material.customProgramCacheKey = () => 'cours-' + name
    material.onBeforeCompile = (s, renderer) => {
      patch.call(material, s, renderer)
      // The macro goes after the shader library, whose functions have uv parameters.
      s.vertexShader = s.vertexShader
        .replace('void main() {', `#define uv (uv*${uvSpan}.)\nvoid main() {`)
        .replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb=color.rgb*color.rgb;')
    }
  }
  return materials
}
const shared = 'cours'
// What each finish does to the paint, in the order of its uniform.
const shades = `
  float bloom=0.,spangle=0.,bed=0.;
  // Scanned stone under plaster, stone and thrown mortar. tone.y of plain faces
  // says how much of it they take.
  float skin=finish==1?tone.y:finish==8?.3:0.;
  vec3 skinBump=vec3(0.);
  float skinDull=0.;
  // Brickwork in half bond, drawn from the metres in uv: u along the course and
  // v across it. Joints and bricks fade to their average before they get
  // smaller than a pixel, so that a wall far away stays calm.
  if(finish==9){
    vec2 at=vMapUv/vec2(.225,.055);
    float row=floor(at.y);
    at.x+=.5*mod(row,2.)+.07*sin(row*12.9898);
    vec2 cell=vec2(floor(at.x),row),part=fract(at);
    vec2 edge=min(part,1.-part)*vec2(.225,.055);
    float wide=max(length(dFdx(vMapUv)),length(dFdy(vMapUv)));
    vec4 kiln=fract(sin(vec4(dot(cell,vec2(127.1,311.7)),dot(cell,vec2(269.5,183.3)),
      dot(cell,vec2(419.2,371.9)),dot(cell,vec2(71.7,157.3))))*vec4(43758.5453,22578.1459,19642.349,31471.71));
    vec2 rough=texture2D(map,vMapUv*3.1).gg-.245;
    float d=min(edge.x,edge.y)+.006*rough.x;
    float joint=mix(1.-smoothstep(.0035-.5*wide,.0065+.5*wide,d),.2,smoothstep(.008,.026,wide));
    // A course is 5.5 cm high and needs three pixels to show its bricks one by one.
    float near=1.-smoothstep(.008,.028,wide);
    kiln=mix(vec4(.5),kiln,near);
    // Bricks of asbestos cement come out of one mould: pale, even, with a grey joint.
    bool moulded=tone.x>0.;
    // Hand-made bricks: most run from pink to orange, some are burnt blue-brown.
    vec3 fired=diffuseColor.rgb*(.74+.52*kiln.x)*mix(vec3(1.),vec3(1.12,.98,.8),kiln.y)
      *mix(vec3(1.),vec3(.97,.94,1.1),kiln.z);
    fired*=mix(.965,mix(1.,.62,smoothstep(.84,.97,kiln.w)),near);
    fired*=1.+1.3*rough.x+.6*(texture2D(map,vMapUv*.8).g-.245);
    vec3 lime=mix(diffuseColor.rgb*.75,vec3(.4,.355,.3),.6);
    if(moulded){
      fired=diffuseColor.rgb*(.95+.1*kiln.x)*mix(vec3(1.),vec3(1.02,1.,.965),kiln.y)*(1.+.5*rough.x+.35*(texture2D(map,vMapUv*.8).g-.245));
      lime=diffuseColor.rgb*tone.x;
    }
    diffuseColor.rgb=mix(fired,lime,joint);
    float stain=texture2D(weather,vec2(vSite.x-vSite.z*.83,vSite.y*.8)*.17).r;
    diffuseColor.rgb*=moulded?1.05-.13*stain:1.1-.26*stain;
    bed=(-.0045*joint+.004*rough.x+.0016*kiln.z)*near;
  }
  if(finish==1&&skin==0.){
    float lime=texture2D(map,vMapUv).g-.245;
    float broad=texture2D(map,vMapUv*.171+.37).g-.245;
    float run=texture2D(weather,vec2((vSite.x+vSite.z*1.31)*.9,vSite.y*.055)).r;
    float cloud=texture2D(weather,vec2(vSite.x-vSite.z*.83,vSite.y*.8)*.13).r;
    // Exhibition plaster of one season. Faint runs below the copings
    // and a thin splash line, never the grime of a standing street.
    // Limewash shows no runs, only soft patches: tone.y trades one for the other.
    float wall=1.-smoothstep(.4,.8,vUp);
    float splash=wall*(1.-smoothstep(0.,.42+.3*cloud,vSite.y));
    diffuseColor.rgb*=1.+tone.x*(lime+.7*broad)-.13*(1.-tone.y)*wall*(run-.35)-(.09+.1*tone.y)*(cloud-.35);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.8,.765,.7),splash*(.75-.6*tone.y));
  }
  if(finish==2||finish==7) diffuseColor.rgb*=tone.x+tone.y*texture2D(map,vMapUv).r;
  // Thrown mortar dries in faint patches and takes up earth at the foot of the wall.
  // Close to, A47999 and A48000 show an even tone with a fine relief, no stains.
  if(finish==8){
    float coat=mix(texture2D(map,vMapUv).r,texture2D(map,vMapUv.yx*.43+.31).r,.3);
    float damp=texture2D(weather,vec2(vSite.x-vSite.z*.83,vSite.y)*.21).r;
    float foot=1.-smoothstep(.05,.55+.9*damp,vSite.y);
    diffuseColor.rgb*=tone.x+tone.y*coat;
    // The light comes from above, so each clot shades the wall under it, more in a deeper coat.
    // The sky alone would leave it flat.
    // A second coat at another scale keeps the repeat of the map out of sight.
    vec2 over_=vec2(vMapUv.x*.73+vMapUv.y*.11,vMapUv.y*.73-vMapUv.x*.11)+.37;
    float turn=smoothstep(.3,.46,damp);
    float here=mix(texture2D(map,vMapUv).g,texture2D(map,over_).g,turn);
    float above=mix(texture2D(map,vMapUv+vec2(0.,.013)).g,texture2D(map,over_+vec2(0.,.011)).g,turn);
    float under=smoothstep(.02,.3,above-here)-.35*smoothstep(.02,.3,here-above);
    diffuseColor.rgb*=1.-(.55*under+.16*smoothstep(.5,.2,here))*clamp(.5*relief-.1,0.,1.)*(1.-vUp);
    float blotch=texture2D(weather,vec2(vSite.x+vSite.z*.79,vSite.y*1.1)*.83).r+.6*texture2D(weather,vec2(vSite.z-vSite.x*.71,vSite.y)*2.3).r;
    diffuseColor.rgb*=1.-.22*(damp-.35)-.14*(blotch-.56);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.76,.7,.61),foot*.8);
  }
  if(skin>0.){
    vec3 out_=normalize(vNormal)*mat3(viewMatrix);
    float hi=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)),lo=min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b));
    // Coloured paint covers the grain more than lime wash does.
    skin*=mix(.35,1.,1.-smoothstep(.35,.7,(hi-lo)/max(hi,.02)));
    isTrowelled=finish==1&&tone.y<.9?1.:0.;
    stoneSkin(stoneScans,wear,vSite,out_,vec2(0.),skin,diffuseColor.rgb,skinBump,skinDull);
    skinDull*=skin;
    // Edges lose their paint first, and here and there a corner of plaster.
    float chip,edge=wornEdge(stoneScans,vSite,out_,chip);
    diffuseColor.rgb*=1.+.08*edge-.38*chip;
    skinBump+=chip*.5*vec3(0.,-1.,0.);
  }
  if(WORN>0.&&skin<=0.&&(finish==1||finish==8||finish==9)){
    vec3 out_=normalize(vNormal)*mat3(viewMatrix),wx=dFdx(vSite),wy=dFdy(vSite);
    vec3 along=normalize(vec3(out_.z,0.,-out_.x)+vec3(1e-4,0.,0.)),across=abs(out_.y)>.72?normalize(cross(out_,along)):vec3(0.,1.,0.);
    wornStone(stoneScans,vSite,out_,vec2(dot(vSite,along),dot(vSite,across)),vec2(dot(wx,along),dot(wx,across)),vec2(dot(wy,along),dot(wy,across)),
      max(length(wx),length(wy)),along,across,diffuseColor.rgb,skinBump);
    float chip,edge=wornEdge(stoneScans,vSite,out_,chip);
    diffuseColor.rgb*=1.+min(WORN,2.)*(.05*edge-.25*chip);
  }
  // A season of shoes: long marks the way people walk, and dust between them.
  if(finish==7){
    float tread=texture2D(map,vMapUv*vec2(.29,.041)).b*.6+texture2D(map,vMapUv*vec2(.11,.023)+.3).b*.4;
    diffuseColor.rgb*=1.1-.42*smoothstep(.42,.78,tread);
  }
  if(finish==5) diffuseColor.rgb*=texture2D(map,vMapUv).rgb;
  if(finish==3){
    float ash=texture2D(map,vMapUv).g-.245;
    float kiln=texture2D(map,vMapUv*.21).g-.245;
    diffuseColor.rgb*=1.+1.1*ash+.8*kiln;
  }
  // Weathered zinc: a dull grey bloom, darker where water runs down the
  // slope (uv.x) and lighter carbonate where it dries.
  if(finish==4){
    spangle=texture2D(map,vMapUv*1.9).g-.245;
    bloom=texture2D(weather,vMapUv*vec2(.31,.37)+.13).r-.35;
    float runs=texture2D(weather,vMapUv*vec2(.09,1.7)).r-.35;
    diffuseColor.rgb*=1.+.5*spangle+.55*bloom-.42*runs;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.41,.40),clamp(.9*bloom+.12,0.,.4));
  }
  float timberRough=0.;
  float joint=0.;
  vec3 timberSlope=vec3(0.);
  if(finish==6){
    // Every part is cut from a tree: x runs up the trunk, y and z across it.
    vec3 tree=vTree.xyz*${treeSpan}.;
    vec3 treeX=dFdx(tree),treeY=dFdy(tree);
    vec3 cut=normalize(cross(treeX,treeY)+1e-12);
    float px=max(length(treeX),length(treeY));
    bool flat0=abs(cut.y)>abs(cut.z);
    float id=vTree.w;
    vec2 size=vec2(1./1.83,1./.915);
    vec2 at=vec2(tree.x,flat0?tree.z:tree.y)*size;
    at.y*=fract(id*7.)<.5?-1.:1.;
    at+=vec2(id*13.,id*29.);
    vec2 atX=vec2(treeX.x,flat0?treeX.z:treeX.y)*size,atY=vec2(treeY.x,flat0?treeY.z:treeY.y)*size;
    vec3 figure=textureGrad(map,at,atX,atY).rgb;
    figure*=4.*figure;
    // Boards of one stack differ in depth of colour, and each a little along it.
    float drift=texture2D(weather,vec2(tree.x*.23+id*5.,tree.y*.9+id*3.)).r-.35;
    diffuseColor.rgb*=pow(max(figure,vec3(.02)),vec3(tone.x))*(1.+.22*(fract(id*41.)-.5)+.22*drift);
    float pore=clamp(1.-figure.g,-.4,.6);
    // Sawn across: rings about the heart, darker and duller than the face.
    float sawn=smoothstep(.45,.75,abs(cut.x));
    if(sawn>0.){
      vec2 p=tree.yz;
      float wander=texture2D(weather,p*2.1+id).r;
      float ring=(length(p)+.006*wander)/.0031;
      float early=smoothstep(.35,.0,fract(ring))*(1.-smoothstep(.0007,.002,px));
      float ray=texture2D(map,vec2(length(p)*.3,atan(p.y,p.x)*3.)).g*2.;
      vec3 across=vec3(.62,.56,.50)*(1.-.42*early)*(.55+.45*ray);
      diffuseColor.rgb*=mix(vec3(1.),across/max(pow(max(figure,vec3(.02)),vec3(tone.x)),vec3(.05)),sawn);
      pore=mix(pore,.35+.3*early,sawn);
    }
    // Joints between blocks of parquet. uv is the place within one block.
    if(vMapUv.y>=7.5){
      vec2 block=vec2(vMapUv.x,vMapUv.y-8.);
      vec2 bx=dFdx(block),by=dFdy(block);
      vec2 step1=vec2(length(vec2(bx.x,by.x)),length(vec2(bx.y,by.y)));
      vec2 metres=vec2(length(vec2(treeX.x,treeY.x)),length(flat0?vec2(treeX.z,treeY.z):vec2(treeX.y,treeY.y)))/max(step1,vec2(1e-7));
      vec2 edge=min(block,1.-block)*metres;
      vec2 wide=max(vec2(.0005),.6*step1*metres);
      vec2 line=(1.-smoothstep(wide*.6,wide*1.4,edge))*.0005/wide;
      joint=max(line.x,line.y);
      // Some joints are packed with pale dust, others stand open and black.
      float packed=smoothstep(.3,.62,texture2D(weather,vSite.xz*.9+.4).r+.3*(fract(id*17.)-.5));
      diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.8*joint),vec3(.20,.18,.15),.55*joint*packed);
    }
    // Hands and clothes polish the wood, dust and old wax dull the corners.
    float touched=vColor.a*2.-1.;
    float smear=texture2D(weather,vSite.xz*1.7+vSite.y*vec2(1.3,.7)).r-.35;
    float grime=max(0.,-touched);
    // Pale oak soon shows where it was opened: brown streaks of open pores that run
    // for a hand's length, silver flecks across them, and skin and cloth darkening
    // what is used most. Bog oak is too black for any of it.
    float timberGloss=0.;
    float blond=smoothstep(.12,.32,vColor.g)*step(vMapUv.y,7.5)*(1.-sawn);
    if(blond>0.){
      vec2 run=vec2(tree.x,flat0?tree.z:tree.y)+id*vec2(3.1,1.7);
      float fineness=1.-smoothstep(.0012,.006,px);
      float streak=texture2D(weather,run*vec2(.55,17.)).r-.35,thread=texture2D(weather,run*vec2(1.7,61.)+.3).r-.35;
      float fleck=smoothstep(.62,.8,texture2D(weather,run.yx*vec2(5.,9.)+.7).r);
      float brown=clamp(.46+1.9*streak+2.2*thread*fineness+.9*drift,0.,1.);
      diffuseColor.rgb*=mix(vec3(1.),mix(vec3(1.18,1.14,1.09),vec3(.50,.40,.30),brown),blond);
      timberGloss=blond*.13;
      diffuseColor.rgb*=1.+.16*blond*fleck*fineness;
      float held=max(0.,touched)*clamp(.45+1.6*smear,0.,1.);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.70,.60,.49),.8*blond*held);
    }
    diffuseColor.rgb*=mix(vec3(1.),vec3(.24,.21,.19),grime*clamp(.9+smear,0.,1.));
    timberRough=clamp(tone.y+.35*pore+.30*smear+.25*grime-.22*max(0.,touched)-timberGloss,.16,1.);
    // A summer of shoes on the parquet: grit walked in from the garden lies as a
    // grey film across all blocks alike, thinnest where most feet pass, with
    // scratches of hobnails in it. A block never lies quite level with the next.
    vec3 laid=vec3(0.);
    if(vMapUv.y>=7.5){
      float broad=texture2D(weather,vSite.xz*.31+.17).r,patch1=texture2D(weather,vSite.zx*1.3+.6).r,fine=texture2D(weather,vSite.xz*6.7).r;
      float film=clamp(.30+1.3*(broad-.35)+1.2*(patch1-.35)+.9*(fine-.35),.03,.8);
      float seen=1.-smoothstep(.0008,.005,px),score=0.;
      if(seen>0.)
      for(int k=0;k<3;k++){
        float turn=float(k)*2.1+.6; vec2 way=vec2(cos(turn),sin(turn));
        vec2 g=vec2(dot(vSite.xz,way),dot(vSite.xz,vec2(-way.y,way.x)))*vec2(5.5,31.)+float(k)*7.3;
        g.x+=.5*floor(g.y);
        vec4 dice1=fract(sin(vec4(dot(floor(g),vec2(127.1,311.7)),dot(floor(g),vec2(269.5,183.3)),dot(floor(g),vec2(419.2,371.9)),dot(floor(g),vec2(71.7,157.3))))*43758.5453);
        vec2 c=fract(g)-.5;
        // Curved a little, tapering to both ends.
        float off=abs(c.y-.5*(dice1.x-.5)-1.1*(dice1.y-.5)*c.x-1.6*(dice1.z-.5)*c.x*c.x)/31.;
        float half1=.0007*(1.-4.*c.x*c.x)*step(.68,dice1.w);
        score=max(score,(1.-smoothstep(half1,half1+.0006+px,off))*step(.0001,half1)*(.4+.6*dice1.x));
      }
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.150,.128,.099)*(.8+.6*fine),film*(1.-.95*grime));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.27,.24,.20),.6*score*seen*smoothstep(.22,.5,patch1));
      timberRough=clamp(timberRough+.42*film-.06+.2*score*seen,.2,1.);
      laid=vec3(fract(id*53.)-.5,0.,0.)*.012+vec3(0.,0.,fract(id*97.)-.5)*.022;
    }
    // Open pores and raised fibre, then the slow waves a plane leaves.
    float close=1.-smoothstep(.0008,.003,px);
    vec2 stepX=vec2(0.,.0011),stepZ=vec2(.002,0.);
    float here=figure.g;
    float over=textureGrad(map,at+stepX,atX,atY).g;
    over*=4.*over;
    float slant=(over-here)*relief*close*(1.-sawn);
    timberSlope=(flat0?vec3(0.,0.,1.):vec3(0.,1.,0.))*slant*(fract(id*7.)<.5?1.:-1.)+laid;
  }`
export type CoursMaterials = Record<Finish, T.Material>
export function coursMaterials(finishes: Finishes): CoursMaterials {
  // Both thrown plasters read one map.
  const pebbled = pebbles()
  // One program for most finishes, with the finish chosen by a uniform. Chrome on
  // a Mac keeps only so many programs ready, so they are shared where they can be.
  type Look = {
    kind:
      'plain' | 'lime' | 'toned' | 'tile' | 'zinc' | 'print' | 'timber' | 'drugget' | 'thrown' | 'brick'
    map?: T.Texture
    // Repeats of the map in a metre, and how its tone and relief are applied.
    scale?: [number, number]
    tone?: [number, number]
    relief?: number
  }
  const kinds: Look['kind'][] = [
    'plain',
    'lime',
    'toned',
    'tile',
    'zinc',
    'print',
    'timber',
    'drugget',
    'thrown',
    'brick',
  ]
  const finish = (
    { kind, map = finishes.stucco.map!, scale = [1, 1], tone = [0, 0], relief = 0 }: Look,
    options: T.MeshStandardMaterialParameters,
  ) => {
    const m = new T.MeshStandardMaterial({
      vertexColors: true,
      map,
      normalMap: finishes.stucco.normalMap,
      normalScale: new T.Vector2(0, 0),
      ...options,
    })
    m.userData.program = shared
    // What the shader below makes of the paint on average, for the light bake.
    // Lime, tiles and zinc only stray about their own mean.
    m.userData.shade = ([r, g]: number[]) =>
      kind === 'print'
        ? undefined
        : kind === 'timber'
          ? (4 * g * g) ** tone[0]
          : kind === 'toned' || kind === 'drugget' || kind === 'thrown'
            ? tone[0] + tone[1] * r
            : 1
    m.customProgramCacheKey = () => shared
    m.onBeforeCompile = (s) => {
      s.uniforms.weather = { value: finishes.smudge }
      s.uniforms.stoneScans = { value: finishes.facade.stone }
      s.uniforms.wear = { value: finishes.facade.wear }
      s.uniforms.finish = { value: kinds.indexOf(kind) }
      s.uniforms.repeats = { value: new T.Vector2(...scale) }
      s.uniforms.tone = { value: new T.Vector2(...tone) }
      s.uniforms.relief = { value: relief }
      s.vertexShader =
        'attribute vec4 grain;uniform vec2 repeats;varying vec4 vTree;varying vec3 vSite;varying float vUp;\n' +
        crookedPars +
        s.vertexShader
          .replace(
            '#include <uv_vertex>',
            '#include <uv_vertex>\nvMapUv=uv*repeats;vNormalMapUv=vMapUv;',
          )
          .replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>${siteOf('vSite')}vUp=abs(normal.y);vTree=grain;${crooked('vSite')}`,
          )
      s.fragmentShader =
        'uniform sampler2D weather;uniform int finish;uniform vec2 tone;uniform float relief;varying vec4 vTree;varying vec3 vSite;varying float vUp;\nuniform sampler2D stoneScans,wear;\n' +
        scanGLSL +
        '\n' +
        s.fragmentShader
          .replace(
            'void main() {',
            T.ShaderChunk.bumpmap_pars_fragment
              .replace('#ifdef USE_BUMPMAP', '#if 1')
              .replace('uniform sampler2D bumpMap;', '')
              .replace('uniform float bumpScale;', '')
              .replaceAll('bumpMap', 'map')
              .replaceAll('vBumpMapUv', 'vMapUv')
              .replaceAll('bumpScale', 'relief')
              .replaceAll(').x', ').g') + '\nvoid main() {',
          )
          .replace('#include <map_fragment>', shades)
          .replace(
            '#include <normal_fragment_maps>',
            `#include <normal_fragment_maps>
            if(finish==2||finish==7||finish==8||(finish==1&&relief>0.)) normal=perturbNormalArb(-vViewPosition,normal,dHdxy_fwd(),faceDirection);
            if(skin>0.||WORN>0.) normal=normalize(normal+mat3(viewMatrix)*skinBump);
            if(finish==9) normal=perturbNormalArb(-vViewPosition,normal,vec2(dFdx(bed),dFdy(bed)),faceDirection);
            if(finish==6){
              // Turn the slope from the board's axes into the view, using how
              // both change across the screen.
              vec3 du=dFdx(vTree.xyz)*${treeSpan}.,dv=dFdy(vTree.xyz)*${treeSpan}.;
              vec3 pu=dFdx(-vViewPosition),pv=dFdy(-vViewPosition);
              float uu=dot(du,du),uv0=dot(du,dv),vv=dot(dv,dv),det=max(uu*vv-uv0*uv0,1e-20);
              float a=dot(du,timberSlope),b=dot(dv,timberSlope);
              // A thin offcut can lose one of its two directions to rounding.
              if(det>1e-3*uu*vv) normal=normalize(normal-(pu*(vv*a-uv0*b)+pv*(uu*b-uv0*a))/det);
            }`,
          )
          .replace(
            '#include <roughnessmap_fragment>',
            `#include <roughnessmap_fragment>
            if(skin>0.) roughnessFactor=clamp(roughnessFactor+skinDull,.4,1.);
            if(finish==4) roughnessFactor=clamp(roughnessFactor+.4*bloom+.3*spangle,.56,.9);
            if(finish==6) roughnessFactor=timberRough;`,
          )
    }
    return m
  }
  // Lime, cement and stone. `scan` is the share of the scanned stone they show, see
  // stoneSkin. Mud takes none and has its own ridges, `mottling` deep.
  const render = (scale: number, mottling: number, scan: number, roughness: number, rough = {}) => {
    const m = finish(
      { kind: 'lime', scale: [scale, scale], tone: [mottling, scan], ...rough },
      { roughness },
    )
    m.color.setScalar(0.8)
    return m
  }
  const plaster = render(1.05, 0, 0.8, 0.93)
  const roughcast = finish(
    { kind: 'thrown', map: pebbled, scale: [1.11, 1.11], tone: [0.75, 0.48], relief: 1.15 },
    { roughness: 0.95 },
  )
  // Coarse mud render, trowelled on by hand.
  const mud = render(0.59, 0.9, 0, 0.97, { map: daub(), relief: 1.9 })
  const limewash = render(0.385, 0.45, 0, 0.94, { map: floated(), relief: 2.4, tone: [0.45, 0.9] })
  // Whitewashed roughcast with a finer grain, as on the Spanish pavilion. The tone
  // leaves the paint as it is on average, so that lime wash stays below real white paint.
  const stucco = finish(
    { kind: 'thrown', map: pebbled, scale: [2.1, 2.1], tone: [0.71, 0.34], relief: 0.72 },
    { roughness: 0.95 },
  )
  // Lime thrown on by hand in thick clots, with dark pits between them, as on the village church.
  const spatter = finish(
    { kind: 'thrown', map: pebbles(), scale: [1.4, 1.4], tone: [0.82, 0.3], relief: 2.2 },
    { roughness: 0.96 },
  )
  const stone = render(1.7, 0, 1, 0.86)
  const wood = finish(
    { kind: 'toned', map: grain(), scale: [0.625, 2.5], tone: [0.32, 1.25], relief: 1.1 },
    { roughness: 0.82 },
  )
  // Solid oak, plain or black from centuries in a river. The paint gives the
  // colour, the scan its figure. See Form.board for how a part gets its grain.
  const oak = finish(
    { kind: 'timber', map: finishes.oak, tone: [0.45, 0.42], relief: 0.35 },
    { roughness: 0.5 },
  )
  const weave = finish(
    { kind: 'toned', map: wicker(), scale: [2.1, 2.1], tone: [0.2, 1.35], relief: 1.6 },
    { roughness: 0.78 },
  )
  const drugget = finish(
    { kind: 'drugget', map: druggetField(), scale: [4.2, 4.2], tone: [0.15, 1.75], relief: 1.2 },
    { roughness: 1 },
  )
  const tile = finish({ kind: 'tile', scale: [2.3, 2.3] }, { roughness: 0.52, metalness: 0.02 })
  // Thick wet-looking glaze that ran down in the kiln, on columns and glazed figures.
  const glaze = finish({ kind: 'tile', scale: [6.5, 0.7] }, { roughness: 0.17, metalness: 0.02 })
  const metal = finish({ kind: 'plain' }, { roughness: 0.55, metalness: 0.35 })
  const zinc = finish({ kind: 'zinc' }, { roughness: 0.7, metalness: 0.4 })
  const glass = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.07,
    metalness: 0,
    envMapIntensity: 1.5,
  })
  const lattice = new T.MeshStandardMaterial({
    vertexColors: true,
    map: leading(),
    roughness: 0.1,
    metalness: 0,
    envMapIntensity: 1.7,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    // The far facets first, then the near ones, or the far side would be
    // painted over the bright facets in front.
    forceSinglePass: false,
  })
  lattice.onBeforeCompile = leadedGlass
  // The bake lets the day through this glass, and it is drawn as bright as that day makes it.
  const milk = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.95,
    emissive: 0xfff6e8,
    emissiveIntensity: 0.3,
    side: T.DoubleSide,
  })
  milk.userData = { sheer: true, albedo: [0.62, 0.52, 1] }
  glass.onBeforeCompile = windowGlass
  // Old window glass, almost clear, faintly rippled.
  const pane = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.05,
    metalness: 0,
    envMapIntensity: 1.2,
    transparent: true,
    opacity: 0.1,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
  })
  // Clean glass scatters next to nothing. White panes in the sun looked milky.
  pane.color.setScalar(0.15)
  pane.onBeforeCompile = plateGlass
  const leaf = finish({ kind: 'plain' }, { roughness: 0.62, side: T.DoubleSide })
  // Hung cloths, all on one picture. See tools/britain_cloth.py.
  const prints = new T.Texture(standIn(0x8a7a66))
  prints.colorSpace = T.SRGBColorSpace
  prints.anisotropy = 8
  prints.needsUpdate = !!prints.image
  if (prints.image)
    void fetchPicture(prints, './paintings/britain-cloth.webp').catch((e) => console.warn(e))
  const cloth = finish({ kind: 'print', map: prints }, { roughness: 0.96, side: T.DoubleSide })
  const brick = finish({ kind: 'brick' }, { roughness: 0.9 })
  // Pale bricks of asbestos cement, as on Guimard's town hall. The tone is that of the joint.
  const cladding = finish({ kind: 'brick', tone: [0.6, 0] }, { roughness: 0.88 })
  return packed({
    brick,
    cladding,
    plaster,
    limewash,
    roughcast,
    mud,
    stucco,
    spatter,
    stone,
    wood,
    oak,
    weave,
    drugget,
    tile,
    glaze,
    metal,
    zinc,
    glass,
    lattice,
    milk,
    pane,
    leaf,
    cloth,
  })
}
