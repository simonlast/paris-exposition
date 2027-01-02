import { compileInTurns } from './prepare.ts'
import { freely } from '../marquetry/allowance.ts'
import { spent } from '../marquetry/handed.ts'
import { depthPainter, onlyDepth } from '../marquetry/depthPictures.ts'
import * as T from 'three'
import { castShadows } from './cast.ts'
import { byParts, leavesOut, softer, type joinParts } from './joined.ts'
import { lightKept } from '../light/name.ts'
import { squaresMissed } from './farShade.ts'
import { quality } from './quality.ts'
import { plainSun } from './plainLight.ts'
import { roomsAround } from '../light/roomEyes.ts'
import { outline } from '../world/fair.ts'
import type { View } from '../world/model.ts'

// A single map around the visitor, kept in square tiles. When the visitor walks on, the
// map moves by whole tiles along the light's axes and only those that are new are drawn,
// in place of those left behind: the picture runs on from one edge at the other. So the
// place of a wall in it stays the same, and no step costs a whole map.
const street = 48
const tiles = 16
const tile = (2 * street) / tiles
const fadeEnd = 38 / (2 * street)

// compileAsync on the colour scene omits Three's shadow materials. Both
// ordinary and instanced casters can first enter the sun's frustum during
// a walk. Prepare one representative per depth shader with the real lights.
// The temporary meshes share attributes, never enter the scene or draw.
export function prepareCasterPrograms(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.Camera) {
  const variants = new Set<string>()
  const group = new T.Group()
  scene.traverse((mesh) => {
    if (!(mesh instanceof T.Mesh) || !mesh.castShadow) return
    const m = mesh.material
    if (!(m instanceof T.MeshStandardMaterial)) return
    if (mesh.customDepthMaterial) {
      const { customDepthMaterial: own } = mesh
      if (variants.has(own.uuid)) return
      variants.add(own.uuid)
      const like = new (mesh instanceof T.InstancedMesh ? T.InstancedMesh : T.Mesh)(
        mesh.geometry,
        own,
        1,
      )
      group.add(like)
      return
    }
    // drawAlike turns some single meshes into sets of one.
    const instanced = !!(mesh as T.InstancedMesh).isInstancedMesh
    const { instanceColor } = mesh as T.InstancedMesh
    const side =
      m.shadowSide ??
      (m.side === T.DoubleSide ? T.DoubleSide : m.side === T.BackSide ? T.FrontSide : T.BackSide)
    const alphaTest = m.alphaToCoverage ? 0.5 : m.alphaTest
    const { map } = m
    const key = [
      side,
      instanced,
      instanced && !!instanceColor,
      !!map,
      !!alphaTest,
      mesh.geometry.hasAttribute('normal'),
    ].join('/')
    if (variants.has(key)) return
    variants.add(key)
    const depth = new T.MeshDepthMaterial({ side, map, alphaTest })
    if (!instanced) {
      group.add(new T.Mesh(mesh.geometry, depth))
      return
    }
    const representative = new T.InstancedMesh(mesh.geometry, depth, 0)
    representative.instanceColor = instanceColor
    group.add(representative)
  })
  return compileInTurns(renderer, scene, camera, group.children)
}

// Three gives each shadow map a colour picture that nothing reads. `onlyDepth` lets go of it
// before the first drawing.
function shadowTarget(
  { mapSize: { x, y } }: T.LightShadow,
  type: T.TextureDataType = T.UnsignedIntType,
) {
  const depth = new T.DepthTexture(x, y, type)
  depth.compareFunction = T.LessEqualCompare
  depth.minFilter = depth.magFilter = T.LinearFilter
  return new T.WebGLRenderTarget(x, y, { format: T.RedFormat, depthTexture: depth })
}

// One map of every building, tree and lamp, for views from the air and for
// all that lies more than 48 m away. The walking sun is fixed, so it is drawn
// once while loading and costs four filtered lookups. The lower three quarters
// hold the whole fair, from the Alma to the Concorde, at about a hand's breadth
// a texel. The top quarter holds the city around it, coarsely, because shadows
// that end at a line look worse than soft ones. Two bytes of depth resolve
// 2 cm over the fair, and keep the map as light as one half its size.
const siteSize = 8192
const share = 0.75
/** Where the fair lies in that map, from below. */
export const fairBand: [from: number, height: number] = [0, share]
const fairCorners = outline.flatMap(([x, z]) => [new T.Vector3(x, -9, z), new T.Vector3(x, 36, z)])
const cityCorners = [-1500, 1100].flatMap((x) =>
  [-1200, 1500].flatMap((z) => [new T.Vector3(x, -9, z), new T.Vector3(x, 60, z)]),
)
// How many times larger an error may be in it than in the map round the visitor, and metres
// from the visitor beyond which it may be larger still, as nobody can see it from there.
const soft = 2,
  fromAfar = 200,
  mostAfar = 2.5
