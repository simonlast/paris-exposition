import { compileInTurns } from './prepare.ts'
import { spent } from '../marquetry/handed.ts'
import { landWest, southTurn } from '../archive/surveys/bridgeSurvey.ts'
import { depthPainter, onlyDepth } from '../marquetry/depthPictures.ts'
import * as T from 'three'
import { skins } from './bounce.ts'
import { castShadows } from './cast.ts'
import { nearReader, nearShade, type NearFiles } from './nearShade.ts'
import { holds, shadowSteps } from './shadowSteps.ts'
import { byParts, leavesOut, softer, trimsOnly, type joinParts } from './joined.ts'
import { lightKept } from '../light/name.ts'
import grid from '../baked/bounceGrid.json' with { type: 'json' }
import { roomsAround } from '../light/roomEyes.ts'
import { outline } from '../world/fair.ts'
import {
  eastApron,
  farBank,
  farWest,
  lowerQuayRun,
  underTerraces,
  westApron,
  type View,
} from '../world/model.ts'

// A single map around the visitor, kept in square tiles. When the visitor walks on, the
// map moves by whole tiles along the light's axes and only those that are new are drawn,
// in place of those left behind: the picture runs on from one edge at the other. So the
// place of a wall in it stays the same, and no step costs a whole map.
const street = 48
const tiles = 16
const tile = (2 * street) / tiles
const fadeEnd = 38 / (2 * street)

// Three copies the colour map onto the depth draw. Opaque solid casters
// don't sample it. Match this hook when preparing the programs below.
const omitOpaqueMap: T.Mesh['onBeforeShadow'] = (_renderer, _scene, _eye, _sun, _geometry, depth) => {
  if (depth instanceof T.MeshDepthMaterial && depth.alphaTest === 0 && !depth.alphaHash) depth.map = null
}

trimsOnly(omitOpaqueMap)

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
    const map = mesh.onBeforeShadow === omitOpaqueMap && !alphaTest ? null : m.map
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

// The projection onto y=0 estimates the station. Over all active solar
// angles the resulting height is strictly inside the swept slabs. Taper
// inwards at both margins, allowing for the 2 m drift steps in bridge.ts.
const deckLight = `
  float deckLight(vec3 p,vec3 sun){
    vec2 slope=sun.xz/sun.y;
    float station=p.z-p.y*slope.y;
    float rise=max(-.64,.14-.00030*station*station)-p.y;
    vec2 hit=p.xz+rise*slope;
    float edge=abs(hit.x+.0065*hit.y);
    return 1.-smoothstep(0.,.1,rise)*(1.-smoothstep(19.76,19.96,edge))
        *(1.-smoothstep(62.,65.,abs(hit.y)));
  }
`

