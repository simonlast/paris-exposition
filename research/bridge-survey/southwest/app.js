import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
const data = JSON.parse('SURVEY_DATA')
async function run() {
  for (const key of ['median', 'p90', 'withheld'])
    document.getElementById(key).textContent = (data[key] * 100).toFixed(1) + ' cm'
  const canvas = document.querySelector('canvas')
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.88
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(37, 1, 0.05, 75)
  const env = new RoomEnvironment(),
    gen = new T.PMREMGenerator(renderer)
  scene.environment = gen.fromScene(env, 0.04).texture
  scene.environmentIntensity = 0.39
  env.dispose()
  gen.dispose()
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = true
  controls.minDistance = 2
  controls.maxDistance = 25
  controls.target.set(0, 21.25, 0)
  function sun(x, y, z, tint, power, shadow) {
    const light = new T.DirectionalLight(tint, power)
    light.position.set(x, y + 21, z)
    light.target.position.copy(controls.target)
    scene.add(light, light.target)
    if (shadow) {
      light.castShadow = true
      Object.assign(light.shadow.camera, { left: -4, right: 4, bottom: -4, top: 4, near: 1, far: 23 })
      light.shadow.mapSize.set(2048, 2048)
      light.shadow.normalBias = 0.006
      light.shadow.bias = -0.00015
      light.shadow.radius = 3
    }
  }
  sun(-5, 7, 4, 0xffecd6, 5, true)
  sun(3, 4, -5, 0xfff6da, 5, false)
  sun(4, 0, 6, 0xb9deff, 1.3, false)
  const bytes = Uint8Array.from(atob('SCULPTURE_DATA'), (c) => c.charCodeAt(0))
  const { scene: model } = await new GLTFLoader().parseAsync(bytes.buffer, '')
  const material = new T.MeshStandardMaterial({ color: 0xe1a04d, metalness: 0.91, roughness: 0.3 })
  const [angle, x, y, z, scale] = data.pose
  model.rotation.y = angle
  model.scale.setScalar(scale)
  model.position.set(x, y, z)
  model.traverse((o) => {
    if (o.isMesh) {
      o.material = material
      o.castShadow = o.receiveShadow = true
    }
  })
  const dots = new T.BufferGeometry()
  dots.setAttribute('position', new T.Float32BufferAttribute(data.points.flat(), 3))
  dots.setAttribute(
    'color',
    new T.Float32BufferAttribute(
      data.dist.flatMap((d) => new T.Color(d > 0.2 ? 0xff827d : 0x77faff).toArray()),
      3,
    ),
  )
  const map = document.createElement('canvas')
  map.width = map.height = 64
  const ctx = map.getContext('2d')
  ctx.arc(32, 32, 30, 0, Math.PI * 2)
  ctx.fillStyle = '#fff'
  ctx.fill()
  ctx.strokeStyle = '#000'
  ctx.lineWidth = 7
  ctx.stroke()
  const points = new T.Points(
    dots,
    new T.PointsMaterial({
      map: new T.CanvasTexture(map),
      size: 7,
      sizeAttenuation: false,
      vertexColors: true,
      depthTest: false,
      transparent: true,
      toneMapped: false,
    }),
  )
  points.visible = false
  scene.add(model, points)
  const draw = () => renderer.render(scene, camera)
  controls.addEventListener('change', draw)
  const modes = document.querySelectorAll('nav button')
  modes.forEach(
    (button, index) =>
      (button.onclick = () => {
        model.visible = index !== 2
        points.visible = index !== 0
        document.querySelector('#key').hidden = index === 0
        modes.forEach((el) => el.setAttribute('aria-pressed', el === button))
        draw()
      }),
  )
  function reset() {
    const w = canvas.parentElement.clientWidth,
      h = canvas.parentElement.clientHeight
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    renderer.setSize(w, h)
    const dist = Math.max(10.5 / Math.min(camera.aspect, 2), (8.25 * h) / (h - 125))
    controls.target.set(0, 21.25, 0)
    camera.position.set(-0.26, -0.21, 1).normalize().multiplyScalar(dist).add(controls.target)
    controls.update()
    draw()
  }
  document.querySelector('#reset').onclick = reset
  new ResizeObserver(reset).observe(canvas.parentElement)
  reset()
  canvas.dataset.ready = 'true'
}
run()