type Tile = {
  part: number
  /** Of the part, in shares of its width and height. */
  x: number
  y: number
  middle: T.Vector3
  /** How far off its shapes were when it was finished, or 0. */
  done: number
}
/** The depths of each part of the large map, as they were found when the site was built. */
export type MadeShade = {
  /** Towards the sun. For any other they are of no use. */
  sun: T.Vector3
  /** `by` says how much it is missed, and `rank` how much by now. */
  tile(i: number, by: number): Promise<Uint16Array<ArrayBuffer>>
  rank(i: number, by: number): void
}
/** Tells how a map of the sun is doing that is drawn a part at a time. */
type PartOf = NonNullable<ReturnType<typeof joinParts>>['partOf']
function siteSun(light: T.DirectionalLight, made?: MadeShade) {
  const { shadow } = new T.DirectionalLight()
  const position = new T.Vector3(),
    centre = new T.Vector3()
  // Parts that change with distance are as they look from high up.
  const above = new T.OrthographicCamera(-0.01, 0.01, 0.01, -0.01, 0.01, 0.02)
  above.position.set(0, 3000, 0)
  above.updateMatrixWorld()
  const uniforms = {
    siteMap: { value: null as T.Texture | null },
    siteMatrix: { value: new T.Matrix4() },
    siteTexel: { value: new T.Vector3() },
    cityMatrix: { value: new T.Matrix4() },
    cityTexel: { value: new T.Vector3() },
  }
  shadow.mapSize.set(siteSize, siteSize)
  // What it lights is looked up at least 9 cm off its surface (siteLight), so a shape may be
  // two fifths of a dot off and still not stand in its own shade.
  softer.set(shadow.camera, soft)
  byParts.add(shadow.camera)
  const map = (shadow.map = shadowTarget(shadow, T.UnsignedShortType))
  // Each part clears and fills its own band.
  map.scissorTest = true
  const viewport = shadow.getViewport(0)
  const parts = [
    {
      corners: fairCorners,
      matrix: uniforms.siteMatrix,
      texel: uniforms.siteTexel,
      from: 0,
      height: share,
      wide: 8,
      high: 6,
    },
    {
      corners: cityCorners,
      matrix: uniforms.cityMatrix,
      texel: uniforms.cityTexel,
      from: share,
      height: 1 - share,
      wide: 8,
      high: 2,
    },
  ]
  const corner = new T.Vector3()
  // Where the map of the fair decides alone, as the sun sees it. The city around it
  // needs nothing that stands wholly in there: its shadow falls in there too.
  // siteLight hands over within 20 m of the rim.
  const alone = new T.Box3(),
    middle = new T.Vector3(),
    half = new T.Vector3(),
    turned = new T.Quaternion(),
    // Some metres more than that, as a receiver looks a little to the side.
    inset = new T.Vector3(-25, -25, 0)
  let cityPart = false,
    begun = false
  leavesOut(shadow.camera, (box) => {
    if (!cityPart) return false
    const m = shadow.camera.matrixWorldInverse.elements
    box.getCenter(middle).applyMatrix4(shadow.camera.matrixWorldInverse)
    box.getSize(half).multiplyScalar(0.5)
    const reach = (i: number) =>
      Math.abs(m[i]) * half.x + Math.abs(m[i + 4]) * half.y + Math.abs(m[i + 8]) * half.z
    const x = reach(0),
      y = reach(1)
    return (
      middle.x - x > alone.min.x &&
      middle.x + x < alone.max.x &&
      middle.y - y > alone.min.y &&
      middle.y + y < alone.max.y &&
      middle.z + reach(2) < alone.max.z
    )
  })
  const direction = new T.Vector3()
  // At first all is drawn at once from what is there. Then one tile after the other gets the
  // shapes that it lacks and is drawn again. It is kept from then on, so they may go: all
  // that casts a shadow here would take more room than a card has.
  const tiles = parts.flatMap(({ wide, high }, part) =>
    Array.from({ length: wide * high }, (_, k): Tile => ({
      part,
      x: (k % wide) / wide,
      y: Math.floor(k / wide) / high,
      middle: new T.Vector3(),
      done: 0,
    })),
  )
  function render(
    renderer: T.WebGLRenderer,
    scene: T.Scene,
    towards: T.Vector3,
    layers: T.Layers,
    /** Only lay the map out, where every tile is waited for. */
    bare = false,
  ) {
    if (!begun) onlyDepth(renderer, map)
    begun = true
    direction.copy(towards)
    shadow.camera.layers.mask = layers.mask
    softer.set(shadow.camera, soft)
    written = made && made.sun.angleTo(towards) < 1e-4 ? tiles.map(() => false) : undefined
    come.length = 0
    underWay = new Map()
    renew()
    // What comes from files soon is not drawn before: a whole fair takes long, however rough.
    whole = !bare && !written
    cast(renderer, scene, undefined, !whole)
    if (!whole) {
      const before = renderer.getRenderTarget()
      map.scissor.set(0, 0, siteSize, siteSize)
      renderer.setRenderTarget(map)
      renderer.clear(false, true, false)
      renderer.setRenderTarget(before)
    }
    uniforms.siteMap.value = map.depthTexture
  }
  /** Something new casts a shadow. */
  function renew() {
    for (const tile of tiles) tile.done = 0
    now = undefined
    whole = false
  }
  // Which tiles have their depths from the files, or nothing where another sun shines.
  let written: boolean[] | undefined
  // Those asked for and not written yet. One that has come and waits for its turn is among
  // them, or it would be fetched again in every frame.
  let underWay = new Map<number, number>()
  const come: { i: number; depths: Uint16Array<ArrayBuffer> }[] = []
  let filled = 0
  // Those that are close, those in view, and whether nothing else is wanted for now.
  let near: number[] = [],
    inView: number[] = [],
    noOther = false,
    atOnce = 1
  const write = depthPainter()
  const square = ({ part, x, y }: Tile) => ({
    x: x * siteSize,
    y: (parts[part].from + y * parts[part].height) * siteSize,
    size: siteSize / parts[part].wide,
  })
  /**
   * Fetch what is missing, and tell how much each is missed. Write one tile a frame,
   * or more behind a shut door.
   */
  function fill(renderer: T.WebGLRenderer, eye: T.Vector3, asked: boolean[]) {
    filled = performance.now()
    for (const next of come.splice(0, atOnce)) {
      write(renderer, map, square(tiles[next.i]), next.depths)
      spent(next.depths.buffer)
      asked[next.i] = true
      underWay.delete(next.i)
    }
    const left = tiles
      .map((tile, i) => ({ i, away: tile.middle.distanceTo(eye) + 1e4 * tile.part }))
      .filter(({ i }) => !asked[i])
    if (!left.length) return false
    for (const [i, by] of squaresMissed(left, near, inView, noOther)) {
      const was = underWay.get(i)
      if (was === by) continue
      underWay.set(i, by)
      if (was !== undefined) {
        made!.rank(i, by)
        continue
      }
      made!.tile(i, by).then(
        (depths) => {
          if (written !== asked) return
          come.push({ i, depths })
          // Somebody who stands still sees a few pictures a second, which is enough to write
          // them all. Where nothing moves at all, ask for one.
          setTimeout(() => {
            if (come.length && performance.now() - filled > 200)
              globalThis.dispatchEvent?.(new Event('picture'))
          }, 250)
        },
        // Without its files the map gets its shapes after all.
        () => {
          if (written !== asked) return
          written = undefined
          globalThis.dispatchEvent?.(new Event('picture'))
        },
      )
    }
    return true
  }
  // Whether all was drawn at once since the last news.
  let whole = false
  // The tile that is under way, and which parts of it are still to do: all of it, unless it needs
  // more than there is room for. `all` counts the frames of the first part.
  type Part = { x: number; y: number; share: number }
  let now:
    { tile: Tile; far: number; goes: number; frames: number; all: number; parts: Part[] } | undefined
  /**
   * Go on with one tile, if any lacks something. `free` says that the visitor's own shapes
   * have come and leave room. Tells whether there is more to do.
   */
  function step(
    renderer: T.WebGLRenderer,
    scene: T.Scene,
    /** Nothing where every tile should be as it is beside the visitor. */
    eye: T.Vector3 | undefined,
    partOf: PartOf | undefined,
    free: boolean,
  ) {
    if (written && eye) return fill(renderer, eye, written)
    const state = partOf?.(shadow.camera)
    if (!state) {
      // Where the card does not choose, every shape is there and all is drawn at once.
      if (!whole) render(renderer, scene, direction, shadow.camera.layers)
      return false
    }
    if (now) {
      now.frames++
      now.all++
      if (!state.known) return true
      // A visitor gets it by and by. What is kept for all of them has to lack nothing.
      const [goes, frames] = eye ? [8, 90] : [40, 2000]
      const whole = state.whole && (!!eye || state.exact)
      // How coarse the last part had to be is only forgotten some frames later.
      const full = !eye && state.full && now.all > 30
      if (!whole && !full && now.goes < goes) {
        // What it lacks is on its way.
        if (!state.came && now.frames < frames) return true
        draw(now.tile, true)
        now.goes++
        now.frames = 0
        return true
      }
      const [part] = now.parts
      if (!eye) {
        const { x, y, share } = part
        if (!whole) {
          if (share < 1 / 16) throw Error('A square of the large shadow map lacks shapes')
          const half = share / 2
          const four = [0, 1, 2, 3].map((k) => ({
            x: x + (k & 1) * half,
            y: y + (k >> 1) * half,
            share: half,
          }))
          Object.assign(now, { goes: 0, frames: 0, all: 0, parts: [...four, ...now.parts.slice(1)] })
          draw(now.tile, true)
          return true
        }
        console.info(`shade: a ${1 / share}th of a side, drawn ${now.goes} times before`)
      }
      draw(now.tile)
      now.parts.shift()
      if (now.parts.length) {
        Object.assign(now, { goes: 0, frames: 0, all: 0 })
        draw(now.tile, true)
        return true
      }
      now.tile.done = now.far
      now = undefined
      return true
    }
    const farOf = ({ middle }: Tile) =>
      eye ? Math.min(mostAfar, Math.max(1, middle.distanceTo(eye) / fromAfar)) : 1
    let next: Tile | undefined,
      away = Infinity
    for (const tile of tiles) {
      if (tile.done && tile.done < 1.4 * farOf(tile)) continue
      // The city comes last.
      const d = (eye ? tile.middle.distanceTo(eye) : 0) + 1e4 * tile.part
      if (d < away) [next, away] = [tile, d]
    }
    if (!next) return false
    if (!free) return true
    now = {
      tile: next,
      far: farOf(next),
      goes: 0,
      frames: 0,
      all: 0,
      parts: [{ x: 0, y: 0, share: 1 }],
    }
    draw(next, true)
    return true
    // Until it lacks nothing it is only asked for: the old picture stays, which may be finer.
    function draw(tile: Tile, asks = false) {
      softer.set(shadow.camera, soft * now!.far)
      cast(renderer, scene, tile, asks, now!.parts[0])
    }
  }
  function cast(
    renderer: T.WebGLRenderer,
    scene: T.Scene,
    tile?: Tile,
    asks = false,
    /** Of the tile. */
    some: Part = { x: 0, y: 0, share: 1 },
  ) {
    const { camera } = shadow
    const near = light.shadow
    position.copy(light.position)
    centre.copy(light.target.position)
    light.shadow = shadow
    for (const [part, { corners, matrix, texel, from, height, wide, high }] of parts.entries()) {
      if (tile && tile.part !== part && part) continue
      new T.Box3().setFromPoints(corners).getCenter(light.target.position)
      light.position.copy(light.target.position).addScaledVector(direction, 1500)
      light.updateMatrixWorld()
      light.target.updateMatrixWorld()
      camera.position.copy(light.position)
      camera.lookAt(light.target.position)
      camera.updateMatrixWorld()
      const box = new T.Box3()
      for (const c of corners) box.expandByPoint(corner.copy(c).applyMatrix4(camera.matrixWorldInverse))
      Object.assign(camera, {
        left: box.min.x,
        right: box.max.x,
        bottom: box.min.y,
        top: box.max.y,
        near: -box.max.z - 5,
        far: -box.min.z + 5,
      })
      camera.updateProjectionMatrix()
      cityPart = from > 0
      // Both parts look the same way, from places of their own.
      if (!cityPart)
        alone
          .copy(box)
          .translate(
            corner
              .setFromMatrixPosition(camera.matrixWorld)
              .applyQuaternion(turned.copy(camera.quaternion).invert()),
          )
      else
        alone
          .translate(
            corner
              .setFromMatrixPosition(camera.matrixWorld)
              .applyQuaternion(turned.copy(camera.quaternion).invert())
              .negate(),
          )
          .expandByVector(inset)
      texel.value.set(
        1 / (box.max.x - box.min.x),
        1 / (box.max.y - box.min.y),
        1 / (camera.far - camera.near),
      )
      if (tile && tile.part !== part) continue
      const [w, h] = tile ? [some.share / wide, some.share / high] : [1, 1]
      const [x, y] = tile ? [tile.x + some.x / wide, tile.y + some.y / high] : [0, 0]
      viewport.set(x, from + y * height, w, h * height)
      map.scissor.set(viewport.x, viewport.y, viewport.z, viewport.w).multiplyScalar(siteSize)
      if (asks) map.scissor.set(0, 0, 0, 0)
      if (tile) {
        const { left, bottom } = camera,
          across = camera.right - left,
          up = camera.top - bottom
        Object.assign(camera, {
          left: left + x * across,
          right: left + (x + w) * across,
          bottom: bottom + y * up,
          top: bottom + (y + h) * up,
        })
        camera.updateProjectionMatrix()
      }
      if (tile || !asks) {
        renderer.shadowMap.needsUpdate = true
        castShadows(renderer, scene)
        // Where nothing is drawn, nothing may be asked for either: a map that is kept goes on
        // asking for the shapes it was last chosen with, and those of the whole fair are most
        // of what there is.
      } else shadow.updateMatrices(light)
      if (tile) continue
      matrix.value.copy(shadow.matrix)
      // Where the light through the middle of each tile meets the ground.
      const back = matrix.value.clone().invert()
      for (const one of tiles) {
        if (one.part !== part) continue
        const { middle } = one
        middle.set(one.x + 0.5 / wide, one.y + 0.5 / high, 0.5).applyMatrix4(back)
        middle.addScaledVector(direction, -middle.y / direction.y)
      }
    }
    light.shadow = near
    light.position.copy(position)
    light.target.position.copy(centre)
    light.updateMatrixWorld()
    light.target.updateMatrixWorld()
  }
  return {
    uniforms,
    render,
    renew,
    /** Whether all it still lacks comes from files, by itself. */
    fromFiles: () => !!written,
    step,
    /**
     * Tells which tiles are close and which are in view. With `only` no others come from the files. So many are written with each frame.
     */
    first(close: number[], seen: number[], only = false, most = 1) {
      near = close
      inView = seen
      noOther = only
      atOnce = most
    },
    /** Whether tiles are still to come from the files. */
    comes: () => !!written && !written.every(Boolean),
    map,
    squares: () => tiles.map((tile) => ({ ...square(tile), done: tile.done > 0 })),
  }
}
// What `plainSun` (plainLight.ts) reads of the two maps.
const sunMaps = `
  // Metres towards the sun that the surface answers for itself. A leaf knows the
  // shade of its own crown, and the map holds that crown again.
  #ifdef SUN_CLEAR
  varying float SUN_CLEAR;
  #else
  #define SUN_CLEAR 0.
  #endif
  #ifdef CROWN_SUN
  varying float CROWN_SUN;
  #endif
  // Metres that stay free of shade between a surface and what stands before it. A finish may
  // set it before the light is worked out. A #define of its own comes too late for this.
  float sunOff=0.;
  #define SUN_OFF sunOff
  uniform vec2 shadowShift;
  uniform highp sampler2DShadow siteMap;
  uniform mat4 siteMatrix;
  uniform vec3 siteTexel;
  uniform mat4 cityMatrix;
  uniform vec3 cityTexel;
  // A face that the sun only grazes runs many metres deep within one texel,
  // and shades itself in saw teeth. Such faces are sampled from further out.
  float grazing(vec3 n,vec3 sun){return 1.-smoothstep(.1,.4,dot(n,sun));}
  // One metre along the normal, in the units of the crisp map. The map of the
  // whole site lies on the same axes.
  vec2 alongMap(vec3 n){
    return vec2(siteMatrix[0][0]*n.x+siteMatrix[1][0]*n.y+siteMatrix[2][0]*n.z,
      siteMatrix[0][1]*n.x+siteMatrix[1][1]*n.y+siteMatrix[2][1]*n.z)/siteTexel.xy;
  }
  vec3 offSun(vec3 n,vec3 sun){return vec3(alongMap(n)*shadowSpan.x,-dot(n,sun)*shadowSpan.y);}
  float farWeight(vec2 uv){
    vec2 e=abs(uv-.5);
    float inside=smoothstep(.29,${fadeEnd},shadowFocus.z*length(uv-shadowFocus.xy));
    return max(inside,smoothstep(.46,.495,max(e.x,e.y)));
  }
`

