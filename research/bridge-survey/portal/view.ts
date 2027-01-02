import { sunAt } from '../../../src/renderer/sky'
import * as T from 'three'
import { streetMaterials } from '../../../src/kit/streetMaterials'
import { parisLight } from '../../../tools/light/photoHours'
import { contactPass } from '../../../src/renderer/contact'
import { portal } from './stone'
const renderer = new T.WebGLRenderer({
  canvas: document.querySelector('canvas')!,
  powerPreference: 'high-performance',
})
const scene = new T.Scene()
const camera = new T.PerspectiveCamera(45, 1, 0.1, 450)
const materials = await streetMaterials()
const wall = portal(scene, materials.stucco)
const sky = new T.HemisphereLight(0xd0e4ff, 0xffdec4, 0.96)
const sun = new T.DirectionalLight(0xffefd9, 4.08)
sun.target.position.set(-23.6, -2, 63.6)
sun.castShadow = true
sun.shadow.mapSize.set(2048, 2048)
Object.assign(sun.shadow.camera, { near: 3, far: 80, left: -9, right: 9, bottom: -9, top: 9 })
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.bias = -0.00004
sun.shadow.normalBias = 0.004
sun.shadow.radius = 3
scene.add(sun, sun.target, sky)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
scene.background = new T.Color(0x97abc1)
const contact = contactPass()
const rad = Math.PI / 180
function drawStudy(key: string) {
  const leon = key === 'leon'
  const lamp = parisLight(leon ? 'A73764X' : '751')
  if (key.startsWith('sun-')) lamp.sun.copy(sunAt(111, Number(key.slice(4)), 48.863646, 2.313536, 4))
  if (key === 'reverse') lamp.sun.z *= -1
  sun.position.copy(sun.target.position).addScaledVector(lamp.sun, 35)
  sun.intensity = lamp.strength
  const [x, y, z, yaw, pitch, roll, fov, shift] = leon
    ? [-225, 1.72, 38.436247, 90.278225, -0.041453, 0.302262, 22.279545, -0.006836]
    : [-44.878751, 1.345301, 82.690398, 24.658589, -0.444438, -2.441387, 39.746516, -0.030237]
  camera.position.set(x, y, z)
  camera.rotation.set(pitch * rad, -yaw * rad, roll * rad, 'YXZ')
  camera.fov = fov
  if (leon) camera.setViewOffset(2560, 1899, 1735, 950 - shift * 1899, 235, 183)
  else camera.setViewOffset(8470, 6167, 6520, 2960 - shift * 6167, 1950, 2040)
  renderer.setSize(leon ? 940 : 975, leon ? 732 : 1020)
  if (key === 'side') {
    camera.clearViewOffset()
    camera.position.set(-29, -4.45, 59.5)
    camera.lookAt(-23.7, -3.32, 62.35)
    camera.fov = 54
    camera.aspect = 975 / 1020
  }
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  renderer.info.autoReset = false
  renderer.info.reset()
  contact(renderer, scene, camera, 1)
  return { triangles: wall.geometry.index!.count / 3, calls: renderer.info.render.calls }
}
Object.assign(window, { drawStudy })
