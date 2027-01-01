import * as T from 'three'
import { streetMaterials } from '../src/kit/streetMaterials'
import { castIron } from '../src/places/bridge/bridgeIron'
import { district } from '../src/places/district'
import { loadGilding } from '../src/kit/gilding'
import { loadForms } from '../src/places/architectureForms'
import { foliageTexture, grownTrees } from '../src/plants/foliage'
import { crownGeometry, leafShape, speciesOf } from '../src/plants/crownNumbers'
import { raisePlants } from '../src/plants/bedding'
import { woodGeometry } from '../src/plants/treeMesh'
import { insidePomone } from '../src/places/pomone/pomone'
import { parisLight } from '../src/light/parisLight'
import { loadCity } from '../src/places/city/paris'
import { loadSculpture, sculpture } from '../src/kit/sculpture'
import { massesOf } from './light/masses.ts'

// Average linear colour of a map, weighted by coverage. Cached per image.
const means = new Map()
// Maps that the page draws itself, one number at a time.
export function drawn({ image: { data } }) {
  const sum = [0, 0, 0]
  for (let i = 0; i < data.length; i += 4) for (let j = 0; j < 3; j++) sum[j] += data[i + j]
  return sum.map((a) => a / 255 / (data.length / 4))
}
export function mean(map) {
  if (!map?.image?.width || map.isCompressedTexture || map.isDataTexture) return [1, 1, 1, 1]
  if (means.has(map)) return means.get(map)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 32
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(map.image, 0, 0, 32, 32)
  const { data } = ctx.getImageData(0, 0, 32, 32)
  const sum = [0, 0, 0, 0]
  const c = new T.Color()
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3] / 255
    c.setRGB(data[i] / 255, data[i + 1] / 255, data[i + 2] / 255)
    if (map.colorSpace === T.SRGBColorSpace) c.convertSRGBToLinear()
    sum[0] += c.r * a
    sum[1] += c.g * a
    sum[2] += c.b * a
    sum[3] += a
  }
  const out = [sum[0] / sum[3], sum[1] / sum[3], sum[2] / sum[3], sum[3] / 1024]
  means.set(map, out)
  return out
}

// Mean linear albedo of materials that colour themselves in the shader.
export const painted = {
  'paris-houses': [0.34, 0.31, 0.26],
  'House fronts': [0.34, 0.31, 0.26],
  'paris-streets': [0.27, 0.26, 0.23],
  'paris-trees': [0.05, 0.065, 0.025],
  bedding: [0.05, 0.075, 0.025],
  // Mean of the old and young leaves in treeCrown.ts, with their pale ribs.
  'tree-leaf': [0.068, 0.099, 0.042],
  'cours-leaf': [0.06, 0.09, 0.035],
  'cours-lawn': [0.06, 0.085, 0.03],
  'italy-brick': [0.42, 0.26, 0.18],
  'loose-gravel': [0.36, 0.32, 0.26],
  'paris-hills': [0.1, 0.11, 0.07],
  monument: [0.38, 0.35, 0.29],
  horizon: [0.3, 0.28, 0.24],
}

// Of the city around the fair the scene takes its houses and, from src/ground/landscape.ts, the trees one can
// walk up to. Its streets lie over the ground of the fair and leave out pixels there, and its
// far trees shade nothing here. Where a house has a detailed front, the plain one is only a roof.
const farCity = new Set([
  'Paris streets',
  'Palace lawns',
  'Court of the Invalides',
  'Road of the Pont de la Concorde',
  'Paris quays',
  'Upper Seine',
  'House balconies',
  'Paris trees',
])

// Statues without their maps. Only a painted one needs a picture, for its colour.
const pictures = {
  loadAsync: (url) =>
    url.endsWith('-colour.webp')
      ? new T.TextureLoader().loadAsync(url)
      : Promise.resolve(new T.Texture()),
}
/** Every statue once, as its near shape. The page has a lighter one, a mirrored one and one for shadows too. */
async function statues(scene) {
  const stock = await loadSculpture(undefined, '', pictures)
  const before = new Set(scene.children)
  sculpture(scene, stock)
  for (const one of scene.children.filter((o) => !before.has(o))) if (!one.isGroup) scene.remove(one)
}

// Trees further out than this give no shade on what is traced.
const outside = (x, z) => x < -740 || x > 460 || z < -330 || z > 610