// A plane just inside the two high walls in landscape.ts. In the skewed
// frame z+.1x=±55.70, its transverse distance is .30/sqrt(1.01) m
// inside the nominal bank line. Retain the interrupted apron openings.
export const bankOpenings = [
  [farWest.start, underTerraces.end],
  [westApron.start, eastApron.underHall],
  lowerQuayRun,
] as const
const [northGap, southGap, quayGap] = bankOpenings.map(
  ([a, b]) => `vec2(${a.toFixed(4)},${b.toFixed(4)})`,
)
const bankLight = `
  float bankLight(vec3 p,vec3 sun){
    if(p.y>=0.)return 1.;
    float z=p.z+.1*p.x;
    float side=sign(z);
    float rate=side*(sun.z+.1*sun.x);
    if(rate<=.001||abs(z)>=55.70)return 1.;
    float t=(55.70-abs(z))/rate;
    float u=(p.x+sun.x*t)*1.00498756+.02985112*side;
    float y=p.y+sun.y*t;
    vec2 gap=side<0.?${northGap}:${southGap};
    // The southern wall ends before the turn to Concorde, and the northern
    // one where the bank steps back beside the low platform.
    float run=min(min(${(landWest - 1).toFixed(1)}+u,(side<0.?${(farBank.start - 1).toFixed(1)}:${(southTurn - 1).toFixed(1)})-u),max(gap.x-u,u-gap.y));
    // The bank also opens to the lower quay behind the French village.
    if(side<0.){vec2 low=${quayGap};run=min(run,max(low.x-u,u-low.y));}
    return 1.-smoothstep(.01,.16,min(run,min(-y,y+9.)));
  }
`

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
  tile(i: number): Promise<Uint16Array<ArrayBuffer>>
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
    underWay = new Set()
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
  let underWay = new Set<number>()
  const come: { i: number; depths: Uint16Array<ArrayBuffer> }[] = []
  let filled = 0
  // The only ones that are wanted for now, if not all are.
  let only: Set<number> | undefined,
    atOnce = 1
  const write = depthPainter()
  const square = ({ part, x, y }: Tile) => ({
    x: x * siteSize,
    y: (parts[part].from + y * parts[part].height) * siteSize,
    size: siteSize / parts[part].wide,
  })
  /** Fetch what is nearest, and write one tile a frame, or more behind a shut door. */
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
    left.sort((a, b) => a.away - b.away)
    for (const { i } of left) {
      if (only && !only.has(i)) continue
      if (underWay.size >= 6) break
      if (underWay.has(i)) continue
      underWay.add(i)
      made!.tile(i).then(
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
        castShadows(renderer, scene, above)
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
     * Fetch no other tiles from the files until this is called again without any, and write so many of
     * them with each frame.
     */
    only(some?: number[], most = 1) {
      only = some && new Set(some)
      atOnce = most
    },
    map,
    squares: () => tiles.map((tile) => ({ ...square(tile), done: tile.done > 0 })),
  }
}
// The filter spans about 0.2 m, close to the penumbra of a lamp or cornice at
// this distance. siteTexel converts metres to map units.
const siteLight = `
  float farWeight(vec2 uv){
    vec2 e=abs(uv-.5);
    float inside=smoothstep(.29,${fadeEnd},shadowFocus.z*length(uv-shadowFocus.xy));
    return max(inside,smoothstep(.46,.495,max(e.x,e.y)));
  }
  // One band of the map, through a cubic B-spline. Four filtered samples stand
  // for sixteen texels, so an edge that crosses the texels at a slant is a smooth
  // line and not a stair. The band ends two texels before the next.
  // Seen at a slant one pixel covers metres of ground, far more than the texels under
  // its centre, and the edge of a shadow then runs in teeth. There the light is the
  // mean along the pixel: \`along\` is half its length, in units of the map.
  float bandLight(vec3 s,vec3 along,float from,float height){
    const float size=${siteSize.toFixed(1)};
    s.y=from+height*s.y;
    along.y*=height;
    float slant=smoothstep(1.,3.,length(along.xy)*size);
    float mean=0.;
    if(slant>0.){
      for(int i=0;i<8;i++){
        vec3 t=s+along*((float(i)+.5)/4.-1.);
        mean+=textureLod(siteMap,vec3(t.x,clamp(t.y,from+2./size,from+height-2./size),t.z),0.);
      }
      mean/=8.;
      if(slant==1.)return mean;
    }
    vec2 at=vec2(s.x,clamp(s.y,from+2./size,from+height-2./size))*size-.5;
    vec2 f=fract(at),g=1.-f;
    vec2 a=g*g*g/6.,d=f*f*f/6.,b=2./3.-.5*f*f*(2.-f);
    vec2 low=a+b,high=1.-low;
    vec2 p=(floor(at)-.5+b/low)/size,q=(floor(at)+1.5+d/high)/size;
    float light=low.y*(low.x*textureLod(siteMap,vec3(p,s.z),0.)+high.x*textureLod(siteMap,vec3(q.x,p.y,s.z),0.))
      +high.y*(low.x*textureLod(siteMap,vec3(p.x,q.y,s.z),0.)+high.x*textureLod(siteMap,vec3(q,s.z),0.));
    return mix(light,mean,slant);
  }
  // Half the stretch of a flat face under one pixel, in metres, a little more than its
  // true length so that neighbours overlap. It runs away from the eye.
  vec3 pixelRun(vec3 p,vec3 n,float most){
    vec3 v=p-cameraPosition;
    float far=length(v);
    v/=far;
    float facing=abs(dot(n,v));
    vec3 run=v-n*dot(n,v);
    return run/max(.001,length(run))*min(most,1.4*shadowSpan.w*far/max(.01,facing));
  }
  float siteLight(vec3 p,vec3 n,vec3 sun){
    vec3 along=pixelRun(p,n,3.);
    p+=sun*SUN_CLEAR;
    vec3 s=(siteMatrix*vec4(p+n*(.09+.2*grazing(n,sun))+sun*.05,1.)).xyz;
    vec2 rim=min(s.xy,1.-s.xy)/siteTexel.xy;
    // Hand over to the coarse map of the city over the last 20 m.
    float fine=s.z<0.||s.z>1. ? 0. : smoothstep(1.,20.,min(rim.x,rim.y));
    float light=0.;
    if(fine>0.)light=fine*bandLight(vec3(s.xy,s.z-.06*siteTexel.z),(siteMatrix*vec4(along,0.)).xyz,0.,${share.toFixed(2)});
    if(fine<1.){
      s=(cityMatrix*vec4(p+n*(.5+.6*grazing(n,sun))+sun*.3,1.)).xyz;
      rim=min(s.xy,1.-s.xy)/cityTexel.xy;
      float held=s.z<0.||s.z>1. ? 0. : smoothstep(1.,120.,min(rim.x,rim.y));
      if(held>0.)held*=1.-bandLight(vec3(s.xy,s.z-.3*cityTexel.z),(cityMatrix*vec4(along,0.)).xyz,${share.toFixed(2)},${(1 - share).toFixed(2)});
      light+=(1.-fine)*(1.-held);
    }
    return light;
  }
`

// The sun is a disc, half a degree wide. A shadow is crisp behind its leaf and
// spreads with the distance the light has travelled since. Three comparisons
// ask whether the caster stands at least 1, 3 and 7 m towards the sun, and the
// filter widens to suit. The widest radius is twice what the disc alone gives,
// since the crowns cast from fewer, larger leaves, and wind and a long
// exposure soften the dapples in the 1925 plates further.
export const sunEdges = [
  { beyond: 1, radius: 0.022 },
  { beyond: 3, radius: 0.052 },
  { beyond: 7, radius: 0.1 },
]
// A disc whose weights sink to the rim spreads a shadow as far as an even one if it is this much wider.
const soften = Math.sqrt(1.5).toFixed(3)
const steps = sunEdges.map(({ radius }, i) => (radius - (i ? sunEdges[i - 1].radius : 0)).toFixed(4))
// The part of the sun that such a roof lets through as a beam. The rest it scatters, and
// the traced light holds that. In A45684S a panel in the patch is about two and a half
// times as light as its twin in the shade, never white.
const beams: Record<string, number> = { 'Polish painted hall': 0.19 }
function throughGlass() {
  const rooms = grid.rooms.flatMap(({ name, at, turn, size, lantern }) => {
    if (!beams[name]) return []
    const a = (turn * Math.PI) / 180
    const [c, s] = [Math.cos(a), Math.sin(a)].map((v) => v.toFixed(5))
    const w = size[0] / 2,
      d = size[2] / 2
    // The outer face of a wall may lie in the box, and has the whole sun.
    const [west, east, north, south] = (skins[name] ?? [0, 0, 0, 0]).map((v) => v && v + 0.03)
    const between = (at: string, half: number, low: number, high: number) =>
      `${at}>${(low - half).toFixed(3)}&&${at}<${(half - high).toFixed(3)}`
    // The beams under a lantern stand higher than the ceiling, inside its kerb.
    const under = lantern
      ? `||d.y<${lantern.at[1].toFixed(2)}&&distance(p.xz,vec2(${lantern.at[0].toFixed(3)},${lantern.at[2].toFixed(3)}))<${(lantern.radius + 0.4).toFixed(2)}`
      : ''
    return `
    d=p-vec3(${at.map((v) => v.toFixed(3)).join()});
    if(d.y>-.3&&(d.y<${(size[1] - 0.1).toFixed(2)}${under})&&${between(`${c}*d.x-${s}*d.z`, w, west, east)}&&${between(`${s}*d.x+${c}*d.z`, d, north, south)})return ${beams[name].toFixed(3)};`
  })
  return `  float throughGlass(vec3 p){
    vec3 d;${rooms.join('')}
    return 1.;
  }
`
}

