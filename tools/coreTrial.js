// Runs in the page of coreTrial.mjs. Draws the solid shapes round a view with
// one plain finish in several ways, at several times today's detail.
import * as T from 'three'
import { clusters, cut, ready } from '/src/renderer/clusters.ts'
import { meshes } from '/tools/perfScene.js'

const median = (v) => v.sort((a, b) => a - b)[v.length >> 1]
let shapes = []

// Solid shapes within `reach` metres, each with its places in the scene.
export function gather([x, z], reach) {
  const found = new Map()
  for (const { mesh, mask } of meshes()) {
    const g = mesh.geometry,
      m = [mesh.material].flat()[0]
    if (!(mask & 1) || !g?.attributes?.position || !g.attributes.normal) continue
    if (m.alphaTest > 0 || m.alphaToCoverage || m.transparent || m.isShaderMaterial) continue
    if (!g.boundingSphere) g.computeBoundingSphere()
    const s = g.boundingSphere
    for (let i = 0; i < (mesh.isInstancedMesh ? mesh.count : 1); i++) {
      const place = mesh.matrixWorld.clone()
      if (mesh.isInstancedMesh)
        place.multiply(new T.Matrix4().fromArray(mesh.instanceMatrix.array, 16 * i))
      const c = s.center.clone().applyMatrix4(place),
        r = s.radius * place.getMaxScaleOnAxis()
      if (!(r > 0) || Math.hypot(c.x - x, c.z - z) - r > reach) continue
      if (!found.has(g)) found.set(g, [])
      found.get(g).push(place)
    }
  }
  shapes = [...found].map(([g, places]) => {
    const { position: p, normal: n } = g.attributes
    const position = new Float32Array(3 * p.count),
      normal = new Float32Array(3 * p.count)
    for (let i = 0; i < p.count; i++) {
      position.set([p.getX(i), p.getY(i), p.getZ(i)], 3 * i)
      normal.set([n.getX(i), n.getY(i), n.getZ(i)], 3 * i)
    }
    const index = g.index
      ? Uint32Array.from(g.index.array)
      : Uint32Array.from({ length: p.count }, (_, i) => i)
    return { position, normal, index, places }
  })
  document.querySelector('#view').getContext('webgl2').getExtension('WEBGL_lose_context')?.loseContext()
  return shapes.length
}

// Four triangles for each one, moved by a few millimetres so that they matter.
function finer({ position, normal, index, places }, last) {
  const p = Array.from(position),
    n = Array.from(normal),
    middle = new Map(),
    out = new Uint32Array(4 * index.length)
  const between = (a, b) => {
    const k = Math.min(a, b) * 67108864 + Math.max(a, b)
    let v = middle.get(k)
    if (v === undefined) {
      v = p.length / 3
      for (let i = 0; i < 3; i++) p.push((p[3 * a + i] + p[3 * b + i]) / 2)
      const s = [0, 1, 2].map((i) => n[3 * a + i] + n[3 * b + i])
      const l = Math.hypot(...s) || 1
      n.push(s[0] / l, s[1] / l, s[2] / l)
      middle.set(k, v)
    }
    return v
  }
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = index.subarray(i, i + 3)
    const ab = between(a, b),
      bc = between(b, c),
      ca = between(c, a)
    out.set([a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca], 4 * i)
  }
  const moved = Float32Array.from(p)
  if (last)
    for (let i = 0; i < moved.length; i += 3) {
      const [x, y, z] = moved.subarray(i, i + 3)
      const h = 0.002
      moved[i] += h * Math.sin(61 * y + 83 * z)
      moved[i + 1] += h * Math.sin(71 * z + 67 * x)
      moved[i + 2] += h * Math.sin(59 * x + 73 * y)
    }
  return { position: moved, normal: Float32Array.from(n), index: out, places }
}

export function detail(steps) {
  let now = shapes
  for (let i = 1; i <= steps; i++) now = now.map((s) => finer(s, i === steps))
  window.now = now
  const own = now.reduce((n, s) => n + s.index.length / 3, 0)
  return { own, all: now.reduce((n, s) => n + (s.index.length / 3) * s.places.length, 0) }
}

const looks = (size) => {
  const canvas = new OffscreenCanvas(...size)
  // A software card cannot show WebGPU on a page.
  canvas.style = {}
  return canvas
}
const picture = async (canvas) => {
  const blob = await canvas.convertToBlob()
  return new Promise((done) => {
    const r = new FileReader()
    r.onload = () => done(r.result)
    r.readAsDataURL(blob)
  })
}
function eye([x, z, y, yaw, pitch], size, step) {
  const camera = new T.PerspectiveCamera(50, size[0] / size[1], 0.1, 600)
  camera.rotation.order = 'YXZ'
  camera.rotation.set((pitch * Math.PI) / 180, (-yaw * Math.PI) / 180 + (step % 2 ? 0.0007 : -0.0007), 0)
  camera.position.set(x, y, z)
  camera.updateMatrixWorld()
  return camera
}