/** Crowns and grass are pieces that only the card has, and wood holds its plainer versions as well. */
async function plainPlants(scene) {
  const { trees } = await grownTrees()
  const tiles = raisePlants()
  for (const m of scene.children) {
    if (/^Bedding · (sward|rough)$/.test(m.name)) {
      // The blades lie in the order in which they are let down. As many stand 22 m away.
      const tile = tiles.find((g) => g.name === m.name)
      m.userData.masses = tile.clone().setIndex(tile.index.clone())
      m.userData.masses.index.array = tile.index.array.slice(
        0,
        3 * Math.round(0.0137 * tile.index.count),
      )
    }
    const [, form, part] = /^Trees (\d+) · (wood|leaves)$/.exec(m.name) ?? []
    if (part === 'wood') m.userData.masses = woodGeometry(trees[form], 0.055, true, 3)
    if (part === 'leaves')
      m.userData.masses = crownGeometry(trees[form], 240, leafShape('pair', speciesOf(+form)), 0.9)
  }
}

export async function assembled() {
  await Promise.all([loadForms(), loadCity().houses])
  const renderer = new T.WebGLRenderer()
  const scene = new T.Scene()
  district(
    scene,
    await streetMaterials(),
    await foliageTexture(renderer),
    await loadGilding(),
    castIron(),
  )
  await statues(scene)
  await plainPlants(scene)
  scene.updateMatrixWorld(true)
  return scene
}

// Where every crown stands, for tools/light/air/crowns.py: the middle and the half sizes of
// each form, and the matrix of each of its trees.
function crownsOf(scene) {
  const forms = new Map()
  scene.traverse(({ name, count, instanceMatrix, userData: { crown } }) => {
    if (!crown) return
    const rows = Array.from({ length: count }, (_, i) =>
      Array.from(instanceMatrix.array.subarray(16 * i, 16 * i + 16), (v) => +v.toFixed(4)),
    ).filter((m) => !outside(m[12], m[14]))
    forms.set(+name.split(' ')[1], { crown: crown.toArray(), trees: rows })
  })
  return [...forms].map(([form, all]) => ({ form, ...all }))
}
export const exportCrowns = async () => crownsOf(await assembled())

/** The meshes that the light meets, each with its material. */
export function solid(scene) {
  const meshes = []
  scene.traverse((m) => {
    if (!m.isMesh || !(m.visible || m.userData.standsForAll) || !m.geometry.attributes.position) return
    const mat = Array.isArray(m.material) ? m.material[0] : m.material
    if (!mat?.color || mat.transparent) return
    // The lining of a room with its own light has no shadows, but closes it.
    if (!m.castShadow && !m.receiveShadow && !m.userData.lining) return
    // Rods too thin for the sun's map as well.
    if (m.userData.tooThin) return
    // Blades over ground that has their colour.
    if (m.name.endsWith(' of the gardens')) return
    // Copies of the city that only the sun sees.
    if (m.name.startsWith('Shade of ')) return
    // Cloth that lets the day through, such as the British cotton ceiling.
    if (m.userData.sheer) return
    // The outer copy of a stained window. Its light goes through the inner one.
    if (mat.userData.glass === 'outer') return
    // Leaves within reach of the visitor are listed for them alone.
    const key = mat.customProgramCacheKey()
    if (farCity.has(m.name)) return
    if (key === 'tree-leaf' && !m.castShadow) return
    meshes.push([m, mat])
  })
  return meshes
}

/** Which copies of a mesh stand within a distance of a place, in metres. Without a place, all. */
function copies(m, near) {
  const all = Array.from({ length: m.isInstancedMesh ? m.count : 1 }, (_, c) => c)
  if (!near) return all
  const [x, z, reach] = near
  const g = massesOf(m)
  g.computeBoundingSphere()
  const at = new T.Matrix4(),
    ball = new T.Sphere()
  return all.filter((c) => {
    at.identity()
    if (m.isInstancedMesh) m.getMatrixAt(c, at)
    ball.copy(g.boundingSphere).applyMatrix4(at.premultiply(m.matrixWorld))
    return Math.hypot(ball.center.x - x, ball.center.z - z) < ball.radius + reach
  })
}