const sunShadow = `
  // Leaves set fewer. Their own texture hides the grain, and their normals
  // are those of the crown, so they keep to a plain step off the leaf. Garden plants have
  // normals of their own: they set SUN_STEP to 0 beside it and compare along the leaf's plane.
  #ifdef SUN_TAPS
  #ifndef SUN_STEP
  #define SUN_STEP 1.
  #endif
  #else
  #define SUN_TAPS 16
  #define SUN_STEP 0.
  #endif
  // The card shades pixels in blocks of two by two, and a derivative is the
  // difference within a block. Each corner takes its own quarter of the samples,
  // and the block then shares the mean. A turn that varied across the screen
  // drew woven dots on plain walls instead.
  float quadCorner(){
    // The corner of a triangle has no block. Its samples stay the same wherever it is seen.
    #ifdef FINISH_AT_CORNERS
      return 0.;
    #else
      vec2 odd=mod(floor(gl_FragCoord.xy),2.);
      return odd.x+2.*odd.y;
    #endif
  }
  // Zero on one side of a difference hands the other side to every corner.
  // This also holds where a card takes one difference for the whole block. The
  // mean then covers two corners, still equal in all four.
  float quadMean(float v){
    vec2 odd=mod(floor(gl_FragCoord.xy),2.);
    v=.5*(dFdx(odd.x*v)-dFdx((1.-odd.x)*v));
    return .5*(dFdy(odd.y*v)-dFdy((1.-odd.y)*v));
  }
  // The mean of the corners that face the sun. The others read no shadow, and may
  // not count: their light would show as a white speck on a lit corner in shade.
  // The mean can leave out a corner, which then keeps what it read itself.
  float litMean(float lit,float v){
    float share=quadMean(lit),light=quadMean(lit*v);
    return share>0. ? light/share : v;
  }
  // Only the crisp map deals its samples out over a block. Each pixel reads the map of
  // the site in full, and the mean would cut that shadow into squares of two by two.
  // Where the ground runs away from the eye, a block covers a stripe of ground, and its
  // mean would draw the edge of a shadow in steps. With 16 samples or more each pixel has
  // enough of its own, the same for all, and an edge runs through the blocks as a line.
  float sharedSun(float far,float lit,float v,float run){
    #if SUN_TAPS<16
      return mix(litMean(lit,v),v,max(smoothstep(.6,1.,far),smoothstep(.3,.6,run)));
    #else
      return v;
    #endif
  }
  // A coat of varnish has a normal of its own, so it always asks.
  float facesSun(float facing){
    #ifdef USE_CLEARCOAT
      return 1.;
    #else
      return facing>0. ? 1. : 0.;
    #endif
  }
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
  uniform float sunBlur;
  // Whether the crisp map has its steps, and how much depth level ground gains from dot to dot
  // of it, see shadowSteps.ts.
  uniform vec3 sunSteps;
${throughGlass()}  uniform highp sampler2DShadow siteMap;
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
  // The most sun that any of the rings met.
  float ringSun=0.;
  // How deep a spot may lie before anything around it can stand in its sun, told as at the spot
  // itself with the tilt of level ground taken out. Less than nought where nobody knows.
  float sunFree=-1.;
  // Whether nothing stands so far off or further, within so many dots around.
  bool nothingFar(float deep,float dots){
    return sunFree>=0.&&max(deep,0.)+length(sunSteps.yz)*(dots+3.)<sunFree;
  }
  float sunRing(sampler2DShadow map,vec3 s,float r,float beyond,vec2 k,vec2 j){
    s.z-=beyond;
    // Mostly what throws the shade stands close by, and nothing at all this far off.
    if(nothingFar(s.z,r*float(textureSize(map,0).x))){
      ringSun=1.;
      return 0.;
    }
    vec4 a=vec4(textureLod(map,vec3(s.xy+r*k,s.z),0.),textureLod(map,vec3(s.xy-r*k,s.z),0.),
      textureLod(map,vec3(s.xy+r*j,s.z),0.),textureLod(map,vec3(s.xy-r*j,s.z),0.));
    ringSun=max(ringSun,max(max(a.x,a.y),max(a.z,a.w)));
    return min(1.,2.*(1.-min(min(a.x,a.y),min(a.z,a.w))));
  }
  // The map holds an edge as a stair: beside a long ledge each step runs on for a
  // dozen dots, and no blur of a few dots hides that. So this follows the step on which the
  // spot lies to both its ends, and draws the line that the stair stands for. The run is
  // taken along one side of the map's dots. Returns the light there, the length of the
  // step, or 0 where there is none, and how sure it is that this is a line.
  vec3 stairLine(sampler2DShadow map,vec3 s,vec2 size,vec2 along,vec2 level,float half_){
    vec2 up=along.yx,at=s.xy*size,own=floor(at)+.5;
    float y=dot(at,up),first=floor(y-.5);
    // The four rows around it, and the border between two that differ which lies nearest.
    vec4 row;
    for(int i=0;i<4;i++){
      vec2 to=own*along+(first-.5+float(i))*up;
      row[i]=step(.5,textureLod(map,vec3(to/size,s.z+dot(level,to-at)),0.));
    }
    float border=0.,above=0.,best=9.;
    for(int i=0;i<3;i++){
      float line=first+float(i),off=abs(y-line);
      if(row[i]!=row[i+1]&&off<best){best=off;border=line;above=row[i+1];}
    }
    if(best>8.)return vec3(0.);
    // Read on the border itself, two dots give a half as long as they differ.
    vec2 from_=own*along+border*up,ends=vec2(16.),turn=vec2(0.);
    for(int side=0;side<2;side++){
      float way=side==0 ? -1. : 1.;
      for(int i=0;i<8;i++){
        float far=1.5+2.*float(i);
        vec2 to=from_+way*far*along;
        float two=textureLod(map,vec3(to/size,s.z+dot(level,to-at)),0.);
        if(abs(two-.5)<.1)continue;
        to=from_+way*(far-.5)*along;
        float one=textureLod(map,vec3(to/size,s.z+dot(level,to-at)),0.);
        bool goes=abs(one-.5)<.1;
        if(goes)one=2.*two-.5;
        ends[side]=far-(goes ? 0. : 1.);
        // The row that gave way tells whether the next step lies higher or lower.
        turn[side]=(one>.5)==(above>.5) ? -.5 : .5;
        break;
      }
    }
    // Leaves and all else that is round have short steps, or steps that turn back on themselves.
    // There is no line to follow there, and the soft light of the map is right.
    float sure=smoothstep(4.,8.,(ends.x+ends.y)*(turn.x*turn.y>0. ? .5 : 1.));
    if(sure<=0.)return vec3(0.);
    // Where a face runs into what shades it, as a wall into the underside of a ledge, the map
    // cannot tell the two apart for the last few centimetres. That is shade as well.
    // A face that is in the map itself is as near everywhere, and a bar no thicker than that is
    // its own neighbour. So the dots further off, on both sides, tell which it is.
    float out_=above>.5 ? 1. : -1.;
    vec2 lit=own*along+(border+.5*out_)*up;
    float touch=.06*shadowSpan.y;
    bool meets=false;
    if(textureLod(map,vec3(lit/size,s.z+dot(level,lit-at)+touch),0.)<.5){
      float inside=0.;
      for(int i=0;i<2;i++){
        vec2 off_=lit+(2.+2.*float(i))*out_*up,in_=lit-(3.+2.*float(i))*out_*up;
        if(textureLod(map,vec3(off_/size,s.z+dot(level,off_-at)+touch),0.)>.5)meets=true;
        inside+=textureLod(map,vec3(in_/size,s.z+dot(level,in_-at)),0.);
      }
      if(meets)return inside>.5 ? vec3(-1.) : vec3(0.,99.,sure);
    }
    // What shades it so closely may be the back of the same thin bar.
    vec2 dark=lit-out_*up;
    if(textureLod(map,vec3(dark/size,s.z+dot(level,dark-at)-touch),0.)>.5)return vec3(-1.);
    float x=dot(at-own,along),t=clamp((x+ends.x)/(ends.x+ends.y),0.,1.);
    float line=turn.x*turn.y>0. ? turn.x*abs(2.*t-1.) : mix(turn.x,turn.y,t);
    float lean=(turn.y-turn.x)/(ends.x+ends.y);
    float off=(y-border-line)/sqrt(1.+lean*lean);
    return vec3(mix(1.-above,above,smoothstep(-half_,half_,off)),ends.x+ends.y,sure);
  }
  // The sun that all samples within so many dots of a spot meet: 0 or 1, or less than nought
  // where they may differ. The comparisons lie between two depths, told as at the spot itself
  // with the tilt of level ground taken out.
  float sunSame(sampler2DShadow map,vec2 at,vec2 size,float within,float nearest,float farthest){
    // WebGL reads no single depth of a map that compares.
    #ifdef MARQUETRY
    sunFree=-1.;
    if(sunSteps.x<.5||within>${holds[1].toFixed(1)})return -1.;
    vec2 spot=fract(at)*size;
    ivec2 own=ivec2(spot);
    int wide=within>${holds[0].toFixed(1)} ? 2 : 0;
    // From the spot to the middle of its block, which is twice as wide in the second.
    float block=wide>0 ? 32. : 8.;
    float near=dot(sunSteps.yz,(floor(spot/block)+.5)*block-spot);
    float first=texelFetch(map,own>>(3+wide),3+wide).r;
    if(max(farthest+near,0.)<first)return 1.;
    sunFree=first-near;
    block*=2.;
    near=dot(sunSteps.yz,(floor(spot/block)+.5)*block-spot);
    return min(nearest+near,1.)>texelFetch(map,own>>(4+wide),4+wide).r ? 0. : -1.;
    #else
    return -1.;
    #endif
  }
  // Every look names the full map (textureLod), or the card works out from the slope between dots
  // which of the map's steps would do.
  float sunShadow(sampler2DShadow map,vec2 size,float bias,float radius,vec4 q,vec3 n,vec3 sun,float pixel,vec3 stretch){
    vec3 s=q.xyz/q.w;
    s.z+=bias-(SUN_CLEAR+SUN_OFF)*shadowSpan.y;
    if(any(lessThan(s.xy,vec2(0.)))||any(greaterThan(s,vec3(1.))))return 1.;
    // From here on where it lies in the picture, which repeats.
    s.xy+=shadowShift;
    // A pixel that covers a long strip keeps its own light, see sharedSun. All four then
    // take the same samples, or patches of sun come out woven.
    float corner=SUN_TAPS<16&&length(stretch.xy)<.25*shadowSpan.x ? quadCorner() : 0.;
    float a=.39+.3927*corner;
    vec2 k=vec2(cos(a),sin(a)),j=vec2(-k.y,k.x);
    vec2 r=shadowSpan.x*vec2(.07);
    // To clear a tilted plane, a disc needs its radius times the sine.
    float sine=sqrt(max(0.,1.-pow(dot(n,sun),2.)));
    vec3 lift=offSun(n,sun)*sine;
    // Even a crisp edge reads four texels, 9 cm to each side. In a corner of a room
    // those lie outdoors, so there the face is read from a little inside the room.
    float room=1.-smoothstep(.3,1.,shadowSpan.z);
    float clear=.07*grazing(n,sun);
    // The step into the room must not leave the next wall behind, so it also goes
    // back along the ray, away from the sun. That slides no shadow along the face.
    s+=mix(lift*clear,.12*offSun(n,sun)+vec3(0.,0.,.1*shadowSpan.y),room);
    // The face's own depth beside this spot, for a map unit across and along.
    vec2 fall=shadowSpan.y/(shadowSpan.x*max(.1,dot(n,sun)))*alongMap(n);
    // Along the eye's line the samples run the length of the pixel. Leaves take a disc.
    // Indoors the plane of a face runs on through the next wall and out into the sun, which
    // drew a strip of light down the corner. There the small disc stays level.
    vec3 along=(1.-SUN_STEP)*(1.-room)*stretch;
    vec2 slope=(1.-SUN_STEP)*(1.-room)*fall;
    // Mostly all that is asked below gives the same, and one look tells.
    float least=radius/size.x;
    float most=max(sunBlur+${sunEdges.at(-1)!.radius.toFixed(3)}*shadowSpan.z,SUN_STEP*pixel);
    float around=max(least,most*shadowSpan.x);
    // How far each of them can come above or below level ground through the spot.
    vec3 level=vec3(-sunSteps.yz*size,1.);
    float deep=abs(dot(along,level));
    float rise=SUN_STEP*most*dot(lift,level);
    float lean=length(slope+level.xy);
    // A sample reads whole dots, up to two away.
    float dots=2.*(abs(sunSteps.y)+abs(sunSteps.z));
    #ifdef SUN_CARVED
    float towards=1.5*most*shadowSpan.y;
    #else
    float towards=0.;
    #endif
    // Two dots more, as a sample reads its neighbours. In plain sun the disc stays small.
    float same=sunSame(map,s.xy,size,(${soften}*around+length(along.xy)+SUN_STEP*most*length(lift.xy))*size.x+2.,
      s.z-deep-dots+min(rise,0.)-towards-${soften}*lean*around,
      s.z+deep+dots+max(rise,0.)+${soften}*lean*max(least,max(sunBlur,SUN_STEP*pixel)*shadowSpan.x));
    if(same>=0.)return same;
    // Leaves ask at three points.
    #if SUN_TAPS<16
    vec3 far=vec3(0.);
    // The blocks reach at least ${holds[0]} dots around.
    if(r.x*size.x>${(holds[0] - 2).toFixed(1)}||!nothingFar(s.z-${sunEdges[0].beyond.toFixed(1)}*shadowSpan.y,r.x*size.x))far=1.-vec3(
      textureLod(map,vec3(s.xy+r*k,s.z-${sunEdges[0].beyond.toFixed(1)}*shadowSpan.y),0.),
      textureLod(map,vec3(s.xy+r*(-.5*k+.866*j),s.z-${sunEdges[1].beyond.toFixed(1)}*shadowSpan.y),0.),
      textureLod(map,vec3(s.xy-r*(.5*k+.866*j),s.z-${sunEdges[2].beyond.toFixed(1)}*shadowSpan.y),0.));
    #else
    // All else in rings as wide as the blur they would give, or the rim of a thin post's shadow
    // is soft from within and hard from without.
    vec3 far=vec3(${sunEdges
      .map(
        ({ beyond, radius }) =>
          `sunRing(map,s,${radius.toFixed(3)}*shadowSpan.x*shadowSpan.z,${beyond.toFixed(1)}*shadowSpan.y,k,j)`,
      )
      .join(',\n      ')});
    #endif
    float wide=sunBlur+dot(far,vec3(${steps.join()}))*shadowSpan.z;
    // Close to what casts it, the shadow is as crisp as the map allows. A cubic
    // B-spline in four samples tells whether an edge is near at all.
    bool crisp=wide<=0.;
    #if SUN_TAPS>=16
      crisp=wide*shadowSpan.x<=1./size.x;
    #endif
    if(crisp&&pixel*shadowSpan.x<1.5/size.x){
      vec2 at=s.xy*size-.5,f=fract(at),g=1.-f;
      vec2 low=g*g*g/6.+2./3.-.5*f*f*(2.-f),high=1.-low;
      vec2 p=(floor(at)-.5+(2./3.-.5*f*f*(2.-f))/low)/size,q=(floor(at)+1.5+f*f*f/6./high)/size;
      float soft=low.y*(low.x*textureLod(map,vec3(p,s.z),0.)+high.x*textureLod(map,vec3(q.x,p.y,s.z),0.))
        +high.y*(low.x*textureLod(map,vec3(p.x,q.y,s.z),0.)+high.x*textureLod(map,vec3(q,s.z),0.));
      #if SUN_TAPS>=16
      // A face that the sun only grazes stretches each dot to a hand's width, and stays soft.
      if(soft>.002&&soft<.998&&dot(n,sun)>.25){
        float half_=clamp(max(wide*shadowSpan.x*size.x,.7*pixel*shadowSpan.x*size.x),.5,1.);
        vec2 level=(1.-room)*fall/size;
        vec3 a=stairLine(map,s,size,vec2(1.,0.),level,half_),b=stairLine(map,s,size,vec2(0.,1.),level,half_);
        // As before where nothing is certain.
        if(max(a.y,b.y)<90.&&min(a.x,b.x)<0.)return soft;
        vec3 line=a.y>=b.y ? a : b;
        return mix(soft,line.x,line.z);
      }
      #endif
      return soft;
    }
    #ifdef SUN_CARVED
    // A carved face turns away within the width of the disc. Its plane would run far up
    // towards the eave that shades it, and a step off the face goes another way at every
    // pixel. Both cut the edge of the shadow into a comb. So it steps towards the sun.
    s.z-=1.5*wide*shadowSpan.y;
    #else
    s+=SUN_STEP*lift*max(0.,wide-clear);
    #endif
    r=vec2(max(least,max(wide,SUN_STEP*pixel)*shadowSpan.x));
    // Every sample is compared with the depth of the face at that spot, so a
    // wide disc cannot shade its own face. Moving the whole disc out instead
    // slid the shadow along a wall that the sun only grazes, and broke it up
    // into blocks.
    float light=0.;
    #if SUN_TAPS<16
      // Each corner has a full disc of its own, turned and shifted to fall
      // between the samples of the others.
      a=vec4(0.,1.9,.95,2.85)[int(corner)];
      float shift=vec4(.125,.625,.375,.875)[int(corner)];
      k=vec2(cos(a),sin(a));
      for(int i=0;i<SUN_TAPS;i++){
        vec2 off=sqrt((float(i)+shift)/float(SUN_TAPS))*r*k;
        vec3 run=along*(2.*fract(float(i)*.618+shift)-1.);
        light+=textureLod(map,vec3(s.xy+off+run.xy,s.z+dot(slope,off)+run.z),0.);
        k=k*-.73737+vec2(-k.y,k.x)*.67549;
      }
      return light/float(SUN_TAPS);
    #else
      // Under leaves most of what the disc meets is shade, and a gap no wider than a dot of the
      // map throws a dim coin of sun as wide as the disc. Samples strewn over the disc hit such
      // a gap or miss it from one pixel to the next, and the coin gets a torn rim. So the disc is
      // laid over the dots themselves: each look lies on a corner between four of them and none
      // is left out or counted twice. Weights that sink to nothing at the rim let looks come and
      // go unseen. This spreads as much as an even disc of the radius above.
      float reach=${soften}*r.x*size.x;
      if(reach<8.&&length(along.xy)*size.x<2.){
        vec2 at=s.xy*size;
        #ifdef MARQUETRY
        // So small a disc would meet each dot four times over. The card can hand over four dots
        // apart at one look, each with a weight of its own.
        if(reach<=3.2){
          float whole=0.;
          vec2 first=2.*ceil((at-reach-1.)/2.),last=at+reach+1.;
          for(float y=first.y;y<last.y;y+=2.)for(float x=first.x;x<last.x;x+=2.){
            vec2 off=vec2(x,y)-at;
            // Each dot counts for the four corners it touches, as a look at each would have it.
            vec3 dx=off.x+vec3(-1.,0.,1.),dy=off.y+vec3(-1.,0.,1.);
            dx=1.-dx*dx/(reach*reach);
            dy*=dy/(reach*reach);
            vec3 low=max(dx-dy.x,0.),own=max(dx-dy.y,0.),high=max(dx-dy.z,0.);
            vec2 a=low.xy+low.yz,b=own.xy+own.yz,c=high.xy+high.yz;
            vec4 weight=vec4(b.x+c.x,b.y+c.y,a.y+b.y,a.x+b.x);
            float all=dot(weight,vec4(1.));
            if(all<=0.)continue;
            off/=size;
            light+=dot(weight,textureGather(map,s.xy+off,s.z+dot(slope,off)));
            whole+=all;
          }
          return light/whole;
        }
        #endif
        float gap=reach>3.2 ? 2. : 1.,whole=0.;
        vec2 from=ceil((at-reach)/gap)*gap,to=at+reach;
        for(float y=from.y;y<to.y;y+=gap)for(float x=from.x;x<to.x;x+=gap){
          vec2 off=vec2(x,y)-at;
          float weight=1.-dot(off,off)/(reach*reach);
          if(weight<=0.)continue;
          off/=size;
          light+=weight*textureLod(map,vec3(s.xy+off,s.z+dot(slope,off)),0.);
          whole+=weight;
        }
        return light/whole;
      }
      // A spiral of 48, every third first. In plain shade, where the rings met no sun either,
      // these are enough. A small gap between leaves falls through between them, and the fleck
      // of dim light that it throws would end in steps. So elsewhere two in three have to
      // agree. In the soft rim all are taken, or a gap the size of a hand falls apart into a
      // rosette of dots.
      for(int turn=0;turn<3;turn++){
        a=2.39996*float(turn);
        k=vec2(cos(a),sin(a));
        for(int i=0;i<16;i++){
          float at=float(3*i+turn);
          vec2 off=sqrt((at+.5)/48.)*r*k;
          vec3 run=along*(2.*fract(at*.618)-1.);
          light+=textureLod(map,vec3(s.xy+off+run.xy,s.z+dot(slope,off)+run.z),0.);
          k=k*.60847+vec2(-k.y,k.x)*.79358;
        }
        float met=float(16*turn+16);
        if((turn==1||ringSun<.01)&&(light<.01||light>met-.01))return light/met;
      }
      return light/48.;
    #endif
  }
`

