import * as T from 'three'
import { reflectedRow } from './detail.ts'
import { reflectedCity } from '../kit.ts'
import { reflectedGround } from '../ground.ts'

// The two opaque stone linings run from 34.5 mm to 1.6815 m inside
// the opening. All four rays crossing an inner face before they leave
// that interval prove full occlusion, provided the near plane is clear.
export function behindJamb(eye: T.PerspectiveCamera, pane: T.Box3) {
  const { min: a, max: b } = pane,
    p = eye.position
  // At very shallow angles even an eye inside the depth of the reveal
  // can be behind its side. Test up to 1.4 m
  // from the glass. The lining extends 231.5 mm behind the pane.
  const depth = p.x - a.x
  if (depth <= 0) return false
  const t = Math.min(0.9, 1.4 / depth)
  // 31 mm local offset of the pane from the shop axis. The stone
  // faces are 0.981 and 1.011 pane widths away. Round outward.
  const centre = (a.z + b.z) * 0.5,
    span = b.z - a.z
  if (Math.abs(p.z - centre) * t - (1 - t) * span * 0.5 < span * (p.z > centre ? 0.99 : 1.02))
    return false
  if ((p.y - a.y) * t < -0.31 || (p.y - b.y) * t > 0.015) return false
  const m = eye.matrixWorldInverse.elements
  const closestZ =
    (a.x - p.x) * m[2] + ((m[6] > 0 ? b : a).y - p.y) * m[6] + ((m[10] > 0 ? b : a).z - p.z) * m[10]
  return -(1 - t) * closestZ > eye.near + 0.01
}

// Looking almost along the facade, the DELZA transom disappears behind
// the nearer fluted jamb. Its outer return runs from .161 to .371 m in
// front of the glass. Below .161 the opaque backing reaches .166, with
// the bevel already clear 12 mm inboard. Above .371 a ray still meets
// the continuous face if it passes behind the first .435 m arris.
export function behindDelzaReturn(eye: T.PerspectiveCamera, pane: T.Box3) {
  const { min: a, max: b } = pane
  const p = eye.position
  const side = Math.max(a.x - p.x, p.x - b.x)
  const d = p.z - a.z
  if (side <= 1.2 || d <= 0) return false

  // From the farthest pane edge toward the eye, 360 mm into the
  // 1.16 m jamb. Keep 10 mm clear of that crest.
  const width = b.x - a.x
  if (d * (width + 0.36) > 0.425 * (width + side)) return false
  const t = (width + 1.16) / (width + side)
  if ((p.y - a.y) * t < -1.9 || (p.y - b.y) * t > 0.115) return false

  // Keep the entire segment across the jamb beyond the near plane.
  const m = eye.matrixWorldInverse.elements
  const nearest = (p.x - (m[2] > 0 ? b : a).x) * m[2] + (p.y - (m[6] > 0 ? b : a).y) * m[6] + d * m[10]
  return (1 - t) * nearest > eye.near + 0.01
}

// The Siegel rear glass reflects the backs of the letters hanging inside
// its own recess. Use the physical aperture as the off-axis near plane.
export function vestibule(samples: T.RenderTargetOptions) {
  const target = new T.WebGLRenderTarget(288, 480, {
    ...samples,
    format: T.RGBFormat,
    type: T.UnsignedInt101111Type,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  })
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { reflection: { value: target.texture } },
    vertexShader: `varying vec2 st; varying vec3 p;
    void main() {
      st=vec2(1.-uv.x,uv.y);
      p=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
    fragmentShader: `uniform sampler2D reflection; varying vec2 st; varying vec3 p;
    void main() {
      float cosine=abs(normalize(cameraPosition-p).x);
      float f=.04+.96*pow(1.-cosine,5.);
      // Incoherent reflection at both interfaces of a clear sheet.
      vec3 r=texture2D(reflection,st).rgb;
      gl_FragColor=vec4(r,2.*f/(1.+f));
      #include <colorspace_fragment>
    }`,
  })
  const mirror = new T.PerspectiveCamera()
  mirror.rotation.y = -Math.PI / 2
  mirror.layers.enable(reflectedRow(1))
  mirror.layers.enable(reflectedRow(2))
  mirror.layers.enable(reflectedCity)
  mirror.layers.enable(reflectedGround)
  const bounds = new T.Box3()
  const previous = new T.Vector3()
  let light = ''
  function prepare(
    renderer: T.WebGLRenderer,
    scene: T.Scene,
    eye: T.PerspectiveCamera,
    frustum: T.Frustum,
    lighting: string,
  ) {
    if (bounds.isEmpty()) {
      const pane = scene.children.find((o) => o instanceof T.InstancedMesh && o.material === material)
      if (!pane) throw new Error('Missing rear showcase')
      bounds.setFromObject(pane)
    }
    const { min, max } = bounds
    const p = eye.position,
      d = p.x - min.x
    material.visible = d > 0.02 && frustum.intersectsBox(bounds) && !behindJamb(eye, bounds)
    if (!material.visible || (previous.equals(p) && light === lighting)) return
    previous.copy(p)
    light = lighting
    mirror.position.set(min.x - d, p.y, p.z)
    mirror.near = d
    mirror.far = 2500
    mirror.projectionMatrix.makePerspective(
      min.z - p.z,
      max.z - p.z,
      max.y - p.y,
      min.y - p.y,
      d,
      mirror.far,
    )
    mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert()
    renderer.setRenderTarget(target)
    renderer.render(scene, mirror)
    renderer.setRenderTarget(null)
  }
  return { material, prepare }
}
