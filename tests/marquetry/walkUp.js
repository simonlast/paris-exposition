// A walk towards a front with fine ornament. Every view is held against one with 25 times the
// dots and the finest version of everything, unless a front says otherwise, as is the change from one step to the next.
import * as T from 'three'
import { stage } from '../../examples/marquetry/stage.ts'
import { cutShape } from '../../src/marquetry/shape.ts'
import { closeCity } from '../../src/kit/kit.ts'
import { keepFinest } from '../../src/renderer/finest.ts'
import { boutiques } from '../../src/places/galerie/gallery.ts'
import { loadStock, maxFinishes } from '../../src/places/bridge/shops/shopStock.ts'
import { ceilingPanes, loadCeiling } from '../../src/places/south/laliqueCeiling.ts'
import { bridgeCandelabra, candelabraSeats } from '../../src/places/bridge/bridgeCandelabrum.ts'

// A part of a window 900 dots high, with the lens of the walk.
const [wide, high, window_] = [640, 200, 900]
const lens = Math.tan((27.5 * Math.PI) / 180)
const eye = 2.4

// The goods of a shop as they stand there, before a dark back.
function shopWindow(scene, goods) {
  const shop = new T.Group()
  for (const { geometry, material } of goods) shop.add(new T.Mesh(geometry, material))
  shop.scale.setScalar(6)
  shop.rotation.y = -Math.PI / 2
  shop.updateMatrixWorld(true)
  const box = new T.Box3().setFromObject(shop)
  const back = new T.Mesh(new T.BoxGeometry(0.1, 4, 7), new T.MeshStandardMaterial({ color: 0x4a4038 }))
  back.position.set(box.max.x + 0.1, 2, 0)
  scene.add(shop, back)
}

// What is walked up to: how it is built, from where to where its ornament reaches, and how
// wide it is if it doesn't fill the view.
const fronts = {
  'galerie des boutiques': {
    async build(scene) {
      const loader = new T.TextureLoader()
      const [map, relief] = await Promise.all(
        ['fascia', 'fascia-relief'].map((n) => loader.loadAsync(`/src/places/galerie/${n}.webp`)),
      )
      boutiques(scene, { map, relief })
    },
    at: [57.55, 172],
    from: 5.79,
    to: 7.63,
  },
  'lamps of the bridge': {
    build: (scene) => bridgeCandelabra(scene),
    at: [candelabraSeats[0].x, candelabraSeats[0].z],
    from: 2.2,
    to: 6.8,
    wide: 2.6,
  },
  // The finest goods of the bridge, without their pane and woodwork, before a dark back. Their
  // prints share one picture whose small sizes run together, in whatever way they are drawn. So
  // they are held against the finest shapes with as many dots, not against a finer picture.
  'goods of a bridge shop': {
    async build(scene) {
      const goods = await loadStock(new T.TextureLoader(), '/src/places/bridge/shops/simultane.bin', '/src/places/bridge/shops/simultane.webp')
      shopWindow(scene, goods)
    },
    at: [0, 0],
    from: 0.4,
    to: 3,
    wide: 4,
    dots: 1,
  },
  // Pressed glass that is as bright as its paint, whatever the light. Stood up to be seen.
  'lit ceiling': {
    async build(scene) {
      await loadCeiling()
      const loft = new T.Group(),
        lit = new T.MeshBasicMaterial({ vertexColors: true })
      for (const quarter of [0, 1, 2, 3]) loft.add(new T.Mesh(ceilingPanes(quarter), lit))
      loft.updateMatrixWorld(true)
      const box = new T.Box3().setFromObject(loft)
      for (const pane of loft.children) pane.position.y = -box.max.y
      loft.rotation.z = -Math.PI / 2
      loft.position.y = eye
      scene.add(loft)
    },
    // It hangs in a hall of eight metres.
    upto: 36,
    at: [0, 0],
    from: 0.4,
    to: 4.4,
    wide: 4,
    dots: 1,
  },
  // Too simple to be cut, so nothing here has a finer step. The whole view was black once.
  'roof of plain panes': { ...pavilion('Monaco roof light'), upto: 36 },
  // Many thin shells, each of which covers part of every dot.
  'furs of a bridge shop': {
    async build(scene) {
      const goods = await loadStock(
        new T.TextureLoader(),
        '/src/places/bridge/shops/max.bin',
        '/src/places/bridge/shops/max.webp',
        'MAX',
        maxFinishes,
      )
      const furs = goods.filter(({ geometry }) => geometry.name.endsWith('fur'))
      shopWindow(scene, furs)
    },
    at: [0, 0],
    from: 0.4,
    to: 3,
    wide: 4,
    dots: 1,
  },
}