// Fade relative to the viewer's ground point, not the moving map edge. The
// guard band contains the full filter footprint on BOTH sides of a refresh.
// Mirrors sample the same weights as the main view.
function bindFade(
  scene: T.Scene,
  origin: T.Vector3,
  span: T.Vector4,
  shift: T.Vector2,
  site: ReturnType<typeof siteSun>,
) {
  // A photograph has no fade radius. It hands over at the edge of its map.
  const fade = `farWeight(vDirectionalShadowCoord[ i ].xy)`
  const lights = T.ShaderChunk.lights_fragment_begin
  // Beyond the crisp map, use the fixed map of the whole site together with
  // the conservative solid sections of the bridge and banks.
  // A face turned from the sun takes no light from it, so nothing needs to be read
  // there. Leaves and petals let light through from behind and always ask.
  const distant = (through: boolean, fn?: string) => {
    const point = 'cameraPosition + eyeOffset'
    const lit = through ? '1.' : 'facesSun(dot(geometryNormal, directLight.direction))'
    const far = `siteLight(${point}, nonPerturbedNormal * mat3(viewMatrix), solarDirection)`
    const near = `sunShadow(directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ], nonPerturbedNormal * mat3(viewMatrix), solarDirection, min(.25, shadowSpan.w * length(vViewPosition) / max(.1, abs(dot(nonPerturbedNormal, normalize(vViewPosition))))), offSun(pixelRun(${point}, nonPerturbedNormal * mat3(viewMatrix), 1.), solarDirection))`
    // The soft light that was traced ahead (docs/soft-light.md). The sun is always live.
    const soft = `
      vec4 softGot = vec4(0.);
      #ifndef CROWN_SUN
        #define CROWN_SUN -1.
      #endif
      float softKnown = 0.;
      #if defined(SOFT) && !defined(CROWN_LIGHT)
        #define SOFT_READ
        // Rooms keep their own probes, which know their lamps and were judged by their photographs.
        float ownRoom = inRoom(${point}, nonPerturbedNormal * mat3(viewMatrix));
        vec3 softFace = nonPerturbedNormal * mat3(viewMatrix);
        #ifdef SOFT_TURF
          // A blade of grass has the light of the ground it stands on.
          if (SOFT_TURF) softFace = vec3(0., 1., 0.);
        #endif
        if (ownRoom < 1.) softKnown = (1. - ownRoom) * softLight(${point}, softFace, softGot);
      #endif
    `
    return (
      soft +
      lights.replace(
        /getShadow\( directionalShadowMap[^)]+\)/,
        // Where one map has all the weight, the other is not read.
        `CROWN_SUN >= 0. ? CROWN_SUN : throughGlass(${point})*sharedSun(${fade}, ${lit}, ${lit} > 0. ? mix(${fade} < 1. ? ${near} : 1., ${fade} > 0. ? ${fn ? `min(${fn}(${point}, solarDirection), ${far})` : far} : 1., ${fade}) : 1., length(pixelRun(${point}, nonPerturbedNormal * mat3(viewMatrix), 1.)))`,
      )
    )
  }
  const variants = [false, true].map((through) => ({
    chunk: distant(through),
    bridge: distant(through, 'deckLight'),
    quay: distant(through, 'bankLight'),
  }))
  const bound = new Set<T.Material>()
  scene.traverse((mesh) => {
    if (!(mesh instanceof T.Mesh)) return
    if (
      mesh.castShadow &&
      !(mesh instanceof T.InstancedMesh) &&
      !mesh.customDepthMaterial &&
      mesh.onBeforeShadow === T.Object3D.prototype.onBeforeShadow
    ) {
      mesh.onBeforeShadow = omitOpaqueMap
    }
    if (!mesh.receiveShadow) return
    const mat = mesh.material
    if (!(mat instanceof T.MeshStandardMaterial) || bound.has(mat)) return
    bound.add(mat)
    const previous = mat.onBeforeCompile
    const key = mat.customProgramCacheKey()
    const deck = mat.userData.deckShadow === true
    const bank = mat.userData.bankShadow === true
    mat.customProgramCacheKey = () =>
      key + (deck ? '-shadow-deck' : bank ? '-shadow-bank' : '-shadow-focus')
    mat.onBeforeCompile = (shader, renderer) => {
      previous.call(mat, shader, renderer)
      shader.uniforms.shadowFocus = { value: origin }
      shader.uniforms.shadowSpan = { value: span }
      shader.uniforms.shadowShift = { value: shift }
      shader.uniforms.sunBlur = sunBlur
      shader.uniforms.sunSteps = sunSteps
      Object.assign(shader.uniforms, site.uniforms)
      const { chunk, bridge, quay } =
        variants[/directLight\s*\.\s*color/.test(shader.fragmentShader) ? 1 : 0]
      shader.fragmentShader =
        'uniform vec3 shadowFocus;\nuniform vec4 shadowSpan;\n' +
        sunShadow +
        siteLight +
        (deck ? deckLight : bank ? bankLight : '') +
        shader.fragmentShader.replace(
          '#include <lights_fragment_begin>',
          deck ? bridge : bank ? quay : chunk,
        )
    }
  })
}

