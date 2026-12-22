import * as T from 'three'
import type { Planting } from './foliage.ts'
import { closeCity } from './kit.ts'
import { Crowd } from './renderer/crowd.ts'

// Bare earth, heaped a little over the roots, where feet and rakes keep off.
// It thins out into the gravel, so no edge shows.
function heap() {
  const rings = [
    [0, 0.15],
    [0.34, 0.1],
    [0.68, 0.03],
    [1, 0.006],
  ]
  const n = 12
  const p: number[] = [],
    index: number[] = []
  for (const [r, y] of rings)
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * Math.PI
      p.push(r * Math.cos(a), y, r * Math.sin(a))
    }
  for (let j = 1; j < rings.length; j++)
    for (let i = 0; i < n; i++) {
      const a = (j - 1) * n + i,
        b = (j - 1) * n + ((i + 1) % n)
      index.push(a, b, a + n, b, b + n, a + n)
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

export function treeFeet(scene: T.Scene, trees: Planting[], dug: { x: number; z: number; r: number }[]) {
  const sites = trees
    .filter((t) => !t.lift && !t.garden && t.height > 7)
    .map(({ x, z, height, angle }) => ({ x, z, r: 1.15 + 0.035 * height + 0.28 * Math.sin(3 * angle) }))
    .concat(dug)
  if (!sites.length) return
  const material = new T.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 1,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  })
  material.customProgramCacheKey = () => 'tree-feet'
  material.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 vFoot;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vFoot=vec3((instanceMatrix*vec4(position,1.)).xz,length(position.xz));`,
      )
    s.fragmentShader =
      `varying vec3 vFoot;
      float grit(vec2 p){
        vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
        vec4 h=fract(sin(vec4(0.,1.,57.,58.)+dot(i,vec2(1.,57.)))*43758.5453);
        return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);
      }\n` +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float px=length(fwidth(vFoot.xy));
        vec2 at=mod(vFoot.xy,97.);
        float broad=grit(at*3.1), fine=mix(grit(at*23.),.5,smoothstep(.02,.06,px)), crumb=mix(grit(at*71.),.5,smoothstep(.006,.02,px));
        // Moist and dark at the bark, dry crumbs further out, a few dead leaves.
        diffuseColor.rgb=mix(vec3(.052,.037,.024),vec3(.15,.115,.078),smoothstep(.15,.95,vFoot.z+.35*(broad-.5)));
        diffuseColor.rgb*=.55+.5*fine+.4*crumb;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.105,.045),.8*smoothstep(.8,.86,fine)*step(.45,broad));
        diffuseColor.a=(1.-smoothstep(.5,.97,vFoot.z+.4*(broad-.5)+.16*(fine-.5)));`,
      )
  }
  const crowd = new Crowd(
    closeCity,
    sites.map(({ x, z }) => Math.floor(x / 24) + ',' + Math.floor(z / 24)),
  )
  const m = new T.Matrix4()
  crowd.part(
    heap(),
    material,
    (i) => {
      const { x, z, r } = sites[i]
      const turn = 7.3 * x + 3.1 * z
      return m
        .makeRotationY(turn)
        .scale(new T.Vector3(r, 1, r * (0.85 + 0.12 * Math.cos(5 * turn))))
        .setPosition(x, 0, z)
    },
    'Tree feet',
  )
  scene.add(crowd)
}