export async function webgl(pose, size, frames, kinds) {
  await ready
  const canvas = looks(size)
  const gl = canvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true })
  const multi = gl.getExtension('WEBGL_multi_draw')
  const began = performance.now()
  const built = window.now.map((s) => ({
    ...clusters(s.position, s.index, s.normal, [0.01, 0.01, 0.01]),
    places: s.places,
  }))
  const build = performance.now() - began
  const program = gl.createProgram()
  for (const [type, text] of [
    [
      gl.VERTEX_SHADER,
      `#version 300 es
      #extension GL_ANGLE_multi_draw : require
      precision highp sampler2D;precision highp usampler2D;
      layout(location=0) in vec3 p;layout(location=1) in vec3 q;out vec3 n;
      uniform sampler2D places;uniform usampler2D owner;uniform mat4 view;
      void main(){
        int c=int(texelFetch(owner,ivec2(gl_DrawID&1023,gl_DrawID>>10),0).r);
        ivec2 a=ivec2(4*(c&255),c>>8);
        mat4 m=mat4(texelFetch(places,a,0),texelFetch(places,a+ivec2(1,0),0),texelFetch(places,a+ivec2(2,0),0),texelFetch(places,a+ivec2(3,0),0));
        n=mat3(m)*q;gl_Position=view*(m*vec4(p,1));
      }`,
    ],
    [
      gl.FRAGMENT_SHADER,
      '#version 300 es\nprecision highp float;in vec3 n;out vec4 c;void main(){c=vec4(normalize(n)*.5+.5,1);}',
    ],
  ]) {
    const s = gl.createShader(type)
    gl.shaderSource(s, text)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s))
    gl.attachShader(program, s)
  }
  gl.linkProgram(program)
  gl.useProgram(program)
  // All shapes in one buffer, positions whole and normals in bytes.
  const vertices = window.now.reduce((n, s) => n + s.position.length / 3, 0)
  const bytes = new ArrayBuffer(16 * vertices),
    f = new Float32Array(bytes),
    b = new Int8Array(bytes)
  const index = new Uint32Array(built.reduce((n, c) => n + c.index.length, 0))
  const places = []
  let v = 0,
    at = 0
  const pieces = []
  window.now.forEach((s, k) => {
    for (let i = 0; i < s.position.length / 3; i++) {
      f.set(s.position.subarray(3 * i, 3 * i + 3), 4 * (v + i))
      for (let j = 0; j < 3; j++) b[16 * (v + i) + 12 + j] = 127 * s.normal[3 * i + j]
    }
    const c = built[k]
    for (let i = 0; i < c.index.length; i++) index[at + i] = c.index[i] + v
    for (const place of s.places)
      pieces.push({
        c,
        first: at,
        row: places.push(place) - 1,
        place,
        back: place.clone().invert(),
        scale: place.getMaxScaleOnAxis(),
      })
    v += s.position.length / 3
    at += c.index.length
  })
  gl.bindVertexArray(gl.createVertexArray())
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, bytes, gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 16, 0)
  gl.enableVertexAttribArray(1)
  gl.vertexAttribPointer(1, 3, gl.BYTE, true, 16, 12)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW)
  const sheet = (unit, inner, format, type, data, h) => {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    gl.texStorage2D(gl.TEXTURE_2D, 1, inner, 1024, h)
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 1024, h, format, type, data)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
  }
  const high = Math.ceil(places.length / 256)
  const table = new Float32Array(4096 * high)
  places.forEach((m, i) => table.set(m.elements, 16 * i))
  sheet(0, gl.RGBA32F, gl.RGBA, gl.FLOAT, table, high)
  const most = 1024 * 512
  const owner = new Uint32Array(most)
  sheet(1, gl.R32UI, gl.RED_INTEGER, gl.UNSIGNED_INT, owner, 512)
  gl.uniform1i(gl.getUniformLocation(program, 'places'), 0)
  gl.uniform1i(gl.getUniformLocation(program, 'owner'), 1)
  const view = gl.getUniformLocation(program, 'view')
  const counts = new Int32Array(most),
    starts = new Int32Array(most)
  gl.viewport(0, 0, ...size)
  gl.enable(gl.DEPTH_TEST)
  gl.clearColor(0, 0, 0, 1)
  const rows = {}
  const pixel = new Uint8Array(4)
  for (const [name, error] of Object.entries(kinds)) {
    const total = [],
      own = []
    let n = 0,
      drawn = 0
    for (let step = 0; step < frames; step++) {
      const began = performance.now()
      const camera = eye(pose, size, step)
      const both = camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse)
      const slope = (error * 2 * Math.tan((25 * Math.PI) / 180)) / size[1]
      const sides = new T.Frustum().setFromProjectionMatrix(both).planes
      n = 0
      drawn = 0
      for (const { c, first, row, place, back, scale } of pieces) {
        const e = place.elements
        const inside = (i) => {
          const x = c.ball[4 * i],
            y = c.ball[4 * i + 1],
            z = c.ball[4 * i + 2],
            r = -c.ball[4 * i + 3] * scale
          const X = e[0] * x + e[4] * y + e[8] * z + e[12],
            Y = e[1] * x + e[5] * y + e[9] * z + e[13],
            Z = e[2] * x + e[6] * y + e[10] * z + e[14]
          for (const { normal: q, constant } of sides)
            if (q.x * X + q.y * Y + q.z * Z + constant < r) return
          counts[n] = c.count[i]
          starts[n] = 4 * (first + c.first[i])
          owner[n++] = row
          drawn += c.count[i] / 3
        }
        const own = camera.position.clone().applyMatrix4(back)
        cut(c, own.x, own.y, own.z, Math.max(slope, 1e-12), inside)
      }
      gl.activeTexture(gl.TEXTURE1)
      gl.texSubImage2D(
        gl.TEXTURE_2D,
        0,
        0,
        0,
        1024,
        Math.max(1, Math.ceil(n / 1024)),
        gl.RED_INTEGER,
        gl.UNSIGNED_INT,
        owner,
      )
      gl.uniformMatrix4fv(view, false, both.elements)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      multi.multiDrawElementsWEBGL(gl.TRIANGLES, counts, 0, gl.UNSIGNED_INT, starts, 0, n)
      own.push(performance.now() - began)
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
      total.push(performance.now() - began)
    }
    if (gl.getError()) throw Error('WebGL error')
    rows[name] = {
      frame: median(total),
      page: median(own),
      drawn,
      pieces: n,
      picture: await picture(canvas),
    }
  }
  gl.getExtension('WEBGL_lose_context').loseContext()
  return { build, bytes: bytes.byteLength + index.byteLength, rows }
}