async function world({ build, at: [x, z] }, whole) {
  const scene = new T.Scene()
  scene.background = new T.Color(0x9fc4e0)
  await build(scene)
  // As the fair does.
  if (!whole) keepFinest(scene)
  const plain = (color) => new T.MeshStandardMaterial({ color })
  const wall = new T.Mesh(new T.BoxGeometry(8, 6.8, 130), plain(0xb9b2a3))
  wall.position.set(x + 11, 3.6, z)
  const floor = new T.Mesh(new T.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), plain(0x9a8f78))
  floor.position.set(0, 0, z)
  const sun = new T.DirectionalLight(0xffe0b5, 4.34)
  sun.position.set(x - 177, 130, z + 58)
  sun.target.position.set(x, 5, z)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -75, right: 75, top: 40, bottom: -40, near: 10, far: 500 })
  sun.shadow.mapSize.set(4096, 2048)
  Object.assign(sun.shadow, { normalBias: 0.03, bias: -0.0005 })
  sun.shadow.camera.layers.enable(1)
  sun.layers.enable(30)
  for (const o of [wall, floor]) o.receiveShadow = true
  scene.add(wall, floor, new T.HemisphereLight(0xd0e4ff, 0x9a8f78, 1.2), sun, sun.target)
  const camera = new T.PerspectiveCamera(
    (2 * Math.atan((lens * high) / window_) * 180) / Math.PI,
    wide / high,
    0.1,
    2000,
  )
  for (const layer of [3, closeCity]) camera.layers.enable(layer)
  camera.rotation.order = 'YXZ'
  return { scene, camera, sun, moving: [] }
}

/** Sums up the light of each dot before it is mapped to tones, as the fair does. */
function film(renderer, scale) {
  const light = new T.WebGLRenderTarget(wide * scale, high * scale, {
    type: T.HalfFloatType,
    samples: 4,
  })
  const material = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: { light: { value: light.texture }, scale: { value: scale } },
    vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `uniform sampler2D light;uniform int scale;
    void main(){
      vec3 s=vec3(0.);ivec2 k=ivec2(gl_FragCoord.xy)*scale;
      for(int j=0;j<scale;j++) for(int i=0;i<scale;i++) s+=texelFetch(light,k+ivec2(i,j),0).rgb;
      s*=.55/float(scale*scale);
      s=s*(2.51*s+.03)/(s*(2.43*s+.59)+.14);
      gl_FragColor=vec4(pow(clamp(s,0.,1.),vec3(1./2.2)),1.);
    }`,
  })
  const flat = new T.Scene().add(new T.Mesh(new T.PlaneGeometry(2, 2), material))
  flat.children[0].frustumCulled = false
  const camera = new T.Camera()
  return (draw) => {
    renderer.setRenderTarget(light)
    draw()
    renderer.setRenderTarget(null)
    renderer.render(flat, camera)
  }
}
// Pictures go to the test as text. Millions of numbers one by one end the page.
const text = (picture) => {
  let all = ''
  for (let i = 0; i < picture.length; i += 8192)
    all += String.fromCharCode(...picture.subarray(i, i + 8192))
  return btoa(all)
}
const wait = () => new Promise((next) => setTimeout(next))
const grey = (p) =>
  Float32Array.from(
    { length: wide * high },
    (_, i) => 0.3 * p[4 * i] + 0.59 * p[4 * i + 1] + 0.11 * p[4 * i + 2],
  )

