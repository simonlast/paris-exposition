import * as T from 'three'

// The light of every finish: the sun with one shade, the soft light of the place, a plain gloss and the haze.
// Grain, joints and carving tilt the sun's light, or all looks flat. Gloss and soft light ask the bare shape, so that
// no glint is finer than a dot. A longer light ran some 1,300 instructions for a dot, kept nearly all that a card has to keep
// for one, and took most of a picture's time in flight, where small triangles ask for it again and again.

const equations = `
#undef RE_Direct
#define RE_Direct plainDirect
#undef RE_IndirectSpecular
#define RE_IndirectSpecular plainMirror
vec3 sunSlope;
void plainDirect(const in IncidentLight directLight,const in vec3 geometryPosition,const in vec3 geometryNormal,const in vec3 geometryViewDir,const in vec3 geometryClearcoatNormal,const in PhysicalMaterial material,inout ReflectedLight reflectedLight){
  vec3 struck=saturate(dot(sunSlope,directLight.direction))*directLight.color;
  float across=saturate(dot(geometryNormal,normalize(directLight.direction+geometryViewDir)));
  float wide=max(material.roughness*material.roughness,.02),spread=wide*wide,d=across*across*(spread-1.)+1.;
  reflectedLight.directSpecular+=struck*material.specularColorBlended*min(8.,.25*RECIPROCAL_PI*spread/(d*d*max(wide,.2)));
  reflectedLight.directDiffuse+=struck*BRDF_Lambert(material.diffuseContribution);
}
void plainMirror(const in vec3 radiance,const in vec3 irradiance,const in vec3 clearcoatRadiance,const in vec3 geometryPosition,const in vec3 geometryNormal,const in vec3 geometryViewDir,const in vec3 geometryClearcoatNormal,const in PhysicalMaterial material,inout ReflectedLight reflectedLight){
  float rim=1.-saturate(dot(geometryNormal,geometryViewDir)),rim2=rim*rim;
  vec3 back=material.specularColorBlended;
  back+=max(vec3(1.-material.roughness)-back,vec3(0.))*rim2*rim2*rim;
  reflectedLight.indirectSpecular+=radiance*back;
  #ifndef CROWN_LIGHT
    // The matt half of the same sky. It is all the shade has where no light was traced ahead. Crowns were set without it.
    reflectedLight.indirectDiffuse+=.96*irradiance*BRDF_Lambert(material.diffuseContribution);
  #endif
}
`
T.ShaderChunk.lights_physical_pars_fragment += equations
T.ShaderChunk.lights_fragment_begin =
  `
#ifdef STANDARD
  sunSlope=normal;
#endif
` + T.ShaderChunk.lights_fragment_begin

/** The sun on a spot: twelve looks at the crisp map close by, one at that of the whole site beyond. */
export const plainSun = `
  float plainSite(vec3 p){
    vec3 s=(siteMatrix*vec4(p,1.)).xyz;
    vec2 rim=min(s.xy,1.-s.xy)/siteTexel.xy;
    if(s.z>=0.&&s.z<=1.&&min(rim.x,rim.y)>4.)return textureLod(siteMap,vec3(s.x,SITE_SHARE*s.y,s.z-.06*siteTexel.z),0.);
    s=(cityMatrix*vec4(p,1.)).xyz;
    rim=min(s.xy,1.-s.xy)/cityTexel.xy;
    if(s.z<0.||s.z>1.||min(rim.x,rim.y)<4.)return 1.;
    return textureLod(siteMap,vec3(s.x,SITE_SHARE+(1.-SITE_SHARE)*s.y,s.z-.3*cityTexel.z),0.);
  }
  float plainSun(sampler2DShadow map,vec4 q,vec3 p,vec3 n,vec3 sun,float far,float dot_){
    float light=0.;
    if(far<1.){
      vec3 s=q.xyz/q.w;
      s+=offSun(n,sun)*(.03+shadowSpan.z*grazing(n,sun));
      s.z-=(SUN_CLEAR+SUN_OFF+.02)*shadowSpan.y;
      s.xy+=shadowShift;
      // The sun is a disc, so a shadow spreads by some 5 mm for each metre behind what casts it. Two looks each
      // ask whether that stands over 3 and over 7 m off. Where a dot covers more, it takes the mean of that.
      vec2 wide=shadowSpan.x*vec2(.03);
      vec4 off=vec4(wide,-wide);
      float mid=textureLod(map,vec3(s.xy+off.xy,s.z-3.*shadowSpan.y),0.)+textureLod(map,vec3(s.xy+off.zw,s.z-3.*shadowSpan.y),0.),
        high=textureLod(map,vec3(s.xy+off.xw,s.z-7.*shadowSpan.y),0.)+textureLod(map,vec3(s.xy+off.zy,s.z-7.*shadowSpan.y),0.);
      wide=shadowSpan.x*vec2(max(.038-.006*mid-.004*high,min(.06,.35*dot_)));
      // The face's own depth beside this spot, or it stands in its own shade where the sun only grazes it.
      vec2 fall=shadowSpan.y/(shadowSpan.x*max(.1,dot(n,sun)))*alongMap(n);
      for(int i=0;i<8;i++){
        float turn=2.39996*float(i);
        vec2 off=wide*sqrt((float(i)+.5)/4.)*vec2(cos(turn),sin(turn));
        light+=.125*textureLod(map,vec3(s.xy+off,s.z+dot(fall,off)),0.);
      }
    }
    if(far>0.)light=mix(light,plainSite(p+n*(.12+.25*grazing(n,sun))+sun*(SUN_CLEAR+.05)),far);
    return light;
  }
`
