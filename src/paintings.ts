import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { placement } from './kit.ts'
import { file } from './files.ts'

// Murals and canvases copied from period photographs. Each picture is the work
// itself, straightened and cleared of light and grain by tools/paintings.py.
// See research/paintings.md for the plates behind each one.
type Hanging = {
  name: string
  // Outline in metres, anticlockwise. The picture fills its bounding box.
  outline: [number, number][]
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
}
const hangings: Hanging[] = []
// Built forms that share one picture, already in site coordinates.
const forms = new Map<string, { tone: number; shapes: T.BufferGeometry[] }>()

// Add a form with its own places on a picture, standing in the current group.
export function paintedForm(name: string, shape: T.BufferGeometry, tone: number) {
  const form = forms.get(name) ?? { tone, shapes: [] }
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

// One pixel of the average colour. Offline tools have no canvas and draw nothing.
function standIn(tone: number) {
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
async function fetchPicture(map: T.Texture, url: string) {
  const response = await fetch(file(url))
  if (!response.ok) throw Error('Cannot load ' + url)
  const image = await createImageBitmap(await response.blob(), {
    imageOrientation: 'flipY',
    premultiplyAlpha: 'none',
    colorSpaceConversion: 'none',
  })
  // The stand-in has another size, so its storage cannot be reused.
  map.dispose()
  map.image = image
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
  for (const [name, { tone, shapes }] of forms) {
    const map = new T.Texture(standIn(tone))
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    map.needsUpdate = !!map.image
    const mesh = new T.Mesh(
      mergeGeometries(shapes),
      new T.MeshStandardMaterial({ map, roughness: 0.86 }),
    )
    mesh.name = 'painted ' + name
    mesh.castShadow = mesh.receiveShadow = true
    scene.add(mesh)
    if (map.image) void fetchPicture(map, './paintings/' + name + '.webp').catch((e) => console.warn(e))
  }
  forms.clear()
  for (const { name, outline, at, finish } of hangings.splice(0)) {
    const shape = new T.Shape(outline.map(([x, y]) => new T.Vector2(x, y)))
    const g = new T.ShapeGeometry(shape)
    g.computeBoundingBox()
    const { min, max } = g.boundingBox!
    const p = g.attributes.position,
      uv = g.attributes.uv
    for (let i = 0; i < p.count; i++)
      uv.setXY(i, (p.getX(i) - min.x) / (max.x - min.x), (p.getY(i) - min.y) / (max.y - min.y))
    const map = new T.Texture(standIn(finish.tone))
    if (!finish.cut) map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    map.needsUpdate = !!map.image
    const material = new T.MeshStandardMaterial({
      map,
      normalMap: plaster.normalMap,
      normalScale: finish.oil ? new T.Vector2(0.14, 0.14) : new T.Vector2(0.4, 0.4),
      roughness: finish.oil ? 0.78 : 0.93,
    })
    // One shader program for every kind of picture, so each adds only a texture.
    material.customProgramCacheKey = () => 'painting'
    material.onBeforeCompile = (s) => {
      cutLines(s)
      s.uniforms.cut = { value: finish.cut ? 1 : 0 }
      s.uniforms.extent = { value: new T.Vector2(max.x - min.x, max.y - min.y) }
      s.uniforms.coat = { value: finish.oil ? new T.Vector2(0.95, 0.06) : new T.Vector2(0.86, 0.16) }
      s.uniforms.lime = { value: plaster.map }
      s.vertexShader = s.vertexShader.replace(
        '#include <uv_vertex>',
        '#include <uv_vertex>\n vNormalMapUv=position.xy*.83;',
      )
      s.fragmentShader =
        'uniform sampler2D lime;\nuniform vec2 coat;\n' +
        s.fragmentShader.replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
           float lay=texture2D(lime,vNormalMapUv).g+.5*texture2D(lime,vNormalMapUv*3.7+.3).g;
           diffuseColor.rgb*=coat.x+coat.y*lay;`,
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
