import * as T from 'three'
import { airLightGLSL, airUniforms } from '../light/air.ts'
import { lasting, openings, softer, sparser } from './joined.ts'
import bounceGrid from '../baked/bounceGrid.json' with { type: 'json' }
import { paneMasks } from './paneMask.ts'
import { quality } from './quality.ts'
import { renderStatic } from './staticBatches.ts'
import { viewTarget } from './viewTarget.ts'

// What everything flat and shiny mirrors: the river, still water, shop windows, silvered letters. To all of them
// one question is put, what stands in the direction that the eye sees in it, and there are two answers.
//
// Those planes that send most of the light of this picture to the eye get a true mirror: the fair drawn once more
// from the eye's own image behind them, for this very picture, cut to the part that they fill. Each is a pass
// through the fair, so there is a fixed number of them, by the dial (`planes`), and all lie in one sheet.
// Everything else has the soft light of the place from that side (src/light/air.ts), which is right in brightness and
// colour everywhere. Between the two a plane fades by how much it sends, never by time.

/** Something flat that mirrors, in world space. */
export type Shiny = {
  /** The way it faces, and how far along that it lies. */
  normal: T.Vector3
  offset: number
  /** Its pieces: flat, without dents, corners in order. */
  pieces: T.Vector3[][]
  /** How far those that share a mirror may lie in front of or behind each other, in metres, from first to last. */
  stepped: number
  /** Metres from the plane at which the mirrored world begins, so that rims around it don't cover it. */
  rim?: number
  /** The share of the light that it sends back to whoever looks straight at it. */
  sends: number
  /** How far it turns a ray aside at most, in radians. */
  astray: number
  /** How wide it blurs at least what it gives back, in radians. Its mirror has no finer dots than that needs. */
  blurs?: number
  /** Two planes that hold all that can be seen in it. */
  between?: (
    eye: T.Vector3,
    view: T.Frustum,
    into?: [T.Plane, T.Plane],
  ) => [T.Plane, T.Plane] | undefined
  /** Whether something large hides it from the eye, or hides a box from its image. */
  hidden?: (eye: T.PerspectiveCamera, view: T.Frustum) => boolean
  hides?: (image: T.Vector3, box: T.Box3) => boolean
}
/** With what each piece sends, as silvered letters may lie in the plane of a clear pane. */
type Own = Omit<Shiny, 'sends'> & { boxes: T.Box3[]; box: T.Box3; sends: number[]; hindmost: number }

/** No more planes than this at any place of the dial: the arrays in the shaders have a fixed length. */
const most = 4
const places = Math.min(most, Math.round(quality.planes))
// A mirror lies in the sheet at a multiple of this, so that its softer copies hold nothing of its neighbours.
const grid = 32,
  softest = Math.log2(grid)
const even = (v: number) => Math.ceil(v / grid) * grid
const rows = even(quality.mirrors)
/** The sheet has room for a whole view, and for half of one more beside it. */
const sheet = { wide: even(quality.mirrors * 2.4), high: even(quality.mirrors * 1.4) }
// What sends less than so much of the picture's light shows the soft light of the place alone, and from twice as much on
// its mirror alone. Half as much let a pool that fills a thousandth of the picture cost a whole second pass.
const least = 0.001
/**
 * How many times the error of the view a mirror may have that sends so much of the light. Three times as much as shows
 * in the view can hardly be seen in a pane. What sends a third or more is drawn as well as the view.
 */
export const rougher = (sends: number) => Math.max(1, Math.min(8, 1 / sends) / 3)

const list = <V>(make: () => V) => Array.from({ length: most }, make)
export const mirrorUniforms = {
  mirrorSheet: { value: null as T.Texture | null },
  mirrorDeep: { value: null as T.Texture | null },
  mirrorProject: { value: list(() => new T.Matrix4()) },
  mirrorPlane: { value: list(() => new T.Vector4()) },
  // Where it lies in the sheet.
  mirrorPart: { value: list(() => new T.Vector4(0, 0, 1, 1)) },
  // How much of it counts, how far off its plane something still belongs to it, and its dots for a slope of one.
  mirrorHas: { value: list(() => new T.Vector3()) },
}

