import * as T from 'three'
import { street } from '../src/places/bridge/street'
import { streetMaterials } from '../src/kit/streetMaterials'
import { atOnce } from '../src/marquetry/turns'
import { receivers } from '../src/renderer/daylight'
import { shopField } from '../src/places/bridge/shops/shopField'

export async function bake(check) {
  const samples = 512
  const scene = new T.Scene()
  atOnce(street(scene, await streetMaterials()))
  const { name, centre, extent, layer, ground } = shopField
  const meshes = receivers(scene, name)
  const count = meshes.reduce((n, m) => n + m.count * m.geometry.attributes.position.count, 0)
  console.log(count, 'vertices', meshes.length, 'batches')
  const points = new T.BufferGeometry()
  const pos = new T.BufferAttribute(new Float32Array(count * 3), 3)
  const normal = new T.BufferAttribute(new Float32Array(count * 3), 3)
  let j = 0
  for (const mesh of meshes) {
    const g = mesh.geometry
    for (let i = 0; i < mesh.count; i++) {
      const world = new T.Matrix4()
      mesh.getMatrixAt(i, world)
      const n = new T.Matrix3().getNormalMatrix(world)
      const p = new T.Vector3()
      for (let k = 0; k < g.attributes.position.count; k++) {
        p.fromBufferAttribute(g.attributes.position, k).applyMatrix4(world)
        pos.setXYZ(j, p.x, p.y, p.z)
        p.fromBufferAttribute(g.attributes.normal, k).applyNormalMatrix(n)
        normal.setXYZ(j++, p.x, p.y, p.z)
      }
    }
  }
  points.setAttribute('position', pos)
  points.setAttribute('normal', normal)
  // Add nearby occluders, including the roof of the passage.
  const occluders = new T.Scene()
  occluders.add(...meshes)
  for (const other of scene.children) {
    if (!other.isInstancedMesh || other.material.transparent || !other.layers.isEnabled(layer)) continue
    const mat = new T.Matrix4()
    const bounds = new T.Box3()
    other.geometry.computeBoundingBox()
    for (let i = 0; i < other.count; i++) {
      other.getMatrixAt(i, mat)
      bounds.copy(other.geometry.boundingBox).applyMatrix4(mat)
      if (bounds.distanceToPoint(centre) > extent) continue
      const mesh = new T.Mesh(other.geometry, other.material)
      mesh.applyMatrix4(mat)
      occluders.add(mesh)
    }
  }
  // Fingerprint geometry, placement and lighting volume, independently of
  // the graphics driver. Quantise transforms to suppress floating point noise.
  const chunks = [new Float32Array([...centre.toArray(), extent, ground, samples])]
  for (const mesh of occluders.children) {
    chunks.push(mesh.geometry.attributes.position.array, mesh.geometry.attributes.normal.array)
    if (mesh.geometry.index) chunks.push(mesh.geometry.index.array)
    chunks.push(mesh.isInstancedMesh ? mesh.instanceMatrix.array : mesh.matrix.elements)
  }
  const values = new Int32Array(chunks.reduce((n, a) => n + a.length, 0))
  let offset = 0
  for (const data of chunks) {
    for (const n of data) values[offset++] = Math.round(n * 10000)
  }
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', values))
  const byteLength = hash.length + count * 2
  if (check) return { bytes: hash, byteLength }
  const r = new T.WebGLRenderer()
  // Stop downward rays at the pavement instead of evaluating underground solids.
  r.clippingPlanes = [new T.Plane(new T.Vector3(0, 1, 0), -ground)]
  r.autoClear = false
  const size = 2048
  const depth = new T.WebGLRenderTarget(size, size, { depthTexture: new T.DepthTexture(size, size) })
  const width = 1024,
    height = Math.ceil(count / width)
  const result = new T.WebGLRenderTarget(width, height, { type: T.HalfFloatType, depthBuffer: false })
  const camera = new T.OrthographicCamera(-extent, extent, extent, -extent, 0.01, 48)
  camera.layers.enableAll()
  const from = new T.Vector3()
  const project = new T.Matrix4()
  const weight = new T.ShaderMaterial({
    vertexShader: `
   uniform mat4 project;
   uniform vec3 from;
   uniform sampler2D depth;
   varying vec2 radiance;
   void main(){
     vec3 p=position+normal*.003;
     vec3 s=(project*vec4(p,1.)).xyz*.5+.5;
     float wall=(s.z-texture2D(depth,s.xy).r)*47.99;
     bool clear=wall<.001;
     vec2 hemisphere=from.y>0.?vec2(1.,0.):vec2(0.,1.);
     radiance=clear?hemisphere*max(0.,dot(normal,from)):vec2(0.);
     vec2 uv=(vec2(gl_VertexID%${width},gl_VertexID/${width})+.5)/vec2(${width}.,${height}.);
     gl_Position=vec4(uv*2.-1.,0.,1.);
     gl_PointSize=1.;
   }`,
    fragmentShader: 'varying vec2 radiance;void main(){gl_FragColor=vec4(radiance,0.,1.);}',
    uniforms: {
      depth: { value: depth.depthTexture },
      project: { value: project },
      from: { value: from },
    },
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    depthTest: false,
  })
  const integrate = new T.Points(points, weight)
  integrate.frustumCulled = false
  const receiver = new T.Scene()
  receiver.add(integrate)
  occluders.overrideMaterial = new T.MeshBasicMaterial({ side: T.DoubleSide, colorWrite: false })
  r.setRenderTarget(result)
  r.clear()
  for (let i = 0; i < samples; i++) {
    const y = 1 - ((i + 0.5) * 2) / samples,
      radius = Math.sqrt(1 - y * y),
      angle = i * 2.399963229728653
    from.set(radius * Math.sin(angle), y, radius * Math.cos(angle))
    camera.position.copy(centre).addScaledVector(from, 22)
    camera.lookAt(centre)
    r.setRenderTarget(depth)
    r.clear()
    r.render(occluders, camera)
    project.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    r.setRenderTarget(result)
    r.render(receiver, camera)
    if (i % 16 === 0) await new Promise(requestAnimationFrame)
  }
  const pixels = new Uint16Array(width * height * 4)
  r.readRenderTargetPixels(result, 0, 0, width, height, pixels)
  const bytes = new Uint8Array(byteLength)
  bytes.set(hash)
  for (let i = 0; i < count; i++)
    for (let k = 0; k < 2; k++)
      bytes[hash.length + i * 2 + k] = Math.min(
        255,
        Math.round((T.DataUtils.fromHalfFloat(pixels[i * 4 + k]) * 4 * 255) / samples),
      )
  return { bytes, byteLength }
}
