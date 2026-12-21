import * as T from 'three'

// Approximate the broad diffuse street return and its reflection for
// stock behind a single west-row display. Coordinates relative to a
// rectangular opening, in metres. No view-dependent lights or extra probes.
export function windowFinish(
  material: T.MeshStandardMaterial,
  centre: T.Vector3,
  width: number,
  height: number,
) {
  const prepare = material.onBeforeCompile
  const key = material.customProgramCacheKey()
  material.customProgramCacheKey = () => key + '-window'
  material.onBeforeCompile = (s, renderer) => {
    prepare.call(material, s, renderer)
    s.uniforms.openingCentre = { value: centre }
    s.uniforms.halfOpening = { value: new T.Vector2(width / 2, height / 2) }
    s.fragmentShader =
      'uniform vec3 openingCentre; uniform vec2 halfOpening;\n' +
      s.fragmentShader.replace(
        '#include <aomap_fragment>',
        `
      #include <aomap_fragment>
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
      reflectedLight.indirectDiffuse+=material.diffuseColor*streetLight*visible;
      // Project the centre of the specular lobe through the actual window.
      float forward=max(.001,reflected.x);
      vec2 margin=halfOpening*forward-abs(pane.zy*forward-reflected.zy*dist);
      float cone=.035+dist*material.roughness*1.5;
      float windowLobe=smoothstep(-cone,cone,min(margin.x,margin.y))*smoothstep(0.,.15,forward);
      float grazing=1.-max(.0,dot(outgoing,nWindow));
      vec3 fresnel=mix(material.specularColor,vec3(1.),pow4(grazing)*grazing);
      reflectedLight.indirectSpecular+=streetLight*fresnel*windowLobe;
    `,
      )
  }
  return material
}