const { sky } = bounceGrid
/** The second answer alone, for finishes that have the light of their place already. */
export const storedGLSL = `const vec3 openSky=vec3(${sky.join()});
// What stands on one side, from the light of the place: as bright as all that falls on a face turned there, spread
// over the half round that it comes from.
vec3 storedLight(vec3 at,vec3 ray){
  vec3 falls=openSky;
  #ifdef SOFT
    vec4 got;
    float known=softLight(at,ray,got);
    falls=mix(falls,got.rgb,known);
  #endif
  return falls*.3183;
}
`
/** For fragment shaders. Ask \`mirrored\`, or the pieces that it is made of. */
const mirrorGLSL = `
uniform sampler2D mirrorSheet,mirrorDeep;
uniform mat4 mirrorProject[${most}];uniform vec4 mirrorPlane[${most}],mirrorPart[${most}];uniform vec3 mirrorHas[${most}];
// Which mirror a face has, the nearest of those in its plane, or -1.
int mirrorOf(vec3 at,vec3 face){
  int found=-1;
  float nearest=1e3;
  for(int i=0;i<${most};i++){
    float off=abs(dot(at,mirrorPlane[i].xyz)-mirrorPlane[i].w);
    if(mirrorHas[i].x>0.&&dot(face,mirrorPlane[i].xyz)>.999&&off<min(nearest,mirrorHas[i].y)){ found=i;nearest=off; }
  }
  return found;
}
vec2 mirrorSpot(int i,vec2 u,float soft){
  vec2 rim=.5*exp2(soft)/vec2(textureSize(mirrorSheet,0));
  return clamp(mirrorPart[i].xy+clamp(u,0.,1.)*mirrorPart[i].zw,mirrorPart[i].xy+rim,mirrorPart[i].xy+mirrorPart[i].zw-rim);
}
// What stands at a place of a mirror, from 0 to 1 both ways, and its depth there.
vec3 mirrorLight(int i,vec2 u,float soft){
  soft=clamp(soft,0.,${softest.toFixed(1)});
  return textureLod(mirrorSheet,mirrorSpot(i,u,soft),soft).rgb;
}
float mirrorDepth(int i,vec2 u){ return 2.*textureLod(mirrorDeep,mirrorSpot(i,u,0.),0.).r-1.; }
// A place of the surface as its mirror has it. What lies off the shared plane keeps the way of its rays.
vec4 mirrorFrom(int i,vec3 at){
  return mirrorProject[i]*vec4(at-2.*(dot(at,mirrorPlane[i].xyz)-mirrorPlane[i].w)*mirrorPlane[i].xyz,1.);
}
// Where a ray that waves or uneven glass turned aside meets what stands there.
vec2 mirrorMeets(int i,vec3 at,vec3 straight,vec3 ray){
  vec4 from=mirrorFrom(i,at),away=mirrorProject[i]*vec4(straight,0.);
  float deep=mirrorDepth(i,from.xy/from.w*.5+.5),
    far=clamp((from.z-deep*from.w)/min(deep*away.w-away.z,-1e-6),0.,3000.);
  vec4 end=from+far*(mirrorProject[i]*vec4(ray,0.));
  return end.xy/max(end.w,1e-4)*.5+.5;
}
#ifndef SOFT
//STORED
#endif
${storedGLSL}// How many dots of its mirror so many metres of it are, or 0 without one.
float mirrorSoft(vec3 at,vec3 face,float wide){
  int i=mirrorOf(at,face);
  return i<0 ? 0. : wide*mirrorHas[i].z/max(.1,distance(at,cameraPosition));
}
// What a face mirrors along a ray. \`face\` is the plane's own, without waves.
vec3 mirrorOn(vec3 at,vec3 face,vec3 ray,float soft){
  int i=mirrorOf(at,face);
  float has=0.;
  vec3 seen=vec3(0.);
  if(i>=0){
    vec2 u=mirrorMeets(i,at,reflect(normalize(at-cameraPosition),face),ray),rim=min(u,1.-u)*mirrorPart[i].zw*vec2(textureSize(mirrorSheet,0));
    has=mirrorHas[i].x*smoothstep(-6.,-2.,min(rim.x,rim.y));
    seen=mirrorLight(i,u,soft);
  }
  return has<1. ? mix(storedLight(at,ray),seen,has) : seen;
}
`
type Shader = { uniforms: Record<string, T.IUniform>; fragmentShader: string }
/** Gives a program the mirrors and the light of the place, before all that uses them. */
export function mirrorsFor(shader: Shader) {
  Object.assign(shader.uniforms, mirrorUniforms, airUniforms)
  return mirrorGLSL.replace('//STORED', airLightGLSL())
}
/**
 * The same for a material whose whole program is its own. What mirrors tells the picture where it lies, clear glass
 * too: whatever works with the picture's depth afterwards, as the shade in corners does (hollows.ts), means the surface
 * that the light comes from, and not a curtain behind it.
 */