/** The same two maps for a step of its own, which asks each once. */
export const sunUniforms: Record<string, T.IUniform> = {
  sunMap: { value: null },
  sunLight: { value: 0 },
}
export const sunOnceGLSL = `
  uniform vec3 shadowFocus,shadowSpan;uniform highp sampler2DShadow sunMap;uniform mat4 sunMatrix;
  ${sunMaps}
  ${plainSun.slice(plainSun.indexOf('float plainSite'), plainSun.indexOf('float plainSun')).replaceAll('SITE_SHARE', share.toFixed(2))}
  float sunOnce(vec3 p,vec3 n,vec3 sun){
    vec3 s=(sunMatrix*vec4(p,1.)).xyz;
    float far=farWeight(s.xy),light=0.;
    s+=offSun(n,sun)*(.03+shadowSpan.z*grazing(n,sun));
    s.z-=.02*shadowSpan.y;
    if(far<1.) light=textureLod(sunMap,vec3(s.xy+shadowShift,s.z),0.);
    if(far>0.) light=mix(light,plainSite(p+n*(.12+.25*grazing(n,sun))+sun*.05),far);
    return light;
  }
`

// Fade relative to the viewer's ground point, not the moving map edge. The
// guard band contains the full filter footprint on BOTH sides of a refresh.
// Mirrors sample the same weights as the main view.
function bindFade(
  scene: T.Scene,
  origin: T.Vector3,
  span: T.Vector3,
  shift: T.Vector2,
  site: ReturnType<typeof siteSun>,
) {
  // A photograph has no fade radius. It hands over at the edge of its map.
  const fade = `farWeight(vDirectionalShadowCoord[ i ].xy)`
  const lights = T.ShaderChunk.lights_fragment_begin
  // A face turned from the sun takes no light from it, so nothing needs to be read
  // there. Leaves and petals let light through from behind and always ask.
  const lit = (through: boolean) => {
    const point = 'cameraPosition + eyeOffset'
    const face = 'nonPerturbedNormal * mat3(viewMatrix)'
    return `
      vec4 softGot = vec4(0.);
      #ifndef CROWN_SUN
        #define CROWN_SUN -1.
      #endif
      float softKnown = 0.;
      // How wide a dot of the picture is there, in metres.
      float sunDot = length(fwidth(${point}));
      #if defined(SOFT) && !defined(CROWN_LIGHT)
        #define SOFT_READ
        vec3 softFace = ${face};
        #ifdef SOFT_TURF
          // A blade of grass has the light of the ground it stands on.
          if (SOFT_TURF) softFace = vec3(0., 1., 0.);
        #endif
        softKnown = softLight(${point}, softFace, softGot);
      #endif
      ${lights
        .replace(
          'vec3 geometryNormal = normal;',
          through ? '$&' : 'vec3 geometryNormal = nonPerturbedNormal;',
        )
        .replace(
          /getShadow\( directionalShadowMap[^)]+\)/,
          `(CROWN_SUN >= 0. ? CROWN_SUN : ${
            through ? '' : 'dot(nonPerturbedNormal, directLight.direction) <= 0. ? 0. : '
          }plainSun(directionalShadowMap[ i ], vDirectionalShadowCoord[ i ], ${point}, ${face}, solarDirection, ${fade}, sunDot))`,
        )}`
  }
  const [solid, leaves] = [false, true].map(lit)
  const bound = new Set<T.Material>()
  scene.traverse((mesh) => {
    if (!(mesh instanceof T.Mesh)) return
    if (!mesh.receiveShadow) return
    const mat = mesh.material
    if (!(mat instanceof T.MeshStandardMaterial) || bound.has(mat)) return
    bound.add(mat)
    const previous = mat.onBeforeCompile
    const key = mat.customProgramCacheKey()
    mat.customProgramCacheKey = () => key + '-shadow-focus'
    mat.onBeforeCompile = (shader, renderer) => {
      previous.call(mat, shader, renderer)
      shader.uniforms.shadowFocus = { value: origin }
      shader.uniforms.shadowSpan = { value: span }
      shader.uniforms.shadowShift = { value: shift }
      Object.assign(shader.uniforms, site.uniforms)
      const through = /directLight\s*\.\s*color/.test(shader.fragmentShader)
      shader.fragmentShader =
        'uniform vec3 shadowFocus;\nuniform vec3 shadowSpan;\n' +
        sunMaps +
        plainSun.replaceAll('SITE_SHARE', share.toFixed(2)) +
        shader.fragmentShader.replace('#include <lights_fragment_begin>', through ? leaves : solid)
    }
  })
}

