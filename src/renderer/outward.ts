// Vertical glazing needs only the hemisphere in front of the pane. RGB is
// linear-light filtered, premultiplied by the coverage of the surroundings.
// Sample the moving sky separately, so the plate's sun and wind still apply.
export const outwardGLSL = `
  vec3 outwardLight(sampler2D field,vec3 centre,vec3 axis,float scale,
                    vec3 p,vec3 ray,float distanceToScene,vec3 sky){
    // Approximate distant vertical surfaces by a fixed depth. Intersect
    // downward rays with the ground first, preserving near-field parallax.
    float distanceToGround=max(0.,p.y)/max(.0001,-ray.y);
    vec3 v=p-centre+ray*min(distanceToScene,distanceToGround);
    vec2 tangent=vec2(axis.z,-axis.x);
    vec2 xy=vec2(dot(v.xz,tangent),v.y);
    vec2 uv=.5+scale*xy/max(.001,length(v)+dot(v,axis));
    vec4 local=textureLod(field,uv,0.);
    // Muted indirect return under overcast light. Preserve coverage.
    vec3 building=mix(local.rgb,vec3(.235)*local.a,1.-pow(1.-cloudCover,2.));
    return building+(1.-local.a)*sky;
  }
  // Sum the internal reflection series for a nonabsorbing parallel sheet.
  float sheetReflectance(float cosine){
    float f=.04+.96*pow(1.-clamp(cosine,0.,1.),5.);
    return 2.*f/(1.+f);
  }
`
