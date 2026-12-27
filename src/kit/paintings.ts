import * as T from 'three'
import { cameFrom, picture as fetched, smallOf, starting } from '../renderer/pictures.ts'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { placement } from './kit.ts'
import { mirrorStreet } from '../places/south/galleryPolish.ts'

// Murals and canvases copied from period photographs. Each picture is the work
// itself, straightened and cleared of light and grain by tools/paintings.py.
// See research/paintings.md for the plates behind each one.
type Hanging = {
  name: string
  // Outline in metres, anticlockwise. The picture fills its bounding box.
  outline: [number, number][]
  // A curved wall brings its own shape, and its paper repeats.
  shape?: T.BufferGeometry
  at: T.Matrix4
  finish: Surface
}
type Surface = {
  // Average colour, shown until the picture arrives.
  tone: number
  // The picture holds the depth of cuts through pale plaster to a dark coat.
  cut?: boolean
  // Canvas with a little sheen, in place of paint on trowelled lime.
  oil?: boolean
  // Glazed mosaic, which shines more than paint.
  glaze?: boolean
  // Every other repeat is turned over, for a pattern without a natural join.
  mirror?: boolean
  // Laid over the whole picture where the plate it was copied from shows it darker beside the wall.
  dye?: number
  // Stained glass. Above zero is how brightly daylight shines through it, below
  // zero how pale it looks from outside.
  lit?: number
}
const hangings: Hanging[] = []
// Built forms that share one picture, already in site coordinates.
const forms = new Map<
  string,
  { tone: number; finish: number | 'polished'; shapes: T.BufferGeometry[] }
>()

// Add a form with its own places on a picture, standing in the current group.
// `finish` is a roughness, or 'polished': stone that mirrors the path before Plumet's galleries.
export function paintedForm(
  name: string,
  shape: T.BufferGeometry,
  tone: number,
  finish: number | 'polished' = 0.86,
) {
  const form = forms.get(name) ?? { tone, finish, shapes: [] }
  forms.set(name, form)
  form.shapes.push(shape.applyMatrix4(placement()))
}

// Hang a picture facing +z in the current group.
export function painting(
  name: string,
  outline: [number, number][],
  x: number,
  y: number,
  z: number,
  finish: Surface,
) {
  hangings.push({
    name,
    outline,
    at: placement().multiply(new T.Matrix4().makeTranslation(x, y, z)),
    finish,
  })
}

// Paper the walls of the current group. The picture repeats at whole steps of uv.
export function paper(name: string, points: number[], uv: number[], index: number[], finish: Surface) {
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  shape.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  shape.setIndex(index)
  shape.computeVertexNormals()
  hangings.push({ name, outline: [], shape, at: placement(), finish })
}

// One pixel of the average colour. Offline tools have no canvas and draw nothing.
export function standIn(tone: number) {
  if (typeof document === 'undefined') return undefined
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#' + tone.toString(16).padStart(6, '0')
  ctx.fillRect(0, 0, 1, 1)
  return canvas
}
const load = (map: T.Texture, name: string) =>
  void fetchPicture(map, './paintings/' + name + '.webp').catch((e) => console.warn(e))
// One picture for a material that draws the rest of its surface itself.
export function picture(name: string, tone: number) {
  const map = new T.Texture(standIn(tone))
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  map.needsUpdate = !!map.image
  if (map.image) load(map, name)
  return map
}
export async function fetchPicture(map: T.Texture, url: string) {
  cameFrom(map, url, true)
  const small = await smallOf(url, true)
  const image = small?.image ?? (await fetched(url, true))
  // The stand-in has another size, so its storage cannot be reused.
  map.dispose()
  map.image = image
  cameFrom(map, url, true, small ?? image)
  if (small) starting.set(map.source, { map, since: performance.now(), late: true })
  map.flipY = false
  map.needsUpdate = true
  // The decoded copy is several times the size of the file.
  map.onUpdate = () => {
    map.onUpdate = null
    image.close()
  }
  // A still view is drawn once, so ask for another frame.
  window.dispatchEvent(new Event('picture'))
}

