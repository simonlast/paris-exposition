import * as T from 'three'
import type { Planting } from './foliage.ts'
import { closeCity } from './kit.ts'
import { Crowd } from './renderer/crowd.ts'

// Bare earth, heaped a little over the roots, where feet and rakes keep off.
// Plain gravel comes close to the trunks (A46147S). The earth ends in loose
// crumbs, for a soft edge would look like a stain.
function heap() {
  const rings = [
    [0, 0.13],
    [0.24, 0.1],
    [0.42, 0.055],
    [0.7, 0.022],
    [1, 0.008],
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
    .map(({ x, z, height, angle }) => ({ x, z, r: 0.8 + 0.03 * height + 0.2 * Math.sin(3 * angle) }))
    .concat(dug)
  if (!sites.length) return
  const material = new T.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 1,
    transparent: true,
    depthWrite: false,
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
        float broad=grit(at*3.1), fine=mix(grit(at*23.),.5,smoothstep(.02,.06,px)), crumb=mix(grit(at*71.),.5,smoothstep(.006,.02,px)), sand=mix(grit(at*260.+9.),.5,smoothstep(.002,.006,px));
        // Moist and dark at the bark, dry crumbs further out, a few dead leaves.
        diffuseColor.rgb=mix(vec3(.085,.064,.043),vec3(.16,.125,.086),smoothstep(.15,.95,vFoot.z+.35*(broad-.5)));
        diffuseColor.rgb*=(.6+.35*fine+.3*crumb+.5*(sand-.5))*mix(.62,1.,smoothstep(.2,.42,crumb+.3*(sand-.5)));
        // Small stones sit on the soil.
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.3,.27,.22)*(.7+.5*sand),smoothstep(.8,.84,crumb+.12*(sand-.5)));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.105,.045),.8*smoothstep(.8,.86,fine)*step(.45,broad));
        // Crumbs too small to see even out.
        float loose=.45*(fine-.5)+.55*(crumb-.5), soft=mix(.05,.2,smoothstep(.004,.03,px));
        diffuseColor.a=1.-smoothstep(.72-soft,.72+soft,vFoot.z+.4*(broad-.5)+loose);
        diffuseColor.a*=1.-smoothstep(.9,1.,vFoot.z);`,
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
