import * as T from 'three'
import { localVisibility, type sunlight } from './sunlight.ts'

// The light of a static mesh is stored vertex by vertex, one mesh after the other.
// Share this order between the renderer and the offline integration tool.
export function receivers(scene: T.Scene, name: string) {
  return scene.children.filter((mesh): mesh is T.InstancedMesh => mesh.name === name)
}

// Stored RG8 values are cosine-weighted visibility for upper and lower
// hemispheres. Colour, direct shadows and the specular probe remain live.
export type LightField = {
  name: string
  centre: T.Vector3
  extent: number
  layer: number
  ground: number
}
export const signatureBytes = 32
export function daylight(
  meshes: T.InstancedMesh[],
  data: Uint8Array,
  sun: ReturnType<typeof sunlight>,
  finish: (source: T.MeshStandardMaterial) => T.MeshStandardMaterial,
) {
  let offset = 0
  const materials = new Map<T.MeshStandardMaterial, T.MeshStandardMaterial>()
  for (const mesh of meshes) {
    mesh.receiveShadow = false
    const g = mesh.geometry
    // The light belongs to the corners themselves, so such a shape is cut and drawn like any other.
    if (mesh.count !== 1) throw Error('What keeps its own light stands only once')
    const from = offset
    offset += 2 * g.attributes.position.count
    g.setAttribute('data', new T.BufferAttribute(data.slice(from, offset), 2, true))
    const source = mesh.material as T.MeshStandardMaterial
    if (!materials.has(source)) {
      const mat = finish(source)
      const configure = mat.onBeforeCompile
      const key = mat.customProgramCacheKey()
      mat.customProgramCacheKey = () => key + '-daylight'
      mat.onBeforeCompile = (s, renderer) => {
        configure.call(mat, s, renderer)
        s.uniforms.sunDepth = { value: sun.depth }
        s.uniforms.sunMatrix = { value: sun.matrix }
        // A thin, partially covered MSAA triangle can miss the pixel centre.
        // Interpolate exposure and light UV inside coverage, otherwise tiny
        // head movements extrapolate the bake into bright flashing stripes.
        s.vertexShader =
          'uniform mat4 sunMatrix;centroid varying vec3 lightUV;attribute vec2 data;centroid varying vec2 exposure;\n' +
          s.vertexShader.replace(
            '#include <begin_vertex>',
            `
          #include <begin_vertex>
          vec3 N=transformNormalByInverseViewMatrix(transformedNormal,viewMatrix);
          vec4 wp=modelMatrix*instanceMatrix*vec4(transformed,1.);

          lightUV=(sunMatrix*vec4(wp.xyz+.0036*N,1.)).xyz*.5+.5;
          exposure=data;
        `,
          )
        s.fragmentShader =
          `
          ${localVisibility}
          centroid varying vec2 exposure;
        ` +
          s.fragmentShader.replace(
            '#include <aomap_fragment>',
            `
          #include <aomap_fragment>
          // Separate cool skylight from warm light returned by the pavement.
          float direct=visibilitySun();
          reflectedLight.directDiffuse*=direct;
          reflectedLight.directSpecular*=direct;
          float visible=min(1.,exposure.x+exposure.y);
          vec3 fill=.065+exposure.x*vec3(.94,1.27,1.7)+exposure.y*vec3(1.36,1.2,1.02);
          reflectedLight.indirectDiffuse*=fill;
          reflectedLight.indirectSpecular*=mix(.07,1.,visible);
        `,
          )
      }
      materials.set(source, mat)
    }
    mesh.material = materials.get(source)!
  }
  if (offset !== data.length) throw Error('Invalid visibility field length. Run npm run daylight.')
}
