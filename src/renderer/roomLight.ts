import * as T from 'three'

// Light that reaches one room or passage, on top of what the whole site shares.
// Each part is off by default and switched by a uniform, so that a finish with
// one of them and the same finish without draw with one program. drawAlike
// gives the parts, switched off, to finishes that others light.
type Chart = { x: number; y: number; z: number; width: number; height: number }
type Uniforms = Record<string, T.IUniform>

const suffix = '-room'
const rooms = new WeakMap<T.Material, Uniforms>()
let blank: T.DataTexture | undefined

export const lit = (key: string) => key + suffix
export function roomLight(material: T.MeshStandardMaterial): Uniforms {
  const known = rooms.get(material)
  if (known) return known
  if (!blank) {
    blank = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1)
    blank.needsUpdate = true
  }
  const uniforms: Uniforms = {
    halfOpening: { value: new T.Vector2() },
    openingCentre: { value: new T.Vector3() },
    floorSky: { value: blank },
    floorBounds: { value: new T.Vector4(0, 0, 0, 0) },
    floorLevel: { value: 0 },
    pavingLight: { value: 0 },
  }
  rooms.set(material, uniforms)
  const prepare = material.onBeforeCompile
  const key = material.customProgramCacheKey()
  material.customProgramCacheKey = () => lit(key)
  material.onBeforeCompile = (s, renderer) => {
    prepare.call(material, s, renderer)
    Object.assign(s.uniforms, uniforms)
    s.fragmentShader =
      `uniform vec3 openingCentre; uniform vec2 halfOpening;
      uniform sampler2D floorSky; uniform vec4 floorBounds; uniform float floorLevel, pavingLight;\n` +
      s.fragmentShader.replace(
        '#include <aomap_fragment>',
        '#include <aomap_fragment>' + street + floor + pavement,
      )
  }
  return uniforms
}

// Approximate the broad diffuse street return and its reflection for
// stock behind a single west-row display. Coordinates relative to a
// rectangular opening, in metres. No view-dependent lights or extra probes.
const street = `
      if(halfOpening.x>0.) {
        vec3 surfacePoint=cameraPosition+eyeOffset;
        vec3 pane=openingCentre-surfacePoint;
        vec3 nWindow=geometryNormal*mat3(viewMatrix);
        vec3 outgoing=normalize(-eyeOffset);
        vec3 reflected=reflect(-outgoing,nWindow);
        float dist=max(.01,pane.x);
        // Area of an equivalent disk divided by the projected hemisphere.
        float area=4.*halfOpening.x*halfOpening.y;
        float aperture=area/(area+PI*dist*dist);
        float facing=max(0.,dot(nWindow,normalize(vec3(dist, pane.yz*.32))));
        float visible=aperture*mix(facing,.5+.5*nWindow.x,aperture);
        // Approximate the pale opposite wall and paving as a single broad emitter.
        vec3 streetLight=vec3(.11,.114,.12);
        #if NUM_DIR_LIGHTS > 0
          vec3 incoming=directionalLights[0].direction * mat3(viewMatrix);
          streetLight+=directionalLights[0].color*max(.0,incoming.y)*vec3(.53,.49,.43)*RECIPROCAL_PI;
        #endif
        reflectedLight.indirectDiffuse+=material.diffuseContribution*streetLight*visible;
        // Project the centre of the specular lobe through the actual window.
        float forward=max(.001,reflected.x);
        vec2 margin=halfOpening*forward-abs(pane.zy*forward-reflected.zy*dist);
        float cone=.035+dist*material.roughness*1.5;
        float windowLobe=smoothstep(-cone,cone,min(margin.x,margin.y))*smoothstep(0.,.15,forward);
        float grazing=1.-max(.0,dot(outgoing,nWindow));
        vec3 fresnel=mix(material.specularColor,vec3(1.),pow4(grazing)*grazing);
        reflectedLight.indirectSpecular+=streetLight*fresnel*windowLobe;
      }`
export function windowFinish(
  material: T.MeshStandardMaterial,
  centre: T.Vector3,
  width: number,
  height: number,
) {
  const room = roomLight(material)
  room.openingCentre.value = centre
  room.halfOpening.value = new T.Vector2(width / 2, height / 2)
  return material
}

// Small occluders on horizontal paving fall between the district sky cells.
// Apply their cosine-weighted visibility to indirect light alone. The chart
// is anchored in survey metres and has a clear margin on all four sides.
const floor = `
      if(floorBounds.z!=0.) {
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
      }`
export function floorSky(material: T.MeshStandardMaterial, map: T.Texture, chart: Chart) {
  const room = roomLight(material)
  room.floorSky.value = map
  room.floorBounds.value = new T.Vector4(chart.x, chart.z, chart.width, -chart.height)
  room.floorLevel.value = chart.y
}

// Direct sun returned from paving through the sides of the central portal.
// The existing shelter field supplies diffuse sky and ambient fill. Its
// scalar visibility cannot see sun on the paving below a downward face.
const pavement = `
      #if NUM_DIR_LIGHTS > 0
      if(pavingLight>0.) {
        vec3 incoming = directionalLights[0].direction * mat3(viewMatrix);
        float floorCosine = max(0., -(geometryNormal * mat3(viewMatrix)).y);
        // About .19 cosine-weighted paving at the 42 degree springing,
        // or .25 on the horizontal. Grazing rays lose part of the sun patch.
        float opening = saturate(1. - .31 * abs(incoming.z) / max(.01, abs(incoming.x)));
        vec3 paving = vec3(.584,.527,.423) * RECIPROCAL_PI * max(0., incoming.y);
        reflectedLight.indirectDiffuse += material.diffuseContribution * directionalLights[0].color
          * paving * (.25 * floorCosine * opening);
      }
      #endif
`
export function pavementReturn(source: T.MeshStandardMaterial) {
  const material = source.clone()
  material.onBeforeCompile = source.onBeforeCompile
  const key = source.customProgramCacheKey()
  material.customProgramCacheKey = () => key
  roomLight(material).pavingLight.value = 1
  return material
}