// Flatten the assembled district to world triangles with one linear albedo
// each. Cutout cards are thinned to their average coverage, so crowns pass
// light in proportion. Glass is omitted. With `near`, [x, z, metres], only what stands there.
export async function exportScene(near) {
  const scene = await assembled()
  const meshes = solid(scene)
  const standing = new Map(meshes.map(([m]) => [m, copies(m, near)]))
  let total = 0
  for (const [m, which] of standing) {
    const g = massesOf(m)
    total += ((g.index ?? g.attributes.position).count / 3) * which.length
  }
  const positions = new Float32Array(total * 9)
  const colours = new Uint8Array(total * 3)
  const leaves = new Uint8Array(total)
  let k = 0
  // The first triangle of every mesh, with its material, for tools/light/paint.py. The last number says
  // whether one also sees it from behind, for tools/light/fine.
  const owners = []
  let white = 0
  const unread = new Map()
  let seed = 1
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const local = new T.Matrix4(),
    world = new T.Matrix4(),
    p = new T.Vector3(),
    heart = new T.Vector3(),
    tint = new T.Color()
  for (const [m, mat] of meshes) {
    const g = massesOf(m)
    const pos = g.attributes.position,
      index = g.index,
      vc = mat.vertexColors ? g.attributes.color : null
    // The masonry of the quays keeps its tone in red, and other data in the rest.
    const toned = vc && mat.userData.toned
    const albedo = mat.userData.albedo ?? painted[mat.name] ?? painted[mat.customProgramCacheKey()]
    const paper = mean(mat.map)
    // A shader that only strays about its map's mean says here what is left of
    // the paint, and a store of square roots has to be squared.
    const { shade: left } = mat.userData
    const shade =
      typeof left === 'function' ? left(mat.map?.isDataTexture ? drawn(mat.map) : paper) : left
    const roots = mat.userData.roots
    const tree = m.name.startsWith('Trees')
    const both = Number(mat.side !== T.FrontSide)
    owners.push([k, m.name, mat.name || mat.customProgramCacheKey().slice(0, 60), both])
    const keep = mat.alphaTest > 0 ? paper[3] : 1
    const n = (index ?? pos).count
    const verts = new Float32Array(pos.count * 3)
    for (const c of standing.get(m)) {
      world.copy(m.matrixWorld)
      if (m.isInstancedMesh) {
        m.getMatrixAt(c, local)
        world.multiply(local)
      }
      // Pomone's shell is drawn without its inner faces, and its windows are
      // solid seen from outside.
      if (m.userData.open?.[c]) continue
      const hollow = m.userData.hollow?.[c]
      for (let i = 0; i < pos.count; i++)
        p.fromBufferAttribute(pos, i)
          .applyMatrix4(world)
          .toArray(verts, i * 3)
      // A mirrored copy turns its faces inside out, and the bake then takes the
      // air inside it for solid stone.
      const order = world.determinant() < 0 ? [0, 2, 1] : [0, 1, 2]
      tint.setRGB(1, 1, 1)
      if (m.instanceColor) m.getColorAt(c, tint)
      for (let i = 0; i < n; i += 3) {
        if (keep < 1 && random() > keep) continue
        const v = index ? index.getX(i) : i
        if (tree && outside(verts[3 * v], verts[3 * v + 2])) continue
        if (hollow) {
          heart.set(0, 0, 0)
          for (let j = 0; j < 3; j++)
            heart.add(p.fromBufferAttribute(pos, index ? index.getX(i + j) : i + j).applyMatrix4(local))
          if (insidePomone(heart.divideScalar(3))) continue
        }
        for (let j = 0; j < 3; j++) {
          const a = 3 * (index ? index.getX(i + order[j]) : i + order[j])
          positions.set(verts.subarray(a, a + 3), k * 9 + j * 3)
        }
        const base = albedo ?? [mat.color.r * tint.r, mat.color.g * tint.g, mat.color.b * tint.b]
        for (let j = 0; j < 3; j++) {
          const value = toned
            ? toned[j] * vc.getX(v)
            : base[j] *
              (albedo ? 1 : (shade ?? paper[j]) * (vc ? vc.getComponent(v, j) ** (roots ? 2 : 1) : 1))
          colours[k * 3 + j] = Math.round(255 * Math.min(0.92, Math.max(0, value)))
        }
        // Two-sided greenery also passes light to its far side.
        const [r, g, b] = colours.subarray(k * 3, k * 3 + 3)
        // Blinds, sheer curtains and the cloth of parasols do the same.
        // Leaded glass passes it in the colours of the picture.
        // A lamp that burns shines with the colour it is drawn in.
        // The houses of the city give shade, and keep their own light (4).
        leaves[k] = /^(Paris houses|House fronts)$/.test(m.name)
          ? 4
          : mat.userData.lamp
            ? 3
            : mat.userData.glass
              ? 2
              : Number(
                  !!mat.userData.sheer ||
                    /parasol/.test(m.geometry.name) ||
                    (mat.side === T.DoubleSide && g > r * 1.05 && g > b * 1.2),
                )
        // White means a material whose colour the bake could not read.
        if (colours[k * 3] === 235 && colours[k * 3 + 2] === 235) {
          white++
          const name = `${mat.name}|${mat.customProgramCacheKey().slice(0, 90)}|${mat.color.getHexString()}|${m.name}`
          unread.set(name, (unread.get(name) ?? 0) + 1)
        }
        k++
      }
    }
  }
  window.bounceScene = {
    positions: positions.subarray(0, k * 9),
    colours: colours.subarray(0, k * 3),
    leaves: leaves.subarray(0, k),
  }
  const { sun } = parisLight()
  return {
    triangles: k,
    owners,
    crowns: crownsOf(scene),
    white,
    unread: Object.fromEntries([...unread].sort((a, b) => b[1] - a[1]).slice(0, 40)),
    leaves: leaves.reduce((a, b) => a + (b > 0), 0),
    sun: sun.toArray(),
  }
}
