import * as T from 'three'

type Chart = { x: number; y: number; z: number; width: number; height: number }

// Small occluders on horizontal paving fall between the district sky cells.
// Apply their cosine-weighted visibility to indirect light alone. The chart
// is anchored in survey metres and has a clear margin on all four sides.
export function floorSky(material: T.MeshStandardMaterial, map: T.Texture, chart: Chart) {
  const compile = material.onBeforeCompile
  const key = material.customProgramCacheKey()
  material.customProgramCacheKey = () => key + '-floor-sky'
  material.onBeforeCompile = (s, renderer) => {
    compile.call(material, s, renderer)
    s.uniforms.floorSky = { value: map }
    s.uniforms.floorBounds = { value: new T.Vector4(chart.x, chart.z, chart.width, -chart.height) }
    s.uniforms.floorLevel = { value: chart.y }
    s.fragmentShader =
      'uniform sampler2D floorSky; uniform vec4 floorBounds; uniform float floorLevel;\n' +
      s.fragmentShader.replace(
        '#include <aomap_fragment>',
        `
        #include <aomap_fragment>
        vec3 floorPoint=cameraPosition+eyeOffset;
        vec2 floorUV=(floorPoint.xz-floorBounds.xy)/floorBounds.zw;
        vec2 floorDx=dFdx(floorUV),floorDy=dFdy(floorUV);
        vec2 insideFloor=min(floorUV,1.-floorUV);
        if(abs(floorPoint.y-floorLevel)<.015 && min(insideFloor.x,insideFloor.y)>0.) {
          float sky=textureGrad(floorSky,floorUV,floorDx,floorDy).r;
          vec2 margin=insideFloor*abs(floorBounds.zw);
          sky=mix(1.,sky,smoothstep(0.,.35,min(margin.x,margin.y)));
          reflectedLight.indirectDiffuse*=sky;
          reflectedLight.indirectSpecular*=sky;
        }
      `,
      )
  }
}