// In a room the disc of the sun stays small and level. A wide one, meant for a tree far
// outside, reaches past the thin wall in between.
const indoors = 0.25
// Metres by which a glass roof spreads the sun. The small old panes of the Polish
// lantern lie in lead, each a little askew, and A45684S has no hard edge anywhere.
const glazed: Record<string, number> = { 'Polish painted hall': 0.3 }
const sunBlur = { value: 0 }
const sunSteps = { value: new T.Vector3() }
// Nobody gets into the shops of the bridge. Whoever stands in their row stands in one of its open arches, so the
// eye there is that of the street. The older light of the walk was judged without that.
const passages = lightKept ? ['Eastern shops of the bridge', 'Western shops of the bridge'] : []
// How far the visitor stands inside one of the traced rooms, from 0 to 1.
export const housed = { value: 0 }
function spread(view: View) {
  let within = 0
  sunBlur.value = 0
  for (const { name, share } of roomsAround(view)) {
    if (passages.includes(name)) continue
    within = Math.max(within, share)
    sunBlur.value = Math.max(sunBlur.value, share * (glazed[name] ?? 0))
  }
  housed.value = within
  return T.MathUtils.lerp(1, indoors, within)
}

export function streetShadows(
  scene: T.Scene,
  sun: T.DirectionalLight,
  made?: MadeShade,
  /** Tiles of the crisp map that were drawn before (nearShade.ts). Good for this one sun only. */
  files?: { sun: T.Vector3; of: NearFiles },
) {
  const kept = files && nearShade(files.of)
  let still = false
  // How far the crisp circle has opened since its tiles came, and when that was looked at last.
  let open = 1,
    openedAt = 0
  const focus = new T.Vector3()
  // Map units per metre, across the light and along it, then how wide a shadow spreads,
  // and half a pixel as an angle. On ground seen at a slant a pixel covers more than a
  // leaf's shadow, which has to soften to match or it breaks up into dashes.
  const span = new T.Vector4(0, 0, 1, 0)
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
  // How much depth level ground gains from dot to dot of the map.
  const tilt = new T.Vector2()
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
  const update = (v: View, fov = 56) => {
    span.z = spread(v)
    span.w = Math.tan(((fov / 2) * Math.PI) / 180) / 1100
    incoming.subVectors(sun.position, target.position).normalize()
    const reset = incoming.distanceToSquared(direction) > 1e-16
    if (reset) {
      direction.copy(incoming)
      still = !!files && files.sun.angleTo(direction) < 1e-4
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
    const coverage = Math.max(0.01, crisp * open * T.MathUtils.lerp(street, 0.01, high))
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
    span.set(1 / (2 * r), 1 / deep, span.z, span.w)
    reach = r
    settle()
    const [ax, ay, az, , , , , , bx, by, bz] = shadow.matrix.elements
    tilt.set(az * by - bz * ay, ax * bz - bx * az).divideScalar((ax * by - bx * ay) * shadow.mapSize.x)
    return true
  }
  let begun = false
  let steps: ReturnType<typeof shadowSteps>
  const cast = (renderer: T.WebGLRenderer, eye: T.Camera) => {
    if (!begun) {
      onlyDepth(renderer, map)
      steps = shadowSteps(renderer, map)
    }
    begun = true
    renderer.shadowMap.needsUpdate = true
    castShadows(renderer, scene, eye)
    // Where nothing here is on the sun's own layer, three fills the map with the next picture.
    const drawn = !renderer.shadowMap.needsUpdate
    if (drawn) steps?.(map.scissor, tilt)
    sunSteps.value.set(drawn && steps ? 1 : 0, tilt.x, tilt.y)
  }
  /**
   * Draw what the map lacks. `again` says that finer shapes have come. A new tile lies at the
   * rim, where the map of the whole site still has all the weight. So one patch a frame will
   * do, unless the visitor is so fast that a tile is needed at once.
   */
  const draw = (renderer: T.WebGLRenderer, eye: T.Camera, again = false) => {
    const { x: size } = shadow.mapSize
    if (still && kept) fromFiles(renderer, size)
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
    if (again) for (let k = 0; k < held.length; k++) if (!painted.has(k)) old.add(k)
    const at = tileOf
    const lacks = (k: number) => held[k] !== at(k).join() && !(still && kept?.has(...at(k)))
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
      if (drew && !near) break
      const wanted = missing.length ? new Set(missing) : old
      const [first] = wanted
      complete = first === undefined
      if (complete) break
      const most = missing.length ? tiles : tiles / 2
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
      cast(renderer, eye)
      drew = true
      for (let y = 0; y < high; y++)
        for (let x = 0; x < wide; x++) {
          const k = first + x + y * tiles
          held[k] = at(k).join()
          old.delete(k)
          painted.delete(k)
        }
      settle()
    }
  }
  // The squares of the picture that came from files.
  const painted = new Set<number>()
  /** Which tile belongs in a square of the picture. */
  const tileOf = (k: number): [number, number] => {
    const place = (square: number, from: number, middle: number) => {
      const first = middle - tiles / 2
      return first + wrap(square + from - tiles / 2 - first)
    }
    return [place(k % tiles, fromX, cx), place(Math.floor(k / tiles), fromY, cy)]
  }
  /**
   * Writes the tiles that have come from files, the nearest first. The circle stays shut after a leap
   * until it has all it shows, and the large map has the shade meanwhile. Nothing is drawn for them.
   */
  function fromFiles(renderer: T.WebGLRenderer, size: number) {
    const dots = size / tiles
    const [ex, ey] = [cx + (focus.x - 0.5) * tiles, cy + (focus.y - 0.5) * tiles]
    const all = held
      .map((_, k) => {
        const at = tileOf(k)
        const dx = Math.max(at[0] - ex, ex - at[0] - 1, 0),
          dy = Math.max(at[1] - ey, ey - at[1] - 1, 0)
        return { k, at, away: Math.hypot(dx, dy) }
      })
      .sort((a, b) => a.away - b.away)
    // Where some have none, all is drawn as ever.
    if (whole && !all.some(({ at }) => kept!.has(...at))) {
      open = 1
      return
    }
    if (whole) {
      held.fill('')
      old.clear()
      painted.clear()
      whole = false
      open = 0
      // It was laid out for this picture as if it were open.
      focus.z = reach / 0.01
    }
    if (!begun) {
      onlyDepth(renderer, map)
      steps = shadowSteps(renderer, map)
      begun = true
    }
    const lie = T.MathUtils.clamp(shadow.camera.far - shadow.camera.near, 1, 1e5)
    let most = 32,
      shows = true
    for (const { k, at, away } of all) {
      if (held[k] === at.join()) continue
      const inside = away < fadeEnd * tiles + 0.5
      if (!kept!.has(...at)) continue
      if (!kept!.ask(...at) || !most) {
        shows &&= !inside
        continue
      }
      most--
      const corner = [(k % tiles) * dots, Math.floor(k / tiles) * dots]
      kept!.paint(renderer, map, at, corner, dots, shadow.camera.near, lie)
      steps?.({ x: corner[0], y: corner[1], width: dots, height: dots }, tilt)
      sunSteps.value.set(steps ? 1 : 0, tilt.x, tilt.y)
      held[k] = at.join()
      old.delete(k)
      painted.add(k)
    }
    const now = performance.now()
    if (!shows && open < 1) open = 0
    else if (open < 1) open = Math.min(1, open + Math.min(50, now - openedAt) / 250)
    openedAt = now
    if (open < 1) globalThis.dispatchEvent?.(new Event('picture'))
  }
  /** Hands over every tile that is there in full, to be kept in files. */
  async function readNear(renderer: T.WebGLRenderer) {
    const dots = shadow.mapSize.x / tiles
    const read = nearReader(renderer, dots)
    const { near, far } = shadow.camera
    const out: { at: number[]; range: number[]; numbers: Uint16Array }[] = []
    for (let k = 0; k < held.length; k++) {
      const at = tileOf(k)
      if (held[k] !== at.join() || old.has(k) || painted.has(k)) continue
      const corner = [(k % tiles) * dots, Math.floor(k / tiles) * dots]
      out.push({ at, ...(await read(map, corner, near, far - near)) })
    }
    return { tiles: out, left: old.size, dots }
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
  return {
    update,
    draw,
    drawSite,
    crispness,
    renewSite: site.renew,
    stepSite: site.step,
    site,
    readNear,
  }
}