export function mirrors(material: T.ShaderMaterial) {
  material.depthWrite = true
  Object.assign(material.uniforms, mirrorUniforms, airUniforms)
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = mirrorsFor(shader) + shader.fragmentShader
  }
  return material
}

/** Planes that are one become one: panes of a row of shops, basins of one height. */
export function planesOf(all: Shiny[]) {
  const found: Own[] = []
  for (const one of all) {
    const boxes = one.pieces.map((piece) => new T.Box3().setFromPoints(piece))
    const same = found.find(
      (f) =>
        !one.hidden &&
        !f.hidden &&
        f.normal.dot(one.normal) > 0.99995 &&
        Math.max(f.offset, one.offset) - Math.min(f.hindmost, one.offset) <
          Math.min(f.stepped, one.stepped),
    )
    if (!same) {
      const box = boxes.reduce((sum, b) => sum.union(b), new T.Box3())
      const sends = boxes.map(() => one.sends)
      found.push({ ...one, pieces: [...one.pieces], boxes, box, sends, hindmost: one.offset })
      continue
    }
    same.pieces.push(...one.pieces)
    same.boxes.push(...boxes)
    same.sends.push(...boxes.map(() => one.sends))
    same.astray = Math.max(same.astray, one.astray)
    same.blurs = Math.min(same.blurs ?? 0, one.blurs ?? 0)
    for (const box of boxes) same.box.union(box)
    // The mirrored world begins in front of the foremost.
    const from = Math.max(same.offset + (same.rim ?? 0), one.offset + (one.rim ?? 0))
    same.offset = Math.max(same.offset, one.offset)
    same.hindmost = Math.min(same.hindmost, one.offset)
    same.rim = from - same.offset
  }
  return found
}

const corner = new T.Vector4()
/**
 * A piece as the eye sees it: cut at the sides of a view that is `beyond` larger, its box there from -1 to 1, and the
 * share of the view that it fills.
 */
export function seenOf(piece: T.Vector3[], clip: T.Matrix4, beyond: T.Vector2) {
  const cut = (wide: number, high: number) => {
    let shape = piece.map(({ x, y, z }) => {
      corner.set(x, y, z, 1).applyMatrix4(clip)
      return [corner.x, corner.y, corner.w]
    })
    for (const [x, y, w, c] of [
      [0, 0, 1, -0.02],
      [1, 0, wide, 0],
      [-1, 0, wide, 0],
      [0, 1, high, 0],
      [0, -1, high, 0],
    ]) {
      const inside = (p: number[]) => x * p[0] + y * p[1] + w * p[2] + c
      shape = shape.flatMap((a, i) => {
        const b = shape[(i + 1) % shape.length]
        const [p, q] = [inside(a), inside(b)]
        const between = p < 0 !== q < 0 ? [a.map((v, k) => v + ((b[k] - v) * p) / (p - q))] : []
        return p < 0 ? between : [a, ...between]
      })
    }
    return shape.map(([x, y, w]) => [x / w, y / w])
  }
  const shape = cut(beyond.x, beyond.y)
  if (shape.length < 3) return
  const box = new T.Box2()
  for (const [x, y] of shape) box.expandByPoint(new T.Vector2(x, y))
  const inView = cut(1, 1)
  const twice = inView.reduce((sum, [x, y], i) => {
    const [u, v] = inView[(i + 1) % inView.length]
    return sum + x * v - u * y
  }, 0)
  return { box, share: Math.abs(twice) / 8 }
}

