import * as T from 'three'
import { streetMaterials } from '../src/kit/streetMaterials'
import { castIron } from '../src/places/bridge/bridgeIron'
import { district } from '../src/places/district'
import { loadGilding } from '../src/kit/gilding'
import { lower, extent, counts } from '../src/light/skyGrid'

const samples = 96
// Hash only static blockers. Keep a single copy of each shared vertex set.
// Millimetre precision is adequate for cells half a metre across.
async function fingerprint(scene) {
  const data = [[...lower, ...extent, ...counts, samples]]
  const seen = new Map()
  scene.updateMatrixWorld()
  scene.traverseVisible((mesh) => {
    if (!mesh.isMesh) return
    const g = mesh.geometry
    if (!seen.has(g)) {
      seen.set(g, seen.size)
      data.push(g.attributes.position.array)
      if (g.index) data.push(g.index.array)
      if (Number.isFinite(g.drawRange.count)) data.push([g.drawRange.start, g.drawRange.count])
    }
    data.push([seen.get(g), mesh.count ?? 1], mesh.matrixWorld.elements)
    if (mesh.isInstancedMesh) data.push(mesh.instanceMatrix.array)
  })
  const values = new Int32Array(data.reduce((n, a) => n + a.length + 1, 0))
  let i = 0
  for (const a of data) {
    values[i++] = a.length
    for (let j = 0; j < a.length; j++) values[i++] = Math.round(a[j] * 1000)
  }
  return new Uint8Array(await crypto.subtle.digest('SHA-256', values))
}

// Orthographic visibility from a Fibonacci hemisphere, accumulated in a
// flattened grid. Omit wind-driven cards and transparent shop windows.
export async function bake(check) {
  const scene = new T.Scene()
  // The sky integrator removes all cutouts before drawing or hashing.
  // Trees sway and shade themselves, so none are planted here.
  const blank = new T.Texture()
  const foliage = {
    atlas: blank,
    bark: blank,
    slopes: blank,
    plants: new Proxy({}, { get: () => blank }),
    trees: [],
  }
  district(scene, await streetMaterials(), foliage, await loadGilding(), castIron())
  scene.traverse((m) => {
    if (
      m.isMesh &&
      (m.userData.sheer || !m.castShadow || m.material.transparent || m.material.alphaTest > 0)
    )
      m.visible = false
  })
  const hash = await fingerprint(scene)
  const [nx, ny, nz] = counts
  const size = 3072,
    w = 4096,
    h = (nx * ny * nz) / w
  if (!Number.isInteger(h)) throw Error('Grid needs full rows')
  const byteLength = hash.length + w * h
  if (check) return { bytes: hash, byteLength }
  const r = new T.WebGLRenderer()
  r.autoClear = false

  const depth = new T.WebGLRenderTarget(size, size, { depthTexture: new T.DepthTexture(size, size) })
  const result = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, depthBuffer: false })
  const camera = new T.OrthographicCamera(-184, 184, 184, -184, 1, 520)
  camera.layers.enableAll()
  const centre = new T.Vector3(...lower).addScaledVector(new T.Vector3(...extent), 0.5),
    from = new T.Vector3(),
    project = new T.Matrix4()
  const weight = new T.ShaderMaterial({
    vertexShader: 'void main(){gl_Position=vec4(position,1.);}',
    fragmentShader: `
 uniform mat4 project;
 uniform sampler2D depth;
 void main(){
 int idx=int(gl_FragCoord.x)+${w}*int(gl_FragCoord.y);
 vec3 p=(vec3(idx%${nx},(idx/${nx})%${ny},idx/${nx * ny})+.5)*vec3(${extent})/vec3(${counts})+vec3(${lower});
 vec3 s=(project*vec4(p,1.)).xyz*.5+.5;
 float d=(s.z-texture2D(depth,s.xy).r)*519.;
 gl_FragColor=vec4(1.-smoothstep(-.07,.07,d),0.,0.,1.);}`,
    uniforms: { project: { value: project }, depth: { value: depth.depthTexture } },
    transparent: true,
    blending: T.AdditiveBlending,
    depthTest: false,
    depthWrite: false,
  })
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), weight)
  quad.frustumCulled = false
  scene.overrideMaterial = new T.MeshBasicMaterial({ side: T.DoubleSide, colorWrite: false })
  r.setRenderTarget(result)
  r.clear()
  for (let i = 0; i < samples; i++) {
    const y = (i + 0.5) / samples,
      rad = Math.sqrt(1 - y * y),
      theta = i * 2.39996323
    from.set(rad * Math.sin(theta), y, rad * Math.cos(theta))
    camera.position.copy(centre).addScaledVector(from, 260)
    camera.lookAt(centre)
    r.setRenderTarget(depth)
    r.clear()
    r.render(scene, camera)
    project.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    r.setRenderTarget(result)
    r.render(quad, camera)
    if (i % 16 === 0) {
      console.log('direction', i)
      await new Promise(requestAnimationFrame)
    }
  }
  const buf = new Uint16Array(w * h * 4)
  r.readRenderTargetPixels(result, 0, 0, w, h, buf)
  const bytes = new Uint8Array(byteLength)
  bytes.set(hash)
  for (let i = 0; i < w * h; i++)
    bytes[hash.length + i] = Math.max(
      0,
      Math.min(255, Math.round((255 * T.DataUtils.fromHalfFloat(buf[i * 4])) / samples)),
    )
  return { bytes, byteLength }
}