// The two pipelines that come with three.js, in which the card decides.
export async function webgpu(pose, size, frames) {
  const G = await import('three/webgpu')
  const { normalWorld } = await import('three/tsl')
  const { MeshletDrawingPipeline } = await import('three/addons/pipelines/MeshletDrawingPipeline.js')
  const { VisibilityBufferDrawingPipeline } =
    await import('three/addons/pipelines/VisibilityBufferDrawingPipeline.js')
  const rows = {}
  for (const [name, Pipeline] of [
    ['separate objects', null],
    ['pieces chosen by the card', MeshletDrawingPipeline],
    ['and shaded once a pixel', VisibilityBufferDrawingPipeline],
  ]) {
    try {
      const canvas = looks(size)
      const began = performance.now()
      const renderer = new G.WebGPURenderer({ canvas, antialias: false })
      await renderer.init()
      if (!renderer.backend.isWebGPUBackend) throw Error('no WebGPU here')
      renderer.setPixelRatio(1)
      renderer.setSize(...size, false)
      renderer.outputColorSpace = G.LinearSRGBColorSpace
      if (Pipeline) renderer.drawingPipeline = new Pipeline()
      const scene = new G.Scene()
      scene.background = new G.Color(0)
      const material = new G.MeshBasicNodeMaterial()
      material.colorNode = normalWorld.mul(0.5).add(0.5)
      for (const s of window.now) {
        const g = new G.BufferGeometry()
        g.setAttribute('position', new G.BufferAttribute(s.position, 3))
        g.setAttribute('normal', new G.BufferAttribute(s.normal, 3))
        g.setIndex(new G.BufferAttribute(s.index, 1))
        const mesh = new G.InstancedMesh(g, material, s.places.length)
        s.places.forEach((m, i) => mesh.setMatrixAt(i, new G.Matrix4().fromArray(m.elements)))
        scene.add(mesh)
      }
      const draw = (step) => {
        const from = eye(pose, size, step)
        const camera = new G.PerspectiveCamera(50, size[0] / size[1], 0.1, 600)
        camera.quaternion.fromArray(from.quaternion.toArray())
        camera.position.fromArray(from.position.toArray())
        camera.updateMatrixWorld()
        renderer.render(scene, camera)
      }
      const done = () => renderer.backend.device.queue.onSubmittedWorkDone()
      let first = 0
      // Shapes are cut up in the background: wait until the frame settles.
      for (let i = 0; i < 40; i++) {
        draw(i)
        await done()
        if (!i) first = performance.now() - began
        await new Promise((go) => setTimeout(go, 50))
      }
      const build = performance.now() - began
      const total = [],
        own = []
      for (let i = 0; i < frames; i++) {
        const began = performance.now()
        draw(i)
        own.push(performance.now() - began)
        await done()
        total.push(performance.now() - began)
      }
      draw(frames - 1)
      const p = renderer.drawingPipeline
      rows[name] = {
        ready: !!p._ready,
        on: !!p._meshletsEnabled,
        batches: p._batches?.size ?? p._batches?.length ?? '',
        frame: median(total),
        page: median(own),
        build,
        first,
        picture: await picture(canvas),
      }
      renderer.dispose()
    } catch (e) {
      rows[name] = { failed: e.message }
    }
  }
  return rows
}