/** Puts `mirror` where the eye's image behind a plane is. */
const [right, up, back] = [new T.Vector3(), new T.Vector3(), new T.Vector3()],
  stood = new T.Vector3()
export function behind(
  eye: T.PerspectiveCamera,
  normal: T.Vector3,
  offset: number,
  mirror: T.PerspectiveCamera,
) {
  eye.matrixWorld.extractBasis(right, up, back)
  for (const axis of [right, up, back]) axis.reflect(normal)
  mirror.matrixWorld.makeBasis(right.negate(), up, back)
  stood.setFromMatrixPosition(eye.matrixWorld)
  stood.addScaledVector(normal, -2 * (stood.dot(normal) - offset))
  mirror.matrixWorld.setPosition(stood)
  mirror.matrixWorld.decompose(mirror.position, mirror.quaternion, mirror.scale)
  mirror.matrixWorldInverse.copy(mirror.matrixWorld).invert()
  mirror.near = eye.near
  mirror.far = eye.far
  mirror.coordinateSystem = eye.coordinateSystem
  mirror.projectionMatrix.copy(eye.projectionMatrix)
  // Left and right change places in a mirror, for a shifted lens too.
  mirror.projectionMatrix.elements[8] *= -1
}
const plane = new T.Plane(),
  side = new T.Vector4(),
  far = new T.Vector4(),
  lens = new T.Matrix4()
/** Lets it see only a part of its picture, and nothing behind the plane. */
export function narrow(
  mirror: T.PerspectiveCamera,
  { min, max }: T.Box2,
  normal: T.Vector3,
  offset: number,
) {
  const x = 2 / (max.x - min.x),
    y = 2 / (max.y - min.y)
  const proj = mirror.projectionMatrix
  proj.premultiply(
    lens.makeScale(x, y, 1).setPosition((-(max.x + min.x) * x) / 2, (-(max.y + min.y) * y) / 2, 0),
  )
  const e = proj.elements,
    inverse = mirror.projectionMatrixInverse.copy(proj).invert()
  plane
    .setComponents(normal.x, normal.y, normal.z, -offset - 0.002)
    .applyMatrix4(mirror.matrixWorldInverse)
  side.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant)
  far.set(Math.sign(side.x), Math.sign(side.y), 1, 1).applyMatrix4(inverse)
  side.multiplyScalar(2 / side.dot(far))
  e[2] = side.x
  e[6] = side.y
  e[10] = side.z + 1
  e[14] = side.w
  inverse.copy(proj).invert()
}

/** Schlick's approximation: how much of the light comes back at this angle. */
const sent = (straight: number, head: number) => straight + (1 - straight) * (1 - Math.min(1, head)) ** 5

type Wish = {
  one: Own
  /** Where the foremost of its pieces that the eye sees lies. Close to a row of panes some stand behind the eye. */
  offset: number
  part: T.Box2
  parts: T.Box2[]
  gives: number
  sends: number
}
/** What each plane gives to a picture, those first that give most. */
export function wishes(
  planes: Own[],
  eye: T.PerspectiveCamera,
  view: T.Frustum,
  hidden: (box: T.Box3) => boolean = () => false,
) {
  const clip = new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse)
  const from = new T.Vector3().setFromMatrixPosition(eye.matrixWorld)
  const { elements } = eye.projectionMatrix
  const middle = new T.Vector3(),
    beyond = new T.Vector2()
  const found: Wish[] = []
  for (const one of planes) {
    const stands = from.dot(one.normal)
    if (!view.intersectsBox(one.box) || one.hidden?.(eye, view)) continue
    beyond.set(1 + one.astray * elements[0], 1 + one.astray * elements[5])
    const part = new T.Box2(),
      parts: T.Box2[] = []
    let gives = 0,
      fills = 0,
      offset = -Infinity
    one.pieces.forEach((piece, i) => {
      const box = one.boxes[i]
      // Panes of a row lie a little in front of and behind each other, and close by only some are seen.
      const lies = piece[0].dot(one.normal),
        ahead = stands - lies
      if (ahead < 0.01 || !view.intersectsBox(box) || hidden(box)) return
      const seen = seenOf(piece, clip, beyond)
      if (!seen) return
      const away = Math.max(ahead, box.getCenter(middle).distanceTo(from))
      gives += seen.share * sent(one.sends[i], ahead / away)
      fills += seen.share
      offset = Math.max(offset, lies)
      // In the mirror left and right have changed places.
      const { min, max } = seen.box
      const own = new T.Box2(new T.Vector2(-max.x, min.y), new T.Vector2(-min.x, max.y))
      own.min.x = Math.max(-beyond.x, own.min.x - one.astray * elements[0])
      own.min.y = Math.max(-beyond.y, own.min.y - one.astray * elements[5])
      own.max.x = Math.min(beyond.x, own.max.x + one.astray * elements[0])
      own.max.y = Math.min(beyond.y, own.max.y + one.astray * elements[5])
      parts.push(own)
      part.union(own)
    })
    if (gives > least) found.push({ one, offset, part, parts, gives, sends: gives / fills })
  }
  return found.sort((a, b) => b.gives - a.gives)
}
/** How much of its own mirror each of the first shows, so that none comes or goes at once. */
export function trusted(gives: number[], room = places) {
  const next = Math.max(least, gives[room] ?? 0)
  return gives
    .slice(0, room)
    .map((own) => T.MathUtils.smoothstep(own, next, Math.max(2 * least, 1.5 * next)))
}

