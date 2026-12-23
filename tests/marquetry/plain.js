// A scene in which all that can change does, for tests/marquetry/plain.mjs. Drawn with and
// without src/renderer/plainDraws.ts it must look the same in every frame.
import * as T from 'three'
import { plainDraws } from '../../src/renderer/plainDraws.ts'

const wide = 160,
  high = 100
export const frames = 260

export async function film(canvas, over, plain) {
  const context = over.gl
  const renderer = new T.WebGLRenderer({ canvas, context })
  renderer.setSize(wide, high, false)
  renderer.shadowMap.enabled = true
  const card = context.getExtension('MARQUETRY_card')
  const draws = plain
    ? plainDraws(renderer, card, [
        'viewMatrix',
        'projectionMatrix',
        'cameraPosition',
        'directionalLights[0].direction',
        'hemisphereLights[0].direction',
      ])
    : undefined
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(50, wide / high, 0.1, 100),
    aside = new T.PerspectiveCamera(60, 1, 0.1, 100)
  scene.background = new T.Color(0x88aacc)
  const sun = new T.DirectionalLight(0xffffff, 3)
  sun.castShadow = true
  scene.add(sun, new T.HemisphereLight(0xaaccff, 0x554433, 0.6))
  let seed = 7
  const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const clock = { value: 0 }
  const add = (geometry, material, x, y, z) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    scene.add(mesh)
    return mesh
  }
  const box = new T.BoxGeometry(),
    ball = new T.SphereGeometry(0.5, 12, 8),
    pane = new T.PlaneGeometry(1.4, 1.4),
    // Three bytes a corner have to be packed anew for WebGPU.
    bytes = new T.PlaneGeometry(1, 1)
  bytes.setAttribute(
    'color',
    new T.BufferAttribute(new Uint8Array([255, 0, 0, 0, 255, 0, 0, 0, 255, 255, 255, 0]), 3, true),
  )
  const floor = add(
    new T.PlaneGeometry(20, 20).rotateX(-Math.PI / 2),
    new T.MeshStandardMaterial({ color: 0xbbbbaa }),
    0,
    0,
    0,
  )
  floor.receiveShadow = true
  const stones = [0xcc8866, 0x66aa77, 0x7788cc].map((color, i) => {
    const m = new T.MeshStandardMaterial({ color, roughness: 0.3 + 0.2 * i })
    if (i === 1) {
      // A clock and a number of its own, as in our finishes.
      m.userData.lean = { value: 0.1 }
      m.onBeforeCompile = (shader) => {
        shader.uniforms.clock = clock
        shader.uniforms.lean = m.userData.lean
        shader.vertexShader = ('uniform float clock,lean;\n' + shader.vertexShader).replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\ntransformed.x+=(lean+.1*sin(clock))*transformed.y;',
        )
      }
    }
    return m
  })
  const things = Array.from({ length: 36 }, (_, i) => {
    const mesh = add(i % 2 ? box : ball, stones[i % 3], 8 * chance() - 4, 0.5, 8 * chance() - 6)
    mesh.castShadow = mesh.receiveShadow = i % 4 < 2
    if (i % 5 === 0) mesh.scale.x = -1
    return mesh
  })
  const data = new Uint8Array(16 * 16 * 4).fill(255)
  const map = new T.DataTexture(data, 16, 16)
  map.needsUpdate = true
  const glass = Array.from({ length: 24 }, (_, i) =>
    add(
      pane,
      i % 3
        ? new T.MeshBasicMaterial({
            color: new T.Color().setHSL(i / 24, 0.8, 0.5),
            transparent: true,
            opacity: 0.4,
            depthWrite: false,
            map: i % 3 === 1 ? map : null,
            side: i % 4 ? T.FrontSide : T.DoubleSide,
          })
        : new T.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            uniforms: { clock, tint: { value: new T.Color(0.2, i / 24, 0.9) }, much: { value: 0.5 } },
            vertexShader:
              'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
            fragmentShader:
              'uniform float clock,much;uniform vec3 tint;varying vec2 st;void main(){gl_FragColor=vec4(tint*(.6+.4*sin(clock+9.*st.x)),much*st.y);}',
          }),
      6 * chance() - 3,
      1.2,
      4 * chance() - 2,
    ),
  )
  // The same names mean something else here, and nothing says so.
  const odd = add(
    pane,
    new T.ShaderMaterial({
      uniforms: { clock: { value: 3 }, still: { value: 0.5 } },
      vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform float clock,still;void main(){gl_FragColor=vec4(clock/4.,still,.2,1.);}',
    }),
    -2,
    2.5,
    -4,
  )
  const colours = Array.from({ length: 5 }, (_, i) =>
    add(bytes, new T.MeshBasicMaterial({ vertexColors: true }), i - 2, 3, -3),
  )
  const cones = new T.InstancedMesh(new T.ConeGeometry(0.2, 0.7, 8), stones[0], 40)
  const at = new T.Matrix4()
  for (let i = 0; i < 40; i++) cones.setMatrixAt(i, at.setPosition(i / 4 - 5, 0.35, 3 - (i % 5)))
  scene.add(cones)
  const mirrored = new T.WebGLRenderTarget(64, 64)
  const mirror = add(pane, new T.MeshBasicMaterial({ map: mirrored.texture }), 2.5, 1, -3)

  const told = [],
    pictures = []
  const show = (eye, of, target) => {
    renderer.setRenderTarget(target)
    draws?.begin(eye, of)
    renderer.render(scene, eye)
    draws?.end()
    if (target === null) told.push({ ...draws?.told(of) })
  }
  const [eye, other] = [{}, {}]
  // Shaders are translated on the way.
  renderer.compile(scene, camera)
  await over.idle()
  for (let f = 0; f < frames; f++) {
    clock.value = f / 20
    const go = Math.min(f, 60) + Math.max(0, Math.min(f, 200) - 130)
    camera.position.set(5 * Math.sin(go / 40), 2, 6 * Math.cos(go / 40))
    if (f > 210) camera.position.set(-3, 1, -7)
    camera.lookAt(0, 0.8, 0)
    camera.fov = f > 175 && f < 185 ? 30 : 50
    camera.updateProjectionMatrix()
    sun.position.set(2, 4, f > 80 ? 1 + (f - 80) / 60 : 1)
    sun.intensity = f > 95 ? 2 : 3
    // One moves by itself, one takes another colour, one fades, one is hidden for a while.
    things[1].position.y = f > 90 ? 0.5 + (f - 90) / 100 : 0.5
    if (f === 70) stones[2].color.set(0xffee22)
    if (f > 100 && f < 130) glass[4].material.opacity = 0.4 + (f - 100) / 60
    if (f > 110 && f < 120) glass[3].material.uniforms.much.value = (f - 100) / 25
    if (f === 140) glass[6].material.uniforms.tint.value.set(1, 0, 0)
    if (f === 150) stones[1].userData.lean.value = 0.8
    things[4].visible = f < 60 || f > 125
    if (f === 100) things[7].material = stones[0]
    if (f === 105) things[8].geometry = box
    if (f === 145) things[9].layers.set(3)
    if (f === 75) {
      data.fill(90, 0, 512)
      map.needsUpdate = true
    }
    if (f > 60 && f % 7 === 0) {
      cones.setMatrixAt(f % 40, at.setPosition(f / 40 - 3, 1, 1))
      cones.instanceMatrix.needsUpdate = true
      cones.count = 40 - (f % 11)
    }
    if (f === 160) {
      colours[2].geometry.attributes.color.array.fill(200)
      colours[2].geometry.attributes.color.needsUpdate = true
    }
    if (f === 190) mirrored.setSize(48, 48)
    if (f === 195) odd.material.uniforms.still.value = 1
    aside.position.set(Math.sin(f / 9), 1, -8)
    aside.lookAt(0, 1, 0)
    mirror.visible = false
    show(aside, other, mirrored)
    mirror.visible = true
    show(camera, eye, null)
    pictures.push((await over.read()).rows.slice())
  }
  return { pictures, told }
}