// Sgraffito. The pale coat is cut away to the slate coloured coat beneath, so
// each line is a groove 3 mm deep with one bright and one shaded edge.
function cutLines(s: T.WebGLProgramParametersWithUniforms) {
  s.vertexShader =
    'varying vec3 vAcross, vUpward;\n' +
    s.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       vAcross=normalize((modelViewMatrix*vec4(1.,0.,0.,0.)).xyz);
       vUpward=normalize((modelViewMatrix*vec4(0.,1.,0.,0.)).xyz);`,
    )
  s.fragmentShader =
    'uniform float cut;\nuniform vec2 extent;\nvarying vec3 vAcross, vUpward;\n' +
    s.fragmentShader
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
         diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.665,.637,.539),vec3(.112,.125,.142),texture2D(map,vMapUv).g),cut);`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
         // Compare points 4 mm apart, a little less than the finest line.
         vec2 near=vec2(.002)/extent;
         vec2 slope=vec2(
           texture2D(map,vMapUv+vec2(near.x,0.)).g-texture2D(map,vMapUv-vec2(near.x,0.)).g,
           texture2D(map,vMapUv+vec2(0.,near.y)).g-texture2D(map,vMapUv-vec2(0.,near.y)).g)*(.003/.004)*cut;
         normal=normalize(normal+slope.x*vAcross+slope.y*vUpward);`,
      )
}
// Trowelled lime under the paint. The relief shows close up in raking sun and
// the uneven coat keeps the colour from looking printed.
export function hangPaintings(scene: T.Scene, plaster: T.MeshStandardMaterial) {
  for (const [name, { tone, finish, shapes }] of forms) {
    const map = new T.Texture(standIn(tone))
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    // Stone that goes on past the edge of its picture.
    if (shapes.some(({ attributes: { uv } }) => (uv.array as Float32Array).some((q) => q > 1.01)))
      map.wrapS = map.wrapT = T.RepeatWrapping
    map.needsUpdate = !!map.image
    const mesh = new T.Mesh(
      mergeGeometries(shapes),
      finish === 'polished'
        ? mirrorStreet(
            new T.MeshStandardMaterial({ map, roughness: 0.2, envMapIntensity: 0.6 }),
            name.endsWith('east') ? 'red post' : 'grey post',
          )
        : new T.MeshStandardMaterial({ map, roughness: finish }),
    )
    mesh.name = 'painted ' + name
    mesh.castShadow = mesh.receiveShadow = true
    scene.add(mesh)
    if (map.image) void fetchPicture(map, './paintings/' + name + '.webp').catch((e) => console.warn(e))
  }
  forms.clear()
  for (const { name, outline, shape, at, finish } of hangings.splice(0)) {
    const g = shape ?? new T.ShapeGeometry(new T.Shape(outline.map(([x, y]) => new T.Vector2(x, y))))
    g.computeBoundingBox()
    const { min, max } = g.boundingBox!
    const p = g.attributes.position,
      uv = g.attributes.uv
    for (let i = 0; i < p.count && !shape; i++)
      uv.setXY(i, (p.getX(i) - min.x) / (max.x - min.x), (p.getY(i) - min.y) / (max.y - min.y))
    const map = new T.Texture(standIn(finish.tone))
    if (!finish.cut) map.colorSpace = T.SRGBColorSpace
    if (shape) map.wrapS = map.wrapT = finish.mirror ? T.MirroredRepeatWrapping : T.RepeatWrapping
    map.anisotropy = 8
    map.needsUpdate = !!map.image
    const material = new T.MeshStandardMaterial({
      map,
      color: finish.dye ?? 0xffffff,
      normalMap: plaster.normalMap,
      normalScale: finish.oil ? new T.Vector2(0.14, 0.14) : new T.Vector2(0.4, 0.4),
      roughness: finish.glaze ? 0.42 : finish.oil ? 0.78 : 0.93,
    })
    // One shader program for every kind of picture, so each adds only a texture.
    material.customProgramCacheKey = () => 'painting'
    material.onBeforeCompile = (s) => {
      cutLines(s)
      s.uniforms.cut = { value: finish.cut ? 1 : 0 }
      s.uniforms.extent = { value: new T.Vector2(max.x - min.x, max.y - min.y) }
      s.uniforms.coat = { value: finish.oil ? new T.Vector2(0.95, 0.06) : new T.Vector2(0.86, 0.16) }
      s.uniforms.lit = { value: finish.lit ?? 0 }
      s.uniforms.lime = { value: plaster.map }
      s.vertexShader = s.vertexShader.replace(
        '#include <uv_vertex>',
        '#include <uv_vertex>\n vNormalMapUv=(position.xy+vec2(position.z,0.))*.83;',
      )
      s.fragmentShader =
        'uniform sampler2D lime;\nuniform vec2 coat;\nuniform float lit;\n' +
        s.fragmentShader.replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
           float lay=texture2D(lime,vNormalMapUv).g+.5*texture2D(lime,vNormalMapUv*3.7+.3).g;
           diffuseColor.rgb*=coat.x+coat.y*lay;
           float lead=smoothstep(.02,.1,dot(diffuseColor.rgb,vec3(.3,.5,.2)));
           totalEmissiveRadiance+=diffuseColor.rgb*max(lit,0.);
           diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.4,.42,.46)*(.12+.88*lead),max(-lit,0.));`,
        )
    }
    const mesh = new T.Mesh(g, material)
    mesh.name = 'painting ' + name
    mesh.applyMatrix4(at)
    mesh.receiveShadow = true
    scene.add(mesh)
    if (map.image) load(map, name)
  }
}
