import * as T from 'three'

// Pressed glass with a fluted face. A distant environment models the
// scattered component. The actual metalwork behind is visible through it.
export const pressed = new T.MeshStandardMaterial({
  color: 0x9da4a6,
  roughness: 0.149,
  transparent: true,
  // Otherwise the contact pass shades the pane with depths from the
  // building behind it. Most of each pane scatters incoming light.
  depthWrite: true,
})
pressed.onBeforeCompile = (shader) => {
  shader.vertexShader =
    'attribute vec3 lens; varying vec3 vLens; varying vec3 lampRight; varying vec3 lampUp;\n' +
    shader.vertexShader.replace(
      '#include <project_vertex>',
      `
    #include <project_vertex>
    mat3 orientation=mat3(modelViewMatrix);
    #ifdef USE_INSTANCING
      orientation*=mat3(instanceMatrix);
    #endif
    lampRight=normalize(orientation[0]);
    lampUp=normalize(orientation[1]);
    vLens=lens;
  `,
    )
  shader.fragmentShader =
    'varying vec3 vLens; varying vec3 lampRight; varying vec3 lampUp;\n' +
    shader.fragmentShader
      .replace(
        '#include <normal_fragment_maps>',
        `
    #include <normal_fragment_maps>
    // Height is in radii. Branches have a four-radius offset.
    bool tube=dot(vLens,vLens)<.01;
    bool mainLight=vLens.y<2.;
    vec3 pos=vLens;
    if(!mainLight)pos.y-=4.;
    vec3 front=cross(lampRight,lampUp);
    float a=atan(pos.x,pos.z+1.e-6);
    float angle=mod(a+.785398,1.570796)-.785398;
    vec2 pane=mainLight ? vec2(angle*1.791,(pos.y+.04)*1.92) : vec2(angle*1.273,(pos.y+.81)*.74);
    float radius=length(pane);
    vec2 radial=pane/max(.001,radius);
    vec2 tangent=vec2(-radial.y,radial.x);
    vec3 across=normalize(lampRight*cos(a)-front*sin(a));
    float theta=atan(pane.y,pane.x+1.e-6);
    float ribs=mainLight?48.:28.;
    // Fade grooves narrower than one pixel before they sparkle.
    float phase=ribs*theta;
    float footprint=length(fwidth(pane))*ribs/max(.01,radius);
    float lengths=mainLight?.80+.118*cos(8.*theta)+.04*cos(24.*theta):.94;
    float pattern=(1.-smoothstep(1.5,4.7,footprint))*smoothstep(.236,.31,radius)*(1.-smoothstep(lengths-.065,lengths+.05,radius));
    vec2 slope=tangent*pattern*(.51*sin(phase)+.136*(1.-smoothstep(1.5,4.7,2.*footprint))*sin(phase*2.));
    float bead=(1.-smoothstep(.005,.04,abs(radius-.245)))*(1.-smoothstep(.02,.125,fwidth(radius)));
    if(mainLight)slope+=radial*.65*bead;
    vec3 pressedSlope=across*slope.x+lampUp*slope.y;
    float sag=mainLight?.025:.06;
    float roll=smoothstep(-.5,.55,pos.y)-.5;
    pressedSlope+=lampUp*sag*roll;
    normal=normalize(normal+pressedSlope);
  `,
      )
      .replace(
        '#include <opaque_fragment>',
        `
    vec3 toEye=normalize(vViewPosition);
    float cosine=clamp(dot(normal,toEye),0.,1.);
    float fresnel=.04+.96*pow(1.-cosine,5.);
    // The thin walls have air on either side. Undo the refraction
    // at the smooth internal surface, retaining the deviation of the ribs.
    vec3 glassRay=refract(-toEye,normal,.66);
    vec3 through=refract(glassRay,normalize(normal-.65*pressedSlope),1./.66);
    if(dot(through,through)<.5) through=reflect(glassRay,normal);
    vec3 direction=transformDirectionByInverseViewMatrix(through,viewMatrix);
    vec3 scattered=textureLod(envMap,envMapRotation*direction,roughnessToMip(.16)).rgb;
    float transmit=(1.-fresnel)*(1.-fresnel);
    // Intersect an approximate circular back wall with the deviated ray.
    vec2 travel=vec2(dot(through,lampRight),dot(through,front));
    float distanceInGlass=-2.*min(0.,dot(pos.xz,travel))/max(1.e-4,dot(travel,travel));
    vec2 rear=pos.xz+travel*distanceInGlass;
    // A steep view exits through the upper cap or lower seat before
    // the ray can meet the back of the globe. Work in local radii.
    float height=pos.y+distanceInGlass*dot(through,lampUp);
    float span=min((mainLight?.64:.68)-height, height+(mainLight?1.17:1.35));
    float wall=smoothstep(-.08,.08,span);
    float arc=abs(mod(atan(rear.x,rear.y+1.e-6)+.785398,1.570796)-.785398);
    float frame=abs(arc-(mainLight?.5585:.7854));
    float blur=min(.3,.023+.65*fwidth(frame));
    float blocked=(1.-smoothstep(.012,.068+blur,frame))*.124/(blur+.125);
    // Pressed facets spread the shadow of an opposite bar.
    float broad=mainLight ? smoothstep(-.54,-.47,pos.y)*(1.-smoothstep(.52,.58,abs(angle))) : 0.;
    float opening=tube?1.:mix(.38,1.-blocked*(1.-.38*broad),wall);
    // The cap and belt interrupt the inner sky at either end of the pane.
    if(!tube) opening*=.21+.79*smoothstep(.0,.17,min(.55-pos.y,abs(pos.y+(mainLight?.51:.84))));
    float clearPane=mainLight?1.-broad:0.;
    if(tube)clearPane=.58;
    float clarity=mix(.045,.169,clearPane);
    // The environment here is seen through the glass. Its radiance
    // is independent of the gain used for diffuse ambient light.
    float scatter=mainLight?mix(.65,.81,clearPane):.57;
    diffuseColor.a=1.-clarity*transmit*opening;
    outgoingLight=(totalSpecular+mix(.32,.105,clearPane)*totalDiffuse+scatter*transmit*opening*scattered)/diffuseColor.a;
    #include <opaque_fragment>
  `,
      )
}