export const names = Object.keys(fronts)
// Any pavilion of the Cours by its name there, in plain paint: how its shapes get simpler.
export const pavilions = async () => Object.keys((await import('../../src/places/cours/index.ts')).coursForms)
function pavilion(name) {
  const front = {
    async build(scene) {
      const { castForm } = await import('../../src/places/cours/index.ts')
      const paint = new T.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.8,
        side: T.DoubleSide,
      })
      const house = new T.Group()
      for (const { geometry, matrix } of castForm(name)) {
        const mesh = new T.Mesh(geometry, geometry.hasAttribute('color') ? paint : paint.clone())
        mesh.material.vertexColors = geometry.hasAttribute('color')
        mesh.applyMatrix4(matrix)
        mesh.castShadow = mesh.receiveShadow = true
        house.add(mesh)
      }
      house.updateMatrixWorld(true)
      const box = new T.Box3().setFromObject(house)
      const middle = box.getCenter(new T.Vector3())
      for (const mesh of house.children) {
        mesh.position.x -= middle.x
        mesh.position.z -= box.max.z
      }
      house.rotation.y = -Math.PI / 2
      scene.add(house)
      front.to = Math.min(9, box.max.y)
    },
    at: [0, 0],
    from: 0,
    to: 9,
    dots: 1,
  }
  return front
}
export async function run(name, distances, show) {
  const front = fronts[name] ?? pavilion(name)
  const [x, z] = front.at
  const open = async (plain) => {
    const it = await world(front, plain)
    const shown = await stage(document.createElement('canvas'), it, {
      plain,
      show: false,
      cut: cutShape,
    })
    shown.renderer.setSize(wide, high, false)
    await shown.ready
    return { ...shown, ...it, film: film(shown.renderer, plain ? (front.dots ?? 5) : 1) }
  }
  let middle = 0
  const look = ({ camera }, away) => {
    camera.position.set(x - away, eye, z)
    camera.rotation.set(Math.atan2(middle - eye, away), -Math.PI / 2, 0)
    camera.updateMatrixWorld()
  }
  const fine = await open(true),
    own = await open(false)
  middle = (front.from + front.to) / 2
  fine.scene.traverse((o) => {
    if (!(o instanceof T.LOD)) return
    o.autoUpdate = false
    o.levels.forEach((l, i) => (l.object.visible = !i))
  })
  const { joined, renderer, scene, camera } = own
  const drawOwn = async (away) => {
    look(own, away)
    const draw = () => {
      if (joined.recast()) renderer.shadowMap.needsUpdate = true
      joined.prepare(camera, () => false, renderer.shadowMap.needsUpdate)
      own.film(() => renderer.render(scene, camera))
      joined.done()
    }
    // Shadows come some thirty frames after the shapes that cast them.
    for (let k = 0, still = 0; k < 160 && still < 3; k++) {
      draw()
      await own.over.idle()
      await wait()
      still = joined.store().waits() || joined.told().rough || joined.sunBehind() ? 0 : still + 1
    }
    draw()
    return own.read()
  }
  const drawFine = (away) => {
    look(fine, away)
    fine.film(() => fine.renderer.render(fine.scene, fine.camera))
    return fine.read()
  }
  const all = []
  for (const away of distances.filter((d) => d <= (front.upto ?? d))) {
    const pictures = []
    for (const at of [away, away - 0.05]) pictures.push(await drawFine(at), await drawOwn(at))
    const [r, o, r2, o2] = pictures.map(grey)
    const row = (y) =>
      Math.round(
        high / 2 +
          (window_ / 2 / lens) * Math.tan(Math.atan2(y - eye, away) - Math.atan2(middle - eye, away)),
      )
    const [from, to] = [Math.max(0, row(front.from)), Math.min(high, row(front.to))]
    let tone = 0,
      wrong = 0,
      sparks = 0,
      true_ = 0
    const half = front.wide
      ? Math.min(wide / 2, Math.ceil((window_ / 2 / lens) * (front.wide / 2 / away)))
      : wide / 2
    for (let i = from * wide; i < to * wide; i++) {
      if (Math.abs((i % wide) + 0.5 - wide / 2) > half) continue
      tone += o[i] - r[i]
      wrong += (o[i] - r[i]) ** 2
      sparks += (o2[i] - o[i] - r2[i] + r[i]) ** 2
      true_ += (r2[i] - r[i]) ** 2
    }
    const many = (to - from) * 2 * half
    all.push({
      away,
      // How much lighter it is than it should be, of 255.
      tone: tone / many,
      off: Math.sqrt(wrong / many),
      // What changes with a step of 5 cm and should not, against what should.
      sparks: Math.sqrt(sparks / many),
      moves: Math.sqrt(true_ / many),
      ...(show && { pictures: { own: text(pictures[1]), fine: text(pictures[0]), wide, high } }),
    })
  }
  return all
}