/** How many dots high the mirror of a whole view is: three to what its surface blurs into one, and `rows` at most. */
export const linesOf = (blurs = 0, lens: number) => Math.min(rows, 6 / Math.max(1e-6, blurs * lens))

/** Lays mirrors of these sizes into the sheet, each at a multiple of `grid`, and tells their scale. */
export function laid(sizes: { w: number; h: number }[], { wide, high } = sheet) {
  const tall = sizes.reduce((sum, { h }) => sum + h, 0)
  const scale = Math.min(
    1,
    wide / Math.max(...sizes.map(({ w }) => w)),
    (high - grid * (sizes.length - 1)) / tall,
  )
  let y = 0
  return sizes.map(({ w, h }) => {
    const own = { w: Math.max(4, Math.floor(w * scale)), h: Math.max(4, Math.floor(h * scale)), y }
    y += even(own.h)
    return own
  })
}

export type Look = {
  renderer: T.WebGLRenderer
  scene: T.Scene
  eye: T.PerspectiveCamera
  view: T.Frustum
  hidden?: (box: T.Box3) => boolean
}
/** `layers` are those that the mirrors show beside the first. */
export function reflections(all: Shiny[], layers: number[]) {
  const planes = planesOf(all)
  let target: T.WebGLRenderTarget | undefined
  const room = (renderer: T.WebGLRenderer) => {
    if (target) return target
    target = new T.WebGLRenderTarget(sheet.wide, sheet.high, {
      ...viewTarget,
      generateMipmaps: true,
      minFilter: T.LinearMipmapLinearFilter,
      resolveDepthBuffer: true,
      depthTexture: new T.DepthTexture(sheet.wide, sheet.high, T.FloatType),
    })
    target.scissorTest = true
    // Made at once, while it says that it has softer copies, or it gets no room for them.
    renderer.initRenderTarget(target)
    return target
  }
  // A plane keeps its place, and with it its camera, as long as it has one.
  const held: (Own | undefined)[] = Array(places).fill(undefined)
  const cameras = held.map(() => {
    const camera = new T.PerspectiveCamera()
    camera.matrixAutoUpdate = camera.matrixWorldAutoUpdate = false
    for (const layer of layers) camera.layers.enable(layer)
    lasting.add(camera)
    sparser.set(camera, quality.sparse)
    return camera
  })
  const windows = held.map(() => [] as T.Frustum[])
  const { mirrorSheet, mirrorDeep, mirrorProject, mirrorPlane, mirrorPart, mirrorHas } = mirrorUniforms
  const none = () => {
    mirrorSheet.value = mirrorDeep.value = null
    for (const has of mirrorHas.value) has.set(0, 0, 0)
  }
  /** Draws the mirrors of this picture. Nothing of an earlier one is left in them. */
  function draw({ renderer, scene, eye, view, hidden }: Look) {
    const wanted = wishes(planes, eye, view, hidden)
    const trust = trusted(wanted.map(({ gives }) => gives))
    const chosen = trust.flatMap((has, i) => (has > 0 ? [{ ...wanted[i], has }] : []))
    // While they are drawn, whatever mirrors in them has the soft light of its place.
    none()
    held.forEach((one, i) => {
      if (!chosen.some((wish) => wish.one === one)) held[i] = undefined
    })
    if (!chosen.length) return
    for (const { one } of chosen) if (!held.includes(one)) held[held.indexOf(undefined)] = one
    const { aspect } = eye
    const sizes = laid(
      chosen.map(({ part, one }) => {
        const lines = linesOf(one.blurs, eye.projectionMatrix.elements[5])
        return {
          w: ((part.max.x - part.min.x) * lines * aspect) / 2,
          h: ((part.max.y - part.min.y) * lines) / 2,
        }
      }),
    )
    const onto = room(renderer),
      clears = renderer.autoClear
    renderer.autoClear = true
    const ends = chosen.map(({ one, offset, part, parts, sends, has }, n) => {
      const i = held.indexOf(one),
        camera = cameras[i],
        { w, h, y } = sizes[n],
        from = offset + (one.rim ?? 0)
      // Between two windows of a row stands a wall. What only that could show isn't sent.
      parts.forEach((own, k) => {
        behind(eye, one.normal, offset, camera)
        narrow(camera, own, one.normal, from)
        ;(windows[i][k] ??= new T.Frustum()).setFromProjectionMatrix(
          lens.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
          camera.coordinateSystem,
        )
      })
      behind(eye, one.normal, offset, camera)
      narrow(camera, part, one.normal, from)
      const looks = windows[i].slice(0, parts.length)
      const image = new T.Vector3().setFromMatrixPosition(camera.matrixWorld)
      paneMasks.set(
        camera,
        (box) => !one.hides?.(image, box) && looks.some((look) => look.intersectsBox(box)),
      )
      const sides = one.between?.(
        new T.Vector3().setFromMatrixPosition(eye.matrixWorld),
        view,
        openings.get(camera),
      )
      if (sides) openings.set(camera, sides)
      else openings.delete(camera)
      // Its error is that of the view, from the dial. Where it sends back little of the light, less of that shows.
      softer.set(camera, rougher(sends))
      onto.viewport.set(0, y, w, h)
      onto.scissor.copy(onto.viewport)
      // The softer copies are made once all stand in it.
      onto.texture.generateMipmaps = n === chosen.length - 1
      renderer.setRenderTarget(onto)
      renderStatic(renderer, scene, camera)
      return () => {
        mirrorProject.value[i].multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
        mirrorPlane.value[i].set(one.normal.x, one.normal.y, one.normal.z, offset)
        mirrorPart.value[i].set(0, y / sheet.high, w / sheet.wide, h / sheet.high)
        mirrorHas.value[i].set(has, one.stepped, (h / 2) * camera.projectionMatrix.elements[5])
      }
    })
    renderer.setRenderTarget(null)
    renderer.autoClear = clears
    for (const end of ends) end()
    mirrorSheet.value = onto.texture
    mirrorDeep.value = onto.depthTexture
  }
  return {
    planes,
    draw,
    /** Where they are drawn to, for programs that are made ahead. */
    sheet: room,
    /** What a mirror needs is made before anybody comes to one: a small one is drawn for each place. */
    ready(renderer: T.WebGLRenderer, scene: T.Scene) {
      const onto = room(renderer)
      none()
      for (const camera of cameras) {
        camera.position.set(0, 400, 0)
        camera.updateMatrix()
        camera.matrixWorld.copy(camera.matrix)
        camera.matrixWorldInverse.copy(camera.matrixWorld).invert()
        camera.coordinateSystem = renderer.coordinateSystem
        camera.updateProjectionMatrix()
        onto.viewport.set(0, 0, 4, 4)
        onto.scissor.copy(onto.viewport)
        renderer.setRenderTarget(onto)
        renderStatic(renderer, scene, camera)
        renderer.setRenderTarget(null)
      }
    },
  }
}
