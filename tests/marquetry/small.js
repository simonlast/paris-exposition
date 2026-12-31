// Shapes of tiny triangles in rows, a finish each, for tests/marquetry/small.mjs.
import * as T from 'three'
import { joinParts } from '/src/marquetry/joined.ts'
import { cutShape } from '/src/marquetry/shape.ts'
import { openWebGPU } from '/src/marquetry/webgpu.ts'

const wide = 640,
  high = 400
const drawnOn = (draw) => {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  draw(c.getContext('2d'))
  const t = new T.CanvasTexture(c)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.repeat.set(12, 3)
  t.generateMipmaps = true
  t.minFilter = T.LinearMipmapLinearFilter
  return t
}
const checks = (a, b) =>
  drawnOn((p) => {
    for (let i = 0; i < 64; i++) {
      p.fillStyle = (i + (i >> 3)) & 1 ? a : b
      p.fillRect(32 * (i & 7), 32 * (i >> 3), 32, 32)
    }
  })
export const finishes = {
  stone: () => ({ color: 0xc08040 }),
  // Colours of its own, corner by corner.
  painted: () => ({ vertexColors: true }),
  flat: () => ({ color: 0x4080c0, flatShading: true }),
  checks: () => ({ map: checks('#c03020', '#e0d0b0') }),
  rough: () => ({ color: 0x909090, normalMap: checks('#a080f0', '#6080f0') }),
  gloss: () => ({ color: 0x806020, roughness: 0.25, metalness: 0.7 }),
  // As many samplers as a card takes for one stage, with that of the shadow. Those of the first stage must
  // not come on top.
  maps: () => {
    const names = Array.from({ length: 13 }, (_, i) => 'grey' + i)
    return {
      map: checks('#907060', '#a08070'),
      onBeforeCompile(shader) {
        for (const name of names) shader.uniforms[name] = { value: checks('#f0f0f0', '#ffffff') }
        shader.fragmentShader =
          names.map((name) => `uniform sampler2D ${name};\n`).join('') +
          shader.fragmentShader.replace(
            '#include <map_fragment>',
            `$&\n${names.map((name) => `diffuseColor.rgb*=texture2D(${name},vMapUv).rgb;`).join('\n')}`,
          )
      },
    }
  },
  lacquer: () => ({ kind: T.MeshPhysicalMaterial, color: 0x703030, clearcoat: 1 }),
  leaf: () => ({ color: 0x60a040, side: T.DoubleSide }),
}
// One with nearly as many pictures as the first stage may read on a card that takes 16, all fetched by the
// dot. What finds out which triangles show reads its own besides.
const fetched = () => {
  const names = Array.from({ length: 5 }, (_, i) => 'grain' + i)
  return {
    color: 0x908070,
    onBeforeCompile(shader) {
      for (const name of names) shader.uniforms[name] = { value: checks('#f0f0f0', '#ffffff') }
      shader.fragmentShader =
        names.map((name) => `uniform sampler2D ${name};\n`).join('') +
        shader.fragmentShader.replace(
          '#include <map_fragment>',
          `$&\n${names.map((name) => `diffuseColor.rgb*=texelFetch(${name},ivec2(40),0).rgb;`).join('\n')}`,
        )
    },
  }
}
/**
 * Pictures of the same scene, `moves` of them, each a little further on. With `small`, small triangles are
 * finished at their corners. With `alone`, each finish is a draw with copies that three.js makes by itself,
 * and those named in `finer` say that what they draw in small triangles is finer than a dot. With `strips`
 * there are only long strips narrower than a dot, with a shadow over their middle that their corners know
 * nothing of. With `few`, the card takes only 16 pictures at once.
 */
