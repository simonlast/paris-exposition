import * as T from 'three'
import type { sunlight } from './sunlight'

// The light transfer for a static mesh is indexed by instance and vertex.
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
  const width = 1024
  const pixels = new Uint8Array(width * Math.ceil(data.length / (width * 2)) * 2)
  pixels.set(data)
  const sky = new T.DataTexture(pixels, width, pixels.length / (width * 2), T.RGFormat)
  sky.needsUpdate = true
  let offset = 0
  const materials = new Map<T.MeshStandardMaterial, T.MeshStandardMaterial>()
  for (const mesh of meshes) {
    mesh.receiveShadow = false
    const g = mesh.geometry
    const offsets = Array.from({ length: mesh.count }, () => {
      const index = offset
      offset += g.attributes.position.count
      return index
    })
    g.setAttribute('lightOffset', new T.InstancedBufferAttribute(new Float32Array(offsets), 1))
    const source = mesh.material as T.MeshStandardMaterial
    if (!materials.has(source)) {
      const mat = finish(source)
      const configure = mat.onBeforeCompile
      const key = mat.customProgramCacheKey()
      mat.customProgramCacheKey = () => key + '-daylight'
      mat.onBeforeCompile = (s, renderer) => {
        configure.call(mat, s, renderer)
        s.uniforms.visibility = { value: sky }
        s.uniforms.sunDepth = { value: sun.depth }
        s.uniforms.sunMatrix = { value: sun.matrix }
        // A thin, partially covered MSAA triangle can miss the pixel centre.
        // Interpolate exposure and light UV inside coverage, otherwise tiny
        // head movements extrapolate the bake into bright flashing stripes.
        s.vertexShader =
          'uniform mat4 sunMatrix;centroid varying vec3 lightUV;attribute float lightOffset;uniform sampler2D visibility;centroid varying vec2 exposure;\n' +
          s.vertexShader.replace(
            '#include <begin_vertex>',
            `
          #include <begin_vertex>
          vec3 N=transformNormalByInverseViewMatrix(transformedNormal,viewMatrix);
          vec4 wp=modelMatrix*instanceMatrix*vec4(transformed,1.);

          lightUV=(sunMatrix*vec4(wp.xyz+.0036*N,1.)).xyz*.5+.5;
          int i=int(lightOffset)+gl_VertexID;
          exposure=texelFetch(visibility,ivec2(i%${width},i/${width}),0).rg;
        `,
          )
        s.fragmentShader =
          `
          centroid varying vec3 lightUV;
          uniform highp sampler2DShadow sunDepth;
          centroid varying vec2 exposure;
          float visibilitySun(){
            vec2 delta=vec2(1.)/vec2(textureSize(sunDepth,0));
            vec3 uv=lightUV-vec3(0.,0.,.000035);
            vec2 v=vec2(.68,.22)*delta;
            return .25*(texture(sunDepth,uv+vec3(v,0.))+texture(sunDepth,uv-vec3(v,0.))+
              texture(sunDepth,uv+vec3(-v.y,v.x,0.))+texture(sunDepth,uv+vec3(v.y,-v.x,0.)));
          }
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
  if (offset * 2 !== data.length) throw Error('Invalid visibility field length. Run npm run daylight.')
}