// Nobody gets into the shops of the bridge. Whoever stands in their row stands in one of its open arches, so the
// eye there is that of the street. The older light of the walk was judged without that.
const passages = lightKept ? ['Eastern shops of the bridge', 'Western shops of the bridge'] : []
// How far the visitor stands inside one of the traced rooms, from 0 to 1.
export const housed = { value: 0 }
/** Tells how far inside a room a view stands. */
function roomed(view: View) {
  let within = 0
  for (const { name, share } of roomsAround(view)) {
    if (passages.includes(name)) continue
    within = Math.max(within, share)
  }
  housed.value = within
  return within
}

export function streetShadows(scene: T.Scene, sun: T.DirectionalLight, made?: MadeShade) {
  const focus = new T.Vector3()
  // Map units per metre, across the light and along it. Then how far before a face that the sun only grazes its
  // shade is looked up, in metres: as far as the shapes in the map may lie off the true ones (`quality.shade`), or
  // such a face is dark in patches. Farther, and the shade of a ledge as deep as that is missed.
  const span = new T.Vector3(0, 0, 0.0225 * quality.shade)
  // Where the map begins in its picture.
  const shift = new T.Vector2()
  const site = siteSun(sun, made)
  bindFade(scene, focus, span, shift, site)
  const right = new T.Vector3(),
    up = new T.Vector3(),
    direction = new T.Vector3()
  const incoming = new T.Vector3(),
    ground = new T.Vector3()
  const { shadow, target } = sun
  const map = (shadow.map = shadowTarget(shadow))
  map.scissorTest = true
  const { depthTexture } = map
  depthTexture!.wrapS = depthTexture!.wrapT = T.RepeatWrapping
  const camera = shadow.camera
  const viewport = shadow.getViewport(0)
  // The middle of the map in tiles, the tile that lies first in its picture, and how far the
  // sun stands from the middle.
  let cx = 0,
    cy = 0,
    fromX = 0,
    fromY = 0,
    away = 270,
    reach = street
  // Which tile each square of the picture holds, and those that finer shapes have come for.
  const held = new Array<string>(tiles * tiles).fill('')
  const old = new Set<number>()
  let whole = true
  // How much of the crisp circle shows (sunCircle.ts).
  let crisp = 1
  // Whether every tile is there and drawn from the finest shapes that have come.
  let complete = false
  Object.assign(sunUniforms, site.uniforms, {
    ...{ shadowFocus: { value: focus }, shadowSpan: { value: span }, shadowShift: { value: shift } },
    ...{ sunMap: { value: depthTexture }, sunMatrix: { value: shadow.matrix } },
  })
  const wrap = (n: number) => ((n % tiles) + tiles) % tiles
  const frame = (left: number, bottom: number, wide: number, high: number) => {
    Object.assign(camera, { left, right: left + wide, bottom, top: bottom + high })
    camera.updateProjectionMatrix()
  }
  // The whole map, by which the finishes find their place in it.
  const settle = () => {
    frame(-reach, -reach, 2 * reach, 2 * reach)
    viewport.set(0, 0, 1, 1)
    sun.position.copy(target.position).addScaledVector(direction, away)
    sun.updateMatrixWorld()
    target.updateMatrixWorld()
    shadow.updateMatrices(sun)
  }
  /** Lay the map around a view. Tells whether it moved. */
  const update = (v: View) => {
    roomed(v)
    incoming.subVectors(sun.position, target.position).normalize()
    const reset = incoming.distanceToSquared(direction) > 1e-16
    if (reset) {
      direction.copy(incoming)
      right.crossVectors(camera.up, direction).normalize()
      up.crossVectors(direction, right)
      whole = true
    }
    const r = street
    ground.set(v.x, 0, v.z)
    const x = ground.dot(right) / tile,
      y = ground.dot(up) / tile
    const refresh = reset || (v.y < 26 && (Math.abs(x - cx) > 0.75 || Math.abs(y - cy) > 0.75))
    if (refresh) {
      // Beyond half the map hardly anything of it can stay.
      whole ||= Math.max(Math.abs(Math.round(x) - cx), Math.abs(Math.round(y) - cy)) > tiles / 2
      cx = Math.round(x)
      cy = Math.round(y)
      if (whole) {
        fromX = cx
        fromY = cy
      }
      shift.set(wrap(cx - fromX) / tiles, wrap(cy - fromY) / tiles)
      target.position
        .copy(right)
        .multiplyScalar(cx * tile)
        .addScaledVector(up, cy * tile)
    }
    // On the way up the crisp circle closes in and leaves the fixed map of the
    // whole site, so nothing switches and a flight never redraws a shadow.
    const high = T.MathUtils.smoothstep(v.y, 6, 26)
    const coverage = Math.max(0.01, crisp * T.MathUtils.lerp(street, 0.01, high))
    focus.set(0.5 + ((x - cx) * tile) / (2 * r), 0.5 + ((y - cy) * tile) / (2 * r), r / coverage)
    if (!refresh) return false
    complete = false
    if (reset) {
      // Deep enough for the whole fair, so that a tile holds wherever the visitor goes.
      away = 60 + Math.max(...fairCorners.map((c) => Math.abs(c.dot(direction))))
      Object.assign(camera, { near: 5, far: 2 * away })
    }
    const deep = camera.far - camera.near
    shadow.normalBias = 0.009
    // In metres along the light.
    shadow.bias = -0.0118 / deep
    shadow.radius = 1
    span.set(1 / (2 * r), 1 / deep, span.z)
    reach = r
    settle()
    return true
  }
  let begun = false
  const cast = (renderer: T.WebGLRenderer, eye: T.Camera) => {
    if (!begun) onlyDepth(renderer, map)
    begun = true
    renderer.shadowMap.needsUpdate = true
    castShadows(renderer, scene)
  }
  /**
   * Draw what the map lacks. `again` says that finer shapes have come. A new tile lies at the
   * rim, where the map of the whole site still has all the weight. So one patch a frame will
   * do, unless the visitor is so fast that a tile is needed at once. A whole strip through old
   * trees costs the card 10 ms and more, so it comes in short pieces. A piece that is not needed yet
   * asks whether this picture can do with it.
   */
  const draw = (renderer: T.WebGLRenderer, eye: T.Camera, again = false, allowance = freely) => {
    const { x: size } = shadow.mapSize
    if (whole) {
      settle()
      map.scissor.set(0, 0, size, size)
      cast(renderer, eye)
      whole = false
      complete = true
      old.clear()
      const [i, j] = [cx - tiles / 2, cy - tiles / 2]
      for (let k = 0; k < held.length; k++) held[k] = `${i + (k % tiles)},${j + Math.floor(k / tiles)}`
      return
    }
    if (complete && !again) return
    if (again) for (let k = 0; k < held.length; k++) old.add(k)
    // The tile that belongs in a square of the picture.
    const place = (square: number, from: number, middle: number) => {
      const first = middle - tiles / 2
      return first + wrap(square + from - tiles / 2 - first)
    }
    const at = (k: number) => [place(k % tiles, fromX, cx), place(Math.floor(k / tiles), fromY, cy)]
    const lacks = (k: number) => held[k] !== at(k).join()
    let drew = false
    for (;;) {
      const missing = [...held.keys()].filter(lacks)
      // In tiles from the visitor's place to the nearest corner of a tile.
      const [ex, ey] = [cx + (focus.x - 0.5) * tiles, cy + (focus.y - 0.5) * tiles]
      const near = missing.some((k) => {
        const [i, j] = at(k)
        const dx = Math.max(i - ex, ex - i - 1, 0),
          dy = Math.max(j - ey, ey - j - 1, 0)
        return Math.hypot(dx, dy) * focus.z < fadeEnd * tiles + 0.5
      })
      const wanted = missing.length ? new Set(missing) : old
      const [first] = wanted
      complete = first === undefined
      if (complete || (!near && (drew || !allowance.may()))) break
      const most = !missing.length ? tiles / 2 : near ? tiles : tiles / 4
      // As many squares side by side, then as many rows, as go together.
      const goes = (k: number, i: number, j: number) => {
        const [x, y] = at(k)
        const [a, b] = at(first)
        return wanted.has(k) && x === a + i && y === b + j
      }
      const column = first % tiles,
        row = Math.floor(first / tiles)
      let wide = 1,
        high = 1
      while (wide < most && column + wide < tiles && goes(first + wide, wide, 0)) wide++
      const line = (j: number) =>
        Array.from({ length: wide }, (_, i) => goes(first + i + j * tiles, i, j))
      while (high < most && row + high < tiles && line(high).every(Boolean)) high++
      settle()
      const [i, j] = at(first)
      frame((i - cx) * tile, (j - cy) * tile, wide * tile, high * tile)
      viewport.set(column / tiles, row / tiles, wide / tiles, high / tiles)
      const dots = size / tiles
      map.scissor.set(column * dots, row * dots, wide * dots, high * dots)
      allowance.run(() => cast(renderer, eye))
      drew = true
      for (let y = 0; y < high; y++)
        for (let x = 0; x < wide; x++) {
          const k = first + x + y * tiles
          held[k] = at(k).join()
          old.delete(k)
        }
      settle()
    }
  }
  // Redraw the site map after the light direction changes.
  const drawSite = (renderer: T.WebGLRenderer, bare?: boolean) =>
    site.render(
      renderer,
      scene,
      new T.Vector3().subVectors(sun.position, target.position).normalize(),
      camera.layers,
      bare,
    )
  /** How much of the crisp circle is to show from the next `update` on. Without it, all. */
  const crispness = (share: number) => void (crisp = share)
  return { update, draw, drawSite, crispness, renewSite: site.renew, stepSite: site.step, site }
}