export const finer = ['stone', 'painted', 'leaf']
export async function draw(moves, small, alone, strips, few) {
  if (few) {
    const { get } = Object.getOwnPropertyDescriptor(GPUAdapter.prototype, 'limits')
    Object.defineProperty(GPUAdapter.prototype, 'limits', {
      get() {
        const all = get.call(this)
        return new Proxy(all, {
          get: (_, name) => (name === 'maxSampledTexturesPerShaderStage' ? 16 : all[name]),
        })
      },
    })
  }
  const canvas = document.createElement('canvas')
  const over = await openWebGPU(canvas, { show: false, worthCorners: small ? 0 : Infinity })
  const renderer = new T.WebGLRenderer({ canvas, context: over.gl })
  renderer.setSize(wide, high, false)
  const scene = new T.Scene()
  scene.background = new T.Color(0x88aacc)
  const camera = new T.PerspectiveCamera(40, wide / high, 0.1, 300)
  camera.layers.enable(3)
  const sun = new T.DirectionalLight(0xffffff, 2)
  sun.position.set(3, 5, 4)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = 0.05
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: -40, far: 60 })
  scene.add(camera, sun, new T.HemisphereLight(0xffffff, 0x445533, 1))
  Object.assign(renderer.shadowMap, { enabled: true, autoUpdate: false, needsUpdate: true })
  const knot = new T.TorusKnotGeometry(1, 0.35, 400, 40)
  const { position } = knot.attributes
  knot.setAttribute(
    'color',
    new T.Float32BufferAttribute(
      Array.from(position.array, (v, i) => 0.5 + 0.4 * Math.sin(2 * v + (i % 3))),
      3,
    ),
  )
  const apart = []
  if (alone) {
    // Something for the shared way, as it is what looks which triangles show.
    const behind = new T.Mesh(knot, new T.MeshBasicMaterial({ color: 0x806050 }))
    behind.scale.set(9, 6, 0.5)
    behind.position.z = -4
    scene.add(behind)
  }
  if (strips) {
    const thin = new T.PlaneGeometry(20, 0.03)
    const all = new T.InstancedMesh(thin, new T.MeshStandardMaterial({ color: 0xffffff }), 40)
    const at = new T.Object3D()
    for (let i = 0; i < 40; i++) {
      at.position.y = 0.4 * (i - 20)
      // Straight across, upright and between.
      at.rotation.z = i % 4 ? 0.1 * (i % 4) : 0
      if (i % 5 === 0) at.rotation.z = Math.PI / 2
      at.updateMatrix()
      all.setMatrixAt(i, at.matrix)
    }
    all.receiveShadow = true
    const over = new T.Mesh(
      new T.BoxGeometry(7, 7, 0.5),
      new T.MeshStandardMaterial({ color: 0x604020 }),
    )
    over.position.set(4.5, 7.5, 6)
    over.castShadow = true
    scene.add(all, over)
  }
  if (!strips)
    Object.entries(few ? { ...finishes, lacquer: fetched } : finishes).forEach(([name, finish], row) => {
      const { kind = T.MeshStandardMaterial, ...how } = finish()
      const material = new kind(how)
      if (alone) {
        if (finer.includes(name)) material.defines.SMALL_AT_CORNERS = ''
        const copies = new T.InstancedMesh(knot, material, 9)
        const at = new T.Object3D()
        for (let i = 0; i < 9; i++) {
          at.position.set(3 * (i - 4), 8.2 - 2.1 * row, 0)
          at.rotation.set(i, 2 * i, 0)
          // So that no row reaches into the next.
          at.scale.setScalar(0.5)
          at.updateMatrix()
          copies.setMatrixAt(i, at.matrix)
        }
        copies.castShadow = copies.receiveShadow = true
        copies.frustumCulled = false
        apart.push(copies)
        return
      }
      for (let i = 0; i < 9; i++) {
        const mesh = new T.Mesh(knot, material)
        mesh.position.set(3 * (i - 4), 8.2 - 2.1 * row, 0)
        mesh.rotation.set(i, 2 * i, 0)
        if (i % 4 > 1) mesh.scale.x = -1
        mesh.castShadow = mesh.receiveShadow = true
        scene.add(mesh)
      }
    })
  scene.updateMatrixWorld(true)
  scene.matrixWorldAutoUpdate = false
  const joined = joinParts(renderer, scene, { fine: true })
  // What comes later stays apart.
  if (apart.length) scene.add(...apart)
  scene.updateMatrixWorld(true)
  while (joined.send(48e6));
  await joined.refine((job) => cutShape(job))
  const hidden = () => false
  // The strips with four looks a dot, as the walk is drawn: none of them fills one.
  const four = strips && new T.WebGLRenderTarget(wide, high, { samples: 4, type: T.HalfFloatType })
  const sheet = new T.Scene()
  if (four)
    sheet.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.MeshBasicMaterial({ map: four.texture })))
  const flat = new T.OrthographicCamera()
  flat.position.z = 1
  const out = []
  for (let move = 0; move < moves; move++) {
    camera.position.set(0.02 * move, 0.013 * move, 26)
    camera.updateMatrixWorld()
    for (let still = 0, k = 0; still < 3 && k < 200; k++) {
      const from = joined.store().sent
      joined.prepare(camera, hidden, renderer.shadowMap.needsUpdate)
      renderer.setRenderTarget(four || null)
      renderer.render(scene, camera)
      if (four) {
        renderer.setRenderTarget(null)
        renderer.render(sheet, flat)
      }
      joined.done()
      await over.idle()
      const recast = joined.recast()
      if (recast) renderer.shadowMap.needsUpdate = true
      still =
        k < (move ? 2 : 24) ||
        recast ||
        over.makes.owes() ||
        joined.store().waits() ||
        joined.store().sent > from
          ? 0
          : still + 1
    }
    const { rows } = await over.read()
    let text = ''
    for (let i = 0; i < rows.length; i += 4096) text += String.fromCharCode(...rows.slice(i, i + 4096))
    out.push(btoa(text))
  }
  const { showing, small: some } = joined.told()
  return { out, showing, small: some, wrong: [...over.wrong] }
}
