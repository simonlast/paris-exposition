import {
  pomoneCorner,
  pomoneHedge,
  pomoneBorder,
  pomonePots,
  pomoneReturn,
  pomoneScreen,
  soilDepth,
} from './pomoneSeats.ts'
import * as T from 'three'
import { grow } from '../../plants/bedding.ts'
import { bankBand, jarSpray, looseRow, looseTub, shrubRow, terraceRow } from '../../plants/flowerBeds.ts'
import { grassGround, turfed } from '../../plants/gardens.ts'
import { group } from '../../kit/kit.ts'
import { pomoneSteps } from '../../world/model.ts'
import { floorAt, galerie, walk } from '../galerie/layout.ts'

const { x, first, pitch, wall, ceiling } = galerie
const { width, center, north, south } = pomoneSteps

// A45587S is a close June view. Three jars carry loose sprays of dark leaves
// and small pale flowers, and a few hang over the rims. The tubs and beds on
// the front side are in A47152S and A47153S, taken in October.
export function gardenFinish(scene: T.Scene, stucco: T.MeshStandardMaterial) {
  terraceLight(scene, stucco)
  for (const z of [129.06, 133.23, 139.3]) jarSpray(44.645, 1.84, z, 0.27)
  // Mown grass on the bank from the kerb up, then mauve and dark red along
  // the top.
  const slope = (x: number) => 0.44 + 0.418 * (x - 43.69)
  for (const side of [-1, 1]) {
    const inner = center + side * (width / 2 + 0.2),
      outer = (side < 0 ? north : south) - side * 0.07
    const [z0, z1] = [Math.min(inner, outer), Math.max(inner, outer)]
    const bank = [
      [43.06, z0],
      [43.94, z0],
      [43.94, z1],
      [43.06, z1],
    ] as const
    // Real turf over the block, or the bank turns to flat green paint from the Lambert garden.
    grassGround('pomone-bank' + side, bank, (x) => slope(x) + 0.004, false, 0.3)
    turfed(bank, slope, { tile: (z1 - z0) / Math.round((z1 - z0) / 0.425) })
    bankBand([z0 + 0.04, z1 - 0.04], [43.84, 44.42], slope)
  }
  // Dark shrubs stand to the top of the salon plinth behind the folding
  // chairs, with red and pink flowers before them.
  group(pomoneReturn.x, 0, pomoneReturn.z, 135, () => {
    shrubRow(pomoneReturn.length - 0.2, pomoneReturn.width, 0.34, { rise: 0.85, flowers: true })
    // The bed turns a corner at its far end.
    group(-1.278, 0, 1.062, 90, () => shrubRow(1.18, 0.4, 0.34, { rise: 0.7, flowers: true }))
  })
  // Broad dark leaves to the outer corner and round it, up to the top of the plinth (CNAM-II-4).
  const { end, front, gap } = pomoneCorner
  group(end.x, 0, end.z, 45, () =>
    shrubRow(end.width - 0.25, end.length, pomoneCorner.rim, { rise: 0.98 }),
  )
  group(front.x, 0, front.z, 135, () => {
    for (const z of [-0.5, 0.5])
      group(0, 0, z, 0, () => shrubRow(front.length, 1.05, pomoneCorner.rim, { rise: 0.85 }))
  })
  group(gap.x, 0, gap.z, 45, () =>
    shrubRow(gap.width - 0.1, gap.length, pomoneCorner.rim, { rise: 0.9 }),
  )
  group(pomoneScreen.x, 0, pomoneScreen.z, 45, () => {
    const { length, width, rim } = pomoneScreen
    for (const at of [-0.16, 0.16])
      group(0, 0, at, 0, () => shrubRow(width - 0.15, length - 0.35, rim, { rise: 1.2 }))
  })
  // A dense hedge about 1.15 m high before the black plinth. A47152S.
  group(pomoneHedge.x, 0, pomoneHedge.z, 135, () => {
    const { length, width, rim } = pomoneHedge
    shrubRow(length - 0.2, width, rim - soilDepth, { rise: 0.75 })
    for (const at of [-0.24, 0.02, 0.26])
      terraceRow(0, rim - soilDepth + 0.02, at, length - 0.2, { depth: 0.2, rise: 0.8 })
  })
  // Low rough planting to the left of the apron in the June plate.
  const thorn = Array.from({ length: 26 }, (_, i) => ({
    x: 35.95 + 0.42 * Math.sin(2.4 * i),
    y: 0.02,
    z: 129.8 + 0.37 * i,
    size: 0.8 + 0.16 * Math.sin(5.1 * i),
    height: 0.85 + 0.2 * Math.sin(3.7 * i),
    turn: 2.4 * i,
    tilt: new T.Vector3(0.3 * Math.sin(4.3 * i), 1, 0.3 * Math.cos(3.1 * i)).normalize(),
  }))
  grow('privet', thorn)
  for (const { x, z, rim } of pomonePots) looseTub(x, rim - soilDepth, z, 0.36)
  const low = pomoneBorder
  group(low.x, 0, low.z, 135, () => looseRow(low.length - 0.2, low.width - 0.15, low.rim))
}
// Isotropic skylight at a horizontal receiver under a long canopy.
// Integrating the cosine-weighted directions to the exposed half-plane
// gives (1 - u/sqrt(u²+h²))/2. Nearby piers reduce the sky view a
// little more. Direct sun and its directional shadow remain separate.
function terraceLight(scene: T.Scene, stucco: T.MeshStandardMaterial) {
  const { foot, tread, count, terrace, back } = pomoneSteps
  const landing = foot + tread * count
  const pavement = stucco.clone(),
    coat = stucco.onBeforeCompile.bind(stucco)
  pavement.customProgramCacheKey = () => 'pomone-terrace'
  pavement.onBeforeCompile = (s, r) => {
    coat(s, r)
    s.vertexShader =
      'varying vec3 terracePoint;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `
   terracePoint=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
   #include <project_vertex>
  `,
      )
    s.fragmentShader =
      'varying vec3 terracePoint;\n' +
      s.fragmentShader.replace(
        '#include <aomap_fragment>',
        `
   #include <aomap_fragment>
   float u=terracePoint.x-float(${back});
   float clear=.5-.5*u*inversesqrt(u*u+${ceiling ** 2});
   vec2 delta=vec2(terracePoint.x-float(${x}),mod(terracePoint.z-float(${first})+${pitch / 2},${pitch})-${pitch / 2})/1.3;
   float pier=.44*.16/(dot(delta,delta)+.16);
   float wall=float(${wall})-terracePoint.x;
   float gallery=.5+.5*wall*inversesqrt(wall*wall+${ceiling ** 2});
   float post=min(min(abs(terracePoint.z-129.06),abs(terracePoint.z-133.23)),abs(terracePoint.z-139.3));
   vec2 urn=vec2(terracePoint.x-44.645,post);
   float clay=.41*.26/(dot(urn,urn)+.26);
   float approach=max(0.,42.92-terracePoint.x);
   float bed=max(0.,terracePoint.z-129.41);
   float edge=.5+.5*approach*inversesqrt(approach*approach+.133);
   float shade=clear*(1.-pier)*gallery*(1.-clay);
   if(terracePoint.y<.02)shade*=edge*(.61+.39*bed*inversesqrt(bed*bed+.86));
   reflectedLight.indirectDiffuse*=shade;
   reflectedLight.indirectSpecular*=shade;
  `,
      )
  }
  const floor = new T.InstancedMesh(new T.BoxGeometry(), pavement, 4)
  function slab(i: number, a: number, b: number, z: number, span: number, h = terrace) {
    floor.setMatrixAt(i, new T.Matrix4().makeScale(b - a, h, span).setPosition((a + b) / 2, h / 2, z))
    floor.setColorAt(i, new T.Color(0xd3c7b3))
  }
  slab(0, landing, x, (north + south) / 2, south - north)
  // Under the gallery's mosaic, and under the start of the walk to the south.
  const toe = first - galerie.end
  slab(1, x, wall, (toe + walk.south) / 2, walk.south - toe, floorAt(first) - 0.002)
  slab(
    3,
    x,
    wall,
    (walk.south + galerie.last) / 2 + 0.45,
    galerie.last - walk.south + 0.9,
    floorAt(walk.south) - 0.004,
  )
  // Pale apron between the grass and stairs. Its extent on the
  // camera side is estimated where the plate cuts it off.
  const apron = new T.Matrix4().set(
    6.04,
    0,
    0,
    39.99,
    0,
    0.025,
    0,
    -0.0045,
    0,
    0,
    11.56,
    135.114,
    0,
    0,
    0,
    1,
  )
  floor.setMatrixAt(2, apron)
  floor.setColorAt(2, new T.Color(0xc9beac))
  floor.userData.customFinish = true
  // This receiver is flush with the bank. Adding it to the distant
  // shadow map too produced self-shadow bands on the upper surface.
  floor.receiveShadow = true
  scene.add(floor)
}
