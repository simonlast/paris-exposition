import * as T from 'three'
import type { V3 } from '../../kit/southKit.ts'

export type Thread = { from: V3; to: V3; color: number }

// Threads 5 mm across turn into black and white speckle from the garden, where
// a pixel covers more than that. Each is a ribbon turned to the eye, never
// narrower than a pixel, and as much fainter as it has been widened.
export function threadMesh(threads: Thread[], at: T.Matrix4[], radius: number) {
  const place: number[] = [],
    way: number[] = [],
    color: number[] = [],
    side: number[] = [],
    index: number[] = []
  const tone = new T.Color()
  for (const m of at)
    for (const t of threads) {
      const a = new T.Vector3(...t.from).applyMatrix4(m),
        b = new T.Vector3(...t.to).applyMatrix4(m)
      const d = b.clone().sub(a).normalize()
      const k = side.length
      tone.setHex(t.color)
      for (const p of [a, b])
        for (const s of [-1, 1]) {
          place.push(p.x, p.y, p.z)
          way.push(d.x, d.y, d.z)
          color.push(tone.r, tone.g, tone.b)
          side.push(s)
        }
      index.push(k, k + 1, k + 3, k, k + 3, k + 2)
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(place, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(way, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  g.setAttribute('side', new T.Float32BufferAttribute(side, 1))
  g.setIndex(index)
  const tall = { value: 900 }
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.8,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
  })
  material.name = 'gallery threads'
  material.customProgramCacheKey = () => 'gallery threads'
  material.onBeforeCompile = (s) => {
    s.uniforms.picture = tall
    s.vertexShader =
      'attribute float side;\nuniform float picture;\nvarying float vShare;\n' +
      s.vertexShader
        // The normal attribute holds the way the thread runs. The light it
        // gets is that of a round cord seen from the front.
        .replace(
          '#include <beginnormal_vertex>',
          `vec3 eye=normalize((inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz-position);
          vec3 across=normalize(cross(normal,eye));
          vec3 objectNormal=normalize(cross(across,normal));`,
        )
        .replace(
          '#include <begin_vertex>',
          `float deep=max(.05,-(modelViewMatrix*vec4(position,1.)).z);
          float pixel=2.*deep/(projectionMatrix[1][1]*picture);
          float half_=max(${radius.toFixed(5)},.62*pixel);
          vShare=${radius.toFixed(5)}/half_;
          vec3 transformed=position+across*side*half_;`,
        )
    s.fragmentShader =
      'varying float vShare;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        '#include <color_fragment>\ndiffuseColor.a*=vShare;',
      )
  }
  const mesh = new T.Mesh(g, material)
  mesh.name = 'Galerie des boutiques · threads'
  mesh.userData.customFinish = true
  // Behind the pane, which is drawn after it.
  mesh.renderOrder = -1
  mesh.receiveShadow = true
  const size = new T.Vector2()
  mesh.onBeforeRender = (renderer) => {
    tall.value = renderer.getRenderTarget()?.height ?? renderer.getDrawingBufferSize(size).y
    // Three reads this on every material, though only ShaderMaterial declares it.
    ;(material as T.Material & { uniformsNeedUpdate?: boolean }).uniformsNeedUpdate = true
  }
  return mesh
}
